#!/usr/bin/env python3
"""
Transform planet_osm_line (from osm2pgsql) into UGIS road_segments and railway_segments.
Run after load_osm_pbf.ps1. If districts have geometry, spatial join assigns district_id;
otherwise DEFAULT_DISTRICT_ID is used for roads (or leave NULL if schema allows).

Usage:
  DATABASE_URL=postgresql://postgres:...@127.0.0.1:5432/ugis python transform_osm_to_ugis.py
"""

import os
import sys
import uuid

try:
    import psycopg2
    from psycopg2.extras import execute_batch
except ImportError:
    print("Install: pip install psycopg2-binary")
    sys.exit(1)


def osm_highway_to_road_class(highway: str) -> str:
    if not highway:
        return "Village"
    h = highway.lower()
    if h in ("motorway", "trunk", "primary", "primary_link", "trunk_link", "motorway_link"):
        return "A"
    if h in ("secondary", "secondary_link"):
        return "B"
    if h in ("tertiary", "tertiary_link"):
        return "C"
    if h in ("unclassified", "residential", "living_street", "service"):
        return "D"
    return "Village"


def osm_surface_to_surface_type(surface: str) -> str | None:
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
    db_url = os.environ.get(
        "DATABASE_URL",
        "postgresql://postgres:charles@127.0.0.1:5432/ugis",
    )
    default_district_id = os.environ.get(
        "DEFAULT_DISTRICT_ID",
        "b0000000-0000-0000-0000-000000000001",
    )

    conn = psycopg2.connect(db_url)
    conn.autocommit = False
    cur = conn.cursor()

    # Check planet_osm_line exists
    cur.execute("""
        SELECT EXISTS (
            SELECT FROM information_schema.tables
            WHERE table_schema = 'public' AND table_name = 'planet_osm_line'
        )
    """)
    if not cur.fetchone()[0]:
        print("planet_osm_line not found. Run load_osm_pbf.ps1 first (osm2pgsql).")
        conn.close()
        sys.exit(1)

    # Check if any district has geometry for spatial join
    cur.execute("""
        SELECT EXISTS (
            SELECT 1 FROM districts WHERE geometry IS NOT NULL LIMIT 1
        )
    """)
    has_district_geom = cur.fetchone()[0]

    # Roads from planet_osm_line
    highway_values = (
        "motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link",
        "secondary", "secondary_link", "tertiary", "tertiary_link",
        "unclassified", "residential", "living_street", "service",
    )
    cur.execute("""
        SELECT osm_id, name, ref, highway, surface, ST_AsText(ST_Transform(way, 4326)) AS way
        FROM planet_osm_line
        WHERE highway = ANY(%s)
        AND way IS NOT NULL AND ST_IsValid(way)
    """, (list(highway_values),))
    rows = cur.fetchall()

    inserted_roads = 0
    for row in rows:
        osm_id, name, ref, highway, surface, wkt_or_geom = row
        road_class = osm_highway_to_road_class(highway or "")
        road_id = (ref or name or f"OSM-{osm_id}")[:20]
        segment_code = f"OSM-{abs(osm_id)}-{uuid.uuid4().hex[:6].upper()}"
        road_name = (name or "")[:200] or None
        road_number = (ref or "")[:20] or None
        surface_type = osm_surface_to_surface_type((surface or ""))
        geom_wkt = wkt_or_geom if isinstance(wkt_or_geom, str) else None
        if not geom_wkt:
            continue
        try:
            if has_district_geom:
                cur.execute("""
                    INSERT INTO road_segments (
                        road_id, segment_code, road_name, road_number, road_class,
                        geometry, length_m, surface_type, district_id
                    )
                    SELECT %s, %s, %s, %s, %s,
                        ST_SetSRID(ST_GeomFromText(%s), 4326),
                        ROUND(ST_Length(ST_SetSRID(ST_GeomFromText(%s), 4326)::geography)::numeric, 2),
                        %s,
                        (SELECT id FROM districts d
                         WHERE d.geometry IS NOT NULL
                         AND ST_Intersects(ST_SetSRID(ST_GeomFromText(%s), 4326), d.geometry)
                         LIMIT 1)
                    ON CONFLICT (segment_code) DO NOTHING
                """, (road_id, segment_code, road_name, road_number, road_class, geom_wkt, geom_wkt, surface_type, geom_wkt))
            else:
                cur.execute("""
                    INSERT INTO road_segments (
                        road_id, segment_code, road_name, road_number, road_class,
                        geometry, length_m, surface_type, district_id
                    )
                    SELECT %s, %s, %s, %s, %s,
                        ST_SetSRID(ST_GeomFromText(%s), 4326),
                        ROUND(ST_Length(ST_SetSRID(ST_GeomFromText(%s), 4326)::geography)::numeric, 2),
                        %s, %s::uuid
                    ON CONFLICT (segment_code) DO NOTHING
                """, (road_id, segment_code, road_name, road_number, road_class, geom_wkt, geom_wkt, surface_type, default_district_id))
            if cur.rowcount:
                inserted_roads += 1
        except Exception as e:
            conn.rollback()
            continue
    conn.commit()

    # Railways
    cur.execute("""
        SELECT osm_id, name, railway, ST_AsText(ST_Transform(way, 4326)) AS way
        FROM planet_osm_line
        WHERE railway IS NOT NULL AND way IS NOT NULL AND ST_IsValid(way)
    """)
    rail_rows = cur.fetchall()
    inserted_rail = 0
    for row in rail_rows:
        osm_id, name, railway, wkt_or_geom = row
        segment_code = f"UR-OSM-{abs(osm_id)}-{uuid.uuid4().hex[:6].upper()}"
        line_name = (name or f"Railway {osm_id}")[:200]
        geom_wkt = wkt_or_geom if isinstance(wkt_or_geom, str) else None
        if not geom_wkt:
            continue
        operational_status = "Degraded"
        if has_district_geom:
            cur.execute("""
                INSERT INTO railway_segments (
                    line_name, segment_code, gauge_mm, track_type, operational_status,
                    ownership, geometry, district_id
                )
                SELECT %s, %s, 1000, 'Single', %s, 'Uganda Railways Corporation',
                    ST_SetSRID(ST_GeomFromText(%s), 4326),
                    (SELECT id FROM districts d
                     WHERE d.geometry IS NOT NULL
                     AND ST_Intersects(ST_SetSRID(ST_GeomFromText(%s), 4326), d.geometry)
                     LIMIT 1)
                ON CONFLICT (segment_code) DO NOTHING
            """, (line_name, segment_code, operational_status, geom_wkt, geom_wkt))
        else:
            cur.execute("""
                INSERT INTO railway_segments (
                    line_name, segment_code, gauge_mm, track_type, operational_status,
                    ownership, geometry, district_id
                )
                VALUES (%s, %s, 1000, 'Single', %s, 'Uganda Railways Corporation',
                    ST_SetSRID(ST_GeomFromText(%s), 4326), %s::uuid)
                ON CONFLICT (segment_code) DO NOTHING
            """, (line_name, segment_code, operational_status, geom_wkt, default_district_id))
        if cur.rowcount:
            inserted_rail += 1
    conn.commit()

    cur.close()
    conn.close()
    print(f"Inserted {inserted_roads} road segments, {inserted_rail} railway segments.")


if __name__ == "__main__":
    main()
