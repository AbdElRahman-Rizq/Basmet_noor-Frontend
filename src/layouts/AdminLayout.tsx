import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Logo } from '../components/Logo'
import { roleLabel } from '../lib/displayText'

const NAV_ITEMS = [
  { to: '/', label: 'لوحة التحكم', end: true },
  { to: '/children', label: 'الأطفال' },
  { to: '/cases', label: 'الحالات' },
]

export function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen bg-bn-cream">
      <aside className="flex w-64 flex-col border-e border-bn-border bg-bn-white">
        <div className="border-b border-bn-border px-5 py-4">
          <Logo className="h-11 w-auto" />
          <span className="mt-1 block text-xs font-semibold text-bn-muted">لوحة الإدارة</span>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `block rounded-xl px-4 py-2 text-sm font-bold transition ${
                  isActive
                    ? 'bg-bn-green-tint text-bn-green-dark'
                    : 'text-bn-muted hover:bg-bn-cream hover:text-bn-dark'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-bn-border bg-bn-white px-6 py-3">
          <div className="text-sm text-bn-muted">
            {user?.role && (
              <span className="me-2 rounded-lg bg-bn-green-tint px-2 py-0.5 text-xs font-bold text-bn-green-dark">
                {roleLabel(user.role?.name)}
              </span>
            )}
            <span className="font-bold text-bn-dark">{user?.name}</span>
          </div>
          <button
            onClick={handleLogout}
            className="bn-btn-secondary !px-5 !py-2 text-sm"
          >
            تسجيل الخروج
          </button>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
