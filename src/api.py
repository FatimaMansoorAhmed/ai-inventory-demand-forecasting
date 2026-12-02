from pathlib import Path
import pandas as pd
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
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

DATA_PATH = BASE_DIR / "data" / "synthetic" / "retail_sales.csv"

MODEL_PATH = BASE_DIR / "models" / "xgboost_demand_forecasting.pkl"

model = joblib.load(MODEL_PATH)


@app.get("/products")
def get_products():
    df = pd.read_csv(DATA_PATH)

    # Existing product IDs — Dashboard dropdown ke liye
    products = (
        df["product_id"]
        .drop_duplicates()
        .sort_values()
        .tolist()
    )

    # Detailed product information — Products page ke liye
    product_details = (
        df.groupby("product_id")
        .agg(
            category=("category", "first"),
            average_price=("price", "mean"),
            total_demand=("demand", "sum"),
            number_of_stores=("store_id", "nunique"),
        )
        .reset_index()
    )

    product_details["average_price"] = (
        product_details["average_price"].round(2)
    )

    return {
        "products": products,
        "product_details": product_details.to_dict(orient="records")
    }

    
@app.get("/stores")
def get_stores():
    df = pd.read_csv("data/synthetic/retail_sales.csv")

    stores = (
        df["store_id"]
        .drop_duplicates()
        .sort_values()
        .tolist()
    )

    return {"stores": stores}

@app.get("/products/{product_id}/stores/{store_id}/forecast-input")
def get_forecast_input(product_id: str, store_id: str):
    data_path = Path("data/synthetic/retail_sales.csv")     
    df = pd.read_csv(data_path)

    # Filter selected product and store
    history = df[
        (df["product_id"] == product_id) &
        (df["store_id"] == store_id)
    ].copy()

    if history.empty:
        raise HTTPException(
            status_code=404,
            detail="Product or store not found"
        )

    history["date"] = pd.to_datetime(history["date"])
    history = history.sort_values("date").reset_index(drop=True)

    # We need at least 28 historical demand values
    if len(history) < 28:
        raise HTTPException(
            status_code=400,
            detail="Not enough historical data"
        )

    latest = history.iloc[-1]
    demands = history["demand"]

    # Forecast the next day
    forecast_date = latest["date"] + pd.Timedelta(days=1)

    return {
        "product_id": product_id,
        "store_id": store_id,

        "price": float(latest["price"]),
        "promotion": int(latest["promotion"]),
        "inventory": float(latest["inventory"]),
        "lead_time_days": float(latest["lead_time_days"]),

        "day_of_week": int(forecast_date.dayofweek),
        "month": int(forecast_date.month),
        "day_of_month": int(forecast_date.day),
        "week_of_year": int(forecast_date.isocalendar().week),
        "is_weekend": int(forecast_date.dayofweek >= 5),

        "demand_lag_1": float(demands.iloc[-1]),
        "demand_lag_7": float(demands.iloc[-7]),
        "demand_lag_14": float(demands.iloc[-14]),
        "demand_lag_28": float(demands.iloc[-28]),

        "demand_rolling_7": float(demands.tail(7).mean()),
        "demand_rolling_14": float(demands.tail(14).mean()),
        "demand_rolling_28": float(demands.tail(28).mean()),
        "daily_demand": demands.tail(28).astype(float).tolist(),
    }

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
          
@app.get("/dashboard/demand")
def get_dashboard_demand(
    product_id: str,
    store_id: str,
    days: int = 7
):
    df = pd.read_csv(DATA_PATH)

    filtered = df[
        (df["product_id"] == product_id) &
        (df["store_id"] == store_id)
    ].sort_values("date").tail(days)

    return {
        "demand": [
            {
                "date": row["date"],
                "actual": float(row["demand"])
            }
            for _, row in filtered.iterrows()
        ]
    }

@app.get("/dashboard/summary")
def get_dashboard_summary():
    data_path = BASE_DIR / "data" / "synthetic" / "retail_sales.csv"
    df = pd.read_csv(data_path)

    total_products = int(df["product_id"].nunique())
    total_stores = int(df["store_id"].nunique())

    latest_inventory = (
        df.sort_values("date")
        .groupby(["product_id", "store_id"])
        .tail(1)
        .copy()
    )

    # Inventory health classification
    out_of_stock_items = int(
        (latest_inventory["inventory"] <= 0).sum()
    )

    low_stock_items = int(
        (
            (latest_inventory["inventory"] > 0) &
            (latest_inventory["inventory"] <= 50)
        ).sum()
    )

    healthy_stock_items = int(
        (latest_inventory["inventory"] > 50).sum()
    )

    total_items = len(latest_inventory)

    healthy_stock_percentage = round(
        (healthy_stock_items / total_items) * 100, 1
    ) if total_items else 0

    low_stock_percentage = round(
        (low_stock_items / total_items) * 100, 1
    ) if total_items else 0

    out_of_stock_percentage = round(
        (out_of_stock_items / total_items) * 100, 1
    ) if total_items else 0

    total_inventory = int(
        latest_inventory["inventory"].sum()
    )

    # Calculate total predicted demand
    total_predicted_demand = 0.0

    for _, row in latest_inventory.iterrows():
        product_id = row["product_id"]
        store_id = row["store_id"]

        history = df[
            (df["product_id"] == product_id) &
            (df["store_id"] == store_id)
        ].copy()

        history["date"] = pd.to_datetime(history["date"])
        history = history.sort_values("date").reset_index(drop=True)

        demands = history["demand"]
        latest = history.iloc[-1]
        forecast_date = latest["date"] + pd.Timedelta(days=1)

        forecast_input = pd.DataFrame([{
            "price": float(latest["price"]),
            "promotion": int(latest["promotion"]),
            "inventory": float(latest["inventory"]),
            "lead_time_days": float(latest["lead_time_days"]),
            "day_of_week": int(forecast_date.dayofweek),
            "month": int(forecast_date.month),
            "day_of_month": int(forecast_date.day),
            "week_of_year": int(forecast_date.isocalendar().week),
            "is_weekend": int(forecast_date.dayofweek >= 5),
            "demand_lag_1": float(demands.iloc[-1]),
            "demand_lag_7": float(demands.iloc[-7]),
            "demand_lag_14": float(demands.iloc[-14]),
            "demand_lag_28": float(demands.iloc[-28]),
            "demand_rolling_7": float(demands.tail(7).mean()),
            "demand_rolling_14": float(demands.tail(14).mean()),
            "demand_rolling_28": float(demands.tail(28).mean())
        }])

        prediction = max(
            0.0,
            float(model.predict(forecast_input)[0])
        )

        total_predicted_demand += prediction

    total_predicted_demand = round(total_predicted_demand, 2)

    return {
    "total_products": total_products,
    "total_stores": total_stores,
    "total_product_store_combinations": len(latest_inventory),

    "low_stock_items": low_stock_items,
    "healthy_stock_items": healthy_stock_items,
    "out_of_stock_items": out_of_stock_items,

    "healthy_stock_percentage": healthy_stock_percentage,
    "low_stock_percentage": low_stock_percentage,
    "out_of_stock_percentage": out_of_stock_percentage,

    "total_inventory_units": total_inventory,
    "total_predicted_demand": total_predicted_demand
}
    
@app.get("/products/{product_id}/store-performance")
def get_product_store_performance(product_id: str):
    df = pd.read_csv(DATA_PATH)

    product_data = df[
        df["product_id"] == product_id
    ].copy()

    if product_data.empty:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    store_performance = (
        product_data.groupby("store_id")
        .agg(
            total_demand=("demand", "sum"),
            average_daily_demand=("demand", "mean"),
            latest_inventory=("inventory", "last"),
            average_price=("price", "mean")
        )
        .reset_index()
    )

    store_performance["total_demand"] = (
        store_performance["total_demand"].astype(int)
    )

    store_performance["average_daily_demand"] = (
        store_performance["average_daily_demand"].round(2)
    )

    store_performance["average_price"] = (
        store_performance["average_price"].round(2)
    )

    return {
        "product_id": product_id,
        "number_of_stores": len(store_performance),
        "store_performance": store_performance.to_dict(
            orient="records"
        )
    }   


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


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)