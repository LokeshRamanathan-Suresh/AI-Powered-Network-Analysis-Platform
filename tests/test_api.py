"""FastAPI endpoint tests using in-process TestClient and deterministic fakes."""
from __future__ import annotations

import json
import numpy as np
import pytest
from fastapi.testclient import TestClient

from app import api


class _IdentityScaler:
    def transform(self, frame):
        return frame.to_numpy(dtype=float)


class _FixedRouter:
    def predict(self, features):
        return np.asarray([0], dtype=int)


class _FixedExpert:
    classes_ = np.asarray([0, 1], dtype=int)

    def predict(self, features):
        return np.asarray([1], dtype=int)

    def predict_proba(self, features):
        return np.asarray([[0.10, 0.90]], dtype=float)


@pytest.fixture(autouse=True)
def reset_api_state(monkeypatch):
    """Keep process-local API state isolated between tests."""
    monkeypatch.setattr(api, "models_loaded", False)
    monkeypatch.setattr(api, "scaler", None)
    monkeypatch.setattr(api, "kmeans_router", None)
    monkeypatch.setattr(api, "expert_models", {})
    monkeypatch.setattr(api, "label_names", {})
    monkeypatch.setattr(api, "model_metadata", {})
    api.application_blocklist.clear()
    api.application_isolation_list.clear()
    api.stats.clear()
    api.stats.update(
        {
            "total": 0,
            "attacks": 0,
            "safe": 0,
            "look": 0,
            "blocked": 0,
            "isolated": 0,
            "class_probability_sum": 0.0,
            "class_probability_count": 0,
        }
    )
    yield
    api.application_blocklist.clear()
    api.application_isolation_list.clear()


@pytest.fixture
def client():
    with TestClient(api.app) as test_client:
        yield test_client


def _payload(source_ip: str = "192.0.2.10", count: int = 39):
    return {"source_ip": source_ip, "features": [0.0] * count}


def test_health_endpoint_reports_explicit_simulation_mode(client):
    response = client.get("/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["models_loaded"] is False
    assert body["inference_mode"] == "simulation"
    assert body["feature_count"] == 39


def test_stats_endpoint_returns_zeroed_counters(client):
    response = client.get("/stats")

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 0
    assert body["attacks"] == 0
    assert body["safe"] == 0
    assert body["avg_class_probability"] == 0.0


def test_inspect_rejects_feature_vector_with_wrong_length(client):
    response = client.post("/inspect", json=_payload(count=38))

    assert response.status_code == 400
    assert "exactly 39" in response.json()["detail"]


def test_inspect_rejects_non_finite_feature_values(client):
    payload = _payload()
    payload["features"][5] = float("nan")

    response = client.post(
        "/inspect",
        content=json.dumps(payload, allow_nan=True),
        headers={"Content-Type": "application/json"},
    )

    assert response.status_code == 400
    assert "finite numeric" in response.json()["detail"]


def test_inspect_rejects_non_numeric_feature_type_at_request_validation(client):
    payload = _payload()
    payload["features"][5] = "not-a-number"

    response = client.post("/inspect", json=payload)

    # Pydantic validates list[float] before the endpoint function runs.
    assert response.status_code == 422


def test_inspect_rejects_missing_or_invalid_source_ip(client):
    missing_ip = {"features": [0.0] * 39}
    too_long_ip = _payload(source_ip="x" * 65)

    assert client.post("/inspect", json=missing_ip).status_code == 422
    assert client.post("/inspect", json=too_long_ip).status_code == 422


def test_simulation_response_is_labeled_and_updates_stats(client, monkeypatch):
    monkeypatch.setattr(api.random, "randint", lambda low, high: 1)
    monkeypatch.setattr(api.random, "random", lambda: 0.99)  # BENIGN path
    monkeypatch.setattr(api.random, "uniform", lambda low, high: 90.0)

    response = client.post("/inspect", json=_payload())

    assert response.status_code == 200
    body = response.json()
    assert body["Inference Mode"] == "simulation"
    assert body["Is Attack"] is False
    assert body["Attack Type"] is None
    assert body["Class Probability"] == "90.0%"

    stats_response = client.get("/stats")
    assert stats_response.json()["total"] == 1
    assert stats_response.json()["safe"] == 1


def test_attack_result_adds_source_to_application_blocklist(client, monkeypatch):
    monkeypatch.setattr(api.random, "randint", lambda low, high: 0)
    monkeypatch.setattr(api.random, "random", lambda: 0.0)  # attack path
    monkeypatch.setattr(api.random, "uniform", lambda low, high: 90.0)
    monkeypatch.setattr(api.random, "choice", lambda options: "ddos")

    source_ip = "192.0.2.77"
    response = client.post("/inspect", json=_payload(source_ip=source_ip))

    assert response.status_code == 200
    body = response.json()
    assert body["Inference Mode"] == "simulation"
    assert body["Is Attack"] is True
    assert body["Threat Level"] == "blocked"
    assert source_ip in api.application_blocklist

    blocked_response = client.post("/inspect", json=_payload(source_ip=source_ip))
    assert blocked_response.status_code == 403


def test_model_mode_returns_prediction_and_class_vote_fraction(client, monkeypatch):
    monkeypatch.setattr(api, "models_loaded", True)
    monkeypatch.setattr(api, "scaler", _IdentityScaler())
    monkeypatch.setattr(api, "kmeans_router", _FixedRouter())
    monkeypatch.setattr(api, "expert_models", {0: _FixedExpert()})
    monkeypatch.setattr(api, "label_names", {0: "BENIGN", 1: "DDOS-UDP_FLOOD"})
    monkeypatch.setattr(
        api,
        "model_metadata",
        {"feature_columns": [f"feature_{i:02d}" for i in range(39)]},
    )

    response = client.post("/inspect", json=_payload(source_ip="192.0.2.20"))

    assert response.status_code == 200
    body = response.json()
    assert body["Inference Mode"] == "model"
    assert body["Is Attack"] is True
    assert body["Attack Type"] == "DDoS UDP Flood"
    assert body["Device Context"] == 0
    assert body["Class Probability"] == "90.0%"
    probability = float(body["Class Probability"].removesuffix("%"))
    assert 0.0 <= probability <= 100.0
    assert body["Attack Type"] in {"DDoS UDP Flood"}
    assert body["Threat Level"] == "blocked"


def test_model_inference_error_returns_503_without_simulation_fallback(client, monkeypatch):
    class _BrokenScaler:
        def transform(self, frame):
            raise ValueError("deliberate test failure")

    monkeypatch.setattr(api, "models_loaded", True)
    monkeypatch.setattr(api, "scaler", _BrokenScaler())
    monkeypatch.setattr(api, "model_metadata", {"feature_columns": [f"f{i}" for i in range(39)]})

    response = client.post("/inspect", json=_payload())

    assert response.status_code == 503
    assert "No verdict was generated" in response.json()["detail"]
