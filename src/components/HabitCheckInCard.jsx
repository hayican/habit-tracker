import { Link } from 'react-router-dom'
import { formatPercent, moodLabel } from './format.js'
import {
  IconCheck,
  IconPencil,
  IconUndo,
} from './icons.jsx'
import { Spinner } from './Field.jsx'

export default function HabitCheckInCard({
  item,
  pending,
  onCheckIn,
  onUndo,
  onReflect,
}) {
  const {
    habit,
    isRestDay,
    log,
    reflection,
    weekCheckIns,
    effectiveTarget,
    weekScore,
  } = item
  const progress =
    typeof weekScore === 'number'
      ? Math.min(100, Math.max(0, weekScore))
      : 0

  return (
    <article
      className={`card p-4 transition-colors sm:p-5 ${
        log ? 'border-brand/30' : ''
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/habits/${habit.id}`}
              className="font-display text-lg font-semibold leading-snug text-ink underline-offset-4 hover:underline"
            >
              {habit.name}
            </Link>
            {isRestDay ? (
              <span className="chip chip-warn">Hari istirahat</span>
            ) : null}
            {log ? (
              <span className="chip chip-brand">
                <IconCheck className="h-3.5 w-3.5" />
                Tercatat
              </span>
            ) : null}
          </div>

          <p className="mt-1.5 text-sm text-muted">
            {weekCheckIns} dari {effectiveTarget} check-in minggu ini
            {isRestDay ? ' · tetap boleh dicatat' : ''}
          </p>

          <div className="mt-3 flex items-center gap-3">
            <div
              className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-line/70"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="w-12 shrink-0 text-right text-xs font-semibold text-muted">
              {formatPercent(weekScore)}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center sm:pl-2">
          {log ? (
            <button
              type="button"
              onClick={onUndo}
              disabled={pending}
              aria-busy={pending}
              aria-label={`Batalkan check-in ${habit.name}`}
              className="btn btn-secondary w-full sm:w-auto"
            >
              {pending ? (
                <Spinner />
              ) : (
                <IconUndo className="h-4 w-4" />
              )}
              {pending ? 'Memproses…' : 'Batalkan'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onCheckIn}
              disabled={pending}
              aria-busy={pending}
              aria-label={`Check-in ${habit.name}`}
              className="btn btn-primary w-full sm:w-auto"
            >
              {pending ? (
                <Spinner />
              ) : (
                <IconCheck className="h-4 w-4" />
              )}
              {pending ? 'Menyimpan…' : 'Check-in'}
            </button>
          )}
        </div>
      </div>

      {log ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line/70 pt-3 text-sm">
          {reflection ? (
            <>
              {reflection.mood ? (
                <span className="chip chip-neutral">
                  {moodLabel(reflection.mood)}
                </span>
              ) : null}
              <span className="min-w-0 flex-1 truncate text-muted">
                {reflection.note
                  ? `“${reflection.note}”`
                  : 'Refleksi tersimpan tanpa catatan.'}
              </span>
              <button
                type="button"
                onClick={onReflect}
                className="btn btn-ghost min-h-11 px-2 font-semibold text-brand hover:bg-transparent hover:underline"
              >
                <IconPencil className="h-3.5 w-3.5" />
                Ubah refleksi
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onReflect}
              className="btn btn-ghost min-h-11 px-2 font-semibold text-brand hover:bg-transparent hover:underline"
            >
              <IconPencil className="h-3.5 w-3.5" />
              Tambah refleksi
            </button>
          )}
        </div>
      ) : null}
    </article>
  )
}
