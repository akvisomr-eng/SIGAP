# Target DPRD Kabupaten Bangkalan 2029 — SIGAP 2029

> Sumber baseline: KPU via Wikipedia, artikel "Dewan Perwakilan Rakyat Daerah Kabupaten Bangkalan" (tabel Hasil pemilihan umum 2024; sumber SK KPU Kab. Bangkalan No. 869/2024, diubah dengan No. 1477/2024, 20 Mar/28 Jul 2024), akses 10 Des 2026. Data di-commit sebagai `data/jatim/bangkalan_2024.json`; target di `data/targets_kabkota_2029.json` (digabung dengan Mojokerto + Jember). Metode: Sainte-Laguë (tanpa PT), pertumbuhan +5%, margin +12%.
>
> **Dapil 2024 (PKPU 6/2023) berbeda dari 2019:** B1 = Bangkalan/Socah/Arosbaya (9), B2 = Geger/Klampis/Sepulu (9), B3 = Tanjung Bumi/Kokop/Konang (9), B4 = Blega/Modung/Galis (9), **B5 = Burneh/Tanah Merah (6)**, **B6 = Kamal/Kwanyar/Labang/Tragah (8)** — total 50.
>
> Kab/kota **tidak** terikat ambang batas parlemen.

## Baseline 2024 — 6 dapil, 50 kursi, suara sah 764.995

| Dapil | Wilayah | Kursi | Suara sah | PPP | % | Kursi PPP |
|---|---|---|---|---|---|---|
| Bangkalan 1 | Bangkalan, Socah, Arosbaya | 9 | 129.788 | 10.709 | 8,25% | 1 |
| Bangkalan 2 | Geger, Klampis, Sepulu | 9 | 132.219 | 18.570 | 14,04% | 1 |
| Bangkalan 3 | Tanjung Bumi, Kokop, Konang | 9 | 137.365 | 12.573 | 9,15% | 1 |
| Bangkalan 4 | Blega, Modung, Galis | 9 | 148.213 | 30.968 | 20,89% | 1 |
| Bangkalan 5 | Burneh, Tanah Merah | 6 | 99.119 | 8.537 | 8,61% | 0 |
| Bangkalan 6 | Kamal, Kwanyar, Labang, Tragah | 8 | 118.291 | 10.337 | 8,74% | 1 |
| **Σ** | | **50** | **764.995** | **91.694** | **11,99%** | **5** |

Validasi: Sainte-Laguë recompute per dapil → total kursi: PKB 9, PDIP 7, Gerindra 6, Golkar 5, PAN 5, **PPP 5**, NasDem 4, Demokrat 4, Hanura 2, Gelora 1, PKS 1, Perindo 1 = 50 — **identik dengan infobox resmi**. Kolom per partai juga cocok dengan baris "Jumlah" tabel (mis. PAN 57.089, PBB 5.085, PPP 91.694, grand total 764.995).

## Target 2029 (1 kursi per dapil)

| Dapil | Min. Sainte-Laguë | Target (margin 12%) | Gap vs 2024 | Status |
|---|---|---|---|---|
| Bangkalan 1 | 11.244 | **12.593** | +1.884 | PERTAHANKAN |
| Bangkalan 2 | 19.498 | **21.838** | +3.268 | PERTAHANKAN |
| Bangkalan 3 | 13.202 | **14.786** | +2.213 | PERTAHANKAN |
| Bangkalan 4 | 32.516 | **36.418** | +5.450 | PERTAHANKAN |
| Bangkalan 5 | 10.119 | **11.333** | +2.796 | **REBUT** |
| Bangkalan 6 | 10.854 | **12.156** | +1.819 | PERTAHANKAN |
| **Σ 6 kursi** | | **109.124** | **+17.430** | |

Catatan: PPP Bangkalan 2024 (91.694, 11,99%) — basis terkuat PPP di Madura; kursi ke-4 pimpinan DPRD 2024–2029 dipegang (Moch. Rofik, S.E.) dari PPP. Bangkalan adalah kunci strategi Madura selaras target provinsi **JTM14** dan DPR RI **JTRI11** (basis terkuat PPP se-Jawa Timur, +71.881 untuk 1 kursi).

## Catatan & verifikasi

1. Data resmi adalah **SK KPU Kabupaten Bangkalan No. 869/2024** (perubahan 1477/2024) — sebelum penetapan target per TPS, cocokkan ke Dokumen D Hasil Bangkalan (jdih.kpu.go.id).
2. Komposisi dapil berubah dari 2019 → 2024 (B5 & B6 bertukar); jangan pakai peta dapil lama.
3. Est. TPS: belum masuk DB (butuh DPT per desa/kelurahan) — `docs/IMPORT_TPS.md`.
4. Sisa Madura: Sampang, Pamekasan, Sumenep (pola ekstraksi sama).

## Langkah berikutnya

1. ✅ Data masuk DB (`supabase/migrations/20261210000004_bangkalan_2024.sql`, sudah diterapkan): `ref.regency` (3526), `ref.electoral_area` (BK1–BK6, regency 3526), `ref.area_total`, `ref.party_result` (108 baris), `field.dapil_target` (election_id=2: 5 PERTAHANKAN + BK5 REBUT).
2. ✅ Dashboard: tab Kab/Kota menampilkan Mojokerto + Jember + Bangkalan dengan filter wilayah.
3. Sampang → Pamekasan → Sumenep; lalu turun target per kecamatan/TPS setelah DPT masuk.
