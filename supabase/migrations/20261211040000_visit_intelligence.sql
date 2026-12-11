-- ============================================================================
-- Modul Kunjungan & Rekrut (Visit Intelligence) — SIGAP 2029  [SUDAH DITERAPKAN ke DB live]
-- Diterapkan via connector Supabase sebagai migrasi: visit_intelligence_core,
-- visit_intelligence_rls, visit_intelligence_seed_caps (2026-12-11).
-- Catatan: ada juga migrasi "20261211040000_visit_intelligence" yang hanya membuat
-- lalu menjatuhkan tabel probe sementara (tanpa sisa efek).
-- ============================================================================

create or replace function field.is_in_scope(p_regency smallint, p_subdistrict integer, p_village integer)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from core.role_assignment ra
    where ra.user_id = auth.uid() and ra.revoked_at is null and (
      ra.role in ('super_admin','national_admin','province_coordinator','analyst','finance_officer','auditor')
      or (ra.scope_level = 'district' and ra.regency_id = p_regency)
      or (ra.scope_level = 'subdistrict' and ra.subdistrict_id = p_subdistrict)
      or (ra.scope_level = 'village' and ra.village_id = p_village)
      or (ra.scope_level = 'tps' and ra.regency_id = p_regency)
    )
  )
$$;

create or replace function field.is_verifier_in_scope(p_regency smallint, p_subdistrict integer, p_village integer)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from core.role_assignment ra
    where ra.user_id = auth.uid() and ra.revoked_at is null and (
      ra.role in ('super_admin','national_admin','province_coordinator')
      or (ra.role in ('district_coordinator','subdistrict_coordinator') and (
        (ra.scope_level = 'district' and ra.regency_id = p_regency)
        or (ra.scope_level = 'subdistrict' and ra.subdistrict_id = p_subdistrict)
        or (ra.scope_level = 'village' and ra.village_id = p_village)
      ))
    )
  )
$$;

create table if not exists field.prospect (
  id bigint generated always as identity primary key,
  full_name text not null,
  phone text,
  phone_norm text generated always as (nullif(regexp_replace(coalesce(phone,''), '[^0-9]', '', 'g'), '')) stored,
  dusun text, rt text, rw text,
  village_id integer references ref.village(id),
  subdistrict_id integer references ref.subdistrict(id),
  regency_id smallint references ref.regency(id),
  audience_type text not null default 'simpatisan' check (audience_type in ('calon_relawan','simpatisan','tokoh_agama','tokoh_adat','perangkat','komunitas','pemilih')),
  isu text,
  stance text not null default 'netral' check (stance in ('pro','netral','kontra','belum_tahu')),
  influence smallint not null default 1 check (influence between 1 and 5),
  ai_score smallint check (ai_score between 0 and 100),
  ai_tier text check (ai_tier in ('P1','P2','P3')),
  ai_reason text,
  ai_next_step text,
  ai_skill text,
  consent boolean not null default false,
  consent_method text,
  consent_at timestamptz,
  status text not null default 'baru' check (status in ('baru','followup1','followup2','rekrut','simpatisan','tidak','arsip')),
  assigned_to uuid,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists prospect_dedupe_idx on field.prospect (village_id, phone_norm) where phone_norm is not null;
create index if not exists prospect_regency_idx on field.prospect (regency_id, status);
create index if not exists prospect_subdistrict_idx on field.prospect (subdistrict_id, status);
create index if not exists prospect_assigned_idx on field.prospect (assigned_to);

create table if not exists field.prospect_visit (
  id bigint generated always as identity primary key,
  prospect_id bigint not null references field.prospect(id) on delete cascade,
  visited_at timestamptz not null default now(),
  visited_by uuid not null default auth.uid(),
  mode text not null default 'door_to_door' check (mode in ('door_to_door','community','warung','pasar','pengajian','musyawarah','telepon','lainnya')),
  summary text,
  objections text,
  ai_score smallint check (ai_score between 0 and 100),
  ai_tier text check (ai_tier in ('P1','P2','P3')),
  ai_reason text,
  ai_next_step text,
  audio_path text,
  photo_path text,
  gps_lat double precision,
  gps_lng double precision,
  gps_accuracy_m smallint,
  created_at timestamptz not null default now()
);
create index if not exists prospect_visit_prospect_idx on field.prospect_visit (prospect_id, visited_at desc);
create index if not exists prospect_visit_visited_idx on field.prospect_visit (visited_at desc);

create table if not exists field.visit_cost (
  id bigint generated always as identity primary key,
  prospect_visit_id bigint references field.prospect_visit(id) on delete cascade,
  category text not null check (category in ('konsumsi','transport','dokumentasi','lainnya')),
  amount numeric(12,2) not null check (amount >= 0),
  receipt_path text,
  receipt_hash text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  verified_by uuid,
  verified_at timestamptz,
  verify_note text,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists visit_cost_status_idx on field.visit_cost (status, created_at desc);
create index if not exists visit_cost_hash_idx on field.visit_cost (receipt_hash);

create table if not exists field.cost_cap (
  scope text not null check (scope in ('province','regency','subdistrict')),
  scope_id text not null,
  category text not null default '*',
  cap_amount numeric(12,2) not null check (cap_amount >= 0),
  note text,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (scope, scope_id, category)
);

create table if not exists field.volunteer_skill (
  profile_id uuid not null,
  skill text not null,
  level smallint not null default 3 check (level between 1 and 5),
  primary key (profile_id, skill)
);

alter table field.prospect enable row level security;
alter table field.prospect_visit enable row level security;
alter table field.visit_cost enable row level security;
alter table field.cost_cap enable row level security;
alter table field.volunteer_skill enable row level security;

-- RLS policies (dibuat di migrasi visit_intelligence_rls)
-- prospect_sel/ins/upd, pvisit_sel/ins, vcost_sel/ins/vcost_verify (hanya verifier berjenjang wilayah),
-- cap_sel (semua user login baca batas) + cap_admin (hanya super/national admin ubah cap),
-- skill_sel (semua baca) + skill_self_* (masing-masing kelola skill sendiri).
-- Seed cap: default province '35' 50.000 + 38 regency 50.000 (visit_intelligence_seed_caps).
