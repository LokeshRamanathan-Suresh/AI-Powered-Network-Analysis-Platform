# AI-Powered Network Analysis Platform

**AI-Powered Network Analysis Platform**

AI-Powered Network Analysis Platform is a research-oriented, full-stack prototype for analyzing IoT network traffic with a context-aware machine-learning architecture. It combines a React dashboard, FastAPI backend, K-Means clustering, and context-specific Random Forest classifiers.

## Features

- Context-aware network traffic classification using K-Means and Random Forest.
- React dashboard with dataset-driven traffic playback.
- FastAPI REST API for packet inspection and traffic statistics.
- Auth0 authentication integration.
- Predicted attack labels and threat-level explanations.
- Evaluation scripts and saved confusion matrices.

## Project Scope

- The dashboard uses a bundled 10,000-row CSV sample for demonstration.
- The application does not capture live network traffic.
- The complete CIC IoT Dataset 2023 is not included.
- Trained model binaries are generated locally and excluded from Git because of their size.
- If the required model artifacts are unavailable, the API may use a simulation fallback. Simulation output is not an actual model prediction.
- IP isolation is application-level in-memory state; it does not configure an operating-system firewall.

## Architecture

React + Vite Dashboard → FastAPI Backend → 39-Feature Validation → StandardScaler → K-Means Context Router → Three Expert Random Forest Models → Predicted Traffic Class → Threat Explanation

## Getting Started

### Prerequisites

- Python 3.11
- Node.js and npm
- Git

### 1. Start the Backend

From the project root:

```bash
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.api:app --reload --port 8000
```

The API is available at `http://localhost:8000`.
Interactive API documentation is available at `http://localhost:8000/docs`.

### 2. Start the Frontend

Open a second terminal window:

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

### 3. Configure Authentication and Maps

Set your own values in `frontend/.env`:

- `VITE_AUTH0_DOMAIN`
- `VITE_AUTH0_CLIENT_ID`
- `VITE_MAPBOX_TOKEN`

Use your own service credentials. Do not commit `.env` files or private credentials. The frontend supports demonstration mode when Auth0 credentials are not configured.

## Model Artifacts

The API expects the following files in `models/`:

- `scaler.joblib`
- `kmeans_router.joblib`
- `expert_model_0.joblib`
- `expert_model_1.joblib`
- `expert_model_2.joblib`
- `label_mapping.json`

The `.joblib` files are generated locally and excluded from Git. See [`models/README.md`](models/README.md) for details. Actual model inference requires the complete compatible artifact set.

## Development Checks

Run frontend checks from the `frontend/` directory:

```bash
npm run lint
npm run build
```

Run the backend syntax check from the project root:

```bash
python -m py_compile app/api.py
```

## Dataset Reference

The project uses the CIC IoT Dataset 2023 for network-traffic research. The full dataset is not bundled with this repository.

Neto et al., “CICIoT2023: A real-time dataset and benchmark for large-scale attacks in IoT environment,” *Sensors*, 2023. https://doi.org/10.3390/s23135941

## Disclaimer

AI-Powered Network Analysis Platform is an academic/research prototype and is not a production network-security or firewall product. Results depend on the dataset, preprocessing, trained artifacts, and evaluation setup.
