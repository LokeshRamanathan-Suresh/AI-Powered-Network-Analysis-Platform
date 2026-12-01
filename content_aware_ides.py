import joblib
import os
import json
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.cluster import KMeans
from sklearn.metrics import accuracy_score
from typing import Dict, Tuple, List
import logging

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

def load_and_preprocess_data(
    file_path: str, sample_size: int = 50000
) -> Tuple[pd.DataFrame, np.ndarray, Dict[str, int]]:
    """Load data and encode BENIGN as class 0, with attacks starting at 1."""
    logger.info("Loading and preparing data...")
    df = pd.read_csv(file_path)
    df = df.sample(n=min(sample_size, len(df)), random_state=42)
    df = df.dropna()

    target_col = df.columns[-1]
    X = df.drop(columns=[target_col])
    y = df[target_col].astype(str).str.strip().str.upper()
    X_numeric = X.select_dtypes(include=[np.number])

    classes = sorted(y.unique())
    if "BENIGN" not in classes:
        raise ValueError("The training dataset must contain a BENIGN label.")

    label_mapping = {"BENIGN": 0}
    for label in classes:
        if label != "BENIGN":
            label_mapping[label] = len(label_mapping)

    y_encoded = y.map(label_mapping).to_numpy(dtype=np.int64)

    logger.info(
        f"Dataset loaded: {len(df)} samples, "
        f"{len(X_numeric.columns)} features, target: {target_col}"
    )
    logger.info("BENIGN is encoded as class 0.")
    return X_numeric, y_encoded, label_mapping

def train_baseline_model(X_train: np.ndarray, X_test: np.ndarray, y_train: np.ndarray, y_test: np.ndarray) -> RandomForestClassifier:
    """Train and evaluate baseline Random Forest model."""
    logger.info("Training baseline model...")
    baseline_model = RandomForestClassifier(n_estimators=100, random_state=42, n_jobs=-1)
    baseline_model.fit(X_train, y_train)
    baseline_pred = baseline_model.predict(X_test)
    baseline_acc = accuracy_score(y_test, baseline_pred) * 100
    logger.info(f"Baseline Accuracy: {baseline_acc:.2f}%")
    return baseline_model

def create_context_aware_system(X_train_scaled: np.ndarray, y_train: np.ndarray, X_test_scaled: np.ndarray, y_test: np.ndarray) -> Tuple[KMeans, Dict[int, RandomForestClassifier], float]:
    """Create context-aware system with K-means clustering and expert models."""
    logger.info("Creating context-aware system with 3 device contexts...")

    kmeans = KMeans(n_clusters=3, random_state=42, n_init=10)
    train_contexts = kmeans.fit_predict(X_train_scaled)
    test_contexts = kmeans.predict(X_test_scaled)

    context_models = {}
    for context_id in range(3):
        logger.info(f"Training expert model for context {context_id}...")
        X_train_context = X_train_scaled[train_contexts == context_id]
        y_train_context = y_train[train_contexts == context_id]

        if len(y_train_context) > 0:
            rf = RandomForestClassifier(n_estimators=100, random_state=42, n_jobs=-1)
            rf.fit(X_train_context, y_train_context)
            context_models[context_id] = rf
        else:
            logger.warning(f"No training data for context {context_id}")

    # Evaluate
    y_pred_context = np.zeros_like(y_test)
    for context_id in range(3):
        mask = (test_contexts == context_id)
        if np.sum(mask) > 0 and context_id in context_models:
            X_test_mask = X_test_scaled[mask]
            y_pred_context[mask] = context_models[context_id].predict(X_test_mask)

    context_acc = accuracy_score(y_test, y_pred_context) * 100
    logger.info(f"Context-Aware Accuracy: {context_acc:.2f}%")
    return kmeans, context_models, context_acc

def save_models(models_dir: str, scaler: StandardScaler, kmeans: KMeans, context_models: Dict[int, RandomForestClassifier]) -> None:
    """Save trained models to disk."""
    os.makedirs(models_dir, exist_ok=True)

    joblib.dump(kmeans, os.path.join(models_dir, 'kmeans_router.joblib'))
    logger.info("Saved K-Means Router")

    for context_id, model in context_models.items():
        joblib.dump(model, os.path.join(models_dir, f'expert_model_{context_id}.joblib'))
        logger.info(f"Saved Expert Model {context_id}")

    joblib.dump(scaler, os.path.join(models_dir, 'scaler.joblib'))
    logger.info("Saved Scaler")

def main():
    # Configuration
    data_path = os.getenv("DATASET_PATH", "data/dataset.csv")
    models_dir = 'models'

    # Load and preprocess
    X_numeric, y_encoded, label_mapping = load_and_preprocess_data(data_path)

    # Split data
    X_train, X_test, y_train, y_test = train_test_split(X_numeric, y_encoded, test_size=0.2, random_state=42)

    # Scale features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # Baseline model
    baseline_model = train_baseline_model(X_train_scaled, X_test_scaled, y_train, y_test)

    # Context-aware system
    kmeans, context_models, context_acc = create_context_aware_system(X_train_scaled, y_train, X_test_scaled, y_test)

    # Results
    baseline_acc = accuracy_score(y_test, baseline_model.predict(X_test_scaled)) * 100
    improvement = context_acc - baseline_acc

    logger.info("=== RESEARCH RESULTS ===")
    if improvement > 0:
        logger.info(f"SUCCESS! Context-Aware model beat baseline by {improvement:.2f}%")
    else:
        logger.info(f"Context-Aware scored {improvement:.2f}% compared to baseline")

    # Save models
    save_models(models_dir, scaler, kmeans, context_models)
    with open(os.path.join(models_dir, "label_mapping.json"), "w", encoding="utf-8") as f:
        json.dump(label_mapping, f, indent=2, sort_keys=True)
    logger.info("Saved label mapping.")
    logger.info("All models saved successfully! AI is ready for deployment.")

if __name__ == "__main__":
    main()
