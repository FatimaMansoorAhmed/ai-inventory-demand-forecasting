
import numpy as np
from sklearn.metrics import mean_absolute_error, mean_squared_error
from src.forecasting import (
    train_random_forest,
    train_xgboost
)

def evaluate_forecast(actual, predicted):
    """
    Evaluate forecasting predictions using MAE and RMSE.
    """

    actual = np.asarray(actual, dtype=float)
    predicted = np.asarray(predicted, dtype=float)

    if actual.ndim != 1 or predicted.ndim != 1:
        raise ValueError("Actual and predicted values must be one-dimensional.")

    if len(actual) == 0 or len(actual) != len(predicted):
        raise ValueError(
            "Actual and predicted must have the same non-zero length."
        )

    if not np.all(np.isfinite(actual)) or not np.all(np.isfinite(predicted)):
        raise ValueError("Actual and predicted values must be finite.")

    mae = mean_absolute_error(actual, predicted)
    rmse = np.sqrt(mean_squared_error(actual, predicted))

    return {
        "mae": round(float(mae), 4),
        "rmse": round(float(rmse), 4)
    }
def compare_models(
    X_train,
    y_train,
    X_validation,
    y_validation
):
    """
    Train and compare Random Forest and XGBoost
    using validation MAE and RMSE.
    """

    X_validation = np.asarray(X_validation)
    y_validation = np.asarray(y_validation, dtype=float)

    if X_validation.ndim != 2:
        raise ValueError("X_validation must be two-dimensional.")

    if y_validation.ndim != 1:
        raise ValueError("y_validation must be one-dimensional.")

    if len(X_validation) == 0 or len(X_validation) != len(y_validation):
        raise ValueError(
            "Validation features and targets must have "
            "the same non-zero length."
        )

    if not np.all(np.isfinite(X_validation)):
        raise ValueError("X_validation must contain finite values.")

    if not np.all(np.isfinite(y_validation)):
        raise ValueError("y_validation must contain finite values.")

    models = {
        "random_forest": train_random_forest(X_train, y_train),
        "xgboost": train_xgboost(X_train, y_train)
    }

    results = {}

    for model_name, model in models.items():
        predictions = model.predict(X_validation)

        results[model_name] = evaluate_forecast(
            y_validation,
            predictions
        )

    best_model = min(
        results,
        key=lambda name: results[name]["mae"]
    )

    return {
        "model_results": results,
        "best_model": best_model
    }