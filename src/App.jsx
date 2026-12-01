import { useEffect } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { getCurrentUser } from './lib/habitStore.js'
import { useAppState } from './components/useStore.js'
import { ToastProvider } from './components/Toasts.jsx'
import AppShell from './components/AppShell.jsx'
import AuthPage from './components/pages/AuthPage.jsx'
import DashboardPage from './components/pages/DashboardPage.jsx'
import HabitsPage from './components/pages/HabitsPage.jsx'
import HabitDetailPage from './components/pages/HabitDetailPage.jsx'
import InsightsPage from './components/pages/InsightsPage.jsx'
import SettingsPage from './components/pages/SettingsPage.jsx'
import { BrandMark, IconArrowLeft, IconSprout } from './components/icons.jsx'

function RootRedirect() {
  return <Navigate to={getCurrentUser() ? '/dashboard' : '/login'} replace />
}

function PublicOnly({ children }) {
  return getCurrentUser() ? <Navigate to="/dashboard" replace /> : children
}

function RequireAuth() {
  const location = useLocation()
  if (!getCurrentUser()) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }
  return <Outlet />
}

function NotFound() {
  const user = getCurrentUser()
  return (
    <div className="grid min-h-dvh place-items-center bg-paper px-4 py-10">
      <div className="card w-full max-w-md p-7 text-center sm:p-9">
        <BrandMark className="mx-auto h-12 w-12" />
        <p className="eyebrow mt-5">404</p>
        <h1 className="mt-2 text-3xl text-ink">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Tautan ini mungkin sudah berpindah. Mari kembali ke tempat yang
          paling berguna.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Link to={user ? '/dashboard' : '/login'} className="btn btn-primary">
            {user ? <IconSprout className="h-4 w-4" /> : <IconArrowLeft className="h-4 w-4" />}
            {user ? 'Ke dashboard' : 'Ke halaman masuk'}
          </Link>
          <Link to="/" className="btn btn-secondary">
            Halaman awal
          </Link>
        </div>
      </div>
    </div>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

export default function App() {
  const state = useAppState()

  return (
    <ToastProvider sessionKey={state?.sessionUserId ?? null}>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route
          path="/login"
          element={
            <PublicOnly>
              <AuthPage key="login" mode="login" />
            </PublicOnly>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnly>
              <AuthPage key="register" mode="register" />
            </PublicOnly>
          }
        />

        <Route element={<RequireAuth />}>
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/habits" element={<HabitsPage />} />
            <Route path="/habits/:id" element={<HabitDetailPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </ToastProvider>
  )
}
