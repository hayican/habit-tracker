import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  checkIn,
  getDashboard,
  getState,
  updateProfile,
} from '../src/lib/habitStore.js'
import { resetEnvironment, seedUserAndHabit, teardownEnvironment } from './helpers.js'

beforeEach(() => {
  resetEnvironment()
})

afterEach(() => {
  teardownEnvironment()
})

describe('timezone profil', () => {
  it('menggeser hari ini, kemarin, dan penolakan masa depan mengikuti profil', async () => {
    // 16:30 UTC = 23:30 WIB (1 Des) = 01:30 WIT (2 Des).
    resetEnvironment(new Date('2026-12-01T16:30:00.000Z'))
    const { habit } = await seedUserAndHabit({ weeklyTarget: 3 })

    expect(getDashboard().todayKey).toBe('2026-12-01')
    expect(checkIn(habit.id, '2026-12-02').error.code).toBe('INVALID_DATE')

    expect(updateProfile({ timezone: 'Asia/Jayapura' }).ok).toBe(true)
    expect(getDashboard().todayKey).toBe('2026-12-02')
    expect(checkIn(habit.id, '2026-12-02').ok).toBe(true)

    // Kemarin WIT (1 Des) sudah sebelum tanggal pembuatan habit di profil baru.
    expect(checkIn(habit.id, '2026-12-01').error.code).toBe('HABIT_NOT_STARTED')
  })

  it('mengubah awal minggu dan target efektif minggu berjalan', async () => {
    // 03:00 UTC = 10:00 WIB, Rabu 2 Des = 22:00 EST, Selasa 1 Des.
    resetEnvironment(new Date('2026-12-02T03:00:00.000Z'))
    const { habit } = await seedUserAndHabit({ weeklyTarget: 7 })

    const jakarta = getDashboard()
    expect(jakarta.todayKey).toBe('2026-12-02')
    // Dibuat Rabu → sisa Rabu-Minggu = 5 hari.
    expect(jakarta.habits[0].effectiveTarget).toBe(5)
    expect(jakarta.habits[0].habit.id).toBe(habit.id)

    expect(updateProfile({ timezone: 'America/New_York' }).ok).toBe(true)
    const newYork = getDashboard()
    expect(newYork.todayKey).toBe('2026-12-01')
    // Di New York createdAt jatuh Selasa 1 Des → sisa Selasa-Minggu = 6 hari.
    expect(newYork.habits[0].effectiveTarget).toBe(6)
  })

  it('menolak tanggal dashboard di luar hari ini/kemarin pada zona waktu baru', async () => {
    resetEnvironment(new Date('2026-12-01T16:30:00.000Z'))
    await seedUserAndHabit()
    updateProfile({ timezone: 'Asia/Jayapura' })

    expect(getDashboard({ dateKey: '2026-12-01' }).isYesterday).toBe(true)

    for (const dateKey of ['2026-11-30', '2026-12-03']) {
      let thrown = null
      try {
        getDashboard({ dateKey })
      } catch (error) {
        thrown = error
      }
      expect(thrown).toMatchObject({ code: 'INVALID_DATE' })
    }
  })

  it('menyimpan logDate historis apa adanya saat timezone berubah', async () => {
    resetEnvironment(new Date('2026-12-02T03:00:00.000Z'))
    const { habit } = await seedUserAndHabit()
    expect(checkIn(habit.id, '2026-12-02').ok).toBe(true)

    expect(updateProfile({ timezone: 'America/New_York' }).ok).toBe(true)

    const log = getState().habitLogs[0]
    expect(log.logDate).toBe('2026-12-02')
    expect(new Set(getState().habitLogs.map((item) => item.logDate))).toEqual(
      new Set(['2026-12-02']),
    )
  })

  it('menolak timezone tidak valid pada update profil', async () => {
    await seedUserAndHabit()
    const result = updateProfile({ timezone: 'Bukan/Zona' })
    expect(result.ok).toBe(false)
    expect(result.error.code).toBe('VALIDATION_ERROR')
    expect(result.error.fields.timezone).toBeTruthy()
  })
})
