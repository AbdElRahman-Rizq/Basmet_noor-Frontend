import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, childrenApi, consentTypesApi, knowledgeSourcesApi } from '../api'
import type { ConsentInput, ConsentType, KnowledgeSource } from '../api'
import { useAuth } from '../auth/AuthContext'
import { apiErrorMessage, parseDisplayDate, toDisplayDate, validationFieldMessage } from '../lib/displayText'

type Errors = Record<string, string>

interface ConsentDraft {
  consent_type_id: string
  consent_version: string
  consent_text_snapshot: string
  accepted_at: string
  /** Draft-only display text for the date (`يوم/شهر/سنة`) — never sent. */
  accepted_at_display?: string
}

const EMPTY_CONSENT: ConsentDraft = {
  consent_type_id: '',
  consent_version: '',
  consent_text_snapshot: '',
  accepted_at: '',
}

function latinLetterCount(value: string): number {
  return (value.match(/[A-Za-z]/g) ?? []).length
}

/** Pulls backend validation errors (`error.details`) into per-field errors. */
function validationErrors(err: ApiError): Errors {
  const errors: Errors = {}
  if (err.code !== 'VALIDATION_ERROR') return errors
  for (const key of Object.keys(err.details)) {
    // Backend detail messages are English, so they are never shown as-is.
    errors[key] = validationFieldMessage(key)
  }
  return errors
}

export function CreateChildPage() {
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const canCreate = user?.permissions.includes('children.create') ?? false

  const [childName, setChildName] = useState('')
  const [parentName, setParentName] = useState('')
  const [age, setAge] = useState('')
  const [nationality, setNationality] = useState('')
  const [neighborhood, setNeighborhood] = useState('')
  const [initialProblem, setInitialProblem] = useState('')
  const [knowledgeSourceId, setKnowledgeSourceId] = useState('')
  const [identityVerified, setIdentityVerified] = useState(false)
  const [consents, setConsents] = useState<ConsentDraft[]>([{ ...EMPTY_CONSENT }])

  const [sources, setSources] = useState<KnowledgeSource[]>([])
  const [sourcesLoaded, setSourcesLoaded] = useState(false)
  const [consentTypes, setConsentTypes] = useState<ConsentType[]>([])
  const [consentTypesLoaded, setConsentTypesLoaded] = useState(false)
  const [consentTypesFailed, setConsentTypesFailed] = useState(false)
  const [consentsPrefilled, setConsentsPrefilled] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    knowledgeSourcesApi
      .list()
      .then((list) => {
        if (!cancelled) {
          setSources(list.filter((source) => source.is_active))
          setSourcesLoaded(true)
        }
      })
      .catch(() => {
        // Non-fatal: fall back to a manual id input below.
        if (!cancelled) setSourcesLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // The backend requires exactly the required consent types, no extras
  // (ConsentInputValidator): only required types are offered, one block each.
  const requiredTypes = consentTypes.filter((type) => type.is_required)

  useEffect(() => {
    let cancelled = false
    consentTypesApi
      .list()
      .then((list) => {
        if (!cancelled) {
          setConsentTypes(list.filter((type) => type.is_active))
          setConsentTypesLoaded(true)
        }
      })
      .catch(() => {
        // Non-fatal: fall back to a manual id input below.
        if (!cancelled) {
          setConsentTypesFailed(true)
          setConsentTypesLoaded(true)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Pre-fill one consent block per required type (endpoint order) the first
  // time the list loads, so staff never pick types by hand. When no required
  // types are configured, the single empty block stays as-is.
  useEffect(() => {
    if (!consentTypesLoaded || consentsPrefilled || consentTypesFailed) return
    if (requiredTypes.length === 0) return
    setConsents(requiredTypes.map((type) => ({ ...EMPTY_CONSENT, consent_type_id: type.id })))
    setConsentsPrefilled(true)
  }, [consentTypesLoaded, consentTypesFailed, consentsPrefilled, requiredTypes])

  function updateConsent(index: number, patch: Partial<ConsentDraft>) {
    setConsents((current) =>
      current.map((consent, i) => (i === index ? { ...consent, ...patch } : consent)),
    )
  }

  function validate(): Errors {
    const next: Errors = {}
    // The backend derives `child_code` from the first two A-Z letters of each
    // name (D-041, P-03 open): fewer than two Latin letters is rejected with
    // CHILD_NAME_UNCONFIRMABLE. Arabic-only names do not work yet.
    if (childName.trim() === '') next.child_name = 'اسم الطفل مطلوب.'
    else if (childName.trim().length > 120) next.child_name = 'اسم الطفل لا يزيد عن 120 حرفًا.'
    else if (latinLetterCount(childName) < 2)
      next.child_name = 'الاسم لازم يحتوي على حرفين لاتينيين على الأقل — رمز الطفل بيتشتق منهم.'
    if (parentName.trim() === '') next.parent_name = 'اسم ولي الأمر مطلوب.'
    else if (parentName.trim().length > 120) next.parent_name = 'اسم ولي الأمر لا يزيد عن 120 حرفًا.'
    else if (latinLetterCount(parentName) < 2)
      next.parent_name = 'الاسم لازم يحتوي على حرفين لاتينيين على الأقل — رمز الطفل بيتشتق منهم.'

    const parsedAge = Number.parseInt(age, 10)
    if (age.trim() === '') next.age = 'العمر مطلوب.'
    else if (!Number.isInteger(parsedAge) || parsedAge < 0 || parsedAge > 120)
      next.age = 'العمر يجب أن يكون رقمًا بين 0 و 120.'

    if (nationality.trim() === '') next.nationality = 'الجنسية مطلوبة.'
    else if (nationality.trim().length > 60) next.nationality = 'الجنسية لا تزيد عن 60 حرفًا.'
    if (neighborhood.trim() === '') next.neighborhood = 'الحي مطلوب.'
    else if (neighborhood.trim().length > 120) next.neighborhood = 'الحي لا يزيد عن 120 حرفًا.'
    if (initialProblem.trim() === '') next.initial_problem = 'المشكلة المبدئية مطلوبة.'

    // Local calendar date (not UTC): toISOString() is a day behind between
    // midnight and 02:00 Cairo time, and would flag today as "future".
    const today = new Date().toLocaleDateString('en-CA')
    const seenTypes = new Set<string>()
    consents.forEach((consent, index) => {
      const prefix = `consents.${index}`
      if (consent.consent_type_id.trim() === '')
        next[`${prefix}.consent_type_id`] = 'نوع الموافقة مطلوب.'
      else if (seenTypes.has(consent.consent_type_id.trim()))
        next[`${prefix}.consent_type_id`] = 'كل نوع موافقة يُسجَّل مرة واحدة فقط.'
      else seenTypes.add(consent.consent_type_id.trim())
      if (consent.consent_version.trim() === '')
        next[`${prefix}.consent_version`] = 'إصدار الموافقة مطلوب.'
      else if (consent.consent_version.trim().length > 20)
        next[`${prefix}.consent_version`] = 'الإصدار لا يزيد عن 20 حرفًا.'
      if (consent.consent_text_snapshot.trim() === '')
        next[`${prefix}.consent_text_snapshot`] = 'نص الموافقة مطلوب.'
      if (consent.accepted_at !== '' && consent.accepted_at > today)
        next[`${prefix}.accepted_at`] = 'تاريخ القبول لا يمكن أن يكون في المستقبل.'
      if (
        consent.accepted_at_display !== undefined &&
        consent.accepted_at_display.trim() !== '' &&
        consent.accepted_at === ''
      )
        next[`${prefix}.accepted_at`] = 'التاريخ غير صحيح — اكتبه بالشكل يوم/شهر/سنة.'
    })
    // The backend rejects a registration missing any required type, so flag
    // it here instead of surfacing a server error after submit.
    if (consentTypesLoaded && !consentTypesFailed) {
      const missing = requiredTypes.filter((type) => !seenTypes.has(type.id))
      if (missing.length > 0) next.consents = 'لازم تسجّل كل أنواع الموافقات المطلوبة.'
    }
    return next
  }

  /** Required types not yet recorded — the only ones a new block may add. */
  const missingRequiredTypes = requiredTypes.filter(
    (type) => !consents.some((consent) => consent.consent_type_id === type.id),
  )

  function addConsent() {
    const firstMissing = missingRequiredTypes[0]
    setConsents((current) => [
      ...current,
      { ...EMPTY_CONSENT, consent_type_id: firstMissing?.id ?? '' },
    ])
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitError(null)
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const payloadConsents: ConsentInput[] = consents.map((consent) => ({
      consent_type_id: consent.consent_type_id.trim(),
      consent_version: consent.consent_version.trim(),
      consent_text_snapshot: consent.consent_text_snapshot.trim(),
      ...(consent.accepted_at !== '' ? { accepted_at: consent.accepted_at } : {}),
    }))

    setSaving(true)
    try {
      const child = await childrenApi.create({
        child_name: childName.trim(),
        parent_name: parentName.trim(),
        age: Number.parseInt(age, 10),
        nationality: nationality.trim(),
        neighborhood: neighborhood.trim(),
        initial_problem: initialProblem.trim(),
        ...(knowledgeSourceId.trim() !== '' ? { knowledge_source_id: knowledgeSourceId.trim() } : {}),
        ...(identityVerified ? { identity_verified: true } : {}),
        consents: payloadConsents,
      })
      navigate(`/children/${child.id}`)
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          setSubmitError('لا تملك صلاحية تسجيل طفل.')
        } else if (err.code === 'CHILD_NAME_UNCONFIRMABLE') {
          const message = 'كل اسم لازم يحتوي على حرفين لاتينيين على الأقل — رمز الطفل بيتشتق منهم.'
          setErrors({ child_name: message, parent_name: message })
        } else if (err.code === 'VALIDATION_ERROR') {
          const mapped = validationErrors(err)
          if (Object.keys(mapped).length > 0) setErrors(mapped)
          else setSubmitError(apiErrorMessage(err))
        } else {
          setSubmitError(apiErrorMessage(err))
        }
      } else {
        setSubmitError('حدث خطأ غير متوقع. حاول مرة أخرى.')
      }
    } finally {
      setSaving(false)
    }
  }

  if (authLoading) {
    return (
      <div className="bn-card p-6">
        <p className="text-bn-muted">جارٍ التحميل…</p>
      </div>
    )
  }

  if (!canCreate) {
    return (
      <div className="bn-card p-6">
        <div
          role="alert"
          className="rounded-xl border border-bn-error/30 bg-bn-error/10 px-4 py-3 text-sm font-semibold text-bn-error"
        >
          لا تملك صلاحية تسجيل طفل.
        </div>
        <Link to="/children" className="mt-4 inline-block text-sm font-bold text-bn-green-dark hover:underline">
          ← العودة إلى قائمة الأطفال
        </Link>
      </div>
    )
  }

  const inputClass = (hasError: boolean) => `bn-input${hasError ? ' !border-bn-error' : ''}`

  return (
    <div className="bn-card p-6">
      <Link to="/children" className="inline-block text-sm font-bold text-bn-green-dark hover:underline">
        ← العودة إلى قائمة الأطفال
      </Link>
      <h1 className="mt-4 text-xl">تسجيل طفل جديد</h1>
      <p className="mt-2 text-sm text-bn-muted">
        اسم الطفل واسم ولي الأمر يُستخدمان لاشتقاق رمز الطفل فقط، ولا يُخزَّنان ولا يظهران بعد التسجيل.
        وكل اسم لازم يحتوي على حرفين لاتينيين على الأقل — غير كده النظام بيرفض التسجيل.
      </p>

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-6 space-y-5">
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="child-name" className="mb-1 block text-sm font-bold text-bn-ink">
              اسم الطفل *
            </label>
            <input
              id="child-name"
              type="text"
              className={inputClass(Boolean(errors.child_name))}
              value={childName}
              maxLength={120}
              onChange={(e) => setChildName(e.target.value)}
            />
            {errors.child_name && <p className="mt-1 text-xs font-semibold text-bn-error">{errors.child_name}</p>}
          </div>

          <div>
            <label htmlFor="parent-name" className="mb-1 block text-sm font-bold text-bn-ink">
              اسم ولي الأمر *
            </label>
            <input
              id="parent-name"
              type="text"
              className={inputClass(Boolean(errors.parent_name))}
              value={parentName}
              maxLength={120}
              onChange={(e) => setParentName(e.target.value)}
            />
            {errors.parent_name && <p className="mt-1 text-xs font-semibold text-bn-error">{errors.parent_name}</p>}
          </div>

          <div>
            <label htmlFor="age" className="mb-1 block text-sm font-bold text-bn-ink">
              العمر *
            </label>
            <input
              id="age"
              type="number"
              min={0}
              max={120}
              step={1}
              inputMode="numeric"
              className={inputClass(Boolean(errors.age))}
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />
            {errors.age && <p className="mt-1 text-xs font-semibold text-bn-error">{errors.age}</p>}
          </div>

          <div>
            <label htmlFor="nationality" className="mb-1 block text-sm font-bold text-bn-ink">
              الجنسية *
            </label>
            <input
              id="nationality"
              type="text"
              className={inputClass(Boolean(errors.nationality))}
              value={nationality}
              maxLength={60}
              onChange={(e) => setNationality(e.target.value)}
            />
            {errors.nationality && <p className="mt-1 text-xs font-semibold text-bn-error">{errors.nationality}</p>}
          </div>

          <div>
            <label htmlFor="neighborhood" className="mb-1 block text-sm font-bold text-bn-ink">
              الحي *
            </label>
            <input
              id="neighborhood"
              type="text"
              className={inputClass(Boolean(errors.neighborhood))}
              value={neighborhood}
              maxLength={120}
              onChange={(e) => setNeighborhood(e.target.value)}
            />
            {errors.neighborhood && (
              <p className="mt-1 text-xs font-semibold text-bn-error">{errors.neighborhood}</p>
            )}
          </div>

          <div>
            <label htmlFor="knowledge-source" className="mb-1 block text-sm font-bold text-bn-ink">
              مصدر المعرفة (اختياري)
            </label>
            {!sourcesLoaded ? (
              <p className="py-2 text-sm text-bn-muted">جارٍ تحميل مصادر المعرفة…</p>
            ) : sources.length > 0 ? (
              <select
                id="knowledge-source"
                className="bn-input"
                value={knowledgeSourceId}
                onChange={(e) => setKnowledgeSourceId(e.target.value)}
              >
                <option value="">— بدون تحديد —</option>
                {sources.map((source) => (
                  <option key={source.id} value={source.id}>
                    {source.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="knowledge-source"
                type="text"
                className="bn-input"
                placeholder="معرّف مصدر المعرفة"
                value={knowledgeSourceId}
                onChange={(e) => setKnowledgeSourceId(e.target.value)}
              />
            )}
            {sources.length === 0 && sourcesLoaded && (
              <p className="mt-1 text-xs text-bn-muted">
                تعذّر تحميل قائمة مصادر المعرفة — أدخل المعرّف يدويًا أو اتركه فارغًا.
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="initial-problem" className="mb-1 block text-sm font-bold text-bn-ink">
            المشكلة المبدئية *
          </label>
          <textarea
            id="initial-problem"
            rows={3}
            className={inputClass(Boolean(errors.initial_problem))}
            value={initialProblem}
            onChange={(e) => setInitialProblem(e.target.value)}
          />
          {errors.initial_problem && (
            <p className="mt-1 text-xs font-semibold text-bn-error">{errors.initial_problem}</p>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-bn-ink">
          <input
            type="checkbox"
            checked={identityVerified}
            onChange={(e) => setIdentityVerified(e.target.checked)}
            className="h-4 w-4 accent-bn-green-dark"
          />
          الهوية موثّقة
        </label>

        <div className="rounded-xl border border-bn-border p-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base">الموافقات *</h2>
            {missingRequiredTypes.length > 0 && (
              <button
                type="button"
                className="bn-btn-secondary !px-4 !py-1.5 text-sm"
                onClick={addConsent}
              >
                إضافة موافقة
              </button>
            )}
          </div>
          <p className="mt-2 text-sm text-bn-muted">
            لازم تسجّل كل أنواع الموافقات المطلوبة، وكل نوع مرة واحدة فقط — الأنواع
            بتتحمّل من القائمة المعتمدة.
          </p>
          {errors.consents && (
            <p className="mt-1 text-xs font-semibold text-bn-error">{errors.consents}</p>
          )}

          {!consentTypesLoaded ? (
            <p className="mt-4 text-sm text-bn-muted">جارٍ تحميل أنواع الموافقات…</p>
          ) : (
            consents.map((consent, index) => {
              // The block title is the type name when known; the id stays an
              // internal select value and is never shown to the user.
              const typeName = requiredTypes.find((type) => type.id === consent.consent_type_id)?.name
              const usedElsewhere = new Set(
                consents.filter((_, i) => i !== index).map((other) => other.consent_type_id),
              )
              const availableTypes = requiredTypes.filter(
                (type) => type.id === consent.consent_type_id || !usedElsewhere.has(type.id),
              )
              return (
                <div key={index} className="mt-4 space-y-4 rounded-xl bg-bn-cream p-4">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-sm font-bold">{typeName ?? `موافقة ${index + 1}`}</h3>
                    {consents.length > 1 && (
                      <button
                        type="button"
                        className="text-sm font-bold text-bn-error hover:underline"
                        onClick={() =>
                          setConsents((current) => current.filter((_, i) => i !== index))
                        }
                      >
                        حذف
                      </button>
                    )}
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`consent-type-${index}`}
                        className="mb-1 block text-sm font-bold text-bn-ink"
                      >
                        نوع الموافقة *
                      </label>
                      {consentTypesFailed ? (
                        <input
                          id={`consent-type-${index}`}
                          type="text"
                          className={inputClass(Boolean(errors[`consents.${index}.consent_type_id`]))}
                          value={consent.consent_type_id}
                          placeholder="معرّف نوع الموافقة"
                          onChange={(e) => updateConsent(index, { consent_type_id: e.target.value })}
                        />
                      ) : (
                        <select
                          id={`consent-type-${index}`}
                          className={inputClass(Boolean(errors[`consents.${index}.consent_type_id`]))}
                          value={consent.consent_type_id}
                          onChange={(e) => updateConsent(index, { consent_type_id: e.target.value })}
                        >
                          <option value="">— اختر نوع الموافقة —</option>
                          {availableTypes.map((type) => (
                            <option key={type.id} value={type.id}>
                              {type.name}
                            </option>
                          ))}
                        </select>
                      )}
                      {errors[`consents.${index}.consent_type_id`] && (
                        <p className="mt-1 text-xs font-semibold text-bn-error">
                          {errors[`consents.${index}.consent_type_id`]}
                        </p>
                      )}
                      {consentTypesFailed && (
                        <p className="mt-1 text-xs text-bn-muted">
                          تعذّر تحميل قائمة أنواع الموافقات — أدخل المعرّف يدويًا.
                        </p>
                      )}
                    </div>

                <div>
                  <label
                    htmlFor={`consent-version-${index}`}
                    className="mb-1 block text-sm font-bold text-bn-ink"
                  >
                    إصدار الموافقة *
                  </label>
                  <input
                    id={`consent-version-${index}`}
                    type="text"
                    className={inputClass(Boolean(errors[`consents.${index}.consent_version`]))}
                    value={consent.consent_version}
                    maxLength={20}
                    placeholder="مثال: 1.0"
                    onChange={(e) => updateConsent(index, { consent_version: e.target.value })}
                  />
                  {errors[`consents.${index}.consent_version`] && (
                    <p className="mt-1 text-xs font-semibold text-bn-error">
                      {errors[`consents.${index}.consent_version`]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`consent-accepted-${index}`}
                    className="mb-1 block text-sm font-bold text-bn-ink"
                  >
                    تاريخ القبول (اختياري — الافتراضي اليوم)
                  </label>
                  <input
                    id={`consent-accepted-${index}`}
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    autoComplete="off"
                    maxLength={10}
                    placeholder="يوم/شهر/سنة"
                    className={inputClass(Boolean(errors[`consents.${index}.accepted_at`]))}
                    value={consent.accepted_at_display ?? toDisplayDate(consent.accepted_at)}
                    onChange={(e) => {
                      const raw = e.target.value
                      updateConsent(index, {
                        accepted_at_display: raw,
                        accepted_at: parseDisplayDate(raw) ?? '',
                      })
                    }}
                  />
                  {errors[`consents.${index}.accepted_at`] && (
                    <p className="mt-1 text-xs font-semibold text-bn-error">
                      {errors[`consents.${index}.accepted_at`]}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor={`consent-text-${index}`}
                  className="mb-1 block text-sm font-bold text-bn-ink"
                >
                  نص الموافقة *
                </label>
                <textarea
                  id={`consent-text-${index}`}
                  rows={2}
                  className={inputClass(Boolean(errors[`consents.${index}.consent_text_snapshot`]))}
                  value={consent.consent_text_snapshot}
                  onChange={(e) => updateConsent(index, { consent_text_snapshot: e.target.value })}
                />
                {errors[`consents.${index}.consent_text_snapshot`] && (
                  <p className="mt-1 text-xs font-semibold text-bn-error">
                    {errors[`consents.${index}.consent_text_snapshot`]}
                  </p>
                )}
              </div>
            </div>
            )
          }))}
        </div>

        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-bn-error/30 bg-bn-error/10 px-4 py-3 text-sm font-semibold text-bn-error"
          >
            {submitError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="bn-btn-primary" disabled={saving}>
            {saving ? 'جارٍ التسجيل…' : 'تسجيل الطفل'}
          </button>
          <Link to="/children" className="bn-btn-secondary !px-5 !py-2 text-sm">
            إلغاء
          </Link>
        </div>
      </form>
    </div>
  )
}
