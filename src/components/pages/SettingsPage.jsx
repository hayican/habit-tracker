import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  deleteAccount,
  getCurrentUser,
  logout,
  updateProfile,
} from '../../lib/habitStore.js'
import { useAppState } from '../useStore.js'
import { firstName, initials } from '../format.js'
import { FormField, Spinner, Switch } from '../Field.jsx'
import ConfirmDialog from '../ConfirmDialog.jsx'
import {
  IconInfo,
  IconLogout,
  IconTrash,
} from '../icons.jsx'
import { useToast } from '../Toasts.jsx'

const BASE_TIMEZONES = [
  { value: 'Asia/Jakarta', label: 'WIB · Asia/Jakarta' },
  { value: 'Asia/Makassar', label: 'WITA · Asia/Makassar' },
  { value: 'Asia/Jayapura', label: 'WIT · Asia/Jayapura' },
]

export default function SettingsPage() {
  useAppState()
  const navigate = useNavigate()
  const toast = useToast()
  const user = getCurrentUser()

  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [timezone, setTimezone] = useState(user?.timezone ?? 'Asia/Jakarta')
  const [remindersEnabled, setRemindersEnabled] = useState(
    user?.remindersEnabled ?? true,
  )
  const [pending, setPending] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [serverError, setServerError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const timezoneOptions = useMemo(() => {
    if (!user?.timezone) return BASE_TIMEZONES
    if (BASE_TIMEZONES.some((option) => option.value === user.timezone)) {
      return BASE_TIMEZONES
    }
    return [
      ...BASE_TIMEZONES,
      { value: user.timezone, label: user.timezone },
    ]
  }, [user?.timezone])

  if (!user) return null

  async function handleSave(event) {
    event.preventDefault()
    if (pending) return

    setPending(true)
    setServerError('')
    setFieldErrors({})

    try {
      const result = await updateProfile({
        fullName: fullName.trim(),
        timezone,
        remindersEnabled,
      })

      if (!result.ok) {
        setServerError(
          result.error?.message || 'Pengaturan belum tersimpan. Coba lagi.',
        )
        setFieldErrors(result.error?.fields ?? {})
        setPending(false)
        return
      }

      setFullName(result.data.fullName)
      setTimezone(result.data.timezone)
      setRemindersEnabled(result.data.remindersEnabled)
      setPending(false)
      toast('Pengaturan tersimpan.')
    } catch {
      setServerError('Pengaturan belum tersimpan. Coba lagi sebentar lagi.')
      setPending(false)
    }
  }

  function handleLogout() {
    logout()
    toast('Kamu sudah keluar. Data tetap tersimpan di perangkat ini.', 'info')
    navigate('/login', { replace: true })
  }

  async function handleDeleteAccount() {
    if (deleting) return
    setDeleting(true)

    try {
      const result = await deleteAccount()

      if (!result.ok) {
        toast(result.error?.message || 'Akun belum bisa dihapus.', 'error')
        setDeleting(false)
        return
      }

      toast('Akun dan seluruh datanya sudah dihapus.', 'success')
      navigate('/register', { replace: true })
    } catch {
      toast('Akun belum bisa dihapus. Coba lagi sebentar lagi.', 'error')
      setDeleting(false)
    }
  }

  return (
    <div>
      <header>
        <p className="eyebrow">Pengaturan</p>
        <h1 className="mt-2 text-3xl leading-tight text-ink sm:text-4xl">
          Akun & preferensi
        </h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
          Sesuaikan nama, zona waktu, dan pengingat. Semua data tersimpan di
          browser ini.
        </p>
      </header>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)]">
        <section className="card p-5 sm:p-6" aria-labelledby="profile-title">
          <div className="flex items-center gap-3 border-b border-line/70 pb-5">
            <span
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-soft text-base font-bold text-brand-strong"
              aria-hidden="true"
            >
              {initials(user.fullName)}
            </span>
            <div className="min-w-0">
              <h2 id="profile-title" className="text-xl text-ink">
                Profil
              </h2>
              <p className="truncate text-sm text-muted">{user.email}</p>
            </div>
          </div>

          <form onSubmit={handleSave} noValidate className="mt-5 space-y-5">
            {serverError ? (
              <p
                role="alert"
                className="rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-3 text-sm text-danger"
              >
                {serverError}
              </p>
            ) : null}

            <FormField
              id="settings-name"
              label="Nama lengkap"
              error={fieldErrors.fullName}
              hint="Nama ini muncul di sapaan dashboard."
            >
              <input
                id="settings-name"
                type="text"
                className="input"
                autoComplete="name"
                maxLength={80}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={
                  fieldErrors.fullName
                    ? 'settings-name-error'
                    : 'settings-name-hint'
                }
              />
            </FormField>

            <FormField
              id="settings-timezone"
              label="Zona waktu"
              error={fieldErrors.timezone}
              hint="Menentukan tanggal “hari ini”, awal minggu, dan jam pengingat. Perubahan langsung berlaku setelah disimpan."
            >
              <select
                id="settings-timezone"
                className="input"
                value={timezone}
                onChange={(event) => setTimezone(event.target.value)}
                aria-invalid={Boolean(fieldErrors.timezone)}
                aria-describedby={
                  fieldErrors.timezone
                    ? 'settings-timezone-error'
                    : 'settings-timezone-hint'
                }
              >
                {timezoneOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>

            <div className="rounded-xl border border-line bg-paper/50 p-4">
              <Switch
                id="settings-reminders"
                label="Pengingat dalam aplikasi"
                description="Tampilkan banner pengingat di dashboard saat jam pengingat habit sudah lewat. Banner otomatis tidak muncul di hari istirahat atau setelah check-in."
                checked={remindersEnabled}
                onChange={setRemindersEnabled}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={pending}
                aria-busy={pending}
                className="btn btn-primary"
              >
                {pending ? <Spinner /> : null}
                {pending ? 'Menyimpan…' : 'Simpan perubahan'}
              </button>
            </div>
          </form>
        </section>

        <div className="space-y-4">
          <section className="card p-5" aria-labelledby="session-title">
            <h2 id="session-title" className="text-xl text-ink">
              Sesi
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Keluar hanya mengakhiri sesi. Habit dan riwayat tetap ada saat kamu
              masuk lagi.
            </p>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-secondary mt-4 w-full justify-start"
            >
              <IconLogout className="h-4 w-4" />
              Keluar dari akun
            </button>
          </section>

          <section className="card p-5" aria-labelledby="privacy-title">
            <div className="flex items-start gap-2.5">
              <IconInfo className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
              <div>
                <h2 id="privacy-title" className="text-xl text-ink">
                  Privasi data
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Data akun, habit, check-in, dan refleksi disimpan lokal di
                  browser ini. Tidak dikirim ke server.
                </p>
              </div>
            </div>
          </section>

          <section
            className="rounded-2xl border border-danger/20 bg-danger-soft/60 p-5"
            aria-labelledby="danger-title"
          >
            <h2 id="danger-title" className="text-xl text-danger">
              Hapus akun
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-danger/90">
              Seluruh habit, check-in, refleksi, dan pengingat milik akun ini
              akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.
            </p>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="btn btn-danger mt-4 w-full"
            >
              <IconTrash className="h-4 w-4" />
              Hapus akun & semua data
            </button>
          </section>
        </div>
      </div>

      {confirmDelete ? (
        <ConfirmDialog
          title="Hapus akun dan semua data?"
          description={`Semua data milik ${firstName(user.fullName)} akan dihapus permanen, termasuk habit, check-in, refleksi, dan pengingat. Setelah ini kamu tidak bisa masuk lagi dengan akun tersebut.`}
          confirmLabel="Hapus akun permanen"
          requirePhrase="HAPUS"
          pending={deleting}
          onConfirm={handleDeleteAccount}
          onCancel={() => {
            if (!deleting) setConfirmDelete(false)
          }}
        />
      ) : null}
    </div>
  )
}
