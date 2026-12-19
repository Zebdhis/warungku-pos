-- ============================================================
-- Skema Database WarungKu (Supabase Free Tier / PostgreSQL)
-- Opsi 1 (AMAN UNTUK 1 WARUNG, MULTI-HP): pakai Supabase Auth (login).
-- Semua HP yang login dengan akun warung yang sama akan berbagi data yang sama.
--
-- Cara pakai (project baru):
-- 1. Buka https://supabase.com -> buat project gratis
-- 2. Masuk ke menu "SQL Editor" -> "New query"
-- 3. Paste seluruh isi file ini lalu klik "Run"
-- 4. Buka Authentication -> Providers -> pastikan Email aktif
-- 5. (Disarankan) Authentication -> Settings -> matikan "Allow new users to sign up"
--    SETELAH akun warung pertama berhasil dibuat, agar orang lain tidak bisa daftar.
--
-- Jika sebelumnya sudah pernah menjalankan schema versi lama (policy terbuka/anon),
-- jalankan saja file ini lagi: policy lama akan diganti ke mode aman (wajib login).
-- ============================================================

create table if not exists public.warung_settings (
  id text primary key default 'default',
  shop_name text not null default 'Warung Berkah',
  address text default '',
  phone text default '',
  receipt_footer text default 'Terima kasih sudah berbelanja!',
  daily_target numeric not null default 500000,
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null default 'Gas & Lainnya',
  barcode text default '',
  unit text not null default 'pcs',
  buy_price numeric not null default 0,
  sell_price numeric not null default 0,
  stock numeric not null default 0,
  min_stock numeric not null default 5,
  updated_at timestamptz not null default now()
);

create table if not exists public.kasbon_customers (
  id text primary key,
  name text not null,
  phone text default '',
  address text default '',
  total_debt numeric not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id text primary key,
  invoice_no text not null,
  created_at timestamptz not null default now(),
  items jsonb not null default '[]'::jsonb,
  subtotal numeric not null default 0,
  discount numeric not null default 0,
  total numeric not null default 0,
  total_cost numeric not null default 0,
  profit numeric not null default 0,
  payment_method text not null default 'tunai',
  amount_paid numeric not null default 0,
  change numeric not null default 0,
  customer_id text,
  customer_name text,
  note text
);

create table if not exists public.kasbon_logs (
  id text primary key,
  customer_id text not null,
  type text not null check (type in ('utang', 'bayar')),
  amount numeric not null default 0,
  note text default '',
  created_at timestamptz not null default now(),
  transaction_id text
);

-- Aktifkan RLS
alter table public.warung_settings enable row level security;
alter table public.products enable row level security;
alter table public.kasbon_customers enable row level security;
alter table public.transactions enable row level security;
alter table public.kasbon_logs enable row level security;

-- Hapus policy lama (versi terbuka) jika ada
drop policy if exists "allow_all_warung_settings" on public.warung_settings;
drop policy if exists "allow_all_products" on public.products;
drop policy if exists "allow_all_kasbon_customers" on public.kasbon_customers;
drop policy if exists "allow_all_transactions" on public.transactions;
drop policy if exists "allow_all_kasbon_logs" on public.kasbon_logs;

-- Hapus policy versi aman sebelumnya (agar script ini idempotent)
drop policy if exists "warung_settings_auth_only" on public.warung_settings;
drop policy if exists "products_auth_only" on public.products;
drop policy if exists "kasbon_customers_auth_only" on public.kasbon_customers;
drop policy if exists "transactions_auth_only" on public.transactions;
drop policy if exists "kasbon_logs_auth_only" on public.kasbon_logs;

-- Policy aman: hanya user yang SUDAH LOGIN (authenticated) yang bisa akses.
-- Cocok untuk 1 warung yang memakai 1 akun Supabase Auth bersama di beberapa HP.
create policy "warung_settings_auth_only"
  on public.warung_settings for all
  to authenticated
  using (true)
  with check (true);

create policy "products_auth_only"
  on public.products for all
  to authenticated
  using (true)
  with check (true);

create policy "kasbon_customers_auth_only"
  on public.kasbon_customers for all
  to authenticated
  using (true)
  with check (true);

create policy "transactions_auth_only"
  on public.transactions for all
  to authenticated
  using (true)
  with check (true);

create policy "kasbon_logs_auth_only"
  on public.kasbon_logs for all
  to authenticated
  using (true)
  with check (true);

-- Hak akses API: hanya role authenticated (bukan anon/public terbuka).
grant usage on schema public to authenticated;
grant select, insert, update, delete on table
  public.warung_settings,
  public.products,
  public.kasbon_customers,
  public.transactions,
  public.kasbon_logs
to authenticated;

-- Cabut akses anon agar data tidak bisa dibaca/tulis tanpa login.
revoke all on table
  public.warung_settings,
  public.products,
  public.kasbon_customers,
  public.transactions,
  public.kasbon_logs
from anon;
