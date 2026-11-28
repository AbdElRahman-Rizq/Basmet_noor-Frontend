import { useAuth } from '../auth/AuthContext'

export function DashboardPage() {
  const { user } = useAuth()
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <h1 className="text-xl font-bold text-slate-900">لوحة التحكم</h1>
      <p className="mt-2 text-slate-600">
        مرحبًا {user?.name}، هذه الصفحة الرئيسية للوحة الإدارة.
      </p>
    </div>
  )
}
