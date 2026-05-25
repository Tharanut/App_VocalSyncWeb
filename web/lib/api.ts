import axios from "axios"

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1"

let _accessToken: string | null = null

export const setAccessToken = (token: string | null) => { _accessToken = token }
export const getAccessToken = () => _accessToken

const api = axios.create({ baseURL: BASE_URL, withCredentials: true })

api.interceptors.request.use((config) => {
  if (_accessToken) config.headers.Authorization = `Bearer ${_accessToken}`
  return config
})

// Auto-refresh on 401 — only for authenticated requests (not bootstrap/refresh calls)
let refreshing: Promise<string | null> | null = null

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config

    // Skip retry for refresh endpoint itself to avoid loops
    if (original._retry || original.url?.includes("/auth/refresh")) {
      return Promise.reject(error)
    }

    if (error.response?.status === 401) {
      original._retry = true

      if (!refreshing) {
        refreshing = axios
          .post(`${BASE_URL}/auth/refresh`, {}, { withCredentials: true })
          .then((r) => r.data.access_token as string)
          .catch(() => null)
          .finally(() => { refreshing = null })
      }

      const token = await refreshing
      if (token) {
        setAccessToken(token)
        original.headers.Authorization = `Bearer ${token}`
        return api(original)
      }

      // Refresh failed — clear token, let app handle redirect via state
      setAccessToken(null)
    }

    return Promise.reject(error)
  }
)

export default api
