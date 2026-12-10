-- SIGAP 2029: data DPRD Kabupaten Bangkalan 2024 (6 dapil) + target 2029
-- Sumber: KPU via Wikipedia (SK KPU Kab. Bangkalan 869/2024, diubah 1477/2024). Sainte-Laguë recompute = 50 kursi = infobox resmi.

-- 0) Master wilayah: Kabupaten Bangkalan (BPS 3526)
INSERT INTO ref.regency (id, province_id, code, name, kind) VALUES (3526, 35, '3526', 'Kabupaten Bangkalan', 'kabupaten') ON CONFLICT (id) DO NOTHING;

-- 1) Dapil DPRD Kab. Bangkalan (2024, PKPU 6/2023)
INSERT INTO ref.electoral_area (body_level, code, name, regency_id, seat_count) VALUES
('dprd_kabkota','BK1','Bangkalan 1 (DPRD Kab. Bangkalan)',3526,9),
('dprd_kabkota','BK2','Bangkalan 2 (DPRD Kab. Bangkalan)',3526,9),
('dprd_kabkota','BK3','Bangkalan 3 (DPRD Kab. Bangkalan)',3526,9),
('dprd_kabkota','BK4','Bangkalan 4 (DPRD Kab. Bangkalan)',3526,9),
('dprd_kabkota','BK5','Bangkalan 5 (DPRD Kab. Bangkalan)',3526,6),
('dprd_kabkota','BK6','Bangkalan 6 (DPRD Kab. Bangkalan)',3526,8)
ON CONFLICT (code) DO UPDATE SET seat_count=EXCLUDED.seat_count, name=EXCLUDED.name, regency_id=EXCLUDED.regency_id, body_level=EXCLUDED.body_level;

-- 2) Total suara sah per dapil
INSERT INTO ref.area_total (election_id, electoral_area_id, valid_votes, dpt_source)
SELECT 1, id, v.valid_votes, 'KPU via Wikipedia (SK KPU Bangkalan 869 & 1477/2024)' FROM (VALUES
('BK1',129788),
('BK2',132219),
('BK3',137365),
('BK4',148213),
('BK5',99119),
('BK6',118291)
) AS v(code, valid_votes) JOIN ref.electoral_area ea ON ea.code = v.code
ON CONFLICT (election_id, electoral_area_id) DO UPDATE SET valid_votes=EXCLUDED.valid_votes, dpt_source=EXCLUDED.dpt_source;

-- 3) Hasil per partai per dapil (kursi Sainte-Lague, kab/kota tanpa PT)
INSERT INTO ref.party_result (election_id, electoral_area_id, party_id, valid_votes, seats_won, source_document)
SELECT 1, ea.id, p.id, v.votes, v.seats, 'KPU via Wikipedia (SK KPU Bangkalan 869 & 1477/2024)'
FROM (VALUES
('BK1',1,25305,1),
('BK1',2,12655,1),
('BK1',3,28737,2),
('BK1',4,15415,1),
('BK1',5,5111,0),
('BK1',6,163,0),
('BK1',7,76,0),
('BK1',8,3395,0),
('BK1',9,140,0),
('BK1',10,8715,1),
('BK1',11,25,0),
('BK1',12,9751,1),
('BK1',13,116,0),
('BK1',14,8824,1),
('BK1',15,316,0),
('BK1',16,91,0),
('BK1',17,10709,1),
('BK1',24,244,0),
('BK2',1,24208,2),
('BK2',2,12642,1),
('BK2',3,25983,2),
('BK2',4,13869,1),
('BK2',5,14218,1),
('BK2',6,86,0),
('BK2',7,38,0),
('BK2',8,845,0),
('BK2',9,183,0),
('BK2',10,5857,0),
('BK2',11,17,0),
('BK2',12,11294,1),
('BK2',13,72,0),
('BK2',14,4233,0),
('BK2',15,50,0),
('BK2',16,22,0),
('BK2',17,18570,1),
('BK2',24,32,0),
('BK3',1,34961,2),
('BK3',2,13121,1),
('BK3',3,5008,0),
('BK3',4,51,0),
('BK3',5,13218,1),
('BK3',6,8,0),
('BK3',7,9593,1),
('BK3',8,7989,0),
('BK3',9,18,0),
('BK3',10,12563,1),
('BK3',11,9,0),
('BK3',12,11261,1),
('BK3',13,4847,0),
('BK3',14,12074,1),
('BK3',15,38,0),
('BK3',16,15,0),
('BK3',17,12573,1),
('BK3',24,18,0),
('BK4',1,22165,1),
('BK4',2,15902,1),
('BK4',3,12595,1),
('BK4',4,10716,1),
('BK4',5,11193,1),
('BK4',6,5,0),
('BK4',7,2,0),
('BK4',8,2484,0),
('BK4',9,492,0),
('BK4',10,4438,0),
('BK4',11,0,0),
('BK4',12,12384,1),
('BK4',13,1,0),
('BK4',14,12063,1),
('BK4',15,1251,0),
('BK4',16,11552,1),
('BK4',17,30968,1),
('BK4',24,2,0),
('BK5',1,13904,1),
('BK5',2,11334,1),
('BK5',3,9536,0),
('BK5',4,11066,1),
('BK5',5,12394,1),
('BK5',6,30,0),
('BK5',7,13,0),
('BK5',8,9636,1),
('BK5',9,13,0),
('BK5',10,271,0),
('BK5',11,6,0),
('BK5',12,10029,1),
('BK5',13,14,0),
('BK5',14,8042,0),
('BK5',15,4233,0),
('BK5',16,27,0),
('BK5',17,8537,0),
('BK5',24,34,0),
('BK6',1,28318,2),
('BK6',2,21030,1),
('BK6',3,22197,2),
('BK6',4,8241,1),
('BK6',5,2801,0),
('BK6',6,99,0),
('BK6',7,31,0),
('BK6',8,2263,0),
('BK6',9,15,0),
('BK6',10,6393,0),
('BK6',11,16,0),
('BK6',12,2370,0),
('BK6',13,35,0),
('BK6',14,12357,1),
('BK6',15,1684,0),
('BK6',16,27,0),
('BK6',17,10337,1),
('BK6',24,77,0)
) AS v(code, party_id, votes, seats) JOIN ref.electoral_area ea ON ea.code = v.code JOIN ref.party p ON p.id = v.party_id
ON CONFLICT (election_id, electoral_area_id, party_id) DO UPDATE SET valid_votes=EXCLUDED.valid_votes, seats_won=EXCLUDED.seats_won, source_document=EXCLUDED.source_document;

-- 4) Target PPP 2029 (1 kursi per dapil; BK5 REBUT)
INSERT INTO field.dapil_target (election_id, electoral_area_id, target_seats, target_votes, baseline_votes, min_votes, gap_votes, status, method, notes)
SELECT 2, ea.id, 1, v.target, v.baseline, v.minv, v.gap, v.status, 'Sainte-Lague', v.notes FROM (VALUES
('BK1',12593,10709,11244,1884,'PERTAHANKAN','Bangkalan/Socah/Arosbaya — pertahankan 1 kursi'),
('BK2',21838,18570,19498,3268,'PERTAHANKAN','Geger/Klampis/Sepulu — pertahankan 1 kursi'),
('BK3',14786,12573,13202,2213,'PERTAHANKAN','Tanjung Bumi/Kokop/Konang — pertahankan 1 kursi'),
('BK4',36418,30968,32516,5450,'PERTAHANKAN','Blega/Modung/Galis — pertahankan 1 kursi'),
('BK5',11333,8537,10119,2796,'REBUT','Burneh/Tanah Merah — rebut kursi pertama'),
('BK6',12156,10337,10854,1819,'PERTAHANKAN','Kamal/Kwanyar/Labang/Tragah — pertahankan 1 kursi')
) AS v(code, target, baseline, minv, gap, status, notes) JOIN ref.electoral_area ea ON ea.code = v.code
ON CONFLICT (election_id, electoral_area_id) DO UPDATE SET target_seats=EXCLUDED.target_seats, target_votes=EXCLUDED.target_votes, baseline_votes=EXCLUDED.baseline_votes, min_votes=EXCLUDED.min_votes, gap_votes=EXCLUDED.gap_votes, status=EXCLUDED.status, notes=EXCLUDED.notes;
