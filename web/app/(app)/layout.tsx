"use client"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import Sidebar from "@/components/layout/Sidebar"
import Topbar from "@/components/layout/Topbar"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) router.replace("/login")
  }, [user, loading, router])

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <div style={{ color: "var(--ink-3)", fontFamily: "var(--f-display)", fontSize: 15 }}>
          Loading…
        </div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="vs-app">
      <Sidebar />
      <div className="vs-main">
        <Topbar />
        <main>{children}</main>
      </div>
    </div>
  )
}
