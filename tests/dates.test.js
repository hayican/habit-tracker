import { describe, expect, it } from 'vitest'
import {
  dateKeyInTimeZone,
  daysBetweenKeys,
  endOfWeekKey,
  isValidDateKey,
  isValidTimeZone,
  listDateKeys,
  localTimeKey,
  monthKeyOf,
  shiftDateKey,
  startOfWeekKey,
  todayKey,
  weekdayOfKey,
  weeksOfMonth,
} from '../src/lib/dates.js'

describe('validasi tanggal', () => {
  it('menerima tanggal kalender nyata dan menolak yang tidak ada', () => {
    expect(isValidDateKey('2026-12-02')).toBe(true)
    expect(isValidDateKey('2024-02-29')).toBe(true)
    expect(isValidDateKey('2026-02-29')).toBe(false)
    expect(isValidDateKey('2026-13-01')).toBe(false)
    expect(isValidDateKey('2026-00-10')).toBe(false)
    expect(isValidDateKey('2026-12-32')).toBe(false)
    expect(isValidDateKey('2026-1-02')).toBe(false)
    expect(isValidDateKey('')).toBe(false)
    expect(isValidDateKey(null)).toBe(false)
  })

  it('memvalidasi zona waktu IANA', () => {
    expect(isValidTimeZone('Asia/Jakarta')).toBe(true)
    expect(isValidTimeZone('Asia/Jayapura')).toBe(true)
    expect(isValidTimeZone('Mars/Olympus')).toBe(false)
    expect(isValidTimeZone('')).toBe(false)
  })
})

describe('tanggal lokal per zona waktu', () => {
  it('menurunkan tanggal lokal dari instant UTC', () => {
    const now = new Date('2026-12-01T16:30:00.000Z')
    expect(dateKeyInTimeZone(now, 'Asia/Jakarta')).toBe('2026-12-01')
    expect(dateKeyInTimeZone(now, 'Asia/Jayapura')).toBe('2026-12-02')
    expect(dateKeyInTimeZone(now, 'UTC')).toBe('2026-12-01')
    expect(todayKey('Asia/Jayapura', now)).toBe('2026-12-02')
  })

  it('membaca jam lokal 24 jam', () => {
    const now = new Date('2026-12-01T16:30:00.000Z')
    expect(localTimeKey(now, 'Asia/Jakarta')).toBe('23:30')
    expect(localTimeKey(now, 'Asia/Jayapura')).toBe('01:30')
    expect(localTimeKey(now, 'UTC')).toBe('16:30')
  })
})

describe('aritmetika tanggal kalender', () => {
  it('menggeser tanggal lintas bulan dan tahun', () => {
    expect(shiftDateKey('2026-12-02', 3)).toBe('2026-12-05')
    expect(shiftDateKey('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftDateKey('2026-03-01', -1)).toBe('2026-02-28')
    expect(shiftDateKey('2024-03-01', -1)).toBe('2024-02-29')
  })

  it('menghasilkan weekday ISO dan batas minggu Senin-Minggu', () => {
    expect(weekdayOfKey('2026-12-02')).toBe(3)
    expect(weekdayOfKey('2026-12-06')).toBe(7)
    expect(startOfWeekKey('2026-12-02')).toBe('2026-11-30')
    expect(endOfWeekKey('2026-12-02')).toBe('2026-12-06')
    expect(startOfWeekKey('2026-11-30')).toBe('2026-11-30')
    expect(endOfWeekKey('2026-12-06')).toBe('2026-12-06')
  })

  it('menghitung selisih hari termasuk negatif', () => {
    expect(daysBetweenKeys('2026-11-30', '2026-12-06')).toBe(6)
    expect(daysBetweenKeys('2026-12-06', '2026-11-30')).toBe(-6)
    expect(daysBetweenKeys('2026-12-02', '2026-12-02')).toBe(0)
  })

  it('membentuk monthKey dan daftar tanggal inklusif', () => {
    expect(monthKeyOf('2026-12-02')).toBe('2026-12')
    expect(listDateKeys('2026-12-30', '2027-01-02')).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ])
    expect(listDateKeys('2026-12-31', '2026-12-01')).toEqual([])
  })

  it('hanya memakai Senin yang tanggalnya berada di bulan tersebut', () => {
    // 1 Des 2026 jatuh pada Selasa; 30 Nov 2026 adalah Senin milik November.
    expect(weeksOfMonth('2026-12')).toEqual([
      '2026-12-07',
      '2026-12-14',
      '2026-12-21',
      '2026-12-28',
    ])
    expect(weeksOfMonth('2026-11')).toEqual([
      '2026-11-02',
      '2026-11-09',
      '2026-11-16',
      '2026-11-23',
      '2026-11-30',
    ])
  })

  it('menolak tanggal atau bulan yang tidak sah', () => {
    expect(() => shiftDateKey('2026-02-30', 1)).toThrow(RangeError)
    expect(() => weekdayOfKey('bukan-tanggal')).toThrow(RangeError)
    expect(() => weeksOfMonth('2026-13')).toThrow(RangeError)
    expect(() => monthKeyOf('2026-12-32')).toThrow(RangeError)
  })
})
