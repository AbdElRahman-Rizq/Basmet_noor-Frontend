import { api } from './client'
import type { CaseFile } from './types'

/** Allowed filters of GET /cases (ListCasesRequest). Empty string = not applied. */
export interface CaseFilters {
  child_id: string
  branch_id: string
  specialist_id: string
  unassigned: boolean
}

export const EMPTY_CASE_FILTERS: CaseFilters = {
  child_id: '',
  branch_id: '',
  specialist_id: '',
  unassigned: false,
}

/**
 * Builds the query string of GET /cases. The backend rejects unknown keys,
 * and `unassigned` accepts the literal value `true` only (verified live:
 * `unassigned=1` fails validation).
 */
export function buildCasesQuery(page: number, filters: CaseFilters): string {
  const params = new URLSearchParams()
  if (filters.child_id) params.set('child_id', filters.child_id)
  if (filters.branch_id) params.set('branch_id', filters.branch_id)
  if (filters.specialist_id) params.set('specialist_id', filters.specialist_id)
  if (filters.unassigned) params.set('unassigned', 'true')
  params.set('page', String(page))
  return params.toString()
}

export const casesApi = {
  /** GET /api/v1/cases?<query> — paginated (meta verified live). */
  list: (query: string) => api.getPage<CaseFile[]>(`/cases?${query}`),

  /** GET /api/v1/cases/{id} — the backend answers 404 (not 403) on denial. */
  show: (id: string) => api.get<CaseFile>(`/cases/${encodeURIComponent(id)}`),
}
