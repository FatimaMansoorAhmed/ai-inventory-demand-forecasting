import pytest

from src.forecasting import (
    seasonal_naive_forecast,
    chronological_split
)


def test_seasonal_naive_forecast():
    demand = [
        10, 12, 14, 16, 18, 20, 22,
        11, 13, 15, 17, 19, 21, 23
    ]

    forecast = seasonal_naive_forecast(demand)

    assert forecast.tolist() == [
        11.0, 13.0, 15.0, 17.0, 19.0, 21.0, 23.0
    ]


def test_custom_seasonal_period():
    demand = [10, 20, 30, 40, 50, 60]

    forecast = seasonal_naive_forecast(
        demand,
        seasonal_period=3
    )

    assert forecast.tolist() == [40.0, 50.0, 60.0]
import pandas as pd

def test_reject_insufficient_data():
    with pytest.raises(ValueError):
        seasonal_naive_forecast(
            [10, 20, 30],
            seasonal_period=3
        )


def test_reject_non_finite_demand():
    with pytest.raises(ValueError):
        seasonal_naive_forecast(
            [10, 20, float("nan"), 40],
            seasonal_period=2
        )


def test_reject_invalid_seasonal_period():
    with pytest.raises(ValueError):
        seasonal_naive_forecast(
            [10, 20, 30, 40],
            seasonal_period=0
        )
        
def test_reject_missing_date_column():
    df = pd.DataFrame({
        "demand": [10, 20, 30]
    })

    with pytest.raises(ValueError):
        chronological_split(
            df,
            date_column="date",
            train_end_date="2025-01-02",
            validation_end_date="2025-01-03"
        )


def test_reject_invalid_date_boundaries():
    df = pd.DataFrame({
        "date": pd.date_range("2025-01-01", periods=5),
        "demand": range(5)
    })

    with pytest.raises(ValueError):
        chronological_split(
            df,
            date_column="date",
            train_end_date="2025-01-04",
            validation_end_date="2025-01-02"
        )