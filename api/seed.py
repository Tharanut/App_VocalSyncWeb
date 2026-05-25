"""
seed.py — Populate VocalSync database with demo data
Run: python seed.py
"""
import asyncio
import uuid
from datetime import date, time

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker

from app.config import settings
from app.database import Base
from app.models import User, Meeting, MeetingAttendee, TranscriptLine
from app.services.auth_service import hash_password

engine = create_async_engine(settings.DATABASE_URL, echo=False)
Session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


# ──────────────────────────────────────────────
# USERS  (10 records)
# ──────────────────────────────────────────────
USERS = [
    dict(id="u-suriya",   name="Anan Suriya",      name_th="อนันต์ สุริยา",    username="a.suriya",   email="anan.s@northbeam.co",      department="Sales",       role="member", status="active",   pw="vocal2026"),
    dict(id="u-thompson", name="Maya Thompson",    name_th="Maya Thompson",    username="m.thompson", email="maya.t@northbeam.co",      department="Product",     role="member", status="active",   pw="vocal2026"),
    dict(id="u-admin",    name="Pim Charoensuk",   name_th="พิม เจริญสุข",     username="admin",      email="pim.c@northbeam.co",       department="Operations",  role="admin",  status="active",   pw="admin"),
    dict(id="u-niran",    name="Niran Rattana",    name_th="นิรันดร์ รัตนะ",    username="n.rattana",  email="niran.r@northbeam.co",     department="Engineering", role="member", status="active",   pw="vocal2026"),
    dict(id="u-aaron",    name="Aaron Park",       name_th="Aaron Park",       username="a.park",     email="aaron.p@northbeam.co",     department="Marketing",   role="member", status="active",   pw="vocal2026"),
    dict(id="u-saraporn", name="Saraporn Wongsa",  name_th="สราพร วงศา",       username="s.wongsa",   email="saraporn.w@northbeam.co",  department="Finance",     role="member", status="active",   pw="vocal2026"),
    dict(id="u-leo",      name="Leo Whitaker",     name_th="Leo Whitaker",     username="l.whitaker", email="leo.w@northbeam.co",       department="Engineering", role="member", status="inactive", pw="vocal2026"),
    dict(id="u-prim",     name="Pranisa Boonmee",  name_th="ปราณิสา บุญมี",    username="p.boonmee",  email="pranisa.b@northbeam.co",   department="People",      role="admin",  status="active",   pw="admin"),
    dict(id="u-sasi",     name="Sasiwimon Tan",    name_th="ศศิวิมล ตัน",      username="s.tan",      email="sasi.t@northbeam.co",      department="Design",      role="member", status="active",   pw="vocal2026"),
    dict(id="u-vorn",     name="Vorn Aekphan",     name_th="วร อัครพันธ์",     username="v.aekphan",  email="vorn.a@northbeam.co",      department="Sales",       role="member", status="active",   pw="vocal2026"),
]


# ──────────────────────────────────────────────
# MEETINGS + TRANSCRIPT LINES  (12 records)
# ──────────────────────────────────────────────
MEETINGS = [

    # 1 ─ Q1 Sales Review
    dict(
        id="m-q1-sales",
        topic="Q1 Sales Review — March wrap-up",
        topic_th="สรุปยอดขายประจำเดือนมีนาคม",
        meeting_date=date(2026, 3, 28),
        meeting_time=time(10, 0),
        doc_url="https://docs.google.com/document/d/1f8s9-q1-sales-review-march-2026",
        created_by="u-suriya",
        attendees=["u-suriya", "u-admin", "u-saraporn", "u-aaron"],
        lines=[
            ("Anan",     "00:00", "Alright everyone, let's get started. Quick agenda — March numbers, Q1 forecast, then the pipeline review."),
            ("Pim",      "00:18", "Sounds good. Saraporn, do you want to start with the headline figure?"),
            ("Saraporn", "00:24", "Sure. Q1 sales beat the original target by twelve percent. March alone closed at 4.8 million, our strongest single month so far this year."),
            ("Anan",     "00:48", "That's the kind of number we want to keep saying out loud. Q1 beat target, pipeline is healthy, and the SMB segment is accelerating fastest."),
            ("Aaron",    "01:10", "Marketing-attributed revenue is up too. Webinars are punching above their weight on cost-per-lead."),
            ("Pim",      "01:32", "Good. Anan, what about the sales pipeline coming into Q2?"),
            ("Anan",     "01:38", "Pipeline is up roughly thirty percent year over year. The Q2 sales forecast is conservative but we are tracking ahead."),
            ("Saraporn", "02:02", "One thing to flag — average deal size dipped slightly in March. Volume made up for it, but we should keep an eye on it next quarter."),
            ("Pim",      "02:18", "Noted. Action items: Anan owns the Q2 forecast model, Aaron reviews the webinar mix, Saraporn updates the dashboard with deal-size segmentation."),
            ("Anan",     "02:38", "Works for me. Let's reconvene the first Friday of next month."),
        ],
    ),

    # 2 ─ Onboarding Research Readout
    dict(
        id="m-onboarding",
        topic="Onboarding flow — research readout",
        topic_th="ผลวิจัย Onboarding flow",
        meeting_date=date(2026, 4, 9),
        meeting_time=time(14, 30),
        doc_url="https://docs.google.com/document/d/2k9b-onboarding-research-readout",
        created_by="u-thompson",
        attendees=["u-thompson", "u-sasi", "u-niran", "u-prim"],
        lines=[
            ("Maya",    "00:00", "Thanks for making time. I'll walk through the findings from the onboarding study, then we'll talk about what to ship first."),
            ("Sasi",    "00:14", "Quick reminder — we tested with eight new customers across two segments. Five SMB, three mid-market."),
            ("Maya",    "00:32", "The biggest insight: people don't read the onboarding tour. They tap through it within three seconds. The tour is essentially invisible."),
            ("Niran",   "00:54", "That tracks with what we see in analytics. Median time-to-first-action is around forty seconds — well before the tour finishes."),
            ("Pranisa", "01:12", "So what do we replace it with?"),
            ("Maya",    "01:18", "A short, contextual checklist on the home screen. Three items, marked done as the user uses the product. That worked best in the prototype."),
            ("Sasi",    "01:38", "And the empty state for the dashboard becomes the first item — it teaches by inviting an action, not narrating one."),
            ("Niran",   "01:58", "Engineering-wise we can ship the checklist behind a flag in two weeks if we lock the copy this week."),
            ("Maya",    "02:14", "Great. Action: I own copy by Friday, Sasi owns dashboard empty state, Niran wires it up, we ship to ten percent next sprint."),
        ],
    ),

    # 3 ─ Q2 Roadmap Planning
    dict(
        id="m-roadmap",
        topic="Q2 product roadmap planning",
        topic_th="วางแผนโรดแมปไตรมาส 2",
        meeting_date=date(2026, 4, 15),
        meeting_time=time(9, 0),
        doc_url="https://docs.google.com/document/d/3l7c-q2-roadmap-planning",
        created_by="u-thompson",
        attendees=["u-thompson", "u-niran", "u-admin", "u-aaron", "u-sasi"],
        lines=[
            ("Maya",  "00:00", "Goal of this meeting: pick the three biggest bets for Q2 and assign owners."),
            ("Pim",   "00:14", "Before we list ideas — what are we optimizing for? Sales, retention, or onboarding?"),
            ("Maya",  "00:30", "Retention. The Q1 sales numbers were strong but month-three churn is still our biggest leak."),
            ("Aaron", "00:48", "If retention is the lens, the new onboarding checklist has to ship. That's bet one."),
            ("Niran", "01:08", "Bet two should be a serious investment in search — customers tell us our search is lossy and they can't find their own meetings."),
            ("Maya",  "01:30", "Agreed. Bet three?"),
            ("Sasi",  "01:34", "I'd push for shareable transcripts. It's the most-requested feature in the support log this quarter."),
            ("Pim",   "01:50", "Three bets: onboarding, search, sharing. Owners: Maya for onboarding, Niran for search, Sasi for sharing. Reviews fortnightly."),
        ],
    ),

    # 4 ─ Company All-Hands April
    dict(
        id="m-allhands",
        topic="Company all-hands — April",
        topic_th="ประชุมทีมประจำเดือนเมษายน",
        meeting_date=date(2026, 4, 22),
        meeting_time=time(16, 0),
        doc_url="https://docs.google.com/document/d/4n0d-april-all-hands",
        created_by="u-admin",
        attendees=["u-admin", "u-suriya", "u-thompson", "u-niran", "u-aaron", "u-saraporn", "u-prim", "u-sasi", "u-vorn"],
        lines=[
            ("Pim",   "00:00", "Welcome everyone. Quick agenda: Q1 recap, Q2 priorities, two new starters, and an open Q&A."),
            ("Pim",   "00:20", "Q1 sales beat plan by twelve percent — huge thanks to the sales team and to marketing for keeping the pipeline full."),
            ("Aaron", "00:42", "On the marketing side, we tripled webinar attendance versus Q4. Cost-per-qualified-lead is at an all-time low."),
            ("Maya",  "01:04", "On product, we're locking three bets for Q2: onboarding, search, sharing. We'll send a one-pager after this."),
            ("Pim",   "01:26", "Two new joiners starting Monday. Niran will introduce them in the team channel."),
            ("Vorn",  "02:00", "How will the new search affect the Q2 sales targets we've already committed to?"),
            ("Maya",  "02:14", "Search ships behind a flag, so it won't change customer-facing numbers until we promote it. Q2 sales targets stand."),
        ],
    ),

    # 5 ─ Finance Close April
    dict(
        id="m-finance",
        topic="Finance close — April week 2",
        topic_th="ปิดบัญชีรายเดือน เมษายน",
        meeting_date=date(2026, 4, 18),
        meeting_time=time(11, 0),
        doc_url="https://docs.google.com/document/d/5p1e-finance-close-april",
        created_by="u-saraporn",
        attendees=["u-saraporn", "u-admin"],
        lines=[
            ("Saraporn", "00:00", "Quick close meeting. Three reconciliations open from last week, all on track."),
            ("Pim",      "00:10", "What's outstanding?"),
            ("Saraporn", "00:14", "The Q1 sales accrual entry — I want to walk through it once more before we book it. Volume was high but average deal size dropped, so the timing matters."),
            ("Pim",      "00:36", "Let's book it after Anan signs off the segmentation file. He has it in his queue."),
            ("Saraporn", "00:48", "Sounds good. Other than that, expense categorization is clean. We close Friday."),
        ],
    ),

    # 6 ─ Design System v2 Kickoff
    dict(
        id="m-design",
        topic="Design system v2 kickoff",
        topic_th="เริ่มต้นโครงการ Design System v2",
        meeting_date=date(2026, 4, 25),
        meeting_time=time(13, 0),
        doc_url="https://docs.google.com/document/d/6q2f-design-system-v2",
        created_by="u-sasi",
        attendees=["u-sasi", "u-thompson", "u-niran"],
        lines=[
            ("Sasi",  "00:00", "Kickoff for design system v2. Goal is one source of truth for tokens, components, and motion."),
            ("Maya",  "00:14", "What's the rollout plan? I don't want product teams blocked."),
            ("Sasi",  "00:24", "Parallel tracks. We migrate the marketing site first, then the dashboard, then the legacy admin."),
            ("Niran", "00:42", "Tokens land first — colors, type, spacing — and components consume them. Anything that ships before tokens is throwaway."),
            ("Sasi",  "01:00", "Two-week prototype, full review at the end of the sprint."),
        ],
    ),

    # 7 ─ Marketing Campaign Review
    dict(
        id="m-marketing",
        topic="Marketing campaign review — Q1 wrap",
        topic_th="สรุปแคมเปญการตลาด Q1",
        meeting_date=date(2026, 4, 3),
        meeting_time=time(10, 30),
        doc_url="https://docs.google.com/document/d/7r3g-marketing-q1-campaign-review",
        created_by="u-aaron",
        attendees=["u-aaron", "u-admin", "u-suriya"],
        lines=[
            ("Aaron", "00:00", "Let's walk through the Q1 campaign performance. Three campaigns ran: webinar series, LinkedIn outreach, and the partner co-marketing push."),
            ("Aaron", "00:18", "Webinars were the standout — 420 registrants across four sessions, 34 percent conversion to a qualified demo."),
            ("Pim",   "00:38", "That's well above the benchmark. What drove the jump versus Q4?"),
            ("Aaron", "00:44", "Topic relevance. We stopped doing generic product demos and switched to pain-point-specific sessions. The transcript search topic got 60 percent more sign-ups than any other."),
            ("Anan",  "01:02", "Sales saw the lift. Four of our Q1 closed deals came in through the webinar funnel directly."),
            ("Aaron", "01:18", "LinkedIn was more mixed. Impressions were high but click-through was below target. We're testing shorter copy and video thumbnails in Q2."),
            ("Pim",   "01:36", "Overall Q1 marketing spend came in six percent under budget with better pipeline output. Good result."),
            ("Aaron", "01:50", "For Q2 I'm proposing we double down on webinars and reduce the LinkedIn budget by thirty percent, reallocating to a customer story series."),
            ("Anan",  "02:04", "Sales team is on board with that. Customer stories resonate well at the bottom of the funnel."),
            ("Pim",   "02:14", "Approved. Aaron, send the revised budget model by end of week."),
        ],
    ),

    # 8 ─ Engineering Sprint Retrospective
    dict(
        id="m-retro",
        topic="Engineering sprint retrospective — Sprint 14",
        topic_th="Retrospective วิศวกรรม Sprint 14",
        meeting_date=date(2026, 4, 11),
        meeting_time=time(15, 0),
        doc_url="https://docs.google.com/document/d/8s4h-engineering-sprint-14-retro",
        created_by="u-niran",
        attendees=["u-niran", "u-sasi", "u-thompson"],
        lines=[
            ("Niran", "00:00", "Sprint 14 retro. Let's do a quick round of what went well, what didn't, and one action item each."),
            ("Niran", "00:12", "What went well for me: the search indexing work landed cleanly. No production incidents, and the latency improvement was better than projected."),
            ("Sasi",  "00:28", "Design side: the component library migration is ahead of schedule. We got six components migrated versus the planned four."),
            ("Maya",  "00:42", "Product side: we shipped the onboarding checklist to the ten-percent cohort on day three of the sprint, which was faster than planned."),
            ("Niran", "00:58", "What didn't go well: we underestimated the database migration time. It blocked two days of work."),
            ("Sasi",  "01:10", "Agreed. And the design review cycle was too long — I had three rounds of feedback on the transcript viewer component."),
            ("Maya",  "01:22", "My issue was the spec wasn't finalized before dev started on the filter feature. We ended up reworking the date picker twice."),
            ("Niran", "01:38", "Action items: I'll add a migration dry-run step to the pre-sprint checklist. Sasi, can we timebox design reviews to one round with async comments?"),
            ("Sasi",  "01:48", "Yes, I'll set that as the default in Figma comments."),
            ("Maya",  "01:56", "And I'll make sure specs are signed off before any feature moves to dev. Adding a spec-complete gate to our workflow."),
        ],
    ),

    # 9 ─ People Team Hiring Review
    dict(
        id="m-hiring",
        topic="Hiring review — April pipeline",
        topic_th="ทบทวนการสรรหาพนักงาน เมษายน",
        meeting_date=date(2026, 4, 14),
        meeting_time=time(9, 30),
        doc_url="https://docs.google.com/document/d/9t5i-hiring-review-april",
        created_by="u-prim",
        attendees=["u-prim", "u-admin", "u-niran"],
        lines=[
            ("Pranisa", "00:00", "April hiring review. We have three open roles: two senior engineers and one product designer."),
            ("Pranisa", "00:14", "For the senior engineer roles, we've completed first-round interviews with eight candidates. Three are moving to the technical assessment stage."),
            ("Niran",   "00:28", "I've reviewed the take-home submissions from last week. Two candidates are strong — particularly the one with the database optimization background."),
            ("Pim",     "00:44", "What's the timeline to offer?"),
            ("Pranisa", "00:48", "If the technical rounds go well this week, we can extend offers by the 18th. Onboarding would start first of May."),
            ("Niran",   "01:02", "That works for the team. We have a new project starting in May that needs the extra capacity."),
            ("Pranisa", "01:14", "For the product designer role, we're still at the sourcing stage. The role is competitive and we've had two offers declined this quarter."),
            ("Pim",     "01:28", "Let's discuss the compensation band. I think we may be below market. Can you pull the benchmark data before our next sync?"),
            ("Pranisa", "01:38", "Already requested it. I'll have numbers by Thursday."),
            ("Pim",     "01:46", "Good. Let's revisit on Thursday then and decide whether to adjust the band before the next round of outreach."),
        ],
    ),

    # 10 ─ Weekly Sales Pipeline
    dict(
        id="m-pipeline",
        topic="Weekly sales pipeline — Week 16",
        topic_th="ทบทวน Pipeline ประจำสัปดาห์ที่ 16",
        meeting_date=date(2026, 4, 20),
        meeting_time=time(8, 30),
        doc_url="https://docs.google.com/document/d/10u6j-sales-pipeline-week16",
        created_by="u-suriya",
        attendees=["u-suriya", "u-vorn", "u-admin"],
        lines=[
            ("Anan", "00:00", "Week 16 pipeline call. We have fourteen active opportunities. Six are in proposal stage, four in negotiation, four still in discovery."),
            ("Vorn", "00:18", "The Krungthep Media deal moved into negotiation this week. They came back with a counter on pricing — fifteen percent below our ask."),
            ("Anan", "00:30", "That's within our acceptable range. What's the timeline pressure on their side?"),
            ("Vorn", "00:36", "Budget cycle ends June 30. They need the contract signed by mid-June to get it into this fiscal year."),
            ("Anan", "00:44", "Good leverage for us. Let's hold at list price but offer extended payment terms — ninety days instead of thirty."),
            ("Pim",  "00:58", "Finance can support that. Saraporn confirmed last week we have the cash runway."),
            ("Anan", "01:08", "The Thaicom opportunity in discovery is promising. Vorn, can you schedule a deeper-needs session with their IT team this week?"),
            ("Vorn", "01:18", "On it. I'll reach out today and aim for Thursday."),
            ("Anan", "01:26", "The four negotiation-stage deals represent about 2.4 million in ARR. If two of the four close this month, we're on track for Q2 target."),
            ("Pim",  "01:40", "Good pipeline health. Keep the momentum going and let's reconvene same time next week."),
        ],
    ),

    # 11 ─ Product QA Review
    dict(
        id="m-qa",
        topic="Product QA review — Transcript search feature",
        topic_th="ตรวจสอบคุณภาพฟีเจอร์ค้นหา Transcript",
        meeting_date=date(2026, 4, 23),
        meeting_time=time(14, 0),
        doc_url="https://docs.google.com/document/d/11v7k-qa-review-transcript-search",
        created_by="u-niran",
        attendees=["u-niran", "u-thompson", "u-sasi"],
        lines=[
            ("Niran", "00:00", "QA review for the transcript search feature before we move from ten percent to full rollout."),
            ("Niran", "00:12", "Test coverage is at 87 percent. The two edge cases we're missing are very long transcripts over 50,000 words and non-Latin scripts."),
            ("Maya",  "00:28", "The non-Latin support is critical for our Thai customers. What's the gap?"),
            ("Niran", "00:34", "The FULLTEXT index handles Thai but the snippet extraction has a word-boundary bug. Thai doesn't use spaces the same way."),
            ("Sasi",  "00:48", "I saw that in testing. The highlighted snippet sometimes cuts in the middle of a Thai word."),
            ("Niran", "01:00", "I have a fix ready — switching to character-based boundaries for non-ASCII content. It needs one more code review."),
            ("Maya",  "01:10", "How long to get that reviewed and merged?"),
            ("Niran", "01:14", "Today if someone reviews it this afternoon. I'll post it in the engineering channel now."),
            ("Maya",  "01:20", "I'll flag it to the team. Let's target full rollout on Friday pending that fix and one more day of monitoring."),
            ("Sasi",  "01:32", "Design-wise everything looks good. The highlight colours are accessible and the find-in-page counter updates correctly."),
        ],
    ),

    # 12 ─ Operations Monthly Review
    dict(
        id="m-ops",
        topic="Operations monthly review — April",
        topic_th="รีวิวการดำเนินงานประจำเดือน เมษายน",
        meeting_date=date(2026, 4, 27),
        meeting_time=time(11, 30),
        doc_url="https://docs.google.com/document/d/12w8l-ops-review-april",
        created_by="u-admin",
        attendees=["u-admin", "u-saraporn", "u-prim"],
        lines=[
            ("Pim",      "00:00", "April ops review. Three topics: infrastructure costs, headcount, and process improvements."),
            ("Pim",      "00:10", "Infrastructure first. Cloud spend was up eight percent month-on-month, driven by the new search indexing service."),
            ("Saraporn", "00:22", "The budget variance is within tolerance. We allocated a fifteen percent buffer for the search rollout, so we're actually under plan."),
            ("Pim",      "00:34", "Good. Headcount update — we're at ten active employees, two admin and eight members. One role inactive pending rehire decision."),
            ("Pranisa",  "00:48", "The People team is reviewing that inactive role this week. Decision expected by end of April."),
            ("Pim",      "01:00", "Process improvements: the new meeting transcript workflow has reduced the time-to-searchable from twenty-four hours to under five minutes."),
            ("Saraporn", "01:14", "Finance is already using it. The April close process was noticeably smoother because we could search back through previous meeting notes instantly."),
            ("Pranisa",  "01:28", "Same for People. Reviewing interview feedback used to take half a day. Now I search and find the relevant notes in seconds."),
            ("Pim",      "01:42", "That's exactly the outcome we were aiming for. Let's make sure we capture this as a case study for the all-hands next month."),
        ],
    ),
]


async def run():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with Session() as db:
        # ── Clear existing data ──────────────────────
        for tbl in ("transcript_lines", "meeting_attendees", "meetings", "users"):
            await db.execute(text(f"DELETE FROM {tbl}"))
        await db.commit()
        print("Cleared existing data")

        # ── Insert users ─────────────────────────────
        for u in USERS:
            db.add(User(
                id=u["id"],
                name=u["name"],
                name_th=u["name_th"],
                username=u["username"],
                email=u["email"],
                password_hash=hash_password(u["pw"]),
                department=u["department"],
                role=u["role"],
                status=u["status"],
            ))
        await db.commit()
        print(f"Inserted {len(USERS)} users")

        # ── Insert meetings + attendees + lines ───────
        total_lines = 0
        for m in MEETINGS:
            db.add(Meeting(
                id=m["id"],
                topic=m["topic"],
                topic_th=m["topic_th"],
                meeting_date=m["meeting_date"],
                meeting_time=m["meeting_time"],
                doc_url=m["doc_url"],
                created_by=m["created_by"],
                status="published",
            ))
            for user_id in m["attendees"]:
                db.add(MeetingAttendee(meeting_id=m["id"], user_id=user_id))
            for order, (speaker, ts, content) in enumerate(m["lines"]):
                db.add(TranscriptLine(
                    meeting_id=m["id"],
                    line_order=order,
                    speaker=speaker,
                    timestamp_label=ts,
                    content=content,
                ))
                total_lines += 1
        await db.commit()
        print(f"Inserted {len(MEETINGS)} meetings with {total_lines} transcript lines")

        # ── Summary ───────────────────────────────────
        print("\n=== Seed complete ===")
        print(f"  Users    : {len(USERS)}")
        print(f"  Meetings : {len(MEETINGS)}")
        print(f"  Lines    : {total_lines}")
        print("\nDemo credentials:")
        print("  a.suriya   / vocal2026  (Sales, member)")
        print("  m.thompson / vocal2026  (Product, member)")
        print("  admin      / admin      (Operations, admin)")


if __name__ == "__main__":
    asyncio.run(run())
