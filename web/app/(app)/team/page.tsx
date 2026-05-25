"use client"
import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/hooks/useAuth"
import { getStrings } from "@/lib/i18n"
import api from "@/lib/api"
import type { User } from "@/types"

// ─── Icons ───────────────────────────────────────────────────────────────────
const Ic = {
  Shield:  () => <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/></svg>,
  Search:  () => <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>,
  Plus:    () => <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>,
  Edit:    () => <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4l11-11-4-4L4 16zM14 6l4 4"/></svg>,
  X:       () => <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l12 12M18 6 6 18"/></svg>,
  Trash:   () => <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>,
  Warn:    () => <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 3.3 2 20h20L13.7 3.3a2 2 0 0 0-3.4 0z"/><path d="M12 10v4M12 17h.01"/></svg>,
  Clock:   () => <svg viewBox="0 0 24 24" width={12} height={12} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>,
  Refresh: () => <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 4v4h-4"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 20v-4h4"/></svg>,
  Sort:    () => <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M7 4v16M4 7l3-3 3 3M17 20V4M14 17l3 3 3-3"/></svg>,
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function initials(name: string) {
  return name.split(" ").map((s) => s[0] ?? "").join("").slice(0, 2).toUpperCase()
}
function fmtDate(iso: string | null | undefined) {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
}
function genPassword() {
  const words = ["sun","wave","forest","cloud","river","stone","ember","quill","peak","bloom"]
  return words[Math.floor(Math.random() * words.length)] + "-" + Math.floor(1000 + Math.random() * 9000)
}
// ─── Department type ─────────────────────────────────────────────────────────
interface Dept { id: number; name: string; member_count: number }

// ─── Toast ───────────────────────────────────────────────────────────────────
function useToast() {
  const [toasts, setToasts] = useState<{ id: string; msg: string; kind: string }[]>([])
  const push = useCallback((msg: string, kind = "default") => {
    const id = Math.random().toString(36).slice(2)
    setToasts((p) => [...p, { id, msg, kind }])
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 2800)
  }, [])
  return { toasts, push }
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function TeamPage() {
  const { user: me, lang } = useAuth()
  const t = getStrings(lang)
  const { toasts, push } = useToast()

  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState("")
  const [showAdd, setShowAdd] = useState(false)
  const [editUser, setEditUser] = useState<User | null>(null)
  const [depts, setDepts] = useState<Dept[]>([])
  const [showDeptMgr, setShowDeptMgr] = useState(false)

  const loadDepts = useCallback(async () => {
    try {
      const res = await api.get("/departments")
      setDepts(res.data)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { loadDepts() }, [loadDepts])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get("/users", { params: { q } })
      setUsers(res.data.data)
    } catch { /* ignore */ }
    finally { setLoading(false) }
  }, [q])

  useEffect(() => { load() }, [load])

  // Guard: admin only
  if (me && me.role !== "admin") {
    return (
      <div className="vs-content narrow">
        <div className="card" style={{ textAlign: "center", padding: 60 }}>
          <Ic.Shield />
          <h2 style={{ fontFamily: "var(--f-display)", marginTop: 14 }}>{t.users.adminOnly}</h2>
          <p style={{ color: "var(--ink-3)" }}>Switch to an admin account to manage users.</p>
        </div>
      </div>
    )
  }

  const stats = {
    total: users.length,
    active: users.filter((u) => u.status === "active").length,
    admins: users.filter((u) => u.role === "admin").length,
    inactive: users.filter((u) => u.status === "inactive").length,
  }

  const handleToggleStatus = async (u: User) => {
    const next = u.status === "active" ? "inactive" : "active"
    try {
      const res = await api.patch(`/users/${u.id}/status`, { status: next })
      setUsers((prev) => prev.map((x) => (x.id === u.id ? res.data : x)))
      push(next === "active" ? t.users.reactivate + " ✓" : t.users.deactivate + " ✓", "success")
    } catch { push("เกิดข้อผิดพลาด", "error") }
  }

  const handleRoleChange = async (u: User, role: string) => {
    try {
      const res = await api.patch(`/users/${u.id}/role`, { role })
      setUsers((prev) => prev.map((x) => (x.id === u.id ? res.data : x)))
      push("เปลี่ยน role แล้ว", "success")
    } catch { push("เกิดข้อผิดพลาด", "error") }
  }

  const handleAdd = async (data: { name: string; email: string; department: string; role: string; password: string }) => {
    try {
      const res = await api.post("/users", data)
      setUsers((prev) => [res.data, ...prev])
      setShowAdd(false)
      push(t.users.created, "success")
    } catch (e: any) {
      const msg = e?.response?.data?.detail ?? "เกิดข้อผิดพลาด"
      throw new Error(msg)
    }
  }

  const handleEdit = async (userId: string, data: { name: string; name_th: string; email: string; department: string }) => {
    try {
      const res = await api.patch(`/users/${userId}`, data)
      setUsers((prev) => prev.map((x) => (x.id === userId ? res.data : x)))
      setEditUser(null)
      push("อัปเดตข้อมูลแล้ว", "success")
    } catch (e: any) {
      push(e?.response?.data?.detail ?? "เกิดข้อผิดพลาด", "error")
    }
  }

  const handleDelete = async (userId: string) => {
    try {
      await api.delete(`/users/${userId}`)
      setUsers((prev) => prev.filter((x) => x.id !== userId))
      setEditUser(null)
      push("ลบสมาชิกแล้ว", "success")
    } catch (e: any) {
      const msg = e?.response?.data?.detail ?? "เกิดข้อผิดพลาด"
      push(msg, "error")
    }
  }

  return (
    <div className="vs-content wide" lang={lang}>

      {/* Page header */}
      <div className="vs-pagehd">
        <div>
          <h1 style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            {t.users.title}
            <span className="role-tag admin" style={{ fontSize: 11.5 }}>
              <Ic.Shield /> {t.users.adminOnly}
            </span>
          </h1>
          <p style={{ color: "var(--ink-3)", marginTop: 4 }}>{t.users.subtitle}</p>
        </div>
        <div className="actions">
          <button className="btn" onClick={() => setShowDeptMgr(true)}
                  style={{ fontSize: 13 }}>
            🏢 {lang === "th" ? "จัดการแผนก" : "Manage Depts"}
          </button>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            <Ic.Plus /> {t.users.addMember}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="stat-grid">
        <StatCard label={lang === "th" ? "สมาชิกทั้งหมด" : "Total members"} value={stats.total} />
        <StatCard label={lang === "th" ? "ใช้งาน" : "Active"} value={stats.active}
                  delta={"+2 " + (lang === "th" ? "เดือนนี้" : "this month")} />
        <StatCard label={lang === "th" ? "ผู้ดูแลระบบ" : "Administrators"} value={stats.admins} />
        <StatCard label={lang === "th" ? "ปิดใช้งาน" : "Deactivated"} value={stats.inactive} muted />
      </div>

      {/* Table card */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {/* Search toolbar */}
        <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--line)", display: "flex", gap: 10, alignItems: "center" }}>
          <div className="input-with-icon" style={{ flex: 1, maxWidth: 420 }}>
            <Ic.Search />
            <input className="input" value={q} onChange={(e) => setQ(e.target.value)}
                   placeholder={t.users.searchPlaceholder} />
          </div>
          <span style={{ flex: 1 }} />
          <span className="pill ghost">{users.length} {t.users.members}</span>
          <button className="btn icon sm" onClick={load} title="Refresh"><Ic.Sort /></button>
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ textAlign: "center", padding: 48, color: "var(--ink-3)" }}>Loading…</div>
        ) : users.length === 0 ? (
          <div className="result-empty">{t.users.none}</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t.users.cols.name}</th>
                  <th>{t.users.cols.email}</th>
                  <th>{t.users.cols.dept}</th>
                  <th>{t.users.cols.role}</th>
                  <th>{t.users.cols.status}</th>
                  <th>{t.users.cols.last}</th>
                  <th style={{ width: 80 }}></th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isMe = u.id === me?.id
                  return (
                    <tr key={u.id}>
                      {/* Name */}
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div className={"vs-avatar" + (u.status === "inactive" ? "" : "")}
                               style={{ opacity: u.status === "inactive" ? 0.45 : 1 }}>
                            {initials(u.name)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                              {lang === "th" ? (u.name_th ?? u.name) : u.name}
                              {isMe && <span style={{ fontSize: 11, color: "var(--ink-3)", fontWeight: 400 }}>({lang === "th" ? "คุณ" : "you"})</span>}
                            </div>
                            <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>@{u.username}</div>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td style={{ color: "var(--ink-2)", fontSize: 13 }}>{u.email}</td>

                      {/* Department */}
                      <td style={{ fontSize: 13 }}>{u.department ?? "—"}</td>

                      {/* Role */}
                      <td>
                        <select
                          className="select"
                          value={u.role}
                          disabled={isMe}
                          onChange={(e) => handleRoleChange(u, e.target.value)}
                          style={{
                            width: 120, height: 30, fontSize: 12.5, fontWeight: 600,
                            background: u.role === "admin" ? "var(--brand-soft)" : "var(--surface-2)",
                            color: u.role === "admin" ? "var(--brand-ink)" : "var(--ink-2)",
                          }}
                        >
                          <option value="admin">Admin</option>
                          <option value="member">{lang === "th" ? "พนักงาน" : "Member"}</option>
                        </select>
                      </td>

                      {/* Status + toggle */}
                      <td>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                          <span className={"dot-status " + (u.status === "active" ? "active" : "inactive")} />
                          <span style={{ fontWeight: 500, fontSize: 13 }}>
                            {u.status === "active" ? t.users.active : t.users.inactive}
                          </span>
                        </div>
                      </td>

                      {/* Last active */}
                      <td style={{ color: "var(--ink-3)", fontSize: 12.5 }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <Ic.Clock /> {fmtDate(u.last_active_at)}
                        </span>
                      </td>

                      {/* Actions */}
                      <td>
                        <div style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                          {/* Active/Inactive toggle */}
                          <button
                            className="btn sm"
                            disabled={isMe}
                            title={u.status === "active" ? t.users.deactivate : t.users.reactivate}
                            onClick={() => handleToggleStatus(u)}
                            style={{
                              fontSize: 11.5, fontWeight: 600, height: 28,
                              background: u.status === "active" ? "var(--rose-soft)" : "var(--sage-soft)",
                              color: u.status === "active" ? "var(--rose)" : "oklch(34% 0.07 150)",
                              borderColor: u.status === "active" ? "oklch(88% 0.05 22)" : "oklch(85% 0.04 150)",
                              opacity: isMe ? 0.35 : 1,
                            }}
                          >
                            {u.status === "active" ? t.users.deactivate : t.users.reactivate}
                          </button>
                          {/* Edit */}
                          <button className="btn icon sm ghost" title="Edit"
                                  onClick={() => setEditUser(u)}>
                            <Ic.Edit />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Member Modal */}
      {showAdd && (
        <AddMemberModal
          lang={lang} t={t} depts={depts}
          onSave={handleAdd}
          onClose={() => setShowAdd(false)}
        />
      )}

      {editUser && (
        <EditMemberModal
          user={editUser} lang={lang} t={t} depts={depts}
          onSave={(data) => handleEdit(editUser.id, data)}
          onDelete={() => handleDelete(editUser.id)}
          onClose={() => setEditUser(null)}
        />
      )}

      {showDeptMgr && (
        <DeptManagerModal
          lang={lang} depts={depts}
          onAdd={async (name) => {
            const res = await api.post("/departments", { name })
            setDepts((p) => [...p, res.data].sort((a, b) => a.name.localeCompare(b.name)))
          }}
          onDelete={async (id) => {
            await api.delete(`/departments/${id}`)
            setDepts((p) => p.filter((d) => d.id !== id))
          }}
          onClose={() => setShowDeptMgr(false)}
        />
      )}

      {/* Toasts */}
      <div className="toast-stack">
        {toasts.map((t) => (
          <div key={t.id} className={"toast " + t.kind}><span>{t.msg}</span></div>
        ))}
      </div>
    </div>
  )
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, delta, muted }: { label: string; value: number; delta?: string; muted?: boolean }) {
  return (
    <div className="stat">
      <div className="lbl">{label}</div>
      <div className="val" style={muted ? { color: "var(--ink-3)" } : {}}>{value}</div>
      {delta && <div className="delta">{delta}</div>}
    </div>
  )
}

// ─── Add Member Modal ─────────────────────────────────────────────────────────
function AddMemberModal({ lang, t, depts, onSave, onClose }: {
  lang: string
  t: ReturnType<typeof getStrings>
  depts: Dept[]
  onSave: (data: any) => Promise<void>
  onClose: () => void
}) {
  const [name, setName] = useState("")
  const [nameTh, setNameTh] = useState("")
  const [email, setEmail] = useState("")
  const [dept, setDept] = useState("")
  const [role, setRole] = useState("member")
  const [pw, setPw] = useState("")
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [serverErr, setServerErr] = useState("")

  const validate = () => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = t.users.nameRequired
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = t.users.invalidEmail
    if (!dept) e.dept = t.users.deptRequired
    if (!pw.trim()) e.pw = t.users.passwordRequired
    return e
  }

  const submit = async () => {
    const e = validate()
    setErrs(e)
    if (Object.keys(e).length) return
    setSaving(true)
    setServerErr("")
    try {
      await onSave({ name: name.trim(), name_th: nameTh.trim() || name.trim(), email: email.trim(), department: dept, role, password: pw })
    } catch (err: any) {
      setServerErr(err.message ?? "เกิดข้อผิดพลาด")
    } finally { setSaving(false) }
  }

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-hd">
          <h2 style={{ fontFamily: "var(--f-display)" }}>{t.users.addTitle}</h2>
          <button className="btn icon ghost sm" onClick={onClose}><Ic.X /></button>
        </div>
        <div className="modal-bd">
          <p style={{ margin: 0, color: "var(--ink-3)", fontSize: 13 }}>{t.users.addSub}</p>

          {serverErr && <div className="field-error">{serverErr}</div>}

          {/* Full name EN + TH */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="field">
              <label className="field-label">
                {lang === "th" ? "ชื่อ (EN)" : "Name (EN)"} <span className="req">*</span>
              </label>
              <input className="input" value={name}
                     onChange={(e) => setName(e.target.value)}
                     placeholder="e.g. Somchai Jaidee"
                     autoFocus />
              {errs.name && <div className="field-error">{errs.name}</div>}
            </div>
            <div className="field">
              <label className="field-label">
                {lang === "th" ? "ชื่อ (TH)" : "Name (TH)"}
                <span style={{ marginLeft: 6, fontWeight: 400, color: "var(--ink-4)", fontSize: 11 }}>
                  ({lang === "th" ? "ไม่บังคับ" : "optional"})
                </span>
              </label>
              <input className="input" value={nameTh}
                     onChange={(e) => setNameTh(e.target.value)}
                     placeholder="เช่น สมชาย ใจดี"
                     style={{ fontFamily: "var(--f-thai)" }} />
            </div>
          </div>

          {/* Email + Dept */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="field">
              <label className="field-label">{t.users.workEmail} <span className="req">*</span></label>
              <input className="input" type="email" value={email}
                     onChange={(e) => setEmail(e.target.value)} placeholder="name@company.co" />
              {errs.email && <div className="field-error">{errs.email}</div>}
            </div>
            <div className="field">
              <label className="field-label">{t.users.department} <span className="req">*</span></label>
              <select className="select" value={dept} onChange={(e) => setDept(e.target.value)}>
                <option value="">—</option>
                {depts.map((d) => <option key={d.id}>{d.name}</option>)}
              </select>
              {errs.dept && <div className="field-error">{errs.dept}</div>}
            </div>
          </div>

          {/* Role */}
          <div className="field">
            <label className="field-label">{t.users.role}</label>
            <div style={{ display: "flex", gap: 8 }}>
              {([["member", lang === "th" ? "พนักงาน" : "Member", lang === "th" ? "สิทธิ์มาตรฐาน" : "Standard access"],
                 ["admin", "Admin", lang === "th" ? "สิทธิ์เต็ม + จัดการผู้ใช้" : "Full access + user management"]] as const
              ).map(([k, l, desc]) => (
                <label key={k} style={{
                  flex: 1, display: "block", border: "1px solid",
                  borderColor: role === k ? "var(--brand)" : "var(--line)",
                  background: role === k ? "var(--brand-tint)" : "var(--surface)",
                  borderRadius: "var(--r-ctrl)", padding: 12, cursor: "pointer",
                }}>
                  <input type="radio" name="add-role" value={k} checked={role === k}
                         onChange={() => setRole(k)} style={{ marginRight: 8, accentColor: "var(--brand)" }} />
                  <b style={{ fontSize: 13 }}>{l}</b>
                  <div style={{ fontSize: 11.5, color: "var(--ink-3)", marginTop: 2, paddingLeft: 22 }}>{desc}</div>
                </label>
              ))}
            </div>
          </div>

          {/* Temp password */}
          <div className="field">
            <label className="field-label">{t.users.tempPassword} <span className="req">*</span></label>
            <div style={{ display: "flex", gap: 8 }}>
              <input className="input" value={pw} onChange={(e) => setPw(e.target.value)}
                     style={{ fontFamily: "var(--f-mono)", flex: 1 }} />
              <button className="btn" type="button" onClick={() => setPw(genPassword())}>
                <Ic.Refresh /> {t.users.generate}
              </button>
            </div>
            {errs.pw && <div className="field-error">{errs.pw}</div>}
          </div>
        </div>

        <div className="modal-ft">
          <button className="btn" onClick={onClose}>{t.users.cancel}</button>
          <button className="btn btn-primary" onClick={submit} disabled={saving}>
            <Ic.Plus /> {saving ? t.common.saving : t.users.create}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Edit Member Modal ────────────────────────────────────────────────────────
function EditMemberModal({ user, lang, t, depts, onSave, onDelete, onClose }: {
  user: User
  lang: string
  t: ReturnType<typeof getStrings>
  depts: Dept[]
  onSave: (data: { name: string; name_th: string; email: string; department: string }) => Promise<void>
  onDelete: () => Promise<void>
  onClose: () => void
}) {
  const [name, setName] = useState(user.name)
  const [nameTh, setNameTh] = useState(user.name_th ?? "")
  const [email, setEmail] = useState(user.email)
  const [emailErr, setEmailErr] = useState("")
  const [dept, setDept] = useState(user.department ?? "")
  const [newPw, setNewPw] = useState("")
  const [showPw, setShowPw] = useState(false)
  const [pwErr, setPwErr] = useState("")
  const [saving, setSaving] = useState(false)
  const [savingPw, setSavingPw] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const canDelete = user.status === "inactive"

  const submit = async () => {
    if (!name.trim()) return
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setEmailErr(lang === "th" ? "อีเมลไม่ถูกต้อง" : "Invalid email")
      return
    }
    setEmailErr("")
    setSaving(true)
    try {
      await onSave({ name: name.trim(), name_th: nameTh.trim(), email: email.trim(), department: dept })
    } finally { setSaving(false) }
  }

  const handleChangePw = async () => {
    setPwErr("")
    if (newPw.trim().length < 6) {
      setPwErr(lang === "th" ? "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร" : "Password must be at least 6 characters")
      return
    }
    setSavingPw(true)
    try {
      await api.patch(`/users/${user.id}/password`, { password: newPw.trim() })
      setNewPw("")
      setShowPw(false)
    } catch (e: any) {
      setPwErr(e?.response?.data?.detail ?? "เกิดข้อผิดพลาด")
    } finally { setSavingPw(false) }
  }

  const doDelete = async () => {
    setDeleting(true)
    try { await onDelete() }
    finally { setDeleting(false) }
  }

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-hd">
          <h2 style={{ fontFamily: "var(--f-display)" }}>
            {lang === "th" ? "แก้ไขข้อมูลสมาชิก" : "Edit member"}
          </h2>
          <button className="btn icon ghost sm" onClick={onClose}><Ic.X /></button>
        </div>

        <div className="modal-bd">
          {/* Avatar + info */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "4px 0 12px" }}>
            <div className="vs-avatar lg" style={{ opacity: user.status === "inactive" ? 0.45 : 1 }}>
              {name.split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
                @{user.username}
                <span className={"dot-status " + (user.status === "active" ? "active" : "inactive")} />
                <span style={{ fontSize: 12, color: "var(--ink-3)", fontWeight: 400 }}>
                  {user.status === "active"
                    ? (lang === "th" ? "ใช้งาน" : "Active")
                    : (lang === "th" ? "ปิดใช้งาน" : "Inactive")}
                </span>
              </div>
              <div style={{ fontSize: 12, color: "var(--ink-3)" }}>{user.email}</div>
            </div>
          </div>

          <div className="field">
            <label className="field-label">
              {lang === "th" ? "ชื่อ (EN)" : "Name (EN)"} <span className="req">*</span>
            </label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="field">
            <label className="field-label">{lang === "th" ? "ชื่อ (TH)" : "Name (TH)"}</label>
            <input className="input" value={nameTh} onChange={(e) => setNameTh(e.target.value)}
                   placeholder={lang === "th" ? "ชื่อ-นามสกุลภาษาไทย" : "Thai name (optional)"} />
          </div>

          <div className="field">
            <label className="field-label">
              {lang === "th" ? "อีเมล" : "Email"} <span className="req">*</span>
            </label>
            <div className="input-with-icon">
              <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setEmailErr("") }}
                placeholder="email@company.co"
              />
            </div>
            {emailErr && <div className="field-error">{emailErr}</div>}
          </div>

          <div className="field">
            <label className="field-label">{t.users.department}</label>
            <select className="select" value={dept} onChange={(e) => setDept(e.target.value)}>
              <option value="">—</option>
              {depts.map((d) => <option key={d.id}>{d.name}</option>)}
            </select>
          </div>

          {/* ─── Change Password ─── */}
          <div className="divider" style={{ margin: "16px 0 12px" }} />

          <div className="field">
            <label className="field-label">
              {lang === "th" ? "เปลี่ยนรหัสผ่าน" : "Change password"}
              <span style={{ marginLeft: 6, fontWeight: 400, color: "var(--ink-4)", fontSize: 11 }}>
                ({lang === "th" ? "เว้นว่างถ้าไม่ต้องการเปลี่ยน" : "leave blank to keep current"})
              </span>
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ position: "relative", flex: 1 }}>
                <input
                  className="input"
                  type={showPw ? "text" : "password"}
                  value={newPw}
                  onChange={(e) => { setNewPw(e.target.value); setPwErr("") }}
                  placeholder={lang === "th" ? "รหัสผ่านใหม่ (≥ 6 ตัวอักษร)" : "New password (≥ 6 chars)"}
                  style={{ fontFamily: "var(--f-mono)", paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  style={{
                    position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)",
                    background: "transparent", border: 0, color: "var(--ink-3)", padding: 4,
                    display: "grid", placeItems: "center", cursor: "pointer",
                  }}
                >
                  {showPw
                    ? <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M3 3l18 18"/><path d="M10.6 6.1A10 10 0 0 1 22 12s-1.5 3-4.5 5"/><path d="M6.5 7.5C3.6 9.4 2 12 2 12s3.5 7 10 7c1.6 0 3-.3 4.3-.8"/><path d="M9.9 9.9a3 3 0 1 0 4.2 4.2"/></svg>
                    : <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>
                  }
                </button>
              </div>
              <button
                className="btn"
                type="button"
                onClick={() => { const w=["sun","wave","forest","cloud","peak","ember"]; setNewPw(w[Math.floor(Math.random()*w.length)]+"-"+Math.floor(1000+Math.random()*9000)); setShowPw(true) }}
                title={lang === "th" ? "สุ่มรหัสผ่าน" : "Generate"}
              >
                <Ic.Refresh />
              </button>
              <button
                className="btn btn-primary"
                type="button"
                onClick={handleChangePw}
                disabled={savingPw || !newPw.trim()}
              >
                {savingPw
                  ? (lang === "th" ? "กำลังบันทึก…" : "Saving…")
                  : (lang === "th" ? "บันทึก" : "Save")}
              </button>
            </div>
            {pwErr && <div className="field-error">{pwErr}</div>}
            {!pwErr && !newPw && (
              <div className="field-hint">
                {lang === "th" ? "admin สามารถตั้งรหัสผ่านใหม่ให้สมาชิกได้" : "Admin can reset password for any member"}
              </div>
            )}
          </div>

          {/* ─── Delete zone ─── */}
          <div className="divider" style={{ margin: "16px 0 12px" }} />

          {canDelete ? (
            !confirmDelete ? (
              /* ปุ่มลบ — active เมื่อ status = inactive */
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ fontSize: 13, color: "var(--ink-3)" }}>
                  {lang === "th" ? "ลบสมาชิกออกจากระบบถาวร" : "Permanently remove this member"}
                </div>
                <button
                  className="btn btn-danger sm"
                  onClick={() => setConfirmDelete(true)}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <Ic.Trash />
                  {lang === "th" ? "ลบสมาชิก" : "Delete member"}
                </button>
              </div>
            ) : (
              /* Confirm dialog */
              <div style={{
                background: "var(--rose-soft)", border: "1px solid oklch(86% 0.05 22)",
                borderRadius: "var(--r-ctrl)", padding: "14px 16px",
              }}>
                <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
                  <span style={{ color: "var(--rose)", flexShrink: 0, marginTop: 1 }}><Ic.Warn /></span>
                  <div>
                    <div style={{ fontWeight: 600, color: "oklch(40% 0.13 22)", fontSize: 13.5 }}>
                      {lang === "th" ? `ยืนยันลบ "${user.name}" ออกจากระบบ?` : `Confirm delete "${user.name}"?`}
                    </div>
                    <div style={{ fontSize: 12.5, color: "var(--ink-2)", marginTop: 4 }}>
                      {lang === "th"
                        ? "การกระทำนี้ไม่สามารถย้อนกลับได้ ข้อมูลจะถูกลบถาวร"
                        : "This action cannot be undone. All data will be permanently deleted."}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                  <button className="btn sm" onClick={() => setConfirmDelete(false)} disabled={deleting}>
                    {lang === "th" ? "ยกเลิก" : "Cancel"}
                  </button>
                  <button
                    className="btn sm btn-danger"
                    onClick={doDelete}
                    disabled={deleting}
                    style={{ background: "var(--rose)", color: "white", borderColor: "var(--rose)" }}
                  >
                    <Ic.Trash />
                    {deleting
                      ? (lang === "th" ? "กำลังลบ…" : "Deleting…")
                      : (lang === "th" ? "ยืนยันลบ" : "Yes, delete")}
                  </button>
                </div>
              </div>
            )
          ) : (
            /* ปุ่มลบ — disabled เมื่อ status = active พร้อม hint */
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", opacity: 0.6 }}>
              <div style={{ fontSize: 12.5, color: "var(--ink-3)" }}>
                {lang === "th"
                  ? "ต้อง Deactivate สมาชิกก่อน จึงจะลบได้"
                  : "Member must be Inactive before deleting"}
              </div>
              <button className="btn btn-danger sm" disabled
                      style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "not-allowed" }}>
                <Ic.Trash />
                {lang === "th" ? "ลบสมาชิก" : "Delete member"}
              </button>
            </div>
          )}
        </div>

        <div className="modal-ft">
          <button className="btn" onClick={onClose}>{t.common.cancel}</button>
          <button className="btn btn-primary" onClick={submit} disabled={saving}>
            {saving ? t.common.saving : t.common.save}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Department Manager Modal ─────────────────────────────────────────────────
function DeptManagerModal({ lang, depts, onAdd, onDelete, onClose }: {
  lang: string
  depts: Dept[]
  onAdd: (name: string) => Promise<void>
  onDelete: (id: number) => Promise<void>
  onClose: () => void
}) {
  const [newName, setNewName] = useState("")
  const [adding, setAdding] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [confirmId, setConfirmId] = useState<number | null>(null)
  const [error, setError] = useState("")

  const handleAdd = async () => {
    const name = newName.trim()
    if (!name) return
    setAdding(true)
    setError("")
    try {
      await onAdd(name)
      setNewName("")
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? "เกิดข้อผิดพลาด")
    } finally { setAdding(false) }
  }

  const handleDelete = async (id: number) => {
    setDeletingId(id)
    try {
      await onDelete(id)
      setConfirmId(null)
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? "เกิดข้อผิดพลาด")
    } finally { setDeletingId(null) }
  }

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-hd">
          <h2 style={{ fontFamily: "var(--f-display)" }}>
            🏢 {lang === "th" ? "จัดการแผนก" : "Manage Departments"}
          </h2>
          <button className="btn icon ghost sm" onClick={onClose}><Ic.X /></button>
        </div>

        <div className="modal-bd">
          {/* Add new department */}
          <div className="field">
            <label className="field-label">
              {lang === "th" ? "เพิ่มแผนกใหม่" : "Add new department"}
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="input"
                value={newName}
                onChange={(e) => { setNewName(e.target.value); setError("") }}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                placeholder={lang === "th" ? "ชื่อแผนก…" : "Department name…"}
                autoFocus
              />
              <button className="btn btn-primary" onClick={handleAdd} disabled={adding || !newName.trim()}>
                <Ic.Plus /> {lang === "th" ? "เพิ่ม" : "Add"}
              </button>
            </div>
            {error && <div className="field-error">{error}</div>}
          </div>

          <div className="divider" />

          {/* Department list */}
          <div style={{ maxHeight: 320, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
            {depts.length === 0 && (
              <div style={{ textAlign: "center", color: "var(--ink-3)", padding: "20px 0", fontSize: 13 }}>
                {lang === "th" ? "ยังไม่มีแผนก" : "No departments yet"}
              </div>
            )}
            {depts.map((d) => {
              const hasMembers = d.member_count > 0
              const isConfirm = confirmId === d.id
              const isDeleting = deletingId === d.id

              return (
                <div key={d.id} style={{
                  display: "flex", alignItems: "center",
                  padding: "10px 12px",
                  background: isConfirm ? "var(--rose-soft)" : "var(--surface-2)",
                  border: "1px solid",
                  borderColor: isConfirm ? "oklch(88% 0.05 22)" : "var(--line)",
                  borderRadius: "var(--r-ctrl)",
                  gap: 10,
                }}>
                  {/* Name + count */}
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: 600, fontSize: 13.5 }}>{d.name}</span>
                    <span style={{
                      marginLeft: 8, fontSize: 12,
                      color: hasMembers ? "var(--ink-2)" : "var(--ink-4)",
                    }}>
                      {hasMembers
                        ? `${d.member_count} ${lang === "th" ? "คน" : "member" + (d.member_count > 1 ? "s" : "")}`
                        : (lang === "th" ? "ไม่มีสมาชิก" : "no members")}
                    </span>
                  </div>

                  {/* Actions */}
                  {!isConfirm ? (
                    <button
                      className="btn sm"
                      disabled={hasMembers || isDeleting}
                      title={hasMembers
                        ? (lang === "th" ? `มีสมาชิก ${d.member_count} คน ลบไม่ได้` : `${d.member_count} member(s) assigned`)
                        : (lang === "th" ? "ลบแผนก" : "Delete")}
                      onClick={() => setConfirmId(d.id)}
                      style={{
                        color: hasMembers ? "var(--ink-4)" : "var(--rose)",
                        borderColor: hasMembers ? "var(--line)" : "oklch(88% 0.05 22)",
                        background: hasMembers ? "var(--surface)" : "var(--rose-soft)",
                        cursor: hasMembers ? "not-allowed" : "pointer",
                        opacity: hasMembers ? 0.55 : 1,
                      }}
                    >
                      <Ic.Trash />
                      {hasMembers
                        ? (lang === "th" ? "มีสมาชิก" : "In use")
                        : (lang === "th" ? "ลบ" : "Delete")}
                    </button>
                  ) : (
                    <div style={{ display: "flex", gap: 6 }}>
                      <button className="btn sm" onClick={() => setConfirmId(null)} disabled={isDeleting}>
                        {lang === "th" ? "ยกเลิก" : "Cancel"}
                      </button>
                      <button
                        className="btn sm btn-danger"
                        onClick={() => handleDelete(d.id)}
                        disabled={isDeleting}
                        style={{ background: "var(--rose)", color: "white", borderColor: "var(--rose)" }}
                      >
                        <Ic.Trash />
                        {isDeleting
                          ? (lang === "th" ? "กำลังลบ…" : "Deleting…")
                          : (lang === "th" ? "ยืนยัน" : "Confirm")}
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div className="modal-ft">
          <button className="btn btn-primary" onClick={onClose}>
            {lang === "th" ? "เสร็จสิ้น" : "Done"}
          </button>
        </div>
      </div>
    </div>
  )
}
