-- Sample road and railway segments in Kampala area (run after 02)
-- Coordinates approximate: Kampala centre and environs (WGS84)

INSERT INTO road_segments (
  id, road_id, segment_code, road_name, road_number, road_class, ownership,
  district_id, geometry, length_m, surface_type, number_of_lanes
) VALUES
  (
    'a0000000-0000-0000-0000-000000000001',
    'UG-A109',
    'UG-A109-KLA-0001',
    'Kampala–Entebbe Highway',
    'A109',
    'A',
    'UNRA',
    'b0000000-0000-0000-0000-000000000001',
    ST_SetSRID(ST_GeomFromText('LINESTRING(32.5825 0.3476, 32.5900 0.3500, 32.6000 0.3550)'), 4326),
    5200,
    'Tarmac',
    2
  ),
  (
    'a0000000-0000-0000-0000-000000000002',
    'UG-A104',
    'UG-A104-KLA-0001',
    'Kampala–Gulu Highway',
    'A104',
    'A',
    'UNRA',
    'b0000000-0000-0000-0000-000000000001',
    ST_SetSRID(ST_GeomFromText('LINESTRING(32.5750 0.3450, 32.5825 0.3476, 32.5900 0.3480)'), 4326),
    4800,
    'Tarmac',
    2
  ),
  (
    'a0000000-0000-0000-0000-000000000003',
    'UG-C101',
    'UG-C101-KLA-0001',
    'Kampala District Road',
    'C101',
    'C',
    'District',
    'b0000000-0000-0000-0000-000000000001',
    ST_SetSRID(ST_GeomFromText('LINESTRING(32.5700 0.3400, 32.5780 0.3460)'), 4326),
    2100,
    'Murram',
    1
  )
ON CONFLICT (segment_code) DO NOTHING;

INSERT INTO railway_segments (
  id, line_name, segment_code, gauge_mm, track_type, operational_status,
  ownership, district_id, geometry
) VALUES
  (
    'c0000000-0000-0000-0000-000000000001',
    'Uganda Railway Kampala–Malaba',
    'UR-KLA-001',
    1000,
    'Single',
    'Degraded',
    'Uganda Railways Corporation',
    'b0000000-0000-0000-0000-000000000001',
    ST_SetSRID(ST_GeomFromText('LINESTRING(32.5600 0.3420, 32.5750 0.3460, 32.5850 0.3480)'), 4326)
  )
ON CONFLICT (segment_code) DO NOTHING;
