# NusaCloud Ops — PT Kopi Nusantara Jaya (Final Cloud App)

Aplikasi web operasional multi-cabang berbasis Cloud Computing untuk tugas akhir mata kuliah **Cloud Computing**.  
Selaras 100% dengan proposal studi kasus **PT Kopi Nusantara Jaya**.

## Fitur Final
1. **IAM & RBAC (Role-Based Access Control)**
   - **Admin Pusat** (`admin@kopinusantara.co.id` / `nusacloud2026`): akses penuh seluruh cabang, master outlet, stok, penjualan, dan audit log.
   - **Kepala Cabang Kemang** (`kemang@kopinusantara.co.id` / `cabang123`): akses terbatas khusus cabang Kemang; master cabang bersifat read-only.
2. **Executive Cloud Dashboard** — 4 KPI Cards, *Top Performing Outlet*, 2 grafik Recharts (*Bar Chart* & *Area Chart*), alert stok kritis, ringkasan aktivitas terbaru, serta **Export Executive Summary PDF** & **Excel**.
3. **CRUD Cabang Outlet** — Tambah, edit, hapus, cari, dan filter status cabang (khusus Admin Pusat) dengan dialog konfirmasi dan validasi kode unik.
4. **CRUD Stok & Gudang** — Tambah, edit, hapus, tombol cepat `+/-` stok, tombol `+10 Restock` otomatis untuk stok kritis, serta Export PDF & Excel.
5. **CRUD Laporan Penjualan** — Input/edit/hapus omzet harian, kalkulasi otomatis rata-rata per order, filter cabang & rentang tanggal, serta Export PDF & Excel (`.xlsx`).
6. **Audit Log Aktivitas** — Mencatat setiap aksi `LOGIN`, `CREATE`, `UPDATE`, `DELETE`, dan `EXPORT` secara real-time.
7. **Dual-Mode Cloud**:
   - **Demo Cloud Mode**: langsung jalan tanpa setup database.
   - **Supabase Cloud Mode**: terhubung ke **Managed Cloud PostgreSQL (Supabase)**.

## Menjalankan di Lokal
```bash
npm install
npm run dev
```

## Deploy Live ke Cloud (Supabase + Vercel)
1. **Database Cloud (Supabase):**
   - Buat project gratis di [supabase.com](https://supabase.com).
   - Buka **SQL Editor**, lalu paste & jalankan seluruh isi `supabase/schema.sql`.
   - Salin `Project URL` dan `anon public key` dari **Project Settings → API**.
2. **Hosting & CDN (Vercel):**
   - Push folder project ini ke repository GitHub kamu.
   - Import repository di [vercel.com](https://vercel.com) (Framework Preset: **Vite**).
   - Tambahkan Environment Variables:
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_ANON_KEY`
   - Klik **Deploy** — aplikasi langsung live dengan HTTPS, CDN global, dan security headers (`vercel.json`).
