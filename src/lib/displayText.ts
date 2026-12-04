import type { ApiError } from '../api'

/**
 * Arabic display text for values that arrive in English from the backend
 * (role names, case statuses, error codes) or are system codes shown raw.
 *
 * The backend answers in English (envelope messages, validation messages,
 * preview reasons — D-068 notwithstanding), so the UI never shows a backend
 * message or code directly: every user-visible string goes through these
 * maps, and anything unmapped falls back to a generic Arabic sentence.
 */

/** Display name for a backend role enum (SUPER_ADMIN, CO_ADMIN, …). */
export function roleLabel(roleName: string | null | undefined): string {
  switch (roleName) {
    case 'SUPER_ADMIN':
      return 'مدير النظام'
    case 'CO_ADMIN':
      return 'مدير مساعد'
    case 'RECEPTION':
      return 'موظف الاستقبال'
    case 'SPECIALIST':
      return 'أخصائي'
    case 'PARENT':
      return 'ولي أمر'
    default:
      return 'دور غير معروف'
  }
}

/**
 * Display name for a case status. The status vocabulary is undecided
 * (P-05 open) and the column is null on every real case; the three values
 * below are the only ones the backend tests ever write, and anything else
 * is shown as unknown rather than in English.
 */
export function caseStatusLabel(status: string | null | undefined): string {
  if (status === null || status === undefined || status === '') return '—'
  switch (status) {
    case 'open':
      return 'مفتوحة'
    case 'active':
      return 'نشطة'
    case 'in_progress':
      return 'قيد التنفيذ'
    default:
      return 'حالة غير معروفة'
  }
}

/** Arabic labels for backend field keys (workbook mapping, error fields). */
export const FIELD_LABELS: Record<string, string> = {
  child_name: 'اسم الطفل',
  parent_name: 'اسم ولي الأمر',
  child_code: 'رمز الطفل',
  child_id: 'الطفل',
  parent_id: 'ولي الأمر',
  age: 'العمر',
  nationality: 'الجنسية',
  neighborhood: 'الحي',
  initial_problem: 'المشكلة المبدئية',
  knowledge_source: 'مصدر المعرفة',
  identity_verified: 'التحقق من الهوية',
  identity_number: 'رقم الهوية',
  date_of_birth: 'تاريخ الميلاد',
  city: 'المدينة',
  phone: 'رقم الهاتف',
  mother_phone: 'هاتف الأم',
  inquiry_type: 'نوع الاستفسار',
  registration_path: 'مسار التسجيل',
  proposed_assessment_type: 'نوع التقييم المقترح',
  registration_date: 'تاريخ التسجيل',
  recorded_at: 'تاريخ التسجيل',
  department: 'القسم',
  data_registrar: 'مسجّل البيانات',
  notes: 'ملاحظات',
  appointment_day: 'يوم الموعد',
  appointment_date: 'تاريخ الموعد',
  appointment_time: 'وقت الموعد',
  appointment_type: 'نوع الموعد',
  branch: 'الفرع',
  branch_id: 'الفرع',
  specialist: 'الأخصائي',
  specialist_id: 'الأخصائي',
  status: 'الحالة',
  priority: 'الأولوية',
  report_file: 'ملف التقرير',
  consents: 'الموافقات',
}

export function fieldLabel(field: string): string | null {
  return FIELD_LABELS[field] ?? null
}

/**
 * Arabic sentence for a workbook preview row error, keyed by its backend
 * code. The backend `message` is a composite English string
 * ("Sheet: …, Row: …, Field: …, Error: …") and is never shown.
 */
export function previewRowErrorMessage(error: { code: string; field: string }): string {
  const label = fieldLabel(error.field)
  switch (error.code) {
    case 'NAME_REQUIRED':
      if (error.field === 'child_name') return 'اسم الطفل مطلوب — بدونه لا يمكن اشتقاق رمز الطفل.'
      if (error.field === 'parent_name') return 'اسم ولي الأمر مطلوب — بدونه لا يمكن اشتقاق رمز الطفل.'
      return 'الاسم مطلوب لاشتقاق رمز الطفل.'
    case 'NAME_UNCONFIRMABLE':
      if (error.field === 'child_name')
        return 'اسم الطفل لا يطابق قواعد اشتقاق الرمز — يجب أن يحتوي على حرفين لاتينيين على الأقل.'
      if (error.field === 'parent_name')
        return 'اسم ولي الأمر لا يطابق قواعد اشتقاق الرمز — يجب أن يحتوي على حرفين لاتينيين على الأقل.'
      return 'الاسم لا يطابق قواعد اشتقاق الرمز.'
    case 'UNSUPPORTED_VALUE':
      return label ? `قيمة «${label}» غير مدعومة.` : 'قيمة غير مدعومة.'
    case 'UNSUPPORTED_FIELD':
      return label ? `الحقل «${label}» غير مدعوم في الاستمارة المعتمدة.` : 'حقل غير مدعوم في الاستمارة المعتمدة.'
    case 'FIELD_REQUIRES_DECISION':
      return label ? `الحقل «${label}» يحتاج قرارًا معتمدًا قبل استيراده.` : 'حقل يحتاج قرارًا معتمدًا قبل استيراده.'
    case 'APPOINTMENT_TYPE_UNSUPPORTED':
      return 'نوع الموعد غير مدعوم — تُستورد مواعيد التقييم فقط.'
    case 'STATUS_UNSUPPORTED':
      return 'لا توجد قائمة حالات معتمدة للمواعيد.'
    case 'BRANCH_REQUIRES_LINKAGE':
      return 'يجب تحديد الفرع من الربط الصريح.'
    case 'SPECIALIST_REQUIRES_LINKAGE':
      return 'يجب تحديد الأخصائي من الربط الصريح.'
    case 'APPOINTMENT_LINKAGE_REQUIRED':
      return 'يجب ربط الموعد بطفل موجود.'
    case 'PARENT_NOT_FOUND':
      return 'حساب ولي الأمر المربوط غير متاح.'
    case 'CHILD_NOT_FOUND':
      return 'الطفل المربوط غير موجود.'
    case 'BRANCH_NOT_FOUND':
      return 'الفرع المربوط غير موجود.'
    case 'SPECIALIST_NOT_FOUND':
      return 'الأخصائي المربوط غير موجود.'
    case 'KNOWLEDGE_SOURCE_NOT_FOUND':
      return 'لا يوجد مصدر معرفة نشط يطابق هذه القيمة.'
    case 'PAPER_CONSENT_NOT_CONFIRMED':
      return 'يجب تأكيد وجود الموافقات الورقية.'
    case 'CONSENTS_REQUIRED':
      return 'يجب تسجيل كل الموافقات الورقية المطلوبة.'
    case 'CONSENT_TYPES_NOT_CONFIGURED':
      return 'لا توجد أنواع موافقات مطلوبة معتمدة.'
    case 'CONSENT_DUPLICATE':
      return 'كل نوع موافقة يُسجَّل مرة واحدة فقط.'
    case 'CONSENT_TYPE_INVALID':
      return 'واحد أو أكثر من الموافقات لا يطابق نوعًا معتمدًا.'
    case 'CONSENTS_INCOMPLETE':
      return 'يجب تسجيل كل الموافقات المطلوبة.'
    case 'CONSENT_DATE_INVALID':
      return 'تاريخ قبول الموافقة لا يمكن أن يكون في المستقبل.'
    case 'IMPORT_NAME_ROW_UNKNOWN':
      return 'الاسم المؤقت يشير إلى صف غير موجود في شيت التسجيل.'
    default:
      return 'خطأ في هذا الصف.'
  }
}

/**
 * Arabic text for a backend preview notice, matched on the exact English
 * string (the notices are fixed constants in the backend). Unknown notices
 * return null and are not rendered, so no English ever reaches the screen.
 */
export function previewNoticeMessage(notice: string): string | null {
  switch (notice) {
    case 'The receipt worksheet is detected but is never parsed or imported.':
      return 'شيت الإيصال موجود لكنه لا يُقرأ ولا يُستورد أبدًا.'
    case 'Child and parent names are used only to derive the system child code; they are never stored, logged, or returned.':
      return 'أسماء الطفل وولي الأمر تُستخدم لاشتقاق رمز الطفل فقط، ولا تُخزَّن ولا تُسجَّل ولا تُعرض.'
    case 'Transient names supplied for registration rows must be supplied again at confirmation; they are never retained.':
      return 'يجب إدخال الأسماء المؤقتة لصفوف التسجيل مرة أخرى عند التأكيد، لأنها لا تُحفظ.'
    case 'Parent linkage is optional; a child may be created without a parent account.':
      return 'ربط ولي الأمر اختياري؛ يمكن إنشاء الطفل بدون حساب ولي أمر.'
    case 'No child-level duplicate identity key is approved; only system codes, consents, and import-session idempotency are enforced.':
      return 'لا يوجد مفتاح معتمد لمنع تكرار الطفل؛ تُفرض فقط أكواد النظام والموافقات وعدم تكرار جلسة الاستيراد.'
    case 'Only assessment appointments can be imported; workbook appointment type, status, priority, and department values are unsupported.':
      return 'تُستورد مواعيد التقييم فقط؛ قيم نوع الموعد والحالة والأولوية والقسم في الملف غير مدعومة.'
    case 'The workbook contains macros. Macros were not executed.':
      return 'الملف يحتوي على ماكروز — لم يتم تنفيذها.'
    default:
      return null
  }
}

/** Arabic label for an import result row status (the backend sends 'created'). */
export function importRowStatusLabel(status: string): string {
  switch (status) {
    case 'created':
      return 'تم إنشاؤه'
    default:
      return 'حالة غير معروفة'
  }
}

/**
 * Arabic message for a top-level API error, keyed by its backend code.
 * The backend envelope message is English and is never shown.
 */
export function apiErrorMessage(err: ApiError): string {
  switch (err.code) {
    case 'INVALID_CREDENTIALS':
      return 'بيانات الدخول غير صحيحة.'
    case 'UNAUTHENTICATED':
      return 'يلزم تسجيل الدخول أولًا.'
    case 'FORBIDDEN':
      return 'لا تملك صلاحية تنفيذ هذا الإجراء.'
    case 'NOT_FOUND':
      return 'العنصر المطلوب غير موجود.'
    case 'VALIDATION_ERROR':
      return 'تحقق من البيانات المدخلة.'
    case 'TOO_MANY_REQUESTS':
      return 'محاولات كثيرة — حاول مرة أخرى لاحقًا.'
    case 'SERVER_ERROR':
      return 'حدث خطأ في الخادم. حاول مرة أخرى.'
    case 'NETWORK_ERROR':
      return 'تعذّر الاتصال بالخادم. تحقق من اتصالك بالشبكة.'
    case 'UNKNOWN_ERROR':
      return 'حدث خطأ غير متوقع. حاول مرة أخرى.'
    case 'METHOD_NOT_ALLOWED':
      return 'هذه العملية غير مسموحة.'
    case 'CONFLICT':
      return 'تعارض مع بيانات موجودة.'
    case 'BAD_REQUEST':
      return 'الطلب غير صالح.'
    case 'SERVICE_UNAVAILABLE':
      return 'الخدمة غير متاحة حاليًا. حاول لاحقًا.'
    case 'HTTP_ERROR':
      return 'حدث خطأ غير متوقع. حاول مرة أخرى.'
    case 'CASE_NOT_ASSIGNED':
      return 'الحالة غير مُسندة لأخصائي بعد.'
    case 'CASE_ALREADY_ASSIGNED':
      return 'الحالة مُسندة بالفعل.'
    case 'CHILD_NAME_UNCONFIRMABLE':
      return 'يجب أن يحتوي كل اسم على حرفين لاتينيين على الأقل — يُشتق رمز الطفل منهما.'
    case 'IMPORT_ROWS_INELIGIBLE':
      return 'توجد صفوف غير جاهزة للاستيراد بعد — أعد المعاينة وتأكد من أن كل الصفوف جاهزة.'
    case 'IMPORT_RECORD_UNSUPPORTED':
      return 'الملف يحتوي على نوع سجل لا يمكن استيراده.'
    case 'CONSENT_TYPES_NOT_CONFIGURED':
      return 'لا توجد أنواع موافقات مطلوبة معتمدة.'
    case 'CONSENT_DUPLICATE':
      return 'كل نوع موافقة يُسجَّل مرة واحدة فقط.'
    case 'CONSENT_TYPE_INVALID':
      return 'واحد أو أكثر من الموافقات لا يطابق نوعًا معتمدًا.'
    case 'CONSENTS_INCOMPLETE':
      return 'يجب تسجيل كل الموافقات المطلوبة.'
    case 'CONSENT_DATE_INVALID':
      return 'تاريخ قبول الموافقة لا يمكن أن يكون في المستقبل.'
    default:
      return 'حدث خطأ غير متوقع. حاول مرة أخرى.'
  }
}

/**
 * Arabic message for one backend validation detail, keyed by the field
 * pattern (numeric indexes stripped). Backend detail messages are English
 * (Laravel defaults + custom messages), so they are never shown as-is.
 * Server-only rules get their specific sentence; everything else gets a
 * generic per-field message — client-side validation already covers the
 * usual required/min/max cases in Arabic.
 */
export function validationFieldMessage(key: string): string {
  const normalized = key.replace(/\.\d+\./g, '.*.')
  if (normalized.endsWith('.consent_version') || normalized === 'consent_version')
    return 'إصدار الموافقة يحدده النظام.'
  if (normalized.endsWith('.consent_text_snapshot') || normalized === 'consent_text_snapshot')
    return 'نص الموافقة يحدده النظام.'
  if (normalized.endsWith('.accepted_by_user_id') || normalized === 'accepted_by_user_id')
    return 'القبول الرقمي للموافقات غير مدعوم.'
  if (normalized.endsWith('.recorded_by_user_id') || normalized === 'recorded_by_user_id')
    return 'المسجِّل يحدده النظام.'
  if (normalized === 'parent_id') return 'حساب ولي الأمر المختار غير متاح.'
  if (normalized === 'file') return 'ملف الاستمارة غير صالح.'
  return 'القيمة غير صالحة.'
}

/**
 * Dates are entered as plain text (`يوم/شهر/سنة`) instead of a native date
 * input: the browser renders a native date input's placeholder in the
 * browser's own language (`mm/dd/yyyy`), which the page cannot localize.
 * Accepts `dd/mm/yyyy`, `dd-mm-yyyy`, or a pasted ISO `yyyy-mm-dd` and
 * returns an ISO date, or null when the text is not a real calendar date.
 */
export function parseDisplayDate(text: string): string | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  const dmy = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (dmy) {
    const [, d, m, y] = dmy
    const day = Number(d)
    const month = Number(m)
    const year = Number(y)
    const date = new Date(Date.UTC(year, month - 1, day))
    if (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    ) {
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
    }
    return null
  }
  const iso = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (iso) {
    const [, y, m, d] = iso
    const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)))
    if (
      date.getUTCFullYear() === Number(y) &&
      date.getUTCMonth() === Number(m) - 1 &&
      date.getUTCDate() === Number(d)
    ) {
      return trimmed
    }
  }
  return null
}

/** ISO `yyyy-mm-dd` → `dd/mm/yyyy` for display; empty stays empty. */
export function toDisplayDate(iso: string | undefined): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return ''
  return `${d}/${m}/${y}`
}
