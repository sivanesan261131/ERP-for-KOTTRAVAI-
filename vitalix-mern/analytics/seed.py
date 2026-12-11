import os, bcrypt, datetime as dt
from pymongo import MongoClient

db = MongoClient(os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017"))["vitalix"]
for c in ["users", "products", "orders", "materials", "tasks", "notes"]:
    db[c].drop()
h = lambda p: bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()
U = lambda **k: db.users.insert_one(k).inserted_id
M = lambda **k: db.materials.insert_one(k).inserted_id
P = lambda **k: db.products.insert_one(k).inserted_id
a1 = U(role="artisan", name="Lakshmi Devi", phone="9876543210", pw=h("demo123"), location="Pollachi, Tamil Nadu", biz="Lakshmi Pottery Works")
a2 = U(role="artisan", name="Selvi R", phone="9876500011", pw=h("demo123"), location="Udumalpet, Tamil Nadu", biz="Selvi Handlooms")
c1 = U(role="customer", name="Meena Kumar", phone="9000000001", pw=h("demo123"), address="12 Gandhi Street, Coimbatore 641001")
U(role="admin", name="Admin", phone="9000000000", pw=h("admin123"))
m1 = M(artisan=a1, name="Clay", unit="kg", qty=120, min=50, used=340)
m2 = M(artisan=a2, name="Coconut Fibre", unit="kg", qty=30, min=40, used=95)
m3 = M(artisan=a2, name="Cotton Yarn", unit="kg", qty=80, min=30, used=60)
M(artisan=a1, name="Natural Colour", unit="litre", qty=8, min=10, used=12)
p1 = P(artisan=a1, name="Clay Water Pot", cat="Pottery", desc="Hand-thrown clay pot that keeps water naturally cool.", price=250, qty=40, colors=["Terracotta", "Black"], img="", material=m1, per=3)
P(artisan=a1, name="Terracotta Lamp Set", cat="Pottery", desc="Set of 6 festival lamps, hand painted.", price=180, qty=60, colors=["Terracotta", "Orange"], img="", material=m1, per=0.5)
p3 = P(artisan=a2, name="Cotton Saree", cat="Handloom", desc="Soft hand-woven cotton saree with a zari border.", price=1800, qty=6, colors=["Red", "Blue", "Green", "Yellow"], img="", material=m3, per=4)
P(artisan=a2, name="Coir Doormat", cat="Home Decor", desc="Strong coconut fibre doormat, long lasting.", price=180, qty=15, colors=["Brown", "Natural"], img="", material=m2, per=1.5)
now = dt.datetime.utcnow()
def order(code, prod, art, q, col, stage, days_ago):
    hist = [{"s": i, "t": now - dt.timedelta(days=days_ago) + dt.timedelta(hours=6 * i)} for i in range(stage + 1)]
    return db.orders.insert_one(dict(code=code, customer=c1, cname="Meena Kumar", phone="9000000001", product=prod, artisan=art, qty=q,
        color=col, address="12 Gandhi Street, Coimbatore 641001", expected=now + dt.timedelta(days=5), stage=stage, hist=hist, createdAt=now, updatedAt=now)).inserted_id
order("ORD100231", p1, a1, 4, "Terracotta", 0, 0.1)
o2 = order("ORD100232", p3, a2, 2, "Red", 3, 1)
db.tasks.insert_one(dict(artisan=a2, order=o2, product=p3, qty=2, progress=50, due=now + dt.timedelta(days=3)))
db.notes.insert_one(dict(user=a1, en="New order ORD100231 from Meena Kumar", ta="புதிய ஆர்டர் ORD100231 — Meena Kumar", read=False, createdAt=now))
print("Seeded.")
