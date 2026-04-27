"""Add work_orders table.

Revision ID: 003
Revises: 002
Create Date: 2025-01-01 00:00:01

"""
from typing import Sequence, Union

from alembic import op

revision: str = "003"
down_revision: Union[str, None] = "002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS work_orders (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            segment_id UUID REFERENCES road_segments(id),
            intervention_type VARCHAR(80),
            estimated_cost_ugx BIGINT,
            contractor_name VARCHAR(200),
            start_date DATE,
            end_date DATE,
            funding_source VARCHAR(100),
            supervising_engineer VARCHAR(100),
            status VARCHAR(40) DEFAULT 'Planned',
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        )
    """)


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS work_orders")
