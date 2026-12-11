# Vitalix – Artisan ERP (MERN + Python)
MongoDB + Express + React (Vite) + Node, with a Python (FastAPI) analytics service and seed script.
Bilingual EN / தமிழ், roles: Artisan, Customer, Admin. New violet–coral theme.

## Run (4 terminals, MongoDB running locally or set MONGO_URI)
1. `cd analytics && pip install -r requirements.txt && python seed.py && uvicorn main:app --port 8000`
2. `cd server && npm i && npm start`   (API on :5000)
3. `cd client && npm i && npm run dev` (open http://localhost:5173)

Demo logins: Artisan 9876543210 / demo123 · Customer 9000000001 / demo123 · Admin 9000000000 / admin123
Keep the Python service internal: only the Node API should call it (it has no auth of its own).
