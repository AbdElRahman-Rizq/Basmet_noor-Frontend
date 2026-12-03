import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api'
import { useAuth } from '../auth/AuthContext'
import { Logo } from '../components/Logo'
import { apiErrorMessage } from '../lib/displayText'

export function LoginPage() {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    // The form is noValidate: native browser bubbles would follow the
    // browser's language, so empty fields get an Arabic message here.
    if (email.trim() === '' || password === '') {
      setError('البريد الإلكتروني وكلمة المرور مطلوبان.')
      return
    }
    setSubmitting(true)
    try {
      await login(email.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        setError(apiErrorMessage(err))
      } else {
        setError('حدث خطأ غير متوقع. حاول مرة أخرى.')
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

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-bn-error/30 bg-bn-error/10 px-4 py-3 text-sm font-semibold text-bn-error"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-bold text-bn-dark">
              البريد الإلكتروني
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bn-input"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-bold text-bn-dark">
              كلمة المرور
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bn-input"
            />
          </div>
          <button type="submit" disabled={submitting} className="bn-btn-primary w-full">
            {submitting ? 'جارٍ تسجيل الدخول…' : 'تسجيل الدخول'}
          </button>
        </form>
      </div>
    </main>
  )
}
