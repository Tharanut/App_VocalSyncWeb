"use client"
import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import { getStrings } from "@/lib/i18n"
import api from "@/lib/api"
import type { User } from "@/types"

// ─── Types ────────────────────────────────────────────────────────────────────
interface MeetingItem {
  id: string
  topic: string
  topic_th: string | null
  meeting_date: string
  meeting_time: string | null
  created_by: string
  creator: User | null
  attendees: User[]
  snippet: string
  hits: number
}

// ─── Icons ───────────────────────────────────────────────────────────────────
const Ic = {
  Search:   () => <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>,
  SearchSm: () => <svg viewBox="0 0 24 24" width={10} height={10} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>,
  X:        () => <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l12 12M18 6 6 18"/></svg>,
  Filter:   () => <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M3 5h18l-7 9v6l-4-2v-4z"/></svg>,
  Calendar: () => <svg viewBox="0 0 24 24" width={12} height={12} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>,
  Check:    () => <svg viewBox="0 0 24 24" width={12} height={12} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m4 12 5 5L20 6"/></svg>,
  Users:    () => <svg viewBox="0 0 24 24" width={12} height={12} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15 20a5 5 0 0 1 6-4.5"/></svg>,
  User:     () => <svg viewBox="0 0 24 24" width={12} height={12} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>,
  Pin:      () => <svg viewBox="0 0 24 24" width={10} height={10} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 21v-7"/><path d="M8 8h8l-1 6H9z"/><path d="M9 8V4h6v4"/></svg>,
  ChevronR: () => <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6"/></svg>,
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function initials(name: string) {
  return name.split(" ").map(s => s[0] ?? "").join("").slice(0, 2).toUpperCase()
}

function shortMonth(iso: string, lang: string) {
  const d = new Date(iso + "T00:00:00")
  return {
    m: d.toLocaleDateString(lang === "th" ? "th-TH" : "en-US", { month: "short" }).toUpperCase(),
    day: d.getDate(),
  }
}

function fmtDate(iso: string, time: string | null, lang: string) {
  const d = new Date(iso + "T00:00:00")
  const dateStr = d.toLocaleDateString(lang === "th" ? "th-TH" : "en-US",
    { day: "numeric", month: "long", year: "numeric" })
  return time ? `${dateStr} · ${time}` : dateStr
}

// Highlight matching text
function Highlight({ text, q }: { text: string; q: string }) {
  if (!q.trim()) return <>{text}</>
  const re = new RegExp(`(${q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi")
  const parts = text.split(re)
  return <>
    {parts.map((p, i) =>
      re.test(p)
        ? <mark key={i} className="hl" style={{ background: "oklch(92% 0.16 90)", color: "oklch(30% 0.10 70)", padding: "1px 3px", borderRadius: 4, fontWeight: 600 }}>{p}</mark>
        : <span key={i}>{p}</span>
    )}
  </>
}

// Avatar Stack
function AvatarStack({ users, max = 3 }: { users: User[]; max?: number }) {
  const show = users.slice(0, max)
  const more = users.length - show.length
  return (
    <div style={{ display: "inline-flex", alignItems: "center" }}>
      {show.map((u, i) => (
        <div key={u.id} className="vs-avatar sm"
             title={u.name}
             style={{ marginLeft: i === 0 ? 0 : -7, border: "2px solid var(--surface)", boxSizing: "content-box" }}>
          {initials(u.name)}
        </div>
      ))}
      {more > 0 && (
        <div className="vs-avatar sm"
             style={{ marginLeft: -7, border: "2px solid var(--surface)", boxSizing: "content-box",
                      background: "var(--surface-2)", color: "var(--ink-2)", fontSize: 10 }}>
          +{more}
        </div>
      )}
    </div>
  )
}

// ─── Result Card ──────────────────────────────────────────────────────────────
function ResultCard({ item, q, lang, t, isMine, onOpen }: {
  item: MeetingItem; q: string; lang: string
  t: ReturnType<typeof getStrings>; isMine: boolean
  onOpen: () => void
}) {
  const sm = shortMonth(item.meeting_date, lang)
  const topic = lang === "th" ? (item.topic_th ?? item.topic) : item.topic

  return (
    <div className="result" onClick={onOpen} style={{ cursor: "pointer" }}>
      {/* Calendar block */}
      <div className="result-cal">
        <span className="m">{sm.m}</span>
        <span className="d">{sm.day}</span>
      </div>

      {/* Main content */}
      <div style={{ minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <h3 className="result-title">
            <Highlight text={topic} q={q} />
          </h3>
          {isMine && (
            <span className="pill brand">
              <Ic.Pin /> {t.common.mine}
            </span>
          )}
          {item.hits > 0 && (
            <span className="pill sage">
              <Ic.SearchSm /> {t.search.hits(item.hits)}
            </span>
          )}
        </div>

        <div className="result-meta">
          <span><Ic.Calendar /> {fmtDate(item.meeting_date, item.meeting_time, lang)}</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <AvatarStack users={item.attendees} max={3} />
            <span>{item.attendees.length}</span>
          </span>
          {item.creator && (
            <span>
              <Ic.User /> {t.search.addedBy}:{" "}
              <b style={{ color: "var(--ink-2)", fontWeight: 600 }}>
                {lang === "th" ? (item.creator.name_th ?? item.creator.name) : item.creator.name}
              </b>
            </span>
          )}
        </div>

        {item.snippet && (
          <div className="result-snip">
            <Highlight text={item.snippet} q={q} />
          </div>
        )}
      </div>

      {/* CTA */}
      <div className="result-cta">
        <button className="btn sm" onClick={e => { e.stopPropagation(); onOpen() }}>
          {t.search.open} <Ic.ChevronR />
        </button>
      </div>
    </div>
  )
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { user, lang } = useAuth()
  const router = useRouter()
  const t = getStrings(lang)

  const [q, setQ] = useState("")
  const [dateRange, setDateRange] = useState("any")
  const [scope, setScope] = useState("all")
  const [sort, setSort] = useState("recent")
  const [results, setResults] = useState<MeetingItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const searchRef = useRef<HTMLInputElement>(null)

  // ⌘K focus
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
      }
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [])

  const fetchMeetings = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get("/meetings", {
        params: { q, date: dateRange, scope, sort, per_page: 50 }
      })
      setResults(res.data.data)
      setTotal(res.data.total)
    } catch { setResults([]); setTotal(0) }
    finally { setLoading(false) }
  }, [q, dateRange, scope, sort])

  useEffect(() => {
    const timer = setTimeout(fetchMeetings, q ? 300 : 0)
    return () => clearTimeout(timer)
  }, [fetchMeetings])

  const dateOptions = [
    { k: "any",    l: t.search.anyDate },
    { k: "week",   l: t.search.thisWeek },
    { k: "month",  l: t.search.thisMonth },
    { k: "quarter",l: t.search.thisQuarter },
  ]
  const scopeOptions = [
    { k: "all",      l: t.search.all },
    { k: "mine",     l: t.search.mine },
    { k: "attended", l: t.search.attended },
  ]

  return (
    <div className="vs-content" lang={lang}>
      {/* Hero */}
      <div className="vs-pagehd" style={{ marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: 28 }}>{t.search.heroTitle}</h1>
          <p style={{ fontSize: 14, marginTop: 4, color: "var(--ink-3)" }}>{t.search.heroSub}</p>
        </div>
      </div>

      {/* Search bar */}
      <div className="searchbar-hero" style={{ marginBottom: 0 }}>
        <Ic.Search />
        <input
          ref={searchRef}
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder={t.search.placeholder}
          autoFocus
        />
        {q && (
          <button className="btn icon sm ghost" onClick={() => setQ("")} title="Clear">
            <Ic.X />
          </button>
        )}
        <kbd>⌘K</kbd>
      </div>

      {/* Filter row */}
      <div className="filter-row" style={{ margin: "12px 0 8px" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5,
                       fontSize: 12, color: "var(--ink-3)", fontWeight: 600, marginRight: 4 }}>
          <Ic.Filter /> {t.search.filters}
        </span>

        {dateOptions.map(({ k, l }) => (
          <span key={k} className={"chip " + (dateRange === k ? "on" : "")} onClick={() => setDateRange(k)}>
            {dateRange === k ? <Ic.Check /> : <Ic.Calendar />} {l}
          </span>
        ))}

        <span style={{ width: 1, height: 20, background: "var(--line)", margin: "0 4px" }} />

        {scopeOptions.map(({ k, l }) => (
          <span key={k} className={"chip " + (scope === k ? "on" : "")} onClick={() => setScope(k)}>
            {scope === k && <Ic.Check />} {l}
          </span>
        ))}

        <span style={{ marginLeft: "auto" }}>
          <select className="select" value={sort} onChange={e => setSort(e.target.value)}
                  style={{ width: "auto", height: 30, fontSize: 12.5 }}>
            <option value="relevance">{t.search.sortRelevance}</option>
            <option value="recent">{t.search.sortRecent}</option>
          </select>
        </span>
      </div>

      {/* Result count */}
      <div style={{ fontSize: 13, color: "var(--ink-3)", margin: "4px 2px 14px" }}>
        {loading ? "…" : t.search.results(total, q.trim())}
      </div>

      {/* Results */}
      {loading ? (
        <div style={{ textAlign: "center", padding: 60, color: "var(--ink-3)" }}>Loading…</div>
      ) : results.length === 0 ? (
        <div className="result-empty">
          <div className="ic"><svg viewBox="0 0 24 24" width={28} height={28} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></div>
          <div style={{ fontFamily: "var(--f-display)", fontSize: 18, fontWeight: 600, color: "var(--ink)", marginBottom: 6 }}>
            {t.search.emptyTitle}
          </div>
          <div>{t.search.emptySub}</div>
        </div>
      ) : (
        <div>
          {results.map(item => (
            <ResultCard
              key={item.id}
              item={item}
              q={q}
              lang={lang}
              t={t}
              isMine={item.created_by === user?.id}
              onOpen={() => router.push(`/meetings/${item.id}?q=${encodeURIComponent(q)}`)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
