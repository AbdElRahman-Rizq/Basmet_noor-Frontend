import { api } from './client'
import type { Child, ChildDetail } from './types'

export const childrenApi = {
  /** GET /api/v1/children?page=N — paginated (meta verified live). */
  list: (page: number) => api.getPage<Child[]>(`/children?page=${page}`),

  /** GET /api/v1/children/{id} */
  show: (id: string) => api.get<ChildDetail>(`/children/${encodeURIComponent(id)}`),
}
