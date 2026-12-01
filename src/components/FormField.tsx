import { cloneElement, useId } from 'react'
import type { ReactElement } from 'react'

interface FormFieldControlProps {
  id?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

interface FormFieldProps {
  label: string
  /** Optional helper text shown under the control. */
  hint?: string
  /** Field-level validation message, usually from a 422 response. */
  error?: string | null
  /** Exactly one form control (input/select/textarea). */
  children: ReactElement<FormFieldControlProps>
}

/**
 * Shared label + hint + error wrapper for a single form control.
 *
 * The control keeps its own props; the wrapper only guarantees the id used by
 * the label and wires `aria-invalid` / `aria-describedby` to the messages.
 */
export function FormField({ label, hint, error, children }: FormFieldProps) {
  const baseId = useId()
  const controlId = children.props.id ?? baseId
  const hintId = hint ? `${baseId}-hint` : undefined
  const errorId = error ? `${baseId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  const control = cloneElement(children, {
    id: controlId,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
  })

  return (
    <div>
      <label htmlFor={controlId} className="mb-1 block text-sm font-bold text-bn-dark">
        {label}
      </label>
      {control}
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-bn-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-sm font-semibold text-bn-error">
          {error}
        </p>
      )}
    </div>
  )
}
