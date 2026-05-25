import uuid
from datetime import datetime, date, time
from sqlalchemy import String, Enum, Date, Time, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Meeting(Base):
    __tablename__ = "meetings"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    topic: Mapped[str] = mapped_column(String(255), nullable=False)
    topic_th: Mapped[str | None] = mapped_column(String(255))
    meeting_date: Mapped[date] = mapped_column(Date, nullable=False)
    meeting_time: Mapped[time | None] = mapped_column(Time)
    doc_url: Mapped[str | None] = mapped_column(Text)
    created_by: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    status: Mapped[str] = mapped_column(Enum("draft", "published"), nullable=False, default="published")
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    creator: Mapped["User"] = relationship("User", back_populates="meetings_created")
    attendees: Mapped[list["MeetingAttendee"]] = relationship("MeetingAttendee", back_populates="meeting", cascade="all, delete-orphan")
    transcript_lines: Mapped[list["TranscriptLine"]] = relationship("TranscriptLine", back_populates="meeting", cascade="all, delete-orphan", order_by="TranscriptLine.line_order")
