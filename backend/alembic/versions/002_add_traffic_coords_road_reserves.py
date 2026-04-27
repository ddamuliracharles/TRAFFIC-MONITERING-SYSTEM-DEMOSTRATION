"""Add traffic_counts.coordinates and road_reserves table.

Revision ID: 002
Revises: 001
Create Date: 2025-01-01 00:00:00

"""
from typing import Sequence, Union

from alembic import op

revision: str = "002"
down_revision: Union[str, None] = "001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        ALTER TABLE traffic_counts
        ADD COLUMN IF NOT EXISTS coordinates GEOMETRY(POINT, 4326)
    """)
    op.execute("""
        CREATE TABLE IF NOT EXISTS road_reserves (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            road_segment_id UUID REFERENCES road_segments(id),
            geometry GEOMETRY(MULTIPOLYGON, 4326),
            created_at TIMESTAMPTZ DEFAULT NOW()
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS road_reserves_geometry_idx ON road_reserves USING GIST (geometry)")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS road_reserves")
    op.execute("ALTER TABLE traffic_counts DROP COLUMN IF EXISTS coordinates")
