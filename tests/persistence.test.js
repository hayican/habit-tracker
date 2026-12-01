import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createHabit,
  getCurrentUser,
  getState,
  register,
  resetStore,
  subscribe,
} from '../src/lib/habitStore.js'
import { resetEnvironment, seedUserAndHabit, teardownEnvironment } from './helpers.js'

const STORAGE_KEY = 'habitTracker.v1'
const CORRUPT_KEY = 'habitTracker.v1.corrupt'

beforeEach(() => {
  resetEnvironment()
})

afterEach(() => {
  vi.restoreAllMocks()
  teardownEnvironment()
})

describe('reaktivitas dan transaksi', () => {
  it('memanggil subscriber setelah mutasi committed dan berhenti setelah unsubscribe', async () => {
    let calls = 0
    const unsubscribe = subscribe(() => {
      calls += 1
    })

    await register({
      email: 'luna@example.com',
      password: 'password123',
      fullName: 'Luna',
    })
    expect(calls).toBe(1)

    expect(createHabit({ name: 'Baca', weeklyTarget: 2 }).ok).toBe(true)
    expect(calls).toBe(2)

    unsubscribe()
    expect(createHabit({ name: 'Lari', weeklyTarget: 2 }).ok).toBe(true)
    expect(calls).toBe(2)
  })

  it('mutasi gagal tidak mengubah state, storage, atau memanggil subscriber', async () => {
    await seedUserAndHabit()
    const before = getState()
    const rawBefore = localStorage.getItem(STORAGE_KEY)
    let calls = 0
    const unsubscribe = subscribe(() => {
      calls += 1
    })

    const invalid = createHabit({ name: '   ', weeklyTarget: 99 })

    expect(invalid.ok).toBe(false)
    expect(getState()).toEqual(before)
    expect(localStorage.getItem(STORAGE_KEY)).toBe(rawBefore)
    expect(calls).toBe(0)
    unsubscribe()
  })

  it('mengembalikan STORAGE_ERROR dan mempertahankan state saat write gagal', async () => {
    await seedUserAndHabit()
    const before = getState()
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function setItem(key, value) {
      if (key === STORAGE_KEY) {
        throw new DOMException('Penuh', 'QuotaExceededError')
      }
      return original.call(this, key, value)
    })

    const result = createHabit({ name: 'Habit baru', weeklyTarget: 2 })

    expect(result.ok).toBe(false)
    expect(result.error.code).toBe('STORAGE_ERROR')
    expect(getState()).toEqual(before)
  })

  it('register melaporkan STORAGE_ERROR tanpa membuat user', async () => {
    const original = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function setItem(key, value) {
      if (key === STORAGE_KEY) {
        throw new DOMException('Penuh', 'QuotaExceededError')
      }
      return original.call(this, key, value)
    })

    const result = await register({
      email: 'luna@example.com',
      password: 'password123',
      fullName: 'Luna',
    })

    expect(result.ok).toBe(false)
    expect(result.error.code).toBe('STORAGE_ERROR')
    expect(getCurrentUser()).toBe(null)
    expect(getState().users).toEqual([])
  })
})

describe('hydrate dari localStorage', () => {
  it('memulihkan sesi, habit, dan log setelah reload modul', async () => {
    await seedUserAndHabit()
    const created = createHabit({ name: 'Setelah reload', weeklyTarget: 2 })
    expect(created.ok).toBe(true)

    vi.resetModules()
    const fresh = await import('../src/lib/habitStore.js')

    expect(fresh.getCurrentUser()).toMatchObject({ email: 'luna@example.com' })
    expect(fresh.listHabits().map((habit) => habit.name)).toEqual([
      'Baca 10 halaman',
      'Setelah reload',
    ])
    expect(fresh.getState().sessionUserId).toBe(fresh.getCurrentUser().id)
  })

  it('JSON korup diselamatkan ke backup lalu mulai dengan state kosong', async () => {
    const raw = '{ini bukan json'
    localStorage.setItem(STORAGE_KEY, raw)

    vi.resetModules()
    const fresh = await import('../src/lib/habitStore.js')

    expect(fresh.getState()).toMatchObject({
      users: [],
      habits: [],
      habitLogs: [],
      dailyReflections: [],
      habitReminders: [],
      sessionUserId: null,
    })
    expect(localStorage.getItem(CORRUPT_KEY)).toBe(raw)
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw)
    expect(fresh.getCurrentUser()).toBe(null)
  })

  it('JSON valid dengan struktur salah diperlakukan korup', async () => {
    const raw = JSON.stringify({ version: 1, users: 'bukan-array' })
    localStorage.setItem(STORAGE_KEY, raw)

    vi.resetModules()
    const fresh = await import('../src/lib/habitStore.js')

    expect(fresh.getState().users).toEqual([])
    expect(localStorage.getItem(CORRUPT_KEY)).toBe(raw)
  })

  it('resetStore menghapus storage, cache, sesi, dan memberi notifikasi', async () => {
    await seedUserAndHabit()
    let notified = 0
    subscribe(() => {
      notified += 1
    })

    resetStore()

    expect(notified).toBe(1)
    expect(getState()).toMatchObject({ users: [], habits: [], sessionUserId: null })
    expect(getCurrentUser()).toBe(null)
    expect(localStorage.getItem(STORAGE_KEY)).toBe(null)
  })
})
