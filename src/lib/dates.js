const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_KEY_PATTERN = /^(\d{4})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const dateFormatterCache = new Map();
const timeFormatterCache = new Map();

function pad2(value) {
  return String(value).padStart(2, '0');
}

function padYear(value) {
  return String(value).padStart(4, '0');
}

function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year, month) {
  const lengths = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return lengths[month - 1];
}

function parseDateKey(key) {
  if (typeof key !== 'string') return null;
  const match = DATE_KEY_PATTERN.exec(key);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;

  return { year, month, day };
}

function requireDateKey(key) {
  const parts = parseDateKey(key);
  if (!parts) throw new RangeError(`Tanggal tidak valid: ${String(key)}`);
  return parts;
}

function toUtcDate(key) {
  const { year, month, day } = requireDateKey(key);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

function formatUtcDate(date) {
  return `${padYear(date.getUTCFullYear())}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

function getDateFormatter(timeZone) {
  let formatter = dateFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      calendar: 'gregory',
      numberingSystem: 'latn',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    dateFormatterCache.set(timeZone, formatter);
  }
  return formatter;
}

function getTimeFormatter(timeZone) {
  let formatter = timeFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      calendar: 'gregory',
      numberingSystem: 'latn',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    timeFormatterCache.set(timeZone, formatter);
  }
  return formatter;
}

export function isValidDateKey(key) {
  return parseDateKey(key) !== null;
}

export function isValidTimeZone(timeZone) {
  if (typeof timeZone !== 'string' || timeZone.length === 0) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function dateKeyInTimeZone(input, timeZone) {
  if (!isValidTimeZone(timeZone)) {
    throw new RangeError(`Zona waktu tidak valid: ${String(timeZone)}`);
  }
  const date = input instanceof Date ? new Date(input.getTime()) : new Date(input);
  if (Number.isNaN(date.getTime())) throw new RangeError('Waktu tidak valid.');

  let year = 0;
  let month = 0;
  let day = 0;
  for (const part of getDateFormatter(timeZone).formatToParts(date)) {
    if (part.type === 'year') year = Number(part.value);
    else if (part.type === 'month') month = Number(part.value);
    else if (part.type === 'day') day = Number(part.value);
  }
  return `${padYear(year)}-${pad2(month)}-${pad2(day)}`;
}

export function todayKey(timeZone, now = new Date()) {
  return dateKeyInTimeZone(now, timeZone);
}

export function localTimeKey(now, timeZone) {
  if (!isValidTimeZone(timeZone)) {
    throw new RangeError(`Zona waktu tidak valid: ${String(timeZone)}`);
  }
  const date = now instanceof Date ? new Date(now.getTime()) : new Date(now);
  if (Number.isNaN(date.getTime())) throw new RangeError('Waktu tidak valid.');

  let hour = 0;
  let minute = 0;
  for (const part of getTimeFormatter(timeZone).formatToParts(date)) {
    if (part.type === 'hour') hour = Number(part.value);
    else if (part.type === 'minute') minute = Number(part.value);
  }
  return `${pad2(hour)}:${pad2(minute)}`;
}

export function shiftDateKey(key, days) {
  if (!Number.isInteger(days)) throw new RangeError('Jumlah hari harus bilangan bulat.');
  const date = toUtcDate(key);
  date.setUTCDate(date.getUTCDate() + days);
  return formatUtcDate(date);
}

export function weekdayOfKey(key) {
  const weekday = toUtcDate(key).getUTCDay();
  return weekday === 0 ? 7 : weekday;
}

export function startOfWeekKey(key) {
  return shiftDateKey(key, -(weekdayOfKey(key) - 1));
}

export function endOfWeekKey(key) {
  return shiftDateKey(key, 7 - weekdayOfKey(key));
}

export function daysBetweenKeys(fromKey, toKey) {
  const from = toUtcDate(fromKey).getTime();
  const to = toUtcDate(toKey).getTime();
  return Math.round((to - from) / MS_PER_DAY);
}

export function monthKeyOf(key) {
  requireDateKey(key);
  return key.slice(0, 7);
}

export function listDateKeys(startKey, endKey) {
  const start = toUtcDate(startKey).getTime();
  const end = toUtcDate(endKey).getTime();
  if (start > end) return [];

  const keys = [];
  for (let time = start; time <= end; time += MS_PER_DAY) {
    keys.push(formatUtcDate(new Date(time)));
  }
  return keys;
}

export function weeksOfMonth(monthKey) {
  if (typeof monthKey !== 'string') throw new RangeError('Bulan tidak valid.');
  const match = MONTH_KEY_PATTERN.exec(monthKey);
  if (!match) throw new RangeError(`Bulan tidak valid: ${monthKey}`);

  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) throw new RangeError(`Bulan tidak valid: ${monthKey}`);

  const firstKey = `${padYear(year)}-${pad2(month)}-01`;
  let monday = startOfWeekKey(firstKey);
  while (monthKeyOf(monday) !== monthKey) {
    monday = shiftDateKey(monday, 7);
  }

  const weeks = [];
  while (monthKeyOf(monday) === monthKey) {
    weeks.push(monday);
    monday = shiftDateKey(monday, 7);
  }
  return weeks;
}
