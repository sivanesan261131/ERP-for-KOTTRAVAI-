import os
from bson import ObjectId
from fastapi import FastAPI
from pymongo import MongoClient

db = MongoClient(os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017"))["vitalix"]
app = FastAPI(title="Vitalix analytics")

@app.get("/insights")
def insights(artisan: str | None = None):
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
