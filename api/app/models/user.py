import uuid
from datetime import datetime
from sqlalchemy import String, Enum, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    name_th: Mapped[str | None] = mapped_column(String(100))
    username: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    email: Mapped[str] = mapped_column(String(150), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    department: Mapped[str | None] = mapped_column(String(100))
    role: Mapped[str] = mapped_column(Enum("admin", "member"), nullable=False, default="member")
    status: Mapped[str] = mapped_column(Enum("active", "inactive"), nullable=False, default="active")
    last_active_at: Mapped[datetime | None] = mapped_column(DateTime)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    meetings_created: Mapped[list["Meeting"]] = relationship("Meeting", back_populates="creator")
    attendances: Mapped[list["MeetingAttendee"]] = relationship("MeetingAttendee", back_populates="user")
