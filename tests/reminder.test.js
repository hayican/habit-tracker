import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  archiveHabit,
  checkIn,
  createHabit,
  getActiveReminders,
  getDashboard,
  logout,
  register,
  updateProfile,
} from '../src/lib/habitStore.js'
import {
  jakartaInstant,
  resetEnvironment,
  seedUserAndHabit,
  teardownEnvironment,
  travel,
} from './helpers.js'

beforeEach(() => {
  // Rabu, 2 Desember 2026, 09:30 WIB.
  resetEnvironment(jakartaInstant('2026-12-02', 9, 30))
})

afterEach(() => {
  teardownEnvironment()
})

describe('banner reminder dalam aplikasi', () => {
  it('hanya muncul setelah jam reminder terlewati atau tepat sama', async () => {
    const { habit } = await seedUserAndHabit({ reminderTime: '10:00' })

    expect(getActiveReminders()).toEqual([])

    travel(jakartaInstant('2026-12-02', 10, 0))
    expect(getActiveReminders()).toEqual([
      { habitId: habit.id, name: 'Baca 10 halaman', reminderTime: '10:00' },
    ])
  })

  it('menyaring habit yang sudah check-in, hari istirahat, arsip, dan reminder global mati', async () => {
    const { habit: checked } = await seedUserAndHabit({
      name: 'Sudah dicatat',
      reminderTime: '08:00',
    })
    const { habit: restDay } = await (async () => {
      // seedUserAndHabit mendaftarkan email yang sama; pakai habit baru saja.
      const result = createHabit({
        name: 'Hari istirahat',
        weeklyTarget: 3,
        restDays: [3],
        reminderTime: '08:00',
      })
      return { habit: result.data }
    })()
    const archived = createHabit({
      name: 'Diarsipkan',
      weeklyTarget: 3,
      reminderTime: '08:00',
    }).data
    const active = createHabit({
      name: 'Tetap aktif',
      weeklyTarget: 3,
      reminderTime: '08:00',
    }).data
    archiveHabit(archived.id)
    checkIn(checked.id, '2026-12-02')

    expect(getActiveReminders().map((item) => item.habitId)).toEqual([active.id])

    // Rest day tidak pernah muncul; memastikan variabel dipakai.
    expect(restDay.restDays).toEqual([3])

    updateProfile({ remindersEnabled: false })
    expect(getActiveReminders()).toEqual([])
  })

  it('mengurutkan berdasarkan jam lalu nama', async () => {
    await seedUserAndHabit()
    const late = createHabit({
      name: 'Alpha',
      weeklyTarget: 2,
      reminderTime: '10:00',
    }).data
    const early = createHabit({
      name: 'Zeta',
      weeklyTarget: 2,
      reminderTime: '09:00',
    }).data
    travel(jakartaInstant('2026-12-02', 10, 30))

    expect(getActiveReminders().map((item) => item.habitId)).toEqual([early.id, late.id])

    const firstByName = createHabit({
      name: 'Beta',
      weeklyTarget: 2,
      reminderTime: '10:00',
    }).data
    expect(getActiveReminders().map((item) => item.habitId)).toEqual([
      early.id,
      late.id,
      firstByName.id,
    ])
  })

  it('tidak muncul saat dashboard menampilkan kemarin', async () => {
    resetEnvironment(jakartaInstant('2026-12-01', 9, 30))
    const { habit } = await seedUserAndHabit({ reminderTime: '08:00' })
    travel(jakartaInstant('2026-12-02', 9, 30))

    expect(getActiveReminders()).toHaveLength(1)
    const dashboard = getDashboard({ dateKey: '2026-12-01' })
    expect(dashboard.isYesterday).toBe(true)
    expect(dashboard.reminders).toEqual([])
    // Habit aktif tetap bisa dicatat untuk kemarin.
    expect(dashboard.habits.some((item) => item.habit.id === habit.id)).toBe(true)
  })

  it('menghormati timezone profil saat membandingkan jam lokal', async () => {
    resetEnvironment(jakartaInstant('2026-12-01', 9, 30))
    const { habit } = await seedUserAndHabit({ reminderTime: '17:00' })
    // 09:30 UTC = 16:30 WIB (17:00 belum lewat) = 18:30 WIT (17:00 sudah lewat).
    travel(new Date('2026-12-01T09:30:00.000Z'))

    expect(getActiveReminders()).toEqual([])

    const updated = updateProfile({ timezone: 'Asia/Jayapura' })
    expect(updated.ok).toBe(true)
    expect(getActiveReminders()).toEqual([
      { habitId: habit.id, name: 'Baca 10 halaman', reminderTime: '17:00' },
    ])
  })

  it('menolak akses tanpa sesi', async () => {
    await seedUserAndHabit({ reminderTime: '08:00' })
    logout()

    let thrown = null
    try {
      getActiveReminders()
    } catch (error) {
      thrown = error
    }
    expect(thrown).toMatchObject({ code: 'AUTH_REQUIRED' })
  })
})
