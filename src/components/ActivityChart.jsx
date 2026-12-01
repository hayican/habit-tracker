import { weekdayOfKey } from '../lib/dates.js'
import { formatDateKey, weekdayShort } from './format.js'

export default function ActivityChart({ data, range }) {
  const max = Math.max(1, ...data.map((day) => day.count))

  return (
    <div>
      <div
        role="group"
        aria-label="Grafik aktivitas harian"
        className="flex h-36 items-end gap-1 sm:h-44 sm:gap-1.5"
      >
        {data.map((day) => {
          const height =
            day.count === 0
              ? 3
              : Math.max(10, Math.round((day.count / max) * 100))
          return (
            <div
              key={day.dateKey}
              className="flex h-full min-w-0 flex-1 items-end justify-center"
            >
              <div
                role="img"
                aria-label={`${formatDateKey(day.dateKey)}: ${day.count} check-in`}
                title={`${formatDateKey(day.dateKey)} · ${day.count} check-in`}
                className={`w-full max-w-7 rounded-t-md ${
                  day.count > 0 ? 'bg-brand' : 'bg-line'
                }`}
                style={{ height: `${height}%` }}
              />
            </div>
          )
        })}
      </div>

      <div className="mt-2 flex gap-1 sm:gap-1.5">
        {data.map((day) => {
          const dayNumber = Number(day.dateKey.slice(-2))
          const showMonthLabel = dayNumber === 1 || dayNumber % 5 === 0
          return (
            <div
              key={day.dateKey}
              className="min-w-0 flex-1 text-center text-[0.62rem] font-medium text-muted"
            >
              {range === 'week' ? (
                <>
                  <span className="block">
                    {weekdayShort(weekdayOfKey(day.dateKey))}
                  </span>
                  <span className="mt-0.5 block font-bold text-ink">
                    {day.count}
                  </span>
                </>
              ) : (
                <span className="block">{showMonthLabel ? dayNumber : '\u00A0'}</span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
