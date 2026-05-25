"use client"
import { useState, useEffect, useRef, useMemo, useCallback } from "react"
import { useRouter, useSearchParams, useParams } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import { getStrings } from "@/lib/i18n"
import api from "@/lib/api"
import type { User } from "@/types"

// ─── Types ─────────────────────────────────────────────────────────────────
interface TranscriptLine {
  id: number; line_order: number
  speaker: string | null; timestamp_label: string | null; content: string
}
interface Meeting {
  id: string; topic: string; topic_th: string | null
  meeting_date: string; meeting_time: string | null
  doc_url: string | null; created_by: string; status: string; created_at: string
  creator: User | null; attendees: User[]; transcript_lines: TranscriptLine[]
}

// ─── Icons ─────────────────────────────────────────────────────────────────
const Ic = {
  ArrowLeft: () => <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>,
  Calendar:  () => <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>,
  Users:     () => <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15 20a5 5 0 0 1 6-4.5"/></svg>,
  User:      () => <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>,
  Doc:       () => <svg viewBox="0 0 24 24" width={17} height={17} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>,
  DocSm:     () => <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>,
  External:  () => <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6"/><path d="M10 14 20 4"/><path d="M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5"/></svg>,
  Copy:      () => <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>,
  Edit:      () => <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4l11-11-4-4L4 16zM14 6l4 4"/></svg>,
  Trash:     () => <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>,
  Lock:      () => <svg viewBox="0 0 24 24" width={12} height={12} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 1 1 8 0v4"/></svg>,
  Search:    () => <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>,
  ChevUp:    () => <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg>,
  ChevDn:    () => <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>,
  Check:     () => <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="oklch(34% 0.07 150)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m4 12 5 5L20 6"/></svg>,
}

// ─── Helpers ───────────────────────────────────────────────────────────────
function initials(name: string) {
  return name.split(" ").map(s => s[0] ?? "").join("").slice(0, 2).toUpperCase()
}
function fmtDate(iso: string, time: string | null, lang: string) {
  const d = new Date(iso + "T00:00:00")
  const str = d.toLocaleDateString(lang === "th" ? "th-TH" : "en-US",
    { day: "numeric", month: "long", year: "numeric" })
  return time ? `${str} · ${time}` : str
}

// Highlight component
function Highlight({ text, q, curIdx, baseIdx = 0 }: {
  text: string; q: string; curIdx: number; baseIdx?: number
}) {
  if (!q.trim()) return <>{text}</>
  const re = new RegExp(`(${q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi")
  const parts = text.split(re)
  let hit = baseIdx
  return <>
    {parts.map((p, i) => {
      if (re.test(p)) {
        const myIdx = hit++
        return (
          <mark key={i}
                className={"hl" + (myIdx === curIdx ? " cur" : "")}
                data-hit={myIdx}
                style={{
                  background: myIdx === curIdx ? "oklch(75% 0.20 60)" : "oklch(92% 0.16 90)",
                  color: myIdx === curIdx ? "oklch(20% 0.06 50)" : "oklch(30% 0.10 70)",
                  padding: "1px 3px", borderRadius: 4, fontWeight: 600,
                  boxShadow: myIdx === curIdx ? "0 0 0 2px oklch(75% 0.20 60 / .35)" : "none",
                }}>
            {p}
          </mark>
        )
      }
      return <span key={i}>{p}</span>
    })}
  </>
}

// ─── Toast ────────────────────────────────────────────────────────────────
function useToast() {
  const [toasts, setToasts] = useState<{ id: string; msg: string; kind: string }[]>([])
  const push = useCallback((msg: string, kind = "default") => {
    const id = Math.random().toString(36).slice(2)
    setToasts(p => [...p, { id, msg, kind }])
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 2600)
  }, [])
  return { toasts, push }
}

// ─── Main Page ────────────────────────────────────────────────────────────
export default function MeetingDetailsPage() {
  const { user, lang } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useParams<{ id: string }>()
  const t = getStrings(lang)
  const { toasts, push } = useToast()

  const [meeting, setMeeting] = useState<Meeting | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  // Find-in-page
  const initialQ = searchParams.get("q") ?? ""
  const [find, setFind] = useState(initialQ)
  const [curHit, setCurHit] = useState(0)
  const transcriptRef = useRef<HTMLDivElement>(null)
  const findInpRef = useRef<HTMLInputElement>(null)

  // Edit panel (doc_url + transcript)
  const [editingDoc, setEditingDoc] = useState(false)
  const [docUrl, setDocUrl] = useState("")
  const [transcriptText, setTranscriptText] = useState("")
  const [savingDoc, setSavingDoc] = useState(false)

  // Confirm delete
  const [confirmDel, setConfirmDel] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    api.get(`/meetings/${params.id}`)
      .then(r => {
        setMeeting(r.data)
        setDocUrl(r.data.doc_url ?? "")
        // แปลง transcript_lines → plain text เพื่อแสดงในช่องแก้ไข
        const lines: TranscriptLine[] = r.data.transcript_lines ?? []
        setTranscriptText(
          lines.map((ln: TranscriptLine) =>
            ln.speaker ? `${ln.speaker}: ${ln.content}` : ln.content
          ).join("\n")
        )
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false))
  }, [params.id])

  // Count total hits across transcript
  const totalHits = useMemo(() => {
    if (!find.trim() || !meeting) return 0
    const re = new RegExp(find.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")
    return meeting.transcript_lines.reduce((acc, ln) => acc + (ln.content.match(re)?.length ?? 0), 0)
  }, [find, meeting])

  // Base offset per line
  const baseIdxByLine = useMemo(() => {
    if (!find.trim() || !meeting) return []
    const re = new RegExp(find.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")
    const arr: number[] = []
    let acc = 0
    for (const ln of meeting.transcript_lines) {
      arr.push(acc)
      acc += ln.content.match(re)?.length ?? 0
    }
    return arr
  }, [find, meeting])

  useEffect(() => { setCurHit(totalHits > 0 ? 0 : -1) }, [find])

  // Scroll to current hit
  useEffect(() => {
    if (curHit < 0 || !transcriptRef.current) return
    const node = transcriptRef.current.querySelector(`mark[data-hit="${curHit}"]`) as HTMLElement
    if (node) {
      const rect = node.getBoundingClientRect()
      if (rect.top < 120 || rect.bottom > window.innerHeight - 80) {
        window.scrollTo({ top: window.scrollY + rect.top - 200, behavior: "smooth" })
      }
    }
  }, [curHit, find])

  // ⌘F shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "f") {
        e.preventDefault(); findInpRef.current?.focus()
      }
      if (e.key === "Enter" && document.activeElement === findInpRef.current) {
        e.preventDefault()
        if (e.shiftKey) setCurHit(i => totalHits === 0 ? -1 : (i - 1 + totalHits) % totalHits)
        else setCurHit(i => totalHits === 0 ? -1 : (i + 1) % totalHits)
      }
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [totalHits])

  const canEdit = user?.role === "admin" || meeting?.created_by === user?.id

  const copyLink = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {})
    push(t.details.copied, "success")
  }

  // แปลง plain text → transcript_lines array
  const parseTranscript = (text: string) =>
    text.split(/\r?\n/).filter(l => l.trim()).map(line => {
      const m = line.match(/^([A-Za-zก-๙ .'\-]{1,40}):\s*(.+)$/)
      if (m) return { speaker: m[1].trim(), timestamp_label: null, content: m[2].trim() }
      return { speaker: null, timestamp_label: null, content: line.trim() }
    })

  const saveDocUrl = async () => {
    setSavingDoc(true)
    try {
      const payload: Record<string, any> = { doc_url: docUrl.trim() || null }
      if (transcriptText.trim()) {
        payload.transcript_lines = parseTranscript(transcriptText)
      }
      const res = await api.patch(`/meetings/${params.id}`, payload)
      setMeeting(res.data)
      setEditingDoc(false)
      push(t.details.saved, "success")
    } catch { push("เกิดข้อผิดพลาด", "error") }
    finally { setSavingDoc(false) }
  }

  const deleteMeeting = async () => {
    setDeleting(true)
    try {
      await api.delete(`/meetings/${params.id}`)
      push(t.details.deleted)
      setTimeout(() => router.push("/dashboard"), 800)
    } catch { push("เกิดข้อผิดพลาด", "error"); setDeleting(false) }
  }

  if (loading) return <div className="vs-content" style={{ textAlign: "center", paddingTop: 80, color: "var(--ink-3)" }}>Loading…</div>
  if (notFound || !meeting) return (
    <div className="vs-content narrow" style={{ textAlign: "center", paddingTop: 80 }}>
      <h2 style={{ fontFamily: "var(--f-display)" }}>Meeting not found</h2>
      <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => router.push("/dashboard")}>
        Back to Dashboard
      </button>
    </div>
  )

  const topic = lang === "th" ? (meeting.topic_th ?? meeting.topic) : meeting.topic

  return (
    <div className="vs-content" lang={lang}>

      {/* ─── Header Card ─── */}
      <div className="det-hd">
        <div className="crumb">
          <button className="btn-link" onClick={() => router.push("/dashboard")}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}>
            <Ic.ArrowLeft /> {t.details.back}
          </button>
        </div>

        <h1>{topic}</h1>

        <div className="det-meta">
          <span className="item">
            <Ic.Calendar /> {fmtDate(meeting.meeting_date, meeting.meeting_time, lang)}
          </span>
          <span className="item">
            <Ic.Users /> {meeting.attendees.length} {lang === "th" ? "ผู้เข้าร่วม" : "participants"}
          </span>
          {meeting.creator && (
            <span className="item">
              <Ic.User /> {t.details.addedBy}{" "}
              <b style={{ marginLeft: 4 }}>
                {lang === "th" ? (meeting.creator.name_th ?? meeting.creator.name) : meeting.creator.name}
              </b>
            </span>
          )}
        </div>

        {/* CTA buttons */}
        <div className="det-cta">
          {meeting.doc_url ? (
            <a className="btn btn-primary lg" href={meeting.doc_url} target="_blank" rel="noopener">
              <Ic.Doc /> {t.details.openDoc} <Ic.External />
            </a>
          ) : canEdit ? (
            <button className="btn btn-primary lg" onClick={() => setEditingDoc(true)}>
              <Ic.Doc /> {lang === "th" ? "เพิ่ม Google Docs link" : "Add Google Docs link"}
            </button>
          ) : null}

          <button className="btn lg" onClick={copyLink}>
            <Ic.Copy /> {t.details.copyLink}
          </button>

          {canEdit && (
            <>
              <button className="btn lg" onClick={() => setEditingDoc(true)}>
                <Ic.Edit /> {lang === "th" ? "แก้ไข Doc link" : "Edit Doc link"}
              </button>
              {!confirmDel ? (
                <button className="btn lg btn-danger" onClick={() => setConfirmDel(true)}>
                  <Ic.Trash /> {t.details.delete}
                </button>
              ) : (
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ fontSize: 13, color: "var(--rose)" }}>
                    {lang === "th" ? "ยืนยันลบ?" : "Confirm delete?"}
                  </span>
                  <button className="btn sm" onClick={() => setConfirmDel(false)} disabled={deleting}>
                    {lang === "th" ? "ยกเลิก" : "Cancel"}
                  </button>
                  <button className="btn sm btn-danger" onClick={deleteMeeting} disabled={deleting}
                          style={{ background: "var(--rose)", color: "white" }}>
                    {deleting ? "…" : (lang === "th" ? "ลบเลย" : "Delete")}
                  </button>
                </div>
              )}
            </>
          )}
          {!canEdit && (
            <span className="pill ghost" style={{ height: 38, padding: "0 14px", fontSize: 12.5 }}>
              <Ic.Lock /> {t.details.readOnly}
            </span>
          )}
        </div>
      </div>

      {/* ─── Edit Panel (Doc URL + Transcript) ─── */}
      {editingDoc && (
        <div className="card" style={{ marginBottom: 16, borderColor: "var(--brand)", padding: "20px 22px" }}>
          <div style={{ fontWeight: 700, fontSize: 15, fontFamily: "var(--f-display)", marginBottom: 16 }}>
            <Ic.Edit /> {lang === "th" ? "แก้ไขข้อมูล Meeting" : "Edit Meeting"}
          </div>

          {/* Google Docs link */}
          <div className="field" style={{ marginBottom: 14 }}>
            <label className="field-label">
              {lang === "th" ? "Google Docs link" : "Google Docs link"}
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              <div className="input-with-icon" style={{ flex: 1 }}>
                <Ic.DocSm />
                <input className="input" value={docUrl} onChange={e => setDocUrl(e.target.value)}
                       placeholder="https://docs.google.com/document/d/…" />
              </div>
              {docUrl && (
                <a className="btn" href={docUrl} target="_blank" rel="noopener" title="Preview">
                  <Ic.External />
                </a>
              )}
            </div>
            <div className="field-hint">
              {lang === "th" ? "วาง URL ของ Google Docs — คลิกปุ่มด้านขวาเพื่อ Preview" : "Paste Google Docs URL — click the icon to preview"}
            </div>
          </div>

          {/* Transcript */}
          <div className="field" style={{ marginBottom: 6 }}>
            <label className="field-label">
              {lang === "th" ? "เนื้อหา Transcript" : "Transcript"}
              <span style={{ marginLeft: "auto", fontWeight: 400, color: "var(--ink-3)", fontSize: 12 }}>
                {transcriptText.trim() ? transcriptText.trim().split(/\s+/).length.toLocaleString() : 0}{" "}
                {lang === "th" ? "คำ" : "words"}
              </span>
            </label>
            <textarea
              className="textarea mono"
              rows={12}
              value={transcriptText}
              onChange={e => setTranscriptText(e.target.value)}
              placeholder={
                lang === "th"
                  ? "วางเนื้อหา transcript ที่นี่\n\nตัวอย่าง:\nAnan: เรามาเริ่มกันเลย\nMaya: โอเค ฉันจะเริ่มจาก…"
                  : "Paste transcript here\n\nExample:\nAnan: Let's get started.\nMaya: Sure — I'll begin with…"
              }
            />
            <div className="field-hint">
              {lang === "th"
                ? "รูปแบบ: ชื่อ: เนื้อหา — ระบบจะแยก speaker อัตโนมัติ"
                : "Format: Name: content — speaker will be parsed automatically"}
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16,
                        paddingTop: 14, borderTop: "1px solid var(--line)" }}>
            <button className="btn" onClick={() => setEditingDoc(false)} disabled={savingDoc}>
              {lang === "th" ? "ยกเลิก" : "Cancel"}
            </button>
            <button className="btn btn-primary" onClick={saveDocUrl} disabled={savingDoc}>
              {savingDoc ? t.common.saving : t.common.save}
            </button>
          </div>
        </div>
      )}

      {/* ─── Two-column body ─── */}
      <div className="det-grid">

        {/* Transcript */}
        <div className="card">
          <div className="card-hd" style={{ flexWrap: "wrap", gap: 12 }}>
            <h3>{t.details.transcript}</h3>
            <span className="sub">
              {meeting.transcript_lines.length} {lang === "th" ? "บรรทัด" : "lines"}
            </span>
            <div style={{ flex: 1 }} />

            {/* Find-in-page bar */}
            <div className="findbar" style={{ maxWidth: 440 }}>
              <Ic.Search />
              <input ref={findInpRef} id="findbar-inp" value={find}
                     onChange={e => setFind(e.target.value)}
                     placeholder={t.details.findPlaceholder} />
              <span className="count">
                {find ? (totalHits === 0 ? t.details.noMatches : t.details.findCount(curHit + 1, totalHits)) : ""}
              </span>
              <button className="findbtn" onClick={() => setCurHit(i => totalHits === 0 ? -1 : (i - 1 + totalHits) % totalHits)} disabled={!totalHits}>
                <Ic.ChevUp />
              </button>
              <button className="findbtn" onClick={() => setCurHit(i => totalHits === 0 ? -1 : (i + 1) % totalHits)} disabled={!totalHits}>
                <Ic.ChevDn />
              </button>
            </div>
          </div>

          <div className="transcript" ref={transcriptRef}>
            {meeting.transcript_lines.length === 0 ? (
              <div style={{ color: "var(--ink-4)", fontStyle: "italic", fontSize: 13, padding: "8px 0" }}>
                {lang === "th" ? "ไม่มีเนื้อหา transcript" : "No transcript content."}
              </div>
            ) : meeting.transcript_lines.map((ln, i) => (
              <div className="transcript-line" key={ln.id}>
                {ln.timestamp_label && <span className="t">{ln.timestamp_label}</span>}
                {ln.speaker && <span className="sp">{ln.speaker}:</span>}
                <Highlight text={ln.content} q={find} curIdx={curHit} baseIdx={baseIdxByLine[i] ?? 0} />
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

          {/* Source Doc */}
          <div className="card">
            <div className="card-hd"><h3>{t.details.sourceDoc}</h3></div>
            {meeting.doc_url ? (
              <>
                <a className="url-pill" href={meeting.doc_url} target="_blank" rel="noopener"
                   style={{ display: "flex", gap: 6, textDecoration: "none", marginBottom: 10 }}>
                  <Ic.DocSm />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {meeting.doc_url.replace(/^https?:\/\//, "")}
                  </span>
                </a>
                <a className="btn sm" href={meeting.doc_url} target="_blank" rel="noopener"
                   style={{ width: "100%", justifyContent: "center", display: "inline-flex", gap: 6 }}>
                  <Ic.External /> {t.details.openDoc}
                </a>
              </>
            ) : (
              <div style={{ fontSize: 13, color: "var(--ink-4)", marginBottom: 10 }}>
                {lang === "th" ? "ยังไม่มี Google Docs link" : "No Google Docs link yet"}
              </div>
            )}
            {canEdit && (
              <button className="btn sm" style={{ width: "100%", justifyContent: "center", marginTop: meeting.doc_url ? 6 : 0 }}
                      onClick={() => setEditingDoc(true)}>
                <Ic.Edit /> {lang === "th" ? (meeting.doc_url ? "แก้ไข link" : "เพิ่ม link") : (meeting.doc_url ? "Edit link" : "Add link")}
              </button>
            )}
          </div>

          {/* Participants */}
          <div className="card">
            <div className="card-hd">
              <h3>{t.details.participants}</h3>
              <span className="sub">{meeting.attendees.length}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {meeting.attendees.map(u => (
                <div key={u.id} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div className="vs-avatar sm">{initials(u.name)}</div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>
                      {lang === "th" ? (u.name_th ?? u.name) : u.name}
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>{u.department}</div>
                  </div>
                  {u.id === meeting.created_by && (
                    <span className="pill brand" style={{ fontSize: 10.5 }}>
                      {t.common.owner}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Added by */}
          {meeting.creator && (
            <div className="card flat" style={{ background: "var(--surface-2)" }}>
              <div style={{ fontSize: 11.5, color: "var(--ink-3)", textTransform: "uppercase",
                            letterSpacing: ".06em", fontWeight: 600, marginBottom: 8 }}>
                {t.details.addedBy}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="vs-avatar lg">{initials(meeting.creator.name)}</div>
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {lang === "th" ? (meeting.creator.name_th ?? meeting.creator.name) : meeting.creator.name}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--ink-3)" }}>
                    {meeting.creator.department} · {meeting.creator.email}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Toasts */}
      <div className="toast-stack">
        {toasts.map(toast => (
          <div key={toast.id} className={"toast " + toast.kind}>
            {toast.kind === "success" && <Ic.Check />}
            <span>{toast.msg}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
