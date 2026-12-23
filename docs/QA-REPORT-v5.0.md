# Laporan Final Quality Assurance — SKD CPNS 2026 v5.0

Tanggal audit: **22 Desember 2026**
Status platform: **Independen (bukan produk resmi BKN)**

## 1. Ringkasan Kapasitas Terverifikasi
- **50 paket Tryout CAT** × 110 soal = **5.500 soal** (komposisi 30 TWK + 35 TIU termasuk 6 Figural SVG + 45 TKP).
- **1.400 paket Latihan per Materi** (28 materi × 50 paket × 10 soal) = **14.000 soal**.
- **Total**: **1.450 paket / 19.500 soal unik / 1.800 aset SVG figural unik**.
- Distribusi subtes: TWK **4.000**, TIU **10.250**, TKP **5.250**.
- Distribusi kesulitan: Mudah **5.018**, Menengah **6.406**, Sulit **4.886**, HOTS **3.190**.

## 2. Pengujian yang Lulus (Terverifikasi Langsung)
| Pemeriksaan | Hasil |
| --- | --- |
| `validate-questions.js` (skema, jumlah paket, kunci, aset SVG) | **LULUS — 0 error** |
| `check-duplicates.js` (19.500 ID & teks+opsi) | **LULUS — 0 duplikasi ID, 0 duplikasi teks+opsi** |
| Tes otomatis (`npm test`) | **LULUS — 26/26 tes** |
| Komposisi & penomoran 50 paket Tryout | **LULUS — 50/50 tepat 30/35/45, durasi 100 mnt, no. 1–110** |
| Skema `passingGrade` JSON 50 Tryout | **LULUS — 50/50 seragam `{ umum: { TWK: 65, TIU: 80, TKP: 166 } }`** |
| Opsi ganda dalam 1 soal / TKP skor cacat / placeholder | **LULUS — 0 temuan** |
| Verifikasi hitung otomatis (`Berhitung` & `Perbandingan Operasi`) | **LULUS — 750/750 benar** |
| Audit 1.800 SVG Figural (`analogy` 600, `serial` 600, `matrix` 600) | **LULUS — 1.800/1.800 XML valid, `viewBox` ada, raw unik, geometri unik (abaikan warna), dan 5 opsi visual berbeda** |
| Sintaks blok skrip HTML mandiri (`simulasi-cat-skd-cpns-2026.html`) | **LULUS — Script 0 & 1 OK** |
| Verifikasi regulasi eksternal | **LULUS — KepmenPANRB 674/2026 (20 Nov 2026) & PermenPANRB 18/2026 (20 Nov 2026)** |

## 3. Temuan yang Gagal & Sudah Diperbaiki
1. **20 file `tryout-31..50.json`** sebelumnya memakai skema `passingGrade` datar → **diperbaiki** ke `{ umum: { TWK: 65, TIU: 80, TKP: 166 } }`.
2. **783 aset SVG Figural** bertabrakan secara geometri → **diperbaiki** (diregenerasi hingga **1.800/1.800** unik geometri tanpa warna).
3. **23 soal `figural-analogi`** memiliki dua opsi yang secara spesifikasi visual kembar → **diperbaiki** (kini **0/1.800** menyisakan opsi kembar).
4. **2.700 jawaban TKP ekspansi awal** sempat memakai field `weights` alih-alih `scores` → **diperbaiki** ke permutasi `[1,2,3,4,5]` pada field `scores`.

## 4. Belum Dapat Diverifikasi Sepenuhnya / Risiko Tersisa
- **Review manual manusia (SME)** per butir soal TWK/TKP: audit otomatis memastikan struktur, keunikan, bobot, tidak adanya placeholder, dan hitungan numerik, namun belum menggantikan telaah redaksional pakar ASN untuk setiap soal naratif.
- **Variasi soal ekspansi v4 (860 paket: Latihan P21–P50 & TO 31–50)**: disusun secara parametrik/templat skenario sehingga bebas duplikasi dan sahih secara struktur/hitungan, tetapi kekayaan konteks naratifnya lebih seragam dibanding 590 paket awal.
- **Uji visual lintas perangkat nyata (iOS Safari / Android Chrome / Screen Reader)**: responsivitas CSS dan sintaks JS terverifikasi statis, namun rendering visual langsung di perangkat fisik tetap disarankan.
- **Penyimpanan lokal (`localStorage`)**: autentikasi profil bersifat lokal di peramban (bukan otorisasi server terpusat). Pengguna disarankan rutin memakai fitur **Backup JSON**.
- **Ukuran HTML mandiri (~22,6 MB)**: pada ponsel berspesifikasi rendah, pemuatan awal HTML satu file dapat terasa lebih lambat dibanding menjalankan repositori modular lewat server lokal (`npm start`).
