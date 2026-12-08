# Campus Exchange – Python engine + React frontend

## 1. engine-service (port 8000)
```bash
cd engine-service
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # add Cloudinary keys
gcc -O3 -shared -fPIC -o lib/libengine.so c_src/engine.c   # Windows: -o lib/engine.dll
uvicorn main:app --reload --port 8000
```
`http://localhost:8000/health` -> `native_engine: true` means the C library loaded.
Interactive docs: `http://localhost:8000/docs`

## 2. frontend (port 5173)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## 3. core-service (port 8080, Java)
Pure Java HTTP service (JDK 17+) with PBKDF2 password hashing, HMAC-SHA256 JWT auth, JSON persistence (`core-service/data/db.json`), and seeded sample listings.
```bash
cd core-service
cp .env.example .env
mkdir -p out
javac -d out src/main/java/com/campusexchange/*.java
java -cp out com.campusexchange.Main
```
- `GET /health` -> `{"status": "ok", "service": "core-service"}`
- `POST /api/auth/register`, `POST /api/auth/login` -> `{ "token": "...", "user": {...} }`
- `GET /api/users/me`, `PATCH /api/users/me` (Bearer JWT) -> view and update profile (`name`, `department`, `semester`, `phone`, `bio`, `avatarUrl`)
- `GET /api/users/{id}` -> public seller profile + their listings
- `GET /api/listings?department=&semester=&category=&sellerId=` -> array of listings
- `POST /api/listings` (Bearer JWT): `title, description, price, listingType, category, semester, department, imageUrls[]`
- `PATCH /api/listings/{id}` (Bearer JWT, owner only): `{ "status": "AVAILABLE" | "SOLD" }`
- `DELETE /api/listings/{id}` (Bearer JWT, owner only)

Demo accounts (seeded on first run): `aarav@college.edu`, `diya@college.edu`, `rohan@college.edu`, and `ananya@college.edu` (password: `campus1234`).

## 4. Quick Start (Windows)
Run all three services together from the repository root:
```powershell
.\start-all.ps1
```
