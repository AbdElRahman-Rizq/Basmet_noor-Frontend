import { ApiError } from '../api/client'

export type FieldErrors = Record<string, string>

/**
 * Extracts `Record<field, firstMessage>` from a 422 VALIDATION_ERROR.
 *
 * Real shape (verified in ApiExceptionRenderer + Laravel ValidationException):
 * `details` is `Record<string, string[]>`, e.g.
 * `{ email: ["The email field must be a valid email address."] }`.
 * Anything that is not a 422 VALIDATION_ERROR, and any unexpected value shape,
 * yields an empty object instead of throwing.
 */
export function fieldErrorsFromApiError(error: unknown): FieldErrors {
  if (!(error instanceof ApiError)) return {}
  if (error.status !== 422 || error.code !== 'VALIDATION_ERROR') return {}

  const result: FieldErrors = {}

  for (const [field, value] of Object.entries(error.details)) {
    const message = firstMessage(value)
    if (message !== null) {
      result[field] = message
    }
  }

  return result
}

/**
 * Defensive reader for one `details` value: string, string[], or nested
 * arrays/objects (some validation errors can be nested). Returns the first
 * non-empty string, else null.
 */
function firstMessage(value: unknown): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed === '' ? null : trimmed
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const message = firstMessage(item)
      if (message !== null) return message
    }
    return null
  }

  if (value !== null && typeof value === 'object') {
    for (const item of Object.values(value)) {
      const message = firstMessage(item)
      if (message !== null) return message
    }
  }

  return null
}
