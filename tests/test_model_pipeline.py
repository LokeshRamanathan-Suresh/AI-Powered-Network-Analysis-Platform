"""Tests for model training and context-routed prediction."""
from __future__ import annotations

import numpy as np
import pytest

from content_aware_ides import predict_context_aware, train_models


class _FixedRouter:
    def predict(self, X):
        # Route rows deterministically to experts 0 and 1.
        return np.asarray([0, 1, 0, 1][: len(X)])


class _FixedExpert:
    def __init__(self, predicted_class: int):
        self.predicted_class = predicted_class

    def predict(self, X):
        return np.full(len(X), self.predicted_class, dtype=np.int64)


def test_context_prediction_uses_the_expert_selected_by_router():
    X = np.zeros((4, 39), dtype=float)
    experts = {
        0: _FixedExpert(0),
        1: _FixedExpert(1),
        2: _FixedExpert(0),
    }

    predictions, contexts = predict_context_aware(X, _FixedRouter(), experts)

    np.testing.assert_array_equal(contexts, np.asarray([0, 1, 0, 1]))
    np.testing.assert_array_equal(predictions, np.asarray([0, 1, 0, 1]))


def test_context_prediction_fails_when_selected_expert_is_missing():
    X = np.zeros((4, 39), dtype=float)

    with pytest.raises(RuntimeError, match="Missing expert model for context 1"):
        predict_context_aware(X, _FixedRouter(), {0: _FixedExpert(0)})


def test_training_pipeline_fits_baseline_router_and_three_experts():
    """A small synthetic dataset exercises real scikit-learn model fitting."""
    rng = np.random.default_rng(42)
    X = rng.normal(size=(90, 39))
    y = np.asarray([0, 1] * 45, dtype=np.int64)

    baseline, router, experts = train_models(X, y)

    assert set(experts) == {0, 1, 2}
    assert set(np.unique(baseline.predict(X))).issubset({0, 1})
    contexts = router.predict(X)
    assert set(np.unique(contexts)).issubset({0, 1, 2})

    predictions, routed_contexts = predict_context_aware(X, router, experts)
    assert predictions.shape == (90,)
    assert routed_contexts.shape == (90,)
    assert set(np.unique(predictions)).issubset({0, 1})
    assert np.isfinite(predictions.astype(float)).all()
