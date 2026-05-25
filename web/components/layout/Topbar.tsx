"use client"
import { useRouter, usePathname } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import { getStrings } from "@/lib/i18n"
import type { Lang } from "@/types"

export default function Topbar() {
  const { user, lang, setLang, logout } = useAuth()
  const pathname = usePathname()
  const router = useRouter()
  const t = getStrings(lang)

  const handleLogout = async () => {
    await logout()
    router.replace("/login")
  }

  const crumbs = buildCrumbs(pathname, t)

  return (
    <div className="vs-topbar">
      <div className="vs-crumb">
        {crumbs.map((c, i) => (
          <span key={i}>
            {i > 0 && <span style={{ margin: "0 8px", color: "var(--ink-4)" }}>/</span>}
            {c.last ? <b>{c.label}</b> : <span>{c.label}</span>}
          </span>
        ))}
      </div>
      <div className="vs-topbar-right">
        {user?.role === "admin" && pathname !== "/meetings/new" && (
          <button className="btn sm btn-primary" onClick={() => router.push("/meetings/new")}>
            <PlusIcon size={14} /> {t.nav.newMeeting}
          </button>
        )}
        <LangToggle lang={lang} setLang={setLang} />
        <button className="btn icon sm" title="Notifications"><BellIcon /></button>
        <button className="btn ghost sm" onClick={handleLogout} title={t.common.signOut}>
          <LogoutIcon />
        </button>
      </div>
    </div>
  )
}

function buildCrumbs(pathname: string, t: ReturnType<typeof getStrings>) {
  if (pathname === "/dashboard") return [{ label: t.nav.dashboard, last: true }]
  if (pathname === "/meetings/new") return [{ label: t.nav.dashboard }, { label: t.nav.newMeeting, last: true }]
  if (pathname === "/team") return [{ label: t.section.admin }, { label: t.nav.team, last: true }]
  if (pathname === "/settings") return [{ label: t.section.admin }, { label: "Settings", last: true }]
  if (pathname.startsWith("/meetings/")) return [{ label: t.nav.dashboard }, { label: "Meeting", last: true }]
  return [{ label: t.nav.dashboard, last: true }]
}

function LangToggle({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="lang-toggle" role="tablist">
      <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")} role="tab">EN</button>
      <button className={lang === "th" ? "on" : ""} onClick={() => setLang("th")} role="tab">ไทย</button>
    </div>
  )
}

function PlusIcon({ size = 17 }: { size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>
}
function BellIcon() {
  return <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M6 16V11a6 6 0 1 1 12 0v5l2 3H4z"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>
}
function LogoutIcon() {
  return <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>
}
