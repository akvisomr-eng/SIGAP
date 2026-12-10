-- 20261210120000_volunteer_signup.sql
-- Form "Jadi Relawan" di website PUBLIK (root situs). Tabel insert-only untuk anon;
-- SELECT hanya untuk pengurus provinsi (core.is_provincial()). Tidak ada data pribadi
-- lain yang diekspos; WA dikumpulkan dengan persetujuan eksplisit di form.

create table if not exists public.volunteer_signup (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nama text not null check (char_length(nama) between 2 and 120),
  wa text not null check (char_length(wa) between 6 and 32),
  kota text check (kota is null or char_length(kota) <= 120),
  pesan text check (pesan is null or char_length(pesan) <= 1000),
  sumber text not null default 'website-publik'
);

alter table public.volunteer_signup enable row level security;

drop policy if exists volunteer_signup_insert_public on public.volunteer_signup;
create policy volunteer_signup_insert_public on public.volunteer_signup
  for insert to anon, authenticated with check (true);

drop policy if exists volunteer_signup_read_provincial on public.volunteer_signup;
create policy volunteer_signup_read_provincial on public.volunteer_signup
  for select to authenticated using (core.is_provincial());

revoke select, update, delete on public.volunteer_signup from anon;
grant insert on public.volunteer_signup to anon, authenticated;
grant select on public.volunteer_signup to authenticated;

-- Cabut default-privilege bawaan platform yang tidak dipakai (TRUNCATE tidak dijaga RLS!)
revoke truncate, references, trigger on public.volunteer_signup from anon, authenticated;
revoke update, delete on public.volunteer_signup from authenticated;
