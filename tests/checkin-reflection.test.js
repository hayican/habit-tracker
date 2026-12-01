import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  checkIn,
  createHabit,
  deleteReflection,
  getCheckIn,
  getDashboard,
  getReflection,
  getState,
  saveReflection,
  undoCheckIn,
} from '../src/lib/habitStore.js'
import {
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

describe('check-in', () => {
  it('mencatat hari ini dengan completedAt = now', async () => {
    const { habit } = await seedUserAndHabit()

    const result = checkIn(habit.id, '2026-12-02')

    expect(result.ok).toBe(true)
    expect(result.data).toMatchObject({
      habitId: habit.id,
      logDate: '2026-12-02',
      completedAt: DEFAULT_NOW.toISOString(),
    })
    expect(getCheckIn(habit.id, '2026-12-02')).toEqual(result.data)
    expect(getState().habitLogs).toHaveLength(1)
  })

  it('menerima kemarin selama habit sudah dimulai', async () => {
    resetEnvironment(jakartaInstant('2026-12-01', 10))
    const { habit } = await seedUserAndHabit()
    travel(jakartaInstant('2026-12-02', 10))

    expect(checkIn(habit.id, '2026-12-01').ok).toBe(true)
    expect(checkIn(habit.id, '2026-12-02').ok).toBe(true)
  })

  it('menolak masa depan, H-2, format salah, dan tanggal sebelum habit dibuat', async () => {
    const { habit } = await seedUserAndHabit()

    expect(checkIn(habit.id, '2026-12-03').error.code).toBe('INVALID_DATE')
    expect(checkIn(habit.id, '2026-12-31').error.code).toBe('INVALID_DATE')
    expect(checkIn(habit.id, '2026-11-30').error.code).toBe('INVALID_DATE')
    expect(checkIn(habit.id, '2026-12-1').error.code).toBe('INVALID_DATE')
    expect(checkIn(habit.id, 'bukan-tanggal').error.code).toBe('INVALID_DATE')
    // Kemarin sah secara H-1, tetapi habit baru dibuat hari ini.
    expect(checkIn(habit.id, '2026-12-01').error.code).toBe('HABIT_NOT_STARTED')
    expect(getState().habitLogs).toEqual([])
  })

  it('menolak duplikat check-in pada tanggal yang sama', async () => {
    const { habit } = await seedUserAndHabit()
    expect(checkIn(habit.id, '2026-12-02').ok).toBe(true)

    const duplicate = checkIn(habit.id, '2026-12-02')
    expect(duplicate.ok).toBe(false)
    expect(duplicate.error.code).toBe('ALREADY_CHECKED_IN')
    expect(getState().habitLogs).toHaveLength(1)
  })

  it('menerima check-in di hari istirahat', async () => {
    const { habit } = await seedUserAndHabit({ restDays: [3] })

    expect(checkIn(habit.id, '2026-12-02').ok).toBe(true)
    const dashboard = getDashboard()
    expect(dashboard.habits[0].isRestDay).toBe(true)
    expect(dashboard.habits[0].log).not.toBe(null)
  })

  it('menolak habit yang tidak dikenal', async () => {
    await seedUserAndHabit()
    expect(checkIn('tidak-ada', '2026-12-02').error.code).toBe('HABIT_NOT_FOUND')
  })

  it('menyimpan completedAt dari waktu check-in, bukan tengah malam logDate', async () => {
    resetEnvironment(jakartaInstant('2026-12-01', 10))
    const { habit } = await seedUserAndHabit()
    travel(jakartaInstant('2026-12-02', 23, 15))

    const result = checkIn(habit.id, '2026-12-01')

    expect(result.ok).toBe(true)
    expect(result.data.logDate).toBe('2026-12-01')
    expect(result.data.completedAt).toBe(jakartaInstant('2026-12-02', 23, 15).toISOString())
  })
})

describe('undo check-in', () => {
  it('menghapus log dan menolak undo kedua kali', async () => {
    const { habit } = await seedUserAndHabit()
    checkIn(habit.id, '2026-12-02')

    expect(undoCheckIn(habit.id, '2026-12-02').ok).toBe(true)
    expect(getCheckIn(habit.id, '2026-12-02')).toBe(null)
    expect(getState().habitLogs).toEqual([])

    const second = undoCheckIn(habit.id, '2026-12-02')
    expect(second.ok).toBe(false)
    expect(second.error.code).toBe('NOT_CHECKED_IN')
  })

  it('menolak undo pada tanggal yang tidak pernah dicatat', async () => {
    const { habit } = await seedUserAndHabit()
    expect(undoCheckIn(habit.id, '2026-12-01').error.code).toBe('NOT_CHECKED_IN')
    expect(undoCheckIn(habit.id, '2026-12-02').error.code).toBe('NOT_CHECKED_IN')
  })

  it('meminta konfirmasi bila log punya refleksi dan menghapus keduanya saat force', async () => {
    const { habit } = await seedUserAndHabit()
    const log = checkIn(habit.id, '2026-12-02').data
    saveReflection(log.id, { note: 'Hari yang berat', mood: 'struggling' })

    const blocked = undoCheckIn(habit.id, '2026-12-02')
    expect(blocked.ok).toBe(false)
    expect(blocked.error.code).toBe('REFLECTION_CONFIRM_REQUIRED')
    expect(getCheckIn(habit.id, '2026-12-02')).not.toBe(null)
    expect(getReflection(log.id).note).toBe('Hari yang berat')

    const forced = undoCheckIn(habit.id, '2026-12-02', { force: true })
    expect(forced.ok).toBe(true)
    expect(getCheckIn(habit.id, '2026-12-02')).toBe(null)
    expect(getReflection(log.id)).toBe(null)
    expect(getState().dailyReflections).toEqual([])
  })

  it('force tidak diperlukan bila log tanpa refleksi', async () => {
    const { habit } = await seedUserAndHabit()
    checkIn(habit.id, '2026-12-02')
    expect(undoCheckIn(habit.id, '2026-12-02', { force: true }).ok).toBe(true)
  })
})

describe('refleksi harian', () => {
  it('menyimpan catatan yang di-trim dan mood valid', async () => {
    const { habit } = await seedUserAndHabit()
    const log = checkIn(habit.id, '2026-12-02').data

    const result = saveReflection(log.id, {
      note: '  Tenang sekali  ',
      mood: 'energized',
    })

    expect(result.ok).toBe(true)
    expect(result.data).toMatchObject({
      habitLogId: log.id,
      note: 'Tenang sekali',
      mood: 'energized',
    })
    expect(getReflection(log.id)).toEqual(result.data)
  })

  it('upsert mempertahankan id dan createdAt', async () => {
    const { habit } = await seedUserAndHabit()
    const log = checkIn(habit.id, '2026-12-02').data
    const first = saveReflection(log.id, { note: 'Awal' }).data

    travel(new Date(DEFAULT_NOW.getTime() + 60_000))
    const second = saveReflection(log.id, { note: 'Diperbarui', mood: 'neutral' })

    expect(second.ok).toBe(true)
    expect(second.data.id).toBe(first.id)
    expect(second.data.createdAt).toBe(first.createdAt)
    expect(second.data.note).toBe('Diperbarui')
    expect(getState().dailyReflections).toHaveLength(1)
  })

  it('menolak catatan kosong tanpa mood, catatan > 500, dan mood tidak dikenal', async () => {
    const { habit } = await seedUserAndHabit()
    const log = checkIn(habit.id, '2026-12-02').data

    expect(saveReflection(log.id, { note: '   ', mood: null }).error.code).toBe(
      'VALIDATION_ERROR',
    )
    expect(saveReflection(log.id, {}).error.fields.note).toBeTruthy()
    expect(saveReflection(log.id, { note: 'x'.repeat(501) }).error.fields.note).toBeTruthy()
    expect(saveReflection(log.id, { mood: 'senang' }).error.fields.mood).toBeTruthy()
    expect(getState().dailyReflections).toEqual([])
  })

  it('menerima mood saja atau catatan saja', async () => {
    const { habit } = await seedUserAndHabit()
    const log = checkIn(habit.id, '2026-12-02').data

    expect(saveReflection(log.id, { mood: 'neutral' }).ok).toBe(true)
    expect(saveReflection(log.id, { note: 'Hanya catatan' }).ok).toBe(true)
    expect(getReflection(log.id).mood).toBe(null)
    expect(getReflection(log.id).note).toBe('Hanya catatan')
  })

  it('menolak refleksi untuk log yang tidak dikenal', async () => {
    await seedUserAndHabit()
    expect(saveReflection('log-palsu', { note: 'Halo' }).error.code).toBe('LOG_NOT_FOUND')
    expect(getReflection('log-palsu')).toBe(null)
  })

  it('deleteReflection menghapus refleksi tanpa menghapus log', async () => {
    const { habit } = await seedUserAndHabit()
    const log = checkIn(habit.id, '2026-12-02').data
    saveReflection(log.id, { note: 'Akan dihapus' })

    expect(deleteReflection(log.id).ok).toBe(true)
    expect(getReflection(log.id)).toBe(null)
    expect(getCheckIn(habit.id, '2026-12-02')).not.toBe(null)
    expect(deleteReflection('log-palsu').error.code).toBe('LOG_NOT_FOUND')
  })
})
