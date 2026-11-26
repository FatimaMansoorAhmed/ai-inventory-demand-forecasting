
import numpy as np
import pandas as pd


def calculate_reorder_point(
    daily_demand,
    lead_time_days,
    service_level_z=1.65
):
    """
    Calculate safety stock and reorder point.

    Assumes daily demand is independent and lead time is fixed.
    """

    daily_demand = np.asarray(daily_demand, dtype=float)

    if daily_demand.ndim != 1 or len(daily_demand) < 2:
        raise ValueError("daily_demand must contain at least two values.")

    if not np.all(np.isfinite(daily_demand)):
        raise ValueError("daily_demand must contain finite values.")

    if np.any(daily_demand < 0):
        raise ValueError("daily_demand cannot contain negative values.")

    if not np.isfinite(lead_time_days) or lead_time_days <= 0:
        raise ValueError("lead_time_days must be positive.")

    if not np.isfinite(service_level_z) or service_level_z < 0:
        raise ValueError("service_level_z cannot be negative.")

    average_daily_demand = np.mean(daily_demand)
    demand_std = np.std(daily_demand, ddof=1)

    safety_stock = (
        service_level_z
        * demand_std
        * np.sqrt(lead_time_days)
    )

    reorder_point = (
        average_daily_demand * lead_time_days
        + safety_stock
    )

    return {
        "average_daily_demand": round(float(average_daily_demand), 2),
        "demand_std": round(float(demand_std), 2),
        "lead_time_days": lead_time_days,
        "safety_stock": round(float(safety_stock)),
        "reorder_point": round(float(reorder_point))
    }
