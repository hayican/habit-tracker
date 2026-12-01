# Product Requirements Document (PRD): Flexible Habit Tracker MVP

| Atribut | Detail |
| :--- | :--- |
| **Versi Dokumen** | 1.0 (Final MVP — Post-Review) |
| **Platform** | Responsive Web App (Mobile & Desktop Browser) |
| **Target Timeline** | 4–6 Minggu |
| **Tim** | 4 Orang (1 PM, 1 Frontend, 1 Backend, 1 QA) |
| **Anggaran & Model Bisnis** | Rp0 (Gratis sepenuhnya / Proyek Portofolio Non-Komersial) |
| **Tech Stack** | Next.js (App Router), Tailwind CSS, Supabase (Auth & PostgreSQL), Vercel |

---

## 1. Latar Belakang & Tujuan Produk

### 1.1 Masalah Utama
Mayoritas aplikasi *habit tracker* terlalu berfokus pada angka *streak* harian. Ketika pengguna melewatkan satu hari karena kesibukan, *streak* kembali ke nol dan memicu rasa gagal (*all-or-nothing mindset*) yang membuat mereka berhenti memakai aplikasi. Selain itu, banyak aplikasi hanya berupa *checklist* pasif tanpa membantu pengguna memahami pola rutinitas mereka.

### 1.2 Visi & Value Proposition
> *"Membantu pengguna membangun kebiasaan yang konsisten melalui tracking, visualisasi perkembangan, dan evaluasi personal tanpa tekanan untuk selalu sempurna."*

**Tiga Pilar Produk:**
1. **Progress over Streak** — Mengukur perkembangan jangka panjang lewat persentase konsistensi, bukan hukuman *streak* putus.
2. **Flexible Habit Building** — Mendukung target berbasis frekuensi mingguan dan hari istirahat (*rest day*) tanpa penalti.
3. **Personalized Experience** — Menyajikan evaluasi berbasis data (*rule-based insights*) mengenai performa habit dan pola produktivitas.

---

## 2. Target Pengguna (User Personas)

### Persona 1: Raka (21) — Mahasiswa Tingkat Akhir & Aktivis Kampus
* **Konteks:** Jadwal tidak menentu (kuliah, skripsi, organisasi). Sering berpindah perangkat antara laptop dan HP.
* **Kendala:** Sering berhenti melacak kebiasaan karena *streak* putus saat minggu ujian atau acara kampus.
* **Kebutuhan:** Target fleksibel (misal 3x/minggu), hari istirahat tanpa penalti, dan *check-in* super cepat.

### Persona 2: Nadia (24) — *Fresh Graduate* / Pekerja Awal
* **Konteks:** Bekerja *hybrid* dan sedang *upskilling* di luar jam kerja, namun sering terdistraksi rasa lelah dan media sosial.
* **Kendala:** Bosan dengan *checklist* monoton; tidak tahu kapan jam belajar paling efektif atau habit mana yang paling sering gagal.
* **Kebutuhan:** Visualisasi progres bulanan, wawasan pola produktivitas, dan pengingat yang tidak menghakimi.

---

## 3. Metrik Keberhasilan (Success Metrics)

| Kategori | Metrik | Target MVP |
| :--- | :--- | :--- |
| **Akuisisi & Penggunaan** | Weekly Active Users (WAU) | Minimal **50 pengguna** aktif/minggu (melakukan minimal 1 *check-in*/minggu) |
| **Retensi** | 4-Week Retention Rate | Minimal **30%** pengguna tetap aktif pada minggu ke-4 |
| **Engagement** | Rata-rata Habit Check-in | Minimal **10 check-in** per pengguna per minggu |
| **Dampak Kebiasaan** | Habit Completion Rate | Minimal **60%** target mingguan terselesaikan |
| **Validasi Kualitatif** | Kepuasan Beta Testers | Umpan balik positif dari minimal **20 beta testers**, termasuk validasi berkurangnya tekanan akibat *streak* |

---

## 4. Ruang Lingkup & Prioritas Fitur

### 4.1 Wajib (Must-Have — Rilis Inti)
1. **Autentikasi & Sinkronisasi Cloud:** Register, Login, Logout, dan verifikasi email via Supabase Auth agar data sinkron lintas perangkat.
2. **Manajemen Habit Fleksibel:** CRUD habit dengan target frekuensi mingguan (1–7x), pengaturan *rest day*, serta opsi Arsipkan/Hapus.
3. **Dashboard & One-Tap Check-in:** Daftar habit harian dengan *check-in* satu ketukan, kemampuan batal (*undo*), dan *retroactive check-in* maksimal 1 hari ke belakang.
4. **Consistency Score (Mingguan & Bulanan):** Persentase konsistensi terukur sebagai pengganti *streak*.
5. **Basic Progress Insights:** Grafik aktivitas harian, perbandingan progres dengan minggu lalu, serta daftar habit paling konsisten dan paling sering terlewat.

### 4.2 Bagus Kalau Ada (Nice-to-Have — Jika Fitur Wajib Stabil)
* **Optional Daily Reflection:** Catatan singkat dan pilihan *mood* opsional pasca-*check-in*.
* **In-App Gentle Reminders:** *Banner* pengingat bernada netral saat membuka Dashboard (otomatis nonaktif di *rest day*).
* **Productivity Patterns & Smart Insights (Rule-Based):** Analisis hari/blok waktu paling produktif dan ringkasan teks evaluatif otomatis.

### 4.3 Nanti Dulu (Out-of-Scope MVP)
* Web Push Notification & Email Reminder.
* Analisis refleksi berbasis AI.
* Aplikasi Mobile Native (Android/iOS) & Offline Mode.
* Integrasi kalender eksternal (Google Calendar, dll.).
* Fitur sosial/komunitas, gamifikasi (poin, *badge*, avatar), *custom themes*, dan monetisasi.

---

## 5. User Stories

1. **Sebagai** mahasiswa yang sering berpindah antara laptop dan HP, **saya ingin** membuat akun dan login ke web app, **supaya** data kebiasaan saya tersimpan aman di *cloud* dan selalu tersinkronisasi.
2. **Sebagai** pengguna dengan jadwal dinamis, **saya ingin** mengatur target kebiasaan berdasarkan frekuensi mingguan, **supaya** saya bisa membangun rutinitas secara fleksibel tanpa tekanan target harian yang kaku.
3. **Sebagai** pengguna yang rentan merasa bersalah saat libur, **saya ingin** menentukan hari istirahat (*rest day*) untuk habit tertentu, **supaya** saya bisa beristirahat tanpa penalti.
4. **Sebagai** pengguna dengan aktivitas padat, **saya ingin** menandai habit selesai dengan satu ketukan (*one-tap check-in*), **supaya** pencatatan harian terasa cepat dan minim friksi.
5. **Sebagai** pengguna yang ingin mengevaluasi diri, **saya ingin** menambahkan catatan refleksi opsional setelah *check-in*, **supaya** saya bisa merekam kendala atau perasaan tanpa memperlambat proses pencatatan.
6. **Sebagai** pengguna yang mudah demotivasi akibat *streak* putus, **saya ingin** melihat persentase *Consistency Score* mingguan dan bulanan, **supaya** saya fokus pada progres jangka panjang.
7. **Sebagai** pengguna yang ingin memperbaiki rutinitas, **saya ingin** melihat *Progress Insights* (statistik, performa habit, dan waktu produktif), **supaya** saya memahami pola kebiasaan secara objektif.
8. **Sebagai** pengguna yang tidak suka diteror notifikasi, **saya ingin** melihat pengingat lembut di dalam aplikasi yang otomatis mati di *rest day*, **supaya** saya tetap ingat target tanpa merasa disalahkan.

---

## 6. Alur Pengguna & Spesifikasi Logika Bisnis

### 6.1 Alur Pengguna Utama (Happy Path)
1. **Autentikasi:** Buka web app → Register/Login → Sesi tersimpan di *cloud*.
2. **Onboarding / Buat Habit:** Jika kosong (*empty state*), klik **Tambah Habit** → Isi nama, target mingguan, *rest day*, dan opsional jam *reminder*.
3. **Dashboard Harian:** Lihat *Consistency Score* minggu berjalan, *banner* pengingat (jika relevan), status *rest day*, dan daftar habit hari ini.
4. **One-Tap Check-in:** Ketuk tombol selesai pada kartu habit → Status langsung terbarui (*optimistic UI*), skor konsistensi naik, *timestamp* tersimpan.
5. **Refleksi Opsional:** Muncul *toast/prompt* ringan untuk menambah catatan refleksi (dapat langsung dilewati).
6. **Evaluasi Insights:** Buka halaman `/insights` untuk meninjau tren mingguan/bulanan dan menyesuaikan target habit bila perlu.

### 6.2 Rumus & Aturan Logika Bisnis (Deterministic Rules)

* **Standar Minggu:** Senin (00:00) sampai Minggu (23:59) berdasarkan `profiles.timezone`.
* **Validasi Target & Rest Day:**
  * Jumlah `rest_days` maksimal 6 hari.
  * `weekly_target` bernilai 1 sampai `7 - jumlah rest_days`.
* **Rumus Consistency Score:**
  * *Target Efektif Minggu Pertama (Prorata):* `min(weekly_target, jumlah sisa hari dari tanggal pembuatan sampai Minggu)`.
  * *Weekly Habit Score:* `min(100, (jumlah check-in minggu ini / target efektif minggu ini) * 100)`.
  * *Overall Weekly Score:* Rata-rata *Weekly Habit Score* dari seluruh habit aktif (`is_archived = false`) pada minggu tersebut.
  * *Monthly Consistency Score:* Rata-rata *Overall Weekly Score* dari minggu-minggu yang tercakup pada bulan berjalan.
* **Check-in di Rest Day & Retroactive:**
  * Pengguna tetap boleh melakukan *check-in* di *rest day* (dihitung ke progres mingguan tanpa penalti jika dilewati).
  * Pengguna dapat melakukan *check-in* untuk **Hari Ini** atau **Kemarin** (maksimal H-1) untuk mengakomodasi aktivitas lewat tengah malam.
* **Pembatalan (Undo) & Double-Tap:**
  * Ketukan ulang membatalkan *check-in*. Jika sudah ada catatan `daily_reflections`, tampilkan dialog konfirmasi sebelum menghapus log beserta refleksinya.
  * Tombol *check-in* dinonaktifkan sementara selama *request* berjalan (*optimistic UI*) dan dilindungi *constraint* unik di database.
* **Blok Waktu *Productivity Patterns* (berdasarkan jam lokal `completed_at`):**
  * **Pagi:** 05:00 – 11:59 | **Siang:** 12:00 – 15:59 | **Sore:** 16:00 – 18:59 | **Malam:** 19:00 – 04:59.
* **Ambang Batas *Cold Start* Insights:**
  * *Productivity Patterns* dan *Smart Insights* baru ditampilkan setelah terkumpul minimal **5 total check-in** atau **7 hari penggunaan**.
* **Aturan *Smart Insights* (Rule-Based):**
  * *Pencapaian Tinggi:* Jika skor habit mingguan minimal 80% → *"Kamu berhasil menyelesaikan [X]% target [Nama Habit] minggu ini."*
  * *Penurunan Tren:* Jika skor habit turun minimal 20% dibandingkan minggu sebelumnya selama 2 minggu berturut-turut → *"Kebiasaan [Nama Habit] mengalami penurunan dalam dua minggu terakhir. Coba sesuaikan target mingguanmu."*
  * *Pola Waktu:* Jika minimal 60% *check-in* suatu habit terjadi di satu blok waktu/akhir pekan → *"Kamu paling konsisten menjalankan [Nama Habit] pada [blok waktu/akhir pekan]."*
* **Aturan *In-App Gentle Reminder*:**
  * Tampil sebagai *banner* yang dapat ditutup (*dismissible*) di `/dashboard` jika seluruh syarat terpenuhi: `profiles.reminders_enabled = true`, `habit_reminders.is_active = true`, jam lokal saat ini sudah melewati atau sama dengan `reminder_time`, habit belum *check-in* hari ini, dan hari ini bukan `rest_days`.

---

## 7. Daftar Halaman (Sitemap & Komponen UI)

| Route | Tujuan | Isi & Komponen Utama |
| :--- | :--- | :--- |
| `/login` & `/register` | Autentikasi akun | Form email & password, validasi input, pesan error ramah, tautan pindah halaman. |
| `/dashboard` | Pusat *check-in* harian | Ringkasan *Consistency Score* minggu ini, pemilih tanggal (Hari Ini / Kemarin), *banner In-App Reminder* (opsional), kartu habit dengan *one-tap check-in*, lencana netral *Rest Day*, dan *prompt* refleksi singkat pasca-*check-in*. |
| `/habits` | Manajemen daftar habit | Tab Aktif & Arsip, tombol **Tambah Habit**, modal form (nama maksimal 60 karakter, target mingguan, pilihan *rest day* dengan validasi otomatis, jam pengingat opsional). |
| `/habits/[id]` | Riwayat spesifik per habit | Persentase konsistensi habit, kalender riwayat *check-in* bulanan, daftar catatan refleksi, tombol Edit, Arsipkan, dan Hapus Permanen (dengan modal peringatan). |
| `/insights` | Evaluasi perkembangan | Filter Mingguan/Bulanan, kartu *Consistency Score* & delta minggu lalu, grafik batang aktivitas harian, peringkat habit paling konsisten vs sering terlewat, serta blok *Productivity Patterns* & *Smart Insights* (dengan *empty state* untuk pengguna baru). |
| `/settings` | Pengaturan akun & privasi | Profil pengguna, pengaturan zona waktu (`timezone`), sakelar global *In-App Reminder*, tombol Logout, dan tombol **Hapus Akun & Semua Data** (dengan konfirmasi ulang). |

---

## 8. Arsitektur Database (PostgreSQL / Supabase)

Autentikasi dikelola oleh `auth.users`. Seluruh tabel aplikasi berada pada skema `public` dengan **Row Level Security (RLS)** aktif.

### 8.1 Skema Tabel

1. **`profiles`** (1:1 dengan `auth.users`, dibuat otomatis via *database trigger* saat registrasi)
   * `id` (`uuid`, PK, FK ke `auth.users.id` ON DELETE CASCADE)
   * `full_name` (`text`)
   * `timezone` (`text`, NOT NULL, default `'Asia/Jakarta'`)
   * `reminders_enabled` (`boolean`, NOT NULL, default `true`)
   * `created_at` (`timestamptz`, default `now()`)

2. **`habits`** (1:N dari `profiles`)
   * `id` (`uuid`, PK, default `gen_random_uuid()`)
   * `user_id` (`uuid`, FK ke `profiles.id` ON DELETE CASCADE, NOT NULL)
   * `name` (`text`, NOT NULL, CHECK panjang 1–60 karakter)
   * `weekly_target` (`smallint`, NOT NULL, CHECK 1 sampai 7)
   * `rest_days` (`smallint[]`, NOT NULL, default `'{}'`, CHECK panjang array maksimal 6 dan `weekly_target` tidak melebihi `7 - cardinality(rest_days)`)
   * `is_archived` (`boolean`, NOT NULL, default `false`)
   * `created_at` (`timestamptz`, default `now()`)
   * `updated_at` (`timestamptz`, default `now()`)

3. **`habit_logs`** (1:N dari `habits`)
   * `id` (`uuid`, PK, default `gen_random_uuid()`)
   * `habit_id` (`uuid`, FK ke `habits.id` ON DELETE CASCADE, NOT NULL)
   * `user_id` (`uuid`, FK ke `profiles.id` ON DELETE CASCADE, NOT NULL)
   * `log_date` (`date`, NOT NULL — tanggal lokal pengguna)
   * `completed_at` (`timestamptz`, NOT NULL, default `now()`)
   * **Constraint:** `UNIQUE(habit_id, log_date)` — mencegah duplikasi *check-in* di hari yang sama.

4. **`daily_reflections`** *(Nice-to-Have)* (1:0..1 dari `habit_logs`)
   * `id` (`uuid`, PK, default `gen_random_uuid()`)
   * `habit_log_id` (`uuid`, FK ke `habit_logs.id` ON DELETE CASCADE, UNIQUE, NOT NULL)
   * `user_id` (`uuid`, FK ke `profiles.id` ON DELETE CASCADE, NOT NULL)
   * `note` (`text`, CHECK panjang maksimal 500 karakter)
   * `mood` (`text`, CHECK nilai `'energized'`, `'neutral'`, `'struggling'`, atau NULL)
   * `created_at` (`timestamptz`, default `now()`)

5. **`habit_reminders`** *(Nice-to-Have)* (1:0..1 dari `habits`)
   * `id` (`uuid`, PK, default `gen_random_uuid()`)
   * `habit_id` (`uuid`, FK ke `habits.id` ON DELETE CASCADE, UNIQUE, NOT NULL)
   * `user_id` (`uuid`, FK ke `profiles.id` ON DELETE CASCADE, NOT NULL)
   * `reminder_time` (`time`, NOT NULL)
   * `is_active` (`boolean`, NOT NULL, default `true`)

---

## 9. Persyaratan Non-Fungsional, Keamanan, & Privasi

* **Keamanan Akses (RLS):** Setiap tabel wajib memiliki kebijakan RLS `SELECT`, `INSERT`, `UPDATE`, `DELETE` dengan syarat `auth.uid() = user_id`. Pada tabel `habit_logs`, `daily_reflections`, dan `habit_reminders`, kebijakan `INSERT` juga harus memverifikasi bahwa `habit_id` induk dimiliki oleh `auth.uid()`.
* **Keamanan Klien & Input:** Validasi seluruh input menggunakan Zod sebelum dikirim ke Supabase; dilarang mengekspos `SUPABASE_SERVICE_ROLE_KEY` di lingkungan publik Next.js.
* **Privasi Pengguna:** Catatan refleksi bersifat privat, tidak dibagikan ke layanan eksternal, dan pengguna memiliki hak hapus penuh melalui fitur penghapusan akun (*cascading delete*).
* **Performa & Responsivitas:** Desain *mobile-first* (tampil rapi di layar mulai 360px hingga desktop), *one-tap check-in* harus terasa instan lewat *optimistic UI* dengan waktu respons target di bawah 500 ms.
* **Batas Kuota Gratis (Rp0):** Gunakan indeks database pada `(user_id, log_date)` di `habit_logs` agar query agregasi Insights tetap hemat komputasi pada *free tier* Supabase dan Vercel.

---

## 10. Rencana Pelaksanaan 6 Minggu (Tim 4 Orang)

| Minggu | Fokus Milestone | Pembagian Utama |
| :--- | :--- | :--- |
| **Minggu 1** | Fondasi & Autentikasi | **PM:** Finalisasi wireframe & backlog. **BE:** Setup Supabase, skema SQL, trigger profil, & RLS. **FE:** Setup Next.js, Tailwind, halaman `/login` & `/register`. **QA:** Rencana uji & skenario *edge case*. |
| **Minggu 2** | Manajemen Habit & Dashboard | **BE:** API/query CRUD `habits` + validasi target & *rest day*. **FE:** Halaman `/habits`, modal tambah/edit, & kerangka `/dashboard`. **QA:** Uji validasi form & keamanan RLS. |
| **Minggu 3** | One-Tap Check-in & Consistency Score | **BE:** Query `habit_logs`, *retroactive check-in*, & fungsi hitung *Consistency Score*. **FE:** Interaksi *one-tap check-in* (*optimistic UI*), *undo*, & halaman `/habits/[id]`. **QA:** Uji akurasi rumus prorata, *cap* 100%, & *double-tap*. |
| **Minggu 4** | Basic Insights & Pengaturan | **BE:** Query agregasi statistik mingguan/bulanan & fitur hapus akun. **FE:** Halaman `/insights` (grafik dasar) & `/settings`. **QA:** Uji *end-to-end* seluruh 5 fitur **Wajib**. |
| **Minggu 5** | Fitur *Nice-to-Have* & Polish | Jika fitur Wajib stabil: implementasi `daily_reflections`, *In-App Gentle Reminders*, serta *Productivity Patterns* & *Smart Insights*. **QA:** Uji regresi & responsivitas lintas perangkat (HP & laptop). |
| **Minggu 6** | Beta Testing & Rilis MVP | Deploy produksi di Vercel, distribusi ke minimal 20 *beta testers* (mahasiswa & *young adults*), kumpulkan *feedback* kualitatif, dan perbaiki *bug* prioritas tinggi. |