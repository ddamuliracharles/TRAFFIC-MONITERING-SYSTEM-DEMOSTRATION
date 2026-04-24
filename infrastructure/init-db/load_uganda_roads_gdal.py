#!/usr/bin/env python3
"""
Load Uganda road network from GeoFabrik OSM PBF using GDAL (no osm2pgsql required).
Downloads uganda-latest.osm.pbf, imports lines with highway tag into staging table,
copies to road_segments, runs spatial join for district_id/region_id, then drops staging.

Usage:
  cd infrastructure/init-db
  set DATABASE_URL=postgresql://postgres:charles@127.0.0.1:5432/ugis
  python load_uganda_roads_gdal.py [path/to/uganda-latest.osm.pbf]

If no PBF path is given, downloads to cache/uganda-latest.osm.pbf (or env CACHE_DIR).
Requires: GDAL (ogr2ogr) on PATH, psycopg2-binary.
"""

import os
import re
import shutil
import subprocess
import sys
import urllib.request

try:
    import psycopg2
except ImportError:
    print("Install: pip install psycopg2-binary")
    sys.exit(1)

GEOFABRIK_PBF = "https://download.geofabrik.de/africa/uganda-latest.osm.pbf"
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_CACHE = os.path.join(SCRIPT_DIR, "cache")
STAGING_TABLE = "osm_roads_staging"


def parse_db_url(url: str) -> dict:
    """Parse DATABASE_URL into host, port, user, password, dbname."""
    # postgresql://user:pass@host:port/dbname
    out = {}
    if not url or not url.startswith("postgresql://"):
        return out
    url = url.replace("postgresql://", "", 1)
    if "@" in url:
        auth, rest = url.rsplit("@", 1)
        if ":" in auth:
            out["user"], out["password"] = auth.split(":", 1)
        else:
            out["user"] = auth
            out["password"] = ""
        parts = rest.split("/", 1)
        hostport = parts[0]
        out["dbname"] = parts[1].split("?")[0] if len(parts) > 1 else "ugis"
        if ":" in hostport:
            out["host"], out["port"] = hostport.rsplit(":", 1)
        else:
            out["host"] = hostport
            out["port"] = "5432"
    return out


def pg_connection_string(parsed: dict) -> str:
    """Build PG: connection string for ogr2ogr."""
    return (
        f"PG:dbname={parsed.get('dbname','ugis')}"
        f" host={parsed.get('host','127.0.0.1')}"
        f" port={parsed.get('port','5432')}"
        f" user={parsed.get('user','postgres')}"
        f" password={parsed.get('password','')}"
    )


def download_pbf(cache_dir: str) -> str:
    path = os.path.join(cache_dir, "uganda-latest.osm.pbf")
    if os.path.isfile(path):
        print(f"Using existing PBF: {path}")
        return path
    os.makedirs(cache_dir, exist_ok=True)
    print(f"Downloading Uganda OSM PBF from GeoFabrik (~343 MB)...")
    try:
        urllib.request.urlretrieve(GEOFABRIK_PBF, path)
    except Exception as e:
        print(f"Download failed: {e}")
        print(f"Download manually from {GEOFABRIK_PBF}")
        print(f"Save to: {path}")
        print("Then run: python load_uganda_roads_gdal.py " + path)
        sys.exit(1)
    print(f"Saved to {path}")
    return path


def run_ogr2ogr(pbf_path: str, pg_conn: str) -> bool:
    """Import OSM lines with highway tag into osm_roads_staging."""
    # OGR OSM "lines" layer: osm_id, name, other_tags, geometry (wkb_geometry in PG)
    sql = 'SELECT osm_id, name, other_tags FROM lines WHERE other_tags LIKE \'%"highway"%\''
    cmd = [
        "ogr2ogr", "-f", "PostgreSQL", pg_conn,
        "-nln", STAGING_TABLE,
        "-t_srs", "EPSG:4326",
        "-sql", sql,
        "-progress",
        pbf_path,
    ]
    print("Running ogr2ogr (this may take several minutes)...")
    try:
        subprocess.run(cmd, check=True)
        return True
    except FileNotFoundError:
        print("ogr2ogr not found. Install GDAL and add it to PATH.")
        return False
    except subprocess.CalledProcessError as e:
        print(f"ogr2ogr failed: {e}")
        return False


def run_sql_file(conn, filepath: str) -> None:
    with open(filepath, "r", encoding="utf-8") as f:
        sql = f.read()
    with conn.cursor() as cur:
        cur.execute(sql)
    conn.commit()


def main() -> None:
    db_url = os.environ.get(
        "DATABASE_URL",
        "postgresql://postgres:charles@127.0.0.1:5432/ugis",
    )
    parsed = parse_db_url(db_url)
    if not parsed:
        print("Set DATABASE_URL (e.g. postgresql://user:pass@host:port/ugis)")
        sys.exit(1)

    if len(sys.argv) >= 2:
        pbf_path = os.path.abspath(sys.argv[1])
        if not os.path.isfile(pbf_path):
            print(f"PBF not found: {pbf_path}")
            sys.exit(1)
    else:
        cache_dir = os.environ.get("CACHE_DIR", DEFAULT_CACHE)
        pbf_path = download_pbf(cache_dir)

    pg_conn = pg_connection_string(parsed)

    # Drop staging if exists so we can re-run
    conn = psycopg2.connect(db_url)
    conn.autocommit = True
    with conn.cursor() as cur:
        cur.execute(f"DROP TABLE IF EXISTS {STAGING_TABLE}")
    conn.close()

    if not run_ogr2ogr(pbf_path, pg_conn):
        sys.exit(1)

    conn = psycopg2.connect(db_url)
    conn.autocommit = False

    # Check geometry column name (GDAL may use wkb_geometry or geom)
    with conn.cursor() as cur:
        cur.execute("""
            SELECT column_name FROM information_schema.columns
            WHERE table_name = %s AND table_schema = 'public'
            AND data_type = 'USER-DEFINED' AND udt_name = 'geometry'
        """, (STAGING_TABLE,))
        row = cur.fetchone()
    geom_col = (row[0] if row else "wkb_geometry")
    conn.commit()

    sql_dir = SCRIPT_DIR
    copy_sql = os.path.join(sql_dir, "04b_osm_staging_to_roads.sql")
    if not os.path.isfile(copy_sql):
        print(f"SQL not found: {copy_sql}")
        conn.close()
        sys.exit(1)

    # If staging has different geometry column, patch SQL in memory
    with open(copy_sql, "r", encoding="utf-8") as f:
        copy_sql_content = f.read()
    if geom_col != "wkb_geometry":
        copy_sql_content = copy_sql_content.replace("wkb_geometry", geom_col)

    print("Copying staging -> road_segments...")
    with conn.cursor() as cur:
        cur.execute(copy_sql_content)
    conn.commit()

    spatial_sql = os.path.join(sql_dir, "spatial_join_roads_to_admin.sql")
    if os.path.isfile(spatial_sql):
        print("Running spatial join (district_id, region_id)...")
        run_sql_file(conn, spatial_sql)
    else:
        conn.commit()

    with conn.cursor() as cur:
        cur.execute(f"DROP TABLE IF EXISTS {STAGING_TABLE}")
    conn.commit()
    conn.close()

    print("Done. Verify with: SELECT COUNT(*), COUNT(district_id) FROM road_segments;")


if __name__ == "__main__":
    main()
