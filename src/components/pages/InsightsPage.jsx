import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getInsights } from '../../lib/habitStore.js'
import { useAppState } from '../useStore.js'
import {
  formatDateRange,
  formatPercent,
  formatScore,
  weekdayLong,
} from '../format.js'
import ActivityChart from '../ActivityChart.jsx'
import {
  IconAlert,
  IconChart,
  IconSparkles,
} from '../icons.jsx'

const BLOCKS = [
  { value: 'pagi', label: 'Pagi', time: '05.00–11.59' },
  { value: 'siang', label: 'Siang', time: '12.00–15.59' },
  { value: 'sore', label: 'Sore', time: '16.00–18.59' },
  { value: 'malam', label: 'Malam', time: '19.00–04.59' },
]

const INSIGHT_META = {
  high_achievement: { label: 'Pencapaian', tone: 'chip-brand' },
  declining_trend: { label: 'Tren', tone: 'chip-warn' },
  time_pattern: { label: 'Pola waktu', tone: 'chip-neutral' },
}

function deltaPresentation(delta) {
  if (typeof delta !== 'number' || Number.isNaN(delta)) {
    return { label: 'Belum ada pembanding', tone: 'chip-neutral' }
  }
  if (delta === 0) {
    return { label: 'Sama dengan periode lalu', tone: 'chip-neutral' }
  }
  if (delta > 0) {
    return { label: `Naik ${formatScore(delta)} poin`, tone: 'chip-success' }
  }
  return {
    label: `Turun ${formatScore(Math.abs(delta))} poin`,
    tone: 'chip-warn',
  }
}

function RankingCard({ title, description, items, emptyText, tone }) {
  return (
    <section className="card p-4 sm:p-5">
      <h2 className="text-xl text-ink">{title}</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>

      {items.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line bg-paper/40 px-4 py-5 text-sm leading-relaxed text-muted">
          {emptyText}
        </p>
      ) : (
        <ol className="mt-3 divide-y divide-line/70">
          {items.map((item, index) => (
            <li key={item.habitId} className="flex items-center gap-3 py-3">
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold ${
                  tone === 'success'
                    ? 'bg-brand-soft text-brand-strong'
                    : 'bg-warn-soft text-warn'
                }`}
              >
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <Link
                  to={`/habits/${item.habitId}`}
                  className="block truncate text-sm font-semibold text-ink underline-offset-4 hover:underline"
                >
                  {item.name}
                </Link>
                <p className="text-xs text-muted">{item.checkIns} check-in</p>
              </div>
              <span className="shrink-0 font-display text-lg text-ink">
                {formatPercent(item.score)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

function MiniBars({ rows, emptyText }) {
  const max = Math.max(1, ...rows.map((row) => row.count))

  if (rows.every((row) => row.count === 0)) {
    return (
      <p className="mt-3 text-sm leading-relaxed text-muted">{emptyText}</p>
    )
  }

  return (
    <ul className="mt-3 space-y-2.5">
      {rows.map((row) => {
        const width =
          row.count === 0 ? 0 : Math.max(5, Math.round((row.count / max) * 100))
        const best = row.isBest
        return (
          <li key={row.id}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span
                className={
                  best ? 'font-semibold text-brand-strong' : 'text-ink'
                }
              >
                {row.label}
                {row.time ? (
                  <span className="ml-1.5 text-xs font-normal text-muted">
                    {row.time}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 text-xs font-semibold text-muted">
                {row.count}
              </span>
            </div>
            <div
              className="mt-1.5 h-2 overflow-hidden rounded-full bg-line/60"
              aria-hidden="true"
            >
              <div
                className={`h-full rounded-full ${
                  best ? 'bg-brand' : 'bg-brand/45'
                }`}
                style={{ width: `${width}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export default function InsightsPage() {
  const state = useAppState()
  const [range, setRange] = useState('week')

  const insights = useMemo(() => {
    try {
      return getInsights({ range })
    } catch {
      return null
    }
  }, [state, range])

  if (!insights) {
    return (
      <div role="alert" className="card p-6 sm:p-8">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-danger-soft text-danger">
          <IconAlert className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-2xl text-ink">Insights belum bisa dimuat</h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
          Ada kendala saat membaca data. Coba kembali sebentar lagi.
        </p>
        <Link to="/dashboard" className="btn btn-primary mt-5">
          Kembali ke dashboard
        </Link>
      </div>
    )
  }

  const delta = deltaPresentation(insights.delta)
  const hasScore =
    typeof insights.score === 'number' && !Number.isNaN(insights.score)
  const totalActivity = insights.dailyActivity.reduce(
    (total, day) => total + day.count,
    0,
  )
  const productivity = insights.productivity
  const blockRows = productivity
    ? productivity.blocks.map((block) => {
        const meta = BLOCKS.find((item) => item.value === block.block)
        return {
          id: block.block,
          label: meta?.label ?? block.block,
          time: meta?.time ?? '',
          count: block.count,
          isBest: productivity.bestTimeBlock === block.block,
        }
      })
    : []
  const weekdayRows = productivity
    ? productivity.weekdays.map((row) => ({
        id: String(row.weekday),
        label: weekdayLong(row.weekday),
        count: row.count,
        isBest: productivity.bestWeekday === row.weekday,
      }))
    : []

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">Evaluasi</p>
          <h1 className="mt-2 text-3xl leading-tight text-ink sm:text-4xl">
            Insights
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
            Lihat ritme yang sedang terbentuk. Tidak ada penilaian sempurna di
            sini, hanya pola yang bisa kamu sesuaikan.
          </p>
        </div>

        <div
          role="group"
          aria-label="Pilih rentang insights"
          className="inline-flex self-start rounded-full border border-line bg-surface p-1 sm:self-auto"
        >
          <button
            type="button"
            aria-pressed={range === 'week'}
            onClick={() => setRange('week')}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold transition-colors ${
              range === 'week'
                ? 'bg-ink text-paper'
                : 'text-muted hover:text-ink'
            }`}
          >
            Mingguan
          </button>
          <button
            type="button"
            aria-pressed={range === 'month'}
            onClick={() => setRange('month')}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold transition-colors ${
              range === 'month'
                ? 'bg-ink text-paper'
                : 'text-muted hover:text-ink'
            }`}
          >
            Bulanan
          </button>
        </div>
      </header>

      <section
        className="card mt-6 p-5 sm:p-6"
        aria-labelledby="insights-score-title"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p id="insights-score-title" className="eyebrow">
              Skor {range === 'week' ? 'mingguan' : 'bulanan'}
            </p>
            <div className="mt-2 flex items-end gap-2">
              <span className="font-display text-5xl leading-none text-ink">
                {formatScore(insights.score)}
              </span>
              {hasScore ? (
                <span className="pb-1 text-lg font-semibold text-muted">%</span>
              ) : null}
            </div>
            <p className="mt-2 text-sm text-muted">
              {formatDateRange(insights.periodStart, insights.periodEnd)}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <span className={`chip ${delta.tone}`}>{delta.label}</span>
            <p className="mt-2 text-xs text-muted">
              Periode lalu {formatPercent(insights.previousScore)}
            </p>
          </div>
        </div>
        {!hasScore ? (
          <p className="mt-4 rounded-xl bg-paper/70 px-3.5 py-3 text-sm leading-relaxed text-muted">
            Belum ada habit aktif dengan target pada periode ini. Skor akan
            muncul setelah ada habit yang bisa dihitung.
          </p>
        ) : null}
      </section>

      <div className="mt-4 grid gap-4">
        <section className="card p-4 sm:p-6" aria-labelledby="activity-title">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="eyebrow">Aktivitas</p>
              <h2 id="activity-title" className="mt-1 text-xl text-ink">
                Check-in harian
              </h2>
            </div>
            <p className="text-sm font-medium text-muted">
              Total {totalActivity} check-in
            </p>
          </div>
          <div className="mt-6">
            <ActivityChart data={insights.dailyActivity} range={range} />
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <RankingCard
            title="Paling konsisten"
            description="Habit dengan skor tertinggi pada periode ini."
            items={insights.mostConsistent}
            emptyText="Belum ada habit dengan target yang bisa diberi peringkat pada periode ini."
            tone="success"
          />
          <RankingCard
            title="Paling sering terlewat"
            description="Habit dengan skor terendah. Bisa jadi targetnya perlu disesuaikan."
            items={insights.mostMissed}
            emptyText="Belum ada habit dengan target yang bisa diberi peringkat pada periode ini."
            tone="warn"
          />
        </div>

        {!insights.isUnlocked ? (
          <section className="card p-5 sm:p-7" aria-labelledby="locked-title">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-clay-soft text-clay">
                <IconSparkles className="h-6 w-6" />
              </span>
              <div>
                <p className="eyebrow">Masih pemanasan</p>
                <h2 id="locked-title" className="mt-1 text-2xl text-ink">
                  Pola akan muncul setelah beberapa langkah
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                  Setelah 5 check-in atau 7 hari pemakaian, kami akan menampilkan
                  waktu dan hari paling produktif serta insight singkat. Skor
                  dasar dan grafik aktivitas tetap bisa kamu lihat sekarang.
                </p>
                <Link to="/dashboard" className="btn btn-secondary mt-4">
                  Catat hari ini
                </Link>
              </div>
            </div>
          </section>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <section
              className="card p-4 sm:p-5"
              aria-labelledby="patterns-title"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">Pola</p>
                  <h2 id="patterns-title" className="mt-1 text-xl text-ink">
                    Ritme produktifmu
                  </h2>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <IconChart className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Dihitung dari jam lokal saat kamu mencatat check-in.
              </p>

              {productivity ? (
                <>
                  <p className="mt-4 rounded-xl bg-brand-soft px-3.5 py-2.5 text-sm font-medium text-brand-strong">
                    Paling sering:{' '}
                    {productivity.bestTimeBlock
                      ? BLOCKS.find(
                          (block) => block.value === productivity.bestTimeBlock,
                        )?.label
                      : 'belum ada data'}{' '}
                    ·{' '}
                    {productivity.bestWeekday
                      ? weekdayLong(productivity.bestWeekday)
                      : 'belum ada data'}
                  </p>
                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    <div>
                      <h3 className="text-sm font-semibold text-ink">
                        Blok waktu
                      </h3>
                      <MiniBars
                        rows={blockRows}
                        emptyText="Belum ada cukup check-in untuk melihat blok waktu."
                      />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-ink">
                        Hari favorit
                      </h3>
                      <MiniBars
                        rows={weekdayRows}
                        emptyText="Belum ada cukup check-in untuk melihat hari favorit."
                      />
                    </div>
                  </div>
                </>
              ) : (
                <p className="mt-4 rounded-xl border border-dashed border-line bg-paper/40 px-4 py-5 text-sm text-muted">
                  Pola produktivitas belum tersedia untuk periode ini.
                </p>
              )}
            </section>

            <section
              className="card p-4 sm:p-5"
              aria-labelledby="smart-title"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-clay-soft text-clay">
                  <IconSparkles className="h-5 w-5" />
                </span>
                <div>
                  <p className="eyebrow">Otomatis</p>
                  <h2 id="smart-title" className="mt-0.5 text-xl text-ink">
                    Smart insights
                  </h2>
                </div>
              </div>

              {insights.smartInsights.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-line bg-paper/40 px-4 py-5 text-sm leading-relaxed text-muted">
                  Belum ada pola yang menonjol pada periode ini. Terus catat
                  dengan ritme yang nyaman untukmu.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {insights.smartInsights.map((insight) => {
                    const meta =
                      INSIGHT_META[insight.type] ?? {
                        label: 'Insight',
                        tone: 'chip-neutral',
                      }
                    return (
                      <li
                        key={`${insight.type}-${insight.habitId}`}
                        className="rounded-xl border border-line/70 bg-paper/40 p-3.5"
                      >
                        <span className={`chip ${meta.tone}`}>
                          {meta.label}
                        </span>
                        <p className="mt-2 text-sm leading-relaxed text-ink">
                          {insight.text}
                        </p>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
