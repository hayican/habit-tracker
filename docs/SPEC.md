# SPEC — Flexible Habit Tracker MVP

| Atribut | Detail |
| :--- | :--- |
| **Sumber** | `docs/PRD.md` v1.0 (Final MVP) |
| **Pemilik** | Asep — Technical PM & Architect |
| **Konsumen** | Roni (`src/lib/**`), Joni (`index.html`, `src/App.*`, `src/main.*`, `src/components/**`, `src/styles/**`), Luna (`tests/**`, `docs/QA_REPORT.md`) |
| **Status** | Final untuk siklus implementasi ini |

Dokumen ini adalah **kontrak tunggal** antara Logic dan Frontend. Nama fungsi, bentuk data, dan aturan di sini tidak boleh diubah sepihak. Jika implementasi menemukan kontradiksi, PRD menang; laporkan ke PM.

---

## 0. Keputusan Teknis & Deviasi PRD

Repo ini kosong dan tidak memiliki kredensial Supabase/server. Agar seluruh alur MVP dapat dijalankan dan diverifikasi end-to-end sekarang, siklus ini memakai:

- **Vite + React 19 + Tailwind CSS v4** (SPA), bukan Next.js App Router.
- **Local-first persistence** di `localStorage`, bukan Supabase Auth/PostgreSQL.
- **Auth lokal** (register/login/logout) tanpa verifikasi email, tanpa reset password, tanpa OAuth.
- Skema data, aturan bisnis, dan nama route **tetap mengikuti PRD** agar adapter Supabase dapat menggantikan layer storage nanti.

Deviasi yang disadari dan **tidak** dikerjakan pada siklus ini: sinkronisasi cloud lintas perangkat, verifikasi email, RLS/Postgres, email/push reminder, AI, mobile native, offline sync, sosial/gamifikasi.

Konsekuensi keamanan: hash password lokal hanya mencegah penyimpanan plaintext; ini **bukan** autentikasi produksi. Jangan pernah memakai pola ini untuk data nyata.

---

## 1. Model Data & Persistence

Storage key: `habitTracker.v1`. Satu objek JSON:

```js
{
  version: 1,
  users: User[],
  sessionUserId: string | null,
  habits: Habit[],
  habitLogs: HabitLog[],
  dailyReflections: DailyReflection[],
  habitReminders: HabitReminder[]
}
```

Semua nama field memakai **camelCase** di aplikasi. Padanan kolom snake_case PRD: `user_id → userId`, `weekly_target → weeklyTarget`, `rest_days → restDays`, `is_archived → isArchived`, `log_date → logDate`, `completed_at → completedAt`, `reminder_time → reminderTime`, `is_active → isActive`.

```ts
type User = {
  id: string                 // UUID
  email: string              // lowercase, unik
  fullName: string
  passwordHash: string       // hex hash + salt, JANGAN plaintext
  passwordSalt: string       // hex
  timezone: string           // IANA, default 'Asia/Jakarta'
  remindersEnabled: boolean  // default true
  createdAt: string          // ISO 8601 UTC
}

type PublicUser = Omit<User, 'passwordHash' | 'passwordSalt'>

type Habit = {
  id: string
  userId: string
  name: string               // hasil trim, 1–60 karakter
  weeklyTarget: number       // integer 1–7
  restDays: number[]         // ISO weekday: 1=Senin … 7=Minggu; unik; maks 6
  isArchived: boolean
  createdAt: string          // ISO 8601 UTC
  updatedAt: string          // ISO 8601 UTC
}

type HabitLog = {
  id: string
  habitId: string
  userId: string
  logDate: string            // 'YYYY-MM-DD' lokal pengguna
  completedAt: string        // ISO 8601 UTC
}

type DailyReflection = {
  id: string
  habitLogId: string         // unik (1:0..1)
  userId: string
  note: string               // hasil trim, 0–500 karakter
  mood: 'energized' | 'neutral' | 'struggling' | null
  createdAt: string          // ISO 8601 UTC
}

type HabitReminder = {
  id: string
  habitId: string            // unik (1:0..1)
  userId: string
  reminderTime: string       // 'HH:MM' 24 jam lokal
  isActive: boolean
}
```

### 1.1 Aturan persistence

1. State di-*hydrate* lazy dari `localStorage` saat fungsi pertama dipanggil; tidak ada I/O saat import modul.
2. Setiap mutasi: kloning state → validasi → tulis ke storage → ganti cache → `notify()`. Jika `localStorage` gagal (`QuotaExceededError`, dsb.), state tidak berubah dan hasilnya `{ ok: false, error: { code: 'STORAGE_ERROR', ... } }`.
3. JSON korup/struktur tidak valid saat load: salin raw string ke key `habitTracker.v1.corrupt` (best effort), mulai dengan state kosong, jangan crash. Jangan hapus backup.
4. `localStorage` adalah satu-satunya sumber kebenaran persisten. Tidak perlu sinkronisasi lintas tab.
5. ID baru memakai `crypto.randomUUID()`. Timestamp memakai `new Date().toISOString()`.
6. Semua query dan mutasi hanya menyentuh data milik `sessionUserId`. Tanpa sesi valid → `AUTH_REQUIRED`.

---

## 2. Tanggal, Waktu, dan Zona Waktu

- `logDate` adalah **tanggal kalender lokal pengguna**, format `YYYY-MM-DD`, tanpa waktu/zona.
- Minggu = **Senin 00:00 s/d Minggu 23:59** di `profiles.timezone`. ISO weekday: 1=Senin … 7=Minggu.
- “Hari ini” dihitung dari `profile.timezone`, bukan zona browser.
- `createdAt`, `completedAt`, `updatedAt` disimpan sebagai ISO UTC; jam lokal untuk insights diturunkan dari `completedAt` + `profile.timezone`.
- Perubahan timezone mengubah “hari ini” dan prorata minggu berjalan; `logDate` historis **tidak** ditulis ulang.
- Semua fungsi yang bergantung waktu menerima `now` opsional (default `new Date()`) agar deterministik di test.

Helper di `src/lib/dates.js`:

```js
isValidDateKey(key)                  // boolean; validasi format + tanggal kalender nyata
dateKeyInTimeZone(input, timeZone)   // Date|string -> 'YYYY-MM-DD' lokal
todayKey(timeZone, now = new Date()) // 'YYYY-MM-DD'
localTimeKey(now, timeZone)          // 'HH:MM' 24 jam
shiftDateKey(key, days)              // aritmetika kalender murni
weekdayOfKey(key)                    // 1..7
startOfWeekKey(key)                  // Senin dari minggu berisi key
endOfWeekKey(key)                    // Minggu
daysBetweenKeys(fromKey, toKey)      // to - from, integer (boleh negatif)
monthKeyOf(key)                      // 'YYYY-MM'
listDateKeys(startKey, endKey)       // inklusif
weeksOfMonth(monthKey)               // Senin-Senin yang Senin-nya berada di bulan tsb
```

`weeksOfMonth('2026-12')` mengembalikan Senin yang tanggalnya berada di Desember 2026; hari 1–6 Desember yang masih bagian minggu November **tidak** dihitung sebagai minggu Desember.

---

## 3. Aturan Bisnis

### 3.1 Habit & rest day

- `name`: trim; panjang 1–60. Nama duplikat diperbolehkan.
- `weeklyTarget`: integer 1–7.
- `restDays`: array unik integer 1–7, maksimal 6. Boleh kosong.
- Invariant: `weeklyTarget <= 7 - restDays.length`. Contoh: 2 rest day → target maksimal 5.
- Rest day **tidak** mengurangi target efektif; rest day hanya menandai hari yang dikecualikan dari banner pengingat. Check-in di rest day tetap sah dan dihitung.
- Habit baru boleh check-in pada/atau setelah tanggal lokal `createdAt`.
- Arsip menyembunyikan habit dari dashboard, score agregat, insights, dan reminder; histori tetap dapat dibuka. Unarchive mengembalikannya. Delete permanen menghapus habit + semua log + reflection + reminder (cascade).
- Score agregat memakai **hanya habit dengan `isArchived === false`** (sesuai PRD), sehingga arsip mengubah score historis. Ini disengaja.

### 3.2 Target efektif & Consistency Score

Tidak ada mekanik *streak*. Semua progres memakai persentase konsistensi.

Untuk habit `h` dan minggu `W` (Senin–Minggu):

```
creationKey = dateKeyInTimeZone(h.createdAt, timezone)
if creationKey > endOfWeek(W): effectiveTarget = 0            // belum ada
else if creationKey >= startOfWeek(W):
  effectiveTarget = min(h.weeklyTarget, daysBetweenKeys(creationKey, endOfWeek(W)) + 1)
else:
  effectiveTarget = h.weeklyTarget
```

```
checkIns = jumlah log unik (habitId, logDate) pada W
habitScore = effectiveTarget === 0 ? null
           : round1(min(100, checkIns / effectiveTarget * 100))
```

- `round1(x) = Math.round(x * 10) / 10`.
- Overall weekly score = rata-rata `habitScore` dari semua habit aktif milik user yang `effectiveTarget > 0`, `round1`; `null` jika tidak ada habit eligible.
- Monthly consistency = rata-rata overall weekly score untuk setiap `weekStart` di `weeksOfMonth(monthKey)` dengan `weekStart <= startOfWeek(today)`; minggu tanpa habit eligible **dilewati** (bukan dianggap 0). `null` jika tidak ada minggu eligible.
- Delta = `currentScore - previousScore` (poin persentase, `round1`); `null` jika salah satu `null`.
- Minggu berjalan dihitung apa adanya (tidak diprorata berdasarkan hari yang sudah lewat).

### 3.3 Check-in & undo

- Tanggal yang sah: **hari ini** atau **kemarin** di timezone profil. Selain itu `INVALID_DATE`. Check-in masa depan selalu ditolak.
- Satu log per `(habitId, logDate)`. Duplikat → `ALREADY_CHECKED_IN`.
- Rest day bukan alasan penolakan. Habit diarsipkan → `HABIT_ARCHIVED`; habit belum dimulai → `HABIT_NOT_STARTED`.
- `completedAt` = `now` saat check-in, bukan tengah malam tanggal log.
- Undo menghapus log. Jika log punya reflection dan `force !== true` → `REFLECTION_CONFIRM_REQUIRED` tanpa perubahan. Dengan `force: true`, log + reflection dihapus.
- UI wajib menonaktifkan tombol selama request berjalan; logic tetap menolak duplikat sebagai pertahanan terakhir.

### 3.4 Refleksi

- Satu reflection per log; `saveReflection` bersifat upsert. `note` di-trim, maks 500. `mood` salah satu enum atau `null`. Minimal salah satu dari note non-kosong atau mood terisi; keduanya kosong → `VALIDATION_ERROR`.
- Menyimpan ulang mempertahankan `id` dan `createdAt`, mengganti `note`/`mood`.
- Reflection ikut terhapus saat log/akun/habit dihapus.

### 3.5 Reminder dalam aplikasi

Banner hanya untuk **hari ini** (bukan tanggal yang dipilih “Kemarin”). Syarat semua terpenuhi:

1. `profile.remindersEnabled === true`
2. `habitReminders.isActive === true`
3. Habit tidak diarsipkan dan sudah dimulai
4. `now` lokal (timezone profil) ≥ `reminderTime`
5. Belum ada log habit hari ini
6. Hari ini bukan `restDays` habit

Urutkan `reminderTime` asc lalu nama asc. Dismiss hanya state UI (tidak dipersist). Setelah dismiss, banner tidak muncul lagi sampai reload.

### 3.6 Insights & cold start

- Unlock pola/insight: `totalCheckIns >= 5` **atau** `now - profile.createdAt >= 7 * 24 jam`.
- Basic score, delta, grafik aktivitas, dan ranking tetap tampil sebelum unlock. `productivity` dan `smartInsights` baru diisi setelah unlock; sebelum itu `productivity: null`, `smartInsights: []`.
- Activity/ranking/pola memakai log habit aktif non-arsip milik user pada periode terpilih.
- Blok waktu dari jam lokal `completedAt`: **pagi 05:00–11:59, siang 12:00–15:59, sore 16:00–18:59, malam 19:00–04:59**.
- `bestTimeBlock`: blok dengan count terbanyak; tie → urutan pagi, siang, sore, malam. `bestWeekday`: ISO weekday dengan log terbanyak; tie → weekday terkecil. Weekend = logDate weekday 6 atau 7.
- Aturan teks (bahasa Indonesia, persis):
  - `high_achievement`: untuk tiap habit aktif dengan skor minggu berisi `anchorDateKey` ≥ 80:
    `Kamu berhasil menyelesaikan {round(score)}% target {name} minggu ini.`
  - `declining_trend`: untuk minggu W-2, W-1, W (W = minggu berisi anchor), jika target efektif ketiganya > 0 dan `score(W-1) - score(W-2) <= -20` dan `score(W) - score(W-1) <= -20`:
    `Kebiasaan {name} mengalami penurunan dalam dua minggu terakhir. Coba sesuaikan target mingguanmu.`
  - `time_pattern`: untuk tiap habit dengan minimal satu log di periode; hitung share blok waktu dan share weekend. Jika share blok ≥ 0.6 atau share weekend ≥ 0.6, pilih share terbesar (tie → blok waktu):
    `Kamu paling konsisten menjalankan {name} pada {pagi|siang|sore|malam|akhir pekan}.`
- Deduplikasi berdasarkan `type + habitId`. Urutan: high_achievement, declining_trend, time_pattern (habit urut `createdAt`).

### 3.7 Prorata contoh acuan (untuk QA)

Habit dibuat Rabu 2026-12-02, `weeklyTarget = 5`, tanpa rest day. Minggu 2026-11-30 s/d 2026-12-06 → sisa hari Rabu–Minggu = 5, target efektif `min(5, 5) = 5`. Jika `weeklyTarget = 3`, target efektif 3. Jika dibuat Jumat dan target 5 → sisa 3 hari, target efektif 3.

---

## 4. Kontrak API Publik

Modul state utama: `src/lib/habitStore.js`. Modul tanggal: `src/lib/dates.js`. Frontend **hanya** boleh memanggil API di bawah dan helper tanggal; dilarang menghitung score/streak sendiri.

### 4.1 Bentuk hasil mutasi

```ts
type Ok<T> = { ok: true; data: T }
type Err = { ok: false; error: { code: string; message: string; fields?: Record<string,string> } }
type Result<T> = Ok<T> | Err
```

`message` berbahasa Indonesia dan layak tampil ke user. `fields` dipakai form (key = nama field).

### 4.2 Lifecycle & reaktivitas

```js
getState()                 // snapshot state lengkap; read-only, jangan dimutasi UI
subscribe(listener)        // listener() setiap perubahan committed; return unsubscribe
resetStore()               // hapus storage + cache, notify; untuk logout paksa/test
```

`resetStore()` **menghapus semua akun/data**. Untuk keluar biasa gunakan `logout()`.

### 4.3 Autentikasi & profil

```js
async register({ email, password, fullName })  // Result<PublicUser>; otomatis login
async login({ email, password })               // Result<PublicUser>
logout()                                       // void; hapus sesi, data tetap
getCurrentUser()                               // PublicUser | null

updateProfile({ fullName?, timezone?, remindersEnabled? }) // Result<PublicUser>
deleteAccount()                                // Result<true>; cascade semua data user + logout
```

Aturan auth:

- Email di-trim + lowercase; format dasar valid; unik case-insensitive.
- Password minimal 8 karakter. Hash + salt acak; jangan simpan plaintext.
- `fullName` trim, 1–80 karakter saat register/update.
- `timezone` harus IANA valid (dicek via `Intl.DateTimeFormat`), default `Asia/Jakarta`.
- Register/login gagal tidak boleh mengubah state atau sesi lama.
- `deleteAccount` menghapus user, habits, logs, reflections, reminders milik user dan mengosongkan sesi.

### 4.4 Habit

```js
listHabits({ includeArchived = false } = {})   // Habit[]; urut createdAt asc
getHabit(id)                                    // Habit | null
createHabit({ name, weeklyTarget, restDays = [], reminderTime = null })
                                                // Result<Habit>
updateHabit(id, patch)                          // Result<Habit>
archiveHabit(id)                                // Result<Habit>
unarchiveHabit(id)                              // Result<Habit>
deleteHabit(id)                                 // Result<true>
getHabitReminder(habitId)                       // HabitReminder | null
```

- `patch` boleh berisi `name`, `weeklyTarget`, `restDays`, `reminderTime`.
- `reminderTime: undefined` → biarkan; `null` → hapus reminder; `'HH:MM'` → upsert.
- Semua validasi 3.1 berlaku pada state **setelah patch**.
- `deleteHabit` cascade log, reflection, reminder.
- Query/mutasi tanpa sesi → `AUTH_REQUIRED`; id bukan milik user → `HABIT_NOT_FOUND`.

### 4.5 Check-in & refleksi

```js
getCheckIn(habitId, dateKey)                    // HabitLog | null
checkIn(habitId, dateKey, { now = new Date() } = {})
                                                // Result<HabitLog>
undoCheckIn(habitId, dateKey, { force = false } = {})
                                                // Result<true>
getReflection(logId)                            // DailyReflection | null
saveReflection(logId, { note = '', mood = null }) // Result<DailyReflection>
deleteReflection(logId)                         // Result<true>
```

- `undoCheckIn` tidak menerima `now`; aturan tanggal tidak relevan untuk menghapus, tetapi log harus ada.
- Reflection yang belum ada dianggap `note: ''`, `mood: null` untuk prefill UI.
- Error code relevan: `INVALID_DATE`, `ALREADY_CHECKED_IN`, `NOT_CHECKED_IN`, `REFLECTION_CONFIRM_REQUIRED`, `HABIT_ARCHIVED`, `HABIT_NOT_STARTED`, `LOG_NOT_FOUND`.

### 4.6 Selector tampilan

```js
getDashboard({ dateKey, now = new Date() } = {})
getHabitDetail({ habitId, monthKey, now = new Date() } = {})
getInsights({ range = 'week', anchorDateKey, now = new Date() } = {})
getActiveReminders({ now = new Date() } = {})
```

`dateKey` default = hari ini. Hanya hari ini/kemarin yang sah; selain itu `INVALID_DATE` dilempar sebagai `Error` dengan `.code` (selector tidak memakai Result). `range` hanya `'week'` atau `'month'`; nilai lain melempar `Error`.

#### `getDashboard` → bentuk

```js
{
  todayKey, dateKey, isYesterday,
  score,            // number | null — overall minggu dari dateKey
  previousScore,    // number | null
  delta,            // number | null
  isUnlocked,       // boolean
  reminders,        // [{ habitId, name, reminderTime }] — hanya jika dateKey === todayKey
  habits: [{
    habit,          // Habit
    isRestDay,      // boolean untuk dateKey
    log,            // HabitLog | null
    reflection,     // DailyReflection | null
    weekCheckIns,   // number
    effectiveTarget,// number
    weekScore       // number | null
  }]
}
```

Habit pada dashboard: aktif, sudah dimulai (`creationKey <= dateKey`), urut `createdAt` asc. `reminders` tetap `[]` saat melihat kemarin.

#### `getHabitDetail` → bentuk

```js
{
  habit, reminder,
  weekScore,        // number | null — minggu berisi today
  monthScore,       // number | null — skor habit pada monthKey
  totalCheckIns,    // number — seluruh histori habit
  reflections,      // [{ ...DailyReflection, logDate }] urut logDate desc, completedAt desc
  month: {
    monthKey,
    days: [{ dateKey, isRestDay, isToday, isFuture, log, reflection }]
  }
}
```

`monthKey` default `monthKeyOf(todayKey)`. `days` mencakup seluruh tanggal bulan tersebut. Selector mengembalikan `null` jika habit tidak ditemukan/bukan milik user.

#### `getInsights` → bentuk

```js
{
  range, anchor, periodStart, periodEnd,
  score, previousScore, delta,
  isUnlocked,
  dailyActivity: [{ dateKey, count }],       // seluruh hari periode; hari masa depan = 0
  mostConsistent: [{ habitId, name, score, checkIns }], // maks 3, score desc
  mostMissed:    [{ habitId, name, score, checkIns }], // maks 3, score asc
  productivity: null | {
    bestTimeBlock: 'pagi'|'siang'|'sore'|'malam'|null,
    bestWeekday: 1|2|3|4|5|6|7|null,
    blocks: [{ block: 'pagi'|'siang'|'sore'|'malam', count }],
    weekdays: [{ weekday: 1|2|3|4|5|6|7, count }]
  },
  smartInsights: [{ type: 'high_achievement'|'declining_trend'|'time_pattern', text, habitId }]
}
```

- `anchor` default hari ini; `periodStart`/`periodEnd` = Senin–Minggu atau tanggal 1–akhir bulan.
- `dailyActivity` untuk bulan berjalan hanya sampai hari ini; bulan lampau penuh.
- Ranking memakai skor habit pada periode; habit tanpa target efektif dilewati.
- `previousScore` = overall minggu sebelumnya / bulan sebelumnya.

#### `getActiveReminders` → `[{ habitId, name, reminderTime }]`

Aturan 3.5. Tidak menerima `dateKey`.

---

## 5. Kode Error

| Code | Kapan |
| :--- | :--- |
| `AUTH_REQUIRED` | Tidak ada sesi valid |
| `AUTH_INVALID_EMAIL` | Format email salah |
| `AUTH_EMAIL_TAKEN` | Email sudah terdaftar |
| `AUTH_WEAK_PASSWORD` | Password < 8 karakter |
| `AUTH_INVALID_CREDENTIALS` | Email/password salah |
| `VALIDATION_ERROR` | Input tidak valid; sertakan `fields` bila relevan |
| `HABIT_NOT_FOUND` | Habit tidak ada / bukan milik user |
| `HABIT_ARCHIVED` | Check-in pada habit arsip |
| `HABIT_NOT_STARTED` | Tanggal sebelum habit dibuat |
| `INVALID_DATE` | Format/tanggal tidak sah, atau di luar H-1/hari ini |
| `ALREADY_CHECKED_IN` | Log sudah ada |
| `NOT_CHECKED_IN` | Undo tanpa log |
| `LOG_NOT_FOUND` | Log tidak ada / bukan milik user |
| `REFLECTION_CONFIRM_REQUIRED` | Undo log yang punya refleksi tanpa `force` |
| `STORAGE_ERROR` | Gagal menulis localStorage |
| `INTERNAL_ERROR` | Kegagalan tak terduga; jangan bocorkan stack ke UI |

Pesan user-facing harus ramah, bahasa Indonesia, tanpa istilah teknis.

---

## 6. Kontrak UI (ringkas, wajib dipenuhi Joni)

Route memakai `HashRouter` agar aman dibuka dari build statis:

| Route | Isi wajib |
| :--- | :--- |
| `/login`, `/register` | Form, validasi inline, error ramah, link silang, redirect ke `/dashboard` bila sudah login |
| `/dashboard` | Score minggu + delta, pemilih Hari Ini/Kemarin, banner reminder dismissible, kartu habit + one-tap check-in, badge Rest Day, undo, prompt refleksi pasca-check-in, empty state + CTA |
| `/habits` | Tab Aktif/Arsip, tombol Tambah, modal form (nama ≤60, target, rest day dengan validasi 3.1, reminder opsional), aksi edit/arsip/unarchive |
| `/habits/:id` | Skor habit, kalender bulanan, daftar refleksi, edit, arsip, hapus permanen dengan modal konfirmasi |
| `/insights` | Toggle Mingguan/Bulanan, score + delta, grafik aktivitas harian, ranking konsisten/terlewat, blok pola & smart insights, empty state cold start |
| `/settings` | Nama, timezone, toggle reminder global, logout, hapus akun + konfirmasi ulang |

Aturan UI:

- Mobile-first 360px–desktop; target sentuh ≥44px; kontras WCAG AA; semua input punya `<label>`; dialog `role="dialog"`, fokus terjebak/awal masuk, Escape menutup.
- Semua mutasi async (register/login) menampilkan disabled/loading. Check-in langsung terlihat (optimistic/instan) dan tombol terkunci sampai state stabil; logic tetap penjaga duplikat.
- Refleksi: prompt ringan setelah check-in dengan opsi Lewati; note + mood opsional; simpan via `saveReflection`.
- Undo log ber-refleksi wajib modal konfirmasi sebelum `undoCheckIn(..., { force: true })`.
- Teks UI bahasa Indonesia. Format tanggal tampilan: `1 Des 2026`; jangan tampilkan ISO mentah.
- Jangan menghitung skor/tanggal bisnis di komponen; pakai selector/helper. Formatting presentasional boleh.
- Empty state ramah, tanpa menyalahkan user; hindari kata “streak gagal”.

---

## 7. Definition of Done

- `npm run build` sukses tanpa error.
- Semua API 4.x diekspor dari path yang disepakati; tidak ada import ke modul non-ekspor.
- Seluruh aturan 3.x terimplementasi dan dapat diverifikasi lewat test/skenario manual.
- UI terhubung ke Logic, tanpa duplikasi rumus, tanpa mock/fallback palsu.
- `docs/TASKS.md` menjadi acuan status tiket; QA menulis laporan di `docs/QA_REPORT.md`.
