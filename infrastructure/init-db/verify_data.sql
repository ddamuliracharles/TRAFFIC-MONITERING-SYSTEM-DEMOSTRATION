-- Verify road and railway data loaded. Run after 04_osm_to_roads_rail.sql and spatial_join_roads_to_admin.sql.
-- Expected: non-zero counts.

-- Road segments by class (count and km)
SELECT road_class, COUNT(*) AS segments, ROUND(SUM(length_m)/1000, 1) AS km
FROM road_segments
GROUP BY road_class
ORDER BY road_class;

-- Railway segments total
SELECT COUNT(*) AS railway_segments FROM railway_segments;

-- Road segments with district assigned
SELECT COUNT(*) AS roads_with_district FROM road_segments WHERE district_id IS NOT NULL;
