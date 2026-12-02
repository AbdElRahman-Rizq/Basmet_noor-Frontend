import { useEffect, useState } from 'react'
import { knowledgeSourcesApi } from '../api'
import type { KnowledgeSource } from '../api'

interface KnowledgeSourcesState {
  sources: KnowledgeSource[]
  loaded: boolean
  /** True when the list could not be loaded (e.g. 403 without permission). */
  failed: boolean
}

/** Loads GET /knowledge-sources once. Failure is non-fatal: callers fall back to "—". */
export function useKnowledgeSources(): KnowledgeSourcesState {
  const [state, setState] = useState<KnowledgeSourcesState>({ sources: [], loaded: false, failed: false })

  useEffect(() => {
    let cancelled = false
    knowledgeSourcesApi
      .list()
      .then((sources) => {
        if (!cancelled) setState({ sources, loaded: true, failed: false })
      })
      .catch(() => {
        if (!cancelled) setState({ sources: [], loaded: true, failed: true })
      })
    return () => {
      cancelled = true
    }
  }, [])

  return state
}
