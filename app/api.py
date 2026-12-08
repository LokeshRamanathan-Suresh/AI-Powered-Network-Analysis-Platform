"""FastAPI service for feature-vector classification.

This service does not capture packets or modify operating-system firewall rules.
It classifies caller-supplied 39-feature flow vectors and keeps temporary,
in-memory application state for review/block/isolation labels.
"""
from __future__ import annotations

import json
import logging
import random
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

app = FastAPI(title="AI-Powered Network Analysis Platform", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"
FEATURE_COUNT = 39

scaler: Any = None
kmeans_router: Any = None
expert_models: dict[int, Any] = {}
label_names: dict[int, str] = {}
model_metadata: dict[str, Any] = {}
models_loaded = False


def _load_models() -> None:
    """Load the complete compatible model set atomically, or use demo mode."""
    global scaler, kmeans_router, expert_models, label_names, model_metadata, models_loaded
    try:
        loaded_scaler = joblib.load(MODELS_DIR / "scaler.joblib")
        loaded_router = joblib.load(MODELS_DIR / "kmeans_router.joblib")
        loaded_experts = {
            context_id: joblib.load(MODELS_DIR / f"expert_model_{context_id}.joblib")
            for context_id in range(3)
        }
        with (MODELS_DIR / "label_mapping.json").open(encoding="utf-8") as file:
            mapping = json.load(file)
        with (MODELS_DIR / "model_metadata.json").open(encoding="utf-8") as file:
            metadata = json.load(file)

        feature_columns = metadata.get("feature_columns", [])
        if metadata.get("feature_count") != FEATURE_COUNT or len(feature_columns) != FEATURE_COUNT:
            raise ValueError("Model metadata does not describe exactly 39 ordered features.")
        if mapping.get("BENIGN") != 0:
            raise ValueError("label_mapping.json must encode BENIGN as class 0.")

        scaler = loaded_scaler
        kmeans_router = loaded_router
        expert_models = loaded_experts
        label_names = {int(code): str(name) for name, code in mapping.items()}
        model_metadata = metadata
        models_loaded = True
        logger.info("Loaded scaler, K-Means router, three experts, and label metadata.")
    except Exception as exc:
        scaler = None
        kmeans_router = None
        expert_models = {}
        label_names = {}
        model_metadata = {}
        models_loaded = False
        logger.warning("Trained models unavailable; API will use explicit simulation mode: %s", exc)


_load_models()

# Runtime state is process-local and resets when the API process restarts.
application_blocklist: set[str] = set()
application_isolation_list: set[str] = set()
stats = {
    "total": 0,
    "attacks": 0,
    "safe": 0,
    "look": 0,
    "blocked": 0,
    "isolated": 0,
    "class_probability_sum": 0.0,
    "class_probability_count": 0,
}

ATTACK_CATEGORIES = {
    "ddos": "DoS/DDoS family",
    "port_scan": "Reconnaissance / scanning family",
    "mitm": "Spoofing / man-in-the-middle family",
    "bruteforce": "Credential brute-force family",
    "malware_c2": "Malware / Mirai family",
    "injection": "Injection family",
    "other": "Other attack label",
}


def _attack_category(label: str) -> str:
    normalized = "".join(character for character in label.upper() if character.isalnum())
    if normalized.startswith(("DDOS", "DOS")):
        return "ddos"
    if normalized.startswith("RECON") or normalized == "VULNERABILITYSCAN":
        return "port_scan"
    if normalized in {"DNSSPOOFING", "MITMARPSPOOFING"}:
        return "mitm"
    if normalized == "DICTIONARYBRUTEFORCE":
        return "bruteforce"
    if normalized in {"BACKDOORMALWARE", "BROWSERHIJACKING"} or normalized.startswith("MIRAI"):
        return "malware_c2"
    if normalized in {"COMMANDINJECTION", "SQLINJECTION", "UPLOADINGATTACK", "XSS"}:
        return "injection"
    return "other"


def _display_label(label: str) -> str:
    display = label.replace("_", " ").replace("-", " ").title()
    return (
        display.replace("Ddos", "DDoS")
        .replace("Dos", "DoS")
        .replace("Dns", "DNS")
        .replace("Mitm", "MITM")
        .replace("Sql", "SQL")
        .replace("Xss", "XSS")
        .replace("Tcp", "TCP")
        .replace("Udp", "UDP")
        .replace("Icmp", "ICMP")
        .replace("Http", "HTTP")
        .replace("Arp", "ARP")
        .replace("Ssh", "SSH")
    )


def _threat_level(class_probability: float) -> str:
    # These are prototype UI tiers, not a calibrated security policy.
    if class_probability >= 92.0:
        return "isolated"
    if class_probability >= 85.0:
        return "blocked"
    return "look_into_it"


def _explanation(label: str, category: str, probability: float, mode: str) -> str:
    source = "simulation" if mode == "simulation" else "the Random Forest expert"
    category_name = ATTACK_CATEGORIES.get(category, ATTACK_CATEGORIES["other"])
    return (
        f"{source.capitalize()} returned the dataset label '{label}' "
        f"({category_name}) with a class probability of {probability:.1f}%. "
        "This is a model classification, not independent forensic confirmation."
    )


class PacketData(BaseModel):
    source_ip: str = Field(min_length=1, max_length=64)
    features: list[float]


@app.get("/health")
def health():
    return {
        "status": "ok",
        "models_loaded": models_loaded,
        "inference_mode": "model" if models_loaded else "simulation",
        "feature_count": FEATURE_COUNT,
        "blacklisted_ips": len(application_blocklist),
        "isolated_ips": len(application_isolation_list),
    }


@app.get("/stats")
def get_stats():
    avg_confidence = (
        round(stats["class_probability_sum"] / stats["class_probability_count"], 1)
        if stats["class_probability_count"] else 0.0
    )
    return {**stats, "avg_class_probability": avg_confidence}


@app.post("/inspect")
def inspect_packet(packet: PacketData):
    try:
        features = np.asarray(packet.features, dtype=np.float64).reshape(1, -1)
    except (TypeError, ValueError):
        raise HTTPException(status_code=400, detail="Features must be numeric.")

    if features.shape[1] != FEATURE_COUNT or not np.isfinite(features).all():
        raise HTTPException(
            status_code=400,
            detail=f"Expected exactly {FEATURE_COUNT} finite numeric features.",
        )

    if packet.source_ip in application_blocklist:
        raise HTTPException(
            status_code=403,
            detail="This source IP is already in the in-memory application blocklist.",
        )

    mode = "simulation"
    if models_loaded:
        mode = "model"
        try:
            feature_frame = pd.DataFrame(features, columns=model_metadata["feature_columns"])
            scaled = scaler.transform(feature_frame)
            context_id = int(kmeans_router.predict(scaled)[0])
            expert = expert_models[context_id]
            predicted_class = int(expert.predict(scaled)[0])
            probabilities = expert.predict_proba(scaled)[0]
            class_indices = np.flatnonzero(np.asarray(expert.classes_) == predicted_class)
            if len(class_indices) != 1:
                raise RuntimeError("Predicted class probability could not be resolved.")
            probability = float(probabilities[class_indices[0]]) * 100.0
            attack_label = label_names.get(predicted_class)
            if not attack_label:
                raise RuntimeError(f"Class {predicted_class} is missing from label_mapping.json.")
            is_attack = predicted_class != 0
            category_key = _attack_category(attack_label) if is_attack else None
        except Exception as exc:
            logger.exception("Model inference failed")
            raise HTTPException(
                status_code=503,
                detail="Model inference failed. No verdict was generated. Check that the model artifacts match this code and dataset.",
            ) from exc
    else:
        # Explicit demo fallback. It is intentionally random and must not be
        # presented as a machine-learning prediction.
        context_id = random.randint(0, 2)
        is_attack = random.random() < 0.30
        probability = random.uniform(65.0, 99.9)
        if is_attack:
            category_key = random.choice(list(ATTACK_CATEGORIES)[:-1])
            attack_label = ATTACK_CATEGORIES[category_key]
        else:
            category_key = None
            attack_label = "BENIGN"

    if not is_attack:
        stats["safe"] += 1
        stats["total"] += 1
        stats["class_probability_sum"] += probability
        stats["class_probability_count"] += 1
        level = "safe" if probability >= 85.0 else "look_into_it"
        if level == "look_into_it":
            stats["look"] += 1
        return {
            "Security Status": "SAFE" if level == "safe" else "UNCERTAIN",
            "Threat Level": level,
            "Device Context": context_id,
            "Class Probability": f"{probability:.1f}%",
            "Explanation": (
                f"The classifier predicted BENIGN with a class probability of {probability:.1f}%. "
                "Random Forest probabilities are not calibrated confidence estimates."
            ),
            "Mitigation": "NO APPLICATION ACTION" if level == "safe" else "APPLICATION REVIEW",
            "Is Attack": False,
            "Attack Type": None,
            "Inference Mode": mode,
        }

    level = _threat_level(probability)
    category_name = ATTACK_CATEGORIES.get(category_key, ATTACK_CATEGORIES["other"])
    explanation = _explanation(attack_label, category_key, probability, mode)
    if level == "isolated":
        application_isolation_list.add(packet.source_ip)
        application_blocklist.add(packet.source_ip)
        mitigation = "ADDED TO IN-MEMORY APPLICATION ISOLATION LIST"
        stats["isolated"] += 1
    elif level == "blocked":
        application_blocklist.add(packet.source_ip)
        mitigation = "ADDED TO IN-MEMORY APPLICATION BLOCKLIST"
        stats["blocked"] += 1
    else:
        mitigation = "FLAGGED FOR APPLICATION REVIEW"
        stats["look"] += 1

    stats["attacks"] += 1
    stats["total"] += 1
    stats["class_probability_sum"] += probability
    stats["class_probability_count"] += 1

    return {
        "Security Status": "ATTACK LABEL PREDICTED",
        "Threat Level": level,
        "Device Context": context_id,
        "Class Probability": f"{probability:.1f}%",
        "Explanation": explanation,
        "Mitigation": mitigation,
        "Is Attack": True,
        "Attack Type": _display_label(attack_label) if mode == "model" else attack_label,
        "Attack Category": category_name,
        "Inference Mode": mode,
    }
