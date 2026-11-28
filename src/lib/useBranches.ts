import { useEffect, useState } from 'react'
import { branchesApi } from '../api'
import type { Branch } from '../api'

interface BranchesState {
  branches: Branch[]
  loaded: boolean
  /** True when the list could not be loaded (e.g. 403 without `branches.view`). */
  failed: boolean
}

/** Loads GET /branches once. Failure is non-fatal: callers fall back to raw IDs. */
export function useBranches(): BranchesState {
  const [state, setState] = useState<BranchesState>({ branches: [], loaded: false, failed: false })

  useEffect(() => {
    let cancelled = false
    branchesApi
      .list()
      .then((branches) => {
        if (!cancelled) setState({ branches, loaded: true, failed: false })
      })
      .catch(() => {
        if (!cancelled) setState({ branches: [], loaded: true, failed: true })
      })
    return () => {
      cancelled = true
    }
  }, [])

  return state
}
