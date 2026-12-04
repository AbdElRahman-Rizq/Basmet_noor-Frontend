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
 * Shape of POST /api/v1/login → `data`.
 * VERIFIED LIVE against LoginController: returns { token } only.
 * PROVISIONAL pending backend decision P-32 (identifier may change).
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

/**
 * Specialist picker item (ListSpecialistsController).
 * GET /specialists returns the eligible set only, as {id, name} — the id is
 * used for filters/assignment only and must never be shown in the UI.
 */
export interface Specialist {
  id: string
  name: string
}

/** GET /children/{id}: list payload + the fields below. FROM CODE — unverified. */
export interface ChildDetail extends Child {
  age_recorded_at: string | null
  initial_problem: string | null
  parent_id: string | null
  updated_at: string
}

/**
 * Knowledge source (FormatsKnowledgeSource::knowledgeSourcePayload).
 * VERIFIED LIVE on GET /knowledge-sources: full array, no pagination.
 */
export interface KnowledgeSource {
  id: string
  name: string
  is_active: boolean
  created_at: string
  updated_at: string
}

/**
 * Consent type (GET /consent-types). The id is used as the select value
 * only and must never be shown in the UI. `version` and `text` are owned by
 * the backend (Batch 10, D-069): the server resolves them for direct create,
 * and the import endpoints still require them to be sent (D-073) — the UI
 * pre-fills them from this endpoint instead of asking staff to type them.
 */
export interface ConsentType {
  id: string
  name: string
  description: string | null
  is_required: boolean
  display_order: number
  is_active: boolean
  version: string
  text: string
  created_at: string
  updated_at: string
}

/**
 * One consent entry of POST /children (RegisterChildRequest).
 * The backend owns version and text: the client sends the type id only
 * (plus an optional accepted_at); version/text sent by the client are
 * rejected with 422.
 */
export interface ConsentInput {
  consent_type_id: string
  accepted_at?: string
}

/**
 * One consent entry of the workbook import preview/confirm requests.
 * Unlike direct create, the import request rules still require
 * `consent_version` / `consent_text_snapshot` to be sent (D-073) — the
 * server discards them and stores its own resolved values. The UI
 * pre-fills them from GET /consent-types; staff never types them.
 */
export interface ImportConsentInput {
  consent_type_id: string
  consent_version: string
  consent_text_snapshot: string
  accepted_at?: string
}

/**
 * POST /children body (RegisterChildRequest, verified from backend code).
 * `child_name` / `parent_name` are request-only: used to derive `child_code`,
 * never stored or returned. `parent_id` may be omitted (D-057).
 * `consents` must contain exactly the backend's required consent types —
 * the backend rejects missing, duplicate or extra types.
 */
export interface CreateChildRequest {
  child_name: string
  parent_name: string
  age: number
  nationality: string
  neighborhood: string
  initial_problem: string
  parent_id?: string | null
  age_recorded_at?: string
  knowledge_source_id?: string | null
  consents: ConsentInput[]
}

/**
 * PATCH /children/{child} body (UpdateChildRequest, D-064).
 * Only these three fields may be sent; everything else is rejected.
 */
export interface UpdateChildRequest {
  age?: number
  nationality?: string
  neighborhood?: string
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

/**
 * Workbook import preview (POST /imports/preview → `data`).
 * From backend code `app/Import/ImportPreview.php` + `ImportPreviewRow.php`:
 * the response is value-free — sheet names, row numbers, field keys, neutral
 * error codes and eligibility only. No cell values or names are ever returned.
 */
export interface ImportPreviewRowError {
  field: string
  code: string
  message: string
}

export interface ImportPreviewRow {
  sheet_key: string
  sheet: string
  row: number
  kind: 'registration' | 'appointment'
  eligible: boolean
  fields: string[]
  errors: ImportPreviewRowError[]
}

export interface ImportPreviewSummary {
  total_rows: number
  eligible_rows: number
  ineligible_rows: number
}

export interface ImportPreview {
  token: string
  expires_at: string
  workbook: {
    contains_macros: boolean
    sheets: Record<string, string>
  }
  summary: ImportPreviewSummary
  rows: ImportPreviewRow[]
  unsupported_fields: Record<string, string[]>
  unmapped_columns: Record<string, string[]>
  notices: string[]
}

/**
 * Transient per-row names for a registration row (D-056). The workbook has
 * no parent-name column, so staff supply both names in English for code
 * generation only; they are never stored, logged or returned, and must be
 * re-supplied at confirmation.
 */
export interface ImportRegistrationName {
  row: number
  child_name: string
  parent_name: string
}

/**
 * Workbook import result (POST /imports/{token}/confirm → `data`, 201).
 * From backend code `app/Import/ImportResult.php`. Child codes are NOT
 * returned — created children are found in the children list.
 */
export interface ImportResultRow {
  sheet: string
  row: number
  kind: string
  status: string
}

export interface ImportResult {
  import_id: string
  summary: {
    children_created: number
    appointments_created: number
    consent_records: number
    rows_imported: number
  }
  rows: ImportResultRow[]
}
