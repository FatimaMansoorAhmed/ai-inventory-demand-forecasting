import pandas as pd
import numpy as np

from sklearn.ensemble import RandomForestRegressor
from xgboost import XGBRegressor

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

def train_random_forest(
    X_train,
    y_train,
    n_estimators=100,
    max_depth=15,
    min_samples_leaf=3,
    random_state=42
):
    """
    Train a Random Forest regression model for demand forecasting.
    """

    X_train = np.asarray(X_train)
    y_train = np.asarray(y_train, dtype=float)

    if X_train.ndim != 2:
        raise ValueError("X_train must be two-dimensional.")

    if y_train.ndim != 1:
        raise ValueError("y_train must be one-dimensional.")

    if len(X_train) == 0 or len(X_train) != len(y_train):
        raise ValueError(
            "X_train and y_train must have the same non-zero length."
        )

    if not np.all(np.isfinite(X_train)):
        raise ValueError("X_train must contain only finite values.")

    if not np.all(np.isfinite(y_train)):
        raise ValueError("y_train must contain only finite values.")

    model = RandomForestRegressor(
        n_estimators=n_estimators,
        max_depth=max_depth,
        min_samples_leaf=min_samples_leaf,
        random_state=random_state,
        n_jobs=-1
    )

    model.fit(X_train, y_train)

    return model

def train_xgboost(
    X_train,
    y_train,
    n_estimators=300,
    max_depth=6,
    learning_rate=0.05,
    subsample=0.8,
    colsample_bytree=0.8,
    random_state=42
):
    """
    Train an XGBoost regression model for demand forecasting.
    """

    X_train = np.asarray(X_train)
    y_train = np.asarray(y_train, dtype=float)

    if X_train.ndim != 2:
        raise ValueError("X_train must be two-dimensional.")

    if y_train.ndim != 1:
        raise ValueError("y_train must be one-dimensional.")

    if len(X_train) == 0 or len(X_train) != len(y_train):
        raise ValueError(
            "X_train and y_train must have the same non-zero length."
        )

    if not np.all(np.isfinite(X_train)):
        raise ValueError("X_train must contain only finite values.")

    if not np.all(np.isfinite(y_train)):
        raise ValueError("y_train must contain only finite values.")

    model = XGBRegressor(
        n_estimators=n_estimators,
        max_depth=max_depth,
        learning_rate=learning_rate,
        subsample=subsample,
        colsample_bytree=colsample_bytree,
        objective="reg:squarederror",
        random_state=random_state,
        n_jobs=-1
    )

    model.fit(X_train, y_train)

    return model