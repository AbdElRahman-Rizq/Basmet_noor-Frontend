import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError, buildCasesQuery, casesApi } from '../api'
import type { Branch, CaseFile, CaseFilters, PageMeta, Specialist } from '../api'
import { apiErrorMessage, caseStatusLabel } from '../lib/displayText'
import { EMPTY_VALUE, formatDateTime } from '../lib/format'
import { useBranches } from '../lib/useBranches'
import { useSpecialists } from '../lib/useSpecialists'

interface Result {
  query: string
  rows: CaseFile[]
  meta: PageMeta | null
  error: string | null
}

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 403) return 'لا تملك صلاحية عرض الحالات.'
    if (err.code === 'VALIDATION_ERROR') {
      return 'قيمة أحد الفلاتر غير صالحة.'
    }
    return apiErrorMessage(err)
  }
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.'
}

interface FilterFormProps {
  initial: CaseFilters
  branches: Branch[]
  branchesLoaded: boolean
  branchesFailed: boolean
  specialists: Specialist[]
  specialistsLoaded: boolean
  specialistsFailed: boolean
  onApply: (filters: CaseFilters) => void
  onReset: () => void
}

function FilterForm({
  initial,
  branches,
  branchesLoaded,
  branchesFailed,
  specialists,
  specialistsLoaded,
  specialistsFailed,
  onApply,
  onReset,
}: FilterFormProps) {
  const [draft, setDraft] = useState<CaseFilters>(initial)

  function submit(e: FormEvent) {
    e.preventDefault()
    onApply({
      child_id: draft.child_id.trim(),
      branch_id: draft.branch_id.trim(),
      specialist_id: draft.specialist_id.trim(),
      unassigned: draft.unassigned,
    })
  }

  // Names are shown, never system ids: branch and specialist are picked from
  // name lists. The child filter has no input — it is set only by navigating
  // from a child's page, and the id stays in the URL, never on screen.
  const useBranchSelect = branchesLoaded && !branchesFailed && branches.length > 0
  const useSpecialistSelect = specialistsLoaded && !specialistsFailed && specialists.length > 0

  return (
    <form onSubmit={submit} className="mt-6 grid gap-4 md:grid-cols-2">
      <div>
        <label htmlFor="f-branch" className="mb-1 block text-sm font-bold text-bn-dark">
          الفرع
        </label>
        {useBranchSelect ? (
          <select
            id="f-branch"
            className="bn-input"
            value={draft.branch_id}
            onChange={(e) => setDraft({ ...draft, branch_id: e.target.value })}
          >
            <option value="">الكل</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        ) : (
          <p className="py-2 text-sm text-bn-muted">
            {branchesFailed
              ? 'تعذّر تحميل قائمة الفروع (قد تحتاج صلاحية عرض الفروع).'
              : 'جارٍ تحميل قائمة الفروع…'}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="f-specialist" className="mb-1 block text-sm font-bold text-bn-dark">
          الأخصائي
        </label>
        {useSpecialistSelect ? (
          <select
            id="f-specialist"
            className="bn-input"
            value={draft.specialist_id}
            onChange={(e) => setDraft({ ...draft, specialist_id: e.target.value })}
          >
            <option value="">الكل</option>
            {specialists.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        ) : (
          <p className="py-2 text-sm text-bn-muted">
            {specialistsFailed ? 'تعذّر تحميل قائمة الأخصائيين.' : 'جارٍ تحميل قائمة الأخصائيين…'}
          </p>
        )}
      </div>

      <div className="flex items-end">
        <label className="flex items-center gap-2 pb-3 text-sm font-bold text-bn-dark">
          <input
            type="checkbox"
            checked={draft.unassigned}
            onChange={(e) => setDraft({ ...draft, unassigned: e.target.checked })}
          />
          الحالات غير المُسندة فقط
        </label>
      </div>

      <div className="flex gap-3 md:col-span-2">
        <button type="submit" className="bn-btn-primary !px-5 !py-2 text-sm">
          تطبيق الفلاتر
        </button>
        <button type="button" className="bn-btn-secondary !px-5 !py-2 text-sm" onClick={onReset}>
          إعادة الضبط
        </button>
      </div>
    </form>
  )
}

export function CasesPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { branches, loaded, failed } = useBranches()
  const { specialists, loaded: specialistsLoaded, failed: specialistsFailed } = useSpecialists()

  const parsed = Number.parseInt(searchParams.get('page') ?? '1', 10)
  const page = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1

  const filters: CaseFilters = {
    child_id: searchParams.get('child_id') ?? '',
    branch_id: searchParams.get('branch_id') ?? '',
    specialist_id: searchParams.get('specialist_id') ?? '',
    unassigned: searchParams.get('unassigned') === 'true',
  }
  const query = buildCasesQuery(page, filters)
  const filterKey = buildCasesQuery(1, filters)

  const [result, setResult] = useState<Result | null>(null)
  const loading = result === null || result.query !== query

  useEffect(() => {
    let cancelled = false
    casesApi
      .list(query)
      .then(({ data, meta }) => {
        if (!cancelled) setResult({ query, rows: data, meta, error: null })
      })
      .catch((err: unknown) => {
        if (!cancelled) setResult({ query, rows: [], meta: null, error: errorMessage(err) })
      })
    return () => {
      cancelled = true
    }
  }, [query])

  function toParams(next: CaseFilters, nextPage: number): URLSearchParams {
    const params = new URLSearchParams()
    if (next.child_id) params.set('child_id', next.child_id)
    if (next.branch_id) params.set('branch_id', next.branch_id)
    if (next.specialist_id) params.set('specialist_id', next.specialist_id)
    if (next.unassigned) params.set('unassigned', 'true')
    if (nextPage > 1) params.set('page', String(nextPage))
    return params
  }

  const branchNames = new Map(branches.map((b) => [b.id, b.name]))
  const specialistNames = new Map(specialists.map((s) => [s.id, s.name]))
  const meta = result?.meta ?? null
  const rows = result?.rows ?? []

  return (
    <div className="bn-card p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl">الحالات</h1>
        {meta && !loading && (
          <span className="text-sm font-semibold text-bn-muted">الإجمالي: {meta.total}</span>
        )}
      </div>

      <FilterForm
        key={filterKey}
        initial={filters}
        branches={branches}
        branchesLoaded={loaded}
        branchesFailed={failed}
        specialists={specialists}
        specialistsLoaded={specialistsLoaded}
        specialistsFailed={specialistsFailed}
        onApply={(next) => setSearchParams(toParams(next, 1))}
        onReset={() => setSearchParams({})}
      />

      {filters.child_id !== '' && (
        <p className="mt-4 rounded-xl bg-bn-green-tint px-4 py-2 text-sm font-semibold text-bn-green-dark">
          يتم عرض حالات طفل واحد — لإلغاء هذا الفلتر اضغط "إعادة الضبط".
        </p>
      )}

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
        <p className="mt-6 text-bn-muted">لا توجد حالات مطابقة.</p>
      )}

      {!loading && !result?.error && rows.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-bn-border text-bn-muted">
                <th className="px-3 py-2 text-start font-bold">الطفل</th>
                <th className="px-3 py-2 text-start font-bold">الفرع</th>
                <th className="px-3 py-2 text-start font-bold">الأخصائي</th>
                <th className="px-3 py-2 text-start font-bold">الحالة</th>
                <th className="px-3 py-2 text-start font-bold">تاريخ الإسناد</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => navigate(`/cases/${c.id}`)}
                  className="cursor-pointer border-b border-bn-border transition hover:bg-bn-cream"
                >
                  <td className="px-3 py-3 font-bold text-bn-green-dark">
                    <Link
                      to={`/children/${c.child_id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="hover:underline"
                    >
                      عرض الطفل
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    {c.branch_id ? (branchNames.get(c.branch_id) ?? EMPTY_VALUE) : EMPTY_VALUE}
                  </td>
                  <td className="px-3 py-3">
                    {c.specialist_id
                      ? (specialistNames.get(c.specialist_id) ?? EMPTY_VALUE)
                      : 'غير مُسندة'}
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded-lg bg-bn-green-tint px-2 py-0.5 text-xs font-bold text-bn-green-dark">
                      {caseStatusLabel(c.status)}
                    </span>
                  </td>
                  <td className="px-3 py-3">{formatDateTime(c.assigned_at)}</td>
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
            onClick={() => setSearchParams(toParams(filters, meta.current_page - 1))}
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
            onClick={() => setSearchParams(toParams(filters, meta.current_page + 1))}
          >
            التالي
          </button>
        </div>
      )}
    </div>
  )
}
