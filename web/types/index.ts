export interface User {
  id: string
  name: string
  name_th: string | null
  username: string
  email: string
  department: string | null
  role: "admin" | "member"
  status: "active" | "inactive"
  last_active_at?: string | null
  created_at?: string
}

export interface Meeting {
  id: string
  topic: string
  topic_th: string | null
  meeting_date: string
  meeting_time: string | null
  doc_url: string | null
  created_by: string
  status: "draft" | "published"
  created_at: string
  creator?: User
  attendees?: User[]
  transcript_lines?: TranscriptLine[]
}

export interface TranscriptLine {
  id: number
  meeting_id: string
  line_order: number
  speaker: string | null
  timestamp_label: string | null
  content: string
}

export interface SearchResult {
  meeting: Meeting
  snippet: string
  hits: number
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  per_page: number
}

export type Lang = "en" | "th"
