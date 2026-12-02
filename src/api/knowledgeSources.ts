import { api } from './client'
import type { KnowledgeSource } from './types'

export const knowledgeSourcesApi = {
  /** GET /api/v1/knowledge-sources — full array, no pagination (verified live). */
  list: () => api.get<KnowledgeSource[]>('/knowledge-sources'),
}
