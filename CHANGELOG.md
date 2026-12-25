## [5.7.2] - 2026-12-25
- Memperbaiki bug timer diam pada mode **Latihan Materi** dan **Latihan Kustom** di `src/main.js` (sebelumnya `createCountdownTimer` hanya dijalankan ketika `state.mode === 'tryout'`, kini aktif di seluruh mode berdurasi).

## [5.7.1] - 2026-12-25
- Menghapus **41 frasa sisa pengantar PDF** (`cocokkan di bagian pembahasan setelah soal 15.`, `bagian pembahasan setelah soal 15.`, dll.) di seluruh `19.500` soal (Tryout + Latihan).

## [5.7.0] - 2026-12-25
- Menajamkan seluruh **1.400 paket latihan (`14.000` soal)**: `2.500` TWK (eliminasi opsi A–E & pasangan baku/tidak baku KBBI), `2.505` TIU yang sebelumnya masih generik (mempertahankan `5.995` pembahasan hitung/logika TIU yang sudah tajam), dan `3.000` TKP (urutan penuh `5 → 4 → 3 → 2 → 1` beserta teks asli opsi).
- Verifikasi global lintas **seluruh 19.500 soal (`50` Tryout + `1.400` Latihan)**: **`0` kolom kosong**, **`0` `fastTrick` generik**, **`0` `commonTrap` generik**, dan seluruh `19.500` butir berstatus `curated`.

## [5.6.0] - 2026-12-24
- Menajamkan seluruh sisa **TO-11 s.d. TO-50 (`4.400` soal)**: TWK (`1.200`), TIU numerik/verbal yang masih umum, dan TKP (`1.800` soal lengkap urutan `5 → 4 → 3 → 2 → 1` beserta teks asli opsi).
- Verifikasi global lintas **seluruh 50 Tryout (`5.500` soal)**: **`0` `fastTrick` generik** dan **`0` `commonTrap` generik** tersisa. Seluruh `11` catatan pembulatan persen pada TO-11..29 tetap dipertahankan.

## [5.5.3] - 2026-12-24
- Menajamkan **400 pembahasan TKP pada `TO-02` s.d. `TO-10`** (mempertahankan 5 kurasi manual `TO02-TKP-005`, `035`, `TO03-TKP-017`, `TO04-TKP-005`, `035`). Seluruh **1.100 soal `TO-01` s.d. `TO-10` (TWK + TIU/Figural + TKP)** kini memiliki pembahasan 3 lapis tajam dan terstruktur per opsi.

## [5.5.2] - 2026-12-24
- Menajamkan **45 pembahasan TIU yang masih berpola umum pada `TO-02` s.d. `TO-10`** (soal hitung `A×B+C`, `(A÷B)+C`, `A²−B²`, persen, rasio, perbandingan berbalik nilai, diskon, jarak `v×t`, silogisme, analogi kata, dan memperlemah argumen) — kini **`0` prompt generik** tersisa di seluruh `315` soal TIU/Figural `TO-02` s.d. `TO-10`.

## [5.5.1] - 2026-12-24
- Menajamkan **270 pembahasan TWK (`TO-02` s.d. `TO-10`)**: `0` `fastTrick` generik dan `0` `commonTrap` generik tersisa; seluruh `fastTrick`, `deepExplanation` (eliminasi opsi A–E), dan `commonTrap` kini merujuk langsung pada kata kunci, pasangan baku/tidak baku KBBI, dan pengecoh spesifik tiap butir soal.

## [5.5.0] - 2026-12-24
- Menyelesaikan verifikasi dan status `curated` untuk **Tryout 50 (`110/110`)** — seluruh **50 Tryout (`5.500/5.500` soal)** kini berstatus `curated` dengan `0` error validasi dan `0` duplikasi.

## [5.4.0] - 2026-12-24
- Menyelesaikan kurasi dan verifikasi Tryout 01 s.d. Tryout 49 (`5.390/5.500` soal berstatus `curated`; TO-50 tetap `item-analyzed`/`item-computed`).
- Koreksi kunci & bobot TKP nyata pada narasi unik TO-01 s.d. TO-04 (6 butir):
  - `TO01-TKP-017` (`[3,4,1,2,5]` → `[4,3,5,1,2]`, kunci `C`)
  - `TO02-TKP-005` (`[3,4,2,5,1]` → `[2,3,1,5,4]`)
  - `TO02-TKP-035` (`[2,5,1,4,3]` → `[3,4,1,2,5]`, kunci `E`)
  - `TO03-TKP-017` (`[5,1,4,3,2]` → `[3,1,2,5,4]`, kunci `D`)
  - `TO04-TKP-005` (`[2,3,1,4,5]` → `[2,1,4,3,5]`)
  - `TO04-TKP-035` (`[5,1,2,3,4]` → `[2,4,3,5,1]`, kunci `D`)
- Verifikasi otomatis TO-05 s.d. TO-49 (`194/194` soal hitung numerik TIU cocok, `2.025/2.025` invarian bobot TKP `[1..5]` valid, seluruh 3 lapis pembahasan terisi penuh).

# Changelog

## [5.3.0] - 2026-12-24
### Audit & Penyempurnaan 50 Tryout Penuh
- **Tryout 01 (`110/110 curated`):** seluruh soal TIU/Figural (35), TWK Bahasa Indonesia (30), dan TKP (45) dikurasi mendalam per butir, termasuk perbaikan anomali bobot `TO01-TKP-017` (Sofia) dari `[3,4,1,2,5]` (`E`) menjadi `[4,3,5,1,2]` (`C`).
- **Tryout 02–50 (`5.390 soal`):** diaudit penuh terhadap kunci matematika (`a²−b²`, `(a÷b)+c`, `v×t`, `P vs Q`) → **0 mismatch matematika**; bobot TKP → **0 anomali**; **11 soal persentase desimal** (`TO11-TIU-022`, `TO15-TIU-015`, `TO16-TIU-029`, `TO17-TIU-015`, `TO18-TIU-015`, `TO20-TIU-015`, `TO20-TIU-029`, `TO21-TIU-015`, `TO22-TIU-022`, `TO25-TIU-029`, `TO29-TIU-022`) diberi catatan pembulatan eksak di `deepExplanation`.

## [5.2.3] - 2026-12-24
### Selesai 100%
- Seluruh **19.500 / 19.500 soal (1.450 paket)** kini memiliki `fastTrick`, `deepExplanation`, dan `commonTrap` spesifik per butir (**0 kosong, 0 `structured` tersisa**):
  - `curated`: **8** soal kurasi manual penuh (`TO01-TIU-001..006`, `009..010`).
  - `item-computed`: **2.448** soal TIU dihitung langsung dari angka asli tiap soal.
  - `item-analyzed`: **17.044** soal (termasuk seluruh TKP, TWK, Figural, Kecukupan Data, Memperkuat/Melemahkan Argumen, Silogisme, Penalaran Analitis, dan sisa numerik/verbal).
- `vercel.json` dan `.vercelignore` disertakan langsung dengan `framework: null` dan `outputDirectory: "."` agar siap *deploy* ke Vercel tanpa error.

## [5.2.2] - 2026-12-24
### Ditingkatkan
- Perluasan analisis spesifik per butir menjadi **14.751 / 19.500 soal (75,6%)**:
  - `curated`: **8** soal kurasi manual penuh (`TO01-TIU-001..006`, `009..010`).
  - `item-computed`: **2.448** soal TIU dihitung langsung dari angka asli (selisih kuadrat `a²−b²`, pola `Deret Angka`, faktor `Perbandingan Kuantitatif` & `Perbandingan Operasi`, `Diskon`, `Persentase`, `Estimasi`, `Kehematan Paket Tabel`, `Deret Tabel`, `Penalaran Induktif`, `Jarak`, dan `Berbalik Nilai Orang×Hari`).
  - `item-analyzed`: **12.295** soal (seluruh 5.250 TKP, 4.000 TWK, 1.800 Figural, Silogisme, dan Penalaran Analitis) membedah opsi kunci/bobot 5 vs 4/aturan transformasi spesifik tiap butir.
  - `structured`: **4.749** soal tersisa (24,4%) tetap memiliki 3 blok terstruktur berbasis subtes/materi + `explanation` asli.

## [5.2.0] - 2026-12-24
### Ditambahkan
- Pembahasan berlapis (**⚡ Trik Cepat**, **🧠 Pembahasan Mendalam**, **⚠️ Jebakan Umum**) diterapkan ke seluruh **1.450 paket / 19.500 soal**:
  - **8 soal** (`TO01-TIU-001` s.d. `006`, `009` s.d. `010`) dikurasi mendalam per butir (`reviewTier: "curated"`).
  - **19.492 soal** diperkaya terstruktur dari subtes/materi + data asli tiap soal (`explanation`, `optionExplanations`, kunci jawaban, dan peringkat bobot TKP) (`reviewTier: "structured"`).
- Pembaruan `src/features/question-review/reviewRenderer.js` (mendukung `viewMode: 'all' | 'fast' | 'deep'`) dan gaya CSS terang/gelap pada `src/styles/main.css`.
- Perbaikan deploy Vercel: `src/utils/formatters.js` mengekspor `formatDateTime` & `formatDuration`, serta `vercel.json` di-set `framework: null`, `outputDirectory: "."` dan `.vercelignore` siap pakai.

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
