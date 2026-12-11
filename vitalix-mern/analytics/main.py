import os
from bson import ObjectId
from fastapi import FastAPI, Header, HTTPException
from pymongo import MongoClient

mongo_uri = os.getenv("MONGO_URI")
api_key = os.getenv("ANALYTICS_API_KEY")
if not mongo_uri:
    raise RuntimeError("MONGO_URI environment variable is required")
if not api_key:
    raise RuntimeError("ANALYTICS_API_KEY environment variable is required")

db = MongoClient(mongo_uri)["vitalix"]
app = FastAPI(title="Vitalix analytics")

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/insights")
def insights(artisan: str | None = None, x_api_key: str | None = Header(default=None)):
    if x_api_key != api_key:
        raise HTTPException(status_code=401, detail="Unauthorized")
    f = {"artisan": ObjectId(artisan)} if artisan else {}
    prods = {p["_id"]: p for p in db.products.find(f)}
    revenue, stages = {}, [0] * 8
    for o in db.orders.find(f):
        stages[o["stage"]] += 1
        p = prods.get(o["product"])
        if p:
            revenue[p["name"]] = revenue.get(p["name"], 0) + p["price"] * o["qty"]
    low = [{"name": m["name"], "unit": m["unit"], "qty": m["qty"], "refill": round(max(0, m["min"] * 2 - m["qty"]), 1)}
           for m in db.materials.find(f) if m["qty"] < m["min"]]
    return {"revenue": revenue, "total": sum(revenue.values()), "stages": stages, "low_stock": low}
