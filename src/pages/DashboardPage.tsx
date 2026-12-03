import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { EMPTY_VALUE, formatDate } from '../lib/format'

/**
 * The demo module is loaded lazily (dynamic import) only when demo mode is
 * on, so a normal production build never ships the fake numbers.
 */
type DemoData = typeof import('../lib/dashboardDummy')

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bn-card p-5">
      <p className="text-sm font-bold text-bn-muted">{label}</p>
      <p className="mt-2 text-3xl font-bold text-bn-green-dark">{value}</p>
    </div>
  )
}

function EmptySection({ title }: { title: string }) {
  return (
    <div className="bn-card p-6">
      <h2 className="text-base">{title}</h2>
      <p className="mt-4 text-sm text-bn-muted">لا توجد بيانات بعد.</p>
    </div>
  )
}

export function DashboardPage() {
  const { user } = useAuth()
  // Demo branch: demo data is ON by default so this branch is presentable
  // out of the box. Set VITE_DEMO_MODE=false to hide it. Do not merge this
  // branch back into feat/children-muse-integration or master — the default
  // there is off on purpose.
  const demoMode = import.meta.env.VITE_DEMO_MODE !== 'false'
  const [demo, setDemo] = useState<DemoData | null>(null)

  useEffect(() => {
    if (!demoMode) return
    let cancelled = false
    import('../lib/dashboardDummy').then((mod) => {
      if (!cancelled) setDemo(mod)
    })
    return () => {
      cancelled = true
    }
  }, [demoMode])

  if (!demoMode) {
    return (
      <div className="space-y-6">
        <div className="bn-card p-6">
          <h1 className="text-xl">لوحة التحكم</h1>
          <p className="mt-2 text-bn-ink">
            مرحبًا {user?.name}، هذه الصفحة الرئيسية للوحة الإدارة.
          </p>
          <p className="mt-1 text-sm text-bn-muted">
            لسه مفيش endpoint للإحصائيات في الـ backend، فمفيش أرقام تتعرض هنا لحد ما يتوفر.
          </p>
        </div>

        <div className="bn-card p-6">
          <h2 className="text-base">الإحصائيات</h2>
          <p className="mt-4 text-sm text-bn-muted">لا توجد بيانات بعد.</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <EmptySection title="أحدث الأطفال المسجّلين" />
          <EmptySection title="أحدث الحالات" />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <EmptySection title="الحالات حسب الفرع" />
          <EmptySection title="تسجيلات الأطفال — آخر 4 أسابيع" />
        </div>
      </div>
    )
  }

  if (!demo) {
    return (
      <div className="space-y-6">
        <div className="bn-card p-6">
          <h1 className="text-xl">لوحة التحكم</h1>
          <p className="mt-2 text-sm text-bn-muted">جارٍ تحميل بيانات العرض…</p>
        </div>
      </div>
    )
  }

  const { CASES_BY_BRANCH, DASHBOARD_STATS, RECENT_CASES, RECENT_CHILDREN, WEEKLY_REGISTRATIONS } =
    demo
  const maxBranchCases = Math.max(...CASES_BY_BRANCH.map((row) => row.count), 1)
  const maxWeekly = Math.max(...WEEKLY_REGISTRATIONS.map((row) => row.count), 1)

  return (
    <div className="space-y-6">
      <div className="bn-card p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl">لوحة التحكم</h1>
          <span className="rounded-lg bg-bn-green-tint px-2 py-0.5 text-xs font-bold text-bn-green-dark">
            بيانات تجريبية للعرض
          </span>
        </div>
        <p className="mt-2 text-bn-ink">
          مرحبًا {user?.name}، هذه الصفحة الرئيسية للوحة الإدارة.
        </p>
        <p className="mt-1 text-sm text-bn-muted">
          الأرقام والقوائم أدناه بيانات تجريبية — لسه مفيش endpoint للإحصائيات في الـ backend.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="الأطفال المسجّلون" value={DASHBOARD_STATS.totalChildren} />
        <StatCard label="الحالات النشطة" value={DASHBOARD_STATS.activeCases} />
        <StatCard label="الحالات غير المُسندة" value={DASHBOARD_STATS.unassignedCases} />
        <StatCard label="الأخصائيون" value={DASHBOARD_STATS.specialists} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="bn-card p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base">أحدث الأطفال المسجّلين</h2>
            <Link to="/children" className="text-sm font-bold text-bn-green-dark hover:underline">
              عرض الكل ←
            </Link>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-bn-border text-bn-muted">
                  <th className="px-3 py-2 text-start font-bold">رمز الطفل</th>
                  <th className="px-3 py-2 text-start font-bold">العمر</th>
                  <th className="px-3 py-2 text-start font-bold">الجنسية</th>
                  <th className="px-3 py-2 text-start font-bold">الحي</th>
                  <th className="px-3 py-2 text-start font-bold">تاريخ التسجيل</th>
                </tr>
              </thead>
              <tbody>
                {RECENT_CHILDREN.map((child) => (
                  <tr key={child.childCode} className="border-b border-bn-border">
                    <td className="px-3 py-2 font-bold text-bn-green-dark">{child.childCode}</td>
                    <td className="px-3 py-2">{child.age}</td>
                    <td className="px-3 py-2">{child.nationality}</td>
                    <td className="px-3 py-2">{child.neighborhood}</td>
                    <td className="px-3 py-2">{formatDate(child.registeredAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bn-card p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base">أحدث الحالات</h2>
            <Link to="/cases" className="text-sm font-bold text-bn-green-dark hover:underline">
              عرض الكل ←
            </Link>
          </div>
          <ul className="mt-4 space-y-3">
            {RECENT_CASES.map((caseFile) => (
              <li
                key={`${caseFile.childCode}-${caseFile.branchName}`}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-bn-border pb-3 text-sm"
              >
                <span className="font-bold text-bn-green-dark">{caseFile.childCode}</span>
                <span>{caseFile.branchName}</span>
                <span>{caseFile.specialistName ?? 'غير مُسندة'}</span>
                <span className="text-bn-muted">
                  {caseFile.assignedAt ? formatDate(caseFile.assignedAt) : EMPTY_VALUE}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="bn-card p-6">
          <h2 className="text-base">الحالات حسب الفرع</h2>
          <ul className="mt-4 space-y-4">
            {CASES_BY_BRANCH.map((row) => (
              <li key={row.branchName}>
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="font-bold">{row.branchName}</span>
                  <span className="font-bold text-bn-green-dark">{row.count}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-bn-green-tint">
                  <div
                    className="h-2 rounded-full bg-bn-green-dark"
                    style={{ width: `${Math.round((row.count / maxBranchCases) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="bn-card p-6">
          <h2 className="text-base">تسجيلات الأطفال — آخر 4 أسابيع</h2>
          <div className="mt-4 flex h-32 items-end gap-4">
            {WEEKLY_REGISTRATIONS.map((row) => (
              <div key={row.weekLabel} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-sm font-bold text-bn-green-dark">{row.count}</span>
                <div
                  className="w-full max-w-16 rounded-t-lg bg-bn-green-dark"
                  style={{ height: `${Math.round((row.count / maxWeekly) * 96)}px` }}
                />
                <span className="text-xs text-bn-muted">{row.weekLabel}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
