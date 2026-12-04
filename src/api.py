from pathlib import Path
import pandas as pd
import os
from pydantic import BaseModel
from dotenv import load_dotenv
from groq import Groq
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
load_dotenv()

groq_client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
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


@app.get("/inventory/stock-levels")
def get_inventory_stock_levels():
    df = pd.read_csv(DATA_PATH)

    # Get the latest inventory record for every product-store pair
    latest_stock = (
        df.sort_values("date")
        .groupby(["product_id", "store_id"], as_index=False)
        .tail(1)
        .copy()
    )

    latest_stock["stock_status"] = latest_stock["inventory"].apply(
        lambda stock: (
            "Out of Stock" if stock <= 0
            else "Low Stock" if stock <= 50
            else "Healthy"
        )
    )

    latest_stock = latest_stock.rename(
        columns={"inventory": "current_stock"}
    )

    return {
        "total_records": len(latest_stock),
        "stock_levels": latest_stock[
            ["product_id", "category", "store_id", "current_stock", "stock_status"]
        ].to_dict(orient="records")
    }


@app.get("/ai/test")
def test_groq():

    response = groq_client.chat.completions.create(
       model="openai/gpt-oss-120b",
        messages=[
            {
                "role": "system",
                "content": "You are StockAI, a helpful AI inventory business assistant."
            },
            {
                "role": "user",
                "content": "Introduce yourself and explain how you can help a retail business."
            }
        ],
    )

    return {
        "response": response.choices[0].message.content
    }

def get_business_context():
    df = pd.read_csv(DATA_PATH)

    # Latest inventory for each product-store pair
    latest_stock = (
        df.sort_values("date")
        .groupby(["product_id", "store_id"], as_index=False)
        .tail(1)
        .copy()
    )
 
    product_demand = (
        df.groupby(["product_id", "category"])
        .agg(
            total_demand=("demand", "sum"),
            average_daily_demand_per_store=("demand", "mean"),
            number_of_stores=("store_id", "nunique"),
            active_days=("date", "nunique")
        )
        .reset_index()
    )

    product_demand["combined_daily_demand"] = (
        product_demand["average_daily_demand_per_store"] *
        product_demand["number_of_stores"]
    )

    product_demand = product_demand.sort_values(
        "total_demand",
        ascending=False
    )

    product_demand["average_daily_demand_per_store"] = (
        product_demand["average_daily_demand_per_store"].round(2)
    )

    product_demand["combined_daily_demand"] = (
        product_demand["combined_daily_demand"].round(2)
    )

    # Store-wise demand analysis
    store_demand = (
        df.groupby("store_id")
        .agg(total_demand=("demand", "sum"))
        .reset_index()
        .sort_values("total_demand", ascending=False)
    )

    # Inventory risk analysis
    latest_stock["stock_status"] = latest_stock["inventory"].apply(
        lambda stock:
            "Out of Stock" if stock <= 0
            else "Low Stock" if stock <= 50
            else "Healthy"
    )

    inventory_risks = latest_stock[
        latest_stock["stock_status"] != "Healthy"
    ][
        ["product_id", "store_id", "inventory", "stock_status"]
    ]

    context = {
        "total_products": int(df["product_id"].nunique()),
        "total_stores": int(df["store_id"].nunique()),
        "total_demand": int(df["demand"].sum()),
        "top_5_products": product_demand.head(5).to_dict(orient="records"),
        "bottom_5_products": product_demand.tail(5).sort_values(
            "total_demand"
        ).to_dict(orient="records"),
        "store_performance": store_demand.to_dict(orient="records"),
        "inventory_risks": inventory_risks.to_dict(orient="records")
    }

    return context


class ChatRequest(BaseModel):
    question: str


@app.post("/ai/chat")
def ai_chat(request: ChatRequest):
    try:
        business_context = get_business_context()

        response = groq_client.chat.completions.create(
            model="openai/gpt-oss-120b",
            messages=[
                {
                    "role": "system",
                    "content": f"""
                    You are StockAI, an AI Business Analyst
                    for retail inventory management.

                    Answer questions using ONLY the business
                    data provided below.

                    Business Data:
                    {business_context}

                    
Instructions:
- Act as a professional retail business analyst.
- Start with a direct answer to the user's question.
- Keep responses concise, clear, and easy to scan.
- Use professional but simple business language.
- Use short headings and bullet points.
- Include only the data relevant to the question.
- Use tables only when comparing multiple products or stores.
- Recommend a maximum of 3 to 5 actionable steps.
- Explain why each recommendation matters.
- Clearly distinguish total demand, daily demand, and per-store demand.
- Never confuse demand with actual sales or revenue.
- Never invent sales figures, profit margins, costs, or business results.
- Do not claim a recommendation will increase sales by a specific percentage without supporting evidence.
- Do not assume that inventory can be transferred between stores without checking available stock.
- Do not invent stockout counts, product statuses, or replenishment quantities.
- Do not recommend discounts without considering profit margins.
- If revenue or profit data is unavailable, clearly mention this limitation.
- Avoid repeating the same information in multiple sections.
- Do not generate unnecessarily long reports for simple questions.
- For simple questions, answer in 3 to 6 sentences.
- For strategic questions, use this structure:
  1. Direct answer
  2. Key data insights
  3. Recommended actions
  4. Important limitations, if any.
- Use only the business data provided in the context.
- If the available data cannot answer a question, say so clearly.
- For inventory questions, prioritize concise summaries over long SKU tables.
- When listing out-of-stock products, show only the most important examples unless the user asks for the complete list.
- Always use verified counts from the provided business data.
- Never manually estimate or invent store-wise stockout counts.
- If exact counts are unavailable, do not provide them.
- Avoid repeating product information in observations and recommendations.
- Keep inventory answers within approximately 150 words unless the user requests details.
- Offer the complete product list only when explicitly requested.

                    """
                },
                {
                    "role": "user",
                    "content": request.question
                }
            ],
        )

        return {
            "question": request.question,
            "answer": response.choices[0].message.content
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"AI chat failed: {str(e)}"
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


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)