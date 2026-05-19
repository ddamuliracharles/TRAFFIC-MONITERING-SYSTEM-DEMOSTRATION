# Uganda Infrastructure GIS (UGIS)

[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![PostGIS](https://img.shields.io/badge/PostGIS-336791?style=flat&logo=postgresql&logoColor=white)](https://postgis.net/)
[![React](https://img.shields.io/badge/React-MapLibre-61dafb)](https://maplibre.org/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat&logo=docker&logoColor=white)](https://www.docker.com/)

National-scale **GIS for roads and railways** in Uganda — built for infrastructure monitoring, district-level filtering, and asset inspection. Phase 1 ships a public web map with road/rail networks, segment detail popups, and PostGIS-backed APIs suitable for traffic and transport planning demos.

**Star this repo** if you work in GIS, civil engineering, or smart mobility — it helps the project reach 16+ stars and more contributors.

## Why this project?

- **Real stack:** FastAPI + async SQLAlchemy + PostGIS, not a static GeoJSON demo
- **Vector tiles:** Martin tile server for performant road/rail layers
- **District workflows:** Filter assets by administrative boundary and inspect segment metadata
- **Docker-first:** One compose file for PostGIS, Redis, MinIO, Martin, API, and web app

## Demo flow

1. Start stack → run migrations → load seed SQL  
2. Open the map → pick a district → click a road or rail segment for attributes  
3. Use OpenAPI docs at `/docs` for roads, districts, railways, and health checks  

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

   On Unix/macOS:

   ```bash
   export DATABASE_URL=postgresql+asyncpg://ugis:ugis_dev_password@localhost:5432/ugis
   ```

3. **Load seed data** (sample region, district, roads, railway)

   ```bash
   docker exec -i ugis-postgis psql -U ugis -d ugis -f - < infrastructure/init-db/02_seed_admin_boundaries.sql
   docker exec -i ugis-postgis psql -U ugis -d ugis -f - < infrastructure/init-db/03_seed_sample_roads_rail.sql
   ```

   PowerShell:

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
   # Set VITE_MAPBOX_TOKEN (https://account.mapbox.com/) or MapLibre-compatible token
   npm install
   npm run dev
   ```

   Open http://localhost:5173 — use the district filter and click segments for details.

## Full stack with Compose

```bash
docker compose -f infrastructure/docker-compose.yml up -d --build
```

Then run migrations and seed (steps 2–3) against the `postgis` service. API: http://localhost:8000 · Map: http://localhost:5173

## Troubleshooting: empty map?

The map reads from **PostgreSQL + PostGIS** via the backend API.

1. Start PostGIS (`docker compose ... up -d postgis`)
2. `alembic upgrade head` from `backend/`
3. Run seed SQL in `infrastructure/init-db/`
4. Start API on port 8000
5. Set `VITE_API_URL=http://localhost:8000` in `web-gis/.env`

Refresh — you should see Uganda outline, sample Kampala roads/rail, and Kampala in the district dropdown.

## Project layout

| Path | Role |
|------|------|
| `backend/` | FastAPI: roads, districts, railways, health; PostGIS models |
| `web-gis/` | React + MapLibre/Mapbox: layers, filters, popups |
| `infrastructure/` | Docker Compose, init SQL, OSM import helpers |

## API (local)

- **Docs:** http://localhost:8000/docs  
- **Health:** `GET /health`, `GET /api/v1/health`  
- **Regions / districts / roads / railways:** `/api/v1/*`  

## Vector tiles

Martin serves PostGIS tables at http://localhost:3000 when running (`road_segments`, `railway_segments`).

## Data import

- Admin boundaries: `infrastructure/init-db/README.md`  
- OSM roads: `infrastructure/init-db/import_osm_roads.py` (GeoJSON from GeoFabrik Uganda, etc.)

## Environment

- `backend/.env` from `backend/.env.example`  
- `web-gis/.env` from `web-gis/.env.example` (`VITE_MAPBOX_TOKEN`, `VITE_API_URL`)

## Related repo

School operations and finance: [SchoolFinanceManagementSystem](https://github.com/ddamuliracharles/SchoolFinanceManagementSystem)

## Author

**Charles Damulira** — [GitHub @ddamuliracharles](https://github.com/ddamuliracharles)

## Contributing

Open an issue for bugs or feature ideas. Pull requests with tests or sample data improvements are especially welcome.
