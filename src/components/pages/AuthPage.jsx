import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { login, register } from '../../lib/habitStore.js'
import {
  BrandMark,
  IconAlert,
  IconArrowLeft,
  IconCheck,
  IconEye,
  IconEyeOff,
  IconInfo,
} from '../icons.jsx'
import { FormField, Spinner } from '../Field.jsx'

const FEATURES = [
  'Skor konsistensi mingguan, bukan streak yang rapuh',
  'Target dan hari istirahat sesuai ritmemu',
  'Refleksi singkat untuk melihat pola diri',
]

function errorMessage(error) {
  return error?.message || 'Terjadi kendala. Coba lagi sebentar lagi.'
}

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const navigate = useNavigate()
  const location = useLocation()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)
  const [serverError, setServerError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  async function handleSubmit(event) {
    event.preventDefault()
    if (pending) return

    const nextFieldErrors = {}
    if (isRegister && !fullName.trim()) {
      nextFieldErrors.fullName = 'Nama lengkap wajib diisi.'
    }
    if (!email.trim()) nextFieldErrors.email = 'Email wajib diisi.'
    if (!password) nextFieldErrors.password = 'Password wajib diisi.'

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors)
      setServerError('Lengkapi kolom yang ditandai.')
      return
    }

    setPending(true)
    setServerError('')
    setFieldErrors({})

    try {
      const result = isRegister
        ? await register({
            fullName: fullName.trim(),
            email: email.trim(),
            password,
          })
        : await login({ email: email.trim(), password })

      if (!result.ok) {
        setServerError(errorMessage(result.error))
        setFieldErrors(result.error?.fields ?? {})
        setPending(false)
        return
      }

      const requested = location.state?.from
      const destination =
        typeof requested === 'string' &&
        requested.startsWith('/') &&
        !requested.startsWith('/login') &&
        !requested.startsWith('/register')
          ? requested
          : '/dashboard'

      navigate(destination, { replace: true })
    } catch {
      setServerError('Terjadi kendala saat menghubungi penyimpanan. Coba lagi.')
      setPending(false)
    }
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <section className="auth-art relative hidden overflow-hidden px-10 py-10 text-cream lg:flex lg:flex-col xl:px-14">
        <div
          className="pointer-events-none absolute -right-28 -top-28 h-96 w-96 rounded-full border border-cream/15"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full border border-cream/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-10 top-1/3 h-2 w-2 rounded-full bg-cream/40"
          aria-hidden="true"
        />

        <Link
          to="/"
          className="relative z-10 inline-flex w-fit items-center gap-3"
        >
          <BrandMark light className="h-11 w-11" />
          <span>
            <span className="block font-display text-2xl leading-tight text-cream">
              Ritme
            </span>
            <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-cream/70">
              Habit tracker
            </span>
          </span>
        </Link>

        <div className="relative z-10 my-auto max-w-lg py-14">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-cream/75">
            Progress over streak
          </p>
          <h1 className="mt-4 text-5xl leading-[1.06] text-cream xl:text-[3.6rem]">
            Konsisten tanpa harus sempurna.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-cream/85">
            Catat kebiasaan dengan target yang fleksibel, lihat persentase
            konsistensi, dan pahami ritme terbaikmu sendiri.
          </p>

          <ul className="mt-9 space-y-4">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-cream/30 bg-cream/10 text-cream">
                  <IconCheck className="h-3.5 w-3.5" />
                </span>
                <span className="text-sm leading-relaxed text-cream/90">
                  {feature}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex items-center justify-between gap-4 border-t border-cream/15 pt-5 text-xs text-cream/75">
          <span>Satu langkah kecil tetap berarti.</span>
          <span>Data lokal di perangkatmu.</span>
        </div>
      </section>

      <section className="flex min-h-dvh flex-col px-4 py-5 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between gap-3 lg:hidden">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <BrandMark className="h-9 w-9" />
            <span className="font-display text-xl text-ink">Ritme</span>
          </Link>
          <span className="text-xs font-medium text-muted">Habit tracker</span>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8 sm:py-12">
          <div className="card p-5 sm:p-8">
            <p className="eyebrow">{isRegister ? 'Mulai' : 'Masuk'}</p>
            <h1 className="mt-2 text-3xl text-ink sm:text-[2rem]">
              {isRegister
                ? 'Buat ruang untuk ritmemu'
                : 'Selamat datang kembali'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {isRegister
                ? 'Satu akun lokal untuk mencatat kebiasaan dan melihat perkembanganmu.'
                : 'Lanjutkan dari langkah terakhir. Tidak ada target yang harus sempurna.'}
            </p>

            {serverError ? (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-3 text-sm text-danger"
              >
                <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            ) : null}

            <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
              {isRegister ? (
                <FormField
                  id="auth-name"
                  label="Nama lengkap"
                  error={fieldErrors.fullName}
                >
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    className="input"
                    placeholder="Nama panggilanmu"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    aria-describedby={
                      fieldErrors.fullName ? 'auth-name-error' : undefined
                    }
                  />
                </FormField>
              ) : null}

              <FormField id="auth-email" label="Email" error={fieldErrors.email}>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  className="input"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={
                    fieldErrors.email ? 'auth-email-error' : undefined
                  }
                />
              </FormField>

              <FormField
                id="auth-password"
                label="Password"
                error={fieldErrors.password}
                hint={isRegister ? 'Minimal 8 karakter.' : undefined}
              >
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      isRegister ? 'new-password' : 'current-password'
                    }
                    className="input pr-12"
                    placeholder={isRegister ? 'Buat password' : 'Passwordmu'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password
                        ? 'auth-password-error'
                        : isRegister
                          ? 'auth-password-hint'
                          : undefined
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="btn-icon absolute inset-y-0 right-0 text-muted hover:bg-surface hover:text-ink"
                    aria-label={
                      showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword ? (
                      <IconEyeOff className="h-[18px] w-[18px]" />
                    ) : (
                      <IconEye className="h-[18px] w-[18px]" />
                    )}
                  </button>
                </div>
              </FormField>

              <button
                type="submit"
                className="btn btn-primary mt-2 w-full"
                disabled={pending}
                aria-busy={pending}
              >
                {pending ? <Spinner /> : null}
                {pending
                  ? 'Memproses…'
                  : isRegister
                    ? 'Buat akun'
                    : 'Masuk'}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-muted">
              {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
              <Link
                to={isRegister ? '/login' : '/register'}
                className="font-semibold text-brand underline-offset-4 hover:underline"
              >
                {isRegister ? 'Masuk di sini' : 'Buat akun baru'}
              </Link>
            </p>
          </div>

          <div className="mt-5 flex items-start justify-center gap-2 text-center text-xs leading-relaxed text-muted">
            <IconInfo className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Data akun disimpan di browser ini. Ini demo lokal, bukan layanan
              cloud.
            </p>
          </div>

          <Link
            to="/"
            className="mx-auto mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
          >
            <IconArrowLeft className="h-4 w-4" />
            Kembali ke awal
          </Link>
        </div>
      </section>
    </div>
  )
}
