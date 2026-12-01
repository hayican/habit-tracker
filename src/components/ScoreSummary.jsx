import { formatPercent, formatScore, formatSignedScore } from './format.js'

function deltaLabel(delta) {
  if (typeof delta !== 'number' || Number.isNaN(delta)) {
    return 'Belum ada pembanding minggu lalu'
  }
  if (delta === 0) return 'Sama dengan minggu lalu'
  return `${formatSignedScore(delta)} poin dari minggu lalu`
}

export default function ScoreSummary({ score, previousScore, delta, periodLabel }) {
  const hasScore = typeof score === 'number' && !Number.isNaN(score)
  const ringValue = hasScore ? Math.min(100, Math.max(0, score)) : 0

  return (
    <section
      className="score-card overflow-hidden rounded-[1.5rem] p-5 sm:p-7"
      aria-labelledby="score-summary-title"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p
            id="score-summary-title"
            className="text-xs font-bold uppercase tracking-[0.16em] text-cream/85"
          >
            Skor konsistensi mingguan
          </p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-cream/85">
            Rata-rata persentase check-in habit aktifmu pada minggu tanggal yang
            dipilih.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-cream/15 px-3 py-1.5 text-xs font-semibold text-cream">
              {deltaLabel(delta)}
            </span>
            {typeof previousScore === 'number' ? (
              <span className="text-xs font-medium text-cream/80">
                Minggu lalu {formatPercent(previousScore)}
              </span>
            ) : null}
          </div>
        </div>

        <div className="relative mx-auto grid h-40 w-40 shrink-0 place-items-center sm:mx-0">
          <svg
            viewBox="0 0 120 120"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="rgba(250, 243, 227, 0.18)"
              strokeWidth="10"
            />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="var(--color-cream)"
              strokeWidth="10"
              strokeLinecap="round"
              pathLength="100"
              strokeDasharray={`${ringValue} 100`}
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="font-display text-4xl leading-none text-cream">
                {formatScore(score)}
                {hasScore ? (
                  <span className="ml-0.5 text-lg text-cream/80">%</span>
                ) : null}
              </p>
              <p className="mt-2 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-cream/80">
                {hasScore ? 'Minggu dipilih' : 'Belum ada target'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-cream/15 pt-4 text-xs font-medium text-cream/80">
        <span>{periodLabel}</span>
        <span>Hanya habit aktif yang dihitung</span>
      </div>
    </section>
  )
}
