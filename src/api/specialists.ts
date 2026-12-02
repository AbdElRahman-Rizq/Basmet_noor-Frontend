import { api } from './client'
import type { Specialist } from './types'

export const specialistsApi = {
  /** GET /api/v1/specialists — eligible set only, {id, name}, not paginated. */
  list: () => api.get<Specialist[]>('/specialists'),
}
