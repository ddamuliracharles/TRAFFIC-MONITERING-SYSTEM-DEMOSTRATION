"""Add users table for authentication.

Revision ID: 005
Revises: 004
Create Date: 2025-01-01 00:00:03

"""
from typing import Sequence, Union

from alembic import op

revision: str = "005"
down_revision: Union[str, None] = "004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            email VARCHAR(255) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            name VARCHAR(200),
            role VARCHAR(50) NOT NULL DEFAULT 'Public',
            district_id UUID REFERENCES districts(id),
            active BOOLEAN DEFAULT true,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS users_email_idx ON users (email)")
    op.execute("CREATE INDEX IF NOT EXISTS users_role_idx ON users (role)")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS users")
