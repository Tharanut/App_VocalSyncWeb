"use client"
import { useState, FormEvent } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import { getStrings } from "@/lib/i18n"
import api from "@/lib/api"
import type { Lang } from "@/types"

export default function LoginPage() {
  const { login, lang, setLang } = useAuth()
  const router = useRouter()
  const t = getStrings(lang)

  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPw, setShowPw] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [showForgot, setShowForgot] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      await login(username.trim(), password, remember)
      router.replace("/dashboard")
    } catch {
      setError(t.login.wrongCredentials)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-shell" lang={lang}>
      {/* Art panel */}
      <aside className="login-art">
        <div style={{ display: "flex", alignItems: "center", gap: 10, position: "relative" }}>
          <div className="vs-logo"><LogoIcon /></div>
          <div className="vs-brand" style={{ color: "oklch(28% 0.08 40)" }}>
            VocalSync<small style={{ color: "oklch(38% 0.06 40)" }}>{t.appTag}</small>
          </div>
        </div>
        <div className="login-art-blurb">
          {t.login.blurb}
          <small>{t.login.blurbSub}</small>
        </div>
        <div className="login-art-card">
          {t.login.bullets.map((b, i) => (
            <div className="row" key={i}>
              <div className="ic">
                {i === 0 && <SearchIcon />}
                {i === 1 && <SparkleIcon />}
                {i === 2 && <ShieldIcon />}
              </div>
              <div>{b}</div>
            </div>
          ))}
        </div>
      </aside>

      {/* Form panel */}
      <main className="login-form">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="vs-logo"><LogoIcon size={22} /></div>
          <LangToggle lang={lang} setLang={setLang} />
        </div>

        <h1 className="login-h">{t.login.title}</h1>
        <p className="login-sub">{t.login.subtitle}</p>

        <form onSubmit={handleSubmit}>
          <div className="field" style={{ marginBottom: 14 }}>
            <label className="field-label" htmlFor="vs-username">
              {t.login.username} <span className="req">*</span>
            </label>
            <div className="input-with-icon">
              <MailIcon />
              <input
                id="vs-username"
                className="input"
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="a.suriya / m.thompson / admin"
              />
            </div>
          </div>

          <div className="field" style={{ marginBottom: 6 }}>
            <label className="field-label" htmlFor="vs-password">
              {t.login.password} <span className="req">*</span>
            </label>
            <div className="input-with-icon">
              <LockIcon />
              <input
                id="vs-password"
                className="input"
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingRight: 44 }}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                style={{
                  position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)",
                  background: "transparent", border: 0, color: "var(--ink-3)",
                  padding: 6, display: "grid", placeItems: "center",
                }}
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
          </div>

          {error && <div className="field-error" style={{ marginBottom: 8 }}>{error}</div>}

          <div className="login-row">
            <label className="checkbox">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              {t.login.remember}
            </label>
            <button type="button" className="btn-link" style={{ fontSize: 13 }}
                    onClick={() => setShowForgot(true)}>{t.login.forgot}</button>
          </div>

          <button
            type="submit"
            className="btn btn-primary lg"
            style={{ width: "100%", justifyContent: "center" }}
            disabled={loading}
          >
            {loading ? t.common.saving : t.login.submit}
            {!loading && <ChevronRightIcon />}
          </button>



          <p style={{ marginTop: 24, fontSize: 12.5, color: "var(--ink-3)", textAlign: "center" }}>
            {t.login.noAccount}{" "}
            <button type="button" className="btn-link">{t.login.contactAdmin}</button>
          </p>
        </form>
      </main>

      {/* Forgot Password Modal */}
      {showForgot && (
        <ForgotPasswordModal
          lang={lang}
          prefill={username}
          onClose={() => setShowForgot(false)}
        />
      )}
    </div>
  )
}

function LangToggle({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="lang-toggle" role="tablist">
      <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")} role="tab">EN</button>
      <button className={lang === "th" ? "on" : ""} onClick={() => setLang("th")} role="tab">ไทย</button>
    </div>
  )
}

// ─── Forgot Password Modal ────────────────────────────────────────────────────
function ForgotPasswordModal({ lang, prefill, onClose }: {
  lang: Lang
  prefill: string
  onClose: () => void
}) {
  const [value, setValue] = useState(prefill)
  const [status, setStatus] = useState<"idle"|"loading"|"success"|"error">("idle")
  const [message, setMessage] = useState("")

  const submit = async () => {
    if (!value.trim()) return
    setStatus("loading")
    try {
      const res = await api.post("/auth/forgot-password", { username: value.trim() })
      setMessage(res.data.message)
      setStatus("success")
    } catch (e: any) {
      setMessage(e?.response?.data?.detail ?? (lang === "th" ? "เกิดข้อผิดพลาด" : "Something went wrong"))
      setStatus("error")
    }
  }

  return (
    <div className="modal-bg" onClick={onClose}
         style={{ position: "fixed", inset: 0, zIndex: 999,
                  background: "oklch(20% 0.02 60 / .35)", backdropFilter: "blur(2px)",
                  display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{
        background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 18,
        boxShadow: "0 18px 40px -16px rgba(80,60,40,.22)",
        width: "100%", maxWidth: 420, overflow: "hidden",
      }} onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 22px 0" }}>
          <h2 style={{ fontFamily: "var(--f-display)", fontSize: 18, fontWeight: 600, margin: 0 }}>
            {lang === "th" ? "ลืมรหัสผ่าน?" : "Forgot password?"}
          </h2>
          <button onClick={onClose} style={{ background: "none", border: 0, color: "var(--ink-3)",
                  width: 28, height: 28, display: "grid", placeItems: "center", borderRadius: 8,
                  cursor: "pointer" }}>
            <XIcon />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "16px 22px 8px", display: "flex", flexDirection: "column", gap: 14 }}>
          {status !== "success" ? (
            <>
              <p style={{ margin: 0, color: "var(--ink-3)", fontSize: 13.5, lineHeight: 1.5 }}>
                {lang === "th"
                  ? "กรอก Username หรือ Email ของคุณ ระบบจะส่งอีเมลแจ้ง Admin เพื่อตั้งรหัสผ่านใหม่ให้"
                  : "Enter your username or email. We'll notify the admin to reset your password."}
              </p>

              <div className="field">
                <label className="field-label">
                  {lang === "th" ? "Username หรือ Email" : "Username or Email"} <span className="req">*</span>
                </label>
                <div className="input-with-icon">
                  <MailIcon />
                  <input className="input" value={value} autoFocus
                         onChange={(e) => { setValue(e.target.value); setStatus("idle") }}
                         onKeyDown={(e) => e.key === "Enter" && submit()}
                         placeholder="username หรือ email@company.co" />
                </div>
              </div>

              {status === "error" && (
                <div style={{ display: "flex", gap: 8, padding: "10px 12px",
                              background: "var(--rose-soft)", borderRadius: "var(--r-ctrl)",
                              border: "1px solid oklch(88% 0.05 22)", fontSize: 13, color: "oklch(40% 0.13 22)" }}>
                  <WarnIcon />
                  {message}
                </div>
              )}
            </>
          ) : (
            /* Success state */
            <div style={{ textAlign: "center", padding: "8px 0 16px" }}>
              <div style={{ width: 52, height: 52, borderRadius: "50%", background: "var(--sage-soft)",
                            display: "grid", placeItems: "center", margin: "0 auto 16px" }}>
                <CheckIcon />
              </div>
              <div style={{ fontFamily: "var(--f-display)", fontWeight: 600, fontSize: 16, marginBottom: 8 }}>
                {lang === "th" ? "ส่งคำขอแล้ว!" : "Request sent!"}
              </div>
              <div style={{ color: "var(--ink-3)", fontSize: 13.5, lineHeight: 1.6 }}>
                {message}
              </div>
              <div style={{ marginTop: 12, fontSize: 12, color: "var(--ink-4)" }}>
                {lang === "th"
                  ? "Admin จะได้รับอีเมลและติดต่อกลับหาคุณ"
                  : "Admin will receive an email and contact you shortly."}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: "14px 22px 20px", display: "flex", gap: 8, justifyContent: "flex-end",
                      borderTop: status === "success" ? "none" : "1px solid var(--line)", marginTop: 8 }}>
          {status === "success" ? (
            <button className="btn btn-primary" onClick={onClose} style={{ width: "100%", justifyContent: "center" }}>
              {lang === "th" ? "ปิด" : "Close"}
            </button>
          ) : (
            <>
              <button className="btn" onClick={onClose}>{lang === "th" ? "ยกเลิก" : "Cancel"}</button>
              <button className="btn btn-primary" onClick={submit}
                      disabled={status === "loading" || !value.trim()}>
                {status === "loading"
                  ? (lang === "th" ? "กำลังส่ง…" : "Sending…")
                  : (lang === "th" ? "ส่งคำขอ" : "Send request")}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function XIcon() {
  return <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
}
function WarnIcon() {
  return <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0,marginTop:1}}><path d="M10.3 3.3 2 20h20L13.7 3.3a2 2 0 0 0-3.4 0z"/><path d="M12 10v4M12 17h.01"/></svg>
}
function CheckIcon() {
  return <svg viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="oklch(34% 0.07 150)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m4 12 5 5L20 6"/></svg>
}

// Inline SVG icons (same stroke style as prototype)
function LogoIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 9v6"/><path d="M9 6v12"/><path d="M13 4v16"/><path d="M17 8v8"/><path d="M21 11v2"/>
    </svg>
  )
}
function MailIcon() {
  return <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>
}
function LockIcon() {
  return <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 1 1 8 0v4"/></svg>
}
function EyeIcon() {
  return <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>
}
function EyeOffIcon() {
  return <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M3 3l18 18"/><path d="M10.6 6.1A10 10 0 0 1 22 12s-1.5 3-4.5 5"/><path d="M6.5 7.5C3.6 9.4 2 12 2 12s3.5 7 10 7c1.6 0 3-.3 4.3-.8"/><path d="M9.9 9.9a3 3 0 1 0 4.2 4.2"/></svg>
}
function ChevronRightIcon() {
  return <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6"/></svg>
}
function SearchIcon() {
  return <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
}
function SparkleIcon() {
  return <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v6M12 14v6M4 12h6M14 12h6"/><path d="M7 7l3 3M14 14l3 3M7 17l3-3M14 10l3-3"/></svg>
}
function ShieldIcon({ size = 15 }: { size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/></svg>
}
