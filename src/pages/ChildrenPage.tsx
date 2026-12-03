import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError, childrenApi } from '../api'
import type { Child, PageMeta } from '../api'
import { useAuth } from '../auth/AuthContext'
import { apiErrorMessage } from '../lib/displayText'
import { EMPTY_VALUE, formatDate, formatValue } from '../lib/format'

interface Result {
  page: number
  rows: Child[]
  meta: PageMeta | null
  error: string | null
}

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 403) return 'لا تملك صلاحية عرض قائمة الأطفال.'
    return apiErrorMessage(err)
  }
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.'
}

export function ChildrenPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const canCreate = user?.permissions.includes('children.create') ?? false
  const [searchParams, setSearchParams] = useSearchParams()
  const parsed = Number.parseInt(searchParams.get('page') ?? '1', 10)
  const page = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1

  const [result, setResult] = useState<Result | null>(null)
  const loading = result === null || result.page !== page

  useEffect(() => {
    let cancelled = false
    childrenApi
      .list(page)
      .then(({ data, meta }) => {
        if (!cancelled) setResult({ page, rows: data, meta, error: null })
      })
      .catch((err: unknown) => {
        if (!cancelled) setResult({ page, rows: [], meta: null, error: errorMessage(err) })
      })
    return () => {
      cancelled = true
    }
  }, [page])

  function goToPage(next: number) {
    setSearchParams(next === 1 ? {} : { page: String(next) })
  }

  const meta = result?.meta ?? null
  const rows = result?.rows ?? []

  return (
    <div className="bn-card p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl">الأطفال</h1>
        <div className="flex items-center gap-4">
          {meta && !loading && (
            <span className="text-sm font-semibold text-bn-muted">الإجمالي: {meta.total}</span>
          )}
          {canCreate && (
            <>
              <button type="button" className="bn-btn-secondary !px-5 !py-2 text-sm" onClick={() => navigate('/children/import')}>
                استيراد من ملف
              </button>
              <button type="button" className="bn-btn-primary !px-5 !py-2 text-sm" onClick={() => navigate('/children/new')}>
                تسجيل طفل جديد
              </button>
            </>
          )}
        </div>
      </div>

      {loading && <p className="mt-6 text-bn-muted">جارٍ التحميل…</p>}

      {!loading && result?.error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-bn-error/30 bg-bn-error/10 px-4 py-3 text-sm font-semibold text-bn-error"
        >
          {result.error}
        </div>
      )}

      {!loading && !result?.error && rows.length === 0 && (
        <p className="mt-6 text-bn-muted">لا يوجد أطفال لعرضهم.</p>
      )}

      {!loading && !result?.error && rows.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-bn-border text-start text-bn-muted">
                <th className="px-3 py-2 text-start font-bold">رمز الطفل</th>
                <th className="px-3 py-2 text-start font-bold">العمر</th>
                <th className="px-3 py-2 text-start font-bold">الجنسية</th>
                <th className="px-3 py-2 text-start font-bold">الحي</th>
                <th className="px-3 py-2 text-start font-bold">التحقق من الهوية</th>
                <th className="px-3 py-2 text-start font-bold">تاريخ التسجيل</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((child) => (
                <tr
                  key={child.id}
                  onClick={() => navigate(`/children/${child.id}`)}
                  className="cursor-pointer border-b border-bn-border transition hover:bg-bn-cream"
                >
                  <td className="px-3 py-3 font-bold text-bn-green-dark">
                    <Link
                      to={`/children/${child.id}`}
                      onClick={(e) => e.stopPropagation()}
                      dir="ltr"
                      className="inline-block hover:underline"
                    >
                      {formatValue(child.child_code)}
                    </Link>
                  </td>
                  <td className="px-3 py-3">{formatValue(child.age)}</td>
                  <td className="px-3 py-3">{formatValue(child.nationality)}</td>
                  <td className="px-3 py-3">{formatValue(child.neighborhood)}</td>
                  <td className="px-3 py-3">
                    {child.identity_verified === true ? (
                      <span className="rounded-lg bg-bn-green-tint px-2 py-0.5 text-xs font-bold text-bn-green-dark">
                        موثّقة
                      </span>
                    ) : child.identity_verified === false ? (
                      <span className="rounded-lg bg-bn-warning/15 px-2 py-0.5 text-xs font-bold text-bn-ink">
                        غير موثّقة
                      </span>
                    ) : (
                      EMPTY_VALUE
                    )}
                  </td>
                  <td className="px-3 py-3">{formatDate(child.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta && !loading && !result?.error && (
        <div className="mt-6 flex items-center justify-between gap-4">
          <button
            type="button"
            className="bn-btn-secondary !px-5 !py-2 text-sm"
            disabled={meta.current_page <= 1}
            onClick={() => goToPage(meta.current_page - 1)}
          >
            السابق
          </button>
          <span className="text-sm font-semibold text-bn-muted">
            صفحة {meta.current_page} من {meta.last_page}
          </span>
          <button
            type="button"
            className="bn-btn-secondary !px-5 !py-2 text-sm"
            disabled={meta.current_page >= meta.last_page}
            onClick={() => goToPage(meta.current_page + 1)}
          >
            التالي
          </button>
        </div>
      )}
    </div>
  )
}
