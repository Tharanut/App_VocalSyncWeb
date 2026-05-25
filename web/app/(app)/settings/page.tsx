"use client"
import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/hooks/useAuth"
import { getStrings } from "@/lib/i18n"
import api from "@/lib/api"

interface AdminUser { id: string; name: string; name_th: string | null; email: string; status: string }
interface Settings { notification_admin_id: string | null; notification_admin: AdminUser | null }

// ─── Icons ────────────────────────────────────────────────────────────────────
const CheckIcon = () => <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="m4 12 5 5L20 6"/></svg>
const MailIcon  = () => <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>
const ShieldIcon = () => <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/></svg>
const UserIcon  = () => <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>

function initials(name: string) {
  return name.split(" ").map((s) => s[0] ?? "").join("").slice(0, 2).toUpperCase()
}

export default function SettingsPage() {
  const { user: me, lang } = useAuth()
  const t = getStrings(lang)

  const [admins, setAdmins] = useState<AdminUser[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [admRes, setRes] = await Promise.all([
        api.get("/settings/admins"),
        api.get("/settings"),
      ])
      setAdmins(admRes.data)
      setSettings(setRes.data)
      setSelectedId(setRes.data.notification_admin_id ?? null)
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  if (me?.role !== "admin") {
    return (
      <div className="vs-content narrow">
        <div className="card" style={{ textAlign: "center", padding: 60 }}>
          <ShieldIcon />
          <h2 style={{ fontFamily: "var(--f-display)", marginTop: 14 }}>Admin only</h2>
        </div>
      </div>
    )
  }

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    try {
      const res = await api.patch("/settings", { notification_admin_id: selectedId })
      setSettings(res.data)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch { /* ignore */ }
    finally { setSaving(false) }
  }

  const currentAdmin = settings?.notification_admin

  return (
    <div className="vs-content narrow" lang={lang}>
      {/* Header */}
      <div className="vs-pagehd">
        <div>
          <h1 style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            {lang === "th" ? "ตั้งค่าระบบ" : "System Settings"}
            <span className="role-tag admin" style={{ fontSize: 11.5 }}>
              <ShieldIcon /> {lang === "th" ? "เฉพาะผู้ดูแล" : "Admin only"}
            </span>
          </h1>
          <p style={{ color: "var(--ink-3)", marginTop: 4 }}>
            {lang === "th"
              ? "กำหนดผู้ดูแลระบบที่รับการแจ้งเตือนและจัดการรหัสผ่าน"
              : "Configure the admin who receives notifications and manages passwords."}
          </p>
        </div>
      </div>

      {/* Current active admin card */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-hd">
          <MailIcon />
          <h3>{lang === "th" ? "Admin ที่รับการแจ้งเตือน (Active)" : "Notification Admin (Active)"}</h3>
        </div>

        {loading ? (
          <div style={{ color: "var(--ink-3)", fontSize: 13 }}>Loading…</div>
        ) : currentAdmin ? (
          <div style={{ display: "flex", alignItems: "center", gap: 14,
                        padding: "14px 16px", background: "var(--sage-soft)",
                        border: "1px solid oklch(85% 0.04 150)", borderRadius: "var(--r-ctrl)" }}>
            <div className="vs-avatar lg" style={{ background: "linear-gradient(140deg,oklch(70% 0.08 150),oklch(54% 0.10 150))" }}>
              {initials(currentAdmin.name)}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 15, display: "flex", alignItems: "center", gap: 8 }}>
                {lang === "th" ? (currentAdmin.name_th ?? currentAdmin.name) : currentAdmin.name}
                <span style={{ fontSize: 11.5, fontWeight: 600, color: "oklch(34% 0.07 150)",
                               background: "oklch(90% 0.06 150)", padding: "2px 8px", borderRadius: 999 }}>
                  ● Active
                </span>
              </div>
              <div style={{ fontSize: 13, color: "var(--ink-2)", marginTop: 3, display: "flex", alignItems: "center", gap: 6 }}>
                <MailIcon /> {currentAdmin.email}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ padding: "14px 16px", background: "var(--rose-soft)",
                        border: "1px dashed oklch(86% 0.05 22)", borderRadius: "var(--r-ctrl)",
                        fontSize: 13.5, color: "oklch(40% 0.13 22)" }}>
            ⚠️ {lang === "th"
              ? "ยังไม่ได้กำหนด Admin ผู้รับแจ้งเตือน — ระบบ Forgot Password จะไม่ทำงาน"
              : "No notification admin set — Forgot Password will not work."}
          </div>
        )}
      </div>

      {/* Admin selector */}
      <div className="card">
        <div className="card-hd">
          <UserIcon />
          <h3>{lang === "th" ? "เลือก Admin ที่รับการแจ้งเตือน" : "Select Notification Admin"}</h3>
          <span className="sub">
            {lang === "th" ? "เมื่อ user กด Forgot Password email จะถูกส่งไปที่ admin ที่เลือก"
                           : "When a user clicks Forgot Password, email goes to the selected admin."}
          </span>
        </div>

        {loading ? (
          <div style={{ color: "var(--ink-3)", fontSize: 13, padding: 8 }}>Loading admins…</div>
        ) : admins.length === 0 ? (
          <div style={{ color: "var(--ink-3)", fontSize: 13 }}>No admin accounts found.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
            {/* ตัวเลือก "ไม่มี" */}
            <label style={{
              display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
              border: "1px solid", borderColor: selectedId === null ? "var(--brand)" : "var(--line)",
              background: selectedId === null ? "var(--brand-tint)" : "var(--surface)",
              borderRadius: "var(--r-ctrl)", cursor: "pointer",
            }}>
              <input type="radio" name="admin" value=""
                     checked={selectedId === null}
                     onChange={() => setSelectedId(null)}
                     style={{ accentColor: "var(--brand)", width: 16, height: 16 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5, color: "var(--ink-3)" }}>
                  {lang === "th" ? "— ไม่กำหนด" : "— None"}
                </div>
                <div style={{ fontSize: 12, color: "var(--ink-4)" }}>
                  {lang === "th" ? "ปิดการส่งอีเมลแจ้งเตือน" : "Disable email notifications"}
                </div>
              </div>
            </label>

            {admins.map((a) => {
              const isSelected = selectedId === a.id
              const isCurrent = settings?.notification_admin_id === a.id
              return (
                <label key={a.id} style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
                  border: "1px solid", borderColor: isSelected ? "var(--brand)" : "var(--line)",
                  background: isSelected ? "var(--brand-tint)" : "var(--surface)",
                  borderRadius: "var(--r-ctrl)", cursor: "pointer",
                  opacity: a.status === "inactive" ? 0.5 : 1,
                }}>
                  <input type="radio" name="admin" value={a.id}
                         checked={isSelected}
                         disabled={a.status === "inactive"}
                         onChange={() => setSelectedId(a.id)}
                         style={{ accentColor: "var(--brand)", width: 16, height: 16 }} />

                  <div className="vs-avatar">
                    {initials(a.name)}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5, display: "flex", alignItems: "center", gap: 8 }}>
                      {lang === "th" ? (a.name_th ?? a.name) : a.name}
                      {isCurrent && (
                        <span style={{ fontSize: 11, fontWeight: 600, color: "oklch(34% 0.07 150)",
                                       background: "oklch(90% 0.06 150)", padding: "1px 7px", borderRadius: 999 }}>
                          ● Active
                        </span>
                      )}
                      {a.status === "inactive" && (
                        <span style={{ fontSize: 11, color: "var(--ink-4)" }}>
                          ({lang === "th" ? "ปิดใช้งาน" : "Inactive"})
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12.5, color: "var(--ink-3)", marginTop: 2,
                                  display: "flex", alignItems: "center", gap: 5 }}>
                      <MailIcon /> {a.email}
                    </div>
                  </div>

                  {isSelected && (
                    <div style={{ color: "var(--brand)", flexShrink: 0 }}>
                      <CheckIcon />
                    </div>
                  )}
                </label>
              )
            })}
          </div>
        )}

        {/* Save button */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "flex-end",
                      paddingTop: 14, borderTop: "1px solid var(--line)" }}>
          {saved && (
            <span style={{ fontSize: 13, color: "oklch(34% 0.07 150)", display: "flex", alignItems: "center", gap: 6 }}>
              <CheckIcon /> {lang === "th" ? "บันทึกแล้ว" : "Saved!"}
            </span>
          )}
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving
              ? (lang === "th" ? "กำลังบันทึก…" : "Saving…")
              : (lang === "th" ? "บันทึกการตั้งค่า" : "Save settings")}
          </button>
        </div>
      </div>

      {/* SMTP info card */}
      <div className="card flat" style={{ marginTop: 14, background: "var(--surface-2)", border: "1px dashed var(--line)" }}>
        <div style={{ fontSize: 12.5, color: "var(--ink-3)", lineHeight: 1.7 }}>
          <b style={{ color: "var(--ink-2)" }}>
            {lang === "th" ? "การตั้งค่า SMTP (สำหรับส่ง email)" : "SMTP Configuration (for sending email)"}
          </b><br />
          {lang === "th"
            ? "กำหนดใน api/.env — ต้องตั้งค่า SMTP_HOST, SMTP_USERNAME, SMTP_PASSWORD ก่อนระบบจึงจะส่ง email ได้"
            : "Configure in api/.env — SMTP_HOST, SMTP_USERNAME, SMTP_PASSWORD must be set before email works."}
          <br />
          <code style={{ fontFamily: "var(--f-mono)", fontSize: 11.5, color: "var(--brand-ink)",
                         background: "var(--brand-tint)", padding: "2px 6px", borderRadius: 4 }}>
            SMTP_HOST · SMTP_PORT · SMTP_USERNAME · SMTP_PASSWORD
          </code>
        </div>
      </div>
    </div>
  )
}
