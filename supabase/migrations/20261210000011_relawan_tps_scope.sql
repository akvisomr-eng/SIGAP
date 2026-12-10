-- 20261210000011_relawan_tps_scope.sql
-- Saksi (scope_level='tps') hanya boleh MENGIRIM laporan untuk TPS-nya;
-- admin wilayah null-scope tidak bisa menulis TPS wilayah orang.

create or replace function core.my_tps_ids() returns setof integer
language sql stable security definer set search_path = core, public as $$
  select tps_id from core.role_assignment where user_id = auth.uid() and revoked_at is null and tps_id is not null;
$$;

drop policy if exists p_tps_insert on field.tps_result;
create policy p_tps_insert on field.tps_result for insert to authenticated
  with check (
    core.is_provincial()
    or (core.my_regency() is not null and core.my_regency() = regency_id)
    or tps_id in (select core.my_tps_ids())
  );

-- Baca: provinsi, wilayah sendiri, atau TPS sendiri
drop policy if exists p_tps_read on field.tps_result;
create policy p_tps_read on field.tps_result for select to authenticated
  using (
    core.is_provincial()
    or core.my_regency() is null
    or core.my_regency() = regency_id
    or tps_id in (select core.my_tps_ids())
  );

-- Usulan program: null-scope tidak bisa menitipkan usulan untuk wilayah orang lain
drop policy if exists p_pp_insert on service.program_proposal;
create policy p_pp_insert on service.program_proposal for insert to authenticated
  with check (
    core.is_provincial()
    or (core.my_regency() is not null and regency_id = core.my_regency())
    or (core.my_regency() is null and regency_id is null)
  );
