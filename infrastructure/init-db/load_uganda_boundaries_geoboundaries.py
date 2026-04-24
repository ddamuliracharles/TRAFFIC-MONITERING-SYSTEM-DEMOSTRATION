#!/usr/bin/env python3
"""
Load Uganda administrative boundaries (regions → villages) from official/open sources
into UGIS PostGIS. Uses geometry aligned with Government of Uganda / UBOS where possible.

Data sources (in order of preference):
1. Official: UBOS shapefiles — https://www.ubos.org/ (request administrative boundaries)
2. HDX: https://data.humdata.org/dataset/geoboundaries-admin-boundaries-for-uganda
3. geoBoundaries API: https://www.geoboundaries.org/ (open, CC-BY 4.0)

This script tries to download geoBoundaries UGA ADM1 (regions) and ADM3 (districts)
via their API and CDN, then UPDATEs geometry on existing seeded regions/districts by name.
For full hierarchy (counties, sub-counties, parishes, villages) with correct boundaries,
use UBOS shapefiles and run: python load_ubos_boundaries.py <path_to_dir_with_shp>

Usage:
  DATABASE_URL=postgresql://postgres:password@127.0.0.1:5432/ugis python load_uganda_boundaries_geoboundaries.py
  # Or with optional data dir (if you already downloaded GeoJSON):
  python load_uganda_boundaries_geoboundaries.py [--data-dir ./downloaded_geojson]
"""

import io
import json
import os
import sys
import tempfile
import zipfile
import urllib.request
from pathlib import Path

try:
    import geopandas as gpd
except ImportError:
    print("Install: pip install geopandas")
    sys.exit(1)
try:
    import psycopg2
except ImportError:
    print("Install: pip install psycopg2-binary")
    sys.exit(1)

# geoBoundaries API base
GB_API = "https://www.geoboundaries.org/api/current/gbOpen/UGA"
# jsDelivr CDN (often resolves Git LFS for geoBoundaries)
CDN_BASE = "https://cdn.jsdelivr.net/gh/wmgeolab/geoBoundaries@9469f09/releaseData/gbOpen/UGA"
# GitHub raw -all.zip (one GeoJSON per feature; zip is not LFS)
GITHUB_RAW = "https://github.com/wmgeolab/geoBoundaries/raw/9469f09/releaseData/gbOpen/UGA"


def get_download_url(level: str, simplified: bool = True) -> str:
    """Get GeoJSON URL for a level. simplified=True uses _simplified.geojson (smaller)."""
    suffix = "_simplified.geojson" if simplified else ".geojson"
    return f"{CDN_BASE}/{level}/geoBoundaries-UGA-{level}{suffix}"


def fetch_json_url(url: str) -> dict | list | None:
    """Download URL and parse JSON. Returns None on failure or if response is LFS pointer."""
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "UGIS-Boundaries-Loader/1.0"})
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw = resp.read().decode("utf-8")
    except Exception as e:
        print(f"  Download failed: {e}")
        return None
    if "oid sha256" in raw[:500] or "version https://git-lfs" in raw[:200]:
        print("  (URL returned Git LFS pointer; file not available from this mirror)")
        return None
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return None


def name_from_feature(feat: dict) -> str | None:
    """Get display name from geoBoundaries feature properties."""
    props = feat.get("properties") or {}
    for key in ("shapeName", "name", "NAME", "name_1", "ADM2_EN", "ADM3_EN"):
        if key in props and props[key]:
            return str(props[key]).strip()[:100]
    return None


def load_geojson_to_gdf(path_or_url: str):
    """Load GeoJSON from file path or URL into GeoDataFrame. CRS forced to EPSG:4326."""
    if path_or_url.startswith("http"):
        data = fetch_json_url(path_or_url)
        if data is None:
            return None
        if isinstance(data, dict) and data.get("type") == "FeatureCollection":
            gdf = gpd.GeoDataFrame.from_features(data["features"])
        else:
            return None
    else:
        if not os.path.exists(path_or_url):
            return None
        gdf = gpd.read_file(path_or_url)
    if gdf is None or gdf.empty:
        return None
    if gdf.crs and gdf.crs.to_epsg() != 4326:
        gdf = gdf.to_crs(epsg=4326)
    return gdf


def download_zip_and_load_gdf(level: str) -> gpd.GeoDataFrame | None:
    """Download geoBoundaries -all.zip for level and load all features into one GeoDataFrame."""
    url = f"{GITHUB_RAW}/{level}/geoBoundaries-UGA-{level}-all.zip"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "UGIS-Boundaries-Loader/1.0"})
        with urllib.request.urlopen(req, timeout=120) as resp:
            zip_data = resp.read()
    except Exception as e:
        print(f"  Zip download failed: {e}")
        return None
    if len(zip_data) < 100 or not zip_data.startswith(b"PK"):
        print("  (Response is not a valid zip)")
        return None
    features = []
    with zipfile.ZipFile(io.BytesIO(zip_data), "r") as z:
        for name in z.namelist():
            if not name.endswith(".geojson"):
                continue
            try:
                with z.open(name) as f:
                    data = json.loads(f.read().decode("utf-8"))
                if isinstance(data, dict) and data.get("type") == "Feature":
                    features.append(data)
                elif isinstance(data, dict) and data.get("type") == "FeatureCollection":
                    features.extend(data.get("features", []))
            except (json.JSONDecodeError, KeyError):
                continue
    if not features:
        print("  No features in zip")
        return None
    gdf = gpd.GeoDataFrame.from_features(features)
    if gdf.crs and gdf.crs.to_epsg() != 4326:
        gdf = gdf.to_crs(epsg=4326)
    return gdf


def update_table_geometry_by_name(conn, table: str, gdf: gpd.GeoDataFrame, name_attr: str = "shapeName") -> int:
    """Update geometry for rows matched by name. Returns number of rows updated."""
    if name_attr not in gdf.columns:
        for c in ("shapeName", "name", "NAME", "name_1"):
            if c in gdf.columns:
                name_attr = c
                break
        else:
            name_attr = gdf.columns[0]
    cur = conn.cursor()
    count = 0
    for _, row in gdf.iterrows():
        name = str(row.get(name_attr, ""))[:100].strip()
        if not name:
            continue
        geom = row.geometry
        if geom is None or geom.is_empty:
            continue
        wkt = geom.wkt
        try:
            cur.execute(
                f"UPDATE {table} SET geometry = ST_Multi(ST_SetSRID(ST_GeomFromText(%s), 4326)) WHERE name = %s",
                (wkt, name),
            )
            if cur.rowcount:
                count += 1
        except Exception as e:
            conn.rollback()
            print(f"  Warning: update {table} name={name!r}: {e}")
            continue
    conn.commit()
    cur.close()
    return count


def main() -> None:
    data_dir = None
    if len(sys.argv) > 1 and sys.argv[1] == "--data-dir" and len(sys.argv) > 2:
        data_dir = Path(sys.argv[2])
    db_url = os.environ.get("DATABASE_URL", "postgresql://postgres:charles@127.0.0.1:5432/ugis")

    print("Uganda administrative boundaries loader (Government-aligned sources)")
    print("Connecting to database...")
    conn = psycopg2.connect(db_url)
    conn.autocommit = False

    total = 0

    # ADM1 = Regions (4 in geoBoundaries; we have 5 including Kampala)
    for label, table, level in (
        ("Regions (ADM1)", "regions", "ADM1"),
        ("Districts (ADM3)", "districts", "ADM3"),
    ):
        print(f"\n--- {label} ---")
        gdf = None
        if data_dir:
            candidates = list(data_dir.glob(f"*{level}*.geojson")) + list(data_dir.glob(f"*{level.lower()}*.geojson"))
            if candidates:
                gdf = load_geojson_to_gdf(str(candidates[0]))
        if gdf is None:
            url = get_download_url(level, simplified=True)
            print(f"  Trying {url} ...")
            gdf = load_geojson_to_gdf(url)
        if gdf is None or gdf.empty:
            print(f"  Trying -all.zip ...")
            gdf = download_zip_and_load_gdf(level)
        if gdf is None or gdf.empty:
            print(f"  No data for {table}. Download from HDX/UBOS and use --data-dir or load_ubos_boundaries.py")
            continue
        # Ensure we have a name column (geoBoundaries uses shapeName; from_features flattens properties)
        if "shapeName" not in gdf.columns:
            for c in gdf.columns:
                if c in ("name", "NAME", "name_1", "ADM2_EN", "ADM3_EN") or "name" in c.lower():
                    gdf["shapeName"] = gdf[c]
                    break
        n = update_table_geometry_by_name(conn, table, gdf)
        if n:
            print(f"  Updated {n} rows in {table}")
            total += n
        else:
            print(f"  No rows matched by name in {table}. Check name column in GeoJSON.")

    conn.close()
    print(f"\nTotal boundaries updated: {total}")
    print("\nFor counties, sub-counties, parishes and villages with correct boundaries,")
    print("obtain UBOS/HDX shapefiles and run: python load_ubos_boundaries.py <dir_with_shp>")


if __name__ == "__main__":
    main()
