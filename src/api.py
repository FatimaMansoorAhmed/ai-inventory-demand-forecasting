from pathlib import Path

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException

from src.schemas import (
    ForecastInput,
    InventoryInput,
    CompleteRecommendationInput
)
from src.inventory import calculate_reorder_point
app = FastAPI(
    title="AI Inventory & Demand Forecasting API",
    description="API for demand forecasting and inventory management.",
    version="1.0.0"
)


# Load the previously trained model
BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = BASE_DIR / "models" / "xgboost_demand_forecasting.pkl"

model = joblib.load(MODEL_PATH)


@app.post("/forecast")
def forecast_demand(data: ForecastInput):

    try:
        input_data = pd.DataFrame(
            [data.model_dump()]
        )

        prediction = max(
    0.0,
    float(model.predict(input_data)[0])
)

        return {
           "predicted_demand": round(float(prediction), 2),
            "status": "success"
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
 
       )

@app.post("/inventory/recommendations")
def inventory_recommendations(data: InventoryInput):
    try:
        result = calculate_reorder_point(
            daily_demand=data.daily_demand,
            lead_time_days=data.lead_time_days,
            service_level_z=data.service_level_z
        )

        return {
            "status": "success",
            "inventory_recommendation": result
        }

    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    
@app.post("/inventory/complete-recommendation")
def complete_recommendation(data: CompleteRecommendationInput):
    try:
        # Step 1: Predict next-day demand
        input_data = pd.DataFrame(
            [data.forecast_input.model_dump()]
        )

        predicted_demand = max(
    0.0,
    float(model.predict(input_data)[0])
)
        # Step 2: Calculate inventory recommendation
        historical_demand = data.daily_demand.copy()
        historical_demand.append(predicted_demand)

        lead_time = data.forecast_input.lead_time_days

        inventory_result = calculate_reorder_point(
            daily_demand=historical_demand,
            lead_time_days=lead_time,
            service_level_z=data.service_level_z
        )

        # Step 3: Return combined result
        return {
            "status": "success",
            "predicted_demand": round(max(0, predicted_demand), 2),
            "inventory_recommendation": inventory_result
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
          
@app.get("/")
def home():
    return {
        "message": "AI Inventory & Demand Forecasting API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "model_loaded": model is not None
    }
