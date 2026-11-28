import { api } from './client'
import type { Branch } from './types'

export const branchesApi = {
  /** GET /api/v1/branches — not paginated (meta: null); needs `branches.view`. */
  list: () => api.get<Branch[]>('/branches'),
}
