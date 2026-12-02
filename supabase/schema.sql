-- =====================================================================
-- NusaCloud Ops — PT Kopi Nusantara Jaya (Production Schema v2.0)
-- Supabase PostgreSQL Schema, RLS Policies, & Initial Seed Data
-- Jalankan seluruh skrip ini di Supabase Dashboard -> SQL Editor -> Run
-- =====================================================================

create extension if not exists "pgcrypto";

-- 1. Tabel Cabang (Branches)
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  city text not null,
  manager_name text not null,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

-- 2. Tabel Stok Bahan Baku & Produk (Inventory Items)
create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  sku text not null,
  name text not null,
  category text not null,
  stock integer not null default 0 check (stock >= 0),
  min_stock integer not null default 5 check (min_stock >= 0),
  unit text not null default 'pcs',
  updated_at timestamptz not null default now()
);

-- 3. Tabel Laporan Penjualan Harian (Sales Records)
create table if not exists public.sales_records (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  sale_date date not null,
  total_orders integer not null default 0 check (total_orders >= 0),
  total_revenue bigint not null default 0 check (total_revenue >= 0),
  notes text default '',
  created_at timestamptz not null default now()
);

-- 4. Tabel Audit Log Aktivitas Sistem (Compliance & Monitoring - Slide 10)
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  actor_role text not null,
  action text not null check (action in ('LOGIN', 'CREATE', 'UPDATE', 'DELETE', 'EXPORT', 'SYSTEM')),
  module text not null,
  details text not null,
  created_at timestamptz not null default now()
);

-- Aktifkan Row Level Security (RLS)
alter table public.branches enable row level security;
alter table public.inventory_items enable row level security;
alter table public.sales_records enable row level security;
alter table public.activity_logs enable row level security;

-- Kebijakan akses demo/prototype
drop policy if exists "Allow all access on branches" on public.branches;
create policy "Allow all access on branches" on public.branches
  for all using (true) with check (true);

drop policy if exists "Allow all access on inventory_items" on public.inventory_items;
create policy "Allow all access on inventory_items" on public.inventory_items
  for all using (true) with check (true);

drop policy if exists "Allow all access on sales_records" on public.sales_records;
create policy "Allow all access on sales_records" on public.sales_records
  for all using (true) with check (true);

drop policy if exists "Allow all access on activity_logs" on public.activity_logs;
create policy "Allow all access on activity_logs" on public.activity_logs
  for all using (true) with check (true);

-- =====================================================================
-- Seed Data Awal (aman dijalankan ulang tanpa duplikat)
-- =====================================================================
insert into public.branches (id, code, name, city, manager_name, status) values
  ('11111111-1111-4111-8111-111111111101', 'JKT-01', 'Nusantara Kemang', 'Jakarta Selatan', 'Raka Pratama', 'active'),
  ('11111111-1111-4111-8111-111111111102', 'JKT-02', 'Nusantara SCBD', 'Jakarta Pusat', 'Sinta Wijaya', 'active'),
  ('11111111-1111-4111-8111-111111111103', 'BDG-01', 'Nusantara Dago', 'Bandung', 'Dimas Nugraha', 'active'),
  ('11111111-1111-4111-8111-111111111104', 'SBY-01', 'Nusantara Gubeng', 'Surabaya', 'Nadia Putri', 'active')
on conflict (code) do nothing;

do $$
begin
  if not exists (select 1 from public.inventory_items) then
    insert into public.inventory_items (branch_id, sku, name, category, stock, min_stock, unit) values
      ('11111111-1111-4111-8111-111111111101', 'BJI-ARB-01', 'Biji Kopi Arabika Gayo', 'Bahan Baku', 18, 10, 'kg'),
      ('11111111-1111-4111-8111-111111111101', 'SUS-UHT-01', 'Susu UHT Full Cream', 'Bahan Baku', 6, 12, 'karton'),
      ('11111111-1111-4111-8111-111111111101', 'CUP-16Z-01', 'Cup Plastik 16oz + Lid', 'Packaging', 420, 200, 'pcs'),
      ('11111111-1111-4111-8111-111111111102', 'BJI-ARB-01', 'Biji Kopi Arabika Gayo', 'Bahan Baku', 4, 10, 'kg'),
      ('11111111-1111-4111-8111-111111111102', 'SYR-VNL-01', 'Sirup Vanilla Premium', 'Bahan Baku', 14, 6, 'botol'),
      ('11111111-1111-4111-8111-111111111102', 'GUL-ARN-01', 'Gula Aren Cair Organik', 'Bahan Baku', 22, 8, 'liter'),
      ('11111111-1111-4111-8111-111111111103', 'BJI-RBS-01', 'Biji Kopi Robusta Lampung', 'Bahan Baku', 15, 8, 'kg'),
      ('11111111-1111-4111-8111-111111111103', 'SUS-OAT-01', 'Oat Milk Barista Blend', 'Bahan Baku', 3, 8, 'karton'),
      ('11111111-1111-4111-8111-111111111104', 'CUP-12Z-01', 'Paper Cup Hot 12oz', 'Packaging', 110, 150, 'pcs'),
      ('11111111-1111-4111-8111-111111111104', 'BJI-ARB-01', 'Biji Kopi Arabika Gayo', 'Bahan Baku', 19, 10, 'kg');
  end if;

  if not exists (select 1 from public.sales_records) then
    insert into public.sales_records (branch_id, sale_date, total_orders, total_revenue, notes) values
      ('11111111-1111-4111-8111-111111111101', current_date - 6, 184, 7360000, 'Promo akhir pekan'),
      ('11111111-1111-4111-8111-111111111102', current_date - 6, 220, 9900000, 'Ramai jam makan siang'),
      ('11111111-1111-4111-8111-111111111103', current_date - 5, 145, 5365000, 'Operasional normal'),
      ('11111111-1111-4111-8111-111111111104', current_date - 5, 130, 4810000, 'Operasional normal'),
      ('11111111-1111-4111-8111-111111111101', current_date - 4, 172, 6880000, 'Order korporat pagi'),
      ('11111111-1111-4111-8111-111111111102', current_date - 3, 245, 11025000, 'Bundling kopi & pastry'),
      ('11111111-1111-4111-8111-111111111103', current_date - 3, 162, 5994000, 'Cuaca cerah, dine-in naik'),
      ('11111111-1111-4111-8111-111111111104', current_date - 2, 149, 5513000, 'Operasional normal'),
      ('11111111-1111-4111-8111-111111111101', current_date - 1, 205, 8405000, 'Penjualan stabil tinggi'),
      ('11111111-1111-4111-8111-111111111102', current_date - 1, 260, 11960000, 'Rekor harian minggu ini'),
      ('11111111-1111-4111-8111-111111111103', current_date, 178, 6764000, 'Update shift sore'),
      ('11111111-1111-4111-8111-111111111104', current_date, 156, 5928000, 'Update shift sore');
  end if;

  if not exists (select 1 from public.activity_logs) then
    insert into public.activity_logs (actor_email, actor_role, action, module, details) values
      ('admin@kopinusantara.co.id', 'Admin Pusat', 'SYSTEM', 'Cloud Infrastructure', 'Sinkronisasi awal database 4 cabang selesai'),
      ('sinta.scbd@kopinusantara.co.id', 'Kepala Cabang', 'CREATE', 'Penjualan', 'Input rekap penjualan harian Nusantara SCBD'),
      ('raka.kemang@kopinusantara.co.id', 'Kepala Cabang', 'UPDATE', 'Stok & Gudang', 'Penyesuaian stok Susu UHT Full Cream di Nusantara Kemang');
  end if;
end $$;
