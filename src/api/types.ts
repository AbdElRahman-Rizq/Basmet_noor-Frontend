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

/**
 * Pagination meta of list endpoints.
 * VERIFIED LIVE (GET /children and /cases, empty lists):
 *   { current_page, last_page, per_page, total }
 * `data` is the array itself (not `data.data`). per_page default 15, max 50.
 */
export interface PageMeta {
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export interface Page<T> {
  data: T
  meta: PageMeta | null
}

/**
 * Child list item (FormatsChildListing::childListPayload).
 * FROM BACKEND CODE — not yet verified against real rows (database had 0 children).
 * Children have no branch_id and no names (D-007).
 */
export interface Child {
  id: string
  child_code: string
  age: number | null
  nationality: string | null
  neighborhood: string | null
  knowledge_source_id: string | number | null
  identity_verified: boolean
  created_at: string
}

/** GET /children/{id}: list payload + the fields below. FROM CODE — unverified. */
export interface ChildDetail extends Child {
  age_recorded_at: string | null
  initial_problem: string | null
  parent_id: string | null
  updated_at: string
}

/**
 * Case payload (FormatsCaseFile::caseFilePayload) — same for list and detail.
 * FROM BACKEND CODE — not yet verified against real rows (database had 0 cases).
 * `status` is shown as returned; its possible values are not yet known.
 */
export interface CaseFile {
  id: string
  child_id: string
  branch_id: string | null
  specialist_id: string | null
  assigned_at: string | null
  assigned_by_user_id: string | null
  status: string
  created_at: string
  updated_at: string
}

/**
 * Branch (FormatsBranch). VERIFIED LIVE on GET /branches (meta: null, no pagination).
 * Requires the `branches.view` permission.
 */
export interface Branch {
  id: string
  name: string
  is_active: boolean
  created_at: string
  updated_at: string
}
