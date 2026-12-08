# AI-Powered Network Analysis Platform

**A context-aware machine-learning prototype for IoT network-flow classification.**

This repository contains a React dashboard and a FastAPI service that classify precomputed network-flow feature vectors. The machine-learning pipeline standardizes 39 numeric features, routes each row into one of three unsupervised K-Means clusters, and applies the corresponding Random Forest expert.

> **Fresh-clone behavior:** model binaries are not stored in Git. Train the models using the bundled sample before starting the API to get real model inference. Without those artifacts, the API runs an explicitly labelled randomized simulation mode.

## What the project does

- Accepts 39 numeric network-flow features through a FastAPI endpoint.
- Uses a fitted `StandardScaler` and three-cluster K-Means router.
- Uses one Random Forest classifier per learned cluster.
- Maps model class IDs to dataset labels (`BENIGN` is class `0`).
- Returns the predicted label, cluster ID, class probability, and a rule-based explanation.
- Provides a React dashboard for replaying a sample CSV and viewing the API results.
- Compares a global Random Forest baseline with the context-aware pipeline on a deterministic holdout split.

## What it does not do

- It does not capture packets from a live network interface or extract flow features from a packet capture.
- The bundled dashboard data is a CSV demonstration sample, not a live network stream.
- The application blacklist and isolation lists are in-memory state only. They do not change an operating-system firewall, block real network traffic, or enforce VLAN isolation.
- The API explanation is rule-based text built around the predicted dataset label. SHAP is used only by the separate optional exploration script; it is not part of API inference.
- Random Forest `predict_proba` values are class vote fractions, not calibrated probabilities or guaranteed security confidence scores.
- K-Means cluster IDs are unsupervised labels. They do not inherently identify cameras, thermostats, locks, or other device types.

## Architecture

```text
React + Vite Dashboard
        |  HTTP / JSON
        v
FastAPI: POST /inspect
        |
39 finite numeric features
        |
StandardScaler
        |
K-Means router (3 clusters)
        |-------------------|-------------------|
        v                   v                   v
Random Forest 0       Random Forest 1       Random Forest 2
        |                   |                   |
        +-------------------+-------------------+
                            v
                Dataset label + cluster ID
                Class vote fraction + explanation
                            |
                            v
                     JSON API response
```

## Technology stack

| Layer | Tools |
|---|---|
| Frontend | React, Vite, JavaScript, Chart.js |
| Backend | Python, FastAPI, Uvicorn |
| Machine learning | scikit-learn, K-Means, Random Forest |
| Data processing | NumPy, Pandas |
| Model persistence | Joblib |
| Evaluation | scikit-learn metrics, Matplotlib, Seaborn |
| Optional exploration | SHAP (separate baseline-analysis script) |
| Authentication | Optional Auth0 frontend integration |

## Project structure

```text
AI-Powered-Network-Analysis-Platform/
├── app/
│   └── api.py
├── frontend/
│   ├── public/dataset.csv       # 10,000-row dashboard/training sample
│   └── src/                     # React application and components
├── models/
│   ├── README.md
│   └── label_mapping.json       # BENIGN=0; attack labels follow
├── results/                    # Generated evaluation reports/plots
├── content_aware_ides.py        # Train baseline + K-Means experts
├── evaluation.py                # Evaluate the saved models on same split
├── data_exploration.py          # Optional baseline + SHAP exploration
├── requirements.txt
└── README.md
```

## Quick start

### Prerequisites

- Python 3.11
- Node.js and npm
- Git

### 1. Clone and install Python dependencies

```bash
git clone https://github.com/LokeshRamanathan-Suresh/AI-Powered-Network-Analysis-Platform.git
cd AI-Powered-Network-Analysis-Platform

python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 2. Train the models first

The repository includes a 10,000-row sample at `frontend/public/dataset.csv`. The training script uses that file by default, cleans non-numeric/non-finite rows, preserves the 39-feature column order, and creates a deterministic stratified 80/20 split.

```bash
python content_aware_ides.py
```

This creates local files under `models/`, including the scaler, K-Means router, three expert models, a global baseline model, label mapping, and model metadata. The `.joblib` files and generated metadata are ignored by Git and are not uploaded.

To train with a larger compatible CIC IoT CSV instead, provide its path:

```bash
DATASET_PATH="/absolute/path/to/your_dataset.csv" python content_aware_ides.py
```

The training file must contain exactly 39 numeric feature columns and one target column named `Label` (or the target as its last column). The target must contain `BENIGN`; the pipeline encodes it as class `0` and all attack labels as separate classes.

### 3. Evaluate the saved models

Run evaluation using the same dataset path used for training:

```bash
python evaluation.py
```

For a custom dataset, set the same `DATASET_PATH` again. The evaluator recreates the deterministic stratified split, reports binary metrics (`BENIGN` versus all attack labels) for both the global baseline and context-aware pipeline, and writes confusion matrices plus text/JSON reports to `results/`.

**Do not assume the context-aware architecture is more accurate than the global baseline.** Use the generated report to determine how it performed on the dataset and split you actually ran.

### 4. Start the API

After training, start the API in the project root:

```bash
uvicorn app.api:app --reload --port 8000
```

- Health: `http://localhost:8000/health`
- API documentation: `http://localhost:8000/docs`
- Traffic statistics: `http://localhost:8000/stats`

The health endpoint reports `models_loaded` and `inference_mode`. Confirm `models_loaded: true` and `inference_mode: "model"` before treating results as model predictions.

### 5. Start the frontend

Open a second terminal, activate the same virtual environment only if needed, then run:

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Open the local Vite URL printed in the terminal (normally `http://localhost:5173`). If port 5173 is already in use, Vite may choose another port; the API CORS policy permits local `localhost` and `127.0.0.1` development ports.

## Environment variables

`frontend/.env.example` contains placeholders only:

| Variable | Purpose | Required for the basic demo? |
|---|---|---|
| `VITE_API_BASE_URL` | FastAPI base URL; defaults to `http://localhost:8000` | No, unless the API runs elsewhere |
| `VITE_AUTH0_DOMAIN` | Auth0 tenant domain | No |
| `VITE_AUTH0_CLIENT_ID` | Auth0 client ID | No |

Auth0 is optional. Without Auth0 credentials, the frontend offers its demo navigation flow. Do not place secrets in variables prefixed with `VITE_`; Vite exposes them to browser code. Never commit a real `.env` file.

## API

### `GET /health`

Returns service status, whether all trained artifacts loaded, inference mode (`model` or `simulation`), feature count, and in-memory application-list counts.

### `GET /stats`

Returns counts and the mean Random Forest class vote fraction accumulated since the API process started. These counters reset when the process restarts.

### `POST /inspect`

Example request:

```json
{
  "source_ip": "192.0.2.10",
  "features": [0.0, 6.0, 64.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 1.0, 6000.0, 60.0, 60.0, 60.0, 0.0, 60.0, 0.0001, 100.0, 0.0]
}
```

The feature array must contain exactly 39 finite numeric values in the same order as the dataset columns. The response includes `Is Attack`, `Attack Type`, `Attack Category` (for attack labels), `Device Context`, `Class Probability`, and `Inference Mode`. `Class Probability` is the predicted class's Random Forest vote fraction; it is not a calibrated probability or security confidence score.

HTTP 400 indicates invalid feature input; HTTP 403 indicates the source is already in the in-memory application blocklist (including isolated sources); HTTP 503 indicates model inference failed and no verdict was generated. The frontend displays these errors instead of converting them into a SAFE event.

## Evaluation methodology

- `BENIGN` is encoded as `0`; all nonzero classes are treated as attacks for binary metrics.
- Both models use the same deterministic, group-aware stratified split. Identical 39-feature vectors remain in the same partition, with stratification based on BENIGN versus ATTACK.
- Per-cluster confusion matrices and binary metrics are generated for the context-aware model.
- The included sample is small and has rare classes; metrics from it are demonstration results, not evidence of production security performance.
- The optional `data_exploration.py` script trains a separate baseline model and computes SHAP values for offline exploration. These SHAP values are not used by `/inspect`.

## Included sample evaluation

The evaluation report and confusion matrices were generated using the bundled 10,000-row sample and a deterministic, group-aware stratified 80/20 split.

Identical 39-feature vectors are kept together. Stratification is based on BENIGN versus ATTACK. The split contains 8,000 training rows and 2,000 test rows, with zero overlapping feature groups. All 28 classes are represented in training and 27 are represented in testing.

| Binary metric (BENIGN vs. all attacks) | Global Random Forest | K-Means + experts |
|---|---:|---:|
| Accuracy | 98.80% | 98.40% |
| Precision | 99.79% | 99.74% |
| Recall | 98.98% | 98.62% |
| F1-score | 99.38% | 99.18% |

On this particular split, the global Random Forest baseline performs slightly better across all four reported metrics. These are demonstration results, not production-security performance guarantees.

**Evaluation limitation:** The test set does not contain every fine-grained attack category. The reported metrics measure binary BENIGN-versus-ATTACK classification, not the performance of every individual attack category. Random Forest class vote fractions are not calibrated confidence estimates, and K-Means cluster IDs do not identify device types.

## Troubleshooting

- **`models_loaded: false`:** run `python content_aware_ides.py`, confirm the `.joblib` files and `model_metadata.json` exist in `models/`, then restart Uvicorn.
- **`inference_mode: simulation`:** the API is responding, but trained artifacts are missing or incompatible. Simulation responses are randomized and must not be interpreted as predictions.
- **HTTP 400:** confirm the request has exactly 39 numeric, finite feature values in dataset column order.
- **HTTP 503:** retrain models in the current Python environment, ensure the same feature schema is used, and restart the API.
- **API offline in the dashboard:** start Uvicorn first and verify `http://localhost:8000/health` loads.
- **Auth0 login unavailable:** Auth0 is optional; leave the placeholder credentials in `.env` to use the demo flow.

## Dataset reference

The sample is based on the CIC IoT Dataset 2023:

Neto et al. (2023), “CICIoT2023: A real-time dataset and benchmark for large-scale attacks in IoT environment,” *Sensors*, 23(13), 5941. https://doi.org/10.3390/s23135941

The full research dataset is not bundled with this repository. Use data obtained under the dataset provider's terms.

## Development checks

```bash
# Frontend
cd frontend
npm run lint
npm run build

# Backend (from repository root)
python -m py_compile app/api.py content_aware_ides.py data_exploration.py evaluation.py
python -m pip check
```

## License

See `LICENSE`.
