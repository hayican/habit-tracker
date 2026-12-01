import { describe, expect, it } from 'vitest'
import {
  computeDelta,
  computeEffectiveTarget,
  computeHabitMonthScore,
  computeHabitWeekScore,
  computeMonthlyScore,
  computeOverallWeekScore,
  round1,
} from '../src/lib/scoring.js'

const CREATED_WED = '2026-12-02T03:00:00.000Z' // 10:00 WIB, Rabu
const CREATED_FRI = '2026-12-04T03:00:00.000Z' // 10:00 WIB, Jumat

function habit(overrides = {}) {
  return {
    id: 'habit-1',
    userId: 'user-1',
    name: 'Baca',
    weeklyTarget: 5,
    restDays: [],
    isArchived: false,
    createdAt: CREATED_WED,
    updatedAt: CREATED_WED,
    ...overrides,
  }
}

function log(habitId, logDate, completedAt = `${logDate}T03:00:00.000Z`) {
  return { id: `${habitId}-${logDate}`, habitId, userId: 'user-1', logDate, completedAt }
}

describe('target efektif prorata minggu pembuatan', () => {
  it('memakai sisa hari saat habit dibuat di tengah minggu', () => {
    // Rabu 2 Des 2026 s/d Minggu 6 Des = 5 hari.
    expect(computeEffectiveTarget(habit({ weeklyTarget: 5 }), '2026-11-30')).toBe(5)
    expect(computeEffectiveTarget(habit({ weeklyTarget: 3 }), '2026-11-30')).toBe(3)
    expect(computeEffectiveTarget(habit({ weeklyTarget: 7 }), '2026-11-30')).toBe(5)
  })

  it('menghitung sisa hari saat dibuat Jumat', () => {
    // Jumat 4 Des s/d Minggu 6 Des = 3 hari.
    expect(
      computeEffectiveTarget(habit({ weeklyTarget: 5, createdAt: CREATED_FRI }), '2026-11-30'),
    ).toBe(3)
  })

  it('bernilai 0 untuk minggu sebelum habit ada dan target penuh setelahnya', () => {
    expect(computeEffectiveTarget(habit(), '2026-11-23')).toBe(0)
    expect(computeEffectiveTarget(habit(), '2026-12-07')).toBe(5)
  })

  it('menerapkan prorata minggu pembuatan pada skor mingguan', () => {
    const createdFriday = habit({ weeklyTarget: 5, createdAt: CREATED_FRI })
    const logs = [
      log(createdFriday.id, '2026-12-04'),
      log(createdFriday.id, '2026-12-05'),
      log(createdFriday.id, '2026-12-06'),
    ]
    expect(computeHabitWeekScore(createdFriday, '2026-11-30', logs)).toBe(100)
    expect(computeHabitWeekScore(createdFriday, '2026-11-30', logs.slice(0, 2))).toBe(66.7)
  })
})

describe('skor habit mingguan', () => {
  it('membatasi skor maksimal 100 walau check-in melebihi target', () => {
    const h = habit({ weeklyTarget: 1 })
    const logs = [log(h.id, '2026-12-01'), log(h.id, '2026-12-02')]
    expect(computeHabitWeekScore(h, '2026-11-30', logs)).toBe(100)
  })

  it('menghitung check-in ganda pada tanggal yang sama satu kali', () => {
    const h = habit({ weeklyTarget: 3 })
    const logs = [
      log(h.id, '2026-12-02'),
      log(h.id, '2026-12-02'),
      log(h.id, '2026-12-03'),
    ]
    // Dua tanggal unik dari target 3 = 66,7; duplikat tidak menaikkan skor.
    expect(computeHabitWeekScore(h, '2026-11-30', logs)).toBe(66.7)
  })

  it('menghitung hanya log pada minggu yang diminta', () => {
    const h = habit({ weeklyTarget: 2 })
    const logs = [log(h.id, '2026-12-01'), log(h.id, '2026-12-08')]
    expect(computeHabitWeekScore(h, '2026-11-30', logs)).toBe(50)
  })

  it('mengembalikan null bila target efektif 0', () => {
    expect(
      computeHabitWeekScore(habit(), '2026-11-23', [log('habit-1', '2026-11-25')]),
    ).toBe(null)
  })

  it('membulatkan satu desimal', () => {
    const h = habit({ weeklyTarget: 3 })
    const logs = [log(h.id, '2026-12-01')]
    expect(computeHabitWeekScore(h, '2026-11-30', logs)).toBe(33.3)
    expect(round1(66.666)).toBe(66.7)
  })
})

describe('skor keseluruhan', () => {
  it('merata-ratakan habit aktif yang eligible dan mengabaikan arsip', () => {
    const active = habit({ id: 'active', weeklyTarget: 2 })
    const archived = habit({
      id: 'archived',
      weeklyTarget: 1,
      isArchived: true,
      createdAt: '2026-11-01T03:00:00.000Z',
    })
    const logs = [
      log(active.id, '2026-12-02'),
      log(archived.id, '2026-12-01'),
      log(archived.id, '2026-12-02'),
    ]
    expect(computeOverallWeekScore([active, archived], logs, '2026-11-30')).toBe(50)
  })

  it('mengembalikan null bila tidak ada habit eligible', () => {
    expect(computeOverallWeekScore([], [], '2026-11-30')).toBe(null)
    expect(
      computeOverallWeekScore([habit()], [], '2026-11-23'),
    ).toBe(null)
  })
})

describe('skor bulanan', () => {
  it('melewati minggu tanpa habit eligible dan tidak menghitung minggu mendatang', () => {
    const h = habit({ weeklyTarget: 3, createdAt: '2026-12-16T03:00:00.000Z' })
    expect(computeHabitMonthScore(h, '2026-12', [log(h.id, '2026-12-16')], 'Asia/Jakarta', '2026-12-18')).toBe(33.3)
    expect(
      computeMonthlyScore([h], [log(h.id, '2026-12-16')], '2026-12', 'Asia/Jakarta', '2026-12-18'),
    ).toBe(33.3)
  })

  it('tidak menganggap minggu sebelum habit dibuat sebagai 0', () => {
    // Jika minggu 7 Des dihitung 0, rata-rata akan ~16,7, bukan 33,3.
    const h = habit({ weeklyTarget: 3, createdAt: '2026-12-16T03:00:00.000Z' })
    const score = computeMonthlyScore(
      [h],
      [log(h.id, '2026-12-16')],
      '2026-12',
      'Asia/Jakarta',
      '2026-12-18',
    )
    expect(score).toBe(33.3)
  })

  it('menghitung minggu berjalan apa adanya tanpa prorata hari', () => {
    const h = habit({
      weeklyTarget: 5,
      createdAt: '2026-12-14T03:00:00.000Z',
    })
    const logs = [
      log(h.id, '2026-12-14'),
      log(h.id, '2026-12-15'),
      log(h.id, '2026-12-16'),
    ]
    // Minggu 7 Des belum punya habit eligible (dilewati); minggu 14 Des = 60.
    expect(
      computeMonthlyScore([h], logs, '2026-12', 'Asia/Jakarta', '2026-12-18'),
    ).toBe(60)
  })

  it('mengembalikan null untuk bulan tanpa habit eligible', () => {
    expect(computeMonthlyScore([], [], '2026-12', 'Asia/Jakarta', '2026-12-18')).toBe(null)
    expect(
      computeMonthlyScore([habit()], [], '2026-10', 'Asia/Jakarta', '2026-12-18'),
    ).toBe(null)
  })
})

describe('delta', () => {
  it('menghitung selisih poin dan null bila salah satu sisi tidak ada', () => {
    expect(computeDelta(80, 60)).toBe(20)
    expect(computeDelta(50, 75)).toBe(-25)
    expect(computeDelta(20, 20)).toBe(0)
    expect(computeDelta(null, 60)).toBe(null)
    expect(computeDelta(80, null)).toBe(null)
  })
})
