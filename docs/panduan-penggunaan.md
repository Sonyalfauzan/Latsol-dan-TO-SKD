# Panduan Penggunaan

## 1. Menjalankan Secara Lokal

Ekstrak arsip `SKD-CPNS-2026.zip`, lalu buka terminal di dalam folder hasil ekstraksi:

```bash
cd SKD-CPNS-2026
npm start
```

Buka browser dan akses `http://127.0.0.1:3000`. Aplikasi membaca berkas JSON dan SVG menggunakan `fetch()`, sehingga harus dibuka lewat server HTTP lokal (bukan langsung mengeklik `index.html` dengan protokol `file://`).

## 2. Mode Tryout (Simulasi CAT)

1. Buka menu **Tryout SKD**.
2. Pilih **Kategori Formasi** (Umum, Cum Laude/Diaspora, atau Disabilitas/Putra-Putri Papua) serta durasi (100 menit standar atau 130 menit disabilitas sensorik netra).
3. Pilih salah satu dari **30 paket tryout**, lalu klik **Mulai Ujian**.
4. Timer berjalan saat tombol mulai ditekan. Anda dapat:
   - Berpindah bebas melalui panel nomor soal (1–110).
   - Menggunakan tombol **Sebelumnya** dan **Berikutnya**.
   - Menandai soal dengan **Tandai Ragu-Ragu**.
   - Menutup tab sementara; jawaban yang sudah dipilih tersimpan di `localStorage` dan dapat dilanjutkan kembali.
5. Klik **Akhiri Ujian** dan konfirmasi. Ujian juga otomatis berakhir ketika timer mencapai `00:00`.
6. Halaman hasil menampilkan skor per subtes, status passing grade, rincian benar/salah/kosong, analisis kelemahan, rekomendasi materi, dan pembahasan lengkap tiap soal.

## 3. Mode Latihan per Materi

1. Buka menu **Latihan Materi**.
2. Pilih subtes (**TWK**, **TIU**, atau **TKP**), lalu pilih salah satu dari 21 materi.
3. Pilih **Mode Belajar** (langsung melihat pembahasan setelah menjawab) atau **Mode Evaluasi** (pembahasan tampil setelah ke-10 soal selesai).
4. Pilih paket 1–20 sesuai progres kesulitan:
   - Paket 1–4: Mudah
   - Paket 5–9: Menengah
   - Paket 10–15: Sulit
   - Paket 16–20: HOTS

## 4. Riwayat dan Statistik

Menu **Statistik** merangkum riwayat tryout dan latihan yang tersimpan di browser Anda, termasuk tren skor total, rata-rata per subtes, serta materi yang paling sering membutuhkan penguatan. Data hanya disimpan di browser lokal pengguna dan dapat dihapus kapan saja melalui tombol **Reset Riwayat**.
