"use client"
import { useState, useRef, useMemo, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import { getStrings } from "@/lib/i18n"
import api from "@/lib/api"
import type { User } from "@/types"

// ─── Icons ───────────────────────────────────────────────────────────────────
const Ic = {
  Lock:    () => <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 1 1 8 0v4"/></svg>,
  Link:    () => <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1"/><path d="M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1"/></svg>,
  User:    () => <svg viewBox="0 0 24 24" width={11} height={11} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>,
  X:       () => <svg viewBox="0 0 24 24" width={11} height={11} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l12 12M18 6 6 18"/></svg>,
  Check:   () => <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m4 12 5 5L20 6"/></svg>,
  Sparkle: () => <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v6M12 14v6M4 12h6M14 12h6"/><path d="M7 7l3 3M14 14l3 3M7 17l3-3M14 10l3-3"/></svg>,
}

// ─── AttendeePicker ──────────────────────────────────────────────────────────
function AttendeePicker({ users, value, onChange, lang, placeholder }: {
  users: User[]; value: string[]; onChange: (ids: string[]) => void
  lang: string; placeholder: string
}) {
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const [kbIdx, setKbIdx] = useState(0)
  const wrap = useRef<HTMLDivElement>(null)
  const inp = useRef<HTMLInputElement>(null)

  const matches = useMemo(() => {
    const lq = q.trim().toLowerCase()
    return users
      .filter(u => u.status === "active" && !value.includes(u.id))
      .filter(u => !lq || u.name.toLowerCase().includes(lq) ||
              (u.name_th ?? "").toLowerCase().includes(lq) ||
              u.email.toLowerCase().includes(lq))
      .slice(0, 6)
  }, [q, value, users])

  useEffect(() => { setKbIdx(0) }, [q])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const add = (u: User) => { onChange([...value, u.id]); setQ(""); inp.current?.focus() }
  const remove = (id: string) => onChange(value.filter(x => x !== id))

  const initials = (name: string) => name.split(" ").map(s => s[0]).join("").slice(0, 2).toUpperCase()

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && q === "" && value.length > 0) { onChange(value.slice(0, -1)); return }
    if (!open) return
    if (e.key === "ArrowDown") { e.preventDefault(); setKbIdx(i => Math.min(matches.length - 1, i + 1)) }
    if (e.key === "ArrowUp") { e.preventDefault(); setKbIdx(i => Math.max(0, i - 1)) }
    if (e.key === "Enter" && matches[kbIdx]) { e.preventDefault(); add(matches[kbIdx]) }
    if (e.key === "Escape") setOpen(false)
  }

  return (
    <div className="suggest-wrap" ref={wrap}>
      <div className="suggest-input" onClick={() => inp.current?.focus()}>
        {value.map(id => {
          const u = users.find(x => x.id === id)
          if (!u) return null
          return (
            <span className="tag" key={id}>
              <span className="av">{initials(u.name)}</span>
              {lang === "th" ? (u.name_th ?? u.name) : u.name}
              <span className="x" onClick={() => remove(id)}><Ic.X /></span>
            </span>
          )
        })}
        <input ref={inp} value={q}
               onChange={e => { setQ(e.target.value); setOpen(true) }}
               onFocus={() => setOpen(true)}
               onKeyDown={onKey}
               placeholder={value.length === 0 ? placeholder : ""} />
      </div>
      {open && matches.length > 0 && (
        <div className="suggest-pop">
          {matches.map((u, i) => (
            <div key={u.id}
                 className={"suggest-row " + (i === kbIdx ? "kb" : "")}
                 onMouseEnter={() => setKbIdx(i)}
                 onClick={() => add(u)}>
              <div className="vs-avatar sm">{initials(u.name)}</div>
              <div>
                <div className="nm">{lang === "th" ? (u.name_th ?? u.name) : u.name}</div>
                <div className="meta">{u.department} · {u.email}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function NewMeetingPage() {
  const { user, lang } = useAuth()
  const router = useRouter()
  const t = getStrings(lang)

  const today = new Date().toISOString().slice(0, 10)
  const [topic, setTopic] = useState("")
  const [date, setDate] = useState(today)
  const [time, setTime] = useState("10:00")
  const [attendees, setAttendees] = useState<string[]>(user ? [user.id] : [])
  const [docUrl, setDocUrl] = useState("")
  const [transcript, setTranscript] = useState("")
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [users, setUsers] = useState<User[]>([])

  // sync initial attendee when user loads
  useEffect(() => {
    if (user && !attendees.includes(user.id)) setAttendees([user.id])
  }, [user])

  // load all active users for attendee picker
  useEffect(() => {
    api.get("/users", { params: { q: "" } }).then(r => setUsers(r.data.data)).catch(() => {})
  }, [])

  const wc = useMemo(() => transcript.trim() ? transcript.trim().split(/\s+/).length : 0, [transcript])
  const validUrl = !docUrl || /^https?:\/\/(docs\.google\.com|drive\.google\.com)\//i.test(docUrl)

  const parseTranscript = (text: string) => {
    return text.split(/\r?\n/).filter(l => l.trim()).map(line => {
      const m = line.match(/^([A-Za-zก-๙ .'\-]{1,40}):\s*(.+)$/)
      if (m) return { speaker: m[1].trim(), timestamp_label: null, content: m[2].trim() }
      return { speaker: null, timestamp_label: null, content: line.trim() }
    })
  }

  const validate = (asDraft: boolean) => {
    const e: Record<string, string> = {}
    if (!topic.trim()) e.topic = t.add.topicRequired
    if (!asDraft && attendees.length === 0) e.attendees = t.add.attendeesRequired
    if (!asDraft && !transcript.trim()) e.transcript = t.add.transcriptRequired
    if (docUrl && !validUrl) e.docUrl = t.add.invalidDocUrl
    return e
  }

  const submit = async (asDraft: boolean) => {
    const e = validate(asDraft)
    setErrs(e)
    if (Object.keys(e).length) return
    setSaving(true)
    try {
      const res = await api.post("/meetings", {
        topic: topic.trim(),
        topic_th: topic.trim(),
        meeting_date: date,
        meeting_time: time || null,
        doc_url: docUrl.trim() || null,
        attendee_ids: attendees,
        transcript_lines: parseTranscript(transcript),
        status: asDraft ? "draft" : "published",
      })
      router.push(`/meetings/${res.data.id}`)
    } catch (err: any) {
      setErrs({ _: err?.response?.data?.detail ?? "เกิดข้อผิดพลาด" })
    } finally { setSaving(false) }
  }

  return (
    <div className="vs-content narrow" lang={lang}>
      <div className="vs-pagehd">
        <div>
          <h1>{t.add.title}</h1>
          <p style={{ color: "var(--ink-3)", marginTop: 4 }}>{t.add.subtitle}</p>
        </div>
      </div>

      <div className="card">
        {/* Header */}
        <div className="card-hd">
          <h3>{t.add.formTitle}</h3>
          <span className="pill ghost">
            <Ic.User /> {t.add.createdBy}:{" "}
            <b style={{ color: "var(--ink)", marginLeft: 4 }}>
              {user ? (lang === "th" ? (user.name_th ?? user.name) : user.name) : ""}
            </b>
          </span>
        </div>

        {/* Created-by note */}
        <div style={{
          background: "var(--surface-2)", border: "1px dashed var(--line)",
          borderRadius: "var(--r-ctrl)", padding: "10px 12px", marginBottom: 18,
          display: "flex", gap: 10, alignItems: "center", fontSize: 12.5, color: "var(--ink-3)",
        }}>
          <Ic.Lock /> {t.add.autoNote}
        </div>

        {errs._ && <div className="field-error" style={{ marginBottom: 12 }}>{errs._}</div>}

        {/* Topic */}
        <div className="field" style={{ marginBottom: 14 }}>
          <label className="field-label">{t.add.topic} <span className="req">*</span></label>
          <input className="input" value={topic} onChange={e => setTopic(e.target.value)}
                 placeholder={t.add.topicPlaceholder} />
          {errs.topic && <div className="field-error">{errs.topic}</div>}
        </div>

        {/* Date + Time */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
          <div className="field">
            <label className="field-label">{t.add.date} <span className="req">*</span></label>
            <input className="input" type="date" value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label">{t.add.time}</label>
            <input className="input" type="time" value={time} onChange={e => setTime(e.target.value)} />
          </div>
        </div>

        {/* Attendees */}
        <div className="field" style={{ marginBottom: 14 }}>
          <label className="field-label">
            {t.add.attendees} <span className="req">*</span>
            <span style={{ marginLeft: "auto", fontWeight: 400, color: "var(--ink-3)" }}>
              {attendees.length} {t.add.tagged}
            </span>
          </label>
          <AttendeePicker users={users} value={attendees} onChange={setAttendees}
                          lang={lang} placeholder={t.add.attendeesPlaceholder} />
          <div className="field-hint">{t.add.attendeesHint}</div>
          {errs.attendees && <div className="field-error">{errs.attendees}</div>}
        </div>

        {/* Doc URL */}
        <div className="field" style={{ marginBottom: 14 }}>
          <label className="field-label">{t.add.docLink}</label>
          <div className="input-with-icon">
            <Ic.Link />
            <input className="input" value={docUrl} onChange={e => setDocUrl(e.target.value)}
                   placeholder={t.add.docLinkPlaceholder} />
          </div>
          <div className="field-hint">{t.add.docLinkHint}</div>
          {errs.docUrl && <div className="field-error">{errs.docUrl}</div>}
        </div>

        {/* Transcript */}
        <div className="field">
          <label className="field-label">
            {t.add.transcriptLabel} <span className="req">*</span>
            <span style={{ marginLeft: "auto", fontWeight: 400, color: "var(--ink-3)" }}>
              {wc.toLocaleString()} {t.add.words}
            </span>
          </label>
          <textarea className="textarea mono" rows={10}
                    value={transcript} onChange={e => setTranscript(e.target.value)}
                    placeholder={t.add.transcriptPlaceholder + "\n\nExample:\nAnan: Let's get started.\nMaya: Sure — I'll start with the headline figure…"} />
          <div className="field-hint">{t.add.transcriptHint}</div>
          {errs.transcript && <div className="field-error">{errs.transcript}</div>}
        </div>
      </div>

      {/* Coming soon card */}
      <div className="card flat" style={{ marginTop: 14, background: "var(--brand-tint)", borderColor: "oklch(90% 0.03 50)" }}>
        <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "var(--brand-soft)",
                        color: "var(--brand-ink)", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <Ic.Sparkle />
          </div>
          <div>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>
              {t.add.comingSoon}
              <span className="pill brand" style={{ marginLeft: 8, fontSize: 10.5 }}>{t.add.roadmapBadge}</span>
            </div>
            <ul style={{ margin: 0, padding: "0 0 0 18px", color: "var(--ink-2)", fontSize: 13, lineHeight: 1.8 }}>
              {t.add.roadmapItems.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </div>
        </div>
      </div>

      {/* Action bar */}
      <div style={{
        display: "flex", gap: 10, justifyContent: "flex-end",
        marginTop: 22, paddingTop: 18, borderTop: "1px solid var(--line)",
      }}>
        <button className="btn" onClick={() => router.push("/dashboard")}>{t.add.cancel}</button>
        <button className="btn" onClick={() => submit(true)} disabled={saving}>{t.add.saveDraft}</button>
        <button className="btn btn-primary" onClick={() => submit(false)} disabled={saving}>
          {saving ? t.common.saving : t.add.save} {!saving && <Ic.Check />}
        </button>
      </div>
    </div>
  )
}
