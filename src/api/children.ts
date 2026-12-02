import { api } from './client'
import type { Child, ChildDetail, CreateChildRequest, UpdateChildRequest } from './types'

export const childrenApi = {
  /** GET /api/v1/children?page=N — paginated (meta verified live). */
  list: (page: number) => api.getPage<Child[]>(`/children?page=${page}`),

  /** GET /api/v1/children/{id} */
  show: (id: string) => api.get<ChildDetail>(`/children/${encodeURIComponent(id)}`),

  /**
   * POST /api/v1/children — register a child (201). Requires
   * `children.create`. See `CreateChildRequest` for the exact contract:
   * names are request-only, `consents` must cover every required type.
   */
  create: (body: CreateChildRequest) => api.post<ChildDetail>('/children', body),

  /**
   * PATCH /api/v1/children/{child} — D-064: only age, nationality and
   * neighborhood may be sent. Requires `children.update`.
   */
  update: (id: string, body: UpdateChildRequest) =>
    api.patch<ChildDetail>(`/children/${encodeURIComponent(id)}`, body),
}
