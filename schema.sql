-- Skema baru DKM Masjid Jami Al-Ishlah.
-- Jalankan hanya pada project Supabase BARU yang memang disiapkan untuk website baru.
-- Jangan jalankan pada database produksi lama tanpa backup dan pemeriksaan.
create extension if not exists pgcrypto;
create table if not exists public.dkm_admins (
 user_id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null,
 role text not null default 'bendahara' check (role in ('super_admin','ketua_dkm','bendahara','sekretaris','viewer')),
 is_active boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.dkm_transactions (
 id uuid primary key default gen_random_uuid(),
 book_code text not null check (book_code in ('kas_umum','isra_miraj','maulid','10_muharam','lainnya')),
 transaction_date date not null,
 kind text not null check (kind in ('masuk','keluar')),
 amount numeric(14,2) not null check (amount > 0),
 person text,
 description text not null,
 receipt_url text,
 is_published boolean not null default false,
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create table if not exists public.dkm_events (
 id uuid primary key default gen_random_uuid(), title text not null, description text,
 event_date timestamptz, location text, is_published boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.dkm_budgets (
 id uuid primary key default gen_random_uuid(), book_code text not null check (book_code in ('kas_umum','isra_miraj','maulid','10_muharam','lainnya')),
 title text not null, planned_amount numeric(14,2) not null default 0 check (planned_amount >= 0), notes text,
 created_at timestamptz not null default now()
);
create or replace function public.dkm_is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.dkm_admins a where a.user_id=auth.uid() and a.is_active=true); $$;
alter table public.dkm_admins enable row level security;
alter table public.dkm_transactions enable row level security;
alter table public.dkm_events enable row level security;
alter table public.dkm_budgets enable row level security;
drop policy if exists "admins read own admin row" on public.dkm_admins;
create policy "admins read own admin row" on public.dkm_admins for select to authenticated using (user_id=auth.uid() or public.dkm_is_admin());
drop policy if exists "public read published transactions" on public.dkm_transactions;
create policy "public read published transactions" on public.dkm_transactions for select to anon,authenticated using (is_published=true);
drop policy if exists "admins manage transactions" on public.dkm_transactions;
create policy "admins manage transactions" on public.dkm_transactions for all to authenticated using (public.dkm_is_admin()) with check (public.dkm_is_admin());
drop policy if exists "public read published events" on public.dkm_events;
create policy "public read published events" on public.dkm_events for select to anon,authenticated using (is_published=true);
drop policy if exists "admins manage events" on public.dkm_events;
create policy "admins manage events" on public.dkm_events for all to authenticated using (public.dkm_is_admin()) with check (public.dkm_is_admin());
drop policy if exists "admins manage budgets" on public.dkm_budgets;
create policy "admins manage budgets" on public.dkm_budgets for all to authenticated using (public.dkm_is_admin()) with check (public.dkm_is_admin());
-- Buat user admin melalui Supabase Authentication, lalu daftarkan UUID-nya secara manual:
-- insert into public.dkm_admins(user_id,full_name,role,is_active) values ('UUID_AUTH_USER','Nama Pengurus','super_admin',true);
