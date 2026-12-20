# Testing Guide — AI-Powered Network Analysis Platform

This document describes the automated test suite for the platform's data-preparation, model-pipeline, evaluation-metric, and FastAPI inference code. It is intended for contributors, technical reviewers, recruiters, and academic reviewers who want to understand how the core behavior is checked.

> **Scope and safety:** These tests exercise the repository's supplied-feature-vector workflow. They do not capture live packets, parse PCAP files, block network traffic, validate a production intrusion-prevention system, or establish real-world detection performance. API tests use an in-process test client and deterministic test doubles; they do not contact a live network, train on production data, or call external services.

## 1. Test strategy

The suite is organized into three layers:

1. **Data and metric unit tests** validate the 39-feature CSV preprocessing contract, invalid-row handling, label encoding, deterministic grouped splitting, and binary metric calculations.
2. **Model-pipeline tests** validate that the K-Means router selects the corresponding Random Forest expert, missing experts fail explicitly, and the real scikit-learn training function can fit and predict on a small synthetic dataset.
3. **API tests** exercise `/health`, `/stats`, and `/inspect` through FastAPI's `TestClient`. They cover request validation, explicit simulation labeling, model-mode response fields, application-level blocklist behavior, and inference failures.

The tests intentionally use temporary CSV files, synthetic numeric data, deterministic random-number stubs, and fake model objects where appropriate. This keeps the test run reproducible and independent of the full CIC IoT dataset, saved model artifacts, a live network, or a physical network interface.

## 2. Requirements

- Python 3.11 or newer.
- The project dependencies from `requirements.txt`.
- Development dependencies from `requirements-dev.txt` (`pytest`, `httpx`, and `pytest-cov`).

From the repository root:

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip install -r requirements-dev.txt
```

If your environment already has the project dependencies installed, install only the development dependencies:

```bash
python -m pip install -r requirements-dev.txt
```

## 3. Run the suite

Run all automated tests:

```bash
python -m pytest -q
```

Run with coverage reporting:

```bash
python -m pytest --cov=app --cov=content_aware_ides --cov-report=term-missing
```

Run a specific area:

```bash
python -m pytest tests/test_preprocessing.py -q
python -m pytest tests/test_model_pipeline.py -q
python -m pytest tests/test_api.py -q
```

A successful run ends with a summary similar to:

```text
22 passed
```

The exact duration and summary formatting depend on the Python and dependency versions in the environment.

## 4. Test cases and expected behavior

### 4.1 Dataset preprocessing and feature validation

Implementation under test: `content_aware_ides.py` — `load_and_preprocess_data()` and `grouped_train_test_split()`.

| ID | Test | Input / condition | Expected result |
|---|---|---|---|
| DATA-001 | Valid CSV and label normalization | Temporary CSV with exactly 39 numeric features and valid labels containing mixed case/whitespace | Returns a 39-column numeric DataFrame; labels are normalized; `BENIGN` maps to class `0`. |
| DATA-002 | Invalid-row cleanup | CSV rows containing a missing value, non-numeric feature, positive infinity, or blank label | Invalid rows are removed; returned feature values are finite. |
| DATA-003 | Feature-count validation | CSV with 38 feature columns plus a target | Raises `ValueError` explaining that 39 features are required. |
| DATA-004 | Missing dataset | Path does not exist | Raises `FileNotFoundError` with a useful dataset-path message. |
| DATA-005 | Reproducible sample selection | Dataset larger than the requested sample size | Repeated calls with the same input and sample size return the same sampled rows and labels. |
| DATA-006 | Grouped split integrity | Dataset contains exact duplicate feature vectors | Train and test partitions have no identical feature-vector group in common; the split is deterministic. |
| DATA-007 | Feature/label length validation | Number of feature rows differs from number of labels | Raises `ValueError` rather than silently splitting mismatched data. |

### 4.2 Model prediction and evaluation metrics

Implementation under test: `content_aware_ides.py` — `train_models()`, `predict_context_aware()`, and `binary_metrics()`.

| ID | Test | Input / condition | Expected result |
|---|---|---|---|
| MODEL-001 | Router-to-expert dispatch | Deterministic router assigns rows to known cluster IDs | Each row is passed to the expert selected by its cluster ID. |
| MODEL-002 | Missing cluster expert | Router selects a cluster whose expert is absent | Raises a clear `RuntimeError`; no uninitialized prediction is returned. |
| MODEL-003 | Training smoke test | Small synthetic two-class numeric dataset | Global Random Forest, K-Means router, and all three expert models fit; predictions have the expected shape and valid class IDs. |
| METRIC-001 | Accuracy, precision, recall, and F1 | Fixed ground-truth and prediction arrays with known counts | All four metrics match independently calculated expected values. |
| METRIC-002 | No predicted attacks | Ground truth includes attacks but predictions contain only `BENIGN` | Precision, recall, and F1 return `0.0` without a division-by-zero exception. |

**Metric interpretation:** `binary_metrics()` maps class `0` to `BENIGN` and every non-zero class to `ATTACK`. The reported scores therefore evaluate benign-versus-attack classification; they are not per-attack-subtype metrics.

### 4.3 FastAPI endpoint and prediction-output tests

Implementation under test: `app/api.py` — `/health`, `/stats`, and `/inspect`.

| ID | Test | Input / condition | Expected result |
|---|---|---|---|
| API-001 | Health endpoint | `GET /health` when no model artifacts are loaded | HTTP 200; status is `ok`; mode is explicitly `simulation`; feature count is 39. |
| API-002 | Initial statistics | `GET /stats` after test-state reset | HTTP 200; counters are zero; average class probability is `0.0`. |
| API-003 | Wrong feature count | `POST /inspect` with 38 features | HTTP 400 with a message requiring exactly 39 finite numeric features. |
| API-004 | Non-finite feature | `POST /inspect` with a non-finite numeric value | HTTP 400; the request is rejected before inference. |
| API-005 | Non-numeric feature type | `POST /inspect` with a string where a float is expected | HTTP 422 from Pydantic request validation. |
| API-006 | Invalid source IP field | Missing `source_ip` or a value longer than 64 characters | HTTP 422 from request validation. |
| API-007 | Simulation response and counters | Deterministic simulation path | HTTP 200; response states `Inference Mode: simulation`; expected response fields and process-local counters are updated. |
| API-008 | Application blocklist behavior | Deterministic attack result above the block threshold, followed by a request from the same source IP | First request is classified in simulation mode and adds the source to the in-memory application list; second request returns HTTP 403. |
| API-009 | Model-mode prediction output | Fake scaler, router, and expert return a known class and class-vote fraction | HTTP 200; response identifies `Inference Mode: model`, predicted label, cluster, and a percentage between 0 and 100. |
| API-010 | Model inference failure | A test scaler raises an exception while model mode is enabled | HTTP 503; response states that no verdict was generated rather than silently substituting a simulation result. |

**HTTP validation detail:** Because `PacketData.features` is declared as `list[float]`, a value that cannot be parsed as a float is rejected by Pydantic with HTTP 422 before `inspect_packet()` runs. A numeric `NaN`/infinity value reaches the endpoint's finite-number check and is rejected with HTTP 400.

## 5. Test isolation and reproducibility

- CSV fixtures are written under pytest temporary directories; the bundled dataset is not modified.
- API counters and process-local block/isolation sets are reset between API tests.
- Randomized simulation behavior is controlled with deterministic test doubles so the assertions do not depend on random outcomes.
- Model-mode API tests inject small fake model components. They validate response wiring and error handling, not learned model quality.
- The model-training smoke test fits the repository's actual scikit-learn training function on synthetic data. It is not a substitute for reproducing the benchmark evaluation on the bundled dataset.
- No test needs an API key, external service, live packet capture, PCAP file, trained `.joblib` artifacts, or physical network interface.

## 6. What this suite does not prove

Passing tests establish that the covered code paths behave as asserted under the tested inputs. They do **not** establish:

- that the model generalizes to unseen networks, devices, attack campaigns, or datasets;
- that the reported holdout metrics are unbiased estimates of deployment performance;
- that Random Forest class-vote fractions are calibrated probabilities;
- that the API performs packet capture, firewall enforcement, or network isolation;
- that the React dashboard has been covered by browser-level end-to-end tests;
- that saved model artifacts from every scikit-learn version are portable;
- that the service is production-secure or ready for exposure to the public internet.

For stronger research evidence, add class-wise precision/recall, balanced accuracy, repeated or time-based validation, and evaluation on an independently collected and appropriately licensed dataset. For broader software quality, add browser-based frontend tests and CI checks for lint/build as a separate step.

## 7. Reproduce the model evaluation separately

The automated test suite does not retrain the full model or rewrite the checked-in evaluation report. To reproduce the project's dataset-level experiment, run these commands separately from the repository root:

```bash
python content_aware_ides.py
python evaluation.py
```

This training/evaluation workflow uses `frontend/public/dataset.csv`, the deterministic grouped split, and locally generated model artifacts. It can take substantially longer than the unit/API test suite.

## 8. Continuous integration

The repository includes a GitHub Actions workflow at `.github/workflows/tests.yml`. It installs the Python dependencies on Python 3.11 and runs the automated pytest suite on pushes and pull requests. The workflow provides a repeatable check; it does not replace local functional testing or benchmark evaluation.

---

**Test suite ownership:** Keep tests aligned with the actual API contract and model pipeline. When feature ordering, request schemas, label mapping, or inference behavior changes, update the relevant tests and this guide in the same pull request.
