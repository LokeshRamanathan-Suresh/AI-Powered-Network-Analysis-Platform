# Model Artifacts

Run `python content_aware_ides.py` from the repository root to generate the local model files.

Required by the API:

- `scaler.joblib` — fitted feature scaler.
- `kmeans_router.joblib` — fitted three-cluster router.
- `expert_model_0.joblib`, `expert_model_1.joblib`, `expert_model_2.joblib` — one Random Forest expert per cluster.
- `label_mapping.json` — training label-to-class mapping (`BENIGN` is class `0`).
- `model_metadata.json` — ordered feature schema and training metadata.

The training script also saves `baseline_model.joblib` for holdout comparison in `evaluation.py`. All `.joblib` files are ignored by Git because they are generated locally and may depend on the installed scikit-learn version.

When required artifacts are missing or incompatible, the API reports `inference_mode: simulation`; simulation responses are randomized demonstrations, not model predictions.
