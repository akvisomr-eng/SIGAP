-- SIGAP 2029: data DPRD Kabupaten Sampang 2024 (6 dapil) + target 2029
-- Sumber: KPU via Wikipedia (SK KPU Kab. Sampang No. 587/2024, 20 Mar 2024). Sainte-Laguë recompute = 45 kursi = infobox resmi.

-- 0) Master wilayah: Kabupaten Sampang (BPS 3527)
INSERT INTO ref.regency (id, province_id, code, name, kind) VALUES (3527, 35, '3527', 'Kabupaten Sampang', 'kabupaten') ON CONFLICT (id) DO NOTHING;

-- 1) Dapil DPRD Kab. Sampang (2024, PKPU 6/2023)
INSERT INTO ref.electoral_area (body_level, code, name, regency_id, seat_count) VALUES
('dprd_kabkota','SG1','Sampang 1 (DPRD Kab. Sampang)',3527,9),
('dprd_kabkota','SG2','Sampang 2 (DPRD Kab. Sampang)',3527,6),
('dprd_kabkota','SG3','Sampang 3 (DPRD Kab. Sampang)',3527,8),
('dprd_kabkota','SG4','Sampang 4 (DPRD Kab. Sampang)',3527,7),
('dprd_kabkota','SG5','Sampang 5 (DPRD Kab. Sampang)',3527,8),
('dprd_kabkota','SG6','Sampang 6 (DPRD Kab. Sampang)',3527,7)
ON CONFLICT (code) DO UPDATE SET seat_count=EXCLUDED.seat_count, name=EXCLUDED.name, regency_id=EXCLUDED.regency_id, body_level=EXCLUDED.body_level;

-- 2) Total suara sah per dapil
INSERT INTO ref.area_total (election_id, electoral_area_id, valid_votes, dpt_source)
SELECT 1, id, v.valid_votes, 'KPU via Wikipedia (SK KPU Sampang 587/2024)' FROM (VALUES
('SG1',137151),
('SG2',94318),
('SG3',136963),
('SG4',117851),
('SG5',132369),
('SG6',116040)
) AS v(code, valid_votes) JOIN ref.electoral_area ea ON ea.code = v.code
ON CONFLICT (election_id, electoral_area_id) DO UPDATE SET valid_votes=EXCLUDED.valid_votes, dpt_source=EXCLUDED.dpt_source;

-- 3) Hasil per partai per dapil (kursi Sainte-Lague, kab/kota tanpa PT)
INSERT INTO ref.party_result (election_id, electoral_area_id, party_id, valid_votes, seats_won, source_document)
SELECT 1, ea.id, p.id, v.votes, v.seats, 'KPU via Wikipedia (SK KPU Sampang 587/2024)'
FROM (VALUES
('SG1',1,20805,1),
('SG1',2,1151,0),
('SG1',3,15392,1),
('SG1',4,2422,0),
('SG1',5,54311,4),
('SG1',6,0,0),
('SG1',7,257,0),
('SG1',8,663,0),
('SG1',9,0,0),
('SG1',10,38,0),
('SG1',11,21,0),
('SG1',12,9883,1),
('SG1',13,17,0),
('SG1',14,4118,0),
('SG1',15,153,0),
('SG1',16,9,0),
('SG1',17,27911,2),
('SG1',24,0,0),
('SG2',1,11348,1),
('SG2',2,8888,0),
('SG2',3,12729,1),
('SG2',4,8505,0),
('SG2',5,20217,1),
('SG2',6,0,0),
('SG2',7,47,0),
('SG2',8,8957,1),
('SG2',9,0,0),
('SG2',10,13,0),
('SG2',11,41,0),
('SG2',12,436,0),
('SG2',13,15,0),
('SG2',14,9345,1),
('SG2',15,17,0),
('SG2',16,8,0),
('SG2',17,13752,1),
('SG2',24,0,0),
('SG3',1,33095,1),
('SG3',2,308,0),
('SG3',3,13006,1),
('SG3',4,246,0),
('SG3',5,17602,1),
('SG3',6,0,0),
('SG3',7,4,0),
('SG3',8,15103,1),
('SG3',9,0,0),
('SG3',10,14602,1),
('SG3',11,5,0),
('SG3',12,17008,1),
('SG3',13,189,0),
('SG3',14,13029,1),
('SG3',15,0,0),
('SG3',16,1,0),
('SG3',17,12765,1),
('SG3',24,0,0),
('SG4',1,11057,1),
('SG4',2,8735,1),
('SG4',3,159,0),
('SG4',4,7811,0),
('SG4',5,55914,3),
('SG4',6,0,0),
('SG4',7,114,0),
('SG4',8,10565,1),
('SG4',9,0,0),
('SG4',10,3,0),
('SG4',11,5,0),
('SG4',12,5770,0),
('SG4',13,9,0),
('SG4',14,4059,0),
('SG4',15,11,0),
('SG4',16,2,0),
('SG4',17,13637,1),
('SG4',24,0,0),
('SG5',1,8588,1),
('SG5',2,14626,1),
('SG5',3,82,0),
('SG5',4,8123,0),
('SG5',5,69389,4),
('SG5',6,0,0),
('SG5',7,470,0),
('SG5',8,762,0),
('SG5',9,0,0),
('SG5',10,5,0),
('SG5',11,7,0),
('SG5',12,11609,1),
('SG5',13,11203,1),
('SG5',14,50,0),
('SG5',15,17,0),
('SG5',16,11,0),
('SG5',17,7427,0),
('SG5',24,0,0),
('SG6',1,5098,0),
('SG6',2,18011,1),
('SG6',3,14351,1),
('SG6',4,9955,1),
('SG6',5,41871,2),
('SG6',6,0,0),
('SG6',7,47,0),
('SG6',8,11850,1),
('SG6',9,0,0),
('SG6',10,6,0),
('SG6',11,15,0),
('SG6',12,4682,0),
('SG6',13,43,0),
('SG6',14,11,0),
('SG6',15,3,0),
('SG6',16,0,0),
('SG6',17,10097,1),
('SG6',24,0,0)
) AS v(code, party_id, votes, seats) JOIN ref.electoral_area ea ON ea.code = v.code JOIN ref.party p ON p.id = v.party_id
ON CONFLICT (election_id, electoral_area_id, party_id) DO UPDATE SET valid_votes=EXCLUDED.valid_votes, seats_won=EXCLUDED.seats_won, source_document=EXCLUDED.source_document;

-- 4) Target PPP 2029 (SG1 pertahankan 2 kursi; SG2-SG4 & SG6 pertahankan; SG5 REBUT)
INSERT INTO field.dapil_target (election_id, electoral_area_id, target_seats, target_votes, baseline_votes, min_votes, gap_votes, status, method, notes)
SELECT 2, ea.id, v.tseats, v.target, v.baseline, v.minv, v.gap, v.status, 'Sainte-Lague', v.notes FROM (VALUES
('SG1',2,32824,27911,29307,4913,'PERTAHANKAN','Pangarengan/Sampang/Torjun — pertahankan 2 kursi'),
('SG2',1,16173,13752,14440,2421,'PERTAHANKAN','Jrengik/Sreseh/Tambelangan — pertahankan 1 kursi'),
('SG3',1,15011,12765,13403,2246,'PERTAHANKAN','Banyuates/Ketapang — pertahankan 1 kursi'),
('SG4',1,16037,13637,14319,2400,'PERTAHANKAN','Sokobanah/Karang Penang — pertahankan 1 kursi'),
('SG5',1,10100,7427,9018,2673,'REBUT','Camplong/Omben — rebut kursi pertama'),
('SG6',1,11874,10097,10602,1777,'PERTAHANKAN','Kedungdung/Robatal — pertahankan 1 kursi')
) AS v(code, tseats, target, baseline, minv, gap, status, notes) JOIN ref.electoral_area ea ON ea.code = v.code
ON CONFLICT (election_id, electoral_area_id) DO UPDATE SET target_seats=EXCLUDED.target_seats, target_votes=EXCLUDED.target_votes, baseline_votes=EXCLUDED.baseline_votes, min_votes=EXCLUDED.min_votes, gap_votes=EXCLUDED.gap_votes, status=EXCLUDED.status, notes=EXCLUDED.notes;
