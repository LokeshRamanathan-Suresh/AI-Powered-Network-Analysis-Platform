"""Train the K-Means + Random Forest expert pipeline.

The bundled 10,000-row sample is the default so a fresh clone can reproduce
an end-to-end demonstration. Set DATASET_PATH to use a larger local dataset.
"""
from __future__ import annotations

import json
import logging
import os
from pathlib import Path
from typing import Dict, Tuple

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.cluster import KMeans
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.preprocessing import StandardScaler

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

PROJECT_DIR = Path(__file__).resolve().parent
DEFAULT_DATASET = PROJECT_DIR / "frontend" / "public" / "dataset.csv"
MODELS_DIR = PROJECT_DIR / "models"
FEATURE_COUNT = 39
RANDOM_STATE = 42
TEST_SIZE = 0.20
SAMPLE_SIZE = 50_000


def load_and_preprocess_data(
    file_path: str | Path, sample_size: int = SAMPLE_SIZE
) -> Tuple[pd.DataFrame, np.ndarray, Dict[str, int]]:
    """Load 39 numeric features, remove invalid rows, and encode BENIGN as 0."""
    path = Path(file_path).expanduser()
    if not path.is_absolute():
        path = PROJECT_DIR / path
    if not path.is_file():
        raise FileNotFoundError(
            f"Dataset not found: {path}. Set DATASET_PATH or use the bundled sample at "
            "frontend/public/dataset.csv."
        )

    logger.info("Loading dataset: %s", path)
    df = pd.read_csv(path)
    if df.empty:
        raise ValueError("The dataset is empty.")

    target_col = "Label" if "Label" in df.columns else df.columns[-1]
    feature_cols = [column for column in df.columns if column != target_col]
    if len(feature_cols) != FEATURE_COUNT:
        raise ValueError(
            f"Expected {FEATURE_COUNT} feature columns plus one label column; "
            f"found {len(feature_cols)} features and target '{target_col}'."
        )

    X = df[feature_cols].apply(pd.to_numeric, errors="coerce")
    X = X.replace([np.inf, -np.inf], np.nan)
    labels = df[target_col].astype("string").str.strip().str.upper()
    valid = X.notna().all(axis=1) & labels.notna() & labels.ne("")
    X = X.loc[valid].astype(np.float64)
    labels = labels.loc[valid]

    if sample_size and len(X) > sample_size:
        sampled_index = X.sample(n=sample_size, random_state=RANDOM_STATE).index
        X = X.loc[sampled_index]
        labels = labels.loc[sampled_index]

    counts = labels.value_counts()
    rare = counts[counts < 2]
    if not rare.empty:
        raise ValueError(
            "Every label needs at least two valid examples for a stratified train/test split. "
            f"Rare labels: {rare.to_dict()}. Use a larger dataset."
        )
    if "BENIGN" not in set(labels):
        raise ValueError("The dataset must contain a BENIGN label.")

    label_mapping = {"BENIGN": 0}
    for label in sorted(set(labels) - {"BENIGN"}):
        label_mapping[label] = len(label_mapping)
    y = labels.map(label_mapping).to_numpy(dtype=np.int64)

    logger.info(
        "Prepared %s valid rows, %s features, %s classes. Removed %s invalid rows.",
        len(X), X.shape[1], len(label_mapping), len(df) - len(X),
    )
    return X, y, label_mapping
def grouped_train_test_split(X: pd.DataFrame, y: np.ndarray):
    """Create a deterministic stratified split that keeps identical feature
    vectors together in either training or testing.
    """
    if len(X) != len(y):
        raise ValueError("Feature and label counts do not match.")

    _, groups = np.unique(
        X.to_numpy(dtype=np.float64),
        axis=0,
        return_inverse=True,
    )

    binary_targets = (np.asarray(y) != 0).astype(np.int8)

    splitter = StratifiedGroupKFold(
        n_splits=5,
        shuffle=True,
        random_state=RANDOM_STATE,
    )

    train_indices, test_indices = next(
        splitter.split(X, binary_targets, groups)
    )

    if set(groups[train_indices]) & set(groups[test_indices]):
        raise RuntimeError("Identical feature groups crossed the data split.")

    missing_train = np.setdiff1d(
        np.unique(y),
        np.unique(y[train_indices]),
    )

    if len(missing_train):
        raise ValueError(
            "Some classes are missing from training after grouped splitting. "
            "Use a larger dataset with more distinct feature groups."
        )

    return train_indices, test_indices


def binary_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, float]:
    """Evaluate benign-vs-attack performance using the fixed BENIGN=0 mapping."""
    truth = (np.asarray(y_true) != 0).astype(int)
    pred = (np.asarray(y_pred) != 0).astype(int)
    return {
        "accuracy": float(accuracy_score(truth, pred)),
        "precision": float(precision_score(truth, pred, zero_division=0)),
        "recall": float(recall_score(truth, pred, zero_division=0)),
        "f1": float(f1_score(truth, pred, zero_division=0)),
    }


def train_models(X_train: np.ndarray, y_train: np.ndarray):
    """Fit a global baseline, K-Means router, and three context experts."""
    baseline = RandomForestClassifier(
        n_estimators=100, random_state=RANDOM_STATE, n_jobs=-1
    )
    baseline.fit(X_train, y_train)

    router = KMeans(n_clusters=3, random_state=RANDOM_STATE, n_init=10)
    train_contexts = router.fit_predict(X_train)

    experts = {}
    for context_id in range(3):
        mask = train_contexts == context_id
        if not np.any(mask):
            raise RuntimeError(f"K-Means produced an empty training cluster: {context_id}.")
        expert = RandomForestClassifier(
            n_estimators=100, random_state=RANDOM_STATE, n_jobs=-1
        )
        expert.fit(X_train[mask], y_train[mask])
        experts[context_id] = expert
        logger.info("Trained expert %s on %s rows.", context_id, int(mask.sum()))

    return baseline, router, experts


def predict_context_aware(X: np.ndarray, router, experts) -> Tuple[np.ndarray, np.ndarray]:
    contexts = router.predict(X).astype(int)
    predictions = np.empty(len(X), dtype=np.int64)
    for context_id in range(3):
        mask = contexts == context_id
        if np.any(mask):
            expert = experts.get(context_id)
            if expert is None:
                raise RuntimeError(f"Missing expert model for context {context_id}.")
            predictions[mask] = expert.predict(X[mask]).astype(np.int64)
    return predictions, contexts


def main() -> None:
    dataset_path = os.getenv("DATASET_PATH", str(DEFAULT_DATASET))
    X, y, label_mapping = load_and_preprocess_data(dataset_path)
    train_indices, test_indices = grouped_train_test_split(X, y)

    X_train = X.iloc[train_indices]
    X_test = X.iloc[test_indices]

    y_train = y[train_indices]
    y_test = y[test_indices]

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    logger.info("Training baseline and context-aware models...")
    baseline, router, experts = train_models(X_train_scaled, y_train)
    baseline_pred = baseline.predict(X_test_scaled)
    context_pred, test_contexts = predict_context_aware(X_test_scaled, router, experts)

    baseline_scores = binary_metrics(y_test, baseline_pred)
    context_scores = binary_metrics(y_test, context_pred)
    logger.info("Holdout split: %s train / %s test rows", len(X_train), len(X_test))
    logger.info("Global Random Forest baseline: %s", baseline_scores)
    logger.info("K-Means + expert pipeline: %s", context_scores)
    logger.info(
        "Accuracy difference (context-aware minus baseline): %.4f percentage points",
        (context_scores["accuracy"] - baseline_scores["accuracy"]) * 100,
    )

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(scaler, MODELS_DIR / "scaler.joblib")
    joblib.dump(router, MODELS_DIR / "kmeans_router.joblib")
    joblib.dump(baseline, MODELS_DIR / "baseline_model.joblib")
    for context_id, expert in experts.items():
        joblib.dump(expert, MODELS_DIR / f"expert_model_{context_id}.joblib")

    with (MODELS_DIR / "label_mapping.json").open("w", encoding="utf-8") as f:
        json.dump(label_mapping, f, indent=2, sort_keys=True)
    metadata = {
        "feature_columns": list(X.columns),
        "feature_count": FEATURE_COUNT,
        "label_column": "Label",
        "benign_label": "BENIGN",
        "benign_class_id": 0,
        "cluster_count": 3,
        "sample_rows_used": int(len(X)),
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "random_state": RANDOM_STATE,
        "test_size": TEST_SIZE,
        "scikit_learn_version": sklearn.__version__,
        "baseline_metrics": baseline_scores,
        "context_aware_metrics": context_scores,
    }
    with (MODELS_DIR / "model_metadata.json").open("w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    logger.info("Saved model artifacts and metadata to %s", MODELS_DIR)
    logger.info("Restart the FastAPI process so it loads the new artifacts.")


if __name__ == "__main__":
    main()
