import { useAuthStore } from './auth-store'

// BasePath for client-side fetch (handled by next.config.ts NEXT_PUBLIC_BASE_PATH)
const bp = typeof window !== 'undefined' ? (process.env.NEXT_PUBLIC_BASE_PATH || '') : ''

// ── API Response wrapper ──────────────────────────────
interface ApiResult<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

// ── Core fetch helper ─────────────────────────────────
export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = useAuthStore.getState().token
  const headers = new Headers(options.headers)

  // Add auth header
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  // Set content-type for non-FormData bodies
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  // Prepend basePath so fetch works correctly with /v2 in production
  const url = path.startsWith('/') ? `${bp}${path}` : path

  const res = await fetch(url, { ...options, headers })
  const json: ApiResult<T> = await res.json()

  if (!json.success) {
    const msg = json.error || 'Terjadi kesalahan pada server.'
    throw new ApiError(res.status, msg)
  }

  return json.data as T
}

// ── Custom error class ────────────────────────────────
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

// ── Convenience methods ───────────────────────────────
export function apiGet<T = unknown>(path: string): Promise<T> {
  return apiFetch<T>(path, { method: 'GET' })
}

export function apiPost<T = unknown>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: 'POST',
    body: body instanceof FormData ? body : JSON.stringify(body),
  })
}

export function apiPut<T = unknown>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: 'PUT',
    body: body instanceof FormData ? body : JSON.stringify(body),
  })
}

export function apiDelete<T = unknown>(path: string): Promise<T> {
  return apiFetch<T>(path, { method: 'DELETE' })
}