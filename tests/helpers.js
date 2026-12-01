import { vi } from 'vitest'
import { checkIn, createHabit, register, resetStore } from '../src/lib/habitStore.js'

export const JAKARTA = 'Asia/Jakarta'

/** Wednesday 2 December 2026, 10:00 in Asia/Jakarta. */
export const DEFAULT_NOW = new Date('2026-12-02T03:00:00.000Z')

export function resetEnvironment(now = DEFAULT_NOW) {
  vi.useFakeTimers()
  vi.setSystemTime(now instanceof Date ? new Date(now.getTime()) : new Date(now))
  localStorage.clear()
  resetStore()
}

export function teardownEnvironment() {
  vi.useRealTimers()
}

export function travel(iso) {
  vi.setSystemTime(iso instanceof Date ? new Date(iso.getTime()) : new Date(iso))
}

/** 10:00 local time on the given date key, expressed as a UTC instant. */
export function jakartaInstant(dateKey, hour = 10, minute = 0) {
  const hh = String(hour).padStart(2, '0')
  const mm = String(minute).padStart(2, '0')
  return new Date(`${dateKey}T${hh}:${mm}:00+07:00`)
}

/**
 * Register the default account, create one habit, and return both.
 * The habit is created at the current fake clock.
 */
export async function seedUserAndHabit(habitInput = {}) {
  const registered = await register({
    email: 'luna@example.com',
    password: 'password123',
    fullName: 'Luna QA',
  })
  if (!registered.ok) throw new Error(registered.error.message)
  const habitResult = createHabit({
    name: 'Baca 10 halaman',
    weeklyTarget: 5,
    ...habitInput,
  })
  if (!habitResult.ok) throw new Error(habitResult.error.message)
  return { user: registered.data, habit: habitResult.data }
}

/**
 * Record a check-in on `dateKey` at `hour` local Asia/Jakarta time.
 * checkIn receives the same instant as `now` so the call is deterministic.
 */
export function checkInAt(habitId, dateKey, hour = 10, minute = 0) {
  const now = jakartaInstant(dateKey, hour, minute)
  vi.setSystemTime(now)
  return checkIn(habitId, dateKey, { now })
}

export function pad2(value) {
  return String(value).padStart(2, '0')
}
