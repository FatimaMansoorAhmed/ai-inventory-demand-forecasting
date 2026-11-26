
import pytest

from src.evaluation import evaluate_forecast

from src.evaluation import (
    evaluate_forecast,
    compare_models
)
def test_evaluate_forecast():
    actual = [10, 20, 30, 40, 50]
    predicted = [12, 18, 33, 37, 52]

    result = evaluate_forecast(actual, predicted)

    assert result["mae"] == 2.4
    assert result["rmse"] == 2.4495


def test_reject_empty_inputs():
    with pytest.raises(ValueError):
        evaluate_forecast([], [])


def test_reject_different_lengths():
    with pytest.raises(ValueError):
        evaluate_forecast([10, 20, 30], [10, 20])


def test_reject_non_finite_values():
    with pytest.raises(ValueError):
        evaluate_forecast([10, float("nan"), 30], [10, 20, 30])


def test_reject_multidimensional_inputs():
    with pytest.raises(ValueError):
        evaluate_forecast([[10, 20]], [[10, 20]])
def test_compare_models():
    X_train = [
        [10, 1],
        [20, 0],
        [30, 1],
        [40, 0],
        [50, 1],
        [60, 0]
    ]

    y_train = [12, 18, 32, 38, 52, 58]

    X_validation = [
        [15, 1],
        [25, 0],
        [35, 1]
    ]

    y_validation = [16, 24, 36]

    result = compare_models(
        X_train,
        y_train,
        X_validation,
        y_validation
    )

    assert "random_forest" in result["model_results"]
    assert "xgboost" in result["model_results"]

    assert result["best_model"] in [
        "random_forest",
        "xgboost"
    ]


def test_compare_models_reject_invalid_validation_data():
    with pytest.raises(ValueError):
        compare_models(
            [[10, 1], [20, 0]],
            [10, 20],
            [],
            []
        )


def test_compare_models_reject_mismatched_validation_data():
    with pytest.raises(ValueError):
        compare_models(
            [[10, 1], [20, 0]],
            [10, 20],
            [[15, 1], [25, 0]],
            [15]
        )