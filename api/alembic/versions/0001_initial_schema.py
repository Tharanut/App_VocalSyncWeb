"""initial schema

Revision ID: 0001
Revises:
Create Date: 2026-04-27
"""
from alembic import op
import sqlalchemy as sa

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("name_th", sa.String(100)),
        sa.Column("username", sa.String(50), nullable=False, unique=True),
        sa.Column("email", sa.String(150), nullable=False, unique=True),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("department", sa.String(100)),
        sa.Column("role", sa.Enum("admin", "member"), nullable=False, server_default="member"),
        sa.Column("status", sa.Enum("active", "inactive"), nullable=False, server_default="active"),
        sa.Column("last_active_at", sa.DateTime),
        sa.Column("created_at", sa.DateTime, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime, server_default=sa.func.now(), onupdate=sa.func.now()),
    )

    op.create_table(
        "meetings",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("topic", sa.String(255), nullable=False),
        sa.Column("topic_th", sa.String(255)),
        sa.Column("meeting_date", sa.Date, nullable=False),
        sa.Column("meeting_time", sa.Time),
        sa.Column("doc_url", sa.Text),
        sa.Column("created_by", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("status", sa.Enum("draft", "published"), nullable=False, server_default="published"),
        sa.Column("created_at", sa.DateTime, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime, server_default=sa.func.now(), onupdate=sa.func.now()),
    )
    op.create_index("idx_meetings_date", "meetings", ["meeting_date"])
    op.create_index("idx_meetings_created_by", "meetings", ["created_by"])

    op.create_table(
        "meeting_attendees",
        sa.Column("meeting_id", sa.String(36), sa.ForeignKey("meetings.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), primary_key=True),
    )

    op.create_table(
        "transcript_lines",
        sa.Column("id", sa.BigInteger, primary_key=True, autoincrement=True),
        sa.Column("meeting_id", sa.String(36), sa.ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False),
        sa.Column("line_order", sa.Integer, nullable=False),
        sa.Column("speaker", sa.String(100)),
        sa.Column("timestamp_label", sa.String(20)),
        sa.Column("content", sa.Text, nullable=False),
    )
    op.create_index("idx_meeting_order", "transcript_lines", ["meeting_id", "line_order"])

    # FULLTEXT index ต้องใช้ raw SQL เพราะ SQLAlchemy ไม่รองรับโดยตรง
    op.execute("ALTER TABLE transcript_lines ADD FULLTEXT INDEX idx_content (content)")


def downgrade() -> None:
    op.drop_table("transcript_lines")
    op.drop_table("meeting_attendees")
    op.drop_table("meetings")
    op.drop_table("users")
