# SIGAP 2029 — Pemenangan PPP Se-Jawa Timur

Dashboard, data, dan strategi untuk pemenangan **DPW PPP Jawa Timur** 2029: DPR RI, DPRD Provinsi (14 dapil), dan DPRD Kab/Kota (pilot Kota/Kabupaten Mojokerto — 37 kab/kota lain menyusul).

## Isi repo

- `web/index.html` — dashboard (di-generate dari `web/template.html` + data targets): tab **DPRD Provinsi Jatim (14 dapil)** dan **Mojokerto kab/kota (pilot)**; filter status, grafik 2024 vs target, export CSV, estimasi TPS (Mojokerto).
- `data/jatim/dprd_provinsi_2024.json` — suara per partai/dapil DPRD Provinsi 2024 (sumber KPU via Wikipedia) — Sainte-Laguë recompute = 4 kursi PPP 2024 = hasil resmi.
- `data/targets_dprd_provinsi_2029.json` — target PPP 2029 provinsi (7 kursi inti, gap +174.911; stretch 8 kursi).
- `docs/TARGET_DPRD_PROVINSI_2029.md` — target & prioritas dapil provinsi.
- `docs/STRATEGI_DPW_JATIM_2029.md` — strategi eksekutif se-Jawa Timur.
- `docs/JATIM_SCOPE.md` — tracker cakupan data (provinsi ✅, DPR RI 1/11 ⚠️, kab/kota 1/38 ⚠️).
- `data/targets_2029.json`, `docs/TARGET_2029.md`, `docs/STRATEGI_PPP_MOJOKERTO_2029.md` — Mojokerto (pilot kab/kota).
- `docs/PARLIAMENTARY_THRESHOLD_2029.md` — aturan PT 2029 (MK 116/PUU-XXI/2023; PPP usul 2,5%; berlaku hanya untuk DPR RI).
- `docs/IMPORT_TPS.md`, `scripts/allocate_tps_targets.py` — pemecahan target dapil → per TPS.
- `scripts/calculate_targets.py` (Mojokerto + JTRI8/JTM10), `scripts/calculate_targets_provinsi.py`, `scripts/build_provinsi_dataset.py`, `scripts/build_dashboard.py`.
- `supabase/migrations/20261210000000_dapil_target.sql` (Mojokerto + JTRI8/JTM10 + struktur PAC), `20261210000001_provinsi_jatim.sql` (DPRD Provinsi 14 dapil + perbaikan tabrakan kode JTRI8).

## Ringkasan target 2029 (inti)

| Level | 2024 | Target inti 2029 | Status |
|---|---|---|---|
| DPR RI (Jawa Timur) | 0 kursi (PT hangus) | 1 kursi (JTRI8, 137.068 suara)* | ⚠️ butuh PT nasional |
| DPRD Provinsi | 4 kursi (978.008 suara) | **7 kursi** (979.960 suara; 4 pertahankan + rebut JTM13/JTM6/JTM10) | ✅ data lengkap |
| DPRD Kab/Kota Mojokerto | 5 kursi | **8 kursi kab/kota** (+KM1/KM2/MJ4 rebut; MJ5/KM3 naik) + JTM10 ikut upgrade | ✅ data lengkap (pilot) |

\* Hanya berarti jika PPP lolos ambang batas parlemen 2029 (belum final, lihat dokumen PT). Kursi DPRD tidak terikat PT.

## Cara pakai

```bash
python3 scripts/calculate_targets.py          # Mojokerto + JTRI8/JTM10
python3 scripts/calculate_targets_provinsi.py # DPRD Provinsi
python3 scripts/build_dashboard.py            # web/index.html
python3 -m http.server 8080 --directory web   # preview
```

Supabase: SQL via Supabase `execute_query` (atau jalankan kedua migration berurutan).
