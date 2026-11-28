import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError, buildCasesQuery, casesApi } from '../api'
import type { Branch, CaseFile, CaseFilters, PageMeta } from '../api'
import { formatDateTime, formatValue } from '../lib/format'
import { useBranches } from '../lib/useBranches'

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
      return 'قيمة أحد الفلاتر غير صالحة. تأكد أن المعرّفات بصيغة UUID صحيحة.'
    }
    return err.message
  }
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.'
}

function IdText({ value }: { value: string | null }) {
  if (!value) return <>{formatValue(value)}</>
  return (
    <span dir="ltr" className="break-all text-xs">
      {value}
    </span>
  )
}

interface FilterFormProps {
  initial: CaseFilters
  branches: Branch[]
  branchesLoaded: boolean
  branchesFailed: boolean
  onApply: (filters: CaseFilters) => void
  onReset: () => void
}

function FilterForm({ initial, branches, branchesLoaded, branchesFailed, onApply, onReset }: FilterFormProps) {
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

  const useSelect = branchesLoaded && !branchesFailed && branches.length > 0
  const unknownBranch =
    useSelect && draft.branch_id !== '' && !branches.some((b) => b.id === draft.branch_id)

  return (
    <form onSubmit={submit} className="mt-6 grid gap-4 md:grid-cols-2">
      <div>
        <label htmlFor="f-child" className="mb-1 block text-sm font-bold text-bn-dark">
          معرّف الطفل
        </label>
        <input
          id="f-child"
          dir="ltr"
          className="bn-input"
          value={draft.child_id}
          onChange={(e) => setDraft({ ...draft, child_id: e.target.value })}
        />
      </div>

      <div>
        <label htmlFor="f-branch" className="mb-1 block text-sm font-bold text-bn-dark">
          الفرع
        </label>
        {useSelect ? (
          <select
            id="f-branch"
            className="bn-input"
            value={draft.branch_id}
            onChange={(e) => setDraft({ ...draft, branch_id: e.target.value })}
          >
            <option value="">الكل</option>
            {unknownBranch && <option value={draft.branch_id}>{draft.branch_id}</option>}
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        ) : (
          <>
            <input
              id="f-branch"
              dir="ltr"
              className="bn-input"
              value={draft.branch_id}
              onChange={(e) => setDraft({ ...draft, branch_id: e.target.value })}
            />
            {branchesFailed && (
              <p className="mt-1 text-xs text-bn-muted">
                تعذر تحميل قائمة الفروع (قد تحتاج صلاحية عرض الفروع)، أدخل معرّف الفرع يدويًا.
              </p>
            )}
          </>
        )}
      </div>

      <div>
        <label htmlFor="f-specialist" className="mb-1 block text-sm font-bold text-bn-dark">
          معرّف الأخصائي
        </label>
        <input
          id="f-specialist"
          dir="ltr"
          className="bn-input"
          value={draft.specialist_id}
          onChange={(e) => setDraft({ ...draft, specialist_id: e.target.value })}
        />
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
        onApply={(next) => setSearchParams(toParams(next, 1))}
        onReset={() => setSearchParams({})}
      />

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
                <th className="px-3 py-2 text-start font-bold">المعرّف</th>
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
                      to={`/cases/${c.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="hover:underline"
                    >
                      <IdText value={c.id} />
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <IdText value={c.child_id} />
                  </td>
                  <td className="px-3 py-3" title={c.branch_id ?? undefined}>
                    {c.branch_id && branchNames.has(c.branch_id) ? (
                      branchNames.get(c.branch_id)
                    ) : (
                      <IdText value={c.branch_id} />
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <IdText value={c.specialist_id} />
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded-lg bg-bn-green-tint px-2 py-0.5 text-xs font-bold text-bn-green-dark">
                      {formatValue(c.status)}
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
