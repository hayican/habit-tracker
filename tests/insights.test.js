import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  archiveHabit,
  createHabit,
  getInsights,
  register,
} from '../src/lib/habitStore.js'
import {
  checkInAt,
  DEFAULT_NOW,
  jakartaInstant,
  resetEnvironment,
  seedUserAndHabit,
  teardownEnvironment,
  travel,
} from './helpers.js'

beforeEach(() => {
  resetEnvironment()
})

afterEach(() => {
  teardownEnvironment()
})

const WEEK_ANCHOR = '2026-12-02' // Rabu, minggu 30 Nov – 6 Des 2026

describe('cold start insights', () => {
  it('menyembunyikan pola dan smart insight sebelum 5 check-in atau 7 hari', async () => {
    resetEnvironment(jakartaInstant('2026-11-30', 10))
    const { habit } = await seedUserAndHabit({ weeklyTarget: 5 })

    for (const dateKey of ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03']) {
      expect(checkInAt(habit.id, dateKey).ok).toBe(true)
    }
    const now = jakartaInstant('2026-12-03', 10)
    const locked = getInsights({ range: 'week', anchorDateKey: WEEK_ANCHOR, now })

    expect(locked.isUnlocked).toBe(false)
    expect(locked.score).toBe(80)
    expect(locked.productivity).toBe(null)
    expect(locked.smartInsights).toEqual([])
    // Data dasar tetap tersedia sebelum unlock.
    expect(locked.mostConsistent).toHaveLength(1)
    expect(locked.dailyActivity).toHaveLength(7)

    expect(checkInAt(habit.id, '2026-12-04').ok).toBe(true)
    const unlocked = getInsights({
      range: 'week',
      anchorDateKey: WEEK_ANCHOR,
      now: jakartaInstant('2026-12-04', 12),
    })

    expect(unlocked.isUnlocked).toBe(true)
    expect(unlocked.score).toBe(100)
    expect(unlocked.productivity).not.toBe(null)
    expect(unlocked.productivity.blocks).toHaveLength(4)
    expect(unlocked.productivity.weekdays).toHaveLength(7)
  })

  it('unlock karena umur profil minimal 7 hari tanpa perlu 5 check-in', async () => {
    resetEnvironment(jakartaInstant('2026-11-24', 10))
    await seedUserAndHabit({ weeklyTarget: 5 })
    travel(DEFAULT_NOW)

    const insights = getInsights({ range: 'week', anchorDateKey: WEEK_ANCHOR })

    expect(insights.isUnlocked).toBe(true)
    expect(insights.productivity).toMatchObject({
      bestTimeBlock: null,
      bestWeekday: null,
    })
    expect(insights.productivity.blocks.every((block) => block.count === 0)).toBe(true)
    expect(insights.smartInsights).toEqual([])
  })
})

describe('aturan smart insight', () => {
  it('menampilkan pencapaian tinggi dengan teks persis dan urutan sebelum pola waktu', async () => {
    resetEnvironment(jakartaInstant('2026-11-30', 10))
    const { habit } = await seedUserAndHabit({ name: 'Meditasi', weeklyTarget: 4 })
    for (const dateKey of [
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
    ]) {
      expect(checkInAt(habit.id, dateKey, 9).ok).toBe(true)
    }

    const insights = getInsights({
      range: 'week',
      anchorDateKey: WEEK_ANCHOR,
      now: jakartaInstant('2026-12-04', 12),
    })

    expect(insights.score).toBe(100)
    expect(insights.productivity.bestTimeBlock).toBe('pagi')
    expect(insights.productivity.bestWeekday).toBe(1)
    expect(insights.smartInsights.map((insight) => insight.type)).toEqual([
      'high_achievement',
      'time_pattern',
    ])
    expect(insights.smartInsights[0]).toEqual({
      type: 'high_achievement',
      text: 'Kamu berhasil menyelesaikan 100% target Meditasi minggu ini.',
      habitId: habit.id,
    })
    expect(insights.smartInsights[1]).toEqual({
      type: 'time_pattern',
      text: 'Kamu paling konsisten menjalankan Meditasi pada pagi.',
      habitId: habit.id,
    })
  })

  it('menampilkan penurunan tren dua minggu berturut-turut', async () => {
    resetEnvironment(jakartaInstant('2026-11-02', 10))
    const { habit } = await seedUserAndHabit({ name: 'Lari', weeklyTarget: 5 })

    for (const dateKey of ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20']) {
      expect(checkInAt(habit.id, dateKey).ok).toBe(true)
    }
    for (const dateKey of ['2026-11-23', '2026-11-24', '2026-11-25']) {
      expect(checkInAt(habit.id, dateKey).ok).toBe(true)
    }
    expect(checkInAt(habit.id, '2026-11-30').ok).toBe(true)

    travel(DEFAULT_NOW)
    const insights = getInsights({ range: 'week', anchorDateKey: WEEK_ANCHOR })

    expect(insights.score).toBe(20)
    expect(insights.previousScore).toBe(60)
    expect(insights.smartInsights.map((insight) => insight.type)).toEqual([
      'declining_trend',
      'time_pattern',
    ])
    expect(insights.smartInsights[0]).toEqual({
      type: 'declining_trend',
      text: 'Kebiasaan Lari mengalami penurunan dalam dua minggu terakhir. Coba sesuaikan target mingguanmu.',
      habitId: habit.id,
    })
  })

  it('membedakan pola akhir pekan dan blok malam', async () => {
    resetEnvironment(jakartaInstant('2026-11-01', 10))
    const { habit: berkebun } = await seedUserAndHabit({
      name: 'Berkebun',
      weeklyTarget: 2,
    })
    const jurnal = createHabit({ name: 'Jurnal', weeklyTarget: 2 }).data

    expect(checkInAt(berkebun.id, '2026-12-05', 9).ok).toBe(true)
    expect(checkInAt(berkebun.id, '2026-12-06', 13).ok).toBe(true)
    expect(checkInAt(jurnal.id, '2026-12-05', 23, 30).ok).toBe(true)
    expect(checkInAt(jurnal.id, '2026-12-06', 23, 30).ok).toBe(true)
    travel(jakartaInstant('2026-12-06', 23, 59))

    const insights = getInsights({
      range: 'week',
      anchorDateKey: WEEK_ANCHOR,
      now: jakartaInstant('2026-12-06', 23, 59),
    })

    expect(insights.productivity.bestTimeBlock).toBe('malam')
    expect(insights.productivity.bestWeekday).toBe(6)
    expect(
      insights.productivity.blocks.find((block) => block.block === 'malam').count,
    ).toBe(2)

    const timeTexts = insights.smartInsights
      .filter((insight) => insight.type === 'time_pattern')
      .map((insight) => insight.text)
    expect(timeTexts).toEqual([
      'Kamu paling konsisten menjalankan Berkebun pada akhir pekan.',
      'Kamu paling konsisten menjalankan Jurnal pada malam.',
    ])
  })

  it('memakai tie-break pagi dan weekday terkecil', async () => {
    resetEnvironment(jakartaInstant('2026-11-01', 10))
    const { habit } = await seedUserAndHabit({ name: 'Tie', weeklyTarget: 3 })
    expect(checkInAt(habit.id, '2026-11-30', 9).ok).toBe(true)
    expect(checkInAt(habit.id, '2026-12-01', 13).ok).toBe(true)

    const insights = getInsights({
      range: 'week',
      anchorDateKey: WEEK_ANCHOR,
      now: jakartaInstant('2026-12-02', 10),
    })

    expect(insights.productivity.bestTimeBlock).toBe('pagi')
    expect(insights.productivity.bestWeekday).toBe(1)
    expect(insights.smartInsights).toEqual([])
  })
})

describe('ranking dan aktivitas', () => {
  it('mengurutkan paling konsisten dan paling terlewat maksimal tiga', async () => {
    resetEnvironment(jakartaInstant('2026-11-01', 10))
    const { habit: a } = await seedUserAndHabit({ name: 'A', weeklyTarget: 3 })
    const b = createHabit({ name: 'B', weeklyTarget: 3 }).data
    const c = createHabit({ name: 'C', weeklyTarget: 3 }).data
    createHabit({ name: 'D', weeklyTarget: 3 })

    expect(checkInAt(a.id, '2026-11-30').ok).toBe(true)
    expect(checkInAt(b.id, '2026-11-30').ok).toBe(true)
    expect(checkInAt(b.id, '2026-12-01').ok).toBe(true)
    expect(checkInAt(c.id, '2026-11-30').ok).toBe(true)
    expect(checkInAt(c.id, '2026-12-01').ok).toBe(true)
    expect(checkInAt(c.id, '2026-12-02').ok).toBe(true)

    const insights = getInsights({
      range: 'week',
      anchorDateKey: WEEK_ANCHOR,
      now: jakartaInstant('2026-12-02', 12),
    })

    expect(insights.mostConsistent.map((item) => item.name)).toEqual(['C', 'B', 'A'])
    expect(insights.mostConsistent.map((item) => item.score)).toEqual([100, 66.7, 33.3])
    expect(insights.mostMissed.map((item) => item.name)).toEqual(['D', 'A', 'B'])
    expect(insights.mostMissed.map((item) => item.score)).toEqual([0, 33.3, 66.7])
    expect(insights.mostConsistent).toHaveLength(3)
    expect(insights.mostMissed).toHaveLength(3)
  })

  it('mengecualikan habit arsip dari skor, aktivitas, ranking, dan insight', async () => {
    resetEnvironment(jakartaInstant('2026-11-01', 10))
    const { habit } = await seedUserAndHabit({ name: 'Arsip', weeklyTarget: 1 })
    expect(checkInAt(habit.id, '2026-11-30').ok).toBe(true)
    archiveHabit(habit.id)
    travel(DEFAULT_NOW)

    const insights = getInsights({ range: 'week', anchorDateKey: WEEK_ANCHOR })

    expect(insights.isUnlocked).toBe(true)
    expect(insights.score).toBe(null)
    expect(insights.mostConsistent).toEqual([])
    expect(insights.mostMissed).toEqual([])
    expect(insights.dailyActivity.every((day) => day.count === 0)).toBe(true)
    expect(insights.smartInsights).toEqual([])
    expect(insights.productivity.bestTimeBlock).toBe(null)
  })
})

describe('rentang bulanan', () => {
  it('menampilkan bulan lampau penuh dan bulan berjalan sampai hari ini', async () => {
    resetEnvironment(jakartaInstant('2026-11-01', 10))
    const { habit } = await seedUserAndHabit({ name: 'Baca', weeklyTarget: 5 })
    expect(checkInAt(habit.id, '2026-11-03').ok).toBe(true)
    expect(checkInAt(habit.id, '2026-11-30').ok).toBe(true)
    expect(checkInAt(habit.id, '2026-12-01').ok).toBe(true)
    travel(DEFAULT_NOW)

    const past = getInsights({ range: 'month', anchorDateKey: '2026-11-15' })
    expect(past.periodStart).toBe('2026-11-01')
    expect(past.periodEnd).toBe('2026-11-30')
    expect(past.dailyActivity).toHaveLength(30)
    expect(past.dailyActivity.find((day) => day.dateKey === '2026-11-03').count).toBe(1)
    expect(past.dailyActivity.find((day) => day.dateKey === '2026-11-30').count).toBe(1)
    // Minggu 30 Nov mencakup 1 Des (2 check-in) sehingga skornya 40.
    expect(past.score).toBe(12)
    expect(past.previousScore).toBe(0)
    expect(past.delta).toBe(12)

    const current = getInsights({ range: 'month', anchorDateKey: '2026-12-02' })
    expect(current.periodStart).toBe('2026-12-01')
    expect(current.periodEnd).toBe('2026-12-31')
    expect(current.dailyActivity.map((day) => day.dateKey)).toEqual([
      '2026-12-01',
      '2026-12-02',
    ])
    expect(current.dailyActivity[0].count).toBe(1)
    expect(current.dailyActivity[1].count).toBe(0)
  })
})

describe('validasi parameter', () => {
  beforeEach(async () => {
    await seedUserAndHabit()
  })

  it('menolak range selain week/month', () => {
    for (const range of ['year', 'hari', null]) {
      expect(() => getInsights({ range })).toThrow()
    }
  })

  it('menolak anchorDateKey tidak valid', () => {
    for (const anchorDateKey of ['2026-13-01', '2026-12-1', 'x']) {
      let thrown = null
      try {
        getInsights({ anchorDateKey })
      } catch (error) {
        thrown = error
      }
      expect(thrown).toMatchObject({ code: 'INVALID_DATE' })
    }
  })
})

describe('kemurnian selector', () => {
  it('getInsights tidak memutasi state', async () => {
    const { getState } = await import('../src/lib/habitStore.js')
    resetEnvironment(jakartaInstant('2026-11-01', 10))
    await register({
      email: 'state@example.com',
      password: 'password123',
      fullName: 'State',
    })
    const before = getState()
    getInsights({ range: 'week', anchorDateKey: WEEK_ANCHOR })
    expect(getState()).toEqual(before)
  })
})
