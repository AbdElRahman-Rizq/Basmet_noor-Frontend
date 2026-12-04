import { api } from './client'
import type {
  ImportConsentInput,
  ImportPreview,
  ImportRegistrationName,
  ImportResult,
} from './types'

export interface ImportPreviewInput {
  file: File
  paperConsentsConfirmed: boolean
  consents: ImportConsentInput[]
  registrationNames: ImportRegistrationName[]
}

export interface ImportConfirmInput {
  paperConsentsConfirmed: boolean
  consents: ImportConsentInput[]
  registrationNames: ImportRegistrationName[]
}

/**
 * Builds the multipart body for the preview endpoint. Laravel parses the
 * bracket keys (`consents[0][consent_type_id]`, `registration_names[0][row]`,
 * …) into nested arrays. Top-level `child_name` / `parent_name` are never
 * sent — names travel only inside `registration_names[]` (D-056).
 */
function buildPreviewForm(input: ImportPreviewInput): FormData {
  const form = new FormData()
  form.append('file', input.file)
  form.append('paper_consents_confirmed', input.paperConsentsConfirmed ? '1' : '0')
  input.consents.forEach((consent, index) => {
    form.append(`consents[${index}][consent_type_id]`, consent.consent_type_id)
    form.append(`consents[${index}][consent_version]`, consent.consent_version)
    form.append(`consents[${index}][consent_text_snapshot]`, consent.consent_text_snapshot)
    if (consent.accepted_at !== undefined && consent.accepted_at !== '') {
      form.append(`consents[${index}][accepted_at]`, consent.accepted_at)
    }
  })
  input.registrationNames.forEach((entry, index) => {
    form.append(`registration_names[${index}][row]`, String(entry.row))
    form.append(`registration_names[${index}][child_name]`, entry.child_name)
    form.append(`registration_names[${index}][parent_name]`, entry.parent_name)
  })
  return form
}

export const importsApi = {
  /**
   * POST /api/v1/imports/preview — multipart upload. Requires
   * `children.create`. Returns the value-free preview plus a session token;
   * nothing is written. The token is spent by one confirm call.
   */
  preview: (input: ImportPreviewInput) =>
    api.postForm<ImportPreview>('/imports/preview', buildPreviewForm(input)),

  /**
   * POST /api/v1/imports/{token}/confirm — JSON, no file (the workbook comes
   * from the preview session). Requires `children.create`. The same consents
   * and `registration_names` must be re-supplied: names are never retained
   * between preview and confirmation. Returns 201 on success; 404 means the
   * session expired or was already used, 409 means it is already imported.
   */
  confirm: (token: string, input: ImportConfirmInput) =>
    api.post<ImportResult>(`/imports/${encodeURIComponent(token)}/confirm`, {
      paper_consents_confirmed: input.paperConsentsConfirmed,
      consents: input.consents,
      registration_names: input.registrationNames,
    }),
}
