# NusaCloud Ops

Portal operasional multi-cabang untuk studi kasus PT Kopi Nusantara Jaya. Aplikasi menyediakan dashboard ringkasan, pengelolaan cabang, stok, penjualan, audit log, dan tampilan arsitektur cloud.

> **URL aplikasi:** tambahkan URL production Vercel di sini setelah deployment.

## Fitur

- **Dashboard:** ringkasan KPI, performa cabang, tren penjualan, dan peringatan stok minimum.
- **Cabang:** tambah, ubah, hapus, cari, dan filter data cabang. Pengelolaan ini tersedia untuk peran Admin Pusat di antarmuka.
- **Stok:** kelola inventaris per cabang, sesuaikan jumlah stok, dan ekspor laporan.
- **Penjualan:** kelola laporan harian, filter berdasarkan cabang dan tanggal, serta ekspor laporan.
- **Audit log:** tampilkan aktivitas login, perubahan data, dan ekspor.
- **Mode data:** gunakan data demo di browser tanpa konfigurasi, atau hubungkan aplikasi ke Supabase.
- **Ekspor:** unduh ringkasan dan laporan dalam format PDF atau Excel sesuai halaman.

## Teknologi

- React 18, TypeScript, Vite, dan Tailwind CSS
- Supabase PostgreSQL sebagai penyimpanan cloud opsional
- Recharts untuk grafik, jsPDF untuk PDF, dan SheetJS untuk Excel
- Vercel untuk hosting; konfigurasi rewrite dan security headers ada di `vercel.json`

## Menjalankan secara lokal

Persyaratan: Node.js dan npm.

```bash
npm install
npm run dev
```

Buka URL lokal yang ditampilkan Vite di terminal. Untuk memeriksa build production:

```bash
npm run build
npm run preview
```

## Konfigurasi Supabase

Tanpa environment variable Supabase, aplikasi memakai data demo yang disimpan di `localStorage` browser. Data ini hanya tersedia pada browser dan perangkat yang sama.

Untuk memakai Supabase:

1. Buat project di [Supabase](https://supabase.com).
2. Jalankan seluruh isi `supabase/schema.sql` melalui **SQL Editor** pada dashboard Supabase. Skrip membuat tabel, policy, dan data contoh.
3. Ambil **Project URL** dan **anon/public key** dari pengaturan API project.
4. Buat file `.env.local` di root project:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

5. Jalankan ulang server lokal. Saat deploy ke Vercel, atur kedua variabel tersebut di **Project Settings → Environment Variables**, lalu jalankan deployment baru.

Jangan pernah memasukkan `service_role` key atau kredensial rahasia ke variabel `VITE_*`; variabel dengan awalan tersebut disertakan dalam bundle browser.

## Deploy ke Vercel

1. Push repository ke GitHub dan import repository tersebut di [Vercel](https://vercel.com).
2. Pilih preset **Vite**. Build command adalah `npm run build`; output directory adalah `dist`.
3. Tambahkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` jika menggunakan Supabase. Keduanya tidak diperlukan untuk mode demo.
4. Deploy, kemudian buka URL production dari Vercel dan uji login demo, dashboard, navigasi, serta fungsi yang digunakan.
5. Jika memakai Supabase, verifikasi pembacaan dan perubahan data di project database yang benar.
6. Ganti URL placeholder di bagian atas README dengan URL production yang diberikan Vercel.

File `vercel.json` mengarahkan semua rute aplikasi ke `index.html` dan mengatur beberapa security headers.

#### ini link demo nya [nusacloud-ops](https://nusa-cloud-ops.vercel.app/)

## Akun demo

Halaman login menyediakan preset **Admin Pusat** dan **Kepala Cabang Kemang**. Pilih salah satu preset untuk mengisi kredensial demo. Kredensial demo tertanam di aplikasi untuk keperluan demonstrasi; jangan gunakan sebagai akun production.

## Catatan keamanan dan batasan

Proyek ini merupakan demo/prototipe akademik, bukan sistem siap menangani data operasional atau pribadi yang sensitif. Pemilihan peran membatasi tampilan dan aksi di antarmuka, tetapi bukan pengganti otorisasi server. Policy dalam `supabase/schema.sql` saat ini mengizinkan akses tabel secara luas, dan akun demo dikodekan pada aplikasi klien. Sebelum penggunaan production, terapkan autentikasi dan otorisasi server-side, policy RLS yang membatasi akses berdasarkan pengguna/cabang, serta pengelolaan kredensial yang aman.
