"""Add budget_allocations table for budget overview.

Revision ID: 004
Revises: 003
Create Date: 2025-01-01 00:00:02

"""
from typing import Sequence, Union

from alembic import op

revision: str = "004"
down_revision: Union[str, None] = "003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS budget_allocations (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            year INTEGER NOT NULL,
            district_id UUID REFERENCES districts(id),
            amount_ugx BIGINT NOT NULL,
            funding_source VARCHAR(100),
            created_at TIMESTAMPTZ DEFAULT NOW()
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS budget_allocations_year_idx ON budget_allocations (year)")
    op.execute("CREATE INDEX IF NOT EXISTS budget_allocations_district_idx ON budget_allocations (district_id)")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS budget_allocations")
