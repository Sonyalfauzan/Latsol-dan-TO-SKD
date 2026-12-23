# Arsitektur Platform — SKD CPNS 2026 v5.0

- **`content/`**: bank soal modular terpisah dari kunci jawaban.
  - `tryout/tryout-01.json` .. `tryout-50.json` (50 × 110 = 5.500 soal).
  - `latihan/<twk|tiu|tkp>/<slug>/paket-01..50.json` (28 × 50 × 10 = 14.000 soal).
  - `answers/` — cermin struktur `content/` berisi kunci, bobot TKP `scores`, pembahasan, `optionExplanations`, dan `tip`.
  - `assets/figural/` — 1.800 aset SVG mandiri (`analogy`, `serial`, `matrix`).
  - `index.json` — manifes otomatis dari `npm run build-index`.
- **`src/config/`**: konstanta aplikasi (`constants.js`) dan regulasi SKD (`regulation.js` lengkap dengan tanggal verifikasi).
- **`src/services/`**:
  - `authService.js` — profil peserta lokal (`localStorage`).
  - `historyService.js` — penyimpanan sesi terpisah tanpa menimpa percobaan lama + Backup/Restore JSON.
  - `packageStatusService.js` — status paket (`○`, `●`, `✓`, `↻`), filter/search/sort, ringkasan unik vs total percobaan, perbandingan retake.
  - `customPracticeService.js` — konfigurasi latihan kustom (1–50 soal, preset Easy 60 / Medium 50 / Hard 40 / Manual 10–300 dtk, deadline timestamp, evaluasi profil kecepatan).
- **`src/features/analytics/`**: perhitungan KPI Dashboard, tren Tryout, heatmap 28 materi, dugaan pola kesalahan, prediksi kesiapan, rencana belajar 5 hari, dan gamifikasi.
- **`src/pages/`**: halaman modular (`dashboardPage.js`, `tryoutPage.js`, `latihanPage.js`, `examPage.js`, `resultPage.js`, `plannerPage.js`, `statistikPage.js`, `loginPage.js`).
- **`scripts/` & `tests/`**: validasi otomatis (`validate-questions.js`, `check-duplicates.js`, `build-content-index.js`) dan 26 tes unit/integrasi Node test runner.
