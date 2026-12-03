import { tokenStorage } from './token'
import type { ApiEnvelope, ApiSuccess, Page, PageMeta } from './types'

const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: Record<string, unknown>

  constructor(status: number, code: string, message: string, details: Record<string, unknown> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

async function execute<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<ApiSuccess<T>> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  }

  const token = tokenStorage.get()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let payload: string | FormData | undefined
  if (body !== undefined) {
    if (body instanceof FormData) {
      // Multipart upload (workbook import preview): fetch sets the
      // Content-Type with the boundary itself, so no header is set here.
      payload = body
    } else {
      headers['Content-Type'] = 'application/json'
      payload = JSON.stringify(body)
    }
  }

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: payload,
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'تعذر الاتصال بالخادم. تحقق من اتصالك بالشبكة.')
  }

  let envelope: ApiEnvelope<T> | null = null
  try {
    envelope = (await response.json()) as ApiEnvelope<T>
  } catch {
    // Non-JSON body (e.g. HTML error page from the proxy).
  }

  if (response.status === 401) {
    // Any 401 invalidates the stored token. Redirect to /login unless we are
    // already there (e.g. a failed login attempt must keep its error message).
    tokenStorage.clear()
    if (window.location.pathname !== '/login') {
      window.location.assign('/login')
    }
  }

  if (!response.ok || envelope === null || envelope.success !== true) {
    const code = envelope && envelope.success === false ? envelope.error.code : 'UNKNOWN_ERROR'
    const message =
      envelope !== null && envelope.success === false
        ? envelope.message
        : `خطأ في الخادم (HTTP ${response.status})`
    const details =
      envelope !== null && envelope.success === false ? envelope.error.details : {}
    throw new ApiError(response.status, code, message, details)
  }

  return envelope
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const envelope = await execute<T>(method, path, body)
  return envelope.data
}

async function requestPage<T>(path: string): Promise<Page<T>> {
  const envelope = await execute<T>('GET', path)
  return { data: envelope.data, meta: (envelope.meta as PageMeta | null) ?? null }
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  /** GET that also returns the pagination `meta` of list endpoints. */
  getPage: <T>(path: string) => requestPage<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  /** POST a multipart FormData body (workbook import preview). */
  postForm: <T>(path: string, form: FormData) => request<T>('POST', path, form),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
}
