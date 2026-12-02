import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError, childrenApi } from '../api'
import type { ChildDetail } from '../api'
import { useAuth } from '../auth/AuthContext'
import { EMPTY_VALUE, formatDate, formatDateTime, formatValue } from '../lib/format'
import { useKnowledgeSources } from '../lib/useKnowledgeSources'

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
  const { user } = useAuth()
  const canUpdate = user?.permissions.includes('children.update') ?? false
  const { sources } = useKnowledgeSources()
  const [result, setResult] = useState<Result | null>(null)
  const loading = result === null || result.id !== id

  // Inline edit (D-064): only age, nationality and neighborhood are editable.
  const [editing, setEditing] = useState(false)
  const [draftAge, setDraftAge] = useState('')
  const [draftNationality, setDraftNationality] = useState('')
  const [draftNeighborhood, setDraftNeighborhood] = useState('')
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [editMessage, setEditMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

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
  // Names are shown, never system ids: the knowledge source is resolved to
  // its name, and the parent is shown only as registered or not.
  const knowledgeSourceName = child?.knowledge_source_id
    ? (sources.find((s) => s.id === child.knowledge_source_id)?.name ?? EMPTY_VALUE)
    : EMPTY_VALUE

  function startEditing() {
    if (!child) return
    setDraftAge(child.age === null ? '' : String(child.age))
    setDraftNationality(child.nationality ?? '')
    setDraftNeighborhood(child.neighborhood ?? '')
    setEditErrors({})
    setEditMessage(null)
    setEditing(true)
  }

  function cancelEditing() {
    setEditing(false)
    setEditErrors({})
  }

  async function saveEdit() {
    if (!child) return
    const next: Record<string, string> = {}
    const parsedAge = Number.parseInt(draftAge, 10)
    if (draftAge.trim() === '') next.age = 'العمر مطلوب.'
    else if (!Number.isInteger(parsedAge) || parsedAge < 0 || parsedAge > 120)
      next.age = 'العمر يجب أن يكون رقمًا بين 0 و 120.'
    if (draftNationality.trim() === '') next.nationality = 'الجنسية مطلوبة.'
    else if (draftNationality.trim().length > 60) next.nationality = 'الجنسية لا تزيد عن 60 حرفًا.'
    if (draftNeighborhood.trim() === '') next.neighborhood = 'الحي مطلوب.'
    else if (draftNeighborhood.trim().length > 120) next.neighborhood = 'الحي لا يزيد عن 120 حرفًا.'
    setEditErrors(next)
    if (Object.keys(next).length > 0) return

    // Send only the fields that actually changed; the backend requires at
    // least one of the three and rejects every other key.
    const patch: { age?: number; nationality?: string; neighborhood?: string } = {}
    if (parsedAge !== child.age) patch.age = parsedAge
    if (draftNationality.trim() !== (child.nationality ?? '')) patch.nationality = draftNationality.trim()
    if (draftNeighborhood.trim() !== (child.neighborhood ?? '')) patch.neighborhood = draftNeighborhood.trim()
    if (Object.keys(patch).length === 0) {
      setEditing(false)
      return
    }

    setSaving(true)
    setEditMessage(null)
    try {
      const updated = await childrenApi.update(id, patch)
      setResult({ id, child: updated, error: null })
      setEditing(false)
      setEditMessage('تم حفظ التعديلات بنجاح.')
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          setEditErrors({ form: 'لا تملك صلاحية تعديل هذا الطفل.' })
        } else if (err.code === 'VALIDATION_ERROR') {
          const mapped: Record<string, string> = {}
          for (const key of Object.keys(err.details)) {
            const value = err.details[key]
            if (typeof value === 'string') mapped[key] = value
            else if (Array.isArray(value)) {
              const first = value.find((item): item is string => typeof item === 'string')
              if (first) mapped[key] = first
            }
          }
          if (Object.keys(mapped).length > 0) setEditErrors(mapped)
          else setEditErrors({ form: err.message })
        } else {
          setEditErrors({ form: err.message })
        }
      } else {
        setEditErrors({ form: 'حدث خطأ غير متوقع. حاول مرة أخرى.' })
      }
    } finally {
      setSaving(false)
    }
  }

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
              <div className="flex flex-wrap items-center gap-3">
                {canUpdate && !editing && (
                  <button
                    type="button"
                    className="bn-btn-secondary !px-5 !py-2 text-sm"
                    onClick={startEditing}
                  >
                    تعديل
                  </button>
                )}
                <Link to={`/cases?child_id=${encodeURIComponent(child.id)}`} className="bn-btn-primary !px-5 !py-2 text-sm">
                  عرض حالات هذا الطفل
                </Link>
              </div>
            </div>

            {editMessage && (
              <p
                role="status"
                className="mt-4 rounded-xl border border-bn-green/40 bg-bn-green-tint px-4 py-3 text-sm font-semibold text-bn-green-dark"
              >
                {editMessage}
              </p>
            )}
            {editErrors.form && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-bn-error/30 bg-bn-error/10 px-4 py-3 text-sm font-semibold text-bn-error"
              >
                {editErrors.form}
              </div>
            )}

            <dl className="mt-4 grid gap-x-8 md:grid-cols-2">
              <Field label="رمز الطفل">{formatValue(child.child_code)}</Field>
              {editing ? (
                <>
                  <div className="border-b border-bn-border py-3">
                    <dt className="text-xs font-bold text-bn-muted">
                      <label htmlFor="edit-age">العمر</label>
                    </dt>
                    <dd className="mt-1">
                      <input
                        id="edit-age"
                        type="number"
                        min={0}
                        max={120}
                        step={1}
                        inputMode="numeric"
                        className="bn-input"
                        value={draftAge}
                        onChange={(e) => setDraftAge(e.target.value)}
                      />
                      {editErrors.age && (
                        <p className="mt-1 text-xs font-semibold text-bn-error">{editErrors.age}</p>
                      )}
                    </dd>
                  </div>
                  <div className="border-b border-bn-border py-3">
                    <dt className="text-xs font-bold text-bn-muted">
                      <label htmlFor="edit-nationality">الجنسية</label>
                    </dt>
                    <dd className="mt-1">
                      <input
                        id="edit-nationality"
                        type="text"
                        className="bn-input"
                        value={draftNationality}
                        maxLength={60}
                        onChange={(e) => setDraftNationality(e.target.value)}
                      />
                      {editErrors.nationality && (
                        <p className="mt-1 text-xs font-semibold text-bn-error">{editErrors.nationality}</p>
                      )}
                    </dd>
                  </div>
                  <div className="border-b border-bn-border py-3">
                    <dt className="text-xs font-bold text-bn-muted">
                      <label htmlFor="edit-neighborhood">الحي</label>
                    </dt>
                    <dd className="mt-1">
                      <input
                        id="edit-neighborhood"
                        type="text"
                        className="bn-input"
                        value={draftNeighborhood}
                        maxLength={120}
                        onChange={(e) => setDraftNeighborhood(e.target.value)}
                      />
                      {editErrors.neighborhood && (
                        <p className="mt-1 text-xs font-semibold text-bn-error">{editErrors.neighborhood}</p>
                      )}
                    </dd>
                  </div>
                </>
              ) : (
                <>
                  <Field label="العمر">{formatValue(child.age)}</Field>
                  <Field label="الجنسية">{formatValue(child.nationality)}</Field>
                  <Field label="الحي">{formatValue(child.neighborhood)}</Field>
                </>
              )}
              <Field label="تاريخ تسجيل العمر">{formatDate(child.age_recorded_at)}</Field>
              <Field label="مصدر المعرفة">{knowledgeSourceName}</Field>
              <Field label="التحقق من الهوية">
                {child.identity_verified === true
                  ? 'موثّقة'
                  : child.identity_verified === false
                    ? 'غير موثّقة'
                    : EMPTY_VALUE}
              </Field>
              <Field label="ولي الأمر">{child.parent_id ? 'مسجّل' : 'غير مسجّل'}</Field>
              <Field label="تاريخ الإنشاء">{formatDateTime(child.created_at)}</Field>
              <Field label="آخر تحديث">{formatDateTime(child.updated_at)}</Field>
            </dl>

            {editing && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className="bn-btn-primary !px-5 !py-2 text-sm"
                  disabled={saving}
                  onClick={() => void saveEdit()}
                >
                  {saving ? 'جارٍ الحفظ…' : 'حفظ التعديلات'}
                </button>
                <button
                  type="button"
                  className="bn-btn-secondary !px-5 !py-2 text-sm"
                  disabled={saving}
                  onClick={cancelEditing}
                >
                  إلغاء
                </button>
              </div>
            )}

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
