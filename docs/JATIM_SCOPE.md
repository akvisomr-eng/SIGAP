# Status Cakupan Data SIGAP 2029 — Jawa Timur

> Tujuan: **pemenangan DPW PPP se-Jawa Timur** — DPR RI, DPRD Provinsi, DPRD Kab/Kota.
> Update: 10 Desember 2026. Metode target: Sainte-Laguë (asumi pertumbuhan +5%, margin +12%).

## Tingkat Provinsi (DPRD Prov. Jatim) — ✅ LENGKAP (14/14 dapil)

Sumber: KPU (Model D Hasil Provinsi Jatim) via Wikipedia, 10 Des 2026. Sainte-Laguë recompute = 4 kursi PPP (JTM3, JTM4, JTM5, JTM14) = hasil resmi.

- Data di DB: `ref.party_result` (252 baris), `ref.area_total` (14 baris), `field.dapil_target` (7 inti + 1 stretch).
- Data di repo: `data/jatim/dprd_provinsi_2024.json`, `data/targets_dprd_provinsi_2029.json`, `docs/TARGET_DPRD_PROVINSI_2029.md`.
- Target inti: **7 kursi** (pertahankan 4 + rebut JTM13/JTM6/JTM10), gap +174.911 suara. Stretch JTM12 → 8 kursi.

## Tingkat DPR RI — ✅ LENGKAP (11/11 dapil, 87 kursi)

Sumber: KPU via Wikipedia, tabel "Hasil pemilihan umum 2024" (akses 10 Des 2026). Sainte-Laguë recompute divalidasi dua arah: kursi potensial PPP (JTRI3/JTRI8/JTRI11) sama persis dengan 3 kursi hangus karena PT, dan susunan alokasi resmi (tanpa partai di bawah PT) cocok dengan hasil nyata termasuk 87 total kursi.

- Data di repo: `data/jatim/dpr_ri_2024.json`, `data/targets_dpr_ri_2029.json`, `docs/TARGET_DPR_RI_2029.md`.
- Data di DB (`supabase/migrations/20261210000002_dpr_ri_jatim.sql` — sudah diterapkan via execute_query): `ref.electoral_area` (11 baris, JTRI8 = id 10 yang diperbaiki), `ref.party_result` (198 baris, kursi resmi), `ref.area_total` (11 baris), `field.dapil_target` (JTRI3/JTRI8/JTRI11, election_id=2).
- **PPP 2024: 1.203.974 suara (5,11%), 0 kursi resmi** (3 kursi hangus PT — Putusan MK 116/PUU-XXI/2023).
- **Target 2029 (skenario PT lolos): 3 kursi REBUT** — JTRI3 180.235 (+26.974), JTRI8 137.068 (+20.514), JTRI11 480.293 (+71.881); Σ target 797.596, gap +119.369.
- JTRI8 terintegrasi dengan Mojokerto pilot (JTM10 provinsi, DPRD kab/kota). Semua kursi DPR RI hangus jika PPP gagal PT nasional — verifikasi final ke Dokumen D Hasil KPU RI Provinsi Jawa Timur (jatim.kpu.go.id) sebelum penetapan target TPS.

| Dapil | Wilayah | Kursi | PPP 2024 | % | Status 2029 |
|---|---|---|---|---|---|
| JTRI1 | Surabaya, Sidoarjo | 10 | 37.481 | 1,45% | PANTAU |
| JTRI2 | Kab/Kota Pasuruan & Probolinggo | 7 | 74.397 | 4,10% | PANTAU |
| JTRI3 | Banyuwangi, Bondowoso, Situbondo | 7 | 153.261 | 8,68% | **REBUT** (target 180.235) |
| JTRI4 | Lumajang, Jember | 8 | 110.575 | 5,67% | PANTAU |
| JTRI5 | Kab. Malang, Kota Batu, Kota Malang | 8 | 89.288 | 4,19% | PANTAU |
| JTRI6 | Tulungagung, Kab/Kota Blitar, Kab/Kota Kediri | 9 | 70.669 | 2,86% | PANTAU |
| JTRI7 | Pacitan, Ponorogo, Trenggalek, Magetan, Ngawi | 8 | 31.418 | 1,42% | PANTAU |
| JTRI8 | Kab/Kota Mojokerto, Jombang, Nganjuk, Kab/Kota Madiun | 10 | 116.554 | 4,43% | **REBUT** (target 137.068) |
| JTRI9 | Bojonegoro, Tuban | 6 | 25.212 | 1,70% | PANTAU |
| JTRI10 | Lamongan, Gresik | 6 | 86.707 | 5,67% | PANTAU |
| JTRI11 | Bangkalan, Sampang, Pamekasan, Sumenep | 8 | 408.412 | 13,71% | **REBUT** (target 480.293) |

Catatan sumber: Demokrat JTRI1 (130.189 wiki vs 130.129 bisnis.com) selisih 60 suara; JTRI11 PPP detikJatim 408.402 vs beritajatim/wiki 408.412 — dipakai 408.412. Tidak memengaruhi alokasi kursi maupun target.

## Tingkat DPRD Kab/Kota — ⚠️ 6/38 (Mojokerto pilot ✅, Jember ✅, Madura 4/4 ✅)

Jember (7 dapil, 50 kursi): data KPU via Wikipedia (SK KPU Kab. Jember 836/2024 & 914/2024, akses 10 Des 2026). Sainte-Laguë recompute = 50 kursi = infobox resmi (Gerindra 10, PKB 8, PDIP 8, Golkar 6, NasDem 6, PKS 6, PPP 5, PAN 1).

- Data di repo: `data/jatim/jember_2024.json`, `data/targets_kabkota_2029.json` (gabungan MJ/KM + JE), `docs/TARGET_JEMBER_2029.md`, `scripts/build_kabkota_dataset.py`.
- Data di DB (`supabase/migrations/20261210000003_jember_2024.sql` — sudah diterapkan): `ref.regency` (3509), `ref.electoral_area` (JE1–JE7), `ref.party_result` (126 baris), `ref.area_total` (7), `field.dapil_target` (election_id=2: 5 PERTAHANKAN + JE1/JE5 REBUT).
- **PPP 2024: 95.119 suara (6,98%), 5 kursi** (JE2, JE3, JE4, JE6, JE7).
- **Target 2029: 7 kursi** (1 per dapil) — Σ 121.366 suara, gap +26.247; rebut JE1 (+4.727) dan JE5 (+8.196).

Bangkalan (6 dapil, 50 kursi): data KPU via Wikipedia (SK KPU Kab. Bangkalan 869/2024 & 1477/2024, akses 10 Des 2026; dapil 2024 berbeda dari 2019). Sainte-Laguë recompute = 50 kursi = infobox resmi (PKB 9, PDIP 7, Gerindra 6, Golkar 5, PAN 5, PPP 5, NasDem 4, Demokrat 4, Hanura 2, Gelora 1, PKS 1, Perindo 1).

- Data di repo: `data/jatim/bangkalan_2024.json`, `data/targets_kabkota_2029.json` (gabungan MJ/KM + JE + BK), `docs/TARGET_BANGKALAN_2029.md`, `scripts/build_kabkota_dataset.py`.
- Data di DB (`supabase/migrations/20261210000004_bangkalan_2024.sql` — sudah diterapkan): `ref.regency` (3526), `ref.electoral_area` (BK1–BK6), `ref.party_result` (108 baris), `ref.area_total` (6), `field.dapil_target` (election_id=2: 5 PERTAHANKAN + BK5 REBUT).
- **PPP 2024: 91.694 suara (11,99%), 5 kursi** (BK1, BK2, BK3, BK4, BK6 — BK4 basis terkuat 20,89%).
- **Target 2029: 6 kursi** (1 per dapil) — Σ 109.124 suara, gap +17.430; rebut BK5 Burneh/Tanah Merah (+2.796).

Sampang (6 dapil, 45 kursi): data KPU via Wikipedia (SK KPU Kab. Sampang 587/2024, 20 Mar 2024, akses 10 Des 2026). Sainte-Laguë recompute = 45 kursi = infobox resmi (NasDem 15, PPP 6, PKB 5, PDIP 4, PKS 4, PAN 3, Gerindra 3, Demokrat 2, Hanura 1, Golkar 1, PBB 1).

- Data di repo: `data/jatim/sampang_2024.json`, `data/targets_kabkota_2029.json` (gabungan MJ/KM + JE + BK + SG), `docs/TARGET_SAMPANG_2029.md`, `scripts/build_kabkota_dataset.py`.
- Data di DB (`supabase/migrations/20261210000005_sampang_2024.sql` — sudah diterapkan): `ref.regency` (3527), `ref.electoral_area` (SG1–SG6), `ref.party_result` (108 baris), `ref.area_total` (6), `field.dapil_target` (election_id=2: SG1 2 kursi PERTAHANKAN + SG2/SG3/SG4/SG6 + SG5 REBUT).
- **PPP 2024: 85.589 suara (11,65%), 6 kursi** (SG1 ×2, SG2, SG3, SG4, SG6 — SG1 basis terkuat 20,35%).
- **Target 2029: 7 kursi** (SG1 2 kursi + 1 per dapil lain) — Σ 102.019 suara, gap +16.430; rebut SG5 Camplong/Omben (+2.673).

Pamekasan (5 dapil, 45 kursi): data KPU via Wikipedia (SK KPU Kab. Pamekasan 602/2024, diubah 820/2024, 28 Jul 2024, akses 10 Des 2026; dapil 2019 == 2024). Sainte-Laguë recompute = 45 kursi = infobox resmi (PPP 7, PKB 7, Demokrat 7, PBB 6, PKS 4, NasDem 4, Golkar 3, Gelora 2, Gerindra 2, PDIP 2, PAN 1).

- Data di repo: `data/jatim/pamekasan_2024.json`, `data/targets_kabkota_2029.json` (gabungan MJ/KM + JE + BK + SG + PM), `docs/TARGET_PAMEKASAN_2029.md`, `scripts/build_kabkota_dataset.py`.
- Data di DB (`supabase/migrations/20261210000006_pamekasan_2024.sql` — sudah diterapkan): `ref.regency` (3528), `ref.electoral_area` (PM1–PM5), `ref.party_result` (90 baris), `ref.area_total` (5), `field.dapil_target` (election_id=2: PM3 & PM4 2 kursi PERTAHANKAN + PM1/PM2/PM5).
- **PPP 2024: 109.530 suara (17,70%), 7 kursi** (PM1 ×1, PM2 ×1, PM3 ×2, PM4 ×2, PM5 ×1 — PM4 terkuat 26,83%). **Ketua DPRD Pamekasan 2024–2029: Ali Masykur (PPP).**
- **Target 2029: 7 kursi** (pertahankan: PM3 & PM4 masing-masing 2; Σ 128.807 suara, gap +19.277).

Sumenep (8 dapil, 50 kursi): data KPU via Wikipedia (SK KPU Kab. Sumenep 1105/2024, 20 Mar 2024, akses 10 Des 2026; dapil 2024 = 8 dapil, berbeda dari 2019 (7 dapil)). Sainte-Laguë recompute = 50 kursi = infobox resmi (PDIP 11, PKB 10, Demokrat 7, NasDem 5, PAN 5, PPP 6, Gerindra 2, Hanura 1, PBB 1, PKS 2).

- Data di repo: `data/jatim/sumenep_2024.json`, `data/targets_kabkota_2029.json` (gabungan MJ/KM + JE + BK + SG + PM + SM), `docs/TARGET_SUMENEP_2029.md`, `scripts/build_kabkota_dataset.py`.
- Data di DB (`supabase/migrations/20261210000007_sumenep_2024.sql` — sudah diterapkan): `ref.regency` (3529), `ref.electoral_area` (SM1–SM8), `ref.party_result` (144 baris), `ref.area_total` (8), `field.dapil_target` (election_id=2: 1 kursi per dapil; SM2 & SM5 REBUT).
- **PPP 2024: 71.947 suara (9,63%), 6 kursi** (SM1, SM3, SM4, SM6, SM7, SM8). **Wakil Ketua II DPRD Sumenep 2024–2029: M. Syukri (PPP).**
- **Target 2029: 8 kursi** (1 per dapil) — Σ 86.965 suara, gap +15.018; rebut SM2 Bluto/Saronggi/Lenteng (+3.352) dan SM5 Manding/Dasuk/Batuputih (+1.200).

**Madura lengkap 4/4.** Total PPP Madura 2024: Bangkalan 91.694 + Sampang 85.589 + Pamekasan 109.530 + Sumenep 71.947 = **358.760 suara, 24 kursi**. Target 2029: 28 kursi (Σ 426.915, gap +68.155).

Pilot Mojokerto selesai penuh: 8 dapil (MJ1–MJ5, KM1–KM3) — target 10 kursi kab/kota (target JTM10 provinsi & JTRI8 DPR RI tidak digandakan di tab ini) → `docs/TARGET_2029.md`, `docs/STRATEGI_PPP_MOJOKERTO_2029.md`.

32 kab/kota lain belum diisi. Urutan prioritas (selaras target provinsi):

1. ~~**Madura:** Bangkalan, Sampang, Pamekasan, Sumenep~~ ✅ lengkap (target provinsi JTM14, DPR RI JTRI11)
2. **Tapal Kuda:** Lumajang, Banyuwangi, Bondowoso, Situbondo, Probolinggo, Pasuruan (target provinsi JTM3/4/5)
3. **Malang & sekitarnya:** Kota Malang, Kab. Malang, Kota Batu (JTM6)
4. **Pantura:** Lamongan, Gresik, Bojonegoro, Tuban (JTM12/JTM13)
5. **Lainnya:** Surabaya, Sidoarjo, Kediri, Blitar, Tulungagung, Madiun, dan sisanya

Per kabupaten kini bisa diekstrak dari Wikipedia (pola "Dewan Perwakilan Rakyat Daerah Kabupaten X" — tabel Hasil pemilihan umum 2024 + infobox komposisi kursi untuk validasi Sainte-Laguë), seperti Jember, Bangkalan, Sampang, Pamekasan & Sumenep; verifikasi final ke Dokumen D Hasil kab/kota. Tanpa dua sumber itu, target per dapil tidak bisa dihitung — jangan menduga-duga.

## Perbaikan penting (10 Des 2026)

Bug tabrakan kode `JTM8` (DPR RI) vs `JTM8` (DPRD Prov. Kediri) → DPR RI jadi `JTRI8`; data DPR RI dikembalikan utuh; baris provinsi Kediri dibuat terpisah (`id=25`). Detail di `supabase/migrations/20261210000001_provinsi_jatim.sql` (section 0).

## Yang dibutuhkan untuk menuntaskan se-Jatim

1. **Sisa 32 kab/kota** — ekstraksi dari Wikipedia per kabupaten (pola Jember & Madura 4/4: tabel Hasil pemilihan umum 2024 + infobox untuk validasi Sainte-Laguë), diverifikasi ke Dokumen D Hasil kab/kota (PDF/Excel dari KPU kab/kota atau jatim.kpu.go.id).
2. **Verifikasi Dokumen D Hasil KPU RI** untuk 11 dapil DPR RI (rekap ini berbasis Wikipedia/KPU online; Dokumen D adalah otoritatif — jatim.kpu.go.id).
3. Keputusan DPW soal: struktur DPC/PAC se-Jatim diisi kapan; anggaran migrasi data; prioritas kab/kota di luar Mojokerto & Jember.
