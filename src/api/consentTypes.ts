import { api } from './client'
import type { ConsentType } from './types'

export const consentTypesApi = {
  /** GET /api/v1/consent-types — active types only, ordered by display_order. */
  list: () => api.get<ConsentType[]>('/consent-types'),
}
