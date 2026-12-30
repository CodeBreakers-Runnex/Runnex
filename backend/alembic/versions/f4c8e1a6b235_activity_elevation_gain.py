"""Ganho de elevacao estimado da corrida, em metros.

NULL nas corridas existentes e nas que nao tiveram altitude confiavel.

Revision ID: f4c8e1a6b235
Revises: e3b5d7f9a124
"""
from alembic import op
import sqlalchemy as sa

revision = "f4c8e1a6b235"
down_revision = "e3b5d7f9a124"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("activities", sa.Column("elevation_gain_m", sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column("activities", "elevation_gain_m")
