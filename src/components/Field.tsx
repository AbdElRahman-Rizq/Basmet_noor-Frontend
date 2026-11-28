import type { ReactNode } from 'react'

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-b border-bn-border py-3">
      <dt className="text-xs font-bold text-bn-muted">{label}</dt>
      <dd className="mt-1 break-words font-semibold text-bn-ink">{children}</dd>
    </div>
  )
}
