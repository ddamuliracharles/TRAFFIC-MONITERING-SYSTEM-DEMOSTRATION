-- Spatial join: set district_id, county_id, sub_county_id, parish_id on road_segments
-- using centroid of each segment. Run after UBOS boundaries and OSM roads are loaded.

-- District (by segment centroid)
UPDATE road_segments r
SET district_id = d.id
FROM districts d
WHERE d.geometry IS NOT NULL
  AND ST_Within(ST_Centroid(r.geometry), d.geometry)
  AND r.district_id IS NULL;

-- County
UPDATE road_segments r
SET county_id = c.id
FROM counties c
WHERE c.geometry IS NOT NULL
  AND ST_Within(ST_Centroid(r.geometry), c.geometry)
  AND r.county_id IS NULL;

-- Sub-county
UPDATE road_segments r
SET sub_county_id = s.id
FROM sub_counties s
WHERE s.geometry IS NOT NULL
  AND ST_Within(ST_Centroid(r.geometry), s.geometry)
  AND r.sub_county_id IS NULL;

-- Parish
UPDATE road_segments r
SET parish_id = p.id
FROM parishes p
WHERE p.geometry IS NOT NULL
  AND ST_Within(ST_Centroid(r.geometry), p.geometry)
  AND r.parish_id IS NULL;

-- Region (from district)
UPDATE road_segments r
SET region_id = d.region_id
FROM districts d
WHERE r.district_id = d.id
  AND d.region_id IS NOT NULL
  AND r.region_id IS NULL;
