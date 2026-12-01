import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  archiveHabit,
  deleteHabit,
  getCurrentUser,
  getHabitDetail,
  unarchiveHabit,
} from '../../lib/habitStore.js'
import { monthKeyOf, todayKey } from '../../lib/dates.js'
import { useAppState } from '../useStore.js'
import {
  formatDateKey,
  formatPercent,
  moodLabel,
  shiftMonthKey,
  weekdayLong,
} from '../format.js'
import MonthCalendar from '../MonthCalendar.jsx'
import HabitFormModal from '../HabitFormModal.jsx'
import ConfirmDialog from '../ConfirmDialog.jsx'
import EmptyState from '../EmptyState.jsx'
import {
  IconArchive,
  IconArrowLeft,
  IconClock,
  IconPencil,
  IconTrash,
  IconUndo,
} from '../icons.jsx'
import { useToast } from '../Toasts.jsx'

function Stat({ label, value, hint }) {
  return (
    <div className="card p-4">
      <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-muted">
        {label}
      </p>
      <p className="mt-2 font-display text-2xl leading-none text-ink">
        {value}
      </p>
      {hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  )
}

export default function HabitDetailPage() {
  const { id } = useParams()
  const state = useAppState()
  const navigate = useNavigate()
  const toast = useToast()
  const user = getCurrentUser()

  const timezone = user?.timezone || 'Asia/Jakarta'
  const currentMonth = monthKeyOf(todayKey(timezone))
  const [monthKey, setMonthKey] = useState(currentMonth)
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    setMonthKey(currentMonth)
  }, [id, currentMonth])

  const detail = useMemo(() => {
    try {
      return getHabitDetail({ habitId: id, monthKey })
    } catch {
      return null
    }
  }, [state, id, monthKey])

  if (!user) return null

  if (!detail) {
    return (
      <div>
        <Link
          to="/habits"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <IconArrowLeft className="h-4 w-4" />
          Semua habit
        </Link>
        <div className="mt-4">
          <EmptyState
            title="Habit tidak ditemukan"
            description="Habit ini mungkin sudah dihapus, atau tidak tersedia untuk akun yang sedang masuk."
          >
            <Link to="/habits" className="btn btn-primary">
              Kembali ke daftar habit
            </Link>
          </EmptyState>
        </div>
      </div>
    )
  }

  const { habit, reminder, reflections, month } = detail
  const nextDisabled = monthKey >= currentMonth

  function handleArchive() {
    const result = habit.isArchived
      ? unarchiveHabit(habit.id)
      : archiveHabit(habit.id)

    if (!result.ok) {
      toast(result.error?.message || 'Habit belum bisa diubah.', 'error')
      return
    }

    toast(
      habit.isArchived
        ? 'Habit dipulihkan ke daftar aktif.'
        : 'Habit diarsipkan. Riwayatnya tetap tersimpan.',
    )
  }

  function handleDelete() {
    const result = deleteHabit(habit.id)

    if (!result.ok) {
      toast(result.error?.message || 'Habit belum bisa dihapus.', 'error')
      return
    }

    setConfirmDelete(false)
    toast('Habit dan seluruh riwayatnya dihapus permanen.')
    navigate('/habits', { replace: true })
  }

  return (
    <div>
      <Link
        to="/habits"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <IconArrowLeft className="h-4 w-4" />
        Semua habit
      </Link>

      <header className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">Detail habit</p>
          <h1 className="mt-2 break-words text-3xl leading-tight text-ink sm:text-4xl">
            {habit.name}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {habit.weeklyTarget}× per minggu
            {habit.restDays.length
              ? ` · istirahat ${habit.restDays
                  .map((day) => weekdayLong(day))
                  .join(', ')}`
              : ' · tanpa hari istirahat'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="btn btn-secondary"
          >
            <IconPencil className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            onClick={handleArchive}
            className="btn btn-secondary"
          >
            {habit.isArchived ? (
              <IconUndo className="h-4 w-4" />
            ) : (
              <IconArchive className="h-4 w-4" />
            )}
            {habit.isArchived ? 'Pulihkan' : 'Arsipkan'}
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="btn btn-ghost text-danger hover:bg-danger-soft hover:text-danger"
          >
            <IconTrash className="h-4 w-4" />
            Hapus
          </button>
        </div>
      </header>

      {habit.isArchived ? (
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-warn/25 bg-warn-soft px-4 py-3.5 text-sm text-warn">
          <IconArchive className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="leading-relaxed">
            Habit ini diarsipkan. Riwayat tetap bisa dibaca, tetapi tidak muncul
            di dashboard, skor, insights, atau pengingat.
          </p>
        </div>
      ) : null}

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Skor minggu ini" value={formatPercent(detail.weekScore)} />
        <Stat label="Skor bulan ini" value={formatPercent(detail.monthScore)} />
        <Stat label="Total check-in" value={String(detail.totalCheckIns)} />
        <Stat
          label="Pengingat"
          value={reminder ? reminder.reminderTime : '—'}
          hint={
            reminder
              ? reminder.isActive
                ? 'Pengingat aktif'
                : 'Pengingat nonaktif'
              : 'Tanpa pengingat'
          }
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <MonthCalendar
          days={month.days}
          monthKey={month.monthKey}
          onPrevMonth={() =>
            setMonthKey((current) => shiftMonthKey(current, -1))
          }
          onNextMonth={() =>
            setMonthKey((current) => shiftMonthKey(current, 1))
          }
          nextDisabled={nextDisabled}
        />

        <section
          className="card p-4 sm:p-6"
          aria-labelledby="reflections-title"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow">Refleksi</p>
              <h2 id="reflections-title" className="mt-1 text-xl text-ink">
                Catatan perjalanan
              </h2>
            </div>
            <span className="chip chip-neutral">{reflections.length}</span>
          </div>

          {reflections.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-line bg-paper/40 px-4 py-6 text-center">
              <IconClock className="mx-auto h-5 w-5 text-muted" />
              <p className="mt-2 text-sm font-medium text-ink">
                Belum ada refleksi
              </p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Refleksi bisa ditambahkan setelah check-in di dashboard.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {reflections.map((reflection) => (
                <li
                  key={reflection.id}
                  className="rounded-xl border border-line/70 bg-paper/40 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">
                      {formatDateKey(reflection.logDate)}
                    </p>
                    {reflection.mood ? (
                      <span className="chip chip-neutral">
                        {moodLabel(reflection.mood)}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-muted">
                    {reflection.note || 'Tanpa catatan.'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {editing ? (
        <HabitFormModal habit={habit} onClose={() => setEditing(false)} />
      ) : null}

      {confirmDelete ? (
        <ConfirmDialog
          title={`Hapus “${habit.name}”?`}
          description="Habit, seluruh check-in, refleksi, dan pengingatnya akan dihapus permanen. Tindakan ini tidak bisa dibatalkan."
          confirmLabel="Hapus permanen"
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      ) : null}
    </div>
  )
}
