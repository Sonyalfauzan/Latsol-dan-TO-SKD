# Panduan Setup Cloud Sync Supabase (SKD CPNS 2026 v5.1)

Platform SKD CPNS 2026 v5.1 mendukung **penyimpanan cloud & sinkronisasi lintas perangkat** menggunakan **Supabase (PostgreSQL + Auth + Row Level Security)** dengan **Email & Password** serta **Magic Link (Tautan Ajaib)** tanpa dependensi `npm` tambahan.

Mode **Lokal (Offline)** tetap berjalan normal bila Supabase belum dikonfigurasi.

## 1. Buat Proyek Supabase

1. Masuk ke dashboard Supabase dan buat proyek baru.
2. Catat dua nilai publik dari **Project Settings → API**:
   - **Project URL** (`https://xxxxx.supabase.co`)
   - **anon / public key** (`eyJhbGci...`)

> **Penting:** JANGAN pernah memasukkan `service_role` key ke `.env` frontend, `localStorage`, atau repositori publik.

## 2. Jalankan Skema Database & RLS

1. Buka **SQL Editor** di proyek Supabase Anda.
2. Salin seluruh isi berkas `supabase/schema.sql`, lalu jalankan (*Run*).
3. Skrip tersebut akan membuat 4 tabel terproteksi **Row Level Security (RLS)** sehingga setiap pengguna hanya dapat membaca/menulis datanya sendiri (`auth.uid()`):
   - `public.profiles` — profil peserta, target instansi, kategori ambang batas, target sesi/minggu.
   - `public.practice_sessions` — riwayat pengerjaan dengan `session_id` unik (percobaan lama tidak pernah tertimpa).
   - `public.active_exams` — snapshot sesi yang sedang berjalan untuk dilanjutkan di perangkat lain.
   - `public.user_preferences` — preferensi tema terang/gelap dan pengaturan pengguna.

## 3. Atur Autentikasi & Redirect URL

1. Buka **Authentication → Providers → Email**.
2. Pastikan **Email** aktif (mendukung Email & Password sekaligus OTP/Magic Link).
3. Buka **Authentication → URL Configuration**, lalu tambahkan alamat aplikasi Anda ke **Redirect URLs**, misalnya:
   - `http://127.0.0.1:3000/`
   - `http://localhost:3000/`
   - Domain *hosting* Anda (jika di-*deploy* ke web).

## 4. Hubungkan ke Aplikasi

Pilih salah satu cara berikut:

### Opsi A — Melalui file `.env` server lokal (`npm start`)
Salin `.env.example` menjadi `.env`, lalu isi:

```env
PORT=3000
HOST=127.0.0.1
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOi...
```

Jalankan `npm start`. `server.js` akan menyediakan endpoint aman `GET /api/config` yang hanya mengembalikan kedua nilai publik tersebut.

### Opsi B — Langsung dari halaman Login (hosting statis)
Di tab **Akun Cloud**, buka bagian **Pengaturan Koneksi Supabase (Opsional)**, masukkan Project URL dan Anon Key, lalu klik **Simpan Konfigurasi Cloud**.

## 5. Cara Kerja Sinkronisasi

- **Local-First & Antrean Offline:** setiap sesi yang selesai tetap disimpan langsung di `localStorage` dan dimasukkan ke antrean sinkronisasi (`skd_cpns_2026_sync_queue_v1`). Saat koneksi kembali (`online`) atau Anda menekan ikon status sinkronisasi di *navbar*, antrean diunggah otomatis.
- **Migrasi Awal Aman:** saat pertama kali masuk ke Akun Cloud di perangkat yang sudah punya riwayat lokal, aplikasi menggabungkan riwayat lokal + cloud berdasarkan `session_id` tanpa menghapus percobaan lama.
- **Konflik:** jika `session_id` sama ada di lokal dan cloud, rekaman dengan `updatedAt` / `completedAt` terbaru yang dipertahankan.
- **Backup JSON:** fitur ekspor/impor Backup JSON tetap tersedia sebagai cadangan tambahan.
