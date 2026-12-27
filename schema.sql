-- DATABASE WEBSITE DKM MASJID JAMI AL-ISHLAH
-- Aman dijalankan ulang: kebijakan dihapus dahulu sebelum dibuat kembali.
-- Jalankan melalui Supabase Dashboard > SQL Editor sebagai pemilik proyek.

create extension if not exists pgcrypto;

create table if not exists public.dkm_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.dkm_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'PHBI',
  event_date date,
  event_time time,
  location text,
  description text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dkm_finance_transactions (
  id uuid primary key default gen_random_uuid(),
  book_type text not null check (book_type in ('kas','event')),
  event_id uuid references public.dkm_events(id) on delete cascade,
  transaction_type text not null check (transaction_type in ('income','expense')),
  transaction_date date not null default current_date,
  category text not null,
  description text not null,
  amount bigint not null check (amount > 0),
  note text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dkm_finance_event_required check (
    (book_type='kas' and event_id is null) or
    (book_type='event' and event_id is not null)
  )
);

create table if not exists public.dkm_budgets (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.dkm_events(id) on delete cascade,
  name text not null,
  volume text,
  planned_amount bigint not null default 0 check (planned_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dkm_gallery (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  album text,
  storage_path text not null,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dkm_site_settings (
  id boolean primary key default true check (id),
  donation_title text not null default 'Bersama memakmurkan dan membangun masjid',
  donation_description text,
  donation_account text,
  donation_recipient text,
  updated_at timestamptz not null default now()
);

-- Indeks untuk daftar agenda, laporan, dan relasi kegiatan.
create index if not exists dkm_events_public_date_idx on public.dkm_events (published, event_date);
create index if not exists dkm_finance_public_date_idx on public.dkm_finance_transactions (published, transaction_date desc);
create index if not exists dkm_finance_event_idx on public.dkm_finance_transactions (event_id);
create index if not exists dkm_budgets_event_idx on public.dkm_budgets (event_id);
create index if not exists dkm_gallery_public_created_idx on public.dkm_gallery (published, created_at desc);

insert into public.dkm_site_settings(id) values (true) on conflict (id) do nothing;

-- Admin-check memakai SECURITY DEFINER agar pembacaan tabel admin tidak memicu RLS recursion.
create or replace function public.is_dkm_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
set row_security = off
as $$
  select exists (
    select 1 from public.dkm_admins a
    where a.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_dkm_admin() from public;
grant execute on function public.is_dkm_admin() to anon, authenticated;

alter table public.dkm_admins enable row level security;
alter table public.dkm_events enable row level security;
alter table public.dkm_finance_transactions enable row level security;
alter table public.dkm_budgets enable row level security;
alter table public.dkm_gallery enable row level security;
alter table public.dkm_site_settings enable row level security;

-- Drop policy terlebih dahulu agar skrip bisa dijalankan ulang tanpa error "already exists".
drop policy if exists "admin read own membership" on public.dkm_admins;
drop policy if exists "public read published events" on public.dkm_events;
drop policy if exists "admin manage events" on public.dkm_events;
drop policy if exists "public read published finance" on public.dkm_finance_transactions;
drop policy if exists "admin manage finance" on public.dkm_finance_transactions;
drop policy if exists "public read budgets for published events" on public.dkm_budgets;
drop policy if exists "admin manage budgets" on public.dkm_budgets;
drop policy if exists "public read gallery" on public.dkm_gallery;
drop policy if exists "admin manage gallery" on public.dkm_gallery;
drop policy if exists "public read site settings" on public.dkm_site_settings;
drop policy if exists "admin update site settings" on public.dkm_site_settings;

create policy "admin read own membership"
on public.dkm_admins for select to authenticated
using (user_id = (select auth.uid()));

create policy "public read published events"
on public.dkm_events for select to anon, authenticated
using (published or (select public.is_dkm_admin()));
create policy "admin manage events"
on public.dkm_events for all to authenticated
using ((select public.is_dkm_admin())) with check ((select public.is_dkm_admin()));

create policy "public read published finance"
on public.dkm_finance_transactions for select to anon, authenticated
using (published or (select public.is_dkm_admin()));
create policy "admin manage finance"
on public.dkm_finance_transactions for all to authenticated
using ((select public.is_dkm_admin())) with check ((select public.is_dkm_admin()));

create policy "public read budgets for published events"
on public.dkm_budgets for select to anon, authenticated
using (
  exists (select 1 from public.dkm_events e where e.id=event_id and e.published)
  or (select public.is_dkm_admin())
);
create policy "admin manage budgets"
on public.dkm_budgets for all to authenticated
using ((select public.is_dkm_admin())) with check ((select public.is_dkm_admin()));

create policy "public read gallery"
on public.dkm_gallery for select to anon, authenticated
using (published or (select public.is_dkm_admin()));
create policy "admin manage gallery"
on public.dkm_gallery for all to authenticated
using ((select public.is_dkm_admin())) with check ((select public.is_dkm_admin()));

create policy "public read site settings"
on public.dkm_site_settings for select to anon, authenticated
using (true);
create policy "admin update site settings"
on public.dkm_site_settings for all to authenticated
using ((select public.is_dkm_admin())) with check ((select public.is_dkm_admin()));

grant select on public.dkm_events, public.dkm_finance_transactions, public.dkm_budgets,
  public.dkm_gallery, public.dkm_site_settings to anon, authenticated;
grant insert, update, delete on public.dkm_events, public.dkm_finance_transactions,
  public.dkm_budgets, public.dkm_gallery, public.dkm_site_settings to authenticated;
grant select on public.dkm_admins to authenticated;

-- Bucket foto: publik hanya dapat melihat gambar yang URL-nya ditampilkan website;
-- operasi upload, edit, dan hapus hanya untuk admin terdaftar.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('dkm-gallery','dkm-gallery',true,8388608,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=8388608,
  allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "public view DKM gallery files" on storage.objects;
drop policy if exists "admin upload DKM gallery files" on storage.objects;
drop policy if exists "admin update DKM gallery files" on storage.objects;
drop policy if exists "admin delete DKM gallery files" on storage.objects;
create policy "public view DKM gallery files" on storage.objects
for select to anon, authenticated using (bucket_id='dkm-gallery');
create policy "admin upload DKM gallery files" on storage.objects
for insert to authenticated with check (bucket_id='dkm-gallery' and (select public.is_dkm_admin()));
create policy "admin update DKM gallery files" on storage.objects
for update to authenticated using (bucket_id='dkm-gallery' and (select public.is_dkm_admin()))
with check (bucket_id='dkm-gallery' and (select public.is_dkm_admin()));
create policy "admin delete DKM gallery files" on storage.objects
for delete to authenticated using (bucket_id='dkm-gallery' and (select public.is_dkm_admin()));

-- AKTIVASI ADMIN (jalankan setelah akun Auth pemilik dibuat di Authentication > Users).
-- Pilih email admin final. Email login DKM saat ini disiapkan: dafaaprizal74@gmail.com.
-- Hapus tanda komentar pada blok di bawah dan jalankan SATU KALI setelah user Auth tersedia.
-- insert into public.dkm_admins(user_id,email)
-- select id,email from auth.users
-- where lower(email)=lower('dafaaprizal74@gmail.com')
-- on conflict (user_id) do update set email=excluded.email;
