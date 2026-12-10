-- 20261210000010_live_hardening.sql
-- Hardening mode LIVE: tutup akses publik pada tabel RPC/laporan lapangan,
-- scope per-wilayah berbasis core.role_assignment, bucket storage bukti lapangan,
-- kolom foto pada ops.incident. Idempotent (drop if exists / add if not exists).

-- ===== Helper RBAC (hanya mengembalikan scope milik pemanggil) =====
create or replace function core.is_registered() returns boolean
language sql stable security definer set search_path = core, public as $$
  select exists (select 1 from core.role_assignment where user_id = auth.uid() and revoked_at is null);
$$;

create or replace function core.is_provincial() returns boolean
language sql stable security definer set search_path = core, public as $$
  select exists (select 1 from core.role_assignment where user_id = auth.uid() and revoked_at is null and scope_level::text in ('national', 'provincial', 'province'));
$$;

create or replace function core.my_regency() returns smallint
language sql stable security definer set search_path = core, public as $$
  select regency_id from core.role_assignment where user_id = auth.uid() and revoked_at is null and regency_id is not null limit 1;
$$;

-- ===== field.tps_result =====
drop policy if exists tps_result_read on field.tps_result;
drop policy if exists tps_result_write on field.tps_result;
drop policy if exists tps_result_verify on field.tps_result;
drop policy if exists p_tps_read on field.tps_result;
drop policy if exists p_tps_insert on field.tps_result;
drop policy if exists p_tps_verify on field.tps_result;
drop policy if exists p_tps_delete on field.tps_result;
create policy p_tps_read on field.tps_result for select to authenticated
  using (core.is_registered() and (core.is_provincial() or core.my_regency() is null or core.my_regency() = regency_id));
create policy p_tps_insert on field.tps_result for insert to authenticated
  with check (core.is_registered() and (core.is_provincial() or core.my_regency() is null or core.my_regency() = regency_id));
create policy p_tps_verify on field.tps_result for update to authenticated
  using (core.is_registered() and (core.is_provincial() or core.my_regency() = regency_id))
  with check (core.is_registered() and (core.is_provincial() or core.my_regency() = regency_id));
create policy p_tps_delete on field.tps_result for delete to authenticated using (core.is_provincial());

-- ===== ops.incident =====
alter table ops.incident add column if not exists photo_path text;
drop policy if exists incident_read on ops.incident;
drop policy if exists incident_insert on ops.incident;
drop policy if exists incident_update on ops.incident;
drop policy if exists incident_delete on ops.incident;
drop policy if exists p_incident_read on ops.incident;
drop policy if exists p_incident_insert on ops.incident;
drop policy if exists p_incident_update on ops.incident;
drop policy if exists p_incident_delete on ops.incident;
create policy p_incident_read on ops.incident for select to authenticated
  using (core.is_registered() and (core.is_provincial() or core.my_regency() is null or regency_id is null or core.my_regency() = regency_id));
create policy p_incident_insert on ops.incident for insert to authenticated
  with check (core.is_registered() and (core.is_provincial() or core.my_regency() is null or regency_id is null or core.my_regency() = regency_id));
create policy p_incident_update on ops.incident for update to authenticated
  using (core.is_provincial() or regency_id is null or core.my_regency() = regency_id)
  with check (core.is_provincial() or regency_id is null or core.my_regency() = regency_id);
create policy p_incident_delete on ops.incident for delete to authenticated using (core.is_provincial());

-- ===== ref.dpt_tps =====
drop policy if exists dpt_tps_read on ref.dpt_tps;
drop policy if exists dpt_tps_insert on ref.dpt_tps;
drop policy if exists dpt_tps_update on ref.dpt_tps;
drop policy if exists dpt_tps_delete on ref.dpt_tps;
drop policy if exists p_dpttps_read on ref.dpt_tps;
drop policy if exists p_dpttps_write on ref.dpt_tps;
drop policy if exists p_dpttps_update on ref.dpt_tps;
drop policy if exists p_dpttps_delete on ref.dpt_tps;
create policy p_dpttps_read on ref.dpt_tps for select to authenticated using (core.is_registered());
create policy p_dpttps_write on ref.dpt_tps for insert to authenticated
  with check (core.is_provincial() or core.my_regency() is null or
              exists (select 1 from ref.tps t join ref.village v on v.id = t.village_id join ref.subdistrict sd on sd.id = v.subdistrict_id join ref.regency rg on rg.id = sd.regency_id where t.id = tps_id and rg.id = core.my_regency()));
create policy p_dpttps_update on ref.dpt_tps for update to authenticated
  using (core.is_provincial() or core.my_regency() is null or
         exists (select 1 from ref.tps t join ref.village v on v.id = t.village_id join ref.subdistrict sd on sd.id = v.subdistrict_id join ref.regency rg on rg.id = sd.regency_id where t.id = tps_id and rg.id = core.my_regency()))
  with check (true);
create policy p_dpttps_delete on ref.dpt_tps for delete to authenticated using (core.is_provincial());

-- ===== service.program_proposal =====
drop policy if exists program_proposal_read on service.program_proposal;
drop policy if exists program_proposal_write on service.program_proposal;
drop policy if exists program_proposal_update on service.program_proposal;
drop policy if exists p_pp_read on service.program_proposal;
drop policy if exists p_pp_insert on service.program_proposal;
drop policy if exists p_pp_update on service.program_proposal;
drop policy if exists p_pp_delete on service.program_proposal;
create policy p_pp_read on service.program_proposal for select to authenticated using (core.is_registered());
create policy p_pp_insert on service.program_proposal for insert to authenticated
  with check (core.is_registered() and (core.is_provincial() or core.my_regency() is null or regency_id = core.my_regency()));
create policy p_pp_update on service.program_proposal for update to authenticated
  using (core.is_provincial() or regency_id = core.my_regency())
  with check (core.is_provincial() or regency_id = core.my_regency());
create policy p_pp_delete on service.program_proposal for delete to authenticated using (core.is_provincial());

-- ===== Storage: bukti lapangan (C1 Plano & insiden) =====
insert into storage.buckets (id, name, public) values ('sigap-bukti', 'sigap-bukti', true)
on conflict (id) do update set public = true;
drop policy if exists sigap_bukti_insert on storage.objects;
drop policy if exists sigap_bukti_read on storage.objects;
drop policy if exists sigap_bukti_delete on storage.objects;
create policy sigap_bukti_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'sigap-bukti');
create policy sigap_bukti_read on storage.objects for select to authenticated
  using (bucket_id = 'sigap-bukti');
create policy sigap_bukti_delete on storage.objects for delete to authenticated
  using (bucket_id = 'sigap-bukti' and core.is_provincial());
