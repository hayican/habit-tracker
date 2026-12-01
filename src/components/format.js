import {
  localTimeKey,
  monthKeyOf,
  shiftDateKey,
} from '../lib/dates.js'

const fullDateFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

const monthFormatter = new Intl.DateTimeFormat('id-ID', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const scoreFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 1,
})

const WEEKDAYS = [
  { short: 'Sen', long: 'Senin' },
  { short: 'Sel', long: 'Selasa' },
  { short: 'Rab', long: 'Rabu' },
  { short: 'Kam', long: 'Kamis' },
  { short: 'Jum', long: 'Jumat' },
  { short: 'Sab', long: 'Sabtu' },
  { short: 'Min', long: 'Minggu' },
]

const MOODS = {
  energized: 'Energik',
  neutral: 'Biasa saja',
  struggling: 'Cukup berat',
}

function parseDateKey(key) {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null
  const [year, month, day] = key.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day, 12))
}

function formatWith(formatter, key) {
  const date = parseDateKey(key)
  return date ? formatter.format(date).replaceAll('.', '') : ''
}

export function formatDateKey(key) {
  return formatWith(dateFormatter, key)
}

export function formatShortDateKey(key) {
  return formatWith(shortDateFormatter, key)
}

export function formatFullDateKey(key) {
  return formatWith(fullDateFormatter, key)
}

export function formatMonthKey(key) {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}$/.test(key)) return ''
  return formatWith(monthFormatter, `${key}-01`)
}

export function formatDateRange(startKey, endKey) {
  if (!startKey || !endKey) return ''
  if (startKey === endKey) return formatDateKey(startKey)
  if (startKey.slice(0, 4) === endKey.slice(0, 4)) {
    return `${formatShortDateKey(startKey)} – ${formatDateKey(endKey)}`
  }
  return `${formatDateKey(startKey)} – ${formatDateKey(endKey)}`
}

export function formatScore(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—'
  return scoreFormatter.format(value)
}

export function formatPercent(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—'
  return `${formatScore(value)}%`
}

export function formatSignedScore(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—'
  if (value > 0) return `+${formatScore(value)}`
  return formatScore(value)
}

export function weekdayShort(weekday) {
  return WEEKDAYS[weekday - 1]?.short ?? ''
}

export function weekdayLong(weekday) {
  return WEEKDAYS[weekday - 1]?.long ?? ''
}

export function moodLabel(mood) {
  return MOODS[mood] ?? ''
}

export function greeting(timezone, now = new Date()) {
  const hour = Number(localTimeKey(now, timezone).slice(0, 2))
  if (hour >= 5 && hour < 12) return 'Selamat pagi'
  if (hour >= 12 && hour < 16) return 'Selamat siang'
  if (hour >= 16 && hour < 19) return 'Selamat sore'
  return 'Selamat malam'
}

export function firstName(fullName) {
  return String(fullName || '').trim().split(/\s+/)[0] || 'teman'
}

export function initials(fullName) {
  const parts = String(fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return '?'
  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

/**
 * Move the visible calendar month by one. Month navigation is presentational;
 * the date arithmetic stays in dates.js.
 */
export function shiftMonthKey(monthKey, direction) {
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return monthKey
  const firstDay = `${monthKey}-01`
  const probe = shiftDateKey(firstDay, direction < 0 ? -1 : 32)
  return monthKeyOf(probe)
}
