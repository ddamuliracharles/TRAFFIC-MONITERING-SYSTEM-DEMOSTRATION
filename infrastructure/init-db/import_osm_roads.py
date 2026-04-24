#!/usr/bin/env python3
"""
Load road (and optionally railway) features from a GeoJSON file into UGIS PostGIS.
Use with GeoFabrik Uganda OSM export converted to GeoJSON, or any GeoJSON with
LineString features and properties: highway (or railway), name, surface, etc.

Usage:
  python import_osm_roads.py path/to/uganda-roads.geojson
  DATABASE_URL=postgresql://ugis:...@localhost:5432/ugis python import_osm_roads.py roads.geojson

Requires: pip install geopandas psycopg2-binary
"""

import json
import os
import sys
import uuid

try:
    import geopandas as gpd
    from shapely import wkt
    from shapely.geometry import LineString
except ImportError:
    print("Install: pip install geopandas psycopg2-binary")
    sys.exit(1)

try:
    import psycopg2
    from psycopg2.extras import execute_values
except ImportError:
    print("Install: pip install psycopg2-binary")
    sys.exit(1)


def osm_highway_to_road_class(highway: str) -> str:
    """Map OSM highway tag to UGIS road class."""
    if not highway:
        return "Village"
    h = highway.lower()
    if h in ("motorway", "trunk", "primary"):
        return "A"
    if h in ("secondary", "secondary_link"):
        return "B"
    if h in ("tertiary", "tertiary_link"):
        return "C"
    if h in ("unclassified", "residential", "living_street", "service"):
        return "D"
    if h in ("primary_link", "trunk_link", "motorway_link"):
        return "A"
    return "Village"


def osm_surface_to_surface_type(surface: str) -> str | None:
    """Map OSM surface to UGIS surface_type."""
    if not surface:
        return None
    s = surface.lower()
    if "asphalt" in s or "paved" in s or "tarmac" in s:
        return "Tarmac"
    if "concrete" in s:
        return "Concrete"
    if "gravel" in s:
        return "Gravel"
    if "murram" in s or "laterite" in s:
        return "Murram"
    if "dirt" in s or "earth" in s or "ground" in s:
        return "Earth"
    return "Unimproved"


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python import_osm_roads.py <path/to/roads.geojson>")
        sys.exit(1)
    geojson_path = sys.argv[1]
    db_url = os.environ.get(
        "DATABASE_URL",
        "postgresql://ugis:ugis_dev_password@localhost:5432/ugis",
    )
    # Leave district_id NULL so spatial_join_roads_to_admin.sql can assign by centroid.
    raw_district = os.environ.get("DEFAULT_DISTRICT_ID", "").strip()
    district_id = raw_district if raw_district and raw_district.upper() != "NULL" else None

    gdf = gpd.read_file(geojson_path)
    if gdf.crs and gdf.crs.to_epsg() != 4326:
        gdf = gdf.to_crs(epsg=4326)

    # Filter to roads (and optionally railways)
    if "highway" in gdf.columns:
        gdf = gdf[gdf["highway"].notna()]
    elif "railway" in gdf.columns:
        # For railways we'd insert into railway_segments; for Phase 1 skip or add branch
        print("No 'highway' column found; ensure GeoJSON has road features.")
        sys.exit(1)

    conn = psycopg2.connect(db_url)
    conn.autocommit = False
    cur = conn.cursor()

    inserted = 0
    for idx, row in gdf.iterrows():
        geom = row.geometry
        if geom is None or geom.is_empty or not isinstance(geom, LineString):
            continue
        wkt_geom = geom.wkt
        road_id = row.get("ref") or row.get("name") or f"OSM-{idx}"
        road_id = str(road_id)[:20]
        segment_code = f"OSM-{uuid.uuid4().hex[:8].upper()}"
        road_name = str(row.get("name") or "")[:200] or None
        road_number = str(row.get("ref") or "")[:20] or None
        road_class = osm_highway_to_road_class(str(row.get("highway", "")))
        surface_type = osm_surface_to_surface_type(str(row.get("surface", "")))
        length_m = geom.length * 111320  # rough metres per degree at equator
        try:
            cur.execute(
                """
                INSERT INTO road_segments (
                    road_id, segment_code, road_name, road_number, road_class,
                    district_id, geometry, length_m, surface_type
                ) VALUES (%s, %s, %s, %s, %s, %s, ST_SetSRID(ST_GeomFromText(%s), 4326), %s, %s)
                ON CONFLICT (segment_code) DO NOTHING
                """,
                (
                    road_id,
                    segment_code,
                    road_name,
                    road_number,
                    road_class,
                    district_id,
                    wkt_geom,
                    round(length_m, 2),
                    surface_type,
                ),
            )
            if cur.rowcount:
                inserted += 1
        except Exception as e:
            print(f"Skip row {idx}: {e}")
            conn.rollback()
            continue
    conn.commit()
    cur.close()
    conn.close()
    print(f"Inserted {inserted} road segments.")


if __name__ == "__main__":
    main()
