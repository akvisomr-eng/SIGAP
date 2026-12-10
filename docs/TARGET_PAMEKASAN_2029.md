# Target DPRD Kabupaten Pamekasan 2029 — SIGAP 2029

> Sumber baseline: KPU via Wikipedia, artikel "Dewan Perwakilan Rakyat Daerah Kabupaten Pamekasan" (tabel Hasil pemilihan umum 2024; sumber SK KPU Kab. Pamekasan No. 602/2024, diubah dengan No. 820/2024, 28 Jul 2024), akses 10 Des 2026. Data di-commit sebagai `data/jatim/pamekasan_2024.json`; target di `data/targets_kabkota_2029.json` (digabung dengan Mojokerto + Jember + Bangkalan + Sampang). Metode: Sainte-Laguë (tanpa PT), pertumbuhan +5%, margin +12%.
>
> **Dapil 2019 == 2024:** PM1 = Pamekasan/Tlanakan (8), PM2 = Palengaan/Proppo (9), PM3 = Batu Marmar/Pasean/Waru (10), PM4 = Kadur/Pakong/Pegantenan (9), PM5 = Galis/Larangan/Pademawu (9) — total 45.
>
> Kab/kota **tidak** terikat ambang batas parlemen.

## Baseline 2024 — 5 dapil, 45 kursi, suara sah 618.924

| Dapil | Wilayah | Kursi | Suara sah | PPP | % | Kursi PPP |
|---|---|---|---|---|---|---|
| Pamekasan 1 | Pamekasan, Tlanakan | 8 | 102.082 | 9.075 | 8,89% | 1 |
| Pamekasan 2 | Palengaan, Proppo | 9 | 129.103 | 17.921 | 13,88% | 1 |
| Pamekasan 3 | Batu Marmar, Pasean, Waru | 10 | 151.756 | 40.580 | 26,74% | 2 |
| Pamekasan 4 | Kadur, Pakong, Pegantenan | 9 | 115.941 | 31.108 | 26,83% | 2 |
| Pamekasan 5 | Galis, Larangan, Pademawu | 9 | 120.042 | 10.846 | 9,04% | 1 |
| **Σ** | | **45** | **618.924** | **109.530** | **17,70%** | **7** |

Validasi: Sainte-Laguë recompute per dapil → total kursi: PPP 7, PKB 7, Demokrat 7, PBB 6, PKS 4, NasDem 4, Golkar 3, Gelora 2, Gerindra 2, PDIP 2, PAN 1 = 45 — **identik dengan infobox resmi**. Kolom per partai juga cocok dengan baris "Jumlah" tabel (PDIP 36.154, PPP 109.530, grand total 618.924).

**Ketua DPRD Pamekasan 2024–2029: Ali Masykur (PPP).** PPP bersama PKB & Demokrat adalah partai besar di Pamekasan.

## Target 2029 (7 kursi: pertahankan yang ada)

| Dapil | Min. Sainte-Laguë | Target (margin 12%) | Gap vs 2024 | Status |
|---|---|---|---|---|
| Pamekasan 1 | 9.529 | **10.672** | +1.597 | PERTAHANKAN |
| Pamekasan 2 | 18.817 | **21.075** | +3.154 | PERTAHANKAN |
| Pamekasan 3 (2 kursi) | 42.609 | **47.722** | +7.142 | PERTAHANKAN |
| Pamekasan 4 (2 kursi) | 32.663 | **36.583** | +5.475 | PERTAHANKAN |
| Pamekasan 5 | 11.388 | **12.755** | +1.909 | PERTAHANKAN |
| **Σ 7 kursi** | | **128.807** | **+19.277** | |

Catatan: PM3 (26,74%) & PM4 (26,83%) adalah basis PPP terkuat di Madura setelah BK4/SG1 — target 2 kursi di masing-masing dapil. Pamekasan adalah bagian strategi Madura selaras target provinsi **JTM14** dan DPR RI **JTRI11** (Madura, basis terkuat PPP se-Jatim).

## Catatan & verifikasi

1. Data resmi adalah **SK KPU Kabupaten Pamekasan No. 602/2024**, diubah dengan **No. 820/2024** (28 Jul 2024) — sebelum penetapan target per TPS, cocokkan ke Dokumen D Hasil Pamekasan (jdih.kpu.go.id).
2. Dapil 2019 == 2024 (berbeda dari Bangkalan & Sampang) — peta dapil tetap berlaku.
3. Est. TPS: belum masuk DB (butuh DPT per desa/kelurahan) — `docs/IMPORT_TPS.md`.
4. Sisa Madura: Sumenep (pola ekstraksi sama).

## Langkah berikutnya

1. ✅ Data masuk DB (`supabase/migrations/20261210000006_pamekasan_2024.sql`, sudah diterapkan): `ref.regency` (3528), `ref.electoral_area` (PM1–PM5), `ref.area_total`, `ref.party_result` (90 baris), `field.dapil_target` (election_id=2: PM3 & PM4 2 kursi + PM1/PM2/PM5).
2. ✅ Dashboard: tab Kab/Kota menampilkan Mojokerto + Jember + Bangkalan + Sampang + Pamekasan dengan filter wilayah.
3. Sumenep; lalu turun target per kecamatan/TPS setelah DPT masuk.
