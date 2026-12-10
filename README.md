# SIGAP 2029 — Strategi Pemenangan PPP Mojokerto

Dashboard & data pemenangan PPP untuk Mojokerto (Kab./Kota) + JTM10 (DPRD Provinsi) + JTM VIII (DPR RI) 2029.

## Isi repo

- `web/index.html` — dashboard interaktif (dibangun dari `web/template.html` + `data/targets_2029.json` via `scripts/build_dashboard.py`): filter status dapil, grafik 2024 vs target, export CSV, estimasi TPS. Buka langsung di browser.
- `data/targets_2029.json` — data target 2029 per dapil (dipakai dashboard).
- `docs/TARGET_2029.md` — ringkasan target per dapil + estimasi TPS.
- `docs/STRATEGI_PPP_MOJOKERTO_2029.md` — strategi detail per dapil, timeline, risiko.
- `docs/PARLIAMENTARY_THRESHOLD_2029.md` — aturan PT 2029 (MK 116/PUU-XXI/2023) & implikasinya.
- `docs/IMPORT_TPS.md` — cara import master TPS/DPT dan memecah target per TPS.
- `scripts/calculate_targets.py` — Sainte-Laguë + estimasi TPS.
- `scripts/allocate_tps_targets.py` — pecah target dapil → per TPS (dry-run/SQL).
- `scripts/build_dashboard.py` — generate `web/index.html`.
- `supabase/migrations/20261210000000_dapil_target.sql` — DDL field.dapil_target + seed target, JTM10 2024, struktur DPW/DPC/PAC.

## Sumber data

Supabase **SIGAP 2029** (`tigjhztpyemihxqawatj`, ap-northeast-1): schema `ref` (party, party_result, area_total, electoral_area), `field` (tps_target, dapil_target), `core` (party_unit).

Baseline Pemilu 2024 + hasil JTM10 dari Model D Hasil Provinsi Jatim.

## Ringkasan

- 2024: 239.286 suara / 5 kursi resmi DPRD kab/kota Mojokerto (+ 0 kursi JTM8 karena gagal PT 4% nasional).
- Target 2029: **311.888 suara / 12 kursi** (gap +72.602): 5 mempertahankan + rebut MJ4/KM1/KM2/JTM10/JTM8 + naik MJ5/KM3 kursi ke-2.

Prioritas: KM1, KM3 (kursi ke-2), MJ4, KM2, MJ1, MJ3 — lalu JTM10 & JTM8 (butuh Jombang + PT 4% nasional).
