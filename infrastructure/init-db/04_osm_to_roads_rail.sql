-- Transform planet_osm_line (from osm2pgsql) into road_segments and railway_segments.
-- Run after load_osm_pbf.ps1. Requires planet_osm_line with way (geometry) and hstore tags.
-- Then run spatial_join_roads_to_admin.sql to set district_id, sub_county_id, etc.

-- ROADS: insert from planet_osm_line where highway in (motorway, trunk, primary, ...)
INSERT INTO road_segments (
  road_id, segment_code, road_name, road_number,
  road_class, ownership, geometry, length_m,
  surface_type, created_at, updated_at
)
SELECT
  SUBSTRING(
    'UG-' || UPPER(COALESCE(tags->'ref', highway, 'UNK')) || '-' || osm_id::text,
    1, 20
  ),
  'SEG-' || osm_id::text,
  COALESCE(NULLIF(TRIM(name), ''), tags->'name:en', highway || ' road'),
  tags->'ref',
  CASE highway
    WHEN 'motorway'    THEN 'A'
    WHEN 'trunk'       THEN 'A'
    WHEN 'primary'     THEN 'A'
    WHEN 'secondary'   THEN 'B'
    WHEN 'tertiary'    THEN 'C'
    WHEN 'unclassified' THEN 'D'
    WHEN 'residential' THEN 'D'
    WHEN 'track'       THEN 'Village'
    WHEN 'path'        THEN 'Village'
    WHEN 'service'    THEN 'D'
    ELSE 'D'
  END,
  CASE highway
    WHEN 'motorway' THEN 'UNRA'
    WHEN 'trunk'    THEN 'UNRA'
    WHEN 'primary'  THEN 'UNRA'
    WHEN 'secondary' THEN 'UNRA'
    ELSE 'District'
  END,
  ST_Transform(way, 4326),
  ST_Length(ST_Transform(way, 4326)::geography),
  COALESCE(tags->'surface',
    CASE highway
      WHEN 'motorway'  THEN 'Tarmac'
      WHEN 'trunk'     THEN 'Tarmac'
      WHEN 'primary'   THEN 'Tarmac'
      WHEN 'secondary' THEN 'Murram'
      ELSE 'Earth'
    END
  ),
  NOW(), NOW()
FROM planet_osm_line
WHERE highway IN (
  'motorway','trunk','primary','secondary','tertiary',
  'unclassified','residential','track','path','service'
)
AND way IS NOT NULL
ON CONFLICT (segment_code) DO NOTHING;

-- RAILWAYS: insert from planet_osm_line where railway in (rail, narrow_gauge, ...)
INSERT INTO railway_segments (
  line_name, segment_code, gauge_mm, track_type,
  operational_status, ownership, geometry, created_at
)
SELECT
  COALESCE(NULLIF(TRIM(name), ''), 'Uganda Railway Line'),
  'RAIL-' || osm_id::text,
  1000,
  'Single',
  CASE
    WHEN tags->'abandoned' = 'yes' THEN 'Abandoned'
    WHEN tags->'disused' = 'yes'   THEN 'Suspended'
    ELSE 'Degraded'
  END,
  'Uganda Railways Corporation',
  ST_Transform(way, 4326),
  NOW()
FROM planet_osm_line
WHERE railway IN ('rail','narrow_gauge','disused','abandoned')
AND way IS NOT NULL
ON CONFLICT (segment_code) DO NOTHING;
