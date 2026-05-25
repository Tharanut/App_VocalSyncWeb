import axios from "axios"
import api, { setAccessToken } from "./api"
import type { User } from "@/types"

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1"

export async function login(username: string, password: string, remember: boolean): Promise<User> {
  const res = await api.post("/auth/login", { username, password, remember })
  setAccessToken(res.data.access_token)
  const me = await api.get("/auth/me")
  return me.data
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout").catch(() => {})
  setAccessToken(null)
}

// fetchMe ใช้ plain axios (ไม่ผ่าน interceptor) เพื่อป้องกัน redirect loop
export async function fetchMe(): Promise<User | null> {
  try {
    const refresh = await axios.post(
      `${BASE_URL}/auth/refresh`,
      {},
      { withCredentials: true }
    )
    const token = refresh.data.access_token
    setAccessToken(token)

    const me = await axios.get(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      withCredentials: true,
    })
    return me.data
  } catch {
    setAccessToken(null)
    return null
  }
}
