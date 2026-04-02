"""
Convert storm and volcanic_activity DateTime columns to TIMESTAMPTZ.

Revision ID: add_timezone_to_storm_and_volcanic_datetimes
Revises: add_storms_table
Create Date: 2026-04-01
"""

from alembic import op
import sqlalchemy as sa

revision = "add_timezone_to_storm_and_volcanic_datetimes"
down_revision = "add_storms_table"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("storms") as batch_op:
        batch_op.alter_column(
            "timestamp",
            type_=sa.DateTime(timezone=True),
            existing_type=sa.DateTime(),
            existing_nullable=True,
        )
        batch_op.alter_column(
            "last_update",
            type_=sa.DateTime(timezone=True),
            existing_type=sa.DateTime(),
            existing_nullable=False,
        )

    with op.batch_alter_table("volcanic_activity") as batch_op:
        batch_op.alter_column(
            "eruption_time",
            type_=sa.DateTime(timezone=True),
            existing_type=sa.DateTime(),
            existing_nullable=True,
        )
        batch_op.alter_column(
            "last_update",
            type_=sa.DateTime(timezone=True),
            existing_type=sa.DateTime(),
            existing_nullable=True,
        )


def downgrade() -> None:
    with op.batch_alter_table("storms") as batch_op:
        batch_op.alter_column(
            "timestamp",
            type_=sa.DateTime(),
            existing_type=sa.DateTime(timezone=True),
            existing_nullable=True,
        )
        batch_op.alter_column(
            "last_update",
            type_=sa.DateTime(),
            existing_type=sa.DateTime(timezone=True),
            existing_nullable=False,
        )

    with op.batch_alter_table("volcanic_activity") as batch_op:
        batch_op.alter_column(
            "eruption_time",
            type_=sa.DateTime(),
            existing_type=sa.DateTime(timezone=True),
            existing_nullable=True,
        )
        batch_op.alter_column(
            "last_update",
            type_=sa.DateTime(),
            existing_type=sa.DateTime(timezone=True),
            existing_nullable=True,
        )
