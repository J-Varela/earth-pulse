"""
Revision ID: add_volcanic_activity_table
Revises: 411228f0028b_create_earthquake_table
Create Date: 2026-03-16
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'add_volcanic_activity_table'
down_revision = '411228f0028b'
branch_labels = None
depends_on = None

def upgrade():
    op.create_table(
        'volcanic_activity',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('volcano_name', sa.String, index=True),
        sa.Column('location', sa.String),
        sa.Column('latitude', sa.Float),
        sa.Column('longitude', sa.Float),
        sa.Column('activity_type', sa.String),
        sa.Column('alert_level', sa.String),
        sa.Column('eruption_time', sa.DateTime),
        sa.Column('last_update', sa.DateTime)
    )

def downgrade():
    op.drop_table('volcanic_activity')
