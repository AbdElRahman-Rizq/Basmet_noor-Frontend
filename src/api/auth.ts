import { api } from './client'
import type { LoginResponse, User } from './types'

export const authApi = {
  /**
   * POST /api/v1/login
   * VERIFIED LIVE: body is { email, password } (email format enforced,
   * lowercased server-side). Success returns data.token (Sanctum PAT,
   * token name "admin-ui"). PROVISIONAL pending backend decision P-32 —
   * the identifier may change to mobile or both.
   * Failure: 401 INVALID_CREDENTIALS (generic), 422 VALIDATION_ERROR,
   * rate-limited via throttle:login.
   */
  login: (email: string, password: string) =>
    api.post<LoginResponse>('/login', { email, password }),

  me: () => api.get<User>('/me'),

  // Backend serializes empty data as {} (ApiResponse::success uses (object) []).
  logout: () => api.post<Record<string, never>>('/logout'),
}
