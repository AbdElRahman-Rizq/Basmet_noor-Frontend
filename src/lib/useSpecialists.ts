import { useEffect, useState } from 'react'
import { specialistsApi } from '../api'
import type { Specialist } from '../api'

interface SpecialistsState {
  specialists: Specialist[]
  loaded: boolean
  /** True when the list could not be loaded (e.g. 403 without permission). */
  failed: boolean
}

/** Loads GET /specialists once. Failure is non-fatal: callers fall back to "—". */
export function useSpecialists(): SpecialistsState {
  const [state, setState] = useState<SpecialistsState>({ specialists: [], loaded: false, failed: false })

  useEffect(() => {
    let cancelled = false
    specialistsApi
      .list()
      .then((specialists) => {
        if (!cancelled) setState({ specialists, loaded: true, failed: false })
      })
      .catch(() => {
        if (!cancelled) setState({ specialists: [], loaded: true, failed: true })
      })
    return () => {
      cancelled = true
    }
  }, [])

  return state
}
