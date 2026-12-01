import {
  dateKeyInTimeZone,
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
} from './dates.js';
import {
  computeDelta,
  computeEffectiveTarget,
  computeHabitMonthScore,
  computeHabitWeekScore,
  computeMonthlyScore,
  computeOverallWeekScore,
  round1,
} from './scoring.js';

export {
  computeDelta,
  computeEffectiveTarget,
  computeHabitMonthScore,
  computeHabitWeekScore,
  computeMonthlyScore,
  computeOverallWeekScore,
  round1,
};

const STORAGE_KEY = 'habitTracker.v1';
const CORRUPT_STORAGE_KEY = 'habitTracker.v1.corrupt';
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MOODS = ['energized', 'neutral', 'struggling'];
const TIME_BLOCKS = ['pagi', 'siang', 'sore', 'malam'];

const listeners = new Set();
let state = null;
let hydrated = false;

const timeFormatterCache = new Map();

function emptyState() {
  return {
    version: 1,
    users: [],
    sessionUserId: null,
    habits: [],
    habitLogs: [],
    dailyReflections: [],
    habitReminders: [],
  };
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function ok(data) {
  return { ok: true, data };
}

function failure(code, message, fields) {
  const error = { code, message };
  if (fields && Object.keys(fields).length > 0) error.fields = fields;
  return { ok: false, error };
}

function authRequired() {
  return failure('AUTH_REQUIRED', 'Sesi tidak ditemukan. Silakan masuk kembali.');
}

function codedError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function compareStrings(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function toDate(value) {
  return value instanceof Date ? new Date(value.getTime()) : new Date(value);
}

function getStorage() {
  try {
    return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null;
  } catch {
    return null;
  }
}

function isValidUserRecord(user) {
  return (
    isObject(user) &&
    typeof user.id === 'string' &&
    typeof user.email === 'string' &&
    typeof user.fullName === 'string' &&
    typeof user.passwordHash === 'string' &&
    typeof user.passwordSalt === 'string' &&
    typeof user.timezone === 'string' &&
    isValidTimeZone(user.timezone) &&
    typeof user.remindersEnabled === 'boolean' &&
    typeof user.createdAt === 'string'
  );
}

function isValidHabitRecord(habit) {
  return (
    isObject(habit) &&
    typeof habit.id === 'string' &&
    typeof habit.userId === 'string' &&
    typeof habit.name === 'string' &&
    Number.isInteger(habit.weeklyTarget) &&
    Array.isArray(habit.restDays) &&
    typeof habit.isArchived === 'boolean' &&
    typeof habit.createdAt === 'string' &&
    typeof habit.updatedAt === 'string'
  );
}

function isValidLogRecord(log) {
  return (
    isObject(log) &&
    typeof log.id === 'string' &&
    typeof log.habitId === 'string' &&
    typeof log.userId === 'string' &&
    isValidDateKey(log.logDate) &&
    typeof log.completedAt === 'string'
  );
}

function isValidReflectionRecord(reflection) {
  return (
    isObject(reflection) &&
    typeof reflection.id === 'string' &&
    typeof reflection.habitLogId === 'string' &&
    typeof reflection.userId === 'string' &&
    typeof reflection.note === 'string' &&
    (reflection.mood === null || MOODS.includes(reflection.mood)) &&
    typeof reflection.createdAt === 'string'
  );
}

function isValidReminderRecord(reminder) {
  return (
    isObject(reminder) &&
    typeof reminder.id === 'string' &&
    typeof reminder.habitId === 'string' &&
    typeof reminder.userId === 'string' &&
    typeof reminder.reminderTime === 'string' &&
    typeof reminder.isActive === 'boolean'
  );
}

function isValidStateShape(value) {
  return (
    isObject(value) &&
    value.version === 1 &&
    (value.sessionUserId === null || typeof value.sessionUserId === 'string') &&
    Array.isArray(value.users) &&
    Array.isArray(value.habits) &&
    Array.isArray(value.habitLogs) &&
    Array.isArray(value.dailyReflections) &&
    Array.isArray(value.habitReminders) &&
    value.users.every(isValidUserRecord) &&
    value.habits.every(isValidHabitRecord) &&
    value.habitLogs.every(isValidLogRecord) &&
    value.dailyReflections.every(isValidReflectionRecord) &&
    value.habitReminders.every(isValidReminderRecord)
  );
}

function loadState() {
  if (hydrated) return state;
  hydrated = true;
  state = emptyState();

  const storage = getStorage();
  if (!storage) return state;

  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return state;
  }
  if (raw === null || raw === undefined) return state;

  try {
    const parsed = JSON.parse(raw);
    if (!isValidStateShape(parsed)) throw new Error('invalid state');
    state = {
      version: 1,
      users: parsed.users,
      sessionUserId: parsed.sessionUserId,
      habits: parsed.habits,
      habitLogs: parsed.habitLogs,
      dailyReflections: parsed.dailyReflections,
      habitReminders: parsed.habitReminders,
    };
  } catch {
    try {
      storage.setItem(CORRUPT_STORAGE_KEY, raw);
    } catch {
      // Backup is best effort; the store must still recover with empty state.
    }
    state = emptyState();
  }
  return state;
}

function notify() {
  for (const listener of [...listeners]) {
    try {
      listener();
    } catch {
      // A broken subscriber must not invalidate a committed mutation.
    }
  }
}

function commit(mutator) {
  const current = loadState();
  const draft = clone(current);
  const result = mutator(draft);
  if (!result || result.ok !== true) return result;

  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      return failure('STORAGE_ERROR', 'Data gagal disimpan. Coba lagi.');
    }
  }

  state = draft;
  notify();
  return result;
}

function findSessionUser(current) {
  if (!current.sessionUserId) return null;
  return current.users.find((user) => user.id === current.sessionUserId) ?? null;
}

function currentSession() {
  const current = loadState();
  return { current, user: findSessionUser(current) };
}

function requireSession() {
  const session = currentSession();
  if (!session.user) throw codedError('AUTH_REQUIRED', 'Sesi tidak ditemukan. Silakan masuk kembali.');
  return session;
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    timezone: user.timezone,
    remindersEnabled: user.remindersEnabled,
    createdAt: user.createdAt,
  };
}

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function randomHex(byteLength) {
  const bytes = new Uint8Array(byteLength);
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    cryptoApi.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function newId() {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID();
  }
  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    cryptoApi.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotateRight(value, bits) {
  return (value >>> bits) | (value << (32 - bits));
}

function utf8Bytes(text) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text);
  const escaped = unescape(encodeURIComponent(text));
  const bytes = new Uint8Array(escaped.length);
  for (let i = 0; i < escaped.length; i += 1) bytes[i] = escaped.charCodeAt(i);
  return bytes;
}

function sha256Hex(text) {
  const bytes = utf8Bytes(text);
  const bitLength = bytes.length * 8;
  const paddedLength = Math.ceil((bytes.length + 9) / 64) * 64;
  const buffer = new Uint8Array(paddedLength);
  buffer.set(bytes);
  buffer[bytes.length] = 0x80;

  const highBits = Math.floor(bitLength / 0x100000000);
  const lowBits = bitLength >>> 0;
  buffer[paddedLength - 8] = (highBits >>> 24) & 0xff;
  buffer[paddedLength - 7] = (highBits >>> 16) & 0xff;
  buffer[paddedLength - 6] = (highBits >>> 8) & 0xff;
  buffer[paddedLength - 5] = highBits & 0xff;
  buffer[paddedLength - 4] = (lowBits >>> 24) & 0xff;
  buffer[paddedLength - 3] = (lowBits >>> 16) & 0xff;
  buffer[paddedLength - 2] = (lowBits >>> 8) & 0xff;
  buffer[paddedLength - 1] = lowBits & 0xff;

  const hash = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const words = new Uint32Array(64);

  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      const index = offset + i * 4;
      words[i] =
        ((buffer[index] << 24) |
          (buffer[index + 1] << 16) |
          (buffer[index + 2] << 8) |
          buffer[index + 3]) >>>
        0;
    }
    for (let i = 16; i < 64; i += 1) {
      const first = words[i - 15];
      const second = words[i - 2];
      const sigma0 = rotateRight(first, 7) ^ rotateRight(first, 18) ^ (first >>> 3);
      const sigma1 = rotateRight(second, 17) ^ rotateRight(second, 19) ^ (second >>> 10);
      words[i] = (words[i - 16] + sigma0 + words[i - 7] + sigma1) >>> 0;
    }

    let a = hash[0];
    let b = hash[1];
    let c = hash[2];
    let d = hash[3];
    let e = hash[4];
    let f = hash[5];
    let g = hash[6];
    let h = hash[7];

    for (let i = 0; i < 64; i += 1) {
      const sum1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
      const choose = (e & f) ^ (~e & g);
      const temp1 = (h + sum1 + choose + SHA256_K[i] + words[i]) >>> 0;
      const sum0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (sum0 + majority) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    hash[0] = (hash[0] + a) >>> 0;
    hash[1] = (hash[1] + b) >>> 0;
    hash[2] = (hash[2] + c) >>> 0;
    hash[3] = (hash[3] + d) >>> 0;
    hash[4] = (hash[4] + e) >>> 0;
    hash[5] = (hash[5] + f) >>> 0;
    hash[6] = (hash[6] + g) >>> 0;
    hash[7] = (hash[7] + h) >>> 0;
  }

  return hash.map((value) => value.toString(16).padStart(8, '0')).join('');
}

function isValidReminderTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function normalizeRestDays(restDays) {
  if (!Array.isArray(restDays)) {
    return { error: 'Hari istirahat tidak valid.' };
  }
  if (restDays.length > 6) {
    return { error: 'Maksimal 6 hari istirahat.' };
  }
  const seen = new Set();
  for (const day of restDays) {
    if (!Number.isInteger(day) || day < 1 || day > 7) {
      return { error: 'Hari istirahat harus angka 1–7.' };
    }
    if (seen.has(day)) {
      return { error: 'Hari istirahat tidak boleh duplikat.' };
    }
    seen.add(day);
  }
  return { value: [...restDays].sort((left, right) => left - right) };
}

function isUnlocked(current, user, nowDate) {
  const totalCheckIns = current.habitLogs.filter((log) => log.userId === user.id).length;
  if (totalCheckIns >= 5) return true;

  const createdAt = new Date(user.createdAt);
  if (Number.isNaN(createdAt.getTime())) return false;
  return nowDate.getTime() - createdAt.getTime() >= 7 * MS_PER_DAY;
}

function activeRemindersFor(current, user, nowDate) {
  if (!user.remindersEnabled) return [];

  const timezone = user.timezone;
  const today = todayKey(timezone, nowDate);
  const nowLocal = localTimeKey(nowDate, timezone);
  const todayWeekday = weekdayOfKey(today);
  const habitsById = new Map(
    current.habits.filter((habit) => habit.userId === user.id).map((habit) => [habit.id, habit]),
  );
  const loggedHabitIds = new Set(
    current.habitLogs
      .filter((log) => log.userId === user.id && log.logDate === today)
      .map((log) => log.habitId),
  );

  return current.habitReminders
    .filter((reminder) => reminder.userId === user.id && reminder.isActive === true)
    .map((reminder) => ({ reminder, habit: habitsById.get(reminder.habitId) }))
    .filter(({ reminder, habit }) => {
      if (!habit || habit.isArchived) return false;
      if (dateKeyInTimeZone(habit.createdAt, timezone) > today) return false;
      if (nowLocal < reminder.reminderTime) return false;
      if (loggedHabitIds.has(habit.id)) return false;
      if (habit.restDays.includes(todayWeekday)) return false;
      return true;
    })
    .sort(
      (left, right) =>
        compareStrings(left.reminder.reminderTime, right.reminder.reminderTime) ||
        compareStrings(left.habit.name, right.habit.name),
    )
    .map(({ reminder, habit }) => ({
      habitId: habit.id,
      name: habit.name,
      reminderTime: reminder.reminderTime,
    }));
}

function uniqueDateCount(logs, habitId, startKey, endKey) {
  const dates = new Set();
  for (const log of logs) {
    if (log.habitId === habitId && log.logDate >= startKey && log.logDate <= endKey) {
      dates.add(log.logDate);
    }
  }
  return dates.size;
}

function monthEndKey(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const nextMonth =
    month === 12
      ? `${String(year + 1).padStart(4, '0')}-01-01`
      : `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}-01`;
  return shiftDateKey(nextMonth, -1);
}

function previousMonthKey(monthKey) {
  let [year, month] = monthKey.split('-').map(Number);
  month -= 1;
  if (month === 0) {
    month = 12;
    year -= 1;
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

function assertMonthKey(monthKey) {
  if (typeof monthKey !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey)) {
    throw codedError('INVALID_DATE', 'Bulan tidak valid.');
  }
}

function validNowDate(now) {
  const date = toDate(now);
  if (Number.isNaN(date.getTime())) {
    throw codedError('INTERNAL_ERROR', 'Waktu tidak valid.');
  }
  return date;
}

function hourInTimeZone(value, timezone) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  let formatter = timeFormatterCache.get(timezone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      hourCycle: 'h23',
    });
    timeFormatterCache.set(timezone, formatter);
  }
  for (const part of formatter.formatToParts(date)) {
    if (part.type === 'hour') return Number(part.value);
  }
  return null;
}

function timeBlockOf(hour) {
  if (hour >= 5 && hour < 12) return 'pagi';
  if (hour >= 12 && hour < 16) return 'siang';
  if (hour >= 16 && hour < 19) return 'sore';
  return 'malam';
}

export function getState() {
  return clone(loadState());
}

export function subscribe(listener) {
  if (typeof listener !== 'function') throw new TypeError('Listener harus berupa fungsi.');
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetStore() {
  hydrated = true;
  state = emptyState();
  const storage = getStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Cache is still cleared; storage removal is best effort.
    }
  }
  notify();
}

export async function register(input = {}) {
  try {
    const data = input ?? {};
    const email = normalizeEmail(data.email);
    const password = typeof data.password === 'string' ? data.password : '';
    const fullName = typeof data.fullName === 'string' ? data.fullName.trim() : '';
    const fields = {};

    if (!isValidEmail(email)) fields.email = 'Format email tidak valid.';
    if (password.length < 8) fields.password = 'Password minimal 8 karakter.';
    if (fullName.length < 1 || fullName.length > 80) fields.fullName = 'Nama harus 1–80 karakter.';

    if (fields.email) {
      return failure('AUTH_INVALID_EMAIL', 'Format email tidak valid.', fields);
    }
    if (fields.password) {
      return failure('AUTH_WEAK_PASSWORD', 'Password minimal 8 karakter.', fields);
    }
    if (fields.fullName) {
      return failure('VALIDATION_ERROR', 'Periksa kembali data yang diisi.', fields);
    }

    const passwordSalt = randomHex(16);
    const passwordHash = sha256Hex(`${passwordSalt}:${password}`);
    const createdAt = new Date().toISOString();

    return commit((draft) => {
      if (draft.users.some((user) => user.email.toLowerCase() === email)) {
        return failure('AUTH_EMAIL_TAKEN', 'Email sudah terdaftar.', {
          email: 'Email sudah terdaftar.',
        });
      }
      const user = {
        id: newId(),
        email,
        fullName,
        passwordHash,
        passwordSalt,
        timezone: 'Asia/Jakarta',
        remindersEnabled: true,
        createdAt,
      };
      draft.users.push(user);
      draft.sessionUserId = user.id;
      return ok(publicUser(user));
    });
  } catch {
    return failure('INTERNAL_ERROR', 'Terjadi kesalahan. Coba lagi.');
  }
}

export async function login(input = {}) {
  try {
    const data = input ?? {};
    const email = normalizeEmail(data.email);
    const password = typeof data.password === 'string' ? data.password : '';
    if (!isValidEmail(email) || password.length === 0) {
      return failure('AUTH_INVALID_CREDENTIALS', 'Email atau password salah.');
    }

    const current = loadState();
    const existing = current.users.find((user) => user.email.toLowerCase() === email);
    if (!existing) {
      return failure('AUTH_INVALID_CREDENTIALS', 'Email atau password salah.');
    }
    if (sha256Hex(`${existing.passwordSalt}:${password}`) !== existing.passwordHash) {
      return failure('AUTH_INVALID_CREDENTIALS', 'Email atau password salah.');
    }

    return commit((draft) => {
      const user = draft.users.find((candidate) => candidate.id === existing.id);
      if (!user) return failure('AUTH_INVALID_CREDENTIALS', 'Email atau password salah.');
      draft.sessionUserId = user.id;
      return ok(publicUser(user));
    });
  } catch {
    return failure('INTERNAL_ERROR', 'Terjadi kesalahan. Coba lagi.');
  }
}

export function logout() {
  const session = currentSession();
  if (!session.user) return;
  commit((draft) => {
    draft.sessionUserId = null;
    return ok(true);
  });
}

export function getCurrentUser() {
  const session = currentSession();
  return session.user ? publicUser(session.user) : null;
}

export function updateProfile(patch = {}) {
  const session = currentSession();
  if (!session.user) return authRequired();
  const changes = patch ?? {};

  return commit((draft) => {
    const user = draft.users.find((candidate) => candidate.id === session.user.id);
    if (!user) return authRequired();

    const fields = {};
    let nextFullName = user.fullName;
    if (changes.fullName !== undefined) {
      if (typeof changes.fullName !== 'string') {
        fields.fullName = 'Nama harus 1–80 karakter.';
      } else {
        nextFullName = changes.fullName.trim();
        if (nextFullName.length < 1 || nextFullName.length > 80) {
          fields.fullName = 'Nama harus 1–80 karakter.';
        }
      }
    }
    if (changes.timezone !== undefined && !isValidTimeZone(changes.timezone)) {
      fields.timezone = 'Zona waktu tidak valid.';
    }
    if (changes.remindersEnabled !== undefined && typeof changes.remindersEnabled !== 'boolean') {
      fields.remindersEnabled = 'Pengaturan reminder tidak valid.';
    }
    if (Object.keys(fields).length > 0) {
      return failure('VALIDATION_ERROR', 'Periksa kembali data yang diisi.', fields);
    }

    user.fullName = nextFullName;
    if (changes.timezone !== undefined) user.timezone = changes.timezone;
    if (changes.remindersEnabled !== undefined) user.remindersEnabled = changes.remindersEnabled;
    return ok(publicUser(user));
  });
}

export function deleteAccount() {
  const session = currentSession();
  if (!session.user) return authRequired();
  const userId = session.user.id;

  return commit((draft) => {
    if (!draft.users.some((user) => user.id === userId)) return authRequired();
    draft.users = draft.users.filter((user) => user.id !== userId);
    draft.habits = draft.habits.filter((habit) => habit.userId !== userId);
    draft.habitLogs = draft.habitLogs.filter((log) => log.userId !== userId);
    draft.dailyReflections = draft.dailyReflections.filter(
      (reflection) => reflection.userId !== userId,
    );
    draft.habitReminders = draft.habitReminders.filter(
      (reminder) => reminder.userId !== userId,
    );
    draft.sessionUserId = null;
    return ok(true);
  });
}

export function listHabits(options = {}) {
  const session = requireSession();
  const includeArchived = (options ?? {}).includeArchived === true;
  return session.current.habits
    .filter(
      (habit) =>
        habit.userId === session.user.id && (includeArchived || habit.isArchived === false),
    )
    .sort((left, right) => compareStrings(left.createdAt, right.createdAt))
    .map((habit) => clone(habit));
}

export function getHabit(id) {
  const session = requireSession();
  const habit = session.current.habits.find(
    (candidate) => candidate.id === id && candidate.userId === session.user.id,
  );
  return habit ? clone(habit) : null;
}

export function createHabit(input = {}) {
  const session = currentSession();
  if (!session.user) return authRequired();
  const data = input ?? {};
  const fields = {};

  const name = typeof data.name === 'string' ? data.name.trim() : '';
  if (name.length < 1 || name.length > 60) {
    fields.name = 'Nama habit harus 1–60 karakter.';
  }

  const weeklyTarget = data.weeklyTarget;
  if (!Number.isInteger(weeklyTarget) || weeklyTarget < 1 || weeklyTarget > 7) {
    fields.weeklyTarget = 'Target mingguan harus bilangan bulat 1–7.';
  }

  const restDaysInput = data.restDays === undefined ? [] : data.restDays;
  const normalizedRest = normalizeRestDays(restDaysInput);
  if (normalizedRest.error) fields.restDays = normalizedRest.error;
  if (
    !fields.weeklyTarget &&
    !fields.restDays &&
    weeklyTarget > 7 - normalizedRest.value.length
  ) {
    fields.weeklyTarget = 'Target mingguan melebihi jumlah hari yang tersedia.';
  }

  const reminderTime = data.reminderTime === undefined ? null : data.reminderTime;
  if (reminderTime !== null && !isValidReminderTime(reminderTime)) {
    fields.reminderTime = 'Waktu reminder harus berformat HH:MM (24 jam).';
  }

  if (Object.keys(fields).length > 0) {
    return failure('VALIDATION_ERROR', 'Periksa kembali data yang diisi.', fields);
  }

  const timestamp = new Date().toISOString();
  const userId = session.user.id;

  return commit((draft) => {
    const user = draft.users.find((candidate) => candidate.id === userId);
    if (!user) return authRequired();

    const habit = {
      id: newId(),
      userId,
      name,
      weeklyTarget,
      restDays: normalizedRest.value,
      isArchived: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    draft.habits.push(habit);
    if (reminderTime !== null) {
      draft.habitReminders.push({
        id: newId(),
        habitId: habit.id,
        userId,
        reminderTime,
        isActive: true,
      });
    }
    return ok(clone(habit));
  });
}

export function updateHabit(id, patch = {}) {
  const session = currentSession();
  if (!session.user) return authRequired();
  const changes = patch ?? {};

  return commit((draft) => {
    const habit = draft.habits.find(
      (candidate) => candidate.id === id && candidate.userId === session.user.id,
    );
    if (!habit) return failure('HABIT_NOT_FOUND', 'Habit tidak ditemukan.');

    const fields = {};
    let nextName = habit.name;
    let nextTarget = habit.weeklyTarget;
    let nextRestDays = habit.restDays;

    if (changes.name !== undefined) {
      if (typeof changes.name !== 'string') {
        fields.name = 'Nama habit harus 1–60 karakter.';
      } else {
        nextName = changes.name.trim();
        if (nextName.length < 1 || nextName.length > 60) {
          fields.name = 'Nama habit harus 1–60 karakter.';
        }
      }
    }

    if (changes.weeklyTarget !== undefined) {
      if (
        !Number.isInteger(changes.weeklyTarget) ||
        changes.weeklyTarget < 1 ||
        changes.weeklyTarget > 7
      ) {
        fields.weeklyTarget = 'Target mingguan harus bilangan bulat 1–7.';
      } else {
        nextTarget = changes.weeklyTarget;
      }
    }

    if (changes.restDays !== undefined) {
      const normalized = normalizeRestDays(changes.restDays);
      if (normalized.error) {
        fields.restDays = normalized.error;
      } else {
        nextRestDays = normalized.value;
      }
    }

    if (!fields.weeklyTarget && !fields.restDays && nextTarget > 7 - nextRestDays.length) {
      const field = changes.weeklyTarget !== undefined ? 'weeklyTarget' : 'restDays';
      fields[field] = 'Target mingguan melebihi jumlah hari yang tersedia.';
    }

    let reminderAction = null;
    if (changes.reminderTime !== undefined) {
      if (changes.reminderTime === null) {
        reminderAction = { type: 'remove' };
      } else if (!isValidReminderTime(changes.reminderTime)) {
        fields.reminderTime = 'Waktu reminder harus berformat HH:MM (24 jam).';
      } else {
        reminderAction = { type: 'upsert', value: changes.reminderTime };
      }
    }

    if (Object.keys(fields).length > 0) {
      return failure('VALIDATION_ERROR', 'Periksa kembali data yang diisi.', fields);
    }

    habit.name = nextName;
    habit.weeklyTarget = nextTarget;
    habit.restDays = nextRestDays;
    habit.updatedAt = new Date().toISOString();

    if (reminderAction && reminderAction.type === 'remove') {
      draft.habitReminders = draft.habitReminders.filter(
        (reminder) => !(reminder.habitId === habit.id && reminder.userId === habit.userId),
      );
    } else if (reminderAction && reminderAction.type === 'upsert') {
      const existing = draft.habitReminders.find(
        (reminder) => reminder.habitId === habit.id && reminder.userId === habit.userId,
      );
      if (existing) {
        existing.reminderTime = reminderAction.value;
        existing.isActive = true;
      } else {
        draft.habitReminders.push({
          id: newId(),
          habitId: habit.id,
          userId: habit.userId,
          reminderTime: reminderAction.value,
          isActive: true,
        });
      }
    }

    return ok(clone(habit));
  });
}

export function archiveHabit(id) {
  const session = currentSession();
  if (!session.user) return authRequired();

  return commit((draft) => {
    const habit = draft.habits.find(
      (candidate) => candidate.id === id && candidate.userId === session.user.id,
    );
    if (!habit) return failure('HABIT_NOT_FOUND', 'Habit tidak ditemukan.');
    if (!habit.isArchived) {
      habit.isArchived = true;
      habit.updatedAt = new Date().toISOString();
    }
    return ok(clone(habit));
  });
}

export function unarchiveHabit(id) {
  const session = currentSession();
  if (!session.user) return authRequired();

  return commit((draft) => {
    const habit = draft.habits.find(
      (candidate) => candidate.id === id && candidate.userId === session.user.id,
    );
    if (!habit) return failure('HABIT_NOT_FOUND', 'Habit tidak ditemukan.');
    if (habit.isArchived) {
      habit.isArchived = false;
      habit.updatedAt = new Date().toISOString();
    }
    return ok(clone(habit));
  });
}

export function deleteHabit(id) {
  const session = currentSession();
  if (!session.user) return authRequired();

  return commit((draft) => {
    const habit = draft.habits.find(
      (candidate) => candidate.id === id && candidate.userId === session.user.id,
    );
    if (!habit) return failure('HABIT_NOT_FOUND', 'Habit tidak ditemukan.');

    const logIds = new Set(
      draft.habitLogs
        .filter((log) => log.habitId === habit.id && log.userId === session.user.id)
        .map((log) => log.id),
    );
    draft.habits = draft.habits.filter((candidate) => candidate.id !== habit.id);
    draft.habitLogs = draft.habitLogs.filter((log) => !logIds.has(log.id));
    draft.dailyReflections = draft.dailyReflections.filter(
      (reflection) => !logIds.has(reflection.habitLogId),
    );
    draft.habitReminders = draft.habitReminders.filter(
      (reminder) => reminder.habitId !== habit.id,
    );
    return ok(true);
  });
}

export function getHabitReminder(habitId) {
  const session = requireSession();
  const reminder = session.current.habitReminders.find(
    (candidate) => candidate.habitId === habitId && candidate.userId === session.user.id,
  );
  return reminder ? clone(reminder) : null;
}

export function getCheckIn(habitId, dateKey) {
  const session = requireSession();
  const log = session.current.habitLogs.find(
    (candidate) =>
      candidate.habitId === habitId &&
      candidate.userId === session.user.id &&
      candidate.logDate === dateKey,
  );
  return log ? clone(log) : null;
}

export function checkIn(habitId, dateKey, options = {}) {
  const session = currentSession();
  if (!session.user) return authRequired();
  const opts = options ?? {};
  const nowDate = toDate(opts.now === undefined ? new Date() : opts.now);
  if (Number.isNaN(nowDate.getTime())) {
    return failure('INTERNAL_ERROR', 'Waktu tidak valid.');
  }

  const habit = session.current.habits.find(
    (candidate) => candidate.id === habitId && candidate.userId === session.user.id,
  );
  if (!habit) return failure('HABIT_NOT_FOUND', 'Habit tidak ditemukan.');
  if (!isValidDateKey(dateKey)) {
    return failure('INVALID_DATE', 'Tanggal tidak valid.', { dateKey: 'Tanggal tidak valid.' });
  }

  const timezone = session.user.timezone;
  const today = todayKey(timezone, nowDate);
  const yesterday = shiftDateKey(today, -1);
  if (dateKey !== today && dateKey !== yesterday) {
    return failure('INVALID_DATE', 'Check-in hanya untuk hari ini atau kemarin.', {
      dateKey: 'Check-in hanya untuk hari ini atau kemarin.',
    });
  }
  if (habit.isArchived) {
    return failure('HABIT_ARCHIVED', 'Habit sudah diarsipkan dan tidak bisa dicatat.');
  }
  const creationKey = dateKeyInTimeZone(habit.createdAt, timezone);
  if (dateKey < creationKey) {
    return failure('HABIT_NOT_STARTED', 'Habit belum dimulai pada tanggal tersebut.', {
      dateKey: 'Habit belum dimulai pada tanggal tersebut.',
    });
  }

  const completedAt = nowDate.toISOString();
  const userId = session.user.id;

  return commit((draft) => {
    const draftHabit = draft.habits.find(
      (candidate) => candidate.id === habitId && candidate.userId === userId,
    );
    if (!draftHabit) return failure('HABIT_NOT_FOUND', 'Habit tidak ditemukan.');
    if (draftHabit.isArchived) {
      return failure('HABIT_ARCHIVED', 'Habit sudah diarsipkan dan tidak bisa dicatat.');
    }
    const duplicate = draft.habitLogs.some(
      (log) => log.habitId === habitId && log.userId === userId && log.logDate === dateKey,
    );
    if (duplicate) {
      return failure('ALREADY_CHECKED_IN', 'Habit sudah dicatat untuk tanggal ini.', {
        dateKey: 'Habit sudah dicatat untuk tanggal ini.',
      });
    }
    const log = {
      id: newId(),
      habitId,
      userId,
      logDate: dateKey,
      completedAt,
    };
    draft.habitLogs.push(log);
    return ok(clone(log));
  });
}

export function undoCheckIn(habitId, dateKey, options = {}) {
  const session = currentSession();
  if (!session.user) return authRequired();
  const force = (options ?? {}).force === true;
  const userId = session.user.id;

  return commit((draft) => {
    const habit = draft.habits.find(
      (candidate) => candidate.id === habitId && candidate.userId === userId,
    );
    if (!habit) return failure('HABIT_NOT_FOUND', 'Habit tidak ditemukan.');

    const logIndex = draft.habitLogs.findIndex(
      (log) => log.habitId === habitId && log.userId === userId && log.logDate === dateKey,
    );
    if (logIndex === -1) {
      return failure('NOT_CHECKED_IN', 'Belum ada check-in untuk tanggal tersebut.');
    }
    const log = draft.habitLogs[logIndex];
    const reflection = draft.dailyReflections.find(
      (candidate) => candidate.habitLogId === log.id && candidate.userId === userId,
    );
    if (reflection && !force) {
      return failure(
        'REFLECTION_CONFIRM_REQUIRED',
        'Check-in ini memiliki refleksi. Konfirmasi diperlukan untuk menghapus keduanya.',
      );
    }

    draft.habitLogs.splice(logIndex, 1);
    draft.dailyReflections = draft.dailyReflections.filter(
      (candidate) => candidate.habitLogId !== log.id,
    );
    return ok(true);
  });
}

export function getReflection(logId) {
  const session = requireSession();
  const log = session.current.habitLogs.find(
    (candidate) => candidate.id === logId && candidate.userId === session.user.id,
  );
  if (!log) return null;
  const reflection = session.current.dailyReflections.find(
    (candidate) => candidate.habitLogId === logId && candidate.userId === session.user.id,
  );
  return reflection ? clone(reflection) : null;
}

export function saveReflection(logId, input = {}) {
  const session = currentSession();
  if (!session.user) return authRequired();
  const log = session.current.habitLogs.find(
    (candidate) => candidate.id === logId && candidate.userId === session.user.id,
  );
  if (!log) return failure('LOG_NOT_FOUND', 'Catatan check-in tidak ditemukan.');

  const data = input ?? {};
  const noteInput = data.note === undefined ? '' : data.note;
  const mood = data.mood === undefined ? null : data.mood;
  const fields = {};

  let note = '';
  if (typeof noteInput !== 'string') {
    fields.note = 'Catatan harus berupa teks.';
  } else {
    note = noteInput.trim();
    if (note.length > 500) fields.note = 'Catatan maksimal 500 karakter.';
  }
  if (mood !== null && !MOODS.includes(mood)) {
    fields.mood = 'Mood tidak valid.';
  }
  if (Object.keys(fields).length === 0 && note.length === 0 && mood === null) {
    fields.note = 'Isi catatan atau pilih mood.';
    fields.mood = 'Isi catatan atau pilih mood.';
  }
  if (Object.keys(fields).length > 0) {
    return failure('VALIDATION_ERROR', 'Isi catatan atau pilih mood.', fields);
  }

  return commit((draft) => {
    const draftLog = draft.habitLogs.find(
      (candidate) => candidate.id === logId && candidate.userId === session.user.id,
    );
    if (!draftLog) return failure('LOG_NOT_FOUND', 'Catatan check-in tidak ditemukan.');

    let reflection = draft.dailyReflections.find(
      (candidate) => candidate.habitLogId === logId && candidate.userId === session.user.id,
    );
    if (reflection) {
      reflection.note = note;
      reflection.mood = mood;
    } else {
      reflection = {
        id: newId(),
        habitLogId: logId,
        userId: session.user.id,
        note,
        mood,
        createdAt: new Date().toISOString(),
      };
      draft.dailyReflections.push(reflection);
    }
    return ok(clone(reflection));
  });
}

export function deleteReflection(logId) {
  const session = currentSession();
  if (!session.user) return authRequired();

  return commit((draft) => {
    const log = draft.habitLogs.find(
      (candidate) => candidate.id === logId && candidate.userId === session.user.id,
    );
    if (!log) return failure('LOG_NOT_FOUND', 'Catatan check-in tidak ditemukan.');
    draft.dailyReflections = draft.dailyReflections.filter(
      (candidate) => candidate.habitLogId !== logId,
    );
    return ok(true);
  });
}

export function getDashboard(options = {}) {
  const session = requireSession();
  const settings = options ?? {};
  const nowDate = validNowDate(settings.now === undefined ? new Date() : settings.now);
  const user = session.user;
  const current = session.current;
  const timezone = user.timezone;
  const today = todayKey(timezone, nowDate);
  const dateKey = settings.dateKey === undefined ? today : settings.dateKey;
  if (typeof dateKey !== 'string' || !isValidDateKey(dateKey)) {
    throw codedError('INVALID_DATE', 'Tanggal tidak valid.');
  }
  const yesterday = shiftDateKey(today, -1);
  if (dateKey !== today && dateKey !== yesterday) {
    throw codedError('INVALID_DATE', 'Hanya tanggal hari ini atau kemarin yang tersedia.');
  }

  const logs = current.habitLogs.filter((log) => log.userId === user.id);
  const activeHabits = current.habits.filter(
    (habit) => habit.userId === user.id && habit.isArchived === false,
  );
  const weekStart = startOfWeekKey(dateKey);
  const weekEnd = endOfWeekKey(dateKey);
  const score = computeOverallWeekScore(activeHabits, logs, weekStart, timezone);
  const previousScore = computeOverallWeekScore(
    activeHabits,
    logs,
    shiftDateKey(weekStart, -7),
    timezone,
  );

  const logsByHabitDate = new Map();
  for (const log of logs) logsByHabitDate.set(`${log.habitId}|${log.logDate}`, log);
  const reflectionsByLogId = new Map(
    current.dailyReflections
      .filter((reflection) => reflection.userId === user.id)
      .map((reflection) => [reflection.habitLogId, reflection]),
  );
  const weekCheckInsByHabit = new Map();
  for (const log of logs) {
    if (log.logDate < weekStart || log.logDate > weekEnd) continue;
    let dates = weekCheckInsByHabit.get(log.habitId);
    if (!dates) {
      dates = new Set();
      weekCheckInsByHabit.set(log.habitId, dates);
    }
    dates.add(log.logDate);
  }

  const habits = activeHabits
    .filter((habit) => dateKeyInTimeZone(habit.createdAt, timezone) <= dateKey)
    .sort((left, right) => compareStrings(left.createdAt, right.createdAt))
    .map((habit) => {
      const log = logsByHabitDate.get(`${habit.id}|${dateKey}`) ?? null;
      const reflection = log ? reflectionsByLogId.get(log.id) ?? null : null;
      return {
        habit: clone(habit),
        isRestDay: habit.restDays.includes(weekdayOfKey(dateKey)),
        log: log ? clone(log) : null,
        reflection: reflection ? clone(reflection) : null,
        weekCheckIns: weekCheckInsByHabit.get(habit.id)?.size ?? 0,
        effectiveTarget: computeEffectiveTarget(habit, weekStart, timezone),
        weekScore: computeHabitWeekScore(habit, weekStart, logs, timezone),
      };
    });

  return {
    todayKey: today,
    dateKey,
    isYesterday: dateKey === yesterday,
    score,
    previousScore,
    delta: computeDelta(score, previousScore),
    isUnlocked: isUnlocked(current, user, nowDate),
    reminders: dateKey === today ? activeRemindersFor(current, user, nowDate) : [],
    habits,
  };
}

export function getHabitDetail(options = {}) {
  const session = requireSession();
  const settings = options ?? {};
  const nowDate = validNowDate(settings.now === undefined ? new Date() : settings.now);
  const user = session.user;
  const current = session.current;
  const timezone = user.timezone;
  const today = todayKey(timezone, nowDate);

  const habit = current.habits.find(
    (candidate) => candidate.id === settings.habitId && candidate.userId === user.id,
  );
  if (!habit) return null;

  const monthKey = settings.monthKey === undefined ? monthKeyOf(today) : settings.monthKey;
  assertMonthKey(monthKey);
  const monthStart = `${monthKey}-01`;
  const monthEnd = monthEndKey(monthKey);

  const logs = current.habitLogs.filter(
    (log) => log.userId === user.id && log.habitId === habit.id,
  );
  const logsByDate = new Map(logs.map((log) => [log.logDate, log]));
  const logsById = new Map(logs.map((log) => [log.id, log]));
  const reflectionsByLogId = new Map(
    current.dailyReflections
      .filter((reflection) => reflection.userId === user.id && logsById.has(reflection.habitLogId))
      .map((reflection) => [reflection.habitLogId, reflection]),
  );

  const reflections = [...reflectionsByLogId.entries()]
    .map(([logId, reflection]) => ({ reflection, log: logsById.get(logId) }))
    .sort(
      (left, right) =>
        compareStrings(right.log.logDate, left.log.logDate) ||
        compareStrings(right.log.completedAt, left.log.completedAt),
    )
    .map(({ reflection, log }) => ({ ...clone(reflection), logDate: log.logDate }));

  const reminder = current.habitReminders.find(
    (candidate) => candidate.habitId === habit.id && candidate.userId === user.id,
  );

  const days = listDateKeys(monthStart, monthEnd).map((dateKey) => {
    const log = logsByDate.get(dateKey) ?? null;
    const reflection = log ? reflectionsByLogId.get(log.id) ?? null : null;
    return {
      dateKey,
      isRestDay: habit.restDays.includes(weekdayOfKey(dateKey)),
      isToday: dateKey === today,
      isFuture: dateKey > today,
      log: log ? clone(log) : null,
      reflection: reflection ? clone(reflection) : null,
    };
  });

  return {
    habit: clone(habit),
    reminder: reminder ? clone(reminder) : null,
    weekScore: computeHabitWeekScore(habit, today, logs, timezone),
    monthScore: computeHabitMonthScore(habit, monthKey, logs, timezone, today),
    totalCheckIns: logs.length,
    reflections,
    month: { monthKey, days },
  };
}

export function getActiveReminders(options = {}) {
  const session = requireSession();
  const settings = options ?? {};
  const nowDate = validNowDate(settings.now === undefined ? new Date() : settings.now);
  return activeRemindersFor(session.current, session.user, nowDate);
}

export function getInsights(options = {}) {
  const session = requireSession();
  const settings = options ?? {};
  const range = settings.range === undefined ? 'week' : settings.range;
  if (range !== 'week' && range !== 'month') {
    throw codedError('INVALID_RANGE', 'Rentang insights harus minggu atau bulan.');
  }

  const nowDate = validNowDate(settings.now === undefined ? new Date() : settings.now);
  const user = session.user;
  const current = session.current;
  const timezone = user.timezone;
  const today = todayKey(timezone, nowDate);
  const anchor = settings.anchorDateKey === undefined ? today : settings.anchorDateKey;
  if (typeof anchor !== 'string' || !isValidDateKey(anchor)) {
    throw codedError('INVALID_DATE', 'Tanggal acuan tidak valid.');
  }

  const anchorMonth = monthKeyOf(anchor);
  const periodStart = range === 'week' ? startOfWeekKey(anchor) : `${anchorMonth}-01`;
  const periodEnd = range === 'week' ? endOfWeekKey(anchor) : monthEndKey(anchorMonth);

  const allLogs = current.habitLogs.filter((log) => log.userId === user.id);
  const activeHabits = current.habits.filter(
    (habit) => habit.userId === user.id && habit.isArchived === false,
  );
  const sortedHabits = [...activeHabits].sort((left, right) =>
    compareStrings(left.createdAt, right.createdAt),
  );
  const activeHabitIds = new Set(activeHabits.map((habit) => habit.id));
  const periodLogs = allLogs.filter(
    (log) =>
      activeHabitIds.has(log.habitId) &&
      log.logDate >= periodStart &&
      log.logDate <= periodEnd,
  );

  let score;
  let previousScore;
  if (range === 'week') {
    score = computeOverallWeekScore(activeHabits, allLogs, periodStart, timezone);
    previousScore = computeOverallWeekScore(
      activeHabits,
      allLogs,
      shiftDateKey(periodStart, -7),
      timezone,
    );
  } else {
    score = computeMonthlyScore(activeHabits, allLogs, anchorMonth, timezone, today);
    previousScore = computeMonthlyScore(
      activeHabits,
      allLogs,
      previousMonthKey(anchorMonth),
      timezone,
      today,
    );
  }

  const unlocked = isUnlocked(current, user, nowDate);

  const activityStart = periodStart;
  const activityEnd =
    range === 'month' && anchorMonth === monthKeyOf(today) ? today : periodEnd;
  const countsByDate = new Map();
  for (const log of periodLogs) {
    countsByDate.set(log.logDate, (countsByDate.get(log.logDate) ?? 0) + 1);
  }
  const dailyActivity =
    activityStart <= activityEnd
      ? listDateKeys(activityStart, activityEnd).map((dateKey) => ({
          dateKey,
          count: dateKey > today ? 0 : countsByDate.get(dateKey) ?? 0,
        }))
      : [];

  const ranking = sortedHabits
    .map((habit) => {
      const habitScore =
        range === 'week'
          ? computeHabitWeekScore(habit, periodStart, allLogs, timezone)
          : computeHabitMonthScore(habit, anchorMonth, allLogs, timezone, today);
      if (habitScore === null) return null;
      return {
        habitId: habit.id,
        name: habit.name,
        score: habitScore,
        checkIns: uniqueDateCount(allLogs, habit.id, periodStart, periodEnd),
        createdAt: habit.createdAt,
      };
    })
    .filter((entry) => entry !== null);

  const toRanking = (entry) => ({
    habitId: entry.habitId,
    name: entry.name,
    score: entry.score,
    checkIns: entry.checkIns,
  });
  const mostConsistent = [...ranking]
    .sort(
      (left, right) =>
        right.score - left.score ||
        right.checkIns - left.checkIns ||
        compareStrings(left.createdAt, right.createdAt),
    )
    .slice(0, 3)
    .map(toRanking);
  const mostMissed = [...ranking]
    .sort(
      (left, right) =>
        left.score - right.score ||
        left.checkIns - right.checkIns ||
        compareStrings(left.createdAt, right.createdAt),
    )
    .slice(0, 3)
    .map(toRanking);

  let productivity = null;
  let smartInsights = [];
  if (unlocked) {
    const blocks = TIME_BLOCKS.map((block) => ({ block, count: 0 }));
    const blockCounts = new Map(blocks.map((entry) => [entry.block, 0]));
    const weekdays = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, count: 0 }));
    const weekdayCounts = new Map(weekdays.map((entry) => [entry.weekday, 0]));

    for (const log of periodLogs) {
      const hour = hourInTimeZone(log.completedAt, timezone);
      if (hour !== null) {
        const block = timeBlockOf(hour);
        blockCounts.set(block, blockCounts.get(block) + 1);
      }
      const weekday = weekdayOfKey(log.logDate);
      weekdayCounts.set(weekday, weekdayCounts.get(weekday) + 1);
    }

    for (const entry of blocks) entry.count = blockCounts.get(entry.block);
    for (const entry of weekdays) entry.count = weekdayCounts.get(entry.weekday);

    let bestTimeBlock = null;
    let bestBlockCount = 0;
    for (const entry of blocks) {
      if (entry.count > bestBlockCount) {
        bestTimeBlock = entry.block;
        bestBlockCount = entry.count;
      }
    }
    let bestWeekday = null;
    let bestWeekdayCount = 0;
    for (const entry of weekdays) {
      if (entry.count > bestWeekdayCount) {
        bestWeekday = entry.weekday;
        bestWeekdayCount = entry.count;
      }
    }

    productivity = { bestTimeBlock, bestWeekday, blocks, weekdays };

    const anchorWeekStart = startOfWeekKey(anchor);
    const timePatterns = [];
    for (const habit of sortedHabits) {
      const habitScore = computeHabitWeekScore(habit, anchorWeekStart, allLogs, timezone);
      if (habitScore !== null && habitScore >= 80) {
        smartInsights.push({
          type: 'high_achievement',
          text: `Kamu berhasil menyelesaikan ${Math.round(habitScore)}% target ${habit.name} minggu ini.`,
          habitId: habit.id,
        });
      }
    }

    for (const habit of sortedHabits) {
      const weekStarts = [
        shiftDateKey(anchorWeekStart, -14),
        shiftDateKey(anchorWeekStart, -7),
        anchorWeekStart,
      ];
      const targets = weekStarts.map((weekStart) =>
        computeEffectiveTarget(habit, weekStart, timezone),
      );
      if (targets.some((target) => target <= 0)) continue;
      const scores = weekStarts.map((weekStart) =>
        computeHabitWeekScore(habit, weekStart, allLogs, timezone),
      );
      if (scores.some((habitWeekScore) => habitWeekScore === null)) continue;
      if (
        scores[1] - scores[0] <= -20 &&
        scores[2] - scores[1] <= -20
      ) {
        smartInsights.push({
          type: 'declining_trend',
          text: `Kebiasaan ${habit.name} mengalami penurunan dalam dua minggu terakhir. Coba sesuaikan target mingguanmu.`,
          habitId: habit.id,
        });
      }
    }

    for (const habit of sortedHabits) {
      const habitLogs = periodLogs.filter((log) => log.habitId === habit.id);
      if (habitLogs.length === 0) continue;

      const blockCountsForHabit = new Map(TIME_BLOCKS.map((block) => [block, 0]));
      let weekendCount = 0;
      for (const log of habitLogs) {
        const hour = hourInTimeZone(log.completedAt, timezone);
        if (hour !== null) {
          const block = timeBlockOf(hour);
          blockCountsForHabit.set(block, blockCountsForHabit.get(block) + 1);
        }
        const weekday = weekdayOfKey(log.logDate);
        if (weekday === 6 || weekday === 7) weekendCount += 1;
      }

      let bestBlock = TIME_BLOCKS[0];
      let bestCount = -1;
      for (const block of TIME_BLOCKS) {
        const count = blockCountsForHabit.get(block);
        if (count > bestCount) {
          bestBlock = block;
          bestCount = count;
        }
      }
      const blockShare = bestCount / habitLogs.length;
      const weekendShare = weekendCount / habitLogs.length;
      if (blockShare >= 0.6 || weekendShare >= 0.6) {
        const label = weekendShare >= 0.6 && weekendShare > blockShare ? 'akhir pekan' : bestBlock;
        timePatterns.push({
          type: 'time_pattern',
          text: `Kamu paling konsisten menjalankan ${habit.name} pada ${label}.`,
          habitId: habit.id,
        });
      }
    }

    smartInsights = smartInsights.concat(timePatterns);
    const seen = new Set();
    smartInsights = smartInsights.filter((insight) => {
      const key = `${insight.type}:${insight.habitId}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  return {
    range,
    anchor,
    periodStart,
    periodEnd,
    score,
    previousScore,
    delta: computeDelta(score, previousScore),
    isUnlocked: unlocked,
    dailyActivity,
    mostConsistent,
    mostMissed,
    productivity,
    smartInsights,
  };
}
