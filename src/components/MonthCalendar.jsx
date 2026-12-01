import { weekdayOfKey } from '../lib/dates.js'
import {
  formatDateKey,
  formatMonthKey,
  weekdayShort,
} from './format.js'
import { IconChevronLeft, IconChevronRight } from './icons.jsx'

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7]

export default function MonthCalendar({
  days,
  monthKey,
  onPrevMonth,
  onNextMonth,
  nextDisabled,
}) {
  const leading = days.length ? weekdayOfKey(days[0].dateKey) - 1 : 0

  return (
    <section className="card p-4 sm:p-6" aria-labelledby="calendar-title">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Kalender</p>
          <h2 id="calendar-title" className="mt-1 text-xl text-ink">
            {formatMonthKey(monthKey)}
          </h2>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={onPrevMonth}
            className="btn-icon border border-line bg-surface text-muted hover:bg-paper hover:text-ink"
            aria-label="Bulan sebelumnya"
          >
            <IconChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            disabled={nextDisabled}
            className="btn-icon border border-line bg-surface text-muted hover:bg-paper hover:text-ink"
            aria-label="Bulan berikutnya"
          >
            <IconChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        className="mt-5 grid grid-cols-7 gap-1 text-center text-[0.65rem] font-bold uppercase tracking-wide text-muted"
        aria-hidden="true"
      >
        {WEEKDAYS.map((weekday) => (
          <span key={weekday}>{weekdayShort(weekday)}</span>
        ))}
      </div>

      <ol
        className="mt-2 grid grid-cols-7 gap-1"
        aria-label={`Hari di bulan ${formatMonthKey(monthKey)}`}
      >
        {Array.from({ length: leading }, (_, index) => (
          <li key={`leading-${index}`} aria-hidden="true" />
        ))}
        {days.map((day) => {
          const tone = day.isFuture
            ? 'bg-paper/40 text-muted/65'
            : day.log
              ? 'bg-brand-soft text-ink'
              : day.isRestDay
                ? 'bg-warn-soft/60 text-ink'
                : 'bg-surface text-ink'
          const border = day.isRestDay
            ? 'border-dashed border-warn/45'
            : 'border-line/70'
          const label = [
            formatDateKey(day.dateKey),
            day.log ? 'sudah check-in' : 'belum check-in',
            day.isRestDay ? 'hari istirahat' : null,
            day.isToday ? 'hari ini' : null,
            day.isFuture ? 'akan datang' : null,
          ]
            .filter(Boolean)
            .join(', ')

          return (
            <li
              key={day.dateKey}
              className={`relative flex min-h-11 flex-col items-center justify-center rounded-xl border text-xs sm:min-h-12 sm:text-sm ${border} ${tone} ${
                day.isToday
                  ? 'font-bold ring-2 ring-brand ring-offset-1 ring-offset-surface'
                  : ''
              }`}
            >
              <span className="sr-only">{label}</span>
              <span
                aria-hidden="true"
                className="font-medium tabular-nums leading-none"
              >
                {Number(day.dateKey.slice(-2))}
              </span>
              {day.log ? (
                <span
                  aria-hidden="true"
                  className="mt-1 h-1.5 w-1.5 rounded-full bg-brand"
                />
              ) : day.isRestDay ? (
                <span
                  aria-hidden="true"
                  className="mt-1 h-1 w-1 rounded-full bg-warn/70"
                />
              ) : null}
            </li>
          )
        })}
      </ol>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
          Selesai
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3 w-3 rounded border border-dashed border-warn/60 bg-warn-soft"
            aria-hidden="true"
          />
          Hari istirahat
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3 w-3 rounded border-2 border-brand"
            aria-hidden="true"
          />
          Hari ini
        </span>
      </div>
    </section>
  )
}
