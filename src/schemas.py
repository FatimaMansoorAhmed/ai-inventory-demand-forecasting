from pydantic import BaseModel, Field


class ForecastInput(BaseModel):
    price: float
    promotion: int
    inventory: float
    lead_time_days: float

    day_of_week: int
    month: int
    day_of_month: int
    week_of_year: int
    is_weekend: int

    demand_lag_1: float
    demand_lag_7: float
    demand_lag_14: float
    demand_lag_28: float

    demand_rolling_7: float
    demand_rolling_14: float
    demand_rolling_28: float


class InventoryInput(BaseModel):
    daily_demand: list[float] = Field(min_length=2)
    lead_time_days: float = Field(gt=0)
    service_level_z: float = Field(default=1.65, ge=0)
    
class CompleteRecommendationInput(BaseModel):
    # Features required by the forecasting model
    forecast_input: ForecastInput

    # Historical demand for inventory calculations
    daily_demand: list[float] = Field(min_length=2)

    service_level_z: float = Field(default=1.65, ge=0)