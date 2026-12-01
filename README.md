# AI-Powered Network Analysis Platform

**A Context-Aware Machine Learning Framework for IoT Network Traffic Analysis**

AI-Powered Network Analysis Platform is a full-stack research prototype that analyzes Internet of Things (IoT) network traffic using a context-aware machine learning architecture. It combines a React dashboard, a FastAPI backend, K-Means clustering, and context-specific Random Forest classifiers to identify potentially malicious network traffic.

The system uses 39 numerical network-flow features to classify traffic and generate threat information through an interactive dashboard.

## Overview

IoT devices generate different network traffic patterns depending on their functionality. A single machine learning classifier may not represent these different behavioral patterns equally well.

This project explores a context-aware approach in which network traffic is first assigned to a behavioral cluster using K-Means. The corresponding Random Forest expert model then performs classification for that cluster.

The platform provides a web-based interface for exploring traffic, viewing detected threats, and inspecting model-generated classifications.

## Key Features

- **Context-Aware Classification:** Uses K-Means clustering to route network traffic into three behavioral contexts.
- **Expert Machine Learning Models:** Uses three Random Forest classifiers for context-specific traffic classification.
- **Feature Processing:** Processes 39 numerical network-flow features using a trained StandardScaler.
- **Interactive Dashboard:** React-based interface for viewing traffic activity, threat statistics, and network analysis visualizations.
- **REST API:** FastAPI backend for health checks, traffic statistics, and network-flow inspection.
- **Threat Explanations:** Provides readable explanations and threat categories based on the classification result.
- **IP Isolation State:** Maintains application-level IP blacklist and isolation state during execution.
- **Evaluation Tools:** Includes scripts for model evaluation, data exploration, and confusion-matrix generation.

## System Architecture

```text
             React + Vite Dashboard
                       |
                       | REST API
                       |
                FastAPI Backend
                       |
              Input Validation
              (39 Numerical Features)
                       |
                 StandardScaler
                       |
                K-Means Router
                    (K=3)
                       |
          +------------+------------+
          |            |            |
       Context 0    Context 1    Context 2
          |            |            |
       Random       Random       Random
       Forest       Forest       Forest
       Expert 0     Expert 1     Expert 2
          |            |            |
          +------------+------------+
                       |
               Predicted Class
                       |
             Threat Classification
                       |
             Explanation and Status
                       |
                API Response
                       |
               React Dashboard
```

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite |
| Backend | Python, FastAPI, Uvicorn |
| Machine Learning | Scikit-learn, Random Forest, K-Means |
| Data Processing | NumPy, Pandas |
| Model Persistence | Joblib |
| Visualization | Chart.js, Matplotlib, Seaborn |
| Authentication | Auth0 integration |
| Mapping | Mapbox configuration |

## Project Structure

```text
AI-Powered-Network-Analysis-Platform/
│
├── app/
│   └── api.py
│
├── frontend/
│   ├── public/
│   │   └── dataset.csv
│   ├── src/
│   │   ├── components/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── Root.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
│
├── models/
│   ├── README.md
│   └── label_mapping.json
│
├── results/
│   ├── context_0_cm.png
│   ├── context_1_cm.png
│   ├── context_2_cm.png
│   ├── global_cm.png
│   └── evaluation_report.txt
│
├── content_aware_ides.py
├── data_exploration.py
├── evaluation.py
├── requirements.txt
├── LICENSE
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.11
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/LokeshRamanathan-Suresh/AI-Powered-Network-Analysis-Platform.git

cd AI-Powered-Network-Analysis-Platform
```

### 2. Start the FastAPI Backend

Create and activate a Python virtual environment:

```bash
python3.11 -m venv .venv

source .venv/bin/activate
```

Install the Python dependencies:

```bash
python -m pip install --upgrade pip

pip install -r requirements.txt
```

Start the API server:

```bash
uvicorn app.api:app --reload --port 8000
```

The backend will be available at:

```text
http://localhost:8000
```

Interactive API documentation:

```text
http://localhost:8000/docs
```

### 3. Start the React Frontend

Open a second terminal window:

```bash
cd frontend
```

Install the frontend dependencies:

```bash
npm ci
```

Create the local environment file:

```bash
cp .env.example .env
```

Start the development server:

```bash
npm run dev
```

Open the local URL printed by Vite, usually:

```text
http://localhost:5173
```

## Environment Configuration

The frontend supports the following environment variables in `frontend/.env`:

| Variable | Purpose |
|---|---|
| `VITE_AUTH0_DOMAIN` | Auth0 application domain |
| `VITE_AUTH0_CLIENT_ID` | Auth0 client identifier |
| `VITE_MAPBOX_TOKEN` | Mapbox access token |

Use your own credentials when enabling the corresponding services.

The frontend supports a demonstration mode when Auth0 credentials are not configured.

**Security:** Never commit your actual `.env` file, access tokens, or private credentials. The repository includes only `.env.example` with placeholder values.

## Machine Learning Pipeline

The machine learning pipeline follows these stages:

1. **Feature Processing:** Loads numerical network-flow features and prepares the input data.
2. **Feature Scaling:** Standardizes the feature values using StandardScaler.
3. **Context Identification:** Uses K-Means clustering to assign each flow to one of three behavioral contexts.
4. **Expert Classification:** Passes the scaled feature vector to the corresponding Random Forest expert.
5. **Prediction Processing:** Maps the predicted class to its traffic label.
6. **Threat Reporting:** Produces a classification result with threat information and an explanation.

### Model Artifacts

The backend expects the following locally generated model artifacts:

```text
models/
├── scaler.joblib
├── kmeans_router.joblib
├── expert_model_0.joblib
├── expert_model_1.joblib
├── expert_model_2.joblib
└── label_mapping.json
```

The `.joblib` files are intentionally excluded from Git because of their size and environment-specific compatibility requirements.

The `label_mapping.json` file is included in the repository.

### Training Models

The complete training dataset is not included in this repository.

Obtain the required CIC IoT dataset and prepare a CSV containing the expected 39 numerical feature columns and the `Label` target column.

The training scripts default to:

```text
data/dataset.csv
```

Alternatively, specify another dataset location:

```bash
export DATASET_PATH="/absolute/path/to/dataset.csv"
```

Run the training pipeline from the project root:

```bash
python content_aware_ides.py
```

The training process generates the model artifacts required by the API.

After training, verify that all required model files are available in `models/`.

## API Endpoints

The FastAPI backend provides the following main endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Checks API and model-loading status |
| GET | `/stats` | Retrieves traffic and threat statistics |
| POST | `/inspect` | Inspects a network-flow feature vector |

The `/inspect` endpoint accepts a source IP address and a vector containing 39 numerical network-flow features.

Successful inference responses identify the classification result and whether the system used trained-model inference or simulation.

For complete request and response schemas, start the backend and visit `/docs`.

## Demonstration Dataset

The repository includes a 10,000-row sample CSV file:

```text
frontend/public/dataset.csv
```

This sample is used for dashboard demonstration and traffic visualization.

The complete CIC IoT Dataset 2023 is not included because of its size.

## Evaluation

The project includes evaluation and visualization scripts:

```bash
python data_exploration.py
python evaluation.py
```

The `results/` directory contains saved evaluation outputs and confusion matrices from previous runs.

For reliable comparisons, rerun the evaluation pipeline using the same dataset, preprocessing, model artifacts, and evaluation split. Previously saved results should not automatically be interpreted as performance guarantees for a newly trained model.

## Important Scope and Limitations

This project is an academic and research-oriented prototype.

- It does not independently capture live network packets from a physical network interface.
- The API analyzes supplied network-flow features rather than performing packet capture.
- The dashboard includes sample-data playback for demonstration.
- The IP blacklist and isolation functionality are application-level in-memory state. They do not configure an operating-system firewall, modify network hardware, or enforce VLAN isolation.
- When the required trained model artifacts are unavailable, the API can use a simulation fallback. Simulation results are not genuine machine learning predictions.
- Model predictions depend on the training dataset, feature preprocessing, trained artifacts, and evaluation configuration.

The platform is not a production firewall or a replacement for a deployed network intrusion detection system.

## Dataset Reference

This project uses the CIC IoT Dataset 2023 for network-traffic research.

Neto et al. (2023). *CICIoT2023: A real-time dataset and benchmark for large-scale attacks in IoT environment.* Sensors, 23(13), 5941.

https://doi.org/10.3390/s23135941

## Development Checks

Frontend lint:

```bash
cd frontend
npm run lint
```

Frontend production build:

```bash
npm run build
```

Backend syntax validation:

```bash
python -m py_compile app/api.py content_aware_ides.py data_exploration.py evaluation.py
```

Python dependency validation:

```bash
python -m pip check
```

## License

See the `LICENSE` file included in this repository.
