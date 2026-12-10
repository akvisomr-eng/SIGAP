# Target DPRD Kabupaten Sampang 2029 — SIGAP 2029

> Sumber baseline: KPU via Wikipedia, artikel "Dewan Perwakilan Rakyat Daerah Kabupaten Sampang" (tabel Hasil pemilihan umum 2024; sumber SK KPU Kab. Sampang No. 587/2024, 20 Mar 2024), akses 10 Des 2026. Data di-commit sebagai `data/jatim/sampang_2024.json`; target di `data/targets_kabkota_2029.json` (digabung dengan Mojokerto + Jember + Bangkalan). Metode: Sainte-Laguë (tanpa PT), pertumbuhan +5%, margin +12%.
>
> **Dapil 2024 (PKPU 6/2023):** SG1 = Pangarengan/Sampang/Torjun (9), SG2 = Jrengik/Sreseh/Tambelangan (6), SG3 = Banyuates/Ketapang (8), SG4 = Sokobanah/Karang Penang (7), SG5 = Camplong/Omben (8), SG6 = Kedungdung/Robatal (7) — total 45.
>
> Kab/kota **tidak** terikat ambang batas parlemen.

## Baseline 2024 — 6 dapil, 45 kursi, suara sah 734.692

| Dapil | Wilayah | Kursi | Suara sah | PPP | % | Kursi PPP |
|---|---|---|---|---|---|---|
| Sampang 1 | Pangarengan, Sampang, Torjun | 9 | 137.151 | 27.911 | 20,35% | 2 |
| Sampang 2 | Jrengik, Sreseh, Tambelangan | 6 | 94.318 | 13.752 | 14,58% | 1 |
| Sampang 3 | Banyuates, Ketapang | 8 | 136.963 | 12.765 | 9,32% | 1 |
| Sampang 4 | Sokobanah, Karang Penang | 7 | 117.851 | 13.637 | 11,57% | 1 |
| Sampang 5 | Camplong, Omben | 8 | 132.369 | 7.427 | 5,61% | 0 |
| Sampang 6 | Kedungdung, Robatal | 7 | 116.040 | 10.097 | 8,70% | 1 |
| **Σ** | | **45** | **734.692** | **85.589** | **11,65%** | **6** |

Validasi: Sainte-Laguë recompute per dapil → total kursi: NasDem 15, PPP 6, PKB 5, PDIP 4, PKS 4, PAN 3, Gerindra 3, Demokrat 2, Hanura 1, Golkar 1, PBB 1 = 45 — **identik dengan infobox resmi**. Kolom per partai juga cocok dengan baris "Jumlah" tabel (mis. NasDem 259.304, PPP 85.589, grand total 734.692).

Catatan: PPP memegang **Wakil Ketua I DPRD Sampang 2024–2029** (Moh. Iqbal Fathoni). SG1 adalah basis suara PPP terkuat kedua se-Madura setelah BK4.

## Target 2029 (7 kursi: SG1 pertahankan 2, sisanya 1 per dapil)

| Dapil | Min. Sainte-Laguë | Target (margin 12%) | Gap vs 2024 | Status |
|---|---|---|---|---|
| Sampang 1 (2 kursi) | 29.307 | **32.824** | +4.913 | PERTAHANKAN |
| Sampang 2 | 14.440 | **16.173** | +2.421 | PERTAHANKAN |
| Sampang 3 | 13.403 | **15.011** | +2.246 | PERTAHANKAN |
| Sampang 4 | 14.319 | **16.037** | +2.400 | PERTAHANKAN |
| Sampang 5 | 9.018 | **10.100** | +2.673 | **REBUT** |
| Sampang 6 | 10.602 | **11.874** | +1.777 | PERTAHANKAN |
| **Σ 7 kursi** | | **102.019** | **+16.430** | |

Catatan: Sampang adalah bagian strategi Madura selaras target provinsi **JTM14** dan DPR RI **JTRI11** (Madura, basis terkuat PPP se-Jatim). PPP Sampang 2024: 85.589 suara (11,65%) — terbesar kedua di Madura setelah Bangkalan (91.694), dengan 6 kursi (terbanyak se-Madura).

## Catatan & verifikasi

1. Data resmi adalah **SK KPU Kabupaten Sampang No. 587/2024** (20 Mar 2024) — sebelum penetapan target per TPS, cocokkan ke Dokumen D Hasil Sampang (jdih.kpu.go.id).
2. Dapil 2024 berbeda urutan dari dapil 2019 (SG3–SG6 campur); jangan pakai peta dapil lama.
3. Est. TPS: belum masuk DB (butuh DPT per desa/kelurahan) — `docs/IMPORT_TPS.md`.
4. Sisa Madura: Pamekasan, Sumenep (pola ekstraksi sama).

## Langkah berikutnya

1. ✅ Data masuk DB (`supabase/migrations/20261210000005_sampang_2024.sql`, sudah diterapkan): `ref.regency` (3527), `ref.electoral_area` (SG1–SG6), `ref.area_total`, `ref.party_result` (108 baris), `field.dapil_target` (election_id=2: SG1 2 kursi + SG2–SG4 & SG6 PERTAHANKAN + SG5 REBUT).
2. ✅ Dashboard: tab Kab/Kota menampilkan Mojokerto + Jember + Bangkalan + Sampang dengan filter wilayah.
3. Pamekasan → Sumenep; lalu turun target per kecamatan/TPS setelah DPT masuk.
