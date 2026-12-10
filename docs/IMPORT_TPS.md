# Import Data TPS & Pemecahan Target per TPS

Target dapil (`field.dapil_target`) perlu dipecah menjadi `field.tps_target` agar kader/saksi TPS punya angka konkret. Prasyarat: **master TPS + DPT nyata dari KPU** — saat ini DB baru berisi 2 TPS contoh ([CONTOH]) di MJ4.

## 1. Ambil data dari KPU

- Kab. Mojokerto: Pemilu 2024 = **1.618 TPS**, DPT **845.926** pemilih, 304 desa/kelurahan (Disway Mojokerto, 20 Sep 2024).
- Kota Mojokerto: Pemilu 2024 = **394 TPS** (390 TPS umum + 4 TPS lokasi khusus), DPT ≈ **105.313** pemilih (RRI/beritajatim.com).
- Sumber resmi: Keputusan KPU Kab/Kota tentang DPT, atau portal `jatim.kpu.go.id` / cekdptonline.kpu.go.id. Minta rekap per TPS (code, desa/kelurahan, DPT).

## 2. Isi tabel TPS di DB

Kolom wajib: `ref.tps(code, village_id, electoral_area_id, name, dpt_count)` + master desa `ref.village` + relasi `ref.electoral_area_village`.

Urutan: import `ref.village` (seluruh desa Kab+Kota) → `ref.electoral_area_village` → `ref.tps` → baru alokasikan target.

## 3. Siapkan `data/tps_master.csv`

```csv
tps_id,dapil_code,dpt,baseline_votes
910001,MJ4,410,142
```

- `tps_id` = `ref.tps.id` setelah import.
- `dapil_code` = MJ1..KM3 (JTRI8/JTM10 dilewati script — lintas wilayah, pecah setelah data Jombang masuk).
- `baseline_votes` = suara PPP 2024 di TPS itu (0 jika belum ada).

## 4. Jalankan alokator

```bash
python3 scripts/allocate_tps_targets.py                 # dry-run ke stdout
python3 scripts/allocate_tps_targets.py --write-sql docs/TPS_TARGET_INSERT.sql
```

Alokasi proporsional terhadap DPT; sisa pembulatan dialokasikan ke TPS ber-DPT terbesar.

## 5. Terapkan SQL

Review `docs/TPS_TARGET_INSERT.sql`, lalu jalankan via Supabase `execute_query` atau migration. Verifikasi:

```sql
SELECT ea.code, SUM(t.target_votes) AS total_tps, dt.target_votes AS target_dapil
FROM field.tps_target t
JOIN ref.tps tp ON tp.id = t.tps_id
JOIN ref.electoral_area ea ON ea.id = tp.electoral_area_id
JOIN field.dapil_target dt ON dt.electoral_area_id = ea.id AND dt.election_id = 2
WHERE t.election_id = 2
GROUP BY ea.code, dt.target_votes
ORDER BY ea.code;
-- total_tps harus = target_dapil per dapil
```

## Catatan

- Alokasi asumsi TPS punya DPT & partisipasi seragam. Setelah data riil masuk, koreksi manual TPS basis (target lebih tinggi) vs TPS lemah sesuai skor internal DPP.
- `baseline_votes` dari Form C1/DAA-TPS 2024 akan membuat progres 2024→2029 per TPS bisa dilacak di dashboard.
