# Uganda Infrastructure GIS (UGIS)

National-scale GIS for roads and railways asset management in Uganda. Phase 1 delivers a public-facing map with the road and rail network, filterable by district.

## Quick start (Docker)

1. **Start infrastructure and services**

   From the project root:

   ```bash
   docker compose -f infrastructure/docker-compose.yml up -d postgis redis minio martin
   ```

2. **Run database migrations**

   ```bash
   cd backend
   pip install -r requirements.txt
   set DATABASE_URL=postgresql+asyncpg://ugis:ugis_dev_password@localhost:5432/ugis
   alembic upgrade head
   ```

   (On Unix: `export DATABASE_URL=postgresql+asyncpg://ugis:ugis_dev_password@localhost:5432/ugis`)

3. **Load seed data** (optional: sample region, district, roads, railway)

   ```bash
   docker exec -i ugis-postgis psql -U ugis -d ugis -f - < infrastructure/init-db/02_seed_admin_boundaries.sql
   docker exec -i ugis-postgis psql -U ugis -d ugis -f - < infrastructure/init-db/03_seed_sample_roads_rail.sql
   ```

   Or from PowerShell:

   ```powershell
   Get-Content infrastructure\init-db\02_seed_admin_boundaries.sql | docker exec -i ugis-postgis psql -U ugis -d ugis
   Get-Content infrastructure\init-db\03_seed_sample_roads_rail.sql | docker exec -i ugis-postgis psql -U ugis -d ugis
   ```

4. **Start the API**

   ```bash
   cd backend
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

5. **Start the Web GIS**

   ```bash
   cd web-gis
   cp .env.example .env
   # Edit .env and set VITE_MAPBOX_TOKEN (get one at https://account.mapbox.com/)
   npm install
   npm run dev
   ```

   Open http://localhost:5173. Use the district filter and click road/rail segments for details.

## No districts or roads on the map?

The map loads roads, railways, and districts from the **backend API**, which reads from **PostgreSQL + PostGIS**. If you see an empty map or "No data — start backend and DB" in the header:

1. **Start PostgreSQL with PostGIS** (e.g. via Docker: `docker compose -f infrastructure/docker-compose.yml up -d postgis`).
2. **Run migrations** so the tables exist: from `backend`, set `DATABASE_URL` and run `alembic upgrade head`.
3. **Load seed data** so there is something to show: run the SQL in `infrastructure/init-db/02_seed_admin_boundaries.sql` and `03_seed_sample_roads_rail.sql` against the database (see `infrastructure/init-db/README.md`).
4. **Start the backend**: `cd backend` then `uvicorn app.main:app --reload --port 8000`.
5. **Point the frontend at the API**: in `web-gis`, set `VITE_API_URL=http://localhost:8000` (in `.env` or when running `npm run dev`).

Then refresh the map. You should see the Uganda outline, sample roads and railway near Kampala, and one district (Kampala) in the dropdown.

## Running everything with Docker Compose

```bash
# Build and start all services (backend, web-gis, postgis, redis, minio, martin)
docker compose -f infrastructure/docker-compose.yml up -d --build
```

Then run migrations and seed (steps 2–3 above) against the `postgis` service. The API will be at http://localhost:8000 and the map at http://localhost:5173. Set `VITE_MAPBOX_TOKEN` in `web-gis/.env` or in the environment for the `web-gis` service.

## Project layout

- **backend/** — FastAPI app: roads and districts API, health, PostGIS.
- **web-gis/** — React + Mapbox GL JS: map, road/railway layers, district filter, segment popups.
- **infrastructure/** — Docker Compose (PostGIS, Redis, MinIO, Martin tile server), init SQL and seed scripts.
- **Uganda_Infrastructure_GIS_Project.md** — Full project specification.

## API

- **Docs:** http://localhost:8000/docs
- **Health:** GET /health, GET /api/v1/health
- **Regions:** GET /api/v1/regions (administrative hierarchy §3)
- **Roads:** GET /api/v1/roads, GET /api/v1/roads/{segment_id}
- **Districts:** GET /api/v1/districts, GET /api/v1/districts/{id}, GET /api/v1/districts/{id}/roads, GET /api/v1/districts/{id}/statistics
- **Railways:** GET /api/v1/railways

## Vector tiles

Martin serves PostGIS tables as vector tiles at http://localhost:3000 (when running). Layers: `road_segments`, `railway_segments`. The web app uses these for the base map and falls back to district roads from the API when a district is selected.

## Data import

- **Admin boundaries:** See `infrastructure/init-db/README.md`. UBOS shapefiles can be loaded with `ogr2ogr` or similar into the admin tables.
- **OSM roads:** Use `infrastructure/init-db/import_osm_roads.py` with a GeoJSON export (e.g. from GeoFabrik Uganda). Requires `geopandas` and `psycopg2-binary`.

## Environment

- **Backend:** Copy `backend/.env.example` to `backend/.env`.
- **Web GIS:** Copy `web-gis/.env.example` to `web-gis/.env` and set `VITE_MAPBOX_TOKEN`.
