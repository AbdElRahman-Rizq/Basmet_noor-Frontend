import { useAuth } from '../auth/AuthContext'

export function DashboardPage() {
  const { user } = useAuth()
  return (
    <div className="bn-card p-6">
      <h1 className="text-xl">لوحة التحكم</h1>
      <p className="mt-2 text-bn-ink">
        مرحبًا {user?.name}، هذه الصفحة الرئيسية للوحة الإدارة.
      </p>
    </div>
  )
}
