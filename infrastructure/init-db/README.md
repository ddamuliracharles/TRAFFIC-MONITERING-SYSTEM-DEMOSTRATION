# UGIS Database Init & Seed

1. **PostGIS** is enabled automatically via `01_init_postgis.sql` when the PostGIS container is first created.

2. **Schema** is applied by running Alembic migrations from the backend:
   ```bash
   cd backend && alembic upgrade head
   ```

3. **Seed data** (admin boundaries + sample roads/rail) can be loaded after migrations:
   ```bash
   # With Docker (from project root):
   docker exec -i ugis-postgis psql -U ugis -d ugis -f - < infrastructure/init-db/02_seed_admin_boundaries.sql
   docker exec -i ugis-postgis psql -U ugis -d ugis -f - < infrastructure/init-db/03_seed_sample_roads_rail.sql

   # Or pipe from host (PowerShell):
   Get-Content infrastructure\init-db\02_seed_admin_boundaries.sql | docker exec -i ugis-postgis psql -U ugis -d ugis
   Get-Content infrastructure\init-db\03_seed_sample_roads_rail.sql | docker exec -i ugis-postgis psql -U ugis -d ugis
   ```

4. **Full OSM import (roads + railways)** — Priority 1 data load:

   **Step 1A — osm2pgsql on Windows:**  
   Download from [osm2pgsql.org/doc/install.html](https://osm2pgsql.org/doc/install.html). Add to PATH (e.g. `C:\Program Files\osm2pgsql\`).

   **Step 1B — Download Uganda OSM:**  
   URL: https://download.geofabrik.de/africa/uganda-latest.osm.pbf  
   Save to `data/` (e.g. project root `data\uganda-latest.osm.pbf`) or run the script without `-SkipDownload` to download into the script directory.

   **Step 1C — Load OSM into PostGIS:**  
   From `infrastructure/init-db` (PowerShell):
   ```powershell
   .\load_osm_pbf.ps1 -DbName ugis -DbUser postgres -Host 127.0.0.1 -Port 5432 -DataDir "..\..\data"
   ```
   Or with password: `$env:PGPASSWORD='yourpass'; .\load_osm_pbf.ps1 ...`  
   This creates `planet_osm_line` (and other planet_osm_* tables) in the `ugis` database.

   **Step 1D — Transform OSM to road_segments:**  
   Run the SQL that inserts from `planet_osm_line` into `road_segments`:
   ```bash
   psql -U postgres -d ugis -f infrastructure/init-db/04_osm_to_roads_rail.sql
   ```
   Or (Docker): `Get-Content infrastructure\init-db\04_osm_to_roads_rail.sql | docker exec -i ugis-postgis psql -U ugis -d ugis`  
   Alternative: `python transform_osm_to_ugis.py` (uses DATABASE_URL; same outcome with Python).

   **Step 1E — Railways** are included in `04_osm_to_roads_rail.sql` (same file).

   **Step 1F — Spatial assign (district, sub_county, etc.):**  
   After districts (and optionally sub_counties, etc.) have geometry (see step 5), run:
   ```bash
   psql -U postgres -d ugis -f infrastructure/init-db/spatial_join_roads_to_admin.sql
   ```

   **Step 1G — Verify:**  
   Run `verify_data.sql` or manually:
   ```sql
   SELECT road_class, COUNT(*), ROUND(SUM(length_m)/1000,1) AS km FROM road_segments GROUP BY road_class ORDER BY road_class;
   SELECT COUNT(*) FROM railway_segments;
   SELECT COUNT(*) FROM road_segments WHERE district_id IS NOT NULL;
   ```
   Confirm counts are non-zero.

5. **Uganda administrative boundaries (Government-aligned, regions → villages):**
   - See **[README_UGANDA_BOUNDARIES.md](README_UGANDA_BOUNDARIES.md)** for official sources (UBOS, HDX, geoBoundaries, GADM) and step-by-step.
   - **Quick (regions + districts):** `python load_uganda_boundaries_geoboundaries.py` — downloads open boundaries and updates geometry by name.
   - **Full hierarchy (UBOS/HDX):** Place shapefiles or GeoJSON in a directory (e.g. `ubos_data/`) as `regions.shp` or `regions.geojson`, `districts.shp`, etc. (each with `name` or `NAME` and geometry). Run: `python load_ubos_boundaries.py ubos_data`
   - Existing seeded rows are updated with geometry by name.

6. **Spatial join (roads to admin units)**: After boundaries and roads are loaded, run `spatial_join_roads_to_admin.sql` to set `district_id`, `county_id`, `sub_county_id`, `parish_id`, and `region_id` on road_segments.

7. **GeoJSON import (alternative)**: Use `import_osm_roads.py path/to/roads.geojson` for a GeoJSON with highway/surface tags. Leave `DEFAULT_DISTRICT_ID` unset so segments get `district_id` from `spatial_join_roads_to_admin.sql`.

8. **Road network without osm2pgsql (GDAL only):** To load Uganda roads from official OSM (GeoFabrik) without installing osm2pgsql:
   ```bash
   cd infrastructure/init-db
   set DATABASE_URL=postgresql://postgres:yourpass@127.0.0.1:5432/ugis
   python load_uganda_roads_gdal.py
   ```
   This downloads `uganda-latest.osm.pbf` to `cache/`, imports highway lines into `road_segments`, and runs the spatial join. Optional: pass the PBF path to skip download: `python load_uganda_roads_gdal.py D:\data\uganda-latest.osm.pbf`. Requires GDAL (ogr2ogr) on PATH.
