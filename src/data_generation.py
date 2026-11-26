
import numpy as np
import pandas as pd
from pathlib import Path


def generate_retail_data(
    num_products=50,
    num_stores=3,
    days=730,
    start_date="2024-01-01",
    seed=42
):
    rng = np.random.default_rng(seed)

    dates = pd.date_range(start=start_date, periods=days, freq="D")

    categories = [
        "Electronics",
        "Groceries",
        "Clothing",
        "Home",
        "Beauty"
    ]

    products = []

    for product_id in range(1, num_products + 1):
        category = rng.choice(categories)
        products.append({
            "product_id": f"P{product_id:03d}",
            "category": category,
            "base_price": round(rng.uniform(5, 200), 2),
            "base_demand": rng.uniform(5, 40),
            "lead_time_days": int(rng.integers(2, 15))
        })

    records = []

    for product in products:
        for store_num in range(1, num_stores + 1):
            store_id = f"S{store_num:02d}"
            inventory = int(rng.integers(100, 300))

            for date in dates:
                day_of_week = date.dayofweek
                month = date.month

                weekend_effect = 1.2 if day_of_week >= 5 else 1.0
                seasonal_effect = (
                    1 + 0.25 * np.sin(2 * np.pi * month / 12)
                )

                promotion = int(rng.random() < 0.15)
                promotion_effect = 1.5 if promotion else 1.0

                price = product["base_price"]

                if promotion:
                    price *= 0.9

                expected_demand = (
                    product["base_demand"]
                    * weekend_effect
                    * seasonal_effect
                    * promotion_effect
                )

                demand = max(
                    0,
                    int(rng.poisson(expected_demand))
                )

                # Sales cannot exceed available inventory.
                sales = min(demand, inventory)

                inventory -= sales

                # Simulate occasional replenishment.
                if inventory < 30 and rng.random() < 0.3:
                    inventory += int(rng.integers(50, 150))

                records.append({
                    "date": date,
                    "product_id": product["product_id"],
                    "store_id": store_id,
                    "category": product["category"],
                    "price": round(price, 2),
                    "promotion": promotion,
                    "demand": demand,
                    "sales": sales,
                    "inventory": inventory,
                    "lead_time_days": product["lead_time_days"]
                })

    return pd.DataFrame(records)


if __name__ == "__main__":
    df = generate_retail_data()

    output_path = Path("data/synthetic/retail_sales.csv")
    output_path.parent.mkdir(parents=True, exist_ok=True)

    df.to_csv(output_path, index=False)

    print("Dataset generated successfully!")
    print(f"Rows: {len(df):,}")
    print(f"Columns: {len(df.columns)}")
    print(f"Saved to: {output_path}")
    print("\nFirst five rows:")
    print(df.head())
