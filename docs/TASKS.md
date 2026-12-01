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
- [x] `index.html` + entry `src/main.jsx` (dibuat Joni di `FRONTEND-01`).

---

## Fase 1 — Logic Foundation (Roni)

### LOGIC-01 — State, persistence, auth, profil
**Owner:** Roni · **Status:** DONE · **Depends on:** —

**Deliverable:** `src/lib/dates.js`, `src/lib/habitStore.js` (bagian lifecycle/auth/profil).

**Acceptance Criteria:**
- [x] `getState`, `subscribe`, `resetStore` sesuai SPEC §4.2. `subscribe` dipanggil setelah setiap mutasi committed; unsubscribe berfungsi.
- [x] Hydrate lazy dari `habitTracker.v1`; JSON korup → backup `habitTracker.v1.corrupt`, mulai state kosong, tidak crash.
- [x] `register`, `login`, `logout`, `getCurrentUser`, `updateProfile`, `deleteAccount` sesuai SPEC §4.3; password di-hash + salt, tidak pernah plaintext.
- [x] Email unik case-insensitive; validasi email/password/nama/timezone dengan error code dan `fields` yang tepat.
- [x] Semua data terisolasi per user; tanpa sesi → `AUTH_REQUIRED`.
- [x] Mutasi gagal tidak mengubah state/storage; kegagalan tulis → `STORAGE_ERROR`.
- [x] `deleteAccount` menghapus seluruh entitas user (cascade) dan sesi.
- [x] Helper tanggal `src/lib/dates.js` lengkap sesuai SPEC §2, deterministik dengan `now`.

### LOGIC-02 — Habit CRUD & validasi target/rest day
**Owner:** Roni · **Status:** DONE · **Depends on:** LOGIC-01

**Deliverable:** `src/lib/habitStore.js` (bagian habit).

**Acceptance Criteria:**
- [x] `listHabits`, `getHabit`, `createHabit`, `updateHabit`, `archiveHabit`, `unarchiveHabit`, `deleteHabit`, `getHabitReminder` sesuai SPEC §4.4.
- [x] Nama di-trim 1–60; target integer 1–7; rest day unik 1–7 maks 6; invariant `weeklyTarget <= 7 - restDays.length`.
- [x] `reminderTime` divalidasi `HH:MM` 24 jam; `undefined` = biarkan, `null` = hapus, string = upsert; maksimal satu reminder per habit.
- [x] Delete habit cascade ke log, reflection, reminder; arsip tidak menghapus histori.
- [x] Habit user lain tidak bisa dibaca/diubah; error `HABIT_NOT_FOUND`.

### LOGIC-03 — Consistency engine
**Owner:** Roni · **Status:** DONE · **Depends on:** LOGIC-01, LOGIC-02

**Deliverable:** kalkulasi di `src/lib/habitStore.js` + fungsi murni yang diekspor.

**Acceptance Criteria:**
- [x] Effective target prorata minggu pembuatan sesuai SPEC §3.2 dan contoh §3.7.
- [x] Weekly habit score = `min(100, checkIns/effectiveTarget*100)`, `round1`; duplikat `(habitId, logDate)` dihitung sekali.
- [x] Overall weekly score = rata-rata habit aktif eligible, `round1`, `null` bila tidak ada; arsip dikecualikan.
- [x] Monthly score = rata-rata mingguan yang Senin-nya di bulan tersebut dan tidak melewati minggu berjalan; minggu tanpa habit eligible dilewati.
- [x] Delta `round1`; `null` bila salah satu sisi `null`.
- [x] Tidak ada perhitungan streak.

### LOGIC-04 — Check-in, undo, refleksi, reminder
**Owner:** Roni · **Status:** DONE · **Depends on:** LOGIC-02, LOGIC-03

**Deliverable:** `src/lib/habitStore.js` (check-in/reflection/reminder).

**Acceptance Criteria:**
- [x] `checkIn` hanya hari ini/kemarin di timezone profil; menolak masa depan, format salah, sebelum habit dibuat, habit arsip, dan duplikat dengan kode SPEC §5.
- [x] Check-in di rest day diterima; `completedAt = now`.
- [x] `undoCheckIn` dengan refleksi tanpa `force` → `REFLECTION_CONFIRM_REQUIRED` tanpa mutasi; `force: true` menghapus log + refleksi.
- [x] `saveReflection` upsert satu refleksi per log, validasi note ≤500/mood enum/minimal satu terisi, mempertahankan `id` + `createdAt`.
- [x] `getActiveReminders` memenuhi 6 syarat SPEC §3.5, urut waktu lalu nama, hanya hari ini.
- [x] Semua selector tanggal menerima `now` dan memakai timezone profil.

### LOGIC-05 — Dashboard & habit detail selectors
**Owner:** Roni · **Status:** DONE · **Depends on:** LOGIC-03, LOGIC-04

**Deliverable:** `getDashboard`, `getHabitDetail` di `src/lib/habitStore.js`.

**Acceptance Criteria:**
- [x] `getDashboard` mengembalikan bentuk persis SPEC §4.6; hanya habit aktif yang sudah dimulai, urut `createdAt`.
- [x] Pilihan Hari Ini/Kemarin tervalidasi; `reminders` kosong saat melihat kemarin; `score`/`delta` mengikuti minggu tanggal terpilih.
- [x] `getHabitDetail` mengembalikan bulan penuh (termasuk `isToday`/`isFuture`), refleksi urut terbaru, `weekScore`, `monthScore`, `totalCheckIns`; `null` bila bukan milik user.
- [x] Selector tidak memutasi state dan aman dipanggil berulang.

### LOGIC-06 — Insights & rule-based text
**Owner:** Roni · **Status:** DONE · **Depends on:** LOGIC-03, LOGIC-04

**Deliverable:** `getInsights` di `src/lib/habitStore.js`.

**Acceptance Criteria:**
- [x] Bentuk persis SPEC §4.6; filter `week`/`month`, default anchor hari ini, periode & previous period benar.
- [x] `dailyActivity` menghitung log habit aktif non-arsip; bulan berjalan dipotong sampai hari ini.
- [x] Ranking konsisten/terlewat maks 3 dengan skor periode; habit tanpa target dilewati.
- [x] Cold start: unlock bila ≥5 total check-in atau umur profil ≥7 hari; sebelum unlock `productivity: null`, `smartInsights: []`.
- [x] Blok waktu (termasuk malam 19:00–04:59) dihitung dari jam lokal `completedAt`; best block/weekday tie-break sesuai SPEC.
- [x] Tiga aturan smart insight + teks Indonesia persis SPEC §3.6, dedupe, urutan stabil.

---

## Fase 2 — Frontend (Joni)

### FRONTEND-01 — Scaffold, router, auth
**Owner:** Joni · **Status:** DONE · **Depends on:** LOGIC-01 (kontrak sudah ada)

**Deliverable:** `index.html`, `src/main.jsx`, `src/App.jsx`, `src/styles/index.css`, komponen auth/layout.

**Acceptance Criteria:**
- [x] Vite + React + Tailwind boot; `HashRouter`; redirect `/` → `/dashboard` atau `/login` sesuai sesi.
- [x] `/login` dan `/register` berfungsi, loading/disabled, error server ditampilkan, link silang, redirect bila sudah login.
- [x] Layout global: navigasi dashboard/habits/insights/settings, responsif 360px+, indikator user, logout.
- [x] Route terproteksi: tanpa sesi diarahkan ke `/login`; setelah login kembali ke tujuan.
- [x] Tidak ada perhitungan bisnis di komponen; semua lewat `habitStore`/`dates`.

### FRONTEND-02 — Halaman Habits + form
**Owner:** Joni · **Status:** DONE · **Depends on:** LOGIC-02, FRONTEND-01

**Acceptance Criteria:**
- [x] `/habits` tab Aktif/Arsip, daftar habit, empty state + CTA.
- [x] Modal tambah/edit: nama (≤60, tolak kosong/spasi), target 1–7, rest day checkbox, reminder opsional; validasi target vs rest day real-time.
- [x] Error `fields` dipetakan ke input; submit disabled saat proses; modal bisa ditutup Escape/overlay, fokus awal masuk.
- [x] Aksi arsip/unarchive dan hapus permanen (konfirmasi) berfungsi dan UI langsung sinkron.
- [x] Setelah create/edit, data muncul di dashboard tanpa reload.

### FRONTEND-03 — Dashboard & one-tap check-in
**Owner:** Joni · **Status:** DONE · **Depends on:** LOGIC-04, LOGIC-05, FRONTEND-02

**Acceptance Criteria:**
- [x] Score minggu + delta, pemilih Hari Ini/Kemarin, status rest day, daftar habit dengan target/check-in mingguan.
- [x] Satu ketukan check-in langsung memperbarui UI (<500 ms persepsi), tombol terkunci selama proses; undo berfungsi.
- [x] Undo log ber-refleksi memunculkan modal konfirmasi sebelum `force`.
- [x] Prompt refleksi ringan pasca-check-in (note ≤500 + mood, opsi Lewati); tersimpan dan tampil kembali.
- [x] Banner reminder dismissible hanya untuk hari ini dan hilang setelah check-in; empty state dashboard ramah.
- [x] Pilihan Kemarin menampilkan log/undo untuk kemarin tanpa banner.

### FRONTEND-04 — Detail habit
**Owner:** Joni · **Status:** DONE · **Depends on:** LOGIC-05, FRONTEND-02

**Acceptance Criteria:**
- [x] `/habits/:id` menampilkan skor minggu/bulan, total check-in, reminder, kalender bulanan (rest day, hari ini, masa depan, check-in).
- [x] Daftar refleksi beserta tanggal; empty state bila belum ada.
- [x] Edit membuka form yang sama; arsip/unarchive; hapus permanen dengan modal peringatan lalu kembali ke `/habits`.
- [x] ID tidak valid/bukan milik user menampilkan not-found yang aman, bukan crash.

### FRONTEND-05 — Insights
**Owner:** Joni · **Status:** DONE · **Depends on:** LOGIC-06, FRONTEND-01

**Acceptance Criteria:**
- [x] Toggle Mingguan/Bulanan; score + delta; grafik batang aktivitas harian yang terbaca di mobile.
- [x] Ranking paling konsisten vs paling sering terlewat; empty state bila belum ada data.
- [x] Blok Productivity Patterns (pagi/siang/sore/malam + hari) dan Smart Insights; cold start menampilkan pesan unlock, bukan blok kosong.
- [x] Teks insight dirender apa adanya dari Logic (tidak dirakit ulang aturannya di UI).

### FRONTEND-06 — Settings & akun
**Owner:** Joni · **Status:** DONE · **Depends on:** LOGIC-01, FRONTEND-01

**Acceptance Criteria:**
- [x] `/settings`: edit nama, timezone (minimal Asia/Jakarta, Asia/Makassar, Asia/Jayapura), toggle reminder global.
- [x] Logout mengakhiri sesi dan kembali ke `/login`; data tetap ada saat login lagi.
- [x] Hapus akun meminta konfirmasi ulang, menghapus semua data, lalu redirect ke `/register` atau `/login`.
- [x] Perubahan timezone langsung memengaruhi “hari ini” di dashboard.

### FRONTEND-07 — Responsif, aksesibilitas, polish
**Owner:** Joni · **Status:** DONE · **Depends on:** FRONTEND-01…06

**Acceptance Criteria:**
- [x] Tidak ada overflow horizontal pada 360px; navigasi tetap usable di desktop dan mobile.
- [x] Semua kontrol punya label/aria; fokus terlihat; modal `role="dialog"` + Escape + fokus awal; kontras AA.
- [x] Toast/status memakai `aria-live`; error form terbaca screen reader.
- [x] Tidak ada teks ISO mentah; tanggal tampil `1 Des 2026`.
- [x] `npm run build` sukses.

---

## Fase 3 — QA (Luna, dijalankan setelah Logic + Frontend)

### QA-01 — Unit test modul Logic
**Owner:** Luna · **Status:** DONE · **Depends on:** LOGIC-01…06

**Acceptance Criteria:**
- [x] Test di `tests/**/*.test.js` memakai `vitest` + `jsdom`; reset storage tiap test.
- [x] Skenario normal: register/login, CRUD habit, check-in/undo, refleksi, reminder, dashboard.
- [x] Edge: nama kosong/spasi, target > 7-rest, duplikat check-in, H-2/future, double undo, undo ber-refleksi, data user lain, storage korup.
- [x] Rumus: prorata minggu pembuatan, cap 100%, duplikat dihitung sekali, monthly skip minggu kosong, timezone rollover, delta null.
- [x] Insights: cold start, 3 aturan teks, blok malam, tie-break, arsip dikecualikan.

### QA-02 — Review integrasi & E2E manual
**Owner:** Luna · **Status:** DONE · **Depends on:** FRONTEND-01…07

**Acceptance Criteria:**
- [x] Static review: tidak ada komponen yang menghitung ulang skor/tanggal bisnis; semua import sesuai SPEC.
- [x] E2E manual register → habit → check-in → undo → refleksi → insights → settings → logout/login.
- [x] Cek HP 360px dan desktop; tidak ada console error.
- [x] Bug ditulis dengan tag `[LOGIC]`/`[FRONTEND]` beserta langkah reproduksi.

### QA-03 — `docs/QA_REPORT.md`
**Owner:** Luna · **Status:** DONE · **Depends on:** QA-01, QA-02

**Acceptance Criteria:**
- [x] Status keseluruhan `PASS`/`BLOCKED`, hasil per tiket, daftar bug + severity + langkah reproduksi.
- [x] Catatan deviasi dari PRD (local-first/auth lokal) ditulis eksplisit.
- [x] Rekomendasi perbaikan ditugaskan ke tag agent yang tepat.

---

## Fase 4 — Perbaikan Bug Hasil Audit QA

Sumber: `docs/QA_REPORT.md` §6. Status rilis QA: **PASS**, dua temuan berikut non-blocking tetapi wajib diperbaiki sebelum polish.

### BUG-01 — `[FRONTEND]` Toast menutupi CTA dialog
**Owner:** Joni · **Status:** IN PROGRESS · **Severity:** Medium · **Depends on:** FRONTEND-07

**Acceptance Criteria:**
- [ ] Toast (container dan item) tidak pernah menerima klik di area footer/CTA dialog yang sedang terbuka.
- [ ] CTA “Buat habit” pada dialog kedua tetap bisa diklik dalam < 1 detik setelah habit pertama dibuat, tanpa menunggu toast hilang.
- [ ] Toast tetap terbaca, memiliki `aria-live`, dan tombol tutupnya tetap bisa diklik saat tidak menutupi dialog.
- [ ] Tidak ada perubahan pada `src/lib/**`; fix hanya di `src/components/**`/`src/App.*`/styles.
- [ ] `npm test` dan `npm run build` sukses; verifikasi browser create dua habit berurutan.

### BUG-02 — `[FRONTEND]` Toast sesi lama bertahan setelah pindah akun
**Owner:** Joni · **Status:** IN PROGRESS · **Severity:** Low · **Depends on:** BUG-01

**Acceptance Criteria:**
- [ ] Toast lama dibersihkan saat logout, login, register, dan delete account (transisi `sessionUserId`).
- [ ] Toast baru dari sesi berjalan tetap tampil normal dan tidak terhapus oleh re-render biasa.
- [ ] Tidak ada perubahan pada `src/lib/**`; verifikasi browser: hapus akun → login akun lain → toast lama tidak terlihat.
- [ ] `npm test` dan `npm run build` sukses.

### QA-04 — Retest perbaikan bug frontend
**Owner:** Luna · **Status:** TODO · **Depends on:** BUG-01, BUG-02

**Acceptance Criteria:**
- [ ] `git merge main` di worktree `wt-luna`; jalankan seluruh suite `npm test` dan `npm run build`.
- [ ] Retest BUG-01 (create dua habit berurutan < 5 detik) dan BUG-02 (hapus akun → login akun lain) di browser.
- [ ] Perbarui `docs/QA_REPORT.md`: status BUG-01/BUG-02 menjadi `FIXED`/`CLOSED`, hasil retest, dan verdict akhir.
- [ ] Commit hanya `docs/QA_REPORT.md` (dan test tambahan bila ada) di branch `test/qa`.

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
