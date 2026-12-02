import pandas as pd

url = "https://raw.githubusercontent.com/flyaflya/persuasive/main/starwars.csv"
sw = pd.read_csv(url, usecols=["name", "height", "mass", "homeworld", "species"])
print(sw.shape)
print(sw.head())

ship_url = "https://raw.githubusercontent.com/flyaflya/persuasive/main/shipments.csv"
shipments = pd.read_csv(
    ship_url, parse_dates=["plannedShipDate", "actualShipDate"]
).head(4000)
print(shipments.dtypes)

late = shipments.assign(
    is_late=lambda df: df["actualShipDate"] > df["plannedShipDate"]
)
print(late.head(3))

print(late["is_late"].sum())
print(late["is_late"].mean())

prod_url = "https://raw.githubusercontent.com/flyaflya/persuasive/main/productLine.csv"
products = pd.read_csv(prod_url)
merged = late.merge(products, on="partID", how="left")
print(len(late), len(merged))
print(merged["prodCategory"].isna().sum())

by_cat = (
    merged
    .groupby("prodCategory")
    .agg(shipments=("is_late", "count"), lateRate=("is_late", "mean"))
    .sort_values("lateRate")
    .round(3)
)
print(by_cat)