# Target DPRD Kabupaten Sumenep 2029 — SIGAP 2029

> Sumber baseline: KPU via Wikipedia, artikel "Dewan Perwakilan Rakyat Daerah Kabupaten Sumenep" (tabel Hasil pemilihan umum 2024; sumber SK KPU Kab. Sumenep No. 1105/2024, 20 Mar 2024), akses 10 Des 2026. Data di-commit sebagai `data/jatim/sumenep_2024.json`; target di `data/targets_kabkota_2029.json` (digabung dengan Mojokerto + Jember + Bangkalan + Sampang + Pamekasan). Metode: Sainte-Laguë (tanpa PT), pertumbuhan +5%, margin +12%.
>
> **Dapil 2024 (PKPU 6/2023, 8 dapil — berbeda dari 2019 yang 7 dapil):** SM1 = Kota Sumenep/Kalianget/Talango/Batuan (7), SM2 = Bluto/Saronggi/Lenteng/Giligenteng (7), SM3 = Guluk-Guluk/Ganding/Pragaan (7), SM4 = Ambunten/Pasongsongan/Rubaru (6), SM5 = Manding/Dasuk/Batuputih (5), SM6 = Batang Batang/Dungkek/Gapura (6), SM7 = Gayam/Nonggunong/Raas/Masalembu (5), SM8 = Arjasa/Sapeken/Kangayan (7) — total 50.
>
> Kab/kota **tidak** terikat ambang batas parlemen.

## Baseline 2024 — 8 dapil, 50 kursi, suara sah 747.217

| Dapil | Wilayah | Kursi | Suara sah | PPP | % | Kursi PPP |
|---|---|---|---|---|---|---|
| Sumenep 1 | Kota Sumenep, Kalianget, Talango, Batuan | 7 | 102.527 | 7.969 | 7,77% | 1 |
| Sumenep 2 | Bluto, Saronggi, Lenteng, Giligenteng | 7 | 112.161 | 6.749 | 6,02% | 0 |
| Sumenep 3 | Guluk-Guluk, Ganding, Pragaan | 7 | 108.118 | 8.146 | 7,53% | 1 |
| Sumenep 4 | Ambunten, Pasongsongan, Rubaru | 6 | 91.021 | 14.544 | 15,98% | 1 |
| Sumenep 5 | Manding, Dasuk, Batuputih | 5 | 71.812 | 5.738 | 7,99% | 0 |
| Sumenep 6 | Batang Batang, Dungkek, Gapura | 6 | 85.008 | 13.092 | 15,40% | 1 |
| Sumenep 7 | Gayam, Nonggunong, Raas, Masalembu | 5 | 68.295 | 6.957 | 10,19% | 1 |
| Sumenep 8 | Arjasa, Sapeken, Kangayan | 7 | 108.275 | 8.752 | 8,08% | 1 |
| **Σ** | | **50** | **747.217** | **71.947** | **9,63%** | **6** |

Validasi: Sainte-Laguë recompute per dapil → total kursi: PDIP 11, PKB 10, Demokrat 7, NasDem 5, PAN 5, PPP 6, Gerindra 2, Hanura 1, PBB 1, PKS 2 = 50 — **identik dengan infobox resmi**. Kolom per partai juga cocok dengan baris "Jumlah" tabel (PKB 142.718, PDIP 173.360, PAN 71.037, PPP 71.947, grand total 747.217).

**Wakil Ketua II DPRD Sumenep 2024–2029: M. Syukri (PPP).**

## Target 2029 (8 kursi: 1 per dapil)

| Dapil | Min. Sainte-Laguë | Target (margin 12%) | Gap vs 2024 | Status |
|---|---|---|---|---|
| Sumenep 1 | 8.367 | **9.371** | +1.402 | PERTAHANKAN |
| Sumenep 2 | 9.019 | **10.101** | +3.352 | **REBUT** |
| Sumenep 3 | 8.553 | **9.579** | +1.433 | PERTAHANKAN |
| Sumenep 4 | 15.271 | **17.104** | +2.560 | PERTAHANKAN |
| Sumenep 5 | 6.195 | **6.938** | +1.200 | **REBUT** |
| Sumenep 6 | 13.747 | **15.397** | +2.305 | PERTAHANKAN |
| Sumenep 7 | 7.305 | **8.182** | +1.225 | PERTAHANKAN |
| Sumenep 8 | 9.190 | **10.293** | +1.541 | PERTAHANKAN |
| **Σ 8 kursi** | | **86.965** | **+15.018** | |

Catatan: Sumenep melengkapi **Madura 4/4** (Bangkalan 91.694 → Sampang 85.589 → Pamekasan 109.530 → Sumenep 71.947 = 358.760 suara, 24 kursi 2024; target 2029: 28 kursi, Σ 426.915, gap +68.155), selaras target provinsi **JTM14** dan DPR RI **JTRI11** (Madura, basis terkuat PPP se-Jatim). SM5 adalah celah termurah di Madura (+1.200).

## Catatan & verifikasi

1. Data resmi adalah **SK KPU Kabupaten Sumenep No. 1105/2024** (20 Mar 2024) — sebelum penetapan target per TPS, cocokkan ke Dokumen D Hasil Sumenep (jdih.kpu.go.id).
2. Dapil 2024 berbeda dari 2019 (7 → 8 dapil; SM5 = Manding/Dasuk/Batuputih 5 kursi; SM7 = kepulauan); jangan pakai peta dapil lama.
3. Est. TPS: belum masuk DB (butuh DPT per desa/kelurahan) — `docs/IMPORT_TPS.md`.

## Langkah berikutnya

1. ✅ Data masuk DB (`supabase/migrations/20261210000007_sumenep_2024.sql`, sudah diterapkan): `ref.regency` (3529), `ref.electoral_area` (SM1–SM8), `ref.area_total`, `ref.party_result` (144 baris), `field.dapil_target` (election_id=2: 1 kursi per dapil; SM2 & SM5 REBUT).
2. ✅ Dashboard: tab Kab/Kota menampilkan Mojokerto + Jember + Madura 4/4 dengan filter wilayah.
3. Madura selesai — lanjut Tapal Kuda: Lumajang, Banyuwangi, Bondowoso, Situbondo (urutan `docs/JATIM_SCOPE.md`).
