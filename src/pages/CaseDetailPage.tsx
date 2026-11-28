import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError, casesApi } from '../api'
import type { CaseFile } from '../api'
import { Field } from '../components/Field'
import { formatDateTime, formatValue } from '../lib/format'
import { useBranches } from '../lib/useBranches'

interface Result {
  id: string
  caseFile: CaseFile | null
  error: string | null
}

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    // The backend answers 404 (not 403) when access is denied.
    if (err.status === 404 || err.status === 403) {
      return 'الحالة غير موجودة أو لا تملك صلاحية عرضها.'
    }
    return err.message
  }
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.'
}

function Id({ value }: { value: string | null }) {
  if (!value) return <>{formatValue(value)}</>
  return (
    <span dir="ltr" className="break-all text-sm">
      {value}
    </span>
  )
}

export function CaseDetailPage() {
  const { id = '' } = useParams()
  const { branches } = useBranches()
  const [result, setResult] = useState<Result | null>(null)
  const loading = result === null || result.id !== id

  useEffect(() => {
    let cancelled = false
    casesApi
      .show(id)
      .then((caseFile) => {
        if (!cancelled) setResult({ id, caseFile, error: null })
      })
      .catch((err: unknown) => {
        if (!cancelled) setResult({ id, caseFile: null, error: errorMessage(err) })
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const caseFile = result?.caseFile ?? null
  const branchName = caseFile?.branch_id
    ? branches.find((b) => b.id === caseFile.branch_id)?.name
    : undefined

  return (
    <div className="space-y-4">
      <Link to="/cases" className="inline-block text-sm font-bold text-bn-green-dark hover:underline">
        ← العودة إلى قائمة الحالات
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

        {!loading && caseFile && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-xl">تفاصيل الحالة</h1>
              <span className="rounded-lg bg-bn-green-tint px-3 py-1 text-sm font-bold text-bn-green-dark">
                {formatValue(caseFile.status)}
              </span>
            </div>

            <dl className="mt-4 grid gap-x-8 md:grid-cols-2">
              <Field label="معرّف الحالة">
                <Id value={caseFile.id} />
              </Field>
              <Field label="الطفل">
                <Link
                  to={`/children/${caseFile.child_id}`}
                  className="text-bn-green-dark hover:underline"
                >
                  <Id value={caseFile.child_id} />
                </Link>
              </Field>
              <Field label="الفرع">
                {branchName ? (
                  <>
                    {branchName}
                    <span className="ms-2 text-xs text-bn-muted">
                      (<Id value={caseFile.branch_id} />)
                    </span>
                  </>
                ) : (
                  <Id value={caseFile.branch_id} />
                )}
              </Field>
              <Field label="الأخصائي">
                <Id value={caseFile.specialist_id} />
              </Field>
              <Field label="الحالة">{formatValue(caseFile.status)}</Field>
              <Field label="تاريخ الإسناد">{formatDateTime(caseFile.assigned_at)}</Field>
              <Field label="أُسندت بواسطة (معرّف المستخدم)">
                <Id value={caseFile.assigned_by_user_id} />
              </Field>
              <Field label="تاريخ الإنشاء">{formatDateTime(caseFile.created_at)}</Field>
              <Field label="آخر تحديث">{formatDateTime(caseFile.updated_at)}</Field>
            </dl>
          </>
        )}
      </div>
    </div>
  )
}
