-- 20261210130000_dps_dpt_realtime.sql
-- DPS (Daftar Pemilih Sementara) per TPS 2029 + sinkronisasi REALTIME untuk DPC/PAC.
-- Pola identik dengan ref.dpt_tps (migrasi 0009/0010): RLS per-wilayah via
-- tps → village → subdistrict → regency, tulis oleh provinsi atau kabupaten pemilik.
-- Idempotent: aman dijalankan berulang.

-- =====================================================================
-- 1) ref.dps_tps — DPS per TPS untuk Pemilu 2029
--    (diisi import KPU / coklit / input manual DPC; DPS resmi menunggu KPU)
-- =====================================================================
create table if not exists ref.dps_tps (
  id bigint generated always as identity primary key,
  election_id smallint not null default 2 references ref.election(id),
  tps_id integer not null references ref.tps(id) on delete cascade,
  dps_laki integer not null default 0 check (dps_laki >= 0),
  dps_perempuan integer not null default 0 check (dps_perempuan >= 0),
  dps_total integer generated always as (dps_laki + dps_perempuan) stored,
  source text not null default 'import_kpu' check (source in ('import_kpu', 'coklit', 'manual')),
  import_batch text,
  imported_at timestamptz not null default now(),
  notes text,
  unique (election_id, tps_id)
);

create index if not exists dps_tps_election_idx on ref.dps_tps (election_id);
create index if not exists dps_tps_tps_idx on ref.dps_tps (tps_id);

alter table ref.dps_tps enable row level security;

drop policy if exists dps_tps_read on ref.dps_tps;
drop policy if exists dps_tps_insert on ref.dps_tps;
drop policy if exists dps_tps_update on ref.dps_tps;
drop policy if exists dps_tps_delete on ref.dps_tps;
drop policy if exists p_dpstps_read on ref.dps_tps;
drop policy if exists p_dpstps_write on ref.dps_tps;
drop policy if exists p_dpstps_update on ref.dps_tps;
drop policy if exists p_dpstps_delete on ref.dps_tps;
create policy p_dpstps_read on ref.dps_tps for select to authenticated using (core.is_registered());
create policy p_dpstps_write on ref.dps_tps for insert to authenticated
  with check (core.is_provincial() or core.my_regency() is null or
              exists (select 1 from ref.tps t
                        join ref.village v on v.id = t.village_id
                        join ref.subdistrict sd on sd.id = v.subdistrict_id
                        join ref.regency rg on rg.id = sd.regency_id
                      where t.id = tps_id and rg.id = core.my_regency()));
create policy p_dpstps_update on ref.dps_tps for update to authenticated
  using (core.is_provincial() or core.my_regency() is null or
         exists (select 1 from ref.tps t
                   join ref.village v on v.id = t.village_id
                   join ref.subdistrict sd on sd.id = v.subdistrict_id
                   join ref.regency rg on rg.id = sd.regency_id
                 where t.id = tps_id and rg.id = core.my_regency()))
  with check (true);
create policy p_dpstps_delete on ref.dps_tps for delete to authenticated using (core.is_provincial());

grant select, insert, update, delete on ref.dps_tps to anon, authenticated;

-- =====================================================================
-- 2) Realtime: masukkan ref.dps_tps & ref.dpt_tps ke publikasi supabase_realtime
--    agar dashboard DPC/PAC tersinkron otomatis (postgres_changes, RLS-aware).
--    REPLICA IDENTITY FULL supaya payload UPDATE/DELETE membawa baris lengkap.
-- =====================================================================
alter table ref.dps_tps replica identity full;
alter table ref.dpt_tps replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'ref' and tablename = 'dps_tps') then
      alter publication supabase_realtime add table ref.dps_tps;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'ref' and tablename = 'dpt_tps') then
      alter publication supabase_realtime add table ref.dpt_tps;
    end if;
  end if;
end $$;
