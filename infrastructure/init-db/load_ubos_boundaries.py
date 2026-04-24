#!/usr/bin/env python3
"""
Load UBOS (or HDX/GADM) administrative boundary shapefiles into UGIS PostGIS.
Schema already has geometry columns on regions, districts, counties, sub_counties, parishes, villages.

Data sources:
- UBOS: https://www.ubos.org/ (request shapefiles)
- HDX: https://data.humdata.org/ (search Uganda administrative boundaries)
- GADM: https://gadm.org/download_country.html (Uganda, level 0-5)

Expected in a directory (e.g. ubos_data/):
  Shapefiles: regions.shp, districts.shp, counties.shp, sub_counties.shp, parishes.shp, villages.shp
  Or GeoJSON: regions.geojson, districts.geojson, etc. (e.g. from HDX/geoBoundaries)
  Each must have: name (or NAME, shapeName), and geometry.

Usage:
  DATABASE_URL=postgresql://postgres:...@127.0.0.1:5432/ugis python load_ubos_boundaries.py <path_to_dir>
  Example: python load_ubos_boundaries.py ./ubos_data
"""

import os
import sys
import uuid

try:
    import geopandas as gpd
except ImportError:
    print("Install: pip install geopandas")
    sys.exit(1)
try:
    import psycopg2
    from psycopg2.extras import execute_values
except ImportError:
    print("Install: pip install psycopg2-binary")
    sys.exit(1)


def name_col(gdf):
    for c in ("name", "NAME", "Name", "shapeName", "DISTRICT", "District", "REGION", "Region"):
        if c in gdf.columns:
            return c
    for c in gdf.columns:
        if "name" in c.lower():
            return c
    return gdf.columns[0]


def load_and_upsert(conn, table: str, path: str) -> int:
    if not os.path.exists(path):
        return 0
    gdf = gpd.read_file(path)
    if gdf.crs and gdf.crs.to_epsg() != 4326:
        gdf = gdf.to_crs(epsg=4326)
    name_col_name = name_col(gdf)
    cur = conn.cursor()
    count = 0
    for idx, row in gdf.iterrows():
        name = str(row.get(name_col_name, row.get("NAME", "")))[:100]
        if not name:
            continue
        geom = row.geometry
        if geom is None or geom.is_empty:
            continue
        wkt = geom.wkt
        try:
            # Villages use coordinates (POINT); others use geometry (MULTIPOLYGON)
            if table == "villages":
                geom_sql = "ST_Centroid(ST_SetSRID(ST_GeomFromText(%s), 4326))"
                col = "coordinates"
            else:
                geom_sql = "ST_Multi(ST_SetSRID(ST_GeomFromText(%s), 4326))"
                col = "geometry"
            cur.execute(
                f"UPDATE {table} SET {col} = {geom_sql} WHERE name = %s",
                (wkt, name),
            )
            if cur.rowcount:
                count += 1
            else:
                uid = str(uuid.uuid4())
                cur.execute(
                    f"INSERT INTO {table} (id, name, {col}) VALUES (%s, %s, {geom_sql})",
                    (uid, name, wkt),
                )
                count += 1
        except Exception:
            conn.rollback()
            continue
    conn.commit()
    cur.close()
    return count


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python load_ubos_boundaries.py <directory_with_boundary_files>")
        print("Expected: regions.(shp|geojson), districts.(shp|geojson), counties.(shp|geojson), etc.")
        sys.exit(1)
    data_dir = sys.argv[1]
    db_url = os.environ.get("DATABASE_URL", "postgresql://postgres:charles@127.0.0.1:5432/ugis")
    conn = psycopg2.connect(db_url)
    conn.autocommit = False

    total = 0
    for table in ("regions", "districts", "counties", "sub_counties", "parishes", "villages"):
        path = None
        for ext in (".shp", ".geojson", ".json"):
            p = os.path.join(data_dir, f"{table}{ext}")
            if os.path.exists(p):
                path = p
                break
        if not path:
            continue
        n = load_and_upsert(conn, table, path)
        if n:
            print(f"{table}: updated/inserted {n}")
            total += n
    conn.close()
    print(f"Total: {total} boundaries loaded. If districts had no geometry before, run transform_osm_to_ugis.py again to spatial-join roads.")


if __name__ == "__main__":
    main()
