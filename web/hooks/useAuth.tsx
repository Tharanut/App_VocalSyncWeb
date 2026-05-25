"use client"
import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react"
import type { User, Lang } from "@/types"
import { fetchMe, login as apiLogin, logout as apiLogout } from "@/lib/auth"

interface AuthCtx {
  user: User | null
  loading: boolean
  lang: Lang
  setLang: (l: Lang) => void
  login: (username: string, password: string, remember: boolean) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthCtx>({
  user: null, loading: true,
  lang: "en", setLang: () => {},
  login: async () => {}, logout: async () => {},
})

export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [lang, setLang] = useState<Lang>("en")

  useEffect(() => {
    fetchMe().then((u) => { setUser(u); setLoading(false) })
  }, [])

  const login = useCallback(async (username: string, password: string, remember: boolean) => {
    const u = await apiLogin(username, password, remember)
    setUser(u)
  }, [])

  const logout = useCallback(async () => {
    await apiLogout()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, lang, setLang, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
