# Changelog

## [5.1.0] - 2026-12-22
### Ditambahkan
- Integrasi **Cloud Sync Supabase** (PostgreSQL + Auth + RLS) tanpa dependensi eksternal berbasis `fetch`.
- Autentikasi akun lintas perangkat: **Email & Password** (masuk/daftar) dan **Magic Link (Tautan Ajaib)** beserta handler callback hash URL (`#access_token=...`).
- Skema database & kebijakan Row Level Security (`supabase/schema.sql`) untuk tabel `profiles`, `practice_sessions`, `active_exams`, dan `user_preferences`.
- Mesin sinkronisasi lokal-ke-cloud (`src/services/cloudSyncService.js`) dengan antrean offline (`localStorage`), penggabungan non-destruktif berdasarkan `session_id` (tidak menimpa percobaan lama), dan auto-flush saat koneksi kembali (`online`).
- Loader konfigurasi cloud (`src/config/cloudConfig.js`) + endpoint aman `GET /api/config` di `server.js` (hanya `SUPABASE_URL` & `SUPABASE_ANON_KEY` publik).
- Indikator status sinkronisasi interaktif pada `navbar.js` dan tab login dual-mode (**Akun Cloud** / **Profil Lokal**) pada `loginPage.js`.
- Panduan setup lengkap `docs/panduan-cloud-supabase.md` dan unit test `tests/cloud/cloud-sync.test.js` (total 31/31 test lulus).

# Changelog — SKD CPNS 2026

## [5.0.0] — 2026-12-22
- Final QA menyeluruh: memperbaiki **23 tabrakan opsi visual** pada `figural-analogi` hingga **1.800/1.800 SVG** memiliki 5 opsi visual berbeda, XML valid, `viewBox` valid, dan unik secara geometri (abaikan warna).
- Menambahkan metadata `verifiedAt` & sumber regulasi resmi di `src/config/regulation.js`.
- Menambahkan dokumentasi lengkap: `docs/QA-REPORT-v5.0.md`, `docs/arsitektur.md`, dan `docs/skema-data.md`.
- Verifikasi ekstraksi mandiri arsip ZIP (`npm run check` dari folder ekstraksi).

## [4.0.1] — 2026-12-22
- Menyeragamkan skema `passingGrade` pada 20 file `tryout-31..50.json` ke `{ umum: { TWK: 65, TIU: 80, TKP: 166 } }`.
- Meregenerasi **783 aset SVG figural** yang bertabrakan menjadi **1.800/1.800 unik secara geometri**.

## [4.0.0] — 2026-12-22
- Ekspansi bank soal menjadi **50 Tryout (5.500 soal)** dan **1.400 Latihan (28 materi × 50 paket = 14.000 soal)** → total **1.450 paket / 19.500 soal unik / 1.800 SVG figural**.
- Memperbaiki field bobot TKP `weights` → `scores` pada 2.700 jawaban ekspansi.

## [3.8.0] — 2026-12-22
- Default latihan kustom 5 soal, preset kartu **Easy (60 dtk) / Medium (50 dtk) / Hard (40 dtk)**, manual **10–300 dtk/soal**, deadline timestamp persisten, penguncian permanen soal habis waktu, dan Evaluasi Disiplin Waktu.

## [3.7.0] — 2026-12-22
- Fitur **Konfigurasi Latihan Soal (Custom Practice Session)** lintas subtes, 5 metode pengambilan soal, filter kesulitan, Mode Belajar/Evaluasi.

## [3.6.0] — 2026-12-22
- Status paket (`○`, `●`, `✓`, `↻`), filter/pencarian/pengurutan, retake tanpa batas, modal Riwayat Percobaan dengan sparkline SVG, perbandingan antarpercobaan, dan timer **10 menit** untuk Latihan.

## [3.5.0] — 2026-12-22
- Menambahkan 7 materi TIU baru (+1.400 soal), memasukkan 180 soal Figural SVG ke 30 Tryout, dan membersihkan 14 sisa header PDF di teks soal Tryout.

## [3.4.0] — 2026-12-22
- Membersihkan 1.063 noise PDF pada pembahasan, menulis ulang 1.566 pembahasan TWK, melengkapi 600 analisis atribut visual Figural dan 2.440 trik cepat TIU.
