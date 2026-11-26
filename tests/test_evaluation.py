
import pytest

from src.evaluation import evaluate_forecast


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
