# SKD CPNS 2026 — Platform Latihan & Simulasi CAT

Platform latihan dan simulasi Seleksi Kompetensi Dasar (SKD) CPNS 2026 yang modular, dapat dijalankan secara lokal tanpa instalasi dependensi eksternal, dan memisahkan berkas soal dari kunci jawaban serta pembahasan.

> **Catatan penting:** Ini adalah platform belajar independen, **bukan produk resmi Badan Kepegawaian Negara (BKN)**. Struktur ujian, durasi, bobot skor, dan nilai ambang batas mengacu pada KepmenPANRB Nomor 674 Tahun 2026 (20 November 2026) dan PermenPANRB Nomor 18 Tahun 2026.

## Cakupan Bank Soal

| Mode | Cakupan | Jumlah Paket | Soal per Paket | Total Soal |
| --- | --- | ---: | ---: | ---: |
| Tryout SKD (CAT) | TWK 30 + TIU 35 + TKP 45 | 30 | 110 | 3.300 |
| Latihan TWK | 5 materi × 20 paket | 100 | 10 | 1.000 |
| Latihan TIU | 10 materi × 20 paket | 200 | 10 | 2.000 |
| Latihan TKP | 6 materi × 20 paket | 120 | 10 | 1.200 |
| **Total** | **21 materi + 30 simulasi** | **450** | — | **7.500** |

Seluruh **600 soal figural** (200 Figural Serial, 200 Figural Analogi, dan 200 Penalaran Matriks) dilengkapi aset visual SVG terpisah di `content/assets/figural/`.

## Fitur Utama

1. **Mode Tryout (Simulasi CAT)**
   - Timer hitung mundur real-time (100 menit standar, atau 130 menit untuk formasi disabilitas sensorik netra).
   - Navigasi bebas nomor soal, tombol Sebelumnya/Berikutnya, dan penanda ragu-ragu.
   - Indikator status: sudah dijawab, belum dijawab, dan ditandai.
   - Penyimpanan progres otomatis ke `localStorage` agar jawaban tidak hilang saat halaman dimuat ulang.
   - Kunci jawaban, pembahasan, dan skor disembunyikan selama ujian berlangsung; evaluasi lengkap tampil setelah ujian diakhiri.
   - Dukungan pemilihan kategori formasi (Umum, Cum Laude/Diaspora, Disabilitas/Putra-Putri Papua).

2. **Mode Latihan per Materi (Tanpa Batas Waktu)**
   - 21 materi sesuai pembagian TWK, TIU, dan TKP.
   - 20 paket progresif untuk setiap materi (Mudah → Menengah → Sulit → HOTS).
   - Dua mekanisme: **Mode Belajar** (pembahasan muncul seketika setelah memilih jawaban) dan **Mode Evaluasi** (skor dan pembahasan muncul setelah seluruh soal selesai).

3. **Pemisahan Soal dan Pembahasan**
   - Soal tampilan peserta berada di `content/tryout/` dan `content/latihan/`.
   - Kunci jawaban, bobot TKP, pembahasan utama, penjelasan per opsi, serta strategi berada di `content/answers/`.

## Menjalankan Aplikasi

Pastikan Node.js versi **18 atau lebih baru** sudah terpasang. Tidak diperlukan `npm install` karena aplikasi dan skrip validasi hanya memakai modul bawaan Node.js dan ES Modules browser.

```bash
# 1. Jalankan server lokal
npm start

# 2. Buka di browser
http://127.0.0.1:3000
```

Alternatif tanpa Node.js:

```bash
python3 -m http.server 3000
```

## Validasi Data dan Pengujian

```bash
# Validasi skema soal, pemisahan kunci jawaban, bobot TKP, dan aset SVG
npm run validate

# Periksa duplikasi ID dan kemiripan teks soal di seluruh 7.500 butir
npm run check-duplicates

# Bangun ulang manifes content/index.json dari berkas di disk
npm run build-index

# Jalankan unit test dan integration test
npm test

# Jalankan seluruh pemeriksaan sekaligus
npm run check
```

## Struktur Direktori

```text
SKD-CPNS-2026/
├── README.md
├── CHANGELOG.md
├── LICENSE.md
├── package.json
├── server.js
├── index.html
├── .env.example
├── docs/
│   ├── panduan-penggunaan.md
│   ├── spesifikasi-skd-2026.md
│   ├── metodologi-penilaian.md
│   └── sumber-regulasi.md
├── content/
│   ├── index.json
│   ├── assets/figural/          # 600 aset SVG figural
│   ├── tryout/                  # tryout-01.json .. tryout-30.json
│   ├── latihan/                 # 21 materi × 20 paket (420 file)
│   └── answers/                 # Kunci & pembahasan terpisah (450 file)
├── src/
│   ├── config/
│   ├── utils/
│   ├── services/
│   ├── hooks/
│   ├── features/
│   │   ├── examination/
│   │   ├── practice/
│   │   ├── scoring/
│   │   ├── analytics/
│   │   └── question-review/
│   ├── components/
│   ├── pages/
│   ├── styles/
│   └── main.js
├── tests/
│   ├── question-validation/
│   ├── scoring/
│   ├── timer/
│   └── integration/
└── scripts/
    ├── validate-questions.js
    ├── check-duplicates.js
    └── build-content-index.js
```

## Dokumentasi Lanjutan

- [Panduan Penggunaan](./docs/panduan-penggunaan.md)
- [Spesifikasi SKD CPNS 2026](./docs/spesifikasi-skd-2026.md)
- [Metodologi Penilaian](./docs/metodologi-penilaian.md)
- [Sumber Regulasi dan Referensi](./docs/sumber-regulasi.md)
