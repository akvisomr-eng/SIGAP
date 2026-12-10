-- SIGAP 2029 — Super Admin Provinsi (DPW Jatim)
-- Migrasi 0009: DPT per TPS tahun 2029 + insiden/anomali lapangan (ditangani multi-agent AI)

-- =====================================================================
-- 1) ref.dpt_tps — DPT per TPS untuk pemilu 2029 (baseline 2024; ganti saat DPT KPU 2029 terbit)
-- =====================================================================
create table if not exists ref.dpt_tps (
  id bigint generated always as identity primary key,
  election_id smallint not null default 2 references ref.election(id),
  tps_id integer not null references ref.tps(id) on delete cascade,
  dpt_laki integer not null default 0 check (dpt_laki >= 0),
  dpt_perempuan integer not null default 0 check (dpt_perempuan >= 0),
  dpt_total integer generated always as (dpt_laki + dpt_perempuan) stored,
  source text not null default 'import_kpu' check (source in ('import_kpu', 'coklit', 'manual')),
  import_batch text,
  imported_at timestamptz not null default now(),
  notes text,
  unique (election_id, tps_id)
);

alter table ref.dpt_tps enable row level security;
drop policy if exists dpt_tps_read on ref.dpt_tps;
create policy dpt_tps_read on ref.dpt_tps for select using (true);
drop policy if exists dpt_tps_insert on ref.dpt_tps;
create policy dpt_tps_insert on ref.dpt_tps for insert with check (true);
drop policy if exists dpt_tps_update on ref.dpt_tps;
create policy dpt_tps_update on ref.dpt_tps for update using (true);
drop policy if exists dpt_tps_delete on ref.dpt_tps;
create policy dpt_tps_delete on ref.dpt_tps for delete using (true);
grant select, insert, update, delete on ref.dpt_tps to anon, authenticated;

-- Contoh: 2 TPS contoh MJ4 sudah ada di ref.tps (910001/910002)
insert into ref.dpt_tps (election_id, tps_id, dpt_laki, dpt_perempuan, source, import_batch, notes)
values
  (2, 910001, 208, 202, 'import_kpu', 'CONTOH-2024', 'Contoh awal — ganti dengan DPT resmi KPU 2029'),
  (2, 910002, 191, 189, 'import_kpu', 'CONTOH-2024', 'Contoh awal — ganti dengan DPT resmi KPU 2029')
on conflict (election_id, tps_id) do nothing;

-- =====================================================================
-- 2) ops.incident — insiden / anomali / indikasi lapangan + brief AI
-- =====================================================================
create table if not exists ops.incident (
  id bigint generated always as identity primary key,
  reported_by_name text not null,
  regency_id smallint references ref.regency(id),
  village text,
  electoral_area_id integer references ref.electoral_area(id),
  category text not null check (category in (
    'money_politics', 'intimidasi_saksi', 'kampanye_hitam', 'sara', 'perusakan_apk',
    'dokumen_c1_tidak_cocok', 'penggelembungan_suara', 'netralitas_asn', 'netralitas_kades',
    'kotak_suara_rusak', 'logistik_kurang', 'lainnya'
  )),
  severity text not null default 'sedang' check (severity in ('info', 'sedang', 'tinggi', 'kritis')),
  description text not null,
  ai_brief text,
  ai_actions jsonb,
  status text not null default 'baru' check (status in ('baru', 'ditangani', 'eskalasi_bawaslu', 'selesai', 'ditolak')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

alter table ops.incident enable row level security;
drop policy if exists incident_read on ops.incident;
create policy incident_read on ops.incident for select using (true);
drop policy if exists incident_insert on ops.incident;
create policy incident_insert on ops.incident for insert with check (true);
drop policy if exists incident_update on ops.incident;
create policy incident_update on ops.incident for update using (true);
drop policy if exists incident_delete on ops.incident;
create policy incident_delete on ops.incident for delete using (true);
grant select, insert, update, delete on ops.incident to anon, authenticated;

create index if not exists incident_status_idx on ops.incident (status, severity);
create index if not exists incident_regency_idx on ops.incident (regency_id);
create index if not exists dpt_tps_election_idx on ref.dpt_tps (election_id);
