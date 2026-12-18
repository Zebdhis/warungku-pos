-- ============================================================
-- Skema Database WarungKu (Supabase Free Tier / PostgreSQL)
-- Cara pakai:
-- 1. Buka https://supabase.com -> buat project gratis
-- 2. Masuk ke menu "SQL Editor" -> "New query"
-- 3. Paste seluruh isi file ini lalu klik "Run"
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

-- Aktifkan RLS & izinkan akses via anon key untuk pemakaian pribadi warung.
-- CATATAN KEAMANAN: Jika nanti aplikasi ingin dipakai umum / banyak pemilik warung berbeda,
-- tambahkan kolom user_id dan aktifkan Supabase Auth (login).
alter table public.warung_settings enable row level security;
alter table public.products enable row level security;
alter table public.kasbon_customers enable row level security;
alter table public.transactions enable row level security;
alter table public.kasbon_logs enable row level security;

drop policy if exists "allow_all_warung_settings" on public.warung_settings;
create policy "allow_all_warung_settings" on public.warung_settings for all using (true) with check (true);

drop policy if exists "allow_all_products" on public.products;
create policy "allow_all_products" on public.products for all using (true) with check (true);

drop policy if exists "allow_all_kasbon_customers" on public.kasbon_customers;
create policy "allow_all_kasbon_customers" on public.kasbon_customers for all using (true) with check (true);

drop policy if exists "allow_all_transactions" on public.transactions;
create policy "allow_all_transactions" on public.transactions for all using (true) with check (true);

drop policy if exists "allow_all_kasbon_logs" on public.kasbon_logs;
create policy "allow_all_kasbon_logs" on public.kasbon_logs for all using (true) with check (true);
