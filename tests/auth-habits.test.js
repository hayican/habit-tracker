import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  archiveHabit,
  checkIn,
  createHabit,
  deleteAccount,
  deleteHabit,
  getCurrentUser,
  getHabit,
  getHabitReminder,
  getReflection,
  getState,
  listHabits,
  login,
  logout,
  register,
  saveReflection,
  unarchiveHabit,
  updateHabit,
  updateProfile,
} from '../src/lib/habitStore.js'
import { DEFAULT_NOW, resetEnvironment, teardownEnvironment } from './helpers.js'

const ACCOUNT = {
  email: 'luna@example.com',
  password: 'password123',
  fullName: 'Luna QA',
}

async function registerLuna() {
  const result = await register(ACCOUNT)
  expect(result.ok).toBe(true)
  return result.data
}

beforeEach(() => {
  resetEnvironment()
})

afterEach(() => {
  teardownEnvironment()
})

describe('autentikasi', () => {
  it('register otomatis login dan menyimpan password sebagai hash + salt', async () => {
    const user = await registerLuna()

    expect(user).toMatchObject({
      email: 'luna@example.com',
      fullName: 'Luna QA',
      timezone: 'Asia/Jakarta',
      remindersEnabled: true,
    })
    expect(user).not.toHaveProperty('passwordHash')
    expect(user).not.toHaveProperty('passwordSalt')
    expect(getCurrentUser()).toEqual(user)

    const stored = getState().users[0]
    expect(stored.passwordHash).toMatch(/^[a-f0-9]{64}$/)
    expect(stored.passwordSalt).toMatch(/^[a-f0-9]{32}$/)
    expect(stored.passwordHash).not.toContain(ACCOUNT.password)
    expect(JSON.stringify(getState())).not.toContain(ACCOUNT.password)
  })

  it('menormalkan email dan menolak email duplikat tanpa mengubah state', async () => {
    await register({
      email: '  LUNA@Example.COM ',
      password: 'password123',
      fullName: 'Luna',
    })
    const before = getState()

    const duplicate = await register({
      email: 'luna@example.com',
      password: 'password456',
      fullName: 'Luna Lain',
    })

    expect(duplicate.ok).toBe(false)
    expect(duplicate.error.code).toBe('AUTH_EMAIL_TAKEN')
    expect(duplicate.error.fields.email).toBeTruthy()
    expect(getState()).toEqual(before)
  })

  it('memvalidasi email, password, dan nama saat register', async () => {
    const badEmail = await register({ ...ACCOUNT, email: 'bukan-email' })
    expect(badEmail.ok).toBe(false)
    expect(badEmail.error.code).toBe('AUTH_INVALID_EMAIL')
    expect(badEmail.error.fields.email).toBeTruthy()

    const shortPassword = await register({ ...ACCOUNT, password: '1234567' })
    expect(shortPassword.ok).toBe(false)
    expect(shortPassword.error.code).toBe('AUTH_WEAK_PASSWORD')
    expect(shortPassword.error.fields.password).toBeTruthy()

    const blankName = await register({ ...ACCOUNT, fullName: '   ' })
    expect(blankName.ok).toBe(false)
    expect(blankName.error.code).toBe('VALIDATION_ERROR')
    expect(blankName.error.fields.fullName).toBeTruthy()

    expect(getCurrentUser()).toBe(null)
    expect(getState().users).toHaveLength(0)
  })

  it('login gagal tidak mengubah sesi dan login berhasil memulihkan data', async () => {
    const user = await registerLuna()
    const created = createHabit({ name: 'Jalan pagi', weeklyTarget: 3 })
    expect(created.ok).toBe(true)

    logout()
    expect(getCurrentUser()).toBe(null)

    const wrong = await login({ email: ACCOUNT.email, password: 'password-salah' })
    expect(wrong.ok).toBe(false)
    expect(wrong.error.code).toBe('AUTH_INVALID_CREDENTIALS')
    expect(getCurrentUser()).toBe(null)

    const unknown = await login({ email: 'nobody@example.com', password: 'password123' })
    expect(unknown.ok).toBe(false)
    expect(unknown.error.code).toBe('AUTH_INVALID_CREDENTIALS')

    const success = await login({ email: '  LUNA@EXAMPLE.COM ', password: ACCOUNT.password })
    expect(success.ok).toBe(true)
    expect(success.data.id).toBe(user.id)
    expect(listHabits().map((habit) => habit.name)).toEqual(['Jalan pagi'])
  })

  it('register gagal tidak menimpa sesi lama', async () => {
    await registerLuna()
    const sessionBefore = getState().sessionUserId

    const duplicate = await register({
      email: 'luna@example.com',
      password: 'password456',
      fullName: 'Orang Lain',
    })

    expect(duplicate.ok).toBe(false)
    expect(getState().sessionUserId).toBe(sessionBefore)
  })

  it('updateProfile memvalidasi nama, timezone, dan toggle reminder', async () => {
    await registerLuna()

    expect(updateProfile({ fullName: '  ' }).error.code).toBe('VALIDATION_ERROR')
    expect(updateProfile({ timezone: 'Bukan/Zona' }).error.fields.timezone).toBeTruthy()
    expect(updateProfile({ remindersEnabled: 'ya' }).error.fields.remindersEnabled).toBeTruthy()

    const result = updateProfile({
      fullName: '  Luna Baru ',
      timezone: 'Asia/Jayapura',
      remindersEnabled: false,
    })

    expect(result.ok).toBe(true)
    expect(result.data).toMatchObject({
      fullName: 'Luna Baru',
      timezone: 'Asia/Jayapura',
      remindersEnabled: false,
    })
    expect(getCurrentUser()).toEqual(result.data)

    logout()
    expect(updateProfile({ fullName: 'X' }).error.code).toBe('AUTH_REQUIRED')
  })
})

describe('isolasi data antar user', () => {
  it('user lain tidak dapat membaca atau mengubah habit milik user pertama', async () => {
    await registerLuna()
    const habit = createHabit({ name: 'Habit Luna', weeklyTarget: 3 }).data
    logout()

    await register({
      email: 'roni@example.com',
      password: 'password123',
      fullName: 'Roni',
    })

    expect(getHabit(habit.id)).toBe(null)
    expect(listHabits()).toEqual([])
    expect(updateHabit(habit.id, { name: 'Diambil' }).error.code).toBe('HABIT_NOT_FOUND')
    expect(archiveHabit(habit.id).error.code).toBe('HABIT_NOT_FOUND')
    expect(deleteHabit(habit.id).error.code).toBe('HABIT_NOT_FOUND')
    expect(checkIn(habit.id, '2026-12-02').error.code).toBe('HABIT_NOT_FOUND')
  })

  it('tanpa sesi, mutasi mengembalikan AUTH_REQUIRED dan query menolak akses', async () => {
    await registerLuna()
    createHabit({ name: 'Habit', weeklyTarget: 2 })
    logout()

    expect(createHabit({ name: 'Habit baru', weeklyTarget: 2 }).error.code).toBe('AUTH_REQUIRED')
    expect(updateHabit('apa-saja', {}).error.code).toBe('AUTH_REQUIRED')
    expect(deleteAccount().error.code).toBe('AUTH_REQUIRED')

    let thrown = null
    try {
      listHabits()
    } catch (error) {
      thrown = error
    }
    expect(thrown).toMatchObject({ code: 'AUTH_REQUIRED' })
    expect(getCurrentUser()).toBe(null)
  })
})

describe('validasi habit', () => {
  beforeEach(async () => {
    await registerLuna()
  })

  it('menolak nama kosong, hanya spasi, dan lebih dari 60 karakter', () => {
    for (const name of ['', '   ', 'x'.repeat(61)]) {
      const result = createHabit({ name, weeklyTarget: 2 })
      expect(result.ok).toBe(false)
      expect(result.error.code).toBe('VALIDATION_ERROR')
      expect(result.error.fields.name).toBeTruthy()
    }
    expect(getState().habits).toEqual([])
  })

  it('menolak target di luar 1–7 atau bukan bilangan bulat', () => {
    for (const weeklyTarget of [0, 8, 2.5, '3', null]) {
      const result = createHabit({ name: 'Habit', weeklyTarget })
      expect(result.ok).toBe(false)
      expect(result.error.fields.weeklyTarget).toBeTruthy()
    }
  })

  it('menolak rest day duplikat, di luar 1–7, atau lebih dari 6', () => {
    for (const restDays of [[1, 1], [0], [8], [1, 2, 3, 4, 5, 6, 7]]) {
      const result = createHabit({ name: 'Habit', weeklyTarget: 1, restDays })
      expect(result.ok).toBe(false)
      expect(result.error.fields.restDays).toBeTruthy()
    }
  })

  it('menolak target yang melebihi 7 dikurangi jumlah rest day', () => {
    const tooHigh = createHabit({
      name: 'Habit',
      weeklyTarget: 4,
      restDays: [1, 2, 3, 4],
    })
    expect(tooHigh.ok).toBe(false)
    expect(tooHigh.error.fields.weeklyTarget).toBeTruthy()

    const atLimit = createHabit({
      name: 'Habit pas',
      weeklyTarget: 3,
      restDays: [1, 2, 3, 4],
    })
    expect(atLimit.ok).toBe(true)
    expect(atLimit.data.restDays).toEqual([1, 2, 3, 4])
  })

  it('menormalkan nama dan mengizinkan nama duplikat', () => {
    const first = createHabit({ name: '  Baca  ', weeklyTarget: 2 })
    const second = createHabit({ name: 'Baca', weeklyTarget: 4 })

    expect(first.ok).toBe(true)
    expect(first.data.name).toBe('Baca')
    expect(second.ok).toBe(true)
    expect(listHabits()).toHaveLength(2)
  })

  it('memvalidasi reminder HH:MM 24 jam dan menjaga satu reminder per habit', () => {
    const invalid = createHabit({
      name: 'Habit',
      weeklyTarget: 2,
      reminderTime: '9:00',
    })
    expect(invalid.ok).toBe(false)
    expect(invalid.error.fields.reminderTime).toBeTruthy()

    for (const reminderTime of ['24:00', '09:60', '0900', '']) {
      expect(
        createHabit({ name: 'Habit', weeklyTarget: 2, reminderTime }).ok,
      ).toBe(false)
    }

    const habit = createHabit({
      name: 'Habit',
      weeklyTarget: 2,
      reminderTime: '07:30',
    }).data
    expect(getHabitReminder(habit.id)).toMatchObject({
      habitId: habit.id,
      reminderTime: '07:30',
      isActive: true,
    })
    expect(createHabit({ name: 'Tanpa reminder', weeklyTarget: 2 }).ok).toBe(true)
    expect(getHabitReminder(getState().habits[1].id)).toBe(null)
  })

  it('patch update mempertahankan field yang tidak dikirim dan menerapkan invariant baru', () => {
    const habit = createHabit({
      name: 'Habit',
      weeklyTarget: 3,
      restDays: [1],
      reminderTime: '08:00',
    }).data

    const renamed = updateHabit(habit.id, { name: 'Nama Baru' })
    expect(renamed.ok).toBe(true)
    expect(renamed.data).toMatchObject({
      name: 'Nama Baru',
      weeklyTarget: 3,
      restDays: [1],
    })
    expect(getHabitReminder(habit.id).reminderTime).toBe('08:00')

    const invalid = updateHabit(habit.id, { restDays: [1, 2, 3, 4, 5] })
    expect(invalid.ok).toBe(false)
    expect(invalid.error.fields.restDays).toBeTruthy()

    const valid = updateHabit(habit.id, {
      weeklyTarget: 2,
      restDays: [1, 2, 3, 4, 5],
    })
    expect(valid.ok).toBe(true)

    expect(updateHabit(habit.id, { name: '   ' }).error.fields.name).toBeTruthy()
    expect(updateHabit(habit.id, { reminderTime: '7:00' }).error.fields.reminderTime).toBeTruthy()
  })

  it('reminder null menghapus dan string meng-upsert tanpa duplikasi', () => {
    const habit = createHabit({
      name: 'Habit',
      weeklyTarget: 2,
      reminderTime: '08:00',
    }).data
    const reminderId = getHabitReminder(habit.id).id

    const updated = updateHabit(habit.id, { reminderTime: '09:15' })
    expect(updated.ok).toBe(true)
    expect(getHabitReminder(habit.id)).toMatchObject({
      id: reminderId,
      reminderTime: '09:15',
    })
    expect(
      getState().habitReminders.filter((reminder) => reminder.habitId === habit.id),
    ).toHaveLength(1)

    expect(updateHabit(habit.id, { reminderTime: null }).ok).toBe(true)
    expect(getHabitReminder(habit.id)).toBe(null)
  })
})

describe('arsip dan hapus permanen', () => {
  beforeEach(async () => {
    await registerLuna()
  })

  it('arsip menyembunyikan habit dari daftar aktif tetapi menyimpan histori', async () => {
    const habit = createHabit({
      name: 'Habit',
      weeklyTarget: 3,
      reminderTime: '09:00',
    }).data
    const log = checkIn(habit.id, '2026-12-02').data
    expect(saveReflection(log.id, { note: 'Pertama' }).ok).toBe(true)

    expect(archiveHabit(habit.id).ok).toBe(true)
    expect(listHabits()).toEqual([])
    expect(listHabits({ includeArchived: true })).toHaveLength(1)
    expect(getHabit(habit.id).isArchived).toBe(true)
    expect(getReflection(log.id).note).toBe('Pertama')

    expect(checkIn(habit.id, '2026-12-02').error.code).toBe('HABIT_ARCHIVED')

    expect(unarchiveHabit(habit.id).ok).toBe(true)
    expect(listHabits()).toHaveLength(1)
    expect(getHabit(habit.id).isArchived).toBe(false)
  })

  it('delete permanen menghapus habit, log, refleksi, dan reminder', async () => {
    const habit = createHabit({
      name: 'Habit',
      weeklyTarget: 3,
      reminderTime: '09:00',
    }).data
    const log = checkIn(habit.id, '2026-12-02').data
    saveReflection(log.id, { mood: 'neutral' })

    expect(getState().habitReminders).toHaveLength(1)
    expect(deleteHabit(habit.id).ok).toBe(true)

    expect(getState().habits).toEqual([])
    expect(getState().habitLogs).toEqual([])
    expect(getState().dailyReflections).toEqual([])
    expect(getState().habitReminders).toEqual([])
    expect(getHabit(habit.id)).toBe(null)
    expect(getReflection(log.id)).toBe(null)
    expect(deleteHabit(habit.id).error.code).toBe('HABIT_NOT_FOUND')
  })
})

describe('hapus akun', () => {
  it('menghapus seluruh entitas user, sesi, dan mencegah login lagi', async () => {
    await registerLuna()
    const habit = createHabit({
      name: 'Habit',
      weeklyTarget: 3,
      reminderTime: '09:00',
    }).data
    const log = checkIn(habit.id, '2026-12-02').data
    saveReflection(log.id, { note: 'Catatan' })

    // User kedua tidak boleh ikut terhapus.
    await register({
      email: 'roni@example.com',
      password: 'password123',
      fullName: 'Roni',
    })
    const roniHabit = createHabit({ name: 'Habit Roni', weeklyTarget: 2 }).data
    const lunaId = getState().users.find((user) => user.email === 'luna@example.com').id
    expect(getState().users).toHaveLength(2)

    await login({ email: 'luna@example.com', password: ACCOUNT.password })
    expect(deleteAccount().ok).toBe(true)

    const state = getState()
    expect(state.users.some((user) => user.id === lunaId)).toBe(false)
    expect(state.sessionUserId).toBe(null)
    expect(state.habits.map((item) => item.id)).toEqual([roniHabit.id])
    expect(state.habitLogs.some((item) => item.userId === lunaId)).toBe(false)
    expect(state.dailyReflections.some((item) => item.userId === lunaId)).toBe(false)
    expect(state.habitReminders.some((item) => item.userId === lunaId)).toBe(false)

    const relogin = await login({ email: 'luna@example.com', password: ACCOUNT.password })
    expect(relogin.ok).toBe(false)
    expect(getCurrentUser()).toBe(null)
  })
})

describe('clock default test', () => {
  it('memakai waktu sistem saat register', async () => {
    const user = await registerLuna()
    expect(user.createdAt).toBe(DEFAULT_NOW.toISOString())
  })
})
