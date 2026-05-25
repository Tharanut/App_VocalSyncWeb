import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, and_
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models.meeting import Meeting
from app.models.meeting_attendee import MeetingAttendee
from app.models.transcript_line import TranscriptLine
from app.models.user import User
from app.schemas.meeting import (
    MeetingCreate, MeetingOut, MeetingListItem, MeetingListResponse
)
from app.services.meeting_service import parse_transcript, get_snippet
from app.dependencies import get_current_user, require_admin

router = APIRouter()


def _check_owner_or_admin(meeting: Meeting, current: User):
    if current.role != "admin" and meeting.created_by != current.id:
        raise HTTPException(status_code=403, detail="ไม่มีสิทธิ์แก้ไขหรือลบ")


@router.post("", response_model=MeetingOut, status_code=201)
async def create_meeting(
    body: MeetingCreate,
    db: AsyncSession = Depends(get_db),
    current: User = Depends(get_current_user),
):
    if not body.topic.strip():
        raise HTTPException(status_code=422, detail="Topic is required")

    meeting = Meeting(
        id=str(uuid.uuid4()),
        topic=body.topic.strip(),
        topic_th=(body.topic_th or body.topic).strip(),
        meeting_date=body.meeting_date,
        meeting_time=body.meeting_time,
        doc_url=body.doc_url or None,
        created_by=current.id,
        status=body.status,
    )
    db.add(meeting)

    # Attendees
    attendee_ids = list(dict.fromkeys(body.attendee_ids))  # deduplicate
    for uid in attendee_ids:
        db.add(MeetingAttendee(meeting_id=meeting.id, user_id=uid))

    # Transcript lines
    lines = body.transcript_lines if body.transcript_lines else []
    for i, ln in enumerate(lines):
        db.add(TranscriptLine(
            meeting_id=meeting.id,
            line_order=i,
            speaker=ln.speaker,
            timestamp_label=ln.timestamp_label,
            content=ln.content,
        ))

    await db.commit()

    # Reload with relationships
    result = await db.execute(
        select(Meeting)
        .options(
            selectinload(Meeting.creator),
            selectinload(Meeting.attendees).selectinload(MeetingAttendee.user),
            selectinload(Meeting.transcript_lines),
        )
        .where(Meeting.id == meeting.id)
    )
    m = result.scalar_one()
    return _to_meeting_out(m)


@router.get("", response_model=MeetingListResponse)
async def list_meetings(
    q: str = Query(default=""),
    date_range: str = Query(default="any", alias="date"),
    scope: str = Query(default="all"),
    sort: str = Query(default="recent"),
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current: User = Depends(get_current_user),
):
    from datetime import date as dt, timedelta
    today = dt.today()
    cutoff = None
    if date_range == "week":    cutoff = today - timedelta(days=7)
    elif date_range == "month":  cutoff = today - timedelta(days=30)
    elif date_range == "quarter": cutoff = today - timedelta(days=90)

    stmt = (
        select(Meeting)
        .options(
            selectinload(Meeting.creator),
            selectinload(Meeting.attendees).selectinload(MeetingAttendee.user),
        )
        .where(Meeting.status == "published")
    )

    if cutoff:
        stmt = stmt.where(Meeting.meeting_date >= cutoff)

    if scope == "mine":
        stmt = stmt.where(Meeting.created_by == current.id)
    elif scope == "attended":
        stmt = stmt.where(
            Meeting.id.in_(
                select(MeetingAttendee.meeting_id).where(MeetingAttendee.user_id == current.id)
            )
        )

    result = await db.execute(stmt)
    all_meetings = result.scalars().all()

    # Full-text filter (Python-side เพื่อรองรับ snippet)
    filtered = []
    lq = q.strip().lower()
    for m in all_meetings:
        snippet = ""
        hits = 0
        if lq:
            # ค้นใน topic
            in_topic = lq in m.topic.lower() or (m.topic_th and lq in m.topic_th.lower())
            # ค้นใน creator/attendees
            in_people = (m.creator and lq in m.creator.name.lower()) or any(
                lq in a.user.name.lower() for a in m.attendees if a.user
            )
            # ค้นใน transcript (load on demand)
            lines_result = await db.execute(
                select(TranscriptLine).where(TranscriptLine.meeting_id == m.id)
            )
            lines = lines_result.scalars().all()
            for ln in lines:
                if lq in ln.content.lower():
                    hits += 1
                    if not snippet:
                        snippet = get_snippet(ln.content, q)
            if not in_topic and not in_people and hits == 0:
                continue
        else:
            lines_result = await db.execute(
                select(TranscriptLine).where(TranscriptLine.meeting_id == m.id).limit(1)
            )
            first = lines_result.scalar_one_or_none()
            snippet = first.content[:160] + "…" if first and len(first.content) > 160 else (first.content if first else "")

        filtered.append((m, snippet, hits))

    # Sort
    if sort == "relevance" and lq:
        filtered.sort(key=lambda x: (-x[2], -x[0].meeting_date.toordinal()))
    else:
        filtered.sort(key=lambda x: -x[0].meeting_date.toordinal())

    total = len(filtered)
    page_items = filtered[(page - 1) * per_page: page * per_page]

    items = []
    for m, snippet, hits in page_items:
        item = MeetingListItem(
            id=m.id, topic=m.topic, topic_th=m.topic_th,
            meeting_date=m.meeting_date, meeting_time=m.meeting_time,
            doc_url=m.doc_url, created_by=m.created_by, status=m.status,
            created_at=m.created_at, snippet=snippet, hits=hits,
            creator=m.creator,
            attendees=[a.user for a in m.attendees if a.user],
        )
        items.append(item)

    return MeetingListResponse(data=items, total=total, page=page, per_page=per_page)


@router.get("/{meeting_id}", response_model=MeetingOut)
async def get_meeting(
    meeting_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Meeting)
        .options(
            selectinload(Meeting.creator),
            selectinload(Meeting.attendees).selectinload(MeetingAttendee.user),
            selectinload(Meeting.transcript_lines),
        )
        .where(Meeting.id == meeting_id)
    )
    m = result.scalar_one_or_none()
    if not m:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return _to_meeting_out(m)


@router.patch("/{meeting_id}", response_model=MeetingOut)
async def update_meeting(
    meeting_id: str,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current: User = Depends(get_current_user),
):
    result = await db.execute(select(Meeting).where(Meeting.id == meeting_id))
    m = result.scalar_one_or_none()
    if not m:
        raise HTTPException(status_code=404, detail="Meeting not found")
    _check_owner_or_admin(m, current)

    if "doc_url" in body:
        m.doc_url = body["doc_url"] or None
    if "topic" in body and body["topic"].strip():
        m.topic = body["topic"].strip()
    if "topic_th" in body:
        m.topic_th = body["topic_th"]

    # อัปเดต transcript lines (ถ้าส่งมา)
    if "transcript_lines" in body and isinstance(body["transcript_lines"], list):
        # ลบบรรทัดเดิมทั้งหมด
        await db.execute(
            __import__("sqlalchemy", fromlist=["delete"]).delete(TranscriptLine)
            .where(TranscriptLine.meeting_id == meeting_id)
        )
        # เพิ่มบรรทัดใหม่
        for i, ln in enumerate(body["transcript_lines"]):
            db.add(TranscriptLine(
                meeting_id=meeting_id,
                line_order=i,
                speaker=ln.get("speaker") or None,
                timestamp_label=ln.get("timestamp_label") or None,
                content=ln.get("content", "").strip(),
            ))

    await db.commit()

    result2 = await db.execute(
        select(Meeting)
        .options(
            selectinload(Meeting.creator),
            selectinload(Meeting.attendees).selectinload(MeetingAttendee.user),
            selectinload(Meeting.transcript_lines),
        )
        .where(Meeting.id == meeting_id)
    )
    return _to_meeting_out(result2.scalar_one())


@router.delete("/{meeting_id}", status_code=204)
async def delete_meeting(
    meeting_id: str,
    db: AsyncSession = Depends(get_db),
    current: User = Depends(get_current_user),
):
    result = await db.execute(select(Meeting).where(Meeting.id == meeting_id))
    m = result.scalar_one_or_none()
    if not m:
        raise HTTPException(status_code=404, detail="Meeting not found")
    _check_owner_or_admin(m, current)
    await db.delete(m)
    await db.commit()


def _to_meeting_out(m: Meeting) -> MeetingOut:
    return MeetingOut(
        id=m.id, topic=m.topic, topic_th=m.topic_th,
        meeting_date=m.meeting_date, meeting_time=m.meeting_time,
        doc_url=m.doc_url, created_by=m.created_by,
        status=m.status, created_at=m.created_at,
        creator=m.creator,
        attendees=[a.user for a in m.attendees if a.user],
        transcript_lines=sorted(m.transcript_lines, key=lambda x: x.line_order),
    )
