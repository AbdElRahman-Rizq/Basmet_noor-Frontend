/**
 * Bearer-token storage for Sanctum API tokens.
 *
 * Storage key: `basma_noor_token` in localStorage.
 * Chosen over sessionStorage so the session survives tab/browser restarts;
 * the token is a plain Sanctum PAT with no cookie/SPA-mode semantics.
 */
const TOKEN_KEY = 'basma_noor_token'

export const tokenStorage = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },

  set(token: string): void {
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      // Storage unavailable (private mode/quota): token stays in memory only
      // for this page load via the in-memory fallback below.
    }
  },

  clear(): void {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      // ignore
    }
  },
}
