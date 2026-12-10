# Target DPRD Kabupaten Jember 2029 — SIGAP 2029

> Sumber baseline: KPU via Wikipedia, artikel "Dewan Perwakilan Rakyat Daerah Kabupaten Jember" (tabel Hasil pemilihan umum 2024; sumber SK KPU Kab. Jember No. 836/2024, diubah dengan 914/2024, 20 Mar/28 Jul 2024), akses 10 Des 2026. Data di-commit sebagai `data/jatim/jember_2024.json`; target di `data/targets_kabkota_2029.json` (digabung dengan Mojokerto). Metode: Sainte-Laguë (tanpa PT), pertumbuhan +5%, margin +12% — sama dengan wilayah lain.
>
> Kab/kota **tidak** terikat ambang batas parlemen.

## Baseline 2024 — 7 dapil, 50 kursi, suara sah 1.362.953

| Dapil | Wilayah | Kursi | Suara sah | PPP | % | Kursi PPP |
|---|---|---|---|---|---|---|
| Jember 1 | Ajung, Kaliwates, Sumbersari, Pakusari | 7 | 200.660 | 10.263 | 5,11% | 0 |
| Jember 2 | Rambipuji, Panti, Sukorambi, Patrang, Arjasa | 7 | 180.453 | 10.975 | 6,08% | 1 |
| Jember 3 | Jelbuk, Kalisat, Ledokombo, Sukowono, Sumberjambe | 6 | 172.666 | 14.219 | 8,23% | 1 |
| Jember 4 | Tempurejo, Mumbulsari, Mayang, Silo | 6 | 165.893 | 13.711 | 8,26% | 1 |
| Jember 5 | Balung, Wuluhan, Ambulu, Jenggawah | 8 | 223.070 | 9.166 | 4,11% | 0 |
| Jember 6 | Jombang, Kencong, Gumukmas, Puger | 7 | 175.639 | 13.933 | 7,93% | 1 |
| Jember 7 | Sumberbaru, Umbulsari, Tanggul, Semboro, Bangsalsari | 9 | 244.572 | 22.852 | 9,34% | 1 |
| **Σ** | | **50** | **1.362.953** | **95.119** | **6,98%** | **5** |

Validasi: Sainte-Laguë recompute per dapil → total kursi per partai: Gerindra 10, PKB 8, PDIP 8, Golkar 6, NasDem 6, PKS 6, **PPP 5**, PAN 1 = 50 — **identik dengan infobox resmi artikel Wikipedia** (Gerindra 10, PKB 8, PDIP 8, Golkar 6, NasDem 6, PKS 6, PPP 5, PAN 1). Grand total & kolom per partai juga cocok dengan baris "Jumlah" tabel.

## Target 2029 (1 kursi per dapil)

| Dapil | Min. Sainte-Laguë | Target (margin 12%) | Gap vs 2024 | Status |
|---|---|---|---|---|
| Jember 1 | 13.384 | **14.990** | +4.727 | **REBUT** |
| Jember 2 | 11.524 | **12.907** | +1.932 | PERTAHANKAN |
| Jember 3 | 14.930 | **16.722** | +2.503 | PERTAHANKAN |
| Jember 4 | 14.397 | **16.125** | +2.414 | PERTAHANKAN |
| Jember 5 | 15.502 | **17.362** | +8.196 | **REBUT** |
| Jember 6 | 14.630 | **16.386** | +2.453 | PERTAHANKAN |
| Jember 7 | 23.995 | **26.874** | +4.022 | PERTAHANKAN |
| **Σ 7 kursi** | | **121.366** | **+26.247** | |

Inti yang paling murah: pertahankan 5 kursi (gap +13.324). Rebut termurah: Jember 1 (+4.727), lalu Jember 5 (+8.196). Upgrade kursi ke-2 tidak realistis dalam 2029 (mis. Jember 7 kursi ke-2 butuh 43.324 suara, gap +25.671).

## Catatan & verifikasi

1. Data resmi adalah **SK KPU Kabupaten Jember No. 836/2024** (perubahan 914/2024) — sebelum penetapan target per TPS, cocokkan ke Dokumen D Hasil Jember (kepkpu/jdih.kpu.go.id).
2. PPP Jember 2024 (95.119 suara) adalah basis terkuat PPP di Tapal Kuda setelah Madura; Jember selaras dengan target provinsi **JTM5** (Jember–Lumajang) dan **JTRI6/JTRI4** untuk DPR RI (di luar fokus REBUT utama).
3. Est. TPS: belum masuk DB (butuh DPT per desa/kelurahan) — `docs/IMPORT_TPS.md`.
4. Urutan kerja lanjutan: Madura (Bangkalan, Sampang, Pamekasan, Sumenep) — searah target provinsi JTM14 & DPR RI JTRI11; kemudian Lumajang → Banyuwangi → Bondowoso → Situbondo.

## Langkah berikutnya

1. ✅ Data masuk DB (`supabase/migrations/20261210000003_jember_2024.sql`, sudah diterapkan): `ref.regency` (3509), `ref.electoral_area` (JE1–JE7, regency 3509), `ref.area_total`, `ref.party_result` (126 baris, kursi recompute = resmi), `field.dapil_target` (election_id=2).
2. ✅ Dashboard: tab Kab/Kota menampilkan Mojokerto + Jember dengan filter wilayah.
3. Turunkan target per kecamatan/TPS setelah DPT masuk.
