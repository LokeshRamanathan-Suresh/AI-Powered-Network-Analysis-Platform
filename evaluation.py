"""Evaluate the trained models on the same deterministic holdout split."""
from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Dict

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import seaborn as sns
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split

from content_aware_ides import (
    DEFAULT_DATASET,
    MODELS_DIR as DEFAULT_MODELS_DIR,
    RANDOM_STATE,
    TEST_SIZE,
    binary_metrics,
    load_and_preprocess_data,
    predict_context_aware,
)

PROJECT_DIR = Path(__file__).resolve().parent
DATASET_PATH = Path(os.getenv("DATASET_PATH", str(DEFAULT_DATASET)))
MODELS_DIR = Path(os.getenv("MODELS_DIR", str(DEFAULT_MODELS_DIR)))
RESULTS_DIR = Path(os.getenv("RESULTS_DIR", str(PROJECT_DIR / "results")))


def _plot_confusion_matrix(cm: np.ndarray, title: str, output: Path) -> None:
    fig, ax = plt.subplots(figsize=(6, 5))
    sns.heatmap(
        cm, annot=True, fmt="d", cmap="Blues", cbar=True, square=True,
        xticklabels=["Benign", "Attack"], yticklabels=["Benign", "Attack"], ax=ax,
    )
    ax.set_title(title)
    ax.set_xlabel("Predicted label")
    ax.set_ylabel("True label")
    fig.tight_layout()
    fig.savefig(output, dpi=180, bbox_inches="tight")
    plt.close(fig)


def main() -> None:
    required = [
        "scaler.joblib", "kmeans_router.joblib", "baseline_model.joblib",
        "expert_model_0.joblib", "expert_model_1.joblib", "expert_model_2.joblib",
        "label_mapping.json", "model_metadata.json",
    ]
    missing = [name for name in required if not (MODELS_DIR / name).is_file()]
    if missing:
        raise FileNotFoundError(
            "Trained model artifacts are missing: " + ", ".join(missing)
            + ". Run `python content_aware_ides.py` first."
        )

    X, y, _ = load_and_preprocess_data(DATASET_PATH)
    _, X_test, _, y_test = train_test_split(
        X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE, stratify=y
    )

    scaler = joblib.load(MODELS_DIR / "scaler.joblib")
    router = joblib.load(MODELS_DIR / "kmeans_router.joblib")
    baseline = joblib.load(MODELS_DIR / "baseline_model.joblib")
    experts = {
        context_id: joblib.load(MODELS_DIR / f"expert_model_{context_id}.joblib")
        for context_id in range(3)
    }

    X_test_scaled = scaler.transform(X_test)
    baseline_multiclass = baseline.predict(X_test_scaled)
    context_multiclass, contexts = predict_context_aware(X_test_scaled, router, experts)
    baseline_scores = binary_metrics(y_test, baseline_multiclass)
    context_scores = binary_metrics(y_test, context_multiclass)

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    y_true_binary = (y_test != 0).astype(int)
    baseline_binary = (baseline_multiclass != 0).astype(int)
    context_binary = (context_multiclass != 0).astype(int)

    _plot_confusion_matrix(
        confusion_matrix(y_true_binary, baseline_binary, labels=[0, 1]),
        "Global Random Forest Baseline", RESULTS_DIR / "baseline_cm.png",
    )
    _plot_confusion_matrix(
        confusion_matrix(y_true_binary, context_binary, labels=[0, 1]),
        "K-Means + Random Forest Experts", RESULTS_DIR / "global_cm.png",
    )

    per_context: Dict[int, dict] = {}
    for context_id in range(3):
        mask = contexts == context_id
        if not np.any(mask):
            continue
        true_ctx = y_true_binary[mask]
        pred_ctx = context_binary[mask]
        scores = {
            "rows": int(mask.sum()),
            "accuracy": float(accuracy_score(true_ctx, pred_ctx)),
            "precision": float(precision_score(true_ctx, pred_ctx, zero_division=0)),
            "recall": float(recall_score(true_ctx, pred_ctx, zero_division=0)),
            "f1": float(f1_score(true_ctx, pred_ctx, zero_division=0)),
        }
        per_context[context_id] = scores
        _plot_confusion_matrix(
            confusion_matrix(true_ctx, pred_ctx, labels=[0, 1]),
            f"Cluster {context_id}", RESULTS_DIR / f"context_{context_id}_cm.png",
        )

    try:
        dataset_display = DATASET_PATH.resolve().relative_to(PROJECT_DIR).as_posix()
    except ValueError:
        dataset_display = "external dataset (local path omitted)"

    report = {
        "dataset": dataset_display,
        "holdout_rows": int(len(y_test)),
        "label_definition": "BENIGN=0; every non-BENIGN class is treated as attack",
        "baseline_global_random_forest": baseline_scores,
        "kmeans_random_forest_experts": context_scores,
        "context_metrics": per_context,
        "note": (
            "Metrics are for this deterministic holdout split. Random Forest class probabilities "
            "are not calibrated confidence estimates. Cluster IDs are unsupervised and do not "
            "identify device types by themselves."
        ),
    }
    with (RESULTS_DIR / "evaluation_report.json").open("w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    with (RESULTS_DIR / "evaluation_report.txt").open("w", encoding="utf-8") as f:
        f.write("AI-Powered Network Analysis Platform — Evaluation Report\n")
        f.write(f"Dataset: {dataset_display}\nHoldout rows: {len(y_test)}\n\n")
        for name, scores in [
            ("Global Random Forest baseline", baseline_scores),
            ("K-Means + Random Forest experts", context_scores),
        ]:
            f.write(name + "\n")
            for metric, value in scores.items():
                f.write(f"  {metric}: {value:.4f}\n")
            f.write("\n")
        f.write("Per-cluster results\n")
        for context_id, scores in per_context.items():
            f.write(f"  Cluster {context_id}: {json.dumps(scores)}\n")
        f.write("\nProbabilities are not calibrated confidence estimates.\n")
        f.write("Cluster IDs are unsupervised and are not device-type labels.\n")

    print(json.dumps(report, indent=2))
    print(f"\nSaved fresh metrics and confusion matrices to {RESULTS_DIR}")


if __name__ == "__main__":
    main()
