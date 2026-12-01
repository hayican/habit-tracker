import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  checkIn,
  getCurrentUser,
  getDashboard,
  listHabits,
  undoCheckIn,
} from '../../lib/habitStore.js'
import {
  endOfWeekKey,
  shiftDateKey,
  startOfWeekKey,
  todayKey,
} from '../../lib/dates.js'
import { useAppState } from '../useStore.js'
import {
  firstName,
  formatDateRange,
  formatFullDateKey,
  greeting,
} from '../format.js'
import ScoreSummary from '../ScoreSummary.jsx'
import HabitCheckInCard from '../HabitCheckInCard.jsx'
import ReflectionPrompt from '../ReflectionPrompt.jsx'
import ConfirmDialog from '../ConfirmDialog.jsx'
import EmptyState from '../EmptyState.jsx'
import { IconAlert, IconClock, IconPlus, IconX } from '../icons.jsx'
import { useToast } from '../Toasts.jsx'

export default function DashboardPage() {
  const state = useAppState()
  const toast = useToast()
  const user = getCurrentUser()

  const [view, setView] = useState('today')
  const [pendingId, setPendingId] = useState(null)
  const [undoTarget, setUndoTarget] = useState(null)
  const [reflectionTarget, setReflectionTarget] = useState(null)
  const [dismissedReminders, setDismissedReminders] = useState([])
  const [announcement, setAnnouncement] = useState('')

  const timezone = user?.timezone || 'Asia/Jakarta'
  const today = todayKey(timezone)
  const dateKey = view === 'yesterday' ? shiftDateKey(today, -1) : today

  const dashboard = useMemo(() => {
    try {
      return getDashboard({ dateKey })
    } catch {
      return null
    }
  }, [state, dateKey])

  const activeHabits = useMemo(() => {
    try {
      return listHabits()
    } catch {
      return []
    }
  }, [state])

  if (!user) return null

  if (!dashboard) {
    return (
      <div role="alert" className="card p-6 sm:p-8">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-danger-soft text-danger">
          <IconAlert className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-2xl text-ink">Dashboard belum bisa dimuat</h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
          Ada kendala saat membaca data hari ini. Data yang sudah tersimpan
          tetap aman.
        </p>
        <Link to="/habits" className="btn btn-primary mt-5">
          Buka daftar habit
        </Link>
      </div>
    )
  }

  const weekStart = startOfWeekKey(dateKey)
  const weekEnd = endOfWeekKey(dateKey)
  const completed = dashboard.habits.filter((item) => item.log).length
  const visibleReminders = dashboard.reminders.filter(
    (reminder) => !dismissedReminders.includes(reminder.habitId),
  )

  async function handleCheckIn(item) {
    if (pendingId) return
    setPendingId(item.habit.id)

    try {
      const result = await checkIn(item.habit.id, dateKey)
      if (!result.ok) {
        toast(
          result.error?.message || 'Check-in belum tersimpan. Coba lagi.',
          'error',
        )
        return
      }
      setAnnouncement(`Check-in ${item.habit.name} tersimpan.`)
      setReflectionTarget({
        habit: item.habit,
        log: result.data,
        reflection: null,
      })
    } catch {
      toast('Check-in belum tersimpan. Coba lagi sebentar lagi.', 'error')
    } finally {
      setPendingId(null)
    }
  }

  async function performUndo(item, force) {
    setPendingId(item.habit.id)

    try {
      const result = await undoCheckIn(item.habit.id, dateKey, { force })
      if (!result.ok) {
        toast(
          result.error?.message || 'Check-in belum bisa dibatalkan.',
          'error',
        )
        return
      }
      setAnnouncement(`Check-in ${item.habit.name} dibatalkan.`)
      toast('Check-in dibatalkan.', 'info')
    } catch {
      toast('Check-in belum bisa dibatalkan. Coba lagi.', 'error')
    } finally {
      setPendingId(null)
      setUndoTarget(null)
    }
  }

  function handleUndo(item) {
    if (item.reflection) {
      setUndoTarget(item)
      return
    }
    void performUndo(item, false)
  }

  function openReflection(item) {
    if (!item.log) return
    setReflectionTarget({
      habit: item.habit,
      log: item.log,
      reflection: item.reflection,
    })
  }

  function dismissReminders() {
    setDismissedReminders((current) => [
      ...new Set([
        ...current,
        ...visibleReminders.map((reminder) => reminder.habitId),
      ]),
    ])
  }

  let emptyTitle = 'Belum ada habit aktif'
  let emptyDescription =
    'Mulai dari satu langkah kecil. Buat habit dengan target yang realistis, lalu catat saat kamu siap.'

  if (dashboard.habits.length === 0 && activeHabits.length > 0) {
    emptyTitle =
      view === 'yesterday'
        ? 'Belum ada catatan untuk kemarin'
        : 'Belum ada habit yang bisa dicatat hari ini'
    emptyDescription =
      view === 'yesterday'
        ? 'Habit yang baru dibuat hari ini belum bisa dicatat mundur. Coba cek catatan hari ini.'
        : 'Habit yang sudah aktif akan muncul di sini sesuai tanggal mulai dan zona waktumu.'
  }

  return (
    <div>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">Dashboard</p>
          <h1 className="mt-2 text-3xl leading-tight text-ink sm:text-4xl">
            {greeting(timezone)}, {firstName(user.fullName)}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {formatFullDateKey(dateKey)} · zona waktu {timezone}
          </p>
        </div>
        <Link
          to="/habits"
          state={{ create: true }}
          className="btn btn-secondary self-start sm:self-auto"
        >
          <IconPlus className="h-4 w-4" />
          Tambah habit
        </Link>
      </header>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Pilih tanggal dashboard"
          className="inline-flex w-full max-w-xs rounded-full border border-line bg-surface p-1"
        >
          <button
            type="button"
            aria-pressed={view === 'today'}
            onClick={() => setView('today')}
            className={`min-h-11 flex-1 rounded-full px-4 text-sm font-semibold transition-colors ${
              view === 'today'
                ? 'bg-ink text-paper'
                : 'text-muted hover:text-ink'
            }`}
          >
            Hari ini
          </button>
          <button
            type="button"
            aria-pressed={view === 'yesterday'}
            onClick={() => setView('yesterday')}
            className={`min-h-11 flex-1 rounded-full px-4 text-sm font-semibold transition-colors ${
              view === 'yesterday'
                ? 'bg-ink text-paper'
                : 'text-muted hover:text-ink'
            }`}
          >
            Kemarin
          </button>
        </div>
        <p className="text-sm text-muted">
          {view === 'yesterday'
            ? 'Catatan susulan untuk kemarin.'
            : 'Satu ketukan sudah cukup.'}
        </p>
      </div>

      <div className="mt-4">
        <ScoreSummary
          score={dashboard.score}
          previousScore={dashboard.previousScore}
          delta={dashboard.delta}
          periodLabel={`Minggu ${formatDateRange(weekStart, weekEnd)}`}
        />
      </div>

      {visibleReminders.length > 0 ? (
        <section
          aria-labelledby="reminder-title"
          className="mt-4 flex items-start gap-3 rounded-2xl border border-warn/25 bg-warn-soft p-4 text-warn"
        >
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface/70"
            aria-hidden="true"
          >
            <IconClock className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id="reminder-title"
              className="font-display text-lg leading-snug text-ink"
            >
              Pengingat lembut
            </h2>
            <p className="mt-1 text-sm leading-relaxed">
              Waktunya mampir sebentar ke habit berikut. Tidak apa-apa mulai
              kecil.
            </p>
            <ul className="mt-2.5 flex flex-wrap gap-1.5">
              {visibleReminders.map((reminder) => (
                <li
                  key={reminder.habitId}
                  className="chip max-w-full whitespace-normal border border-warn/20 bg-surface/70 text-left text-warn"
                >
                  {reminder.name} · pukul {reminder.reminderTime}
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={dismissReminders}
            className="btn-icon -mr-1 -mt-1 shrink-0 text-warn hover:bg-surface/70"
            aria-label="Tutup pengingat hari ini"
          >
            <IconX className="h-5 w-5" />
          </button>
        </section>
      ) : null}

      <section className="mt-8" aria-labelledby="daily-habits-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="eyebrow">Daftar habit</p>
            <h2
              id="daily-habits-title"
              className="mt-1 text-2xl text-ink sm:text-3xl"
            >
              {view === 'today' ? 'Untuk hari ini' : 'Untuk kemarin'}
            </h2>
          </div>
          {dashboard.habits.length > 0 ? (
            <p className="text-sm font-medium text-muted">
              {completed} dari {dashboard.habits.length} tercatat
            </p>
          ) : null}
        </div>

        <div className="mt-4 space-y-3">
          {dashboard.habits.length === 0 ? (
            <EmptyState
              title={emptyTitle}
              description={emptyDescription}
            >
              <Link
                to="/habits"
                state={{ create: true }}
                className="btn btn-primary"
              >
                <IconPlus className="h-4 w-4" />
                Buat habit
              </Link>
              {view === 'yesterday' ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setView('today')}
                >
                  Lihat hari ini
                </button>
              ) : null}
            </EmptyState>
          ) : (
            dashboard.habits.map((item) => (
              <HabitCheckInCard
                key={item.habit.id}
                item={item}
                pending={pendingId === item.habit.id}
                onCheckIn={() => handleCheckIn(item)}
                onUndo={() => handleUndo(item)}
                onReflect={() => openReflection(item)}
              />
            ))
          )}
        </div>
      </section>

      {undoTarget ? (
        <ConfirmDialog
          title={`Batalkan check-in ${undoTarget.habit.name}?`}
          description="Check-in ini sudah punya catatan refleksi. Membatalkan check-in akan menghapus log beserta refleksinya."
          confirmLabel="Batalkan & hapus"
          pending={pendingId === undoTarget.habit.id}
          onConfirm={() => performUndo(undoTarget, true)}
          onCancel={() => {
            if (!pendingId) setUndoTarget(null)
          }}
        />
      ) : null}

      {reflectionTarget ? (
        <ReflectionPrompt
          habitName={reflectionTarget.habit.name}
          log={reflectionTarget.log}
          reflection={reflectionTarget.reflection}
          onClose={() => setReflectionTarget(null)}
        />
      ) : null}
    </div>
  )
}
