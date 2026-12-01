import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  archiveHabit,
  deleteHabit,
  getHabitReminder,
  listHabits,
  unarchiveHabit,
} from '../../lib/habitStore.js'
import { useAppState } from '../useStore.js'
import { weekdayLong } from '../format.js'
import HabitFormModal from '../HabitFormModal.jsx'
import ConfirmDialog from '../ConfirmDialog.jsx'
import EmptyState from '../EmptyState.jsx'
import {
  IconArchive,
  IconClock,
  IconPencil,
  IconPlus,
  IconTrash,
  IconUndo,
} from '../icons.jsx'
import { useToast } from '../Toasts.jsx'

export default function HabitsPage() {
  const state = useAppState()
  const location = useLocation()
  const toast = useToast()

  const [tab, setTab] = useState('active')
  const [formTarget, setFormTarget] = useState(() =>
    location.state?.create ? { habit: null } : null,
  )
  const [deleteTarget, setDeleteTarget] = useState(null)

  const habits = useMemo(() => {
    try {
      return listHabits({ includeArchived: true }).map((habit) => {
        let reminder = null
        try {
          reminder = getHabitReminder(habit.id)
        } catch {
          reminder = null
        }
        return { habit, reminder }
      })
    } catch {
      return []
    }
  }, [state])

  const activeHabits = habits.filter(({ habit }) => !habit.isArchived)
  const archivedHabits = habits.filter(({ habit }) => habit.isArchived)
  const visibleHabits = tab === 'active' ? activeHabits : archivedHabits

  function handleArchive(habit) {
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
    if (!deleteTarget) return
    const result = deleteHabit(deleteTarget.id)

    if (!result.ok) {
      toast(result.error?.message || 'Habit belum bisa dihapus.', 'error')
      return
    }

    setDeleteTarget(null)
    toast('Habit dan seluruh riwayatnya dihapus permanen.')
  }

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">Kelola</p>
          <h1 className="mt-2 text-3xl leading-tight text-ink sm:text-4xl">
            Habitmu
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
            Atur target mingguan dan hari istirahat. Tidak ada target yang harus
            sempurna, hanya ritme yang bisa kamu jaga.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormTarget({ habit: null })}
          className="btn btn-primary self-start sm:self-auto"
        >
          <IconPlus className="h-4 w-4" />
          Tambah habit
        </button>
      </header>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter daftar habit"
          className="inline-flex rounded-full border border-line bg-surface p-1"
        >
          <button
            type="button"
            aria-pressed={tab === 'active'}
            onClick={() => setTab('active')}
            className={`flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
              tab === 'active'
                ? 'bg-ink text-paper'
                : 'text-muted hover:text-ink'
            }`}
          >
            Aktif
            <span
              className={`rounded-full px-1.5 py-0.5 text-[0.68rem] ${
                tab === 'active'
                  ? 'bg-paper/20 text-paper'
                  : 'bg-paper text-muted'
              }`}
            >
              {activeHabits.length}
            </span>
          </button>
          <button
            type="button"
            aria-pressed={tab === 'archived'}
            onClick={() => setTab('archived')}
            className={`flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
              tab === 'archived'
                ? 'bg-ink text-paper'
                : 'text-muted hover:text-ink'
            }`}
          >
            Arsip
            <span
              className={`rounded-full px-1.5 py-0.5 text-[0.68rem] ${
                tab === 'archived'
                  ? 'bg-paper/20 text-paper'
                  : 'bg-paper text-muted'
              }`}
            >
              {archivedHabits.length}
            </span>
          </button>
        </div>
        <p className="text-sm text-muted">
          {tab === 'active'
            ? 'Habit aktif muncul di dashboard.'
            : 'Riwayat arsip tetap bisa dibuka.'}
        </p>
      </div>

      {visibleHabits.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={tab === 'archived' ? IconArchive : undefined}
            title={
              tab === 'archived'
                ? 'Arsip masih kosong'
                : 'Belum ada habit aktif'
            }
            description={
              tab === 'archived'
                ? 'Habit yang kamu arsipkan akan muncul di sini tanpa menghapus riwayatnya.'
                : 'Mulai dari satu kebiasaan kecil yang ingin kamu jaga minggu ini.'
            }
          >
            {tab === 'active' ? (
              <button
                type="button"
                onClick={() => setFormTarget({ habit: null })}
                className="btn btn-primary"
              >
                <IconPlus className="h-4 w-4" />
                Buat habit pertama
              </button>
            ) : null}
          </EmptyState>
        </div>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {visibleHabits.map(({ habit, reminder }) => (
            <li key={habit.id}>
              <article className="card flex h-full flex-col p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/habits/${habit.id}`}
                      className="font-display text-lg font-semibold leading-snug text-ink underline-offset-4 hover:underline"
                    >
                      {habit.name}
                    </Link>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      {habit.weeklyTarget}× per minggu
                      {habit.restDays.length
                        ? ` · istirahat ${habit.restDays
                            .map((day) => weekdayLong(day))
                            .join(', ')}`
                        : ' · tanpa hari istirahat'}
                    </p>
                  </div>
                  {habit.isArchived ? (
                    <span className="chip chip-neutral shrink-0">
                      Diarsipkan
                    </span>
                  ) : null}
                </div>

                <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
                  <IconClock className="h-4 w-4 shrink-0" />
                  {reminder
                    ? `Pengingat pukul ${reminder.reminderTime}`
                    : 'Tanpa pengingat'}
                </p>

                <div className="mt-auto flex flex-wrap items-center gap-1 border-t border-line/70 pt-3">
                  {!habit.isArchived ? (
                    <button
                      type="button"
                      onClick={() => setFormTarget({ habit })}
                      className="btn btn-ghost px-3"
                    >
                      <IconPencil className="h-4 w-4" />
                      Edit
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => handleArchive(habit)}
                    className="btn btn-ghost px-3"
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
                    onClick={() => setDeleteTarget(habit)}
                    className="btn btn-ghost ml-auto px-3 text-danger hover:bg-danger-soft hover:text-danger"
                    aria-label={`Hapus permanen ${habit.name}`}
                  >
                    <IconTrash className="h-4 w-4" />
                    Hapus
                  </button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      {formTarget ? (
        <HabitFormModal
          habit={formTarget.habit}
          onClose={() => setFormTarget(null)}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title={`Hapus “${deleteTarget.name}”?`}
          description="Habit, seluruh check-in, refleksi, dan pengingatnya akan dihapus permanen. Tindakan ini tidak bisa dibatalkan."
          confirmLabel="Hapus permanen"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      ) : null}
    </div>
  )
}
