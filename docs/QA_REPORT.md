# QA Report — Flexible Habit Tracker MVP

| Atribut | Detail |
| :--- | :--- |
| **Tanggal** | 1 Desember 2026 |
| **Branch** | `test/qa` (worktree `C:/Users/bocil/wt-luna`) |
| **Base commit** | `5de1faf` — `merge: integrate frontend implementation` |
| **Lingkup** | QA-01 s.d. QA-03; `src/**`, `docs/PRD.md`, `docs/SPEC.md`, `docs/TASKS.md` read-only |
| **Status keseluruhan** | **PASS** (1 bug Medium + 1 bug Low `[FRONTEND]`, tidak memblokir fitur Must-Have) |

## 1. Ringkasan Eksekusi

| Pemeriksaan | Hasil |
| :--- | :--- |
| `npm test` (Vitest + jsdom) | **PASS** — 9 file, **103 test** lulus, 0 gagal |
| `npm run build` (Vite) | **PASS** — 47 modul, bundle JS 371,82 kB (gzip 110,08 kB), CSS 42,58 kB (gzip 8,31 kB) |
| Static review integrasi | **PASS** — tidak ada perhitungan skor/streak di komponen; seluruh import sesuai SPEC §4 |
| E2E browser (dev server) | **PASS** — register → habit → check-in → undo → refleksi → insights → settings → logout/login |
| E2E tambahan | **PASS** — arsip/pulihkan, hapus akun, hapus akun kedua tanpa merusak akun pertama |
| Responsif 360 px | **PASS** — `scrollWidth = innerWidth = 360`, tanpa overflow horizontal |
| Console browser | **PASS** — 0 error/uncaught exception di desktop maupun 360 px |
| Bug `[LOGIC]` | 0 temuan |

**Status rilis: PASS.** Seluruh fitur Must-Have dan Nice-to-Have yang dijanjikan SPEC berfungsi. Satu bug Medium `[FRONTEND]` (toast menutupi CTA dialog) perlu diperbaiki sebelum polish rilis, tetapi tidak menyebabkan kehilangan data atau salah hitung.

## 2. Hasil per Tiket

| Tiket | Status | Bukti |
| :--- | :--- | :--- |
| **QA-01 — Unit test modul Logic** | **PASS** | 9 file di `tests/**/*.test.js`, 103 test, `localStorage` dibersihkan dan store di-reset tiap test; fake timer + `now` eksplisit membuat hasil deterministik. |
| **QA-02 — Review integrasi & E2E manual** | **PASS** | Static review seluruh `src/**`; E2E nyata pada Vite dev server + Chromium headless; 360 px dan desktop; console bersih. |
| **QA-03 — `docs/QA_REPORT.md`** | **PASS** | Dokumen ini memuat status, hasil per tiket, bug + severity + repro, dan catatan deviasi local-first. |

### Matriks perilaku yang diminta

| Perilaku | Status | Bukti test |
| :--- | :--- | :--- |
| Auth & isolasi user | PASS | `tests/auth-habits.test.js` — register/login/logout, email case-insensitive, sesi lama tidak rusak, user lain tidak bisa baca/ubah habit. |
| Validasi habit | PASS | `auth-habits.test.js` — nama 1–60, target 1–7, rest day unik 1–7 maks 6, invariant `target <= 7 - rest`, reminder `HH:MM`. |
| Prorata minggu pembuatan | PASS | `tests/scoring.test.js` — contoh SPEC §3.7 (Rabu target 5 → 5; Jumat target 5 → 3), minggu sebelum habit → `null`. |
| Cap 100 | PASS | `scoring.test.js` — 2 check-in pada target 1 tetap 100. |
| Dedupe check-in | PASS | `scoring.test.js` — log ganda tanggal sama dihitung sekali; `auth-habits`/`checkin` — `ALREADY_CHECKED_IN`. |
| H-1 / future | PASS | `tests/checkin-reflection.test.js` — kemarin diterima, H-2/future/format salah `INVALID_DATE`, sebelum habit dibuat `HABIT_NOT_STARTED`. |
| Undo refleksi + `force` | PASS | `checkin-reflection.test.js` — `REFLECTION_CONFIRM_REQUIRED` tanpa mutasi; `force: true` menghapus log + refleksi; undo kedua `NOT_CHECKED_IN`. |
| Reminder | PASS | `tests/reminder.test.js` — 6 syarat SPEC §3.5, urut jam lalu nama, hanya hari ini, timezone profil, tanpa sesi ditolak. |
| Dashboard & detail | PASS | `tests/dashboard-detail.test.js` — bentuk selector, skor/delta, kemarin tanpa reminder, filter arsip/belum mulai, kalender penuh, refleksi terbaru, `null` untuk habit asing. |
| Monthly skip minggu kosong | PASS | `scoring.test.js`/`insights.test.js` — minggu sebelum habit eligible dilewati, minggu mendatang tidak dihitung, minggu berjalan dihitung apa adanya. |
| Timezone | PASS | `tests/timezone.test.js` — rollover WIB/WIT, “hari ini”/kemarin, prorata berubah, `logDate` historis tidak ditulis ulang. |
| Cold start | PASS | `insights.test.js` — 4 check-in & profil baru: `productivity: null`, `smartInsights: []`; check-in ke-5 atau umur ≥7 hari membuka. |
| 3 smart insight | PASS | `insights.test.js` — `high_achievement`, `declining_trend`, `time_pattern` (pagi/siang/sore/malam/akhir pekan) dengan teks persis SPEC, urutan dan dedupe. |
| Arsip | PASS | `insights.test.js`/`dashboard-detail` — arsip hilang dari dashboard, skor, ranking, aktivitas, insight, reminder; histori tetap ada. |
| Storage korup | PASS | `tests/persistence.test.js` — JSON rusak/struktur salah → backup `habitTracker.v1.corrupt`, state kosong, tidak crash; reload modul memulihkan sesi. |

## 3. Test Otomatis

Perintah: `npm test` (Vitest 5.1.2, environment `jsdom`).

| File | Fokus | Jumlah |
| :--- | :--- | ---: |
| `tests/auth-habits.test.js` | Auth, profil, isolasi user, validasi & CRUD habit, arsip, hapus akun | 20 |
| `tests/checkin-reflection.test.js` | Check-in, H-1/future, duplikat, undo, refleksi, delete refleksi | 17 |
| `tests/dashboard-detail.test.js` | `getDashboard`, `getHabitDetail`, kalender, delta | 9 |
| `tests/dates.test.js` | Helper tanggal, minggu Senin–Minggu, `weeksOfMonth`, timezone | 10 |
| `tests/insights.test.js` | Cold start, ranking, aktivitas, pola, 3 aturan insight, arsip, bulanan | 12 |
| `tests/persistence.test.js` | Subscribe, transaksi gagal, `STORAGE_ERROR`, hydrate/reload, JSON korup, `resetStore` | 8 |
| `tests/reminder.test.js` | 6 syarat banner, urutan, dismiss scope, timezone | 6 |
| `tests/scoring.test.js` | Prorata, cap, dedupe, overall, monthly skip, delta | 16 |
| `tests/timezone.test.js` | Rollover hari, awal minggu, prorata, histori `logDate` | 5 |
| **Total** | | **103** |

Catatan metode:

- `tests/helpers.js` menyediakan `resetEnvironment()` yang mengaktifkan fake timer, menetapkan `now`, membersihkan `localStorage`, dan memanggil `resetStore()` pada setiap test.
- Skenario reload/korup memakai `vi.resetModules()` + dynamic import agar hidrasi lazy benar-benar diuji dari storage, bukan cache modul.
- Tidak ada test yang menulis ke storage production atau bergantung pada jam nyata.

## 4. Static Review Integrasi

**Hasil: PASS.** Tidak ditemukan perhitungan bisnis yang diduplikasi di UI.

- Semua komponen memanggil API publik `src/lib/habitStore.js` dan helper `src/lib/dates.js`; tidak ada import ke modul internal/non-ekspor.
- Tidak ada perhitungan skor mingguan/bulanan, prorata, delta, streak, atau blok waktu di komponen. Skor dan insight dirender apa adanya dari selector Logic.
- Aritmetika di komponen hanya presentasional: tinggi bar grafik, clamp 0–100 untuk cincin/bar progres, dan widget target form. Ini tidak mengubah nilai bisnis.
- `DashboardPage` memakai `startOfWeekKey`/`endOfWeekKey`/`todayKey`/`shiftDateKey` hanya untuk label periode dan pemilih Hari Ini/Kemarin, bukan untuk menghitung skor.
- `HabitFormModal` mencerminkan invariant `weeklyTarget <= 7 - restDays.length` untuk validasi real-time (wajib FRONTEND-02). Store tetap menjadi otoritas akhir dan menolak input tidak sah.
- Semua `Result` mutasi diperiksa `.ok` sebelum update UI/toast; `getHabitReminder` di form dibungkus `try` agar habit yang tidak valid tidak meruntuhkan modal.
- `npm run build` berhasil mentransformasi 47 modul, membuktikan seluruh kontrak import path valid.
- Tidak ada route yang menghitung tanggal bisnis sendiri; `format.js` hanya memformat tanggal dan menggeser bulan tampilan lewat `dates.js`.

## 5. E2E Nyata (Dev Server + Browser)

Lingkungan: Vite dev server `http://127.0.0.1:5197`, Chromium headless, `localStorage` nyata, viewport desktop 1280×900 dan mobile 360×800.

| Langkah | Hasil observasi |
| :--- | :--- |
| Buka `/` tanpa sesi | Redirect ke `#/login`; form email/password tampil. |
| Register akun baru | Otomatis login → `#/dashboard`; sapaan nama, skor 0%, empty state. |
| Buat habit “Baca 10 halaman” target 3 + reminder 07:00 | Modal dapat dibuka/ditutup (Escape), reminder tampil di kartu, data langsung muncul tanpa reload. |
| Banner reminder | Muncul karena jam lokal sudah melewati 07:00; hilang setelah check-in; muncul lagi setelah undo (dismiss belum dipencet). |
| Check-in | UI langsung “Tercatat”, skor 33,3%, counter 1/3. |
| Prompt refleksi | Terbuka otomatis; mood “Biasa saja” + catatan tersimpan dan tampil di kartu. |
| Undo log ber-refleksi | Dialog konfirmasi muncul; konfirmasi menghapus log + refleksi, skor kembali 0%. |
| Undo log tanpa refleksi | Langsung berhasil tanpa dialog; check-in ulang berhasil. |
| Insights cold start | Skor + grafik + ranking tampil; blok “Masih pemanasan” muncul; toggle Mingguan/Bulanan berfungsi. |
| 5 check-in | Dashboard 5/5; insights terbuka; “Paling sering: Sore · Selasa”; 5 `time_pattern` per habit; ranking maksimal 3. |
| Detail habit | Skor minggu/bulan, total check-in, reminder 07:00, kalender Desember dengan hari ini/masa depan, empty state refleksi. |
| Arsip/pulihkan | Tab Aktif 4 / Arsip 1; dashboard ikut 4 habit; pulihkan mengembalikan 5/5. |
| Settings | Ubah nama menjadi “Luna QA E2E”, timezone ke Asia/Makassar, simpan; label dashboard langsung “zona waktu Asia/Makassar”. |
| Logout → login | Logout kembali ke `#/login`; login mengembalikan ke route terakhir yang dilindungi (`#/settings`) sesuai aturan “kembali ke tujuan”; data 1 user/5 habit/5 log tetap ada. |
| Hapus akun | Akun disposable dihapus lewat dialog + frasa `HAPUS`; redirect ke `#/register`; `localStorage` hanya menyisakan akun QA; login ulang akun QA memulihkan 5/5 log. |
| 360 px | `innerWidth 360`, `scrollWidth 360` (tanpa overflow), sidebar desktop tersembunyi, bottom nav tampil, modal 359 px dengan footer terjangkau, `body overflow: hidden` saat modal. |
| Console | 0 error/uncaught exception di desktop dan mobile; hanya log debug Vite dan info React DevTools. |
| Format tanggal | Tidak ditemukan teks ISO mentah di dashboard, insights, detail, maupun settings; kalender memakai label seperti “1 Des 2026”. |

## 6. Bug & Temuan

### BUG-01 — `[FRONTEND]` Toast menutupi tombol aksi dialog (Medium)

- **Lokasi:** `src/components/Toasts.jsx` (container `z-[70]`, item `pointer-events-auto`) vs `src/components/Dialog.jsx` (panel `z-50`).
- **Dampak:** Klik pada CTA footer dialog dapat tertelan toast yang sedang tampil. Pada E2E, tombol “Buat habit” di dialog kedua tidak bisa diklik selama ±4,5 detik sampai toast hilang.
- **Reproduksi:**
  1. Buka `/habits` → **Tambah habit** → isi nama → **Buat habit**.
  2. Dalam < 4,5 detik, buka **Tambah habit** lagi dan isi nama.
  3. Klik **Buat habit**.
- **Aktual:** Klik diblokir lapisan toast (`click ... blocked: covered by <div.toast-item.pointer-events-auto>`). Tidak ada perubahan data.
- **Ekspektasi:** CTA dialog selalu dapat diklik; toast tidak boleh menutupi kontrol dialog.
- **Saran perbaikan (Joni):** turunkan z-index toast di bawah dialog, pindahkan posisi toast agar tidak menimpa footer (mis. kanan atas), atau jadikan area toast `pointer-events-none` kecuali tombol tutup. Tambahkan smoke E2E untuk create dua habit berurutan.
- **Severity:** Medium (transien, memblokir CTA, tanpa kehilangan data).

### BUG-02 — `[FRONTEND]` Toast sesi lama bertahan setelah pindah akun (Low)

- **Lokasi:** `src/components/Toasts.jsx` (state global tidak di-reset saat login/logout).
- **Dampak:** Setelah menghapus akun disposable lalu cepat login akun lain, toast “Akun dan seluruh datanya sudah dihapus.” masih terlihat di sesi akun baru hingga timer 4,5 detik habis.
- **Reproduksi:** Hapus akun → redirect `#/register` → langsung login akun lain → toast lama masih tampil.
- **Ekspektasi:** Toast milik sesi sebelumnya dibersihkan saat transisi auth.
- **Saran perbaikan (Joni):** reset daftar toast pada `logout`/login/`deleteAccount`, atau key `ToastProvider` berdasarkan `sessionUserId`.
- **Severity:** Low (transien, tidak mengubah data).

### Tidak ada bug `[LOGIC]`

Seluruh aturan SPEC §3.1–§3.7 yang diuji menghasilkan nilai yang diharapkan, termasuk prorata, cap 100, dedupe, monthly skip, timezone rollover, cold start, tiga aturan insight, arsip, dan cascade delete.

### Observasi (bukan bug)

- Skor bulanan dapat tampil “—” di awal bulan ketika Senin minggu berjalan masih berada di bulan sebelumnya. Ini konsekuensi langsung `weeksOfMonth` + aturan SPEC §3.2, bukan cacat implementasi.
- Setelah login, pengguna dikembalikan ke route terakhir yang dilindungi (contoh: `/settings`), sesuai SPEC FRONTEND-01 “kembali ke tujuan”.

## 7. Deviasi PRD — Local-First

Deviasi berikut sudah dinyatakan di SPEC §0 dan **bukan** temuan QA:

- Stack siklus ini **Vite + React 19 + Tailwind v4 (SPA)**, bukan Next.js App Router.
- Persistence memakai **`localStorage` key `habitTracker.v1`**, bukan Supabase Auth/PostgreSQL; tidak ada sinkronisasi cloud lintas perangkat.
- Auth lokal tanpa verifikasi email, reset password, OAuth, RLS, atau server. Password di-hash + salt, tetapi ini **bukan autentikasi produksi** dan tidak boleh dipakai untuk data nyata.
- Reminder hanya banner in-app; tidak ada push/email. Fitur di luar scope lain mengikuti SPEC §0.

## 8. Rekomendasi

| Prioritas | Pemilik | Tindakan |
| :--- | :--- | :--- |
| Medium | `[FRONTEND]` Joni | Perbaiki BUG-01: toast tidak boleh menutupi CTA dialog; tambahkan smoke test create berurutan. |
| Low | `[FRONTEND]` Joni | Perbaiki BUG-02: bersihkan toast saat transisi auth. |
| Info | PM / Asep | Catat batas local-first & keamanan auth demo pada materi rilis; cloud sync/RLS tetap di luar siklus ini. |
| Info | QA | Pertahankan suite `tests/**` sebagai regression gate; pertimbangkan E2E otomatis lintas halaman untuk bug layer/toast. |

## 9. Perintah & Artefak

```text
npm test
→ Test Files  9 passed (9)
→ Tests       103 passed (103)

npm run build
→ 47 modules transformed
→ dist/index.html 0.99 kB
→ dist/assets/index-*.css 42.58 kB (gzip 8.31 kB)
→ dist/assets/index-*.js 371.82 kB (gzip 110.08 kB)
→ built successfully
```

Lingkungan: Windows 10.0.26300 x64, Node v24.14.0, npm 11.19.1, Vitest 5.1.2, Vite 8.4.0, jsdom 31.0.1. `npm install` mengeluarkan peringatan `EBADENGINE` (paket meminta Node `^24.15.0`), namun test dan build berjalan sukses.
