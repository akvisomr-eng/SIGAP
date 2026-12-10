# SIGAP 2029 — Strategi Pemenangan PPP Mojokerto

Dashboard & data pemenangan PPP untuk Mojokerto (Kab./Kota) + JTM10 (DPRD Provinsi) + JTM VIII (DPR RI) 2029.

## Isi repo

- `web/index.html` — dashboard interaktif (target per dapil, filter status, Sainte-Laguë detail). Buka langsung di browser.
- `data/targets_2029.json` — data target 2029 per dapil (dipakai dashboard).
- `docs/TARGET_2029.md` — ringkasan target per dapil.
- `docs/STRATEGI_PPP_MOJOKERTO_2029.md` — strategi detail per dapil, timeline, risiko.
- `scripts/calculate_targets.py` — skrip Sainte-Laguë yang menghasilkan target 2029 dari baseline 2024.
- `supabase/migrations/20261210000000_dapil_target.sql` — DDL + seed target dapil, hasil JTM10 2024, struktur DPW/DPC/PAC (21 PAC).

## Sumber data

Supabase **SIGAP 2029** (`tigjhztpyemihxqawatj`, ap-northeast-1): schema `ref` (party, party_result, area_total, electoral_area), `field` (tps_target, dapil_target), `core` (party_unit).

Baseline Pemilu 2024 + hasil JTM10 dari Model D Hasil Provinsi Jatim.

## Ringkasan

- 2024: 239.286 suara / 5 kursi resmi DPRD kab/kota Mojokerto (+ 0 kursi JTM8 karena gagal PT 4% nasional).
- Target 2029: **311.888 suara / 12 kursi** (gap +72.602): 5 mempertahankan + rebut MJ4/KM1/KM2/JTM10/JTM8 + naik MJ5/KM3 kursi ke-2.

Prioritas: KM1, KM3 (kursi ke-2), MJ4, KM2, MJ1, MJ3 — lalu JTM10 & JTM8 (butuh Jombang + PT 4% nasional).
