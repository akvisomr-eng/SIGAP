-- 20261210210000_org_ai_chat.sql
-- Modul BESAR: (A) Struktur Organisasi + SK Pengangkatan, (B) AI Analisa & Pengetahuan,
-- (C) Eskalasi Berjenjang, (D) Chat DM/Grup. Idempotent (if not exists / drop if exists).

-- =====================================================================
-- A) SK Pengangkatan pengurus pada core.party_position (kolom tambahan)
-- =====================================================================
alter table core.party_position
  add column if not exists holder_name text,          -- nama bebas bila pengurus belum punya akun
  add column if not exists sk_number text,            -- nomor SK pengangkatan
  add column if not exists sk_date date,              -- tanggal SK
  add column if not exists sk_url text,               -- tautan berkas SK (unggah ke storage / lampiran)
  add column if not exists sk_notes text;             -- catatan penerbit SK (DPW/DPC) dll.

comment on column core.party_position.holder_name is 'Nama pengurus non-akun (belum terdaftar di core.profile)';

-- =====================================================================
-- B) core.ai_knowledge — basis pengetahuan AI bersama (org-wide)
--    (schema core sudah terbukti terekspos lewat PostgREST; ai_agent/ai_action sudah ada di sini)
--    Terisi generatif dari analisis insiden/usulan/skenario lapangan + kurasi admin.
-- =====================================================================
create table if not exists core.ai_knowledge (
  id bigint generated always as identity primary key,
  category text not null default 'umum',
  title text not null check (char_length(title) between 3 and 300),
  content text not null check (char_length(content) between 10 and 8000),
  tags text[] not null default '{}',
  source text not null default 'skenario_lapangan' check (source in ('skenario_lapangan', 'analisis_insiden', 'analisis_usulan', 'regulasi', 'kurasi_admin')),
  scope_level text not null default 'provinsi',
  confidence smallint not null default 70 check (confidence between 0 and 100),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists ai_knowledge_category_idx on core.ai_knowledge (category);
create index if not exists ai_knowledge_tags_idx on core.ai_knowledge using gin (tags);
alter table core.ai_knowledge enable row level security;
drop policy if exists p_aik_read on core.ai_knowledge;
drop policy if exists p_aik_insert on core.ai_knowledge;
drop policy if exists p_aik_update on core.ai_knowledge;
drop policy if exists p_aik_delete on core.ai_knowledge;
create policy p_aik_read on core.ai_knowledge for select to authenticated using (core.is_registered());
create policy p_aik_insert on core.ai_knowledge for insert to authenticated with check (core.is_registered());
create policy p_aik_update on core.ai_knowledge for update to authenticated using (core.is_provincial() or created_by = auth.uid()) with check (true);
create policy p_aik_delete on core.ai_knowledge for delete to authenticated using (core.is_provincial() or created_by = auth.uid());
grant select, insert, update, delete on core.ai_knowledge to authenticated;

-- =====================================================================
-- C) ops.escalation — eskalasi berjenjang (dipantik oleh AI atau manual)
--    relawan → PAC → DPC → DPW → (Bawaslu/Gakkumdu bila pidana/pelanggaran)
-- =====================================================================
create table if not exists ops.escalation (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 3 and 300),
  detail text,
  category text not null default 'lainnya',
  severity text not null default 'sedang' check (severity in ('info', 'sedang', 'tinggi', 'kritis')),
  from_level text not null default 'pac',
  to_level text not null check (to_level in ('pac', 'dpc', 'dpw', 'bawaslu')),
  from_unit text,
  ref_type text,           -- incident | usulan | tps_result | manual
  ref_id text,
  status text not null default 'baru' check (status in ('baru', 'diproses', 'selesai', 'ditolak')),
  ai_generated boolean not null default false,
  ai_rationale text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists escalation_to_level_idx on ops.escalation (to_level, status);
alter table ops.escalation enable row level security;
drop policy if exists p_esc_read on ops.escalation;
drop policy if exists p_esc_insert on ops.escalation;
drop policy if exists p_esc_update on ops.escalation;
drop policy if exists p_esc_delete on ops.escalation;
create policy p_esc_read on ops.escalation for select to authenticated using (core.is_registered());
create policy p_esc_insert on ops.escalation for insert to authenticated with check (core.is_registered());
create policy p_esc_update on ops.escalation for update to authenticated using (core.is_registered()) with check (true);
create policy p_esc_delete on ops.escalation for delete to authenticated using (core.is_provincial());
grant select, insert, update, delete on ops.escalation to authenticated;

-- =====================================================================
-- D) Chat DM & Grup — realtime (schema ops, terbukti terekspos)
-- =====================================================================
create table if not exists ops.conversation (
  id bigint generated always as identity primary key,
  kind text not null default 'group' check (kind in ('dm', 'group')),
  title text,
  scope_level text not null default 'jaringan',
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create table if not exists ops.conversation_member (
  conversation_id bigint not null references ops.conversation(id) on delete cascade,
  user_id uuid not null,
  role text not null default 'member' check (role in ('member', 'admin')),
  last_read_at timestamptz,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index if not exists conv_member_user_idx on ops.conversation_member (user_id);
create table if not exists ops.message (
  id bigint generated always as identity primary key,
  conversation_id bigint not null references ops.conversation(id) on delete cascade,
  sender_id uuid not null default auth.uid(),
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists message_conv_idx on ops.message (conversation_id, created_at);

-- Membership check (security definer → bebas rekursi RLS)
create or replace function ops.is_conversation_member(cid bigint) returns boolean
language sql stable security definer set search_path = ops, pg_temp as $$
  select exists (select 1 from ops.conversation_member m where m.conversation_id = cid and m.user_id = auth.uid());
$$;

alter table ops.conversation enable row level security;
alter table ops.conversation_member enable row level security;
alter table ops.message enable row level security;

drop policy if exists p_conv_read on ops.conversation;
drop policy if exists p_conv_insert on ops.conversation;
drop policy if exists p_conv_update on ops.conversation;
create policy p_conv_read on ops.conversation for select to authenticated using (ops.is_conversation_member(id) or created_by = auth.uid());
create policy p_conv_insert on ops.conversation for insert to authenticated with check (core.is_registered() and created_by = auth.uid());
create policy p_conv_update on ops.conversation for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

drop policy if exists p_member_read on ops.conversation_member;
drop policy if exists p_member_insert on ops.conversation_member;
drop policy if exists p_member_update on ops.conversation_member;
drop policy if exists p_member_delete on ops.conversation_member;
create policy p_member_read on ops.conversation_member for select to authenticated using (user_id = auth.uid() or ops.is_conversation_member(conversation_id));
create policy p_member_insert on ops.conversation_member for insert to authenticated with check (
  core.is_registered() and (user_id = auth.uid() or exists (select 1 from ops.conversation c where c.id = conversation_id and c.created_by = auth.uid())));
create policy p_member_update on ops.conversation_member for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy p_member_delete on ops.conversation_member for delete to authenticated using (user_id = auth.uid());

drop policy if exists p_msg_read on ops.message;
drop policy if exists p_msg_insert on ops.message;
drop policy if exists p_msg_delete on ops.message;
create policy p_msg_read on ops.message for select to authenticated using (ops.is_conversation_member(conversation_id));
create policy p_msg_insert on ops.message for insert to authenticated with check (ops.is_conversation_member(conversation_id) and sender_id = auth.uid());
create policy p_msg_delete on ops.message for delete to authenticated using (sender_id = auth.uid());

grant select, insert, update, delete on ops.conversation to authenticated;
grant select, insert, update, delete on ops.conversation_member to authenticated;
grant select, insert, update, delete on ops.message to authenticated;

-- Realtime untuk pesan masuk
alter table ops.message replica identity full;
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'ops' and tablename = 'message') then
      alter publication supabase_realtime add table ops.message;
    end if;
  end if;
end $$;
