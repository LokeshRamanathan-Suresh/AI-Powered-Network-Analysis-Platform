"""Tests for dataset loading, cleaning, label encoding, and split integrity."""
from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from content_aware_ides import (
    FEATURE_COUNT,
    binary_metrics,
    grouped_train_test_split,
    load_and_preprocess_data,
)


FEATURE_COLUMNS = [f"feature_{index:02d}" for index in range(FEATURE_COUNT)]


def _valid_row(offset: float, label: str) -> dict[str, object]:
    row: dict[str, object] = {
        name: float(offset + index) for index, name in enumerate(FEATURE_COLUMNS)
    }
    row["Label"] = label
    return row


def test_preprocessing_keeps_valid_numeric_rows_and_normalizes_labels(tmp_path):
    """Valid rows remain numeric, labels are normalized, and BENIGN maps to 0."""
    rows = [
        _valid_row(0, " benign "),
        _valid_row(100, "BENIGN"),
        _valid_row(200, " ddos-udp_flood "),
        _valid_row(300, "DDOS-UDP_FLOOD"),
    ]
    dataset = tmp_path / "flows.csv"
    pd.DataFrame(rows).to_csv(dataset, index=False)

    X, y, label_mapping = load_and_preprocess_data(dataset)

    assert X.shape == (4, FEATURE_COUNT)
    assert list(X.columns) == FEATURE_COLUMNS
    assert all(pd.api.types.is_numeric_dtype(dtype) for dtype in X.dtypes)
    assert y.dtype == np.int64
    assert label_mapping["BENIGN"] == 0
    assert label_mapping["DDOS-UDP_FLOOD"] == 1
    assert set(y.tolist()) == {0, 1}


def test_preprocessing_drops_missing_non_numeric_non_finite_and_blank_label_rows(tmp_path):
    """Invalid feature values and missing/blank labels are excluded row-wise."""
    rows = [
        _valid_row(0, "BENIGN"),
        _valid_row(100, "BENIGN"),
        _valid_row(200, "DDOS-UDP_FLOOD"),
        _valid_row(300, "DDOS-UDP_FLOOD"),
        _valid_row(400, "BENIGN"),
        _valid_row(500, "DDOS-UDP_FLOOD"),
        _valid_row(600, "BENIGN"),
        _valid_row(700, "DDOS-UDP_FLOOD"),
    ]
    rows[4][FEATURE_COLUMNS[0]] = "not-a-number"
    rows[5][FEATURE_COLUMNS[1]] = np.inf
    rows[6]["Label"] = "   "
    rows[7][FEATURE_COLUMNS[2]] = np.nan

    dataset = tmp_path / "mixed_quality.csv"
    pd.DataFrame(rows).to_csv(dataset, index=False)

    X, y, _ = load_and_preprocess_data(dataset)

    assert X.shape == (4, FEATURE_COUNT)
    assert np.isfinite(X.to_numpy(dtype=float)).all()
    assert len(y) == 4


def test_preprocessing_rejects_wrong_feature_count(tmp_path):
    """The training pipeline requires 39 feature columns plus one target."""
    frame = pd.DataFrame({f"feature_{i}": [float(i), float(i + 1)] for i in range(38)})
    frame["Label"] = ["BENIGN", "DDOS-UDP_FLOOD"]
    dataset = tmp_path / "wrong_feature_count.csv"
    frame.to_csv(dataset, index=False)

    with pytest.raises(ValueError, match="Expected 39 feature columns"):
        load_and_preprocess_data(dataset)


def test_preprocessing_rejects_missing_dataset(tmp_path):
    missing = tmp_path / "does_not_exist.csv"

    with pytest.raises(FileNotFoundError, match="Dataset not found"):
        load_and_preprocess_data(missing)


def test_preprocessing_sampling_is_reproducible(tmp_path):
    rows = [_valid_row(float(i), "BENIGN" if i % 2 == 0 else "DDOS-UDP_FLOOD") for i in range(40)]
    dataset = tmp_path / "sampling.csv"
    pd.DataFrame(rows).to_csv(dataset, index=False)

    X_first, y_first, _ = load_and_preprocess_data(dataset, sample_size=12)
    X_second, y_second, _ = load_and_preprocess_data(dataset, sample_size=12)

    pd.testing.assert_frame_equal(X_first, X_second)
    np.testing.assert_array_equal(y_first, y_second)
    assert len(X_first) == 12


def test_grouped_split_is_deterministic_and_prevents_duplicate_feature_leakage():
    """Exact duplicate feature vectors are assigned to only one side of the split."""
    rng = np.random.default_rng(2026)
    base = pd.DataFrame(rng.normal(size=(100, FEATURE_COUNT)), columns=FEATURE_COLUMNS)
    labels = np.asarray([0, 1] * 50, dtype=np.int64)

    # Add exact duplicate feature vectors with matching labels.
    duplicate_indices = np.arange(10)
    X = pd.concat([base, base.iloc[duplicate_indices]], ignore_index=True)
    y = np.concatenate([labels, labels[duplicate_indices]])

    train_a, test_a = grouped_train_test_split(X, y)
    train_b, test_b = grouped_train_test_split(X, y)

    np.testing.assert_array_equal(train_a, train_b)
    np.testing.assert_array_equal(test_a, test_b)

    train_groups = {tuple(row) for row in X.iloc[train_a].to_numpy()}
    test_groups = {tuple(row) for row in X.iloc[test_a].to_numpy()}
    assert train_groups.isdisjoint(test_groups)
    assert set(np.unique(y[train_a])) == {0, 1}
    assert len(train_a) + len(test_a) == len(X)


def test_grouped_split_rejects_mismatched_feature_and_label_counts():
    X = pd.DataFrame(np.ones((8, FEATURE_COUNT)))
    y = np.zeros(7, dtype=np.int64)

    with pytest.raises(ValueError, match="Feature and label counts do not match"):
        grouped_train_test_split(X, y)


def test_binary_metrics_match_expected_values():
    y_true = np.asarray([0, 0, 1, 1, 1, 0])
    y_pred = np.asarray([0, 1, 1, 0, 1, 0])

    metrics = binary_metrics(y_true, y_pred)

    assert metrics["accuracy"] == pytest.approx(4 / 6)
    assert metrics["precision"] == pytest.approx(2 / 3)
    assert metrics["recall"] == pytest.approx(2 / 3)
    assert metrics["f1"] == pytest.approx(2 / 3)
    assert set(metrics) == {"accuracy", "precision", "recall", "f1"}


def test_binary_metrics_handle_no_predicted_attacks_without_division_error():
    metrics = binary_metrics(
        np.asarray([0, 1, 1, 0]),
        np.asarray([0, 0, 0, 0]),
    )

    assert metrics["precision"] == 0.0
    assert metrics["recall"] == 0.0
    assert metrics["f1"] == 0.0
