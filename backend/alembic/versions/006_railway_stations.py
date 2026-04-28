"""Add railway_stations table.

Revision ID: 006
Revises: 005
Create Date: 2025-01-01 00:00:04

"""
from typing import Sequence, Union

from alembic import op

revision: str = "006"
down_revision: Union[str, None] = "005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS railway_stations (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            station_name VARCHAR(200) NOT NULL,
            district_id UUID REFERENCES districts(id),
            sub_county_id UUID REFERENCES sub_counties(id),
            coordinates GEOMETRY(POINT, 4326),
            platform_length_m INTEGER,
            platform_count INTEGER,
            facilities JSONB,
            operational_status VARCHAR(30),
            last_rehabilitation_year INTEGER,
            created_at TIMESTAMPTZ DEFAULT NOW()
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS railway_stations_coordinates_idx ON railway_stations USING GIST (coordinates)")
    op.execute("CREATE INDEX IF NOT EXISTS railway_stations_district_idx ON railway_stations (district_id)")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS railway_stations")
