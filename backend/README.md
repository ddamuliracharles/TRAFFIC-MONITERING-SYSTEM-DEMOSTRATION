# UGIS Backend

## Start the backend (and fix "No data" in the map)

1. **Ensure PostgreSQL is running** (PostgreSQL 18 + PostGIS, database `ugis`).

2. **Start the API** from this folder in a terminal:

   **PowerShell:**
   ```powershell
   cd "c:\Users\MUMBERE COMPUTERS\Desktop\mowt\backend"
   .\run_backend.ps1
   ```
   Or with explicit URL (if your postgres password is different):
   ```powershell
   $env:DATABASE_URL = "postgresql+asyncpg://postgres:YOUR_PASSWORD@127.0.0.1:5432/ugis"
   python -m uvicorn app.main:app --reload --port 8000
   ```

3. **Start the map (frontend)** in another terminal:
   ```powershell
   cd "c:\Users\MUMBERE COMPUTERS\Desktop\mowt\web-gis"
   npm run dev
   ```
   Then open **http://localhost:5173**.

4. If you see "password authentication failed", set the correct password in `backend\.env` (line `DATABASE_URL=...`) or unset any `DATABASE_URL` in your system/user environment so the app uses the `.env` file.

5. **If the map is empty and dropdowns show only "All"**, load demo data (regions, districts, roads, railway stations, etc.):
   ```powershell
   cd "c:\Users\MUMBERE COMPUTERS\Desktop\mowt\backend"
   python -m alembic upgrade head
   python scripts/seed_demo_data.py
   ```
   Then refresh the map page. You should see roads, Railway Stations (toggle in Layers), and Region/District options in the dropdowns.

6. **Load real Uganda counties, sub-counties, parishes, and villages** (so County / Sub-county / Parish / Village dropdowns have options):
   ```powershell
   python scripts/seed_uganda_admin.py
   ```
   This downloads public data from [emugabi/ug-district-data](https://github.com/emugabi/ug-district-data) and seeds thousands of parishes and one village per parish. It covers a subset of districts; run once (idempotent if counties already >100).
