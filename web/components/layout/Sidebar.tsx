"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import { getStrings } from "@/lib/i18n"

export default function Sidebar() {
  const { user, lang } = useAuth()
  const pathname = usePathname()
  const t = getStrings(lang)

  if (!user) return null

  const isAdmin = user.role === "admin"
  const initials = user.name.split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase()

  const navItems = [
    { href: "/dashboard", label: t.nav.dashboard, icon: <HomeIcon />, badge: null },
    ...(isAdmin ? [{ href: "/meetings/new", label: t.nav.newMeeting, icon: <PlusIcon />, badge: null }] : []),
  ]
  const adminItems = isAdmin
    ? [
        { href: "/team",     label: t.nav.team,     icon: <UsersIcon />,    badge: null },
        { href: "/settings", label: lang === "th" ? "ตั้งค่าระบบ" : "Settings", icon: <CogIcon />, badge: null },
      ]
    : []

  return (
    <aside className="vs-side" lang={lang}>
      <div className="vs-side-hd">
        <div className="vs-logo"><LogoIcon /></div>
        <div className="vs-brand">VocalSync<small>{t.appTag}</small></div>
      </div>

      <nav className="vs-nav">
        <div className="vs-nav-section">{t.section.workspace}</div>
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={"vs-nav-item " + (pathname === item.href ? "active" : "")}
            style={{ textDecoration: "none" }}
          >
            {item.icon}
            <span>{item.label}</span>
          </Link>
        ))}

        {adminItems.length > 0 && (
          <>
            <div className="vs-nav-section">{t.section.admin}</div>
            {adminItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={"vs-nav-item " + (pathname === item.href ? "active" : "")}
                style={{ textDecoration: "none" }}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}
          </>
        )}
      </nav>

      <div className="vs-side-ft">
        <div className="vs-avatar">{initials}</div>
        <div className="vs-userblock">
          <div className="nm">{lang === "th" ? (user.name_th ?? user.name) : user.name}</div>
          <div className="rl">
            {user.role === "admin"
              ? <span className="role-tag admin"><ShieldIcon size={11} />Admin</span>
              : user.department}
          </div>
        </div>
      </div>
    </aside>
  )
}

function LogoIcon() {
  return <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 9v6"/><path d="M9 6v12"/><path d="M13 4v16"/><path d="M17 8v8"/><path d="M21 11v2"/></svg>
}
function HomeIcon() {
  return <svg viewBox="0 0 24 24" width={17} height={17} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/></svg>
}
function PlusIcon() {
  return <svg viewBox="0 0 24 24" width={17} height={17} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>
}
function UsersIcon() {
  return <svg viewBox="0 0 24 24" width={17} height={17} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15 20a5 5 0 0 1 6-4.5"/></svg>
}
function ShieldIcon({ size = 17 }: { size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/></svg>
}
function CogIcon() {
  return <svg viewBox="0 0 24 24" width={17} height={17} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>
}
