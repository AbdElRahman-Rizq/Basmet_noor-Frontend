import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api'
import { useAuth } from '../auth/AuthContext'
import { FormError } from '../components/FormError'
import { FormField } from '../components/FormField'
import { Logo } from '../components/Logo'
import { fieldErrorsFromApiError } from '../lib/apiErrors'
import type { FieldErrors } from '../lib/apiErrors'

export function LoginPage() {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    setFieldErrors({})
    setSubmitting(true)
    try {
      await login(email.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        const errors = fieldErrorsFromApiError(err)
        setFieldErrors(errors)
        // 422 with field details → show them under the inputs; everything else
        // keeps the existing single-banner behaviour.
        if (Object.keys(errors).length === 0) {
          setFormError(err.message)
        }
      } else {
        setFormError('حدث خطأ غير متوقع. حاول مرة أخرى.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-bn-cream p-4">
      <div className="bn-card w-full max-w-md p-8">
        <div className="flex justify-center">
          <Logo className="h-16 w-auto" />
        </div>
        <h1 className="mt-4 text-center text-2xl">تسجيل الدخول</h1>
        <p className="mt-1 text-center text-sm text-bn-muted">الدخول إلى لوحة إدارة بصمة نور</p>

        <FormError message={formError} />

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <FormField label="البريد الإلكتروني" error={fieldErrors.email}>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bn-input"
            />
          </FormField>
          <FormField label="كلمة المرور" error={fieldErrors.password}>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bn-input"
            />
          </FormField>
          <button type="submit" disabled={submitting} className="bn-btn-primary w-full">
            {submitting ? 'جارٍ تسجيل الدخول…' : 'تسجيل الدخول'}
          </button>
        </form>
      </div>
    </main>
  )
}
