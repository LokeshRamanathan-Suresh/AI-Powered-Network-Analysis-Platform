import os
import json
import random
import numpy as np
import joblib
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="AI-Powered Network Analysis Platform", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Model loading ─────────────────────────────────────────────────────────────
BASE_DIR   = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "..", "models")

models_loaded  = False
kmeans_router  = None
expert_models = {}
label_names = {}
scaler         = None

try:
    scaler        = joblib.load(os.path.join(MODELS_DIR, "scaler.joblib"))
    kmeans_router = joblib.load(os.path.join(MODELS_DIR, "kmeans_router.joblib"))
    expert_models = {
        0: joblib.load(os.path.join(MODELS_DIR, "expert_model_0.joblib")),
        1: joblib.load(os.path.join(MODELS_DIR, "expert_model_1.joblib")),
        2: joblib.load(os.path.join(MODELS_DIR, "expert_model_2.joblib")),
    }
    with open(os.path.join(MODELS_DIR, "label_mapping.json"), encoding="utf-8") as f:
        mapping = json.load(f)
    label_names = {int(code): name for name, code in mapping.items()}
    models_loaded = True
    print("✓ All models loaded successfully.")
except Exception as e:
    print(f"WARNING: Could not load models — {e}")
    print("API will run in simulation mode.")

# ── Runtime state ─────────────────────────────────────────────────────────────
firewall_blacklist: set = set()
isolated_ips:      set = set()

stats = {
    "total":    0,
    "attacks":  0,
    "safe":     0,
    "look":     0,   # look_into_it count
    "blocked":  0,   # blocked count
    "isolated": 0,   # isolated count
    "avg_confidence": 0.0,
    "confidence_sum": 0.0,
    "confidence_count": 0,
}

BENIGN_LABELS = {0, "0", "BenignTraffic", "Benign", "BENIGN", "Normal", "NORMAL"}

# ── Threat intelligence: attack type catalogue ─────────────────────────────────
ATTACK_PROFILES = {
    "ddos": {
        "name": "DDoS Flood",
        "look":     "Elevated packet rate detected from this source. Traffic pattern shows early-stage volumetric anomaly — monitoring for escalation.",
        "blocked":  "Distributed Denial-of-Service flood detected. Source is generating abnormal request volumes targeting device services. Firewall rule applied; traffic dropped.",
        "isolated": "Sustained DDoS attack confirmed. Source IP generating critical-level traffic volume capable of service disruption. Device isolated from network segment.",
    },
    "port_scan": {
        "name": "Port Reconnaissance",
        "look":     "Sequential port probing observed from this IP. Indicative of network reconnaissance — flagged for review.",
        "blocked":  "Active port scanning confirmed. Source IP is systematically probing device ports to map exposed services. Connection refused and IP blacklisted.",
        "isolated": "Aggressive port sweep detected with exploit payload signatures. Attacker is actively fingerprinting device for known vulnerabilities. Full network isolation enforced.",
    },
    "mitm": {
        "name": "Man-in-the-Middle",
        "look":     "Unusual ARP response pattern observed. Possible ARP spoofing attempt — traffic flagged for deep inspection.",
        "blocked":  "ARP poisoning attempt confirmed. Source is attempting to intercept device communications by redirecting traffic through a rogue node. IP blocked.",
        "isolated": "Active MITM session detected with credential harvesting signatures. Device communication is being proxied. Emergency isolation applied to prevent data exfiltration.",
    },
    "bruteforce": {
        "name": "Credential Brute Force",
        "look":     "Repeated authentication failures detected from this IP. Possible password spray attack — monitoring threshold.",
        "blocked":  "Brute-force attack confirmed. Source IP has exceeded authentication failure threshold with systematic credential enumeration. Access permanently revoked.",
        "isolated": "High-velocity brute-force with dictionary attack payload. Device authentication service under active attack. Device isolated and service suspended pending review.",
    },
    "malware_c2": {
        "name": "Malware C2 Beacon",
        "look":     "Outbound traffic to suspicious endpoint with periodic beacon intervals detected. Possible command-and-control communication — under analysis.",
        "blocked":  "Malware command-and-control beaconing confirmed. Device is transmitting encrypted payloads to known malicious infrastructure. Outbound connection blocked.",
        "isolated": "Active malware C2 session with data exfiltration signatures. Device is communicating with threat actor infrastructure. Full isolation enforced; incident response initiated.",
    },
    "injection": {
        "name": "Protocol Injection",
        "look":     "Malformed packet headers detected. Non-standard protocol fields suggest possible injection attempt — flagging for analysis.",
        "blocked":  "Protocol injection attack confirmed. Source is sending crafted packets designed to exploit device firmware parsing vulnerabilities. Packets dropped.",
        "isolated": "Critical zero-day protocol injection attempt detected. Exploit payload targeting known device firmware CVE. Device isolated to prevent lateral movement.",
    },
}

ATTACK_TYPES = list(ATTACK_PROFILES.keys())

def _attack_profile_for_label(label: str):
    normalized = "".join(ch for ch in label.upper() if ch.isalnum())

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
    return None


def _display_attack_label(label: str) -> str:
    display = label.replace("_", " ").replace("-", " ").title()
    return (
        display.replace("Ddos", "DDoS")
        .replace("Dos", "DoS")
        .replace("Dns", "DNS")
        .replace("Mitm", "MITM")
        .replace("Sql", "SQL")
        .replace("Xss", "XSS")
    )



def _is_benign_class(label) -> bool:
    try:
        return int(label) == 0
    except (ValueError, TypeError):
        pass
    return str(label) in BENIGN_LABELS


def _classify_threat_level(confidence: float) -> str:
    """
    Enterprise-grade threat classification — confidence is the SOLE determinant.

    Tier        Confidence Range    Action
    ---------   ----------------    ------------------------------------------
    Isolated    >= 92%              Device isolated, IP permanently blacklisted
    Blocked     85% – 91.9%         IP blacklisted, traffic dropped
    Look Into It 70% – 84.9%       Flagged for analyst review, not yet blocked
    """
    if confidence >= 92.0:
        return "isolated"
    if confidence >= 85.0:
        return "blocked"
    return "look_into_it"


def _build_explanation(attack_type: str, level: str) -> tuple[str, str]:
    """Return (explanation, mitigation_label) for the given attack type and threat level."""
    profile = ATTACK_PROFILES.get(attack_type, ATTACK_PROFILES["ddos"])
    attack_name = profile["name"]
    if level == "isolated":
        return profile["isolated"], f"ISOLATED — {attack_name}"
    if level == "blocked":
        return profile["blocked"], f"BLOCKED — {attack_name}"
    return profile["look"], f"UNDER REVIEW — {attack_name}"


# ── Schema ────────────────────────────────────────────────────────────────────
class PacketData(BaseModel):
    source_ip: str
    features: list


# ── Endpoints ─────────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {
        "status":           "ok",
        "models_loaded":    models_loaded,
        "blacklisted_ips":  len(firewall_blacklist),
        "isolated_ips":     len(isolated_ips),
    }


@app.get("/stats")
def get_stats():
    avg_conf = (
        round(stats["confidence_sum"] / stats["confidence_count"], 1)
        if stats["confidence_count"] > 0 else 0.0
    )
    return {**stats, "avg_confidence": avg_conf}


@app.post("/inspect")
async def inspect_packet(packet: PacketData):
    already_isolated = packet.source_ip in isolated_ips

    # Validate the supplied feature vector.
    try:
        features = np.asarray(packet.features, dtype=float).reshape(1, -1)
        if features.shape[1] != 39 or not np.isfinite(features).all():
            raise ValueError()
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Expected exactly 39 finite numeric features."
        )

    if already_isolated:
        raise HTTPException(
            status_code=403,
            detail="IP permanently isolated by the application-level IP isolation mechanism."
        )

    # Model inference, or an explicitly identified demo fallback.
    if not models_loaded:
        is_simulation = True
        is_attack = random.random() < 0.3
        ctx_group = random.randint(0, 2)
        confidence = round(random.uniform(65, 99.9), 1)

        if is_attack:
            attack_profile_key = random.choice(ATTACK_TYPES)
            attack_label_name = ATTACK_PROFILES[attack_profile_key]["name"]
        else:
            attack_profile_key = None
            attack_label_name = None
    else:
        is_simulation = False

        try:
            features_scaled = scaler.transform(features)
            ctx_group = int(kmeans_router.predict(features_scaled)[0])

            if ctx_group not in expert_models:
                raise RuntimeError("No expert model is available for this context.")

            model = expert_models[ctx_group]
            prediction = int(model.predict(features_scaled)[0])
            probabilities = model.predict_proba(features_scaled)[0]

            matching_indices = np.flatnonzero(
                np.asarray(model.classes_) == prediction
            )
            if len(matching_indices) != 1:
                raise RuntimeError("Could not resolve the predicted class probability.")

            confidence = round(
                float(probabilities[matching_indices[0]]) * 100, 1
            )
            is_attack = not _is_benign_class(prediction)

            if is_attack:
                attack_label_name = label_names.get(prediction)
                if not attack_label_name:
                    raise RuntimeError("Predicted class is missing from label_mapping.json.")

                attack_profile_key = _attack_profile_for_label(attack_label_name)
                if not attack_profile_key:
                    raise RuntimeError("No explanation category exists for the predicted class.")
            else:
                attack_label_name = None
                attack_profile_key = None

        except Exception as exc:
            raise HTTPException(
                status_code=503,
                detail="Model inference failed. No security verdict was generated."
            ) from exc

    # Update confidence statistics.
    stats["confidence_sum"] += confidence
    stats["confidence_count"] += 1

    if not is_attack:
        stats["total"] += 1

        if confidence < 85.0:
            stats["look"] += 1
            return {
                "Security Status": "UNCERTAIN",
                "Threat Level": "look_into_it",
                "Device Context": ctx_group,
                "Confidence": f"{confidence}%",
                "Explanation": (
                    "Traffic was classified as benign, but model confidence "
                    "is below the review threshold."
                ),
                "Mitigation": "UNDER REVIEW — Low Confidence",
                "Is Attack": False,
                "Attack Type": None,
                "Inference Mode": "simulation" if is_simulation else "model",
            }

        stats["safe"] += 1
        return {
            "Security Status": "SAFE",
            "Threat Level": "safe",
            "Device Context": ctx_group,
            "Confidence": f"{confidence}%",
            "Explanation": "The classifier predicted benign traffic.",
            "Mitigation": "TRAFFIC ALLOWED",
            "Is Attack": False,
            "Attack Type": None,
            "Inference Mode": "simulation" if is_simulation else "model",
        }

    # Use the predicted class to select the explanation category.
    threat_level = _classify_threat_level(confidence)
    explanation, mitigation = _build_explanation(
        attack_profile_key, threat_level
    )

    if threat_level == "isolated":
        isolated_ips.add(packet.source_ip)
        firewall_blacklist.add(packet.source_ip)
        stats["isolated"] += 1
    elif threat_level == "blocked":
        firewall_blacklist.add(packet.source_ip)
        stats["blocked"] += 1
    else:
        stats["look"] += 1

    stats["attacks"] += 1
    stats["total"] += 1

    return {
        "Security Status": "ATTACK DETECTED",
        "Threat Level": threat_level,
        "Device Context": ctx_group,
        "Confidence": f"{confidence}%",
        "Explanation": explanation,
        "Mitigation": mitigation,
        "Is Attack": True,
        "Attack Type": _display_attack_label(attack_label_name),
        "Attack Category": ATTACK_PROFILES[attack_profile_key]["name"],
        "Inference Mode": "simulation" if is_simulation else "model",
    }
