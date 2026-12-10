-- SIGAP 2029: Super Admin Provinsi — master 38 kab/kota + tabel realtime TPS + usulan program + forecast view
-- Catatan: schema field & service sudah ada (party_unit, tps, voter_page, ticket, program, money.*).
-- Tambah hanya yang belum ada: field.tps_result (real-time hari-H), service.program_proposal (usulan program), report.v_forecast_2029.

-- 0) Master 38 kab/kota Jawa Timur (yang belum ada; id = kode BPS)
INSERT INTO ref.regency (id, province_id, code, name, kind) VALUES
(3501,35,'3501','Kabupaten Pacitan','kabupaten'),
(3502,35,'3502','Kabupaten Ponorogo','kabupaten'),
(3503,35,'3503','Kabupaten Trenggalek','kabupaten'),
(3504,35,'3504','Kabupaten Tulungagung','kabupaten'),
(3505,35,'3505','Kabupaten Blitar','kabupaten'),
(3506,35,'3506','Kabupaten Kediri','kabupaten'),
(3507,35,'3507','Kabupaten Malang','kabupaten'),
(3508,35,'3508','Kabupaten Lumajang','kabupaten'),
(3510,35,'3510','Kabupaten Banyuwangi','kabupaten'),
(3511,35,'3511','Kabupaten Bondowoso','kabupaten'),
(3512,35,'3512','Kabupaten Situbondo','kabupaten'),
(3513,35,'3513','Kabupaten Probolinggo','kabupaten'),
(3514,35,'3514','Kabupaten Pasuruan','kabupaten'),
(3515,35,'3515','Kabupaten Sidoarjo','kabupaten'),
(3517,35,'3517','Kabupaten Jombang','kabupaten'),
(3518,35,'3518','Kabupaten Nganjuk','kabupaten'),
(3519,35,'3519','Kabupaten Madiun','kabupaten'),
(3520,35,'3520','Kabupaten Magetan','kabupaten'),
(3521,35,'3521','Kabupaten Ngawi','kabupaten'),
(3522,35,'3522','Kabupaten Bojonegoro','kabupaten'),
(3523,35,'3523','Kabupaten Tuban','kabupaten'),
(3524,35,'3524','Kabupaten Lamongan','kabupaten'),
(3525,35,'3525','Kabupaten Gresik','kabupaten'),
(3571,35,'3571','Kota Kediri','kota'),
(3572,35,'3572','Kota Blitar','kota'),
(3573,35,'3573','Kota Malang','kota'),
(3574,35,'3574','Kota Probolinggo','kota'),
(3575,35,'3575','Kota Pasuruan','kota'),
(3577,35,'3577','Kota Madiun','kota'),
(3578,35,'3578','Kota Surabaya','kota'),
(3579,35,'3579','Kota Batu','kota')
ON CONFLICT (id) DO NOTHING;

-- 1) Hasil perolehan suara per TPS real-time (hari-H): input saksi/relawan, verifikasi berjenjang
CREATE TABLE IF NOT EXISTS field.tps_result (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  election_id smallint NOT NULL DEFAULT 1,
  tps_id integer NOT NULL REFERENCES ref.tps(id),
  regency_id smallint NOT NULL REFERENCES ref.regency(id),
  party_id integer NOT NULL REFERENCES ref.party(id),
  votes integer NOT NULL CHECK (votes >= 0),
  source text NOT NULL DEFAULT 'saksi_app' CHECK (source IN ('saksi_app','import_excel','manual')),
  photo_url text,
  geo_lat numeric(9,6),
  geo_lng numeric(9,6),
  entered_by uuid,
  entered_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected','disputed')),
  verified_by uuid,
  verified_at timestamptz,
  note text,
  UNIQUE (election_id, tps_id, party_id)
);
CREATE INDEX IF NOT EXISTS tps_result_regency_idx ON field.tps_result (regency_id);
CREATE INDEX IF NOT EXISTS tps_result_tps_idx ON field.tps_result (tps_id);

-- 2) Usulan program dari PAC/DPC/caleg/kader ke DPW (alur pengajuan → review → disetujui/ditolak)
CREATE TABLE IF NOT EXISTS service.program_proposal (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code text UNIQUE,
  title text NOT NULL,
  regency_id smallint REFERENCES ref.regency(id),
  electoral_area_id integer REFERENCES ref.electoral_area(id),
  category text NOT NULL DEFAULT 'lainnya' CHECK (category IN ('infrastruktur','pendidikan','kesehatan','ekonomi','sosial','lingkungan','keagamaan','lainnya')),
  beneficiary_est integer CHECK (beneficiary_est IS NULL OR beneficiary_est >= 0),
  budget_proposed numeric(14,2) CHECK (budget_proposed IS NULL OR budget_proposed >= 0),
  narrative text,
  proposed_by_name text,
  proposed_by_unit text,
  status text NOT NULL DEFAULT 'diajukan' CHECK (status IN ('diajukan','dipertimbangkan','disetujui','ditolak','dijalankan')),
  review_note text,
  reviewed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS program_proposal_status_idx ON service.program_proposal (status);

-- 3) View forecast 2029: gabungkan target kab/kota dengan baseline & gap
CREATE OR REPLACE VIEW report.v_forecast_2029 AS
SELECT ea.code, ea.name, ea.body_level, ea.regency_id, ea.seat_count, ea.id AS electoral_area_id,
       dt.baseline_votes AS ppp_votes_2024, dt.target_votes, dt.min_votes, dt.gap_votes,
       dt.target_seats, dt.status, dt.method
FROM field.dapil_target dt JOIN ref.electoral_area ea ON ea.id = dt.electoral_area_id
WHERE dt.election_id = 2;

-- 4) RLS (kebijakan awal; perketat saat multi-tenant penuh)
ALTER TABLE field.tps_result ENABLE ROW LEVEL SECURITY;
ALTER TABLE service.program_proposal ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tps_result_read ON field.tps_result;
CREATE POLICY tps_result_read ON field.tps_result FOR SELECT USING (true);
DROP POLICY IF EXISTS tps_result_write ON field.tps_result;
CREATE POLICY tps_result_write ON field.tps_result FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS tps_result_verify ON field.tps_result;
CREATE POLICY tps_result_verify ON field.tps_result FOR UPDATE USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS program_proposal_read ON service.program_proposal;
CREATE POLICY program_proposal_read ON service.program_proposal FOR SELECT USING (true);
DROP POLICY IF EXISTS program_proposal_write ON service.program_proposal;
CREATE POLICY program_proposal_write ON service.program_proposal FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS program_proposal_update ON service.program_proposal;
CREATE POLICY program_proposal_update ON service.program_proposal FOR UPDATE USING (true) WITH CHECK (true);

-- 5) Grant untuk anon/authenticated (aplikasi web)
GRANT USAGE ON SCHEMA field, service, report TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON field.tps_result TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON service.program_proposal TO anon, authenticated;
GRANT SELECT ON report.v_forecast_2029 TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA field TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA service TO anon, authenticated;
