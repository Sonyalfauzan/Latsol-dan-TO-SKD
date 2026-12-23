# Metodologi Penilaian

## 1. Perhitungan Skor Subtes

- **TWK & TIU:** setiap jawaban yang sesuai `answerIndex` memperoleh **+5 poin**. Jawaban salah atau tidak dijawab memperoleh **0 poin**.
- **TKP:** tidak ada jawaban yang benar-benar bernilai nol jika dipilih. Setiap opsi (A–E) memiliki bobot unik dari rentang `{1, 2, 3, 4, 5}` yang disimpan pada array `scores` di berkas kunci jawaban. Soal yang tidak dijawab memperoleh **0 poin**.
- **Total SKD:** `total = skorTWK + skorTIU + skorTKP` (rentang `0–550`).

## 2. Evaluasi Status Kelulusan

Evaluasi mengikuti kategori formasi yang dipilih peserta sebelum ujian dimulai:

- **Umum:** lulus jika dan hanya jika `TWK >= 65`, `TIU >= 80`, dan `TKP >= 166`.
- **Cum Laude / Diaspora:** lulus jika dan hanya jika `TIU >= 85` dan `total >= 311`.
- **Disabilitas / Putra-Putri Papua:** lulus jika dan hanya jika `TIU >= 60` dan `total >= 286`.

## 3. Ketentuan Peringkat Lanjut SKB

Mengacu pada PermenPANRB Nomor 18 Tahun 2026:
- Peserta yang berhak mengikuti SKB paling banyak **3× jumlah kebutuhan jabatan**, diurutkan dari peringkat tertinggi peserta yang memenuhi ambang batas.
- Jika terdapat nilai total yang sama (*tie-breaker*), urutan prioritas penentuan adalah: **TKP → TIU → TWK**.
- Bobot nilai akhir seleksi CPNS: **SKD 40%** dan **SKB 60%**.

## 4. Pemisahan Data Jawaban

Saat mode tryout atau evaluasi berlangsung, modul antarmuka hanya memuat berkas dari `content/tryout/` atau `content/latihan/`. Berkas kunci jawaban dari `content/answers/` baru diunduh dan dievaluasi ketika peserta mengonfirmasi selesai ujian, timer habis, atau ketika peserta memilih opsi pada **Mode Belajar**.
