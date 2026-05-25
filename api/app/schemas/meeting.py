from datetime import date, time, datetime
from pydantic import BaseModel


class TranscriptLineIn(BaseModel):
    speaker: str | None = None
    timestamp_label: str | None = None
    content: str


class MeetingCreate(BaseModel):
    topic: str
    topic_th: str | None = None
    meeting_date: date
    meeting_time: time | None = None
    doc_url: str | None = None
    attendee_ids: list[str] = []
    transcript_lines: list[TranscriptLineIn] = []
    status: str = "published"


class TranscriptLineOut(BaseModel):
    id: int
    line_order: int
    speaker: str | None
    timestamp_label: str | None
    content: str
    model_config = {"from_attributes": True}


class AttendeeOut(BaseModel):
    id: str
    name: str
    name_th: str | None
    username: str
    email: str
    department: str | None
    model_config = {"from_attributes": True}


class CreatorOut(BaseModel):
    id: str
    name: str
    name_th: str | None
    username: str
    email: str
    department: str | None
    model_config = {"from_attributes": True}


class MeetingOut(BaseModel):
    id: str
    topic: str
    topic_th: str | None
    meeting_date: date
    meeting_time: time | None
    doc_url: str | None
    created_by: str
    status: str
    created_at: datetime
    creator: CreatorOut | None = None
    attendees: list[AttendeeOut] = []
    transcript_lines: list[TranscriptLineOut] = []
    model_config = {"from_attributes": True}


class MeetingListItem(BaseModel):
    id: str
    topic: str
    topic_th: str | None
    meeting_date: date
    meeting_time: time | None
    doc_url: str | None
    created_by: str
    status: str
    created_at: datetime
    creator: CreatorOut | None = None
    attendees: list[AttendeeOut] = []
    snippet: str = ""
    hits: int = 0
    model_config = {"from_attributes": True}


class MeetingListResponse(BaseModel):
    data: list[MeetingListItem]
    total: int
    page: int
    per_page: int
