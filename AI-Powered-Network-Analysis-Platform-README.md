<div align="center">

# AI-Powered Network Analysis Platform

### Context-aware machine learning for IoT network-flow classification

[![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=20232A)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.165.2-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Vite](https://img.shields.io/badge/Vite-8.4.1-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![scikit--learn](https://img.shields.io/badge/scikit--learn-1.9.1-F7931E?logo=scikitlearn&logoColor=white)](https://scikit-learn.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A full-stack research prototype that combines a React dashboard, a FastAPI inference service, and a context-aware machine-learning pipeline to classify precomputed IoT network-flow features.

</div>

> **Project scope:** This application analyzes supplied 39-feature flow vectors and replays a bundled CSV demonstration dataset. It does **not** capture packets from a live network interface, extract flow features from PCAP files, block real network traffic, configure a firewall, or enforce VLAN isolation. It is an academic/research prototype, not a production intrusion-prevention system.

**Contents:** [Overview](#overview) · [Capabilities](#key-capabilities) · [Architecture](#system-architecture) · [Model pipeline](#model-pipeline) · [Evaluation](#evaluation-methodology-and-results) · [Setup](#local-setup) · [API](#api-reference) · [Limitations](#important-implementation-notes-and-limitations)

---

## Overview

The platform explores a context-aware classification approach for network traffic. Instead of relying only on one global classifier, the model pipeline first assigns each standardized feature vector to one of three unsupervised K-Means clusters. A cluster-specific Random Forest expert then predicts the dataset label.

A separate global Random Forest model is trained as a baseline so the context-aware approach can be compared against a single-model alternative using the same deterministic holdout split.

The repository includes:

- A **React + Vite dashboard** for replaying sample network flows and reviewing classification activity.
- A **FastAPI service** that validates feature vectors and serves model predictions.
- A **training pipeline** that builds the scaler, K-Means router, global baseline, and three expert classifiers.
- An **evaluation pipeline** that recreates the training split and writes metrics, JSON/text reports, and confusion matrices.

## At a glance

| Area | Implementation |
|---|---|
| Frontend | React 19, Vite 8, JavaScript, Chart.js, Lucide React |
| API | Python 3.11, FastAPI, Uvicorn, Pydantic |
| Preprocessing | pandas, NumPy, `StandardScaler` |
| Context routing | scikit-learn K-Means, 3 clusters |
| Classification | Random Forest baseline + 3 cluster-specific Random Forest experts |
| Model persistence | Joblib; generated model artifacts remain local and are excluded from Git |
| Evaluation | Accuracy, precision, recall, F1-score, confusion matrices |
| Visual reporting | Chart.js in the dashboard; Matplotlib and Seaborn in evaluation outputs |
| Optional authentication | Auth0 React integration; demo navigation works without Auth0 credentials |
| Demonstration data | 10,000-row CSV sample based on CIC IoT Dataset 2023 |

## Key capabilities

- **39-feature input validation:** accepts exactly 39 finite numeric network-flow features in the dataset's column order.
- **Context-aware inference:** standardizes each feature vector, assigns a K-Means cluster, and invokes the corresponding Random Forest expert.
- **Baseline comparison:** trains a global Random Forest model for comparison with the routed expert architecture.
- **Dataset-label mapping:** preserves the original attack label names and encodes `BENIGN` as class `0`.
- **Classification explanations:** returns the predicted dataset label, cluster ID, Random Forest class-vote fraction, a rule-based explanation, and an application status tier.
- **Interactive dashboard:** displays the sample inspection feed, alert ticker, threat charts, session metrics, and cluster activity.
- **CSV export:** exports the current dashboard event log.
- **Explicit inference-mode reporting:** the API and dashboard distinguish trained-model inference from the randomized simulation fallback.
- **Reproducible evaluation:** training and evaluation share a deterministic, group-aware split so identical feature vectors do not cross the training/test boundary.

## System architecture

### Runtime inference architecture

The browser reads rows from the bundled CSV and submits them to the API as demonstration flow records. The API validates the request and runs the trained model pipeline when all required model artifacts are available.

```mermaid
flowchart LR
    subgraph Presentation["Presentation layer · React + Vite"]
        CSV["Bundled CSV sample<br/>39 features + Label"]
        DASH["Network analysis dashboard<br/>Feed · Alerts · Charts · Session metrics"]
        EXPORT["CSV event-log export"]
        CSV --> DASH
        DASH --> EXPORT
    end

    subgraph API["Application layer · FastAPI"]
        HEALTH["GET /health<br/>GET /stats"]
        INSPECT["POST /inspect"]
        VALIDATE["Validate 39 finite numeric features"]
        LOADED{"All required model artifacts loaded?"}
        INSPECT --> VALIDATE --> LOADED
    end

    subgraph ML["Inference pipeline · scikit-learn"]
        SCALE["StandardScaler"]
        ROUTER["K-Means router<br/>3 unsupervised clusters"]
        EXPERTS["Cluster-specific Random Forest expert<br/>Expert 0 · Expert 1 · Expert 2"]
        MAP["Map predicted class to dataset label<br/>BENIGN = 0"]
        OUTPUT["Class-vote fraction<br/>Cluster ID · Explanation · Status tier"]
        SCALE --> ROUTER --> EXPERTS --> MAP --> OUTPUT
    end

    SIM["Randomized simulation fallback<br/>Not a machine-learning prediction"]
    RESPONSE["JSON response"]
    STATE["Process-local counters<br/>Application blocklist / isolation lists"]

    DASH -.->|"Health and status polling"| HEALTH
    DASH -->|"JSON: source_ip + 39 features"| INSPECT
    LOADED -->|"Yes"| SCALE
    LOADED -->|"No"| SIM
    OUTPUT --> RESPONSE
    SIM --> RESPONSE
    RESPONSE --> DASH
    OUTPUT --> STATE
    SIM --> STATE
```

**Runtime behavior:** the dashboard cycles through the bundled sample at approximately one flow every two seconds. It generates demonstration source-IP values for these sample records; these are not addresses observed from a live network. The API's blocklist and isolation collections are in-memory application state and reset when the API process restarts.

### Training and evaluation architecture

Training and evaluation call the same split function. Exact duplicate 39-feature vectors are assigned to one group so that a repeated vector cannot appear in both training and test partitions. Stratification is performed on the binary target (`BENIGN` versus `ATTACK`); the original multiclass labels remain available to train the classifiers.

```mermaid
flowchart TD
    DATA["frontend/public/dataset.csv<br/>10,000 rows · 39 features · Label"]
    CLEAN["Load and clean data<br/>Numeric conversion · Remove invalid rows"]
    LABEL["Encode labels<br/>BENIGN = 0 · Attack labels = 1..N"]
    GROUP["Group identical 39-feature vectors"]
    SPLIT["StratifiedGroupKFold<br/>5 folds · shuffle · random_state = 42<br/>Use first fold as the ≈80/20 holdout"]
    TRAIN["Training partition"]
    TEST["Test partition"]
    SCALER["Fit StandardScaler<br/>on training features only"]
    TRAIN_X["Transform training features"]
    TEST_X["Transform test features<br/>with the fitted scaler"]
    BASE["Global Random Forest baseline<br/>100 trees"]
    KMEANS["Fit K-Means router<br/>3 clusters"]
    EXPERT["Fit one Random Forest expert<br/>per training cluster · 100 trees each"]
    ARTIFACTS["Local model artifacts<br/>Scaler · Router · Experts · Label mapping · Metadata"]
    EVAL["Evaluate both classifiers<br/>BENIGN vs. ATTACK metrics"]
    REPORT["results/<br/>JSON + text report + confusion matrices"]

    DATA --> CLEAN --> LABEL
    CLEAN --> GROUP
    LABEL --> SPLIT
    GROUP --> SPLIT
    SPLIT --> TRAIN
    SPLIT --> TEST
    TRAIN --> SCALER --> TRAIN_X
    TEST --> TEST_X
    SCALER --> TEST_X
    TRAIN_X --> BASE
    TRAIN_X --> KMEANS --> EXPERT
    SCALER --> ARTIFACTS
    KMEANS --> ARTIFACTS
    BASE --> ARTIFACTS
    EXPERT --> ARTIFACTS
    TEST_X --> EVAL
    BASE --> EVAL
    EXPERT --> EVAL
    EVAL --> REPORT
```

### Model inference sequence

1. The frontend sends `source_ip` and a 39-value `features` array to `POST /inspect`.
2. FastAPI checks the feature count and rejects non-numeric or non-finite input.
3. The saved scaler transforms the vector using the training feature schema.
4. K-Means assigns the vector to one of three clusters.
5. The corresponding Random Forest expert predicts the dataset class.
6. The API maps the class ID to its dataset label and derives the binary `BENIGN`/`ATTACK` outcome.
7. The API returns a JSON result with the cluster, class-vote fraction, explanation, inference mode, and application status.

## Model pipeline

### Input and preprocessing

The bundled file is `frontend/public/dataset.csv`. It contains 10,000 rows, 39 numeric feature columns, and a target column named `Label`. The training code:

- converts feature columns to numeric values;
- removes rows with missing, non-numeric, or non-finite feature values and empty labels;
- preserves the dataset feature-column order in the saved metadata;
- encodes `BENIGN` as class `0` and assigns deterministic IDs to the remaining labels;
- uses a maximum sample size of 50,000 rows when a larger dataset is supplied.

### Context-aware classifier

| Stage | Method | Purpose |
|---|---|---|
| Scaling | `StandardScaler` | Fits on the training partition and transforms both partitions |
| Context assignment | `KMeans(n_clusters=3)` | Learns three feature-space clusters |
| Expert classification | 3 × `RandomForestClassifier(n_estimators=100)` | Each expert is trained on the training rows assigned to its cluster |
| Label interpretation | Saved label mapping | Converts model class IDs back to dataset labels |

A separate global `RandomForestClassifier` with 100 trees is trained on the same scaled training data as a baseline. The API uses the K-Means router and cluster-specific experts for context-aware inference; the global model is used for the offline comparison in `evaluation.py`.

### Generated model artifacts

After training, the following local files are created under `models/`:

| Artifact | Purpose |
|---|---|
| `scaler.joblib` | Fitted feature scaler |
| `kmeans_router.joblib` | Fitted 3-cluster K-Means router |
| `expert_model_0.joblib` – `expert_model_2.joblib` | Cluster-specific Random Forest experts |
| `baseline_model.joblib` | Global Random Forest comparison model |
| `label_mapping.json` | Dataset label-to-class mapping; `BENIGN` is `0` |
| `model_metadata.json` | Feature order, feature count, split details, versions, and training metrics |

The generated `.joblib` files and `model_metadata.json` are intentionally excluded from Git. A fresh clone must train the models locally before it can perform trained-model inference.

## Evaluation methodology and results

### Split design

- **Dataset:** bundled 10,000-row sample.
- **Split:** first fold from `StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)`, producing an approximately 80/20 train/test partition.
- **Grouping:** identical 39-feature vectors are kept in the same partition.
- **Stratification target:** binary `BENIGN` versus `ATTACK`.
- **Scaling:** fitted on training data only; the test partition is transformed with that fitted scaler.
- **Metric definition:** multiclass model predictions are converted to binary outcomes for the reported accuracy, precision, recall, and F1-score.

### Included sample results

The checked-in report and confusion matrices were produced with the pinned dependencies and the bundled dataset.

| Binary metric (`BENIGN` vs. all attacks) | Global Random Forest | K-Means + experts |
|---|---:|---:|
| Accuracy | **98.80%** | 98.40% |
| Precision | **99.79%** | 99.74% |
| Recall | **98.98%** | 98.62% |
| F1-score | **99.38%** | 99.18% |

On this particular split, the global Random Forest baseline performs slightly better on all four reported binary metrics. The context-aware architecture is included as the approach being investigated, not because it outperforms the baseline on every measure.

### Per-cluster results for the context-aware model

| Cluster | Test rows | Binary accuracy | Binary F1-score |
|---|---:|---:|---:|
| Cluster 0 | 1,673 | 99.76% | 99.88% |
| Cluster 1 | 149 | 81.21% | 85.71% |
| Cluster 2 | 178 | 100.00% | 100.00% |

Cluster IDs are unsupervised group identifiers, not device types. The lower result for Cluster 1 is retained in the report for transparency.

> **Evaluation limitations:** The test partition contains 27 of the dataset's 28 fine-grained labels, while all 28 labels are represented in training. The reported headline metrics evaluate `BENIGN` versus `ATTACK`; they do not establish performance for every individual attack subtype. The sample also contains repeated feature vectors with some conflicting attack-subtype labels; grouping prevents identical vectors from crossing the split, and the inspected repeated groups did not mix `BENIGN` and `ATTACK`. These are results from one deterministic holdout split on a demonstration sample—not production-security performance guarantees or a substitute for evaluation on a representative, independently collected dataset.

## Local setup

### Prerequisites

- Python **3.11**
- Node.js **20.19+** or **22.12+** (Vite 8 requirement)
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/LokeshRamanathan-Suresh/AI-Powered-Network-Analysis-Platform.git
cd AI-Powered-Network-Analysis-Platform
```

### 2. Create a Python environment and install dependencies

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

### 3. Train the models

Run from the repository root:

```bash
python content_aware_ides.py
```

The script uses `frontend/public/dataset.csv` by default. It creates the local model artifacts described above. Training is required for real model inference; without compatible artifacts, the API starts in explicitly labelled simulation mode.

To use a compatible local dataset instead:

```bash
DATASET_PATH="/absolute/path/to/dataset.csv" python content_aware_ides.py
```

The file must contain 39 numeric feature columns and a `Label` target column (or the target as the last column). It must include a `BENIGN` label. For a custom dataset, use the same `DATASET_PATH` when running evaluation.

### 4. Evaluate the trained models

Run from the repository root:

```bash
python evaluation.py
```

The evaluator loads the saved scaler and classifiers, recreates the same grouped split, and writes the following files to `results/`:

- `evaluation_report.json`
- `evaluation_report.txt`
- `baseline_cm.png`
- `global_cm.png`
- `context_0_cm.png`, `context_1_cm.png`, and `context_2_cm.png` when the corresponding clusters contain test rows

### 5. Start the FastAPI service

From the repository root, with the Python environment active:

```bash
uvicorn app.api:app --reload --port 8000
```

The service is available at:

- Health: <http://localhost:8000/health>
- Statistics: <http://localhost:8000/stats>
- Interactive API documentation: <http://localhost:8000/docs>

Check `/health` before using the dashboard. For trained inference, it should report `models_loaded: true` and `inference_mode: "model"`.

### 6. Configure and start the frontend

Open a second terminal at the repository root. Activate the same virtual environment if desired, then run:

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Open the local URL printed by Vite, normally <http://localhost:5173>. Keep the FastAPI service running in the first terminal.

For a production frontend bundle:

```bash
cd frontend
npm run lint
npm run build
```

Vite writes the production build to `frontend/dist/`.

## Environment configuration

`frontend/.env.example` contains placeholders and local defaults:

| Variable | Purpose | Required for basic demo |
|---|---|---|
| `VITE_API_BASE_URL` | FastAPI base URL; defaults to `http://localhost:8000` | No for local default |
| `VITE_AUTH0_DOMAIN` | Auth0 tenant domain | No |
| `VITE_AUTH0_CLIENT_ID` | Auth0 application client ID | No |

Auth0 is optional. Without valid Auth0 values, the application uses its demo navigation flow. Variables prefixed with `VITE_` are bundled into browser-side code; do not place private secrets in them. Never commit a real `.env` file.

## API reference

The FastAPI service exposes three application endpoints.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Service status, model-loading state, inference mode, feature count, and process-local list counts |
| `GET` | `/stats` | Process-local classification counters and average class-vote fraction |
| `POST` | `/inspect` | Validate and classify one 39-feature flow vector |

### `POST /inspect` request

```json
{
  "source_ip": "192.0.2.10",
  "features": [
    0.0, 6.0, 64.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
    0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
    0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 1.0,
    6000.0, 60.0, 60.0, 60.0, 0.0, 60.0, 0.0001, 100.0, 0.0
  ]
}
```

The `features` array must contain exactly 39 finite numeric values in the same order as the CSV feature columns. The example values are illustrative; they are not a recommended or validated feature profile for a particular device or attack.

### Response fields

A successful response includes:

- `Security Status` and `Is Attack`
- `Threat Level` and `Mitigation`
- `Device Context` (K-Means cluster ID)
- `Class Probability` (Random Forest class-vote fraction, formatted as a percentage)
- `Explanation`
- `Attack Type` and, for attack predictions, `Attack Category`
- `Inference Mode` (`model` or `simulation`)

### Error behavior

| HTTP status | Meaning |
|---|---|
| `400` | Feature values are non-numeric, non-finite, or not exactly 39 values |
| `403` | The supplied source IP is already in the process-local application blocklist |
| `503` | Model inference failed; the API does not manufacture a safe/benign verdict |

## Important implementation notes and limitations

- **No live packet capture:** the platform does not read a network interface, parse PCAP files, or extract flow features. The frontend replays a bundled CSV sample.
- **No real network enforcement:** blocklist and isolation lists are in-memory application collections. They do not configure an operating-system firewall, block packets, or enforce VLAN isolation.
- **Process-local state:** API counters and application lists reset when the FastAPI process restarts; they are not a persistent audit store.
- **Simulation fallback:** if the trained artifacts are missing or incompatible, the API returns randomized demonstration outcomes and reports `inference_mode: "simulation"`. These results are not model predictions.
- **Uncalibrated probabilities:** Random Forest `predict_proba` values are class-vote fractions. They are not calibrated probabilities or guaranteed security confidence scores.
- **Prototype status tiers:** the application maps class-vote fractions to review/block/isolation display tiers. These thresholds are illustrative UI logic, not a validated security policy.
- **Unsupervised cluster IDs:** cluster `0`, `1`, or `2` does not identify a camera, thermostat, lock, or any other device category.
- **Local API scope:** the API CORS configuration permits local `localhost` and `127.0.0.1` development origins. The service does not provide production-grade authentication, rate limiting, or network enforcement.
- **Model portability:** generated Joblib artifacts can be sensitive to library versions. Retrain the artifacts in the target environment using the pinned dependencies rather than assuming a model binary from another environment will load unchanged.

## Development and security checks

Run from the repository root unless noted otherwise.

```bash
# Python syntax and dependency consistency
python -m py_compile app/api.py content_aware_ides.py evaluation.py data_exploration.py
python -m pip check

# Optional Python package vulnerability audit
python -m pip install pip-audit
pip-audit

# Frontend lint, production build, and dependency audit
cd frontend
npm run lint
npm run build
npm audit
```

## Dataset reference

The bundled sample is based on the **CIC IoT Dataset 2023**. The full research dataset is not included in this repository.

Neto et al. (2023). “CICIoT2023: A real-time dataset and benchmark for large-scale attacks in IoT environment.” *Sensors*, 23(13), 5941. <https://doi.org/10.3390/s23135941>

Obtain any additional dataset files from the provider and follow the dataset's terms and citation requirements.

## License

This project is distributed under the MIT License. See [`LICENSE`](LICENSE) for the full text.

## Responsible use

This project is intended for academic, educational, and research use. Network-flow labels and model explanations should be reviewed in context; a model output is not independent forensic confirmation. Do not deploy the prototype for consequential network enforcement without representative validation, calibrated risk thresholds, access controls, monitoring, and a documented operational security process.
