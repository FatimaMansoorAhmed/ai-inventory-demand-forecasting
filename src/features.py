
import pandas as pd


def create_features(df):
    """
    Generate calendar, lag, and rolling demand features
    for each product-store combination.
    """

    required_columns = [
        "date",
        "product_id",
        "store_id",
        "demand"
    ]

    missing_columns = [
        col for col in required_columns
        if col not in df.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing required columns: {missing_columns}"
        )

    data = df.copy()

    data["date"] = pd.to_datetime(data["date"])

    data = data.sort_values(
        ["product_id", "store_id", "date"]
    ).reset_index(drop=True)

    # Calendar features
    data["day_of_week"] = data["date"].dt.dayofweek
    data["month"] = data["date"].dt.month
    data["day_of_month"] = data["date"].dt.day
    data["week_of_year"] = (
        data["date"].dt.isocalendar().week.astype(int)
    )
    data["is_weekend"] = (
        data["day_of_week"] >= 5
    ).astype(int)

    # Group demand by product and store
    grouped = data.groupby(
        ["product_id", "store_id"]
    )["demand"]

    # Lag features
    for lag in [1, 7, 14, 28]:
        data[f"demand_lag_{lag}"] = grouped.shift(lag)

    # Rolling demand features
    for window in [7, 14, 28]:
        data[f"demand_rolling_{window}"] = (
            grouped.transform(
                lambda series: (
                    series.shift(1)
                    .rolling(window=window)
                    .mean()
                )
            )
        )

    # Remove rows without sufficient historical data
    feature_columns = [
        "demand_lag_1",
        "demand_lag_7",
        "demand_lag_14",
        "demand_lag_28",
        "demand_rolling_7",
        "demand_rolling_14",
        "demand_rolling_28"
    ]

    data = data.dropna(
        subset=feature_columns
    ).reset_index(drop=True)

    return data
