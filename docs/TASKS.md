# TASKS — Flexible Habit Tracker MVP

| Atribut | Detail |
| :--- | :--- |
| **Sumber** | `docs/PRD.md` + `docs/SPEC.md` |
| **Pemilik backlog** | Asep — Technical PM & Architect |
| **Kontrak API** | `docs/SPEC.md` §4 (tidak boleh diubah sepihak) |
| **Stack siklus ini** | Vite + React 19 + Tailwind v4 + `localStorage` (lihat SPEC §0) |

## Legenda

- `[LOGIC]` → Roni, hanya `src/lib/**`
- `[FRONTEND]` → Joni, hanya `index.html`, `src/App.*`, `src/main.*`, `src/components/**`, `src/styles/**`
- `[QA]` → Luna, hanya `tests/**` + `docs/QA_REPORT.md`
- Status: `TODO` → `IN PROGRESS` → `DONE` / `BLOCKED`
- Setiap tiket selesai hanya jika **Acceptance Criteria** terbukti, bukan sekadar file dibuat.

## Fondasi (sudah disiapkan orkestrator)

- [x] `package.json`, `vite.config.js`, `vitest.config.js`, `.gitignore`; dependency terpasang.
- [x] `docs/SPEC.md` dan `docs/TASKS.md`.
- [ ] `index.html` + entry `src/main.jsx` (dibuat Joni di `FRONTEND-01`).

---

## Fase 1 — Logic Foundation (Roni)

### LOGIC-01 — State, persistence, auth, profil
**Owner:** Roni · **Status:** TODO · **Depends on:** —

**Deliverable:** `src/lib/dates.js`, `src/lib/habitStore.js` (bagian lifecycle/auth/profil).

**Acceptance Criteria:**
- [ ] `getState`, `subscribe`, `resetStore` sesuai SPEC §4.2. `subscribe` dipanggil setelah setiap mutasi committed; unsubscribe berfungsi.
- [ ] Hydrate lazy dari `habitTracker.v1`; JSON korup → backup `habitTracker.v1.corrupt`, mulai state kosong, tidak crash.
- [ ] `register`, `login`, `logout`, `getCurrentUser`, `updateProfile`, `deleteAccount` sesuai SPEC §4.3; password di-hash + salt, tidak pernah plaintext.
- [ ] Email unik case-insensitive; validasi email/password/nama/timezone dengan error code dan `fields` yang tepat.
- [ ] Semua data terisolasi per user; tanpa sesi → `AUTH_REQUIRED`.
- [ ] Mutasi gagal tidak mengubah state/storage; kegagalan tulis → `STORAGE_ERROR`.
- [ ] `deleteAccount` menghapus seluruh entitas user (cascade) dan sesi.
- [ ] Helper tanggal `src/lib/dates.js` lengkap sesuai SPEC §2, deterministik dengan `now`.

### LOGIC-02 — Habit CRUD & validasi target/rest day
**Owner:** Roni · **Status:** TODO · **Depends on:** LOGIC-01

**Deliverable:** `src/lib/habitStore.js` (bagian habit).

**Acceptance Criteria:**
- [ ] `listHabits`, `getHabit`, `createHabit`, `updateHabit`, `archiveHabit`, `unarchiveHabit`, `deleteHabit`, `getHabitReminder` sesuai SPEC §4.4.
- [ ] Nama di-trim 1–60; target integer 1–7; rest day unik 1–7 maks 6; invariant `weeklyTarget <= 7 - restDays.length`.
- [ ] `reminderTime` divalidasi `HH:MM` 24 jam; `undefined` = biarkan, `null` = hapus, string = upsert; maksimal satu reminder per habit.
- [ ] Delete habit cascade ke log, reflection, reminder; arsip tidak menghapus histori.
- [ ] Habit user lain tidak bisa dibaca/diubah; error `HABIT_NOT_FOUND`.

### LOGIC-03 — Consistency engine
**Owner:** Roni · **Status:** TODO · **Depends on:** LOGIC-01, LOGIC-02

**Deliverable:** kalkulasi di `src/lib/habitStore.js` + fungsi murni yang diekspor.

**Acceptance Criteria:**
- [ ] Effective target prorata minggu pembuatan sesuai SPEC §3.2 dan contoh §3.7.
- [ ] Weekly habit score = `min(100, checkIns/effectiveTarget*100)`, `round1`; duplikat `(habitId, logDate)` dihitung sekali.
- [ ] Overall weekly score = rata-rata habit aktif eligible, `round1`, `null` bila tidak ada; arsip dikecualikan.
- [ ] Monthly score = rata-rata mingguan yang Senin-nya di bulan tersebut dan tidak melewati minggu berjalan; minggu tanpa habit eligible dilewati.
- [ ] Delta `round1`; `null` bila salah satu sisi `null`.
- [ ] Tidak ada perhitungan streak.

### LOGIC-04 — Check-in, undo, refleksi, reminder
**Owner:** Roni · **Status:** TODO · **Depends on:** LOGIC-02, LOGIC-03

**Deliverable:** `src/lib/habitStore.js` (check-in/reflection/reminder).

**Acceptance Criteria:**
- [ ] `checkIn` hanya hari ini/kemarin di timezone profil; menolak masa depan, format salah, sebelum habit dibuat, habit arsip, dan duplikat dengan kode SPEC §5.
- [ ] Check-in di rest day diterima; `completedAt = now`.
- [ ] `undoCheckIn` dengan refleksi tanpa `force` → `REFLECTION_CONFIRM_REQUIRED` tanpa mutasi; `force: true` menghapus log + refleksi.
- [ ] `saveReflection` upsert satu refleksi per log, validasi note ≤500/mood enum/minimal satu terisi, mempertahankan `id` + `createdAt`.
- [ ] `getActiveReminders` memenuhi 6 syarat SPEC §3.5, urut waktu lalu nama, hanya hari ini.
- [ ] Semua selector tanggal menerima `now` dan memakai timezone profil.

### LOGIC-05 — Dashboard & habit detail selectors
**Owner:** Roni · **Status:** TODO · **Depends on:** LOGIC-03, LOGIC-04

**Deliverable:** `getDashboard`, `getHabitDetail` di `src/lib/habitStore.js`.

**Acceptance Criteria:**
- [ ] `getDashboard` mengembalikan bentuk persis SPEC §4.6; hanya habit aktif yang sudah dimulai, urut `createdAt`.
- [ ] Pilihan Hari Ini/Kemarin tervalidasi; `reminders` kosong saat melihat kemarin; `score`/`delta` mengikuti minggu tanggal terpilih.
- [ ] `getHabitDetail` mengembalikan bulan penuh (termasuk `isToday`/`isFuture`), refleksi urut terbaru, `weekScore`, `monthScore`, `totalCheckIns`; `null` bila bukan milik user.
- [ ] Selector tidak memutasi state dan aman dipanggil berulang.

### LOGIC-06 — Insights & rule-based text
**Owner:** Roni · **Status:** TODO · **Depends on:** LOGIC-03, LOGIC-04

**Deliverable:** `getInsights` di `src/lib/habitStore.js`.

**Acceptance Criteria:**
- [ ] Bentuk persis SPEC §4.6; filter `week`/`month`, default anchor hari ini, periode & previous period benar.
- [ ] `dailyActivity` menghitung log habit aktif non-arsip; bulan berjalan dipotong sampai hari ini.
- [ ] Ranking konsisten/terlewat maks 3 dengan skor periode; habit tanpa target dilewati.
- [ ] Cold start: unlock bila ≥5 total check-in atau umur profil ≥7 hari; sebelum unlock `productivity: null`, `smartInsights: []`.
- [ ] Blok waktu (termasuk malam 19:00–04:59) dihitung dari jam lokal `completedAt`; best block/weekday tie-break sesuai SPEC.
- [ ] Tiga aturan smart insight + teks Indonesia persis SPEC §3.6, dedupe, urutan stabil.

---

## Fase 2 — Frontend (Joni)

### FRONTEND-01 — Scaffold, router, auth
**Owner:** Joni · **Status:** TODO · **Depends on:** LOGIC-01 (kontrak sudah ada)

**Deliverable:** `index.html`, `src/main.jsx`, `src/App.jsx`, `src/styles/index.css`, komponen auth/layout.

**Acceptance Criteria:**
- [ ] Vite + React + Tailwind boot; `HashRouter`; redirect `/` → `/dashboard` atau `/login` sesuai sesi.
- [ ] `/login` dan `/register` berfungsi, loading/disabled, error server ditampilkan, link silang, redirect bila sudah login.
- [ ] Layout global: navigasi dashboard/habits/insights/settings, responsif 360px+, indikator user, logout.
- [ ] Route terproteksi: tanpa sesi diarahkan ke `/login`; setelah login kembali ke tujuan.
- [ ] Tidak ada perhitungan bisnis di komponen; semua lewat `habitStore`/`dates`.

### FRONTEND-02 — Halaman Habits + form
**Owner:** Joni · **Status:** TODO · **Depends on:** LOGIC-02, FRONTEND-01

**Acceptance Criteria:**
- [ ] `/habits` tab Aktif/Arsip, daftar habit, empty state + CTA.
- [ ] Modal tambah/edit: nama (≤60, tolak kosong/spasi), target 1–7, rest day checkbox, reminder opsional; validasi target vs rest day real-time.
- [ ] Error `fields` dipetakan ke input; submit disabled saat proses; modal bisa ditutup Escape/overlay, fokus awal masuk.
- [ ] Aksi arsip/unarchive dan hapus permanen (konfirmasi) berfungsi dan UI langsung sinkron.
- [ ] Setelah create/edit, data muncul di dashboard tanpa reload.

### FRONTEND-03 — Dashboard & one-tap check-in
**Owner:** Joni · **Status:** TODO · **Depends on:** LOGIC-04, LOGIC-05, FRONTEND-02

**Acceptance Criteria:**
- [ ] Score minggu + delta, pemilih Hari Ini/Kemarin, status rest day, daftar habit dengan target/check-in mingguan.
- [ ] Satu ketukan check-in langsung memperbarui UI (<500 ms persepsi), tombol terkunci selama proses; undo berfungsi.
- [ ] Undo log ber-refleksi memunculkan modal konfirmasi sebelum `force`.
- [ ] Prompt refleksi ringan pasca-check-in (note ≤500 + mood, opsi Lewati); tersimpan dan tampil kembali.
- [ ] Banner reminder dismissible hanya untuk hari ini dan hilang setelah check-in; empty state dashboard ramah.
- [ ] Pilihan Kemarin menampilkan log/undo untuk kemarin tanpa banner.

### FRONTEND-04 — Detail habit
**Owner:** Joni · **Status:** TODO · **Depends on:** LOGIC-05, FRONTEND-02

**Acceptance Criteria:**
- [ ] `/habits/:id` menampilkan skor minggu/bulan, total check-in, reminder, kalender bulanan (rest day, hari ini, masa depan, check-in).
- [ ] Daftar refleksi beserta tanggal; empty state bila belum ada.
- [ ] Edit membuka form yang sama; arsip/unarchive; hapus permanen dengan modal peringatan lalu kembali ke `/habits`.
- [ ] ID tidak valid/bukan milik user menampilkan not-found yang aman, bukan crash.

### FRONTEND-05 — Insights
**Owner:** Joni · **Status:** TODO · **Depends on:** LOGIC-06, FRONTEND-01

**Acceptance Criteria:**
- [ ] Toggle Mingguan/Bulanan; score + delta; grafik batang aktivitas harian yang terbaca di mobile.
- [ ] Ranking paling konsisten vs paling sering terlewat; empty state bila belum ada data.
- [ ] Blok Productivity Patterns (pagi/siang/sore/malam + hari) dan Smart Insights; cold start menampilkan pesan unlock, bukan blok kosong.
- [ ] Teks insight dirender apa adanya dari Logic (tidak dirakit ulang aturannya di UI).

### FRONTEND-06 — Settings & akun
**Owner:** Joni · **Status:** TODO · **Depends on:** LOGIC-01, FRONTEND-01

**Acceptance Criteria:**
- [ ] `/settings`: edit nama, timezone (minimal Asia/Jakarta, Asia/Makassar, Asia/Jayapura), toggle reminder global.
- [ ] Logout mengakhiri sesi dan kembali ke `/login`; data tetap ada saat login lagi.
- [ ] Hapus akun meminta konfirmasi ulang, menghapus semua data, lalu redirect ke `/register` atau `/login`.
- [ ] Perubahan timezone langsung memengaruhi “hari ini” di dashboard.

### FRONTEND-07 — Responsif, aksesibilitas, polish
**Owner:** Joni · **Status:** TODO · **Depends on:** FRONTEND-01…06

**Acceptance Criteria:**
- [ ] Tidak ada overflow horizontal pada 360px; navigasi tetap usable di desktop dan mobile.
- [ ] Semua kontrol punya label/aria; fokus terlihat; modal `role="dialog"` + Escape + fokus awal; kontras AA.
- [ ] Toast/status memakai `aria-live`; error form terbaca screen reader.
- [ ] Tidak ada teks ISO mentah; tanggal tampil `1 Des 2026`.
- [ ] `npm run build` sukses.

---

## Fase 3 — QA (Luna, dijalankan setelah Logic + Frontend)

### QA-01 — Unit test modul Logic
**Owner:** Luna · **Status:** TODO · **Depends on:** LOGIC-01…06

**Acceptance Criteria:**
- [ ] Test di `tests/**/*.test.js` memakai `vitest` + `jsdom`; reset storage tiap test.
- [ ] Skenario normal: register/login, CRUD habit, check-in/undo, refleksi, reminder, dashboard.
- [ ] Edge: nama kosong/spasi, target > 7-rest, duplikat check-in, H-2/future, double undo, undo ber-refleksi, data user lain, storage korup.
- [ ] Rumus: prorata minggu pembuatan, cap 100%, duplikat dihitung sekali, monthly skip minggu kosong, timezone rollover, delta null.
- [ ] Insights: cold start, 3 aturan teks, blok malam, tie-break, arsip dikecualikan.

### QA-02 — Review integrasi & E2E manual
**Owner:** Luna · **Status:** TODO · **Depends on:** FRONTEND-01…07

**Acceptance Criteria:**
- [ ] Static review: tidak ada komponen yang menghitung ulang skor/tanggal bisnis; semua import sesuai SPEC.
- [ ] E2E manual register → habit → check-in → undo → refleksi → insights → settings → logout/login.
- [ ] Cek HP 360px dan desktop; tidak ada console error.
- [ ] Bug ditulis dengan tag `[LOGIC]`/`[FRONTEND]` beserta langkah reproduksi.

### QA-03 — `docs/QA_REPORT.md`
**Owner:** Luna · **Status:** TODO · **Depends on:** QA-01, QA-02

**Acceptance Criteria:**
- [ ] Status keseluruhan `PASS`/`BLOCKED`, hasil per tiket, daftar bug + severity + langkah reproduksi.
- [ ] Catatan deviasi dari PRD (local-first/auth lokal) ditulis eksplisit.
- [ ] Rekomendasi perbaikan ditugaskan ke tag agent yang tepat.

---

## Mapping PRD → Tiket

| Fitur PRD | Tiket |
| :--- | :--- |
| Auth & sesi (Must) | LOGIC-01, FRONTEND-01, QA-01 |
| CRUD habit + target/rest day/arsip/hapus (Must) | LOGIC-02, FRONTEND-02, FRONTEND-04 |
| Dashboard + one-tap + undo + retro H-1 (Must) | LOGIC-03/04/05, FRONTEND-03 |
| Consistency Score mingguan/bulanan (Must) | LOGIC-03, FRONTEND-03, FRONTEND-05 |
| Basic Progress Insights (Must) | LOGIC-06, FRONTEND-05 |
| Refleksi harian (Nice) | LOGIC-04, FRONTEND-03, FRONTEND-04 |
| In-app gentle reminder (Nice) | LOGIC-04, FRONTEND-03, FRONTEND-06 |
| Productivity Patterns & Smart Insights (Nice) | LOGIC-06, FRONTEND-05 |
| Settings + hapus akun (Must) | LOGIC-01, FRONTEND-06 |
| Responsif, aksesibilitas, performa (NFR) | FRONTEND-07, QA-02 |

## Di Luar Scope Siklus Ini

Cloud sync/Supabase, verifikasi email, reset password, RLS, push/email reminder, AI, mobile native, offline mode, integrasi kalender, sosial/gamifikasi, monetisasi. Lihat SPEC §0.
