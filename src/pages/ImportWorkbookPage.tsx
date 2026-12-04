import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, consentTypesApi, importsApi } from '../api'
import type {
  ConsentType,
  ImportConsentInput,
  ImportPreview,
  ImportRegistrationName,
  ImportResult,
} from '../api'
import { useAuth } from '../auth/AuthContext'
import {
  apiErrorMessage,
  fieldLabel,
  importRowStatusLabel,
  previewNoticeMessage,
  previewRowErrorMessage,
  validationFieldMessage,
} from '../lib/displayText'
import { formatDateTime } from '../lib/format'

type Errors = Record<string, string>

interface NameDraft {
  child_name: string
  parent_name: string
}

const MAX_FILE_BYTES = 10 * 1024 * 1024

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

function kindLabel(kind: string): string {
  return kind === 'appointment' ? 'موعد' : 'تسجيل طفل'
}

export function ImportWorkbookPage() {
  const { user, loading: authLoading } = useAuth()
  const canCreate = user?.permissions.includes('children.create') ?? false

  const [file, setFile] = useState<File | null>(null)
  const [consentTypes, setConsentTypes] = useState<ConsentType[]>([])
  const [consentTypesLoaded, setConsentTypesLoaded] = useState(false)
  const [consentTypesFailed, setConsentTypesFailed] = useState(false)
  // Consents are built automatically from the endpoint (no UI): one entry
  // per required type, version/text exactly as returned, accepted_at =
  // today (local date — toISOString() is a day behind between midnight and
  // 02:00 Cairo time). Paper confirmation is implicit in submitting the
  // import; the backend still receives paper_consents_confirmed=true and
  // stores the consents. The import request rules still require the
  // consents to be sent (D-073), and the server discards the sent values
  // and stores its own resolved ones.
  const [consents, setConsents] = useState<ImportConsentInput[]>([])

  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [names, setNames] = useState<Record<number, NameDraft>>({})
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [previewing, setPreviewing] = useState(false)
  const [confirming, setConfirming] = useState(false)

  // The confirm call re-evaluates the workbook with the inputs it is given,
  // so the confirm button is only enabled while nothing changed since the
  // last successful preview.
  const [inputsVersion, setInputsVersion] = useState(0)
  const [previewInputsVersion, setPreviewInputsVersion] = useState(-1)

  useEffect(() => {
    let cancelled = false
    consentTypesApi
      .list()
      .then((list) => {
        if (cancelled) return
        const active = list.filter((type) => type.is_active)
        setConsentTypes(active)
        setConsentTypesLoaded(true)
        const required = active.filter((type) => type.is_required)
        // Local calendar date (not UTC): toISOString() is a day behind
        // between midnight and 02:00 Cairo time, and would flag today as
        // "future".
        const today = new Date().toLocaleDateString('en-CA')
        setConsents(
          required.map((type) => ({
            consent_type_id: type.id,
            consent_version: type.version ?? '',
            consent_text_snapshot: type.text ?? '',
            accepted_at: today,
          })),
        )
      })
      .catch(() => {
        if (!cancelled) {
          setConsentTypesFailed(true)
          setConsentTypesLoaded(true)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const requiredTypes = consentTypes.filter((type) => type.is_required)
  const registrationRows = (preview?.rows ?? []).filter((row) => row.kind === 'registration')
  const allEligible =
    preview !== null && preview.summary.total_rows > 0 && preview.summary.ineligible_rows === 0
  const inputsUnchanged = inputsVersion === previewInputsVersion
  const canConfirm = allEligible && inputsUnchanged && !confirming && result === null

  function updateName(row: number, patch: Partial<NameDraft>) {
    setNames((current) => {
      const existing = current[row] ?? { child_name: '', parent_name: '' }
      return { ...current, [row]: { ...existing, ...patch } }
    })
    setInputsVersion((v) => v + 1)
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null
    setFile(selected)
    // A new file starts a new session: the old preview and result are stale.
    setPreview(null)
    setResult(null)
    setNames({})
    setErrors({})
    setFormError(null)
  }

  function validateFile(): Errors {
    const next: Errors = {}
    if (file === null) {
      next.file = 'اختر ملف إكسل أولًا.'
    } else if (!/\.xlsx?m$/i.test(file.name)) {
      next.file = 'الملف لازم يكون بصيغة إكسل (.xlsm أو .xlsx).'
    } else if (file.size > MAX_FILE_BYTES) {
      next.file = 'حجم الملف لا يزيد عن 10 ميجابايت.'
    }
    return next
  }

  /**
   * Consents are auto-built from the endpoint, so there is no per-field
   * validation: this only guards the server/config failure modes (types
   * failed to load, or the built payload is missing a required type or a
   * version/text). Returns the form error, or null when the payload is
   * ready to send.
   */
  function consentsError(): string | null {
    if (!consentTypesLoaded) return null // button is disabled until loaded
    if (consentTypesFailed) return 'تعذّر تحميل أنواع الموافقات.'
    const missing = requiredTypes.filter(
      (type) => !consents.some((consent) => consent.consent_type_id === type.id),
    )
    if (missing.length > 0) return 'تعذّر تحميل أنواع الموافقات المطلوبة — أعد تحميل الصفحة.'
    const incomplete = consents.some(
      (consent) => consent.consent_version.trim() === '' || consent.consent_text_snapshot.trim() === '',
    )
    if (incomplete) return 'تعذّر تحميل نسخة الموافقة من الخادم — أعد تحميل الصفحة.'
    return null
  }

  function validateNames(): Errors {
    const next: Errors = {}
    for (const row of registrationRows) {
      const draft = names[row.row] ?? { child_name: '', parent_name: '' }
      for (const key of ['child_name', 'parent_name'] as const) {
        const value = draft[key]
        const fieldKey = `names.${row.row}.${key}`
        if (value.trim() === '') {
          next[fieldKey] = 'الاسم مطلوب.'
        } else if (value.trim().length > 120) {
          next[fieldKey] = 'الاسم لا يزيد عن 120 حرفًا.'
        } else if (latinLetterCount(value) < 2) {
          next[fieldKey] =
            'الاسم لازم يحتوي على حرفين لاتينيين على الأقل — رمز الطفل بيتشتق منهم.'
        }
      }
    }
    return next
  }

  function registrationNamesList(): ImportRegistrationName[] {
    return registrationRows.map((row) => {
      const draft = names[row.row] ?? { child_name: '', parent_name: '' }
      return {
        row: row.row,
        child_name: draft.child_name.trim(),
        parent_name: draft.parent_name.trim(),
      }
    })
  }

  function handleApiError(err: unknown, sentNames: ImportRegistrationName[]) {
    if (!(err instanceof ApiError)) {
      setFormError('حدث خطأ غير متوقع. حاول مرة أخرى.')
      return
    }
    if (err.status === 403) {
      setFormError('لا تملك صلاحية استيراد ملفات.')
      return
    }
    if (err.code === 'VALIDATION_ERROR') {
      const mapped = validationErrors(err)
      const next: Errors = {}
      let consentMessage: string | null = null
      for (const key of Object.keys(mapped)) {
        if (key === 'file') {
          next.file = mapped[key]
        } else if (key.startsWith('consents.')) {
          // Consents are auto-built (no UI): surface the first one as a
          // form error instead of a per-field error.
          if (consentMessage === null) consentMessage = mapped[key]
        } else if (key.startsWith('registration_names.')) {
          const nameMatch = key.match(/^registration_names\.(\d+)\.(child_name|parent_name)$/)
          const row = nameMatch ? sentNames[Number(nameMatch[1])]?.row : undefined
          if (row !== undefined && nameMatch) next[`names.${row}.${nameMatch[2]}`] = mapped[key]
          else next.registration_names = mapped[key]
        } else if (key === 'paper_consents_confirmed') {
          if (consentMessage === null) consentMessage = mapped[key]
        } else {
          next[key] = mapped[key]
        }
      }
      if (consentMessage !== null) {
        setFormError(consentMessage)
        setErrors(next)
        return
      }
      if (Object.keys(next).length > 0) {
        setErrors(next)
        return
      }
    }
    setFormError(apiErrorMessage(err))
  }

  function initNamesForPreview(nextPreview: ImportPreview) {
    setNames((current) => {
      const next: Record<number, NameDraft> = {}
      for (const row of nextPreview.rows) {
        if (row.kind !== 'registration') continue
        next[row.row] = current[row.row] ?? { child_name: '', parent_name: '' }
      }
      return next
    })
  }

  async function runPreview(withNames: boolean) {
    if (file === null) return
    setFormError(null)
    setErrors({})
    const found = { ...validateFile() }
    if (withNames) {
      Object.assign(found, validateNames())
    }
    setErrors(found)
    if (Object.keys(found).length > 0) return
    const consentProblem = consentsError()
    if (consentProblem !== null) {
      setFormError(consentProblem)
      return
    }

    const sentNames = withNames ? registrationNamesList() : []
    setPreviewing(true)
    try {
      const nextPreview = await importsApi.preview({
        file,
        paperConsentsConfirmed: true,
        consents,
        registrationNames: sentNames,
      })
      setPreview(nextPreview)
      setPreviewInputsVersion(inputsVersion)
      initNamesForPreview(nextPreview)
    } catch (err: unknown) {
      handleApiError(err, sentNames)
    } finally {
      setPreviewing(false)
    }
  }

  async function handlePreview(event: FormEvent) {
    event.preventDefault()
    await runPreview(false)
  }

  async function handleRepreview(event: FormEvent) {
    event.preventDefault()
    await runPreview(true)
  }

  async function handleConfirm(event: FormEvent) {
    event.preventDefault()
    if (preview === null || !canConfirm) return
    setFormError(null)
    setErrors({})
    setConfirming(true)
    try {
      const outcome = await importsApi.confirm(preview.token, {
        paperConsentsConfirmed: true,
        consents,
        registrationNames: registrationNamesList(),
      })
      setResult(outcome)
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 404) {
        setFormError('انتهت صلاحية جلسة المعاينة أو تم استخدامها من قبل — أعد رفع الملف ومعاينته من جديد.')
      } else if (err instanceof ApiError && err.status === 409) {
        setFormError('تم تأكيد هذا الاستيراد من قبل.')
      } else if (err instanceof ApiError && err.code === 'IMPORT_ROWS_INELIGIBLE') {
        setFormError('في صفوف لسه غير جاهزة للاستيراد — أعد المعاينة بالأسماء وتأكد إن كل الصفوف جاهزة.')
      } else {
        handleApiError(err, registrationNamesList())
      }
    } finally {
      setConfirming(false)
    }
  }

  function resetAll() {
    setFile(null)
    setPreview(null)
    setResult(null)
    setNames({})
    setErrors({})
    setFormError(null)
    setInputsVersion((v) => v + 1)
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
          لا تملك صلاحية استيراد ملفات.
        </div>
        <Link to="/children" className="mt-4 inline-block text-sm font-bold text-bn-green-dark hover:underline">
          ← العودة إلى قائمة الأطفال
        </Link>
      </div>
    )
  }

  const inputClass = (hasError: boolean) => `bn-input${hasError ? ' !border-bn-error' : ''}`

  return (
    <div className="space-y-6">
      <div className="bn-card p-6">
        <Link to="/children" className="inline-block text-sm font-bold text-bn-green-dark hover:underline">
          ← العودة إلى قائمة الأطفال
        </Link>
        <h1 className="mt-4 text-xl">استيراد أطفال من ملف إكسل</h1>
        <p className="mt-2 text-sm text-bn-muted">
          ارفع ملف الاستمارة (.xlsm أو .xlsx) لمعاينته أولًا — مفيش حاجة بتتسجّل غير بعد
          ما تراجع الصفوف وتأكد الاستيراد بنفسك. الأسماء اللي بتدخلها هنا بتتستخدم
          لاشتقاق رمز الطفل بس، ولا بتتخزّن ولا بتظهر بعد الاستيراد.
        </p>

        {formError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-bn-error/30 bg-bn-error/10 px-4 py-3 text-sm font-semibold text-bn-error"
          >
            {formError}
          </div>
        )}

        <form onSubmit={(e) => void handlePreview(e)} noValidate className="mt-6 space-y-5">
          <div>
            <label htmlFor="workbook-file" className="mb-1 block text-sm font-bold text-bn-ink">
              ملف الاستمارة *
            </label>
            <input
              id="workbook-file"
              type="file"
              accept=".xlsm,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel.sheet.macroEnabled.12"
              className="sr-only"
              onChange={handleFileChange}
            />
            {/* The native file button renders in the browser's own language
                ("Choose File"), so it is hidden and triggered from an Arabic
                label instead. The input stays focusable for keyboard users. */}
            <label
              htmlFor="workbook-file"
              className="bn-btn-secondary inline-block cursor-pointer !px-4 !py-2 text-sm"
            >
              اختر ملف الاستمارة
            </label>
            {file && <p className="mt-1 text-xs text-bn-muted">الملف المختار: {file.name}</p>}
            {errors.file && (
              <p className="mt-1 text-xs font-semibold text-bn-error">{errors.file}</p>
            )}
          </div>

          {!consentTypesLoaded ? (
            <p className="text-sm text-bn-muted">جارٍ تحميل أنواع الموافقات…</p>
          ) : consentTypesFailed ? (
            <div>
              <p className="text-sm font-semibold text-bn-error">تعذّر تحميل أنواع الموافقات.</p>
              <button
                type="button"
                className="bn-btn-secondary mt-2 !px-4 !py-1.5 text-sm"
                onClick={() => window.location.reload()}
              >
                إعادة تحميل الصفحة
              </button>
            </div>
          ) : null}

          <button type="submit" className="bn-btn-primary" disabled={previewing || !consentTypesLoaded || consentTypesFailed}>
            {previewing ? 'جارٍ تحميل المعاينة…' : 'معاينة الملف'}
          </button>
        </form>
      </div>

      {preview && (
        <div className="bn-card p-6">
          <h2 className="text-xl">نتيجة المعاينة</h2>
          <p className="mt-2 text-sm text-bn-muted">
            إجمالي الصفوف: {preview.summary.total_rows} — الجاهزة: {preview.summary.eligible_rows} —
            غير الجاهزة: {preview.summary.ineligible_rows}
            {' — '}
            المعاينة صالحة حتى {formatDateTime(preview.expires_at)}
          </p>
          {preview.workbook.contains_macros && (
            <p className="mt-2 rounded-xl border border-bn-warning/30 bg-bn-warning/10 px-4 py-3 text-sm font-semibold">
              الملف يحتوي على ماكروز — لم يتم تنفيذها.
            </p>
          )}
          <p className="mt-2 text-sm text-bn-muted">
            الشيتات: {Object.values(preview.workbook.sheets).join('، ')}
          </p>

          {preview.summary.total_rows === 0 ? (
            <p className="mt-4 text-bn-muted">لا توجد صفوف في الملف.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {preview.rows.map((row) => (
                <div
                  key={`${row.sheet_key}-${row.row}`}
                  className="rounded-xl border border-bn-border p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold">
                      {row.sheet} — صف {row.row} ({kindLabel(row.kind)})
                    </h3>
                    {row.eligible ? (
                      <span className="rounded-lg bg-bn-green-tint px-2 py-0.5 text-xs font-bold text-bn-green-dark">
                        جاهز للاستيراد
                      </span>
                    ) : (
                      <span className="rounded-lg bg-bn-error/10 px-2 py-0.5 text-xs font-bold text-bn-error">
                        غير جاهز
                      </span>
                    )}
                  </div>
                  {row.errors.length > 0 && (
                    <ul className="mt-2 space-y-1 text-sm">
                      {row.errors.map((error, i) => (
                        <li key={i} className="font-semibold text-bn-error">
                          {previewRowErrorMessage(error)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}

          {preview.notices
            .map((notice) => previewNoticeMessage(notice))
            .filter((notice): notice is string => notice !== null).length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-bold">ملاحظات</h3>
              <ul className="mt-1 list-disc space-y-1 ps-5 text-sm text-bn-muted">
                {preview.notices
                  .map((notice) => previewNoticeMessage(notice))
                  .filter((notice): notice is string => notice !== null)
                  .map((notice, i) => (
                    <li key={i}>{notice}</li>
                  ))}
              </ul>
            </div>
          )}

          {Object.keys(preview.unsupported_fields).length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-bold">حقول غير مدعومة في الملف</h3>
              {Object.entries(preview.unsupported_fields).map(([sheet, fields]) => {
                const labels = fields
                  .map((field) => fieldLabel(field))
                  .filter((label): label is string => label !== null)
                if (labels.length === 0) return null
                return (
                  <p key={sheet} className="mt-1 text-sm text-bn-muted">
                    {sheet}: {labels.join('، ')}
                  </p>
                )
              })}
            </div>
          )}

          {Object.keys(preview.unmapped_columns).length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-bold">أعمدة غير مربوطة (حروف الأعمدة فقط)</h3>
              {Object.entries(preview.unmapped_columns).map(([sheet, columns]) => (
                <p key={sheet} className="mt-1 text-sm text-bn-muted">
                  {sheet}: {columns.join('، ')}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {preview && registrationRows.length > 0 && (
        <div className="bn-card p-6">
          <h2 className="text-xl">أسماء التسجيل (مؤقتة)</h2>
          <p className="mt-2 text-sm text-bn-muted">
            ملف الاستمارة مفيهوش اسم ولي الأمر، فاكتب اسم الطفل واسم ولي الأمر بالإنجليزية
            لكل صف تسجيل — الأسماء دي لاشتقاق رمز الطفل بس، ولا بتتخزّن ولا بتظهر بعد
            الاستيراد. وكل اسم لازم يحتوي على حرفين لاتينيين على الأقل.
          </p>
          <form onSubmit={(e) => void handleRepreview(e)} noValidate className="mt-4 space-y-4">
            {registrationRows.map((row) => {
              const draft = names[row.row] ?? { child_name: '', parent_name: '' }
              return (
                <div key={row.row} className="rounded-xl border border-bn-border p-4">
                  <h3 className="text-sm font-bold">
                    {row.sheet} — صف {row.row}
                  </h3>
                  <div className="mt-3 grid gap-4 md:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`name-child-${row.row}`}
                        className="mb-1 block text-sm font-bold text-bn-ink"
                      >
                        اسم الطفل (إنجليزي) *
                      </label>
                      <input
                        id={`name-child-${row.row}`}
                        type="text"
                        className={inputClass(Boolean(errors[`names.${row.row}.child_name`]))}
                        value={draft.child_name}
                        maxLength={120}
                        onChange={(e) => updateName(row.row, { child_name: e.target.value })}
                      />
                      {errors[`names.${row.row}.child_name`] && (
                        <p className="mt-1 text-xs font-semibold text-bn-error">
                          {errors[`names.${row.row}.child_name`]}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor={`name-parent-${row.row}`}
                        className="mb-1 block text-sm font-bold text-bn-ink"
                      >
                        اسم ولي الأمر (إنجليزي) *
                      </label>
                      <input
                        id={`name-parent-${row.row}`}
                        type="text"
                        className={inputClass(Boolean(errors[`names.${row.row}.parent_name`]))}
                        value={draft.parent_name}
                        maxLength={120}
                        onChange={(e) => updateName(row.row, { parent_name: e.target.value })}
                      />
                      {errors[`names.${row.row}.parent_name`] && (
                        <p className="mt-1 text-xs font-semibold text-bn-error">
                          {errors[`names.${row.row}.parent_name`]}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
            <button type="submit" className="bn-btn-primary" disabled={previewing}>
              {previewing ? 'جارٍ تحميل المعاينة…' : 'إعادة المعاينة بالأسماء'}
            </button>
          </form>
        </div>
      )}

      {preview && (
        <div className="bn-card p-6">
          <h2 className="text-xl">تأكيد الاستيراد</h2>
          <p className="mt-2 text-sm text-bn-muted">
            التأكيد خطوة منفصلة وصريحة: الاستيراد بيتم في عملية واحدة، ولو أي صف غير
            جاهز الاستيراد كله بيترفض. الأسماء بتتبعت تاني مع التأكيد لأنها مش بتتحفظ
            بين المعاينة والتأكيد.
          </p>
          {!allEligible && (
            <p className="mt-2 text-sm font-semibold text-bn-error">
              لسه في صفوف غير جاهزة — راجع أسبابها فوق، ولو السبب اسم ناقص اكتب
              الأسماء وأعد المعاينة.
            </p>
          )}
          {allEligible && !inputsUnchanged && (
            <p className="mt-2 text-sm font-semibold text-bn-error">
              اتغيّرت بيانات بعد آخر معاينة — أعد المعاينة قبل التأكيد.
            </p>
          )}
          <form onSubmit={(e) => void handleConfirm(e)} className="mt-4">
            <button type="submit" className="bn-btn-primary" disabled={!canConfirm}>
              {confirming ? 'جارٍ الاستيراد…' : 'تأكيد الاستيراد'}
            </button>
          </form>
        </div>
      )}

      {result && (
        <div className="bn-card p-6">
          <h2 className="text-xl">تم الاستيراد بنجاح</h2>
          <p className="mt-2 text-sm text-bn-muted">
            أطفال جدد: {result.summary.children_created} — مواعيد: {result.summary.appointments_created} —
            موافقات مسجّلة: {result.summary.consent_records} — صفوف مستوردة: {result.summary.rows_imported}
          </p>
          <div className="mt-4 space-y-2">
            {result.rows.map((row, i) => (
              <p key={i} className="text-sm">
                {row.sheet} — صف {row.row} ({kindLabel(row.kind)}): {importRowStatusLabel(row.status)}
              </p>
            ))}
          </div>
          <p className="mt-4 text-sm text-bn-muted">
            الأطفال الجدد ظاهرين في قائمة الأطفال بأكوادهم.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/children" className="bn-btn-primary !px-5 !py-2 text-sm">
              عرض قائمة الأطفال
            </Link>
            <button type="button" className="bn-btn-secondary !px-5 !py-2 text-sm" onClick={resetAll}>
              استيراد ملف آخر
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
