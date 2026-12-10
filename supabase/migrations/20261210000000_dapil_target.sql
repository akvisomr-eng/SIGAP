-- SIGAP 2029: target pemenangan PPP per dapil (Sainte-Lague, Pemilu 2029)
-- Baseline: ref.party_result Pemilu 2024. Asumsi: total suara sah +5%, margin aman +12%.
-- Jalankan via Supabase SQL editor / execute_query. Idempotent (ON CONFLICT).

CREATE TABLE IF NOT EXISTS field.dapil_target (
  id bigserial PRIMARY KEY,
  election_id smallint NOT NULL REFERENCES ref.election(id),
  electoral_area_id integer NOT NULL REFERENCES ref.electoral_area(id),
  target_seats smallint NOT NULL,
  target_votes integer NOT NULL,
  baseline_votes integer NOT NULL,
  min_votes integer NOT NULL,
  gap_votes integer NOT NULL,
  status text NOT NULL,
  method text NOT NULL DEFAULT 'Sainte-Lague',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (election_id, electoral_area_id)
);

INSERT INTO field.dapil_target (election_id, electoral_area_id, target_seats, target_votes, baseline_votes, min_votes, gap_votes, status, method, notes) VALUES
(2,1,1,10026,8526,8952,1500,'PERTAHANKAN','Sainte-Lague','MJ1 Ngoro+Pungging+Mojosari.'),
(2,2,1,12245,10412,10933,1833,'PERTAHANKAN','Sainte-Lague','MJ2 Jatirejo+Gondang+Pacet+Trawas.'),
(2,3,1,10507,8934,9381,1573,'PERTAHANKAN','Sainte-Lague','MJ3 Puri+Trowulan+Sooko. Waspada Hanura.'),
(2,4,1,8183,5684,7306,2499,'REBUT','Sainte-Lague','MJ4 Gedeg+Kemlagi+Jetis+Dawarblandong. Prioritas rebut.'),
(2,5,2,23955,13590,21388,10365,'NAIK','Sainte-Lague','MJ5 Kutorejo+Dlanggu+Bangsal+Mojoanyar. Stretch 2 kursi.'),
(2,6,1,2134,1139,1905,995,'REBUT','Sainte-Lague','KM1 Magersari.'),
(2,7,1,2043,364,1824,1679,'REBUT','Sainte-Lague','KM2 Kranggan.'),
(2,8,2,5470,4182,4884,1288,'NAIK','Sainte-Lague','KM3 Prajuritkulon.'),
(2,9,1,100257,69901,89515,30356,'REBUT','Sainte-Lague','JTM10 Mojokerto+Jombang.'),
(2,10,1,137068,116554,122382,20514,'REBUT','Sainte-Lague','JTM8 DPR RI. Wajib lolos PT 4% nasional.')
ON CONFLICT (election_id, electoral_area_id) DO UPDATE SET
  target_seats=EXCLUDED.target_seats, target_votes=EXCLUDED.target_votes,
  baseline_votes=EXCLUDED.baseline_votes, min_votes=EXCLUDED.min_votes,
  gap_votes=EXCLUDED.gap_votes, status=EXCLUDED.status, notes=EXCLUDED.notes;

-- Lengkapi total suara sah JTM8 & JTM10 (Pemilu 2024)
INSERT INTO ref.area_total (election_id, electoral_area_id, valid_votes, dpt_source) VALUES
(1,10,2456014,'Hitung dari party_result JTM8 (9 partai di DB)'),
(1,9,1469459,'Model D Hasil Provinsi Jatim / Wikipedia DPRD Jatim')
ON CONFLICT (election_id, electoral_area_id) DO UPDATE SET valid_votes=EXCLUDED.valid_votes, dpt_source=EXCLUDED.dpt_source;

-- Hasil JTM10 Pemilu 2024 (18 partai, Model D Hasil Provinsi Jatim)
INSERT INTO ref.party_result (election_id, electoral_area_id, party_id, valid_votes, seats_won, source_document) VALUES
(1,9,1,277670,2,'Model D Hasil Provinsi Jatim'),
(1,9,2,255755,2,'Model D Hasil Provinsi Jatim'),
(1,9,3,207216,1,'Model D Hasil Provinsi Jatim'),
(1,9,4,99817,1,'Model D Hasil Provinsi Jatim'),
(1,9,5,175445,1,'Model D Hasil Provinsi Jatim'),
(1,9,6,7533,0,'Model D Hasil Provinsi Jatim'),
(1,9,7,7063,0,'Model D Hasil Provinsi Jatim'),
(1,9,8,80817,0,'Model D Hasil Provinsi Jatim'),
(1,9,9,1875,0,'Model D Hasil Provinsi Jatim'),
(1,9,10,5996,0,'Model D Hasil Provinsi Jatim'),
(1,9,11,3164,0,'Model D Hasil Provinsi Jatim'),
(1,9,12,82737,0,'Model D Hasil Provinsi Jatim'),
(1,9,13,4054,0,'Model D Hasil Provinsi Jatim'),
(1,9,14,147145,1,'Model D Hasil Provinsi Jatim'),
(1,9,15,26646,0,'Model D Hasil Provinsi Jatim'),
(1,9,16,10251,0,'Model D Hasil Provinsi Jatim'),
(1,9,17,69901,0,'Model D Hasil Provinsi Jatim'),
(1,9,24,6374,0,'Model D Hasil Provinsi Jatim')
ON CONFLICT (election_id, electoral_area_id, party_id) DO UPDATE SET
  valid_votes=EXCLUDED.valid_votes, seats_won=EXCLUDED.seats_won, source_document=EXCLUDED.source_document;

-- Struktur partai: DPW -> DPC -> PAC (21 kecamatan)
INSERT INTO core.party_unit (parent_id, level, code, name, regency_id, subdistrict_id, is_active)
VALUES (NULL,'dpw','DPW-JTM','DPW PPP Jawa Timur',NULL,NULL,true)
ON CONFLICT (code) DO UPDATE SET name=EXCLUDED.name;

INSERT INTO core.party_unit (parent_id, level, code, name, regency_id, subdistrict_id, is_active)
SELECT id,'dpc','DPC-KAB-MJ','DPC PPP Kabupaten Mojokerto',3516,NULL,true FROM core.party_unit WHERE code='DPW-JTM'
ON CONFLICT (code) DO UPDATE SET name=EXCLUDED.name, regency_id=EXCLUDED.regency_id;

INSERT INTO core.party_unit (parent_id, level, code, name, regency_id, subdistrict_id, is_active)
SELECT id,'dpc','DPC-KOTA-MJ','DPC PPP Kota Mojokerto',3576,NULL,true FROM core.party_unit WHERE code='DPW-JTM'
ON CONFLICT (code) DO UPDATE SET name=EXCLUDED.name, regency_id=EXCLUDED.regency_id;

INSERT INTO core.party_unit (parent_id, level, code, name, regency_id, subdistrict_id, is_active)
SELECT p.id,'pac',v.code,v.name,v.regency_id,v.subdistrict_id,true FROM core.party_unit p
JOIN (VALUES
('PAC-JATIREJO','PAC PPP Jatirejo',3516,351601),('PAC-GONDANG','PAC PPP Gondang',3516,351602),
('PAC-PACET','PAC PPP Pacet',3516,351603),('PAC-TRAWAS','PAC PPP Trawas',3516,351604),
('PAC-NGORO','PAC PPP Ngoro',3516,351605),('PAC-PUNGGING','PAC PPP Pungging',3516,351606),
('PAC-KUTOREJO','PAC PPP Kutorejo',3516,351607),('PAC-MOJOSARI','PAC PPP Mojosari',3516,351608),
('PAC-DLANGGU','PAC PPP Dlanggu',3516,351609),('PAC-BANGSAL','PAC PPP Bangsal',3516,351610),
('PAC-PURI','PAC PPP Puri',3516,351611),('PAC-TROWULAN','PAC PPP Trowulan',3516,351612),
('PAC-SOOKO','PAC PPP Sooko',3516,351613),('PAC-GEDEG','PAC PPP Gedeg',3516,351614),
('PAC-KEMLAGI','PAC PPP Kemlagi',3516,351615),('PAC-JETIS','PAC PPP Jetis',3516,351616),
('PAC-DAWARBLANDONG','PAC PPP Dawarblandong',3516,351617),('PAC-MOJOANYAR','PAC PPP Mojoanyar',3516,351618)
) AS v(code,name,regency_id,subdistrict_id) ON p.code='DPC-KAB-MJ'
ON CONFLICT (code) DO UPDATE SET name=EXCLUDED.name, regency_id=EXCLUDED.regency_id, subdistrict_id=EXCLUDED.subdistrict_id;

INSERT INTO core.party_unit (parent_id, level, code, name, regency_id, subdistrict_id, is_active)
SELECT p.id,'pac',v.code,v.name,v.regency_id,v.subdistrict_id,true FROM core.party_unit p
JOIN (VALUES
('PAC-PRAJURITKULON','PAC PPP Prajuritkulon',3576,357601),
('PAC-MAGERSARI','PAC PPP Magersari',3576,357602),
('PAC-KRANGGAN','PAC PPP Kranggan',3576,357603)
) AS v(code,name,regency_id,subdistrict_id) ON p.code='DPC-KOTA-MJ'
ON CONFLICT (code) DO UPDATE SET name=EXCLUDED.name, regency_id=EXCLUDED.regency_id, subdistrict_id=EXCLUDED.subdistrict_id;
