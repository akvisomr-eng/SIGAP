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

## Tingkat DPRD Kab/Kota — ⚠️ 1/38 (Mojokerto, pilot)

Pilot selesai penuh: 8 dapil (MJ1–MJ5, KM1–KM3) — target 12 kursi kab/kota (5 bertahan + rebut MJ4/KM1/KM2 + KM3/MJ5) → `docs/TARGET_2029.md`, `docs/STRATEGI_PPP_MOJOKERTO_2029.md`.

37 kab/kota lain belum diisi. Urutan prioritas (selaras target provinsi):

1. **Madura:** Bangkalan, Sampang, Pamekasan, Sumenep (target provinsi JTM14)
2. **Tapal Kuda:** Jember, Lumajang, Banyuwangi, Bondowoso, Situbondo, Probolinggo, Pasuruan (target provinsi JTM3/4/5)
3. **Malang & sekitarnya:** Kota Malang, Kab. Malang, Kota Batu (JTM6)
4. **Pantura:** Lamongan, Gresik, Bojonegoro, Tuban (JTM12/JTM13)
5. **Lainnya:** Surabaya, Sidoarjo, Kediri, Blitar, Tulungagung, Madiun, dan sisanya

Per kabupaten dibutuhkan: Dokumen D Hasil Kab/Kota (per dapil), komposisi dapil + kursi, total suara sah, suara per partai. Tanpa itu, target per dapil tidak bisa dihitung — jangan menduga-duga.

## Perbaikan penting (10 Des 2026)

Bug tabrakan kode `JTM8` (DPR RI) vs `JTM8` (DPRD Prov. Kediri) → DPR RI jadi `JTRI8`; data DPR RI dikembalikan utuh; baris provinsi Kediri dibuat terpisah (`id=25`). Detail di `supabase/migrations/20261210000001_provinsi_jatim.sql` (section 0).

## Yang dibutuhkan untuk menuntaskan se-Jatim

1. **Dokumen D Hasil Kab/Kota** untuk 37 kab/kota (PDF/Excel dari KPU kab/kota atau jatim.kpu.go.id) — atau konfirmasi bahwa data akan diambil dari sumber publik lain (Wikipedia/media) per kabupaten.
2. **Verifikasi Dokumen D Hasil KPU RI** untuk 11 dapil DPR RI (rekap ini berbasis Wikipedia/KPU online; Dokumen D adalah otoritatif — jatim.kpu.go.id).
3. Keputusan DPW soal: struktur DPC/PAC se-Jatim diisi kapan; anggaran migrasi data; prioritas kab/kota di luar Mojokerto.
