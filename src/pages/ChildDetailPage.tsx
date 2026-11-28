import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError, childrenApi } from '../api'
import type { ChildDetail } from '../api'
import { EMPTY_VALUE, formatDate, formatDateTime, formatValue } from '../lib/format'

interface Result {
  id: string
  child: ChildDetail | null
  error: string | null
}

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 404 || err.status === 403) {
      return 'الطفل غير موجود أو لا تملك صلاحية عرضه.'
    }
    return err.message
  }
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.'
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-b border-bn-border py-3">
      <dt className="text-xs font-bold text-bn-muted">{label}</dt>
      <dd className="mt-1 break-words font-semibold text-bn-ink">{children}</dd>
    </div>
  )
}

export function ChildDetailPage() {
  const { id = '' } = useParams()
  const [result, setResult] = useState<Result | null>(null)
  const loading = result === null || result.id !== id

  useEffect(() => {
    let cancelled = false
    childrenApi
      .show(id)
      .then((child) => {
        if (!cancelled) setResult({ id, child, error: null })
      })
      .catch((err: unknown) => {
        if (!cancelled) setResult({ id, child: null, error: errorMessage(err) })
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const child = result?.child ?? null

  return (
    <div className="space-y-4">
      <Link to="/children" className="inline-block text-sm font-bold text-bn-green-dark hover:underline">
        ← العودة إلى قائمة الأطفال
      </Link>

      <div className="bn-card p-6">
        {loading && <p className="text-bn-muted">جارٍ التحميل…</p>}

        {!loading && result?.error && (
          <div
            role="alert"
            className="rounded-xl border border-bn-error/30 bg-bn-error/10 px-4 py-3 text-sm font-semibold text-bn-error"
          >
            {result.error}
          </div>
        )}

        {!loading && child && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-xl">الطفل {formatValue(child.child_code)}</h1>
              <Link to={`/cases?child_id=${encodeURIComponent(child.id)}`} className="bn-btn-primary !px-5 !py-2 text-sm">
                عرض حالات هذا الطفل
              </Link>
            </div>

            <dl className="mt-4 grid gap-x-8 md:grid-cols-2">
              <Field label="رمز الطفل">{formatValue(child.child_code)}</Field>
              <Field label="العمر">{formatValue(child.age)}</Field>
              <Field label="تاريخ تسجيل العمر">{formatDate(child.age_recorded_at)}</Field>
              <Field label="الجنسية">{formatValue(child.nationality)}</Field>
              <Field label="الحي">{formatValue(child.neighborhood)}</Field>
              <Field label="مصدر المعرفة (المعرّف)">{formatValue(child.knowledge_source_id)}</Field>
              <Field label="التحقق من الهوية">
                {child.identity_verified === true
                  ? 'موثّقة'
                  : child.identity_verified === false
                    ? 'غير موثّقة'
                    : EMPTY_VALUE}
              </Field>
              <Field label="معرّف ولي الأمر">{formatValue(child.parent_id)}</Field>
              <Field label="تاريخ الإنشاء">{formatDateTime(child.created_at)}</Field>
              <Field label="آخر تحديث">{formatDateTime(child.updated_at)}</Field>
            </dl>

            <div className="mt-4">
              <h2 className="text-base">المشكلة المبدئية</h2>
              <p className="mt-2 whitespace-pre-wrap font-semibold text-bn-ink">
                {formatValue(child.initial_problem)}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
