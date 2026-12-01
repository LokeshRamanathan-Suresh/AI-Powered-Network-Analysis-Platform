# Model Artifacts

This directory contains the machine-learning artifacts used by the AI-Powered Network Analysis Platform FastAPI backend.

## Required artifacts

- `scaler.joblib` — feature standardization.
- `kmeans_router.joblib` — routes traffic to an expert model.
- `expert_model_0.joblib` — expert classifier 0.
- `expert_model_1.joblib` — expert classifier 1.
- `expert_model_2.joblib` — expert classifier 2.
- `label_mapping.json` — maps model class IDs to traffic labels.

## Model availability

The `.joblib` files are generated locally and excluded from Git because of their size. They must be generated using the project's training pipeline before running actual model inference.

When the required artifacts are unavailable, the API may use its clearly identified simulation fallback. Simulation output must not be interpreted as a real model prediction.
