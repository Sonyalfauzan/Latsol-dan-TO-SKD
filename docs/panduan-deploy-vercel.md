# Panduan Deploy Vercel + Domain `alfznn.web.id` + Supabase

Repositori SKD CPNS 2026 v5.1 sudah siap di-*deploy* langsung ke **Vercel** menggunakan:
- **CDN statis Vercel** untuk `index.html`, `src/`, dan seluruh bank soal `content/` (JSON + SVG).
- **Vercel Serverless Function** `api/config.js` sebagai pengganti endpoint `/api/config` di `server.js`.
- **Supabase** untuk PostgreSQL, Email/Password Auth, Magic Link, dan Row Level Security (RLS).

## 1. Push ke GitHub

1. Buat repositori baru di GitHub (boleh *private*).
2. Unggah isi folder `SKD-CPNS-2026/` ke repositori tersebut.
3. Pastikan file `.env` dan `node_modules/` **tidak** ikut diunggah.

## 2. Import Proyek di Vercel

1. Masuk ke dashboard Vercel → **Add New → Project** → pilih repositori Anda.
2. Pada pengaturan build:
   - **Framework Preset:** `Other`
   - **Build Command:** kosongkan (tidak perlu build)
   - **Output Directory:** kosongkan (`.` / root)
3. Sebelum klik **Deploy**, buka **Environment Variables** dan tambahkan:
   - `SUPABASE_URL` = Project URL Supabase Anda (`https://xxxxx.supabase.co`)
   - `SUPABASE_ANON_KEY` = `anon` / public key Supabase Anda (**jangan** pakai `service_role` key!)
4. Klik **Deploy**.

## 3. Hubungkan Domain `alfznn.web.id`

1. Di Vercel proyek Anda, buka **Settings → Domains**.
2. Tambahkan salah satu (atau keduanya):
   - Domain utama: `alfznn.web.id` (tambahkan DNS record **A** sesuai nilai yang diminta Vercel di panel DNS registrar Anda), **atau**
   - Subdomain (disarankan jika domain utama dipakai hal lain): `skd.alfznn.web.id` atau `cat.alfznn.web.id` (tambahkan DNS **CNAME** ke target yang ditampilkan Vercel).
3. Tunggu status DNS terverifikasi; HTTPS/SSL diterbitkan otomatis oleh Vercel.

## 4. Atur Redirect URL di Supabase

1. Buka dashboard Supabase → **Authentication → URL Configuration**.
2. Isi sesuai domain yang dipilih:
   - **Site URL:** `https://skd.alfznn.web.id` (atau `https://alfznn.web.id` jika pakai domain utama)
   - **Redirect URLs:** tambahkan:
     - `https://skd.alfznn.web.id/**`
     - `https://alfznn.web.id/**`
     - `http://127.0.0.1:3000/**` (untuk pengembangan lokal)

## 5. Verifikasi Setelah Live

1. Buka `https://<domain-anda>/api/config` di browser — pastikan JSON menampilkan `supabaseUrl` dan `supabaseAnonKey` yang benar (bukan string kosong).
2. Buka halaman utama → tab **Akun Cloud** → status harus tertulis **Terhubung**.
3. Coba **Daftar Akun** atau **Kirim Magic Link**, lalu selesaikan 1 sesi latihan pendek dan cek apakah riwayat muncul di perangkat/browser lain saat login dengan akun yang sama.
