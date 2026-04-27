"""Initial UGIS schema (PostGIS + core tables)

Revision ID: 001
Revises:
Create Date: 2024-01-01 00:00:00

"""
from typing import Sequence, Union

from alembic import op

revision: str = "001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis")

    op.execute("""
        CREATE TABLE regions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(100) NOT NULL,
            geometry GEOMETRY(MULTIPOLYGON, 4326)
        )
    """)
    op.execute("""
        CREATE TABLE districts (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(100) NOT NULL,
            region_id UUID REFERENCES regions(id),
            district_code VARCHAR(10),
            geometry GEOMETRY(MULTIPOLYGON, 4326)
        )
    """)
    op.execute("""
        CREATE TABLE counties (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(100) NOT NULL,
            district_id UUID REFERENCES districts(id),
            geometry GEOMETRY(MULTIPOLYGON, 4326)
        )
    """)
    op.execute("""
        CREATE TABLE sub_counties (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(100) NOT NULL,
            county_id UUID REFERENCES counties(id),
            sub_county_type VARCHAR(50),
            geometry GEOMETRY(MULTIPOLYGON, 4326)
        )
    """)
    op.execute("""
        CREATE TABLE parishes (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(100) NOT NULL,
            sub_county_id UUID REFERENCES sub_counties(id),
            geometry GEOMETRY(MULTIPOLYGON, 4326)
        )
    """)
    op.execute("""
        CREATE TABLE villages (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(100) NOT NULL,
            parish_id UUID REFERENCES parishes(id),
            coordinates GEOMETRY(POINT, 4326)
        )
    """)

    op.execute("""
        CREATE TABLE road_segments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            road_id VARCHAR(20) NOT NULL,
            segment_code VARCHAR(30) UNIQUE NOT NULL,
            road_name VARCHAR(200),
            road_number VARCHAR(20),
            road_class VARCHAR(20) CHECK (road_class IN ('A','B','C','D','Urban','Village')),
            ownership VARCHAR(50),
            region_id UUID REFERENCES regions(id),
            district_id UUID REFERENCES districts(id),
            county_id UUID REFERENCES counties(id),
            sub_county_id UUID REFERENCES sub_counties(id),
            parish_id UUID REFERENCES parishes(id),
            village_start_id UUID REFERENCES villages(id),
            village_end_id UUID REFERENCES villages(id),
            geometry GEOMETRY(LINESTRING, 4326) NOT NULL,
            length_m DECIMAL(10,2),
            year_constructed INTEGER,
            year_last_upgraded INTEGER,
            surface_type VARCHAR(30),
            carriageway_width_m DECIMAL(5,2),
            number_of_lanes INTEGER DEFAULT 2,
            shoulder_type VARCHAR(30),
            shoulder_width_m DECIMAL(5,2),
            terrain_class VARCHAR(20),
            altitude_min_m INTEGER,
            altitude_max_m INTEGER,
            design_speed_kmh INTEGER,
            max_axle_load_tonnes DECIMAL(5,2),
            flood_risk VARCHAR(20),
            months_impassable VARCHAR[] DEFAULT '{}',
            soil_type VARCHAR(50),
            rainfall_zone VARCHAR(20),
            gazette_status BOOLEAN DEFAULT false,
            gazette_reference VARCHAR(100),
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        )
    """)
    op.execute("CREATE INDEX road_segments_geometry_idx ON road_segments USING GIST (geometry)")
    op.execute("CREATE INDEX road_segments_district_idx ON road_segments (district_id)")

    op.execute("""
        CREATE TABLE condition_surveys (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            segment_id UUID REFERENCES road_segments(id),
            survey_date DATE NOT NULL,
            pci_score INTEGER CHECK (pci_score BETWEEN 0 AND 100),
            iri_value DECIMAL(6,2),
            pothole_count INTEGER,
            pothole_severity VARCHAR(10),
            rutting_depth_mm DECIMAL(6,2),
            cracking_percent DECIMAL(5,2),
            edge_failure_percent DECIMAL(5,2),
            surface_erosion VARCHAR(20),
            surveyor_name VARCHAR(100),
            surveyor_org VARCHAR(100),
            survey_method VARCHAR(30),
            survey_notes TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        )
    """)

    op.execute("""
        CREATE TABLE maintenance_interventions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            segment_id UUID REFERENCES road_segments(id),
            intervention_type VARCHAR(30),
            intervention_subtype VARCHAR(50),
            start_date DATE,
            completion_date DATE,
            contractor_name VARCHAR(200),
            contract_value_ugx BIGINT,
            actual_cost_ugx BIGINT,
            funding_source VARCHAR(100),
            works_description TEXT,
            pre_works_pci INTEGER,
            post_works_pci INTEGER,
            supervising_engineer VARCHAR(100),
            status VARCHAR(30),
            created_at TIMESTAMPTZ DEFAULT NOW()
        )
    """)

    op.execute("""
        CREATE TABLE railway_segments (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            line_name VARCHAR(200),
            segment_code VARCHAR(30) UNIQUE NOT NULL,
            gauge_mm INTEGER,
            track_type VARCHAR(20),
            operational_status VARCHAR(30),
            ownership VARCHAR(100),
            concessionaire VARCHAR(100),
            max_speed_kmh INTEGER,
            max_axle_load_tonnes DECIMAL(5,2),
            track_condition VARCHAR(20),
            last_maintenance_date DATE,
            electrification BOOLEAN DEFAULT false,
            district_id UUID REFERENCES districts(id),
            sub_county_id UUID REFERENCES sub_counties(id),
            geometry GEOMETRY(LINESTRING, 4326) NOT NULL,
            notes TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        )
    """)
    op.execute("CREATE INDEX railway_segments_geometry_idx ON railway_segments USING GIST (geometry)")

    op.execute("""
        CREATE TABLE structures (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            road_segment_id UUID REFERENCES road_segments(id),
            rail_segment_id UUID REFERENCES railway_segments(id),
            structure_type VARCHAR(30),
            name VARCHAR(200),
            coordinates GEOMETRY(POINT, 4326),
            span_m DECIMAL(8,2),
            width_m DECIMAL(6,2),
            material VARCHAR(30),
            load_limit_tonnes DECIMAL(6,2),
            year_built INTEGER,
            condition_score INTEGER,
            last_inspection_date DATE,
            inspector_name VARCHAR(100),
            notes TEXT
        )
    """)

    op.execute("""
        CREATE TABLE survey_photos (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            survey_id UUID REFERENCES condition_surveys(id),
            intervention_id UUID REFERENCES maintenance_interventions(id),
            structure_id UUID REFERENCES structures(id),
            file_path VARCHAR(500),
            coordinates GEOMETRY(POINT, 4326),
            captured_at TIMESTAMPTZ,
            photo_type VARCHAR(30)
        )
    """)

    op.execute("""
        CREATE TABLE traffic_counts (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            segment_id UUID REFERENCES road_segments(id),
            count_year INTEGER,
            aadt INTEGER,
            pct_motorcycles DECIMAL(5,2),
            pct_light_vehicles DECIMAL(5,2),
            pct_medium_trucks DECIMAL(5,2),
            pct_heavy_trucks DECIMAL(5,2),
            count_method VARCHAR(50),
            count_duration_days INTEGER
        )
    """)


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS traffic_counts")
    op.execute("DROP TABLE IF EXISTS survey_photos")
    op.execute("DROP TABLE IF EXISTS structures")
    op.execute("DROP TABLE IF EXISTS railway_segments")
    op.execute("DROP TABLE IF EXISTS maintenance_interventions")
    op.execute("DROP TABLE IF EXISTS condition_surveys")
    op.execute("DROP TABLE IF EXISTS road_segments")
    op.execute("DROP TABLE IF EXISTS villages")
    op.execute("DROP TABLE IF EXISTS parishes")
    op.execute("DROP TABLE IF EXISTS sub_counties")
    op.execute("DROP TABLE IF EXISTS counties")
    op.execute("DROP TABLE IF EXISTS districts")
    op.execute("DROP TABLE IF EXISTS regions")
