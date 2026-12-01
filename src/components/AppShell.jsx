import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { getCurrentUser, logout } from '../lib/habitStore.js'
import { useAppState } from './useStore.js'
import { initials } from './format.js'
import {
  BrandMark,
  IconChart,
  IconHome,
  IconList,
  IconLogout,
  IconSettings,
} from './icons.jsx'
import { useToast } from './Toasts.jsx'

const navigation = [
  { to: '/dashboard', label: 'Dashboard', icon: IconHome },
  { to: '/habits', label: 'Habit', icon: IconList },
  { to: '/insights', label: 'Insights', icon: IconChart },
  { to: '/settings', label: 'Pengaturan', icon: IconSettings },
]

export default function AppShell() {
  useAppState()
  const user = getCurrentUser()
  const navigate = useNavigate()
  const toast = useToast()

  if (!user) return null

  function handleLogout() {
    logout()
    toast('Kamu sudah keluar. Sampai jumpa!', 'success')
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface/70 px-5 py-6 lg:flex">
        <Link to="/dashboard" className="flex items-center gap-3">
          <BrandMark className="h-10 w-10" />
          <span>
            <span className="block font-display text-xl leading-tight text-ink">
              Ritme
            </span>
            <span className="block text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-muted">
              Habit tracker
            </span>
          </span>
        </Link>

        <nav aria-label="Navigasi utama" className="mt-8 flex flex-col gap-1">
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-brand text-cream shadow-sm'
                      : 'text-muted hover:bg-brand-soft hover:text-brand-strong'
                  }`
                }
              >
                <Icon className="h-[18px] w-[18px]" />
                {item.label}
              </NavLink>
            )
          })}
        </nav>

        <div className="mt-auto pt-6">
          <div className="rounded-2xl border border-line bg-paper/70 p-3.5">
            <div className="flex items-center gap-3">
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand-strong"
                aria-hidden="true"
              >
                {initials(user.fullName)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  {user.fullName}
                </p>
                <p className="truncate text-xs text-muted">{user.email}</p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-ghost mt-2 w-full justify-start"
          >
            <IconLogout className="h-[18px] w-[18px]" />
            Keluar
          </button>
          <p className="mt-3 px-1 text-[0.68rem] leading-relaxed text-muted">
            Data tersimpan hanya di perangkat ini.
          </p>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <Link to="/dashboard" className="flex items-center gap-2.5">
              <BrandMark className="h-9 w-9" />
              <span className="font-display text-xl text-ink">Ritme</span>
            </Link>
            <div className="flex items-center gap-1">
              <NavLink
                to="/settings"
                aria-label="Buka pengaturan akun"
                title={user.fullName}
                className="grid h-11 w-11 place-items-center rounded-full text-sm font-bold text-brand-strong hover:bg-brand-soft"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-soft">
                  {initials(user.fullName)}
                </span>
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-icon text-muted hover:bg-brand-soft hover:text-ink"
                aria-label="Keluar dari akun"
              >
                <IconLogout className="h-5 w-5" />
              </button>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10"
        >
          <Outlet />
        </main>

        <nav
          aria-label="Navigasi utama"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
        >
          <div className="safe-bottom mx-auto grid max-w-md grid-cols-4 px-2 pt-1">
            {navigation.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[0.67rem] font-semibold transition-colors ${
                      isActive ? 'text-brand' : 'text-muted hover:text-ink'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`grid h-7 w-11 place-items-center rounded-full transition-colors ${
                          isActive ? 'bg-brand-soft' : ''
                        }`}
                      >
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              )
            })}
          </div>
        </nav>
      </div>
    </div>
  )
}
