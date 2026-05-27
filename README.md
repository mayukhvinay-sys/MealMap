# Food-A-Holic — MERN Recipe App (Minimal)

## Setup

Backend:
1. cd backend
2. cp .env.example .env   (edit MONGO_URI and JWT_SECRET)
3. npm install
4. npm run seed   # optional, adds two sample recipes
5. npm run dev    # or npm start

Frontend:
1. cd frontend
2. npm install
3. set REACT_APP_API_URL if backend not at default http://localhost:5000/api
4. npm start

Notes:
- This is a minimal working starter. It assumes MongoDB is running and accessible.
- For production, add CORS restrictions, input validation, and secure JWT usage.
