"""
Revision ID: add_storms_table
Revises: add_volcanic_activity_table
Create Date: 2026-03-16
"""

from alembic import op
import sqlalchemy as sa

revision = "add_storms_table"
down_revision = "add_volcanic_activity_table"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "storms",
        sa.Column("id", sa.Integer, primary_key=True, index=True),
        sa.Column("storm_id", sa.String, unique=True, index=True, nullable=False),
        sa.Column("name", sa.String, index=True),
        sa.Column("storm_type", sa.String, nullable=True),
        sa.Column("category", sa.Integer, nullable=True),
        sa.Column("latitude", sa.Float, nullable=False),
        sa.Column("longitude", sa.Float, nullable=False),
        sa.Column("wind_speed", sa.Float, nullable=True),
        sa.Column("pressure", sa.Float, nullable=True),
        sa.Column("movement_dir", sa.Integer, nullable=True),
        sa.Column("movement_speed", sa.Float, nullable=True),
        sa.Column("basin", sa.String, nullable=True),
        sa.Column("is_active", sa.Boolean, default=True),
        sa.Column("timestamp", sa.DateTime, nullable=True),
        sa.Column("last_update", sa.DateTime, nullable=False),
    )


def downgrade() -> None:
    op.drop_table("storms")
