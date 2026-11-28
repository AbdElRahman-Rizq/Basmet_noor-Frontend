import { api } from './client'
import type { LoginResponse, User } from './types'

export const authApi = {
  /**
   * POST /api/v1/login
   * TODO(verify): endpoint does not exist yet — blocked on backend decision
   * P-32 (staff identifier: email vs mobile). Wired per spec; fails visibly
   * with the backend envelope error until implemented.
   */
  login: (identifier: string, password: string) =>
    api.post<LoginResponse>('/login', { identifier, password }),

  me: () => api.get<User>('/me'),

  // Backend serializes empty data as {} (ApiResponse::success uses (object) []).
  logout: () => api.post<Record<string, never>>('/logout'),
}
