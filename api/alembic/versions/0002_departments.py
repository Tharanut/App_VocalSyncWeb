"""add departments table

Revision ID: 0002
Revises: 0001
Create Date: 2026-04-27
"""
from alembic import op
import sqlalchemy as sa

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "departments",
        sa.Column("id", sa.Integer, primary_key=True, autoincrement=True),
        sa.Column("name", sa.String(100), nullable=False, unique=True),
        sa.Column("created_at", sa.DateTime, server_default=sa.func.now()),
    )

    # Seed จาก department ที่มีอยู่ใน users table
    op.execute("""
        INSERT IGNORE INTO departments (name)
        SELECT DISTINCT department FROM users
        WHERE department IS NOT NULL AND department != ''
        ORDER BY department
    """)


def downgrade() -> None:
    op.drop_table("departments")
