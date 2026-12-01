import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  archiveHabit,
  createHabit,
  getDashboard,
  getHabitDetail,
  getState,
  saveReflection,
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

describe('getDashboard', () => {
  it('menghitung skor minggu terpilih, delta, dan detail habit', async () => {
    resetEnvironment(jakartaInstant('2026-11-20', 10))
    const { habit } = await seedUserAndHabit({ weeklyTarget: 2 })

    expect(checkInAt(habit.id, '2026-11-25').ok).toBe(true)
    expect(checkInAt(habit.id, '2026-11-26').ok).toBe(true)
    expect(checkInAt(habit.id, '2026-12-01').ok).toBe(true)
    travel(DEFAULT_NOW)

    const dashboard = getDashboard()

    expect(dashboard).toMatchObject({
      todayKey: '2026-12-02',
      dateKey: '2026-12-02',
      isYesterday: false,
      score: 50,
      previousScore: 100,
      delta: -50,
      reminders: [],
    })
    expect(dashboard.habits).toHaveLength(1)
    expect(dashboard.habits[0]).toMatchObject({
      isRestDay: false,
      weekCheckIns: 1,
      effectiveTarget: 2,
      weekScore: 50,
    })
    expect(dashboard.habits[0].habit.id).toBe(habit.id)
    expect(dashboard.habits[0].log).toBe(null)
    expect(dashboard.habits[0].reflection).toBe(null)
  })

  it('menampilkan log dan refleksi untuk kemarin tanpa banner', async () => {
    resetEnvironment(jakartaInstant('2026-12-01', 10))
    const { habit } = await seedUserAndHabit({ weeklyTarget: 3, reminderTime: '08:00' })
    const log = checkInAt(habit.id, '2026-12-01').data
    saveReflection(log.id, { note: 'Kemarin', mood: 'neutral' })
    travel(DEFAULT_NOW)

    const dashboard = getDashboard({ dateKey: '2026-12-01' })

    expect(dashboard.isYesterday).toBe(true)
    expect(dashboard.dateKey).toBe('2026-12-01')
    expect(dashboard.todayKey).toBe('2026-12-02')
    expect(dashboard.habits[0].log).toMatchObject({ logDate: '2026-12-01' })
    expect(dashboard.habits[0].reflection).toMatchObject({
      note: 'Kemarin',
      mood: 'neutral',
    })
    expect(dashboard.reminders).toEqual([])
  })

  it('menyaring habit arsip dan habit yang belum dimulai', async () => {
    resetEnvironment(jakartaInstant('2026-12-01', 10))
    const { habit: oldHabit } = await seedUserAndHabit({ weeklyTarget: 2 })
    travel(DEFAULT_NOW)
    const newHabit = createHabit({ name: 'Habit baru', weeklyTarget: 2 }).data

    const today = getDashboard()
    expect(today.habits.map((item) => item.habit.id)).toEqual([oldHabit.id, newHabit.id])

    const yesterday = getDashboard({ dateKey: '2026-12-01' })
    expect(yesterday.habits.map((item) => item.habit.id)).toEqual([oldHabit.id])

    archiveHabit(oldHabit.id)
    archiveHabit(newHabit.id)
    const archived = getDashboard()
    expect(archived.habits).toEqual([])
    expect(archived.score).toBe(null)
    expect(archived.previousScore).toBe(null)
    expect(archived.delta).toBe(null)
  })

  it('menolak tanggal selain hari ini/kemarin atau format salah', async () => {
    await seedUserAndHabit()

    for (const dateKey of ['2026-11-30', '2026-12-03', '2026-12-1', 'x']) {
      let thrown = null
      try {
        getDashboard({ dateKey })
      } catch (error) {
        thrown = error
      }
      expect(thrown).toMatchObject({ code: 'INVALID_DATE' })
    }
  })

  it('tidak mengubah state dan aman dipanggil berulang', async () => {
    await seedUserAndHabit()
    const log = checkInAt('habit-tidak-ada', '2026-12-02')
    expect(log.ok).toBe(false)

    const before = getState()
    const first = getDashboard()
    const second = getDashboard()
    expect(second).toEqual(first)
    expect(getState()).toEqual(before)
  })
})

describe('getHabitDetail', () => {
  async function seedDetail() {
    resetEnvironment(jakartaInstant('2026-11-20', 10))
    const { habit } = await seedUserAndHabit({
      weeklyTarget: 3,
      restDays: [6, 7],
      reminderTime: '08:00',
    })

    expect(checkInAt(habit.id, '2026-11-25').ok).toBe(true)
    expect(checkInAt(habit.id, '2026-11-26').ok).toBe(true)
    expect(checkInAt(habit.id, '2026-12-01').ok).toBe(true)
    expect(checkInAt(habit.id, '2026-12-02').ok).toBe(true)
    travel(DEFAULT_NOW)
    return { habit }
  }

  it('mengembalikan skor minggu/bulan, total, kalender penuh, dan refleksi terbaru', async () => {
    const { habit } = await seedDetail()
    const state = getState()
    const logNov = state.habitLogs.find((log) => log.logDate === '2026-11-25')
    const logDec = state.habitLogs.find((log) => log.logDate === '2026-12-02')
    saveReflection(logNov.id, { note: 'Catatan November' })
    saveReflection(logDec.id, { note: 'Catatan Desember', mood: 'energized' })

    const detail = getHabitDetail({ habitId: habit.id, monthKey: '2026-11' })

    expect(detail.habit.id).toBe(habit.id)
    expect(detail.reminder).toMatchObject({ reminderTime: '08:00' })
    expect(detail.weekScore).toBe(66.7) // minggu 30 Nov: 2 check-in dari target 3
    // November: minggu 16 Nov = 0 (target prorata 3), 23 Nov = 66,7, 30 Nov = 66,7.
    expect(detail.monthScore).toBe(44.5)
    expect(detail.totalCheckIns).toBe(4)
    expect(detail.month.monthKey).toBe('2026-11')
    expect(detail.month.days).toHaveLength(30)

    const firstDay = detail.month.days[0]
    const lastDay = detail.month.days.at(-1)
    expect(firstDay.dateKey).toBe('2026-11-01')
    expect(lastDay.dateKey).toBe('2026-11-30')
    expect(firstDay.isRestDay).toBe(true) // Minggu
    expect(lastDay.isRestDay).toBe(false)
    expect(lastDay.isFuture).toBe(false)
    expect(firstDay.isToday).toBe(false)

    const day25 = detail.month.days.find((day) => day.dateKey === '2026-11-25')
    expect(day25.log).toMatchObject({ logDate: '2026-11-25' })
    expect(day25.reflection).toMatchObject({ note: 'Catatan November' })

    expect(detail.reflections.map((reflection) => reflection.logDate)).toEqual([
      '2026-12-02',
      '2026-11-25',
    ])
    expect(detail.reflections[0]).toMatchObject({
      note: 'Catatan Desember',
      mood: 'energized',
    })
  })

  it('menandai hari ini, masa depan, dan rest day pada bulan berjalan', async () => {
    const { habit } = await seedDetail()
    const detail = getHabitDetail({ habitId: habit.id })

    expect(detail.month.monthKey).toBe('2026-12')
    expect(detail.month.days).toHaveLength(31)
    expect(detail.month.days.find((day) => day.dateKey === '2026-12-02')).toMatchObject({
      isToday: true,
      isFuture: false,
      log: { logDate: '2026-12-02' },
    })
    expect(detail.month.days.find((day) => day.dateKey === '2026-12-03')).toMatchObject({
      isToday: false,
      isFuture: true,
      log: null,
    })
    expect(detail.month.days.find((day) => day.dateKey === '2026-12-05').isRestDay).toBe(true)
    expect(detail.month.days.find((day) => day.dateKey === '2026-12-07').isRestDay).toBe(false)
  })

  it('mengembalikan null untuk habit tidak dikenal atau milik user lain', async () => {
    const { habit } = await seedDetail()
    expect(getHabitDetail({ habitId: 'tidak-ada' })).toBe(null)

    const { logout, register } = await import('../src/lib/habitStore.js')
    logout()
    await register({
      email: 'roni@example.com',
      password: 'password123',
      fullName: 'Roni',
    })
    expect(getHabitDetail({ habitId: habit.id })).toBe(null)
  })

  it('menolak monthKey tidak valid', async () => {
    const { habit } = await seedDetail()

    for (const monthKey of ['2026-13', '2026-1', 'bukan-bulan']) {
      let thrown = null
      try {
        getHabitDetail({ habitId: habit.id, monthKey })
      } catch (error) {
        thrown = error
      }
      expect(thrown).toMatchObject({ code: 'INVALID_DATE' })
    }
  })
})
