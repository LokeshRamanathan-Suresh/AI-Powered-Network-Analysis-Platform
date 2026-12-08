"""Optional baseline Random Forest and SHAP exploration (not used by the API)."""
from __future__ import annotations

import os
from pathlib import Path

import numpy as np
import shap
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

from content_aware_ides import DEFAULT_DATASET, RANDOM_STATE, load_and_preprocess_data


def main() -> None:
    dataset_path = os.getenv("DATASET_PATH", str(DEFAULT_DATASET))
    X, y, label_mapping = load_and_preprocess_data(dataset_path)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=RANDOM_STATE, stratify=y
    )

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    model = RandomForestClassifier(n_estimators=100, random_state=RANDOM_STATE, n_jobs=-1)
    model.fit(X_train_scaled, y_train)
    predictions = model.predict(X_test_scaled)
    id_to_label = {value: key for key, value in label_mapping.items()}
    labels = sorted(np.unique(np.concatenate([y_test, predictions])))
    target_names = [id_to_label[label] for label in labels]
    print(classification_report(y_test, predictions, labels=labels, target_names=target_names, zero_division=0))

    # SHAP is exploratory only; the FastAPI inference endpoint does not call SHAP.
    sample = X_test_scaled[: min(100, len(X_test_scaled))]
    if len(sample):
        explainer = shap.TreeExplainer(model)
        shap_values = explainer.shap_values(sample)
        print(f"Generated SHAP values for {len(sample)} holdout rows (exploratory baseline only).")
        print(f"SHAP output type: {type(shap_values).__name__}")


if __name__ == "__main__":
    main()
