/**
 * Typed shapes for the Laravel API envelope.
 *
 * Verified against backend source `app/Support/ApiResponse.php` and its
 * Pest tests (`error.code` assertions):
 *
 *   Success: { "success": true,  "message": "...", "data": {...}, "meta": null }
 *   Error:   { "success": false, "message": "...", "error": { "code": "...", "details": {} } }
 *
 * Known error codes observed in backend tests include: UNAUTHENTICATED,
 * FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, METHOD_NOT_ALLOWED,
 * CASE_NOT_ASSIGNED, SPECIALIST_NOT_ELIGIBLE, CASE_ALREADY_ASSIGNED.
 */

export interface ApiSuccess<T> {
  success: true
  message: string
  data: T
  meta: unknown
}

export interface ApiFailure {
  success: false
  message: string
  error: {
    code: string
    details: Record<string, unknown>
  }
}

export type ApiEnvelope<T> = ApiSuccess<T> | ApiFailure

/** Shape returned by GET /api/v1/me (MeController allow-list). */
export interface User {
  id: string
  name: string
  email: string | null
  mobile: string | null
  is_active: boolean
  last_login_at: string | null
  role: {
    id: string
    name: string
  } | null
  permissions: string[]
}

/**
 * Expected shape of POST /api/v1/login.
 * TODO(verify): the staff login endpoint does not exist yet (backend P-32).
 * `data.token` is assumed per Sanctum convention; confirm when the endpoint lands.
 */
export interface LoginResponse {
  token: string
}
