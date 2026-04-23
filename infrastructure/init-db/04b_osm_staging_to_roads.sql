-- Copy from osm_roads_staging (created by ogr2ogr from GeoFabrik PBF) into road_segments.
-- Run after: load_uganda_roads_gdal.py has created osm_roads_staging.
-- Parses highway from other_tags (format "key"=>"value") and maps to road_class.

INSERT INTO road_segments (
  road_id, segment_code, road_name, road_number, road_class,
  geometry, length_m, surface_type
)
SELECT
  SUBSTRING(
    COALESCE(
      NULLIF(TRIM((regexp_match(other_tags::text, 'ref"=>"([^"]*)"'))[1]), ''),
      NULLIF(TRIM(name), ''),
      'OSM-' || osm_id::text
    ), 1, 20
  ),
  'SEG-OSM-' || osm_id::text,
  NULLIF(TRIM(name), ''),
  NULLIF(TRIM((regexp_match(other_tags::text, 'ref"=>"([^"]*)"'))[1]), ''),
  CASE LOWER(COALESCE(
    (regexp_match(other_tags::text, 'highway"=>"([^"]*)"'))[1],
    'unclassified'
  ))
    WHEN 'motorway'    THEN 'A'
    WHEN 'trunk'       THEN 'A'
    WHEN 'primary'     THEN 'A'
    WHEN 'primary_link' THEN 'A'
    WHEN 'trunk_link'  THEN 'A'
    WHEN 'motorway_link' THEN 'A'
    WHEN 'secondary'   THEN 'B'
    WHEN 'secondary_link' THEN 'B'
    WHEN 'tertiary'    THEN 'C'
    WHEN 'tertiary_link' THEN 'C'
    WHEN 'unclassified' THEN 'D'
    WHEN 'residential' THEN 'D'
    WHEN 'living_street' THEN 'D'
    WHEN 'service'     THEN 'D'
    WHEN 'track'       THEN 'Village'
    WHEN 'path'        THEN 'Village'
    ELSE 'D'
  END,
  ST_Transform(wkb_geometry, 4326),
  ROUND(ST_Length(ST_Transform(wkb_geometry, 4326)::geography)::numeric, 2),
  CASE LOWER(COALESCE(
    (regexp_match(other_tags::text, 'surface"=>"([^"]*)"'))[1],
    ''
  ))
    WHEN 'asphalt' THEN 'Tarmac'
    WHEN 'paved'   THEN 'Tarmac'
    WHEN 'tarmac'  THEN 'Tarmac'
    WHEN 'concrete' THEN 'Concrete'
    WHEN 'gravel'  THEN 'Gravel'
    WHEN 'murram'  THEN 'Murram'
    WHEN 'dirt'    THEN 'Earth'
    WHEN 'earth'   THEN 'Earth'
    ELSE NULL
  END
FROM osm_roads_staging
WHERE wkb_geometry IS NOT NULL
  AND ST_GeometryType(wkb_geometry) IN ('ST_LineString', 'ST_MultiLineString')
ON CONFLICT (segment_code) DO NOTHING;
