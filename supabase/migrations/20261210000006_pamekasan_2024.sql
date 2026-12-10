-- SIGAP 2029: data DPRD Kabupaten Pamekasan 2024 (5 dapil) + target 2029
-- Sumber: KPU via Wikipedia (SK KPU Kab. Pamekasan 602/2024, diubah 820/2024, 28 Jul 2024). Sainte-Laguë recompute = 45 kursi = infobox resmi.

-- 0) Master wilayah: Kabupaten Pamekasan (BPS 3528)
INSERT INTO ref.regency (id, province_id, code, name, kind) VALUES (3528, 35, '3528', 'Kabupaten Pamekasan', 'kabupaten') ON CONFLICT (id) DO NOTHING;

-- 1) Dapil DPRD Kab. Pamekasan (2019 == 2024)
INSERT INTO ref.electoral_area (body_level, code, name, regency_id, seat_count) VALUES
('dprd_kabkota','PM1','Pamekasan 1 (DPRD Kab. Pamekasan)',3528,8),
('dprd_kabkota','PM2','Pamekasan 2 (DPRD Kab. Pamekasan)',3528,9),
('dprd_kabkota','PM3','Pamekasan 3 (DPRD Kab. Pamekasan)',3528,10),
('dprd_kabkota','PM4','Pamekasan 4 (DPRD Kab. Pamekasan)',3528,9),
('dprd_kabkota','PM5','Pamekasan 5 (DPRD Kab. Pamekasan)',3528,9)
ON CONFLICT (code) DO UPDATE SET seat_count=EXCLUDED.seat_count, name=EXCLUDED.name, regency_id=EXCLUDED.regency_id, body_level=EXCLUDED.body_level;

-- 2) Total suara sah per dapil
INSERT INTO ref.area_total (election_id, electoral_area_id, valid_votes, dpt_source)
SELECT 1, id, v.valid_votes, 'KPU via Wikipedia (SK KPU Pamekasan 602/2024, 820/2024)' FROM (VALUES
('PM1',102082),
('PM2',129103),
('PM3',151756),
('PM4',115941),
('PM5',120042)
) AS v(code, valid_votes) JOIN ref.electoral_area ea ON ea.code = v.code
ON CONFLICT (election_id, electoral_area_id) DO UPDATE SET valid_votes=EXCLUDED.valid_votes, dpt_source=EXCLUDED.dpt_source;

-- 3) Hasil per partai per dapil (kursi Sainte-Lague, kab/kota tanpa PT)
INSERT INTO ref.party_result (election_id, electoral_area_id, party_id, valid_votes, seats_won, source_document)
SELECT 1, ea.id, p.id, v.votes, v.seats, 'KPU via Wikipedia (SK KPU Pamekasan 602/2024, 820/2024)'
FROM (VALUES
('PM1',1,10717,1),
('PM1',2,6397,0),
('PM1',3,3711,0),
('PM1',4,11201,1),
('PM1',5,20942,2),
('PM1',6,68,0),
('PM1',7,67,0),
('PM1',8,11930,1),
('PM1',9,33,0),
('PM1',10,87,0),
('PM1',11,19,0),
('PM1',12,5899,0),
('PM1',13,9533,1),
('PM1',14,9530,1),
('PM1',15,77,0),
('PM1',16,2411,0),
('PM1',17,9075,1),
('PM1',24,385,0),
('PM2',1,18437,1),
('PM2',2,4344,0),
('PM2',3,16548,1),
('PM2',4,9307,1),
('PM2',5,1778,0),
('PM2',6,28,0),
('PM2',7,8166,1),
('PM2',8,9675,1),
('PM2',9,164,0),
('PM2',10,181,0),
('PM2',11,10,0),
('PM2',12,6515,0),
('PM2',13,16214,1),
('PM2',14,19755,2),
('PM2',15,8,0),
('PM2',16,31,0),
('PM2',17,17921,1),
('PM2',24,21,0),
('PM3',1,15394,1),
('PM3',2,13675,1),
('PM3',3,366,0),
('PM3',4,213,0),
('PM3',5,12682,1),
('PM3',6,22,0),
('PM3',7,11784,1),
('PM3',8,13593,1),
('PM3',9,13,0),
('PM3',10,348,0),
('PM3',11,11,0),
('PM3',12,3746,0),
('PM3',13,13575,1),
('PM3',14,25685,2),
('PM3',15,14,0),
('PM3',16,13,0),
('PM3',17,40580,2),
('PM3',24,42,0),
('PM4',1,22362,2),
('PM4',2,7423,1),
('PM4',3,10701,1),
('PM4',4,999,0),
('PM4',5,7095,0),
('PM4',6,24,0),
('PM4',7,571,0),
('PM4',8,6441,0),
('PM4',9,387,0),
('PM4',10,66,0),
('PM4',11,34,0),
('PM4',12,9310,1),
('PM4',13,9329,1),
('PM4',14,9864,1),
('PM4',15,19,0),
('PM4',16,96,0),
('PM4',17,31108,2),
('PM4',24,112,0),
('PM5',1,22216,2),
('PM5',2,3692,0),
('PM5',3,4828,0),
('PM5',4,16557,1),
('PM5',5,9387,1),
('PM5',6,47,0),
('PM5',7,40,0),
('PM5',8,7374,1),
('PM5',9,149,0),
('PM5',10,76,0),
('PM5',11,33,0),
('PM5',12,4163,0),
('PM5',13,28134,2),
('PM5',14,12236,1),
('PM5',15,66,0),
('PM5',16,107,0),
('PM5',17,10846,1),
('PM5',24,91,0)
) AS v(code, party_id, votes, seats) JOIN ref.electoral_area ea ON ea.code = v.code JOIN ref.party p ON p.id = v.party_id
ON CONFLICT (election_id, electoral_area_id, party_id) DO UPDATE SET valid_votes=EXCLUDED.valid_votes, seats_won=EXCLUDED.seats_won, source_document=EXCLUDED.source_document;

-- 4) Target PPP 2029 (PM1/PM2/PM5 pertahankan 1 kursi; PM3 & PM4 pertahankan 2 kursi)
INSERT INTO field.dapil_target (election_id, electoral_area_id, target_seats, target_votes, baseline_votes, min_votes, gap_votes, status, method, notes)
SELECT 2, ea.id, v.tseats, v.target, v.baseline, v.minv, v.gap, v.status, 'Sainte-Lague', v.notes FROM (VALUES
('PM1',1,10672,9075,9529,1597,'PERTAHANKAN','Pamekasan/Tlanakan — pertahankan 1 kursi'),
('PM2',1,21075,17921,18817,3154,'PERTAHANKAN','Palengaan/Proppo — pertahankan 1 kursi'),
('PM3',2,47722,40580,42609,7142,'PERTAHANKAN','Batu Marmar/Pasean/Waru — pertahankan 2 kursi'),
('PM4',2,36583,31108,32663,5475,'PERTAHANKAN','Kadur/Pakong/Pegantenan — pertahankan 2 kursi'),
('PM5',1,12755,10846,11388,1909,'PERTAHANKAN','Galis/Larangan/Pademawu — pertahankan 1 kursi')
) AS v(code, tseats, target, baseline, minv, gap, status, notes) JOIN ref.electoral_area ea ON ea.code = v.code
ON CONFLICT (election_id, electoral_area_id) DO UPDATE SET target_seats=EXCLUDED.target_seats, target_votes=EXCLUDED.target_votes, baseline_votes=EXCLUDED.baseline_votes, min_votes=EXCLUDED.min_votes, gap_votes=EXCLUDED.gap_votes, status=EXCLUDED.status, notes=EXCLUDED.notes;
