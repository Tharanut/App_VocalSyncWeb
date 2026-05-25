"""system settings table

Revision ID: 0003
Revises: 0002
Create Date: 2026-04-27
"""
from alembic import op
import sqlalchemy as sa

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "system_settings",
        sa.Column("key", sa.String(100), primary_key=True),
        sa.Column("value", sa.Text, nullable=True),
        sa.Column("updated_at", sa.DateTime, server_default=sa.func.now(), onupdate=sa.func.now()),
    )
    # Seed: ไม่มี active admin เริ่มต้น (ให้ admin เลือกเอง)
    op.execute("INSERT INTO system_settings (`key`, `value`) VALUES ('notification_admin_id', NULL)")


def downgrade() -> None:
    op.drop_table("system_settings")
