import pandas as pd
import numpy as np


def seasonal_naive_forecast(
    demand_series,
    seasonal_period=7
):
    """
    Generate a seasonal naive forecast.

    Each prediction uses the demand from the same seasonal
    position in the previous cycle.

    For daily retail demand, a seasonal_period of 7
    represents weekly seasonality.
    """

    demand_series = np.asarray(demand_series, dtype=float)

    if demand_series.ndim != 1:
        raise ValueError("demand_series must be one-dimensional.")

    if len(demand_series) <= seasonal_period:
        raise ValueError(
            "demand_series must contain more observations "
            "than the seasonal period."
        )

    if not np.all(np.isfinite(demand_series)):
        raise ValueError(
            "demand_series must contain only finite values."
        )

    if seasonal_period <= 0:
        raise ValueError("seasonal_period must be positive.")

    return demand_series[-seasonal_period:]
def chronological_split(
    df,
    date_column,
    train_end_date,
    validation_end_date
):
    """
    Split time-series data chronologically.

    Training data:
        date <= train_end_date

    Validation data:
        train_end_date < date <= validation_end_date

    Test data:
        date > validation_end_date
    """

    if date_column not in df.columns:
        raise ValueError(f"Column '{date_column}' not found in dataframe.")

    data = df.copy()
    data[date_column] = pd.to_datetime(data[date_column])

    train_end_date = pd.Timestamp(train_end_date)
    validation_end_date = pd.Timestamp(validation_end_date)

    if validation_end_date <= train_end_date:
        raise ValueError(
            "validation_end_date must be after train_end_date."
        )

    train = data[data[date_column] <= train_end_date].copy()

    validation = data[
        (data[date_column] > train_end_date)
        & (data[date_column] <= validation_end_date)
    ].copy()

    test = data[data[date_column] > validation_end_date].copy()

    return train, validation, test