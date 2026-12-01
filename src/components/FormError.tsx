interface FormErrorProps {
  message: string | null
}

/**
 * Form-level error banner for failures that are not tied to a single field
 * (401, network errors, or 422 responses without field details).
 */
export function FormError({ message }: FormErrorProps) {
  if (!message) return null

  return (
    <div
      role="alert"
      className="mt-6 rounded-xl border border-bn-error/30 bg-bn-error/10 px-4 py-3 text-sm font-semibold text-bn-error"
    >
      {message}
    </div>
  )
}
