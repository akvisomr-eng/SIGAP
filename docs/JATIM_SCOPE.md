# Status Cakupan Data SIGAP 2029 — Jawa Timur

> Tujuan: **pemenangan DPW PPP se-Jawa Timur** — DPR RI, DPRD Provinsi, DPRD Kab/Kota.
> Update: 10 Desember 2026. Metode target: Sainte-Laguë (asumi pertumbuhan +5%, margin +12%).

## Tingkat Provinsi (DPRD Prov. Jatim) — ✅ LENGKAP (14/14 dapil)

Sumber: KPU (Model D Hasil Provinsi Jatim) via Wikipedia, 10 Des 2026. Sainte-Laguë recompute = 4 kursi PPP (JTM3, JTM4, JTM5, JTM14) = hasil resmi.

- Data di DB: `ref.party_result` (252 baris), `ref.area_total` (14 baris), `field.dapil_target` (7 inti + 1 stretch).
- Data di repo: `data/jatim/dprd_provinsi_2024.json`, `data/targets_dprd_provinsi_2029.json`, `docs/TARGET_DPRD_PROVINSI_2029.md`.
- Target inti: **7 kursi** (pertahankan 4 + rebut JTM13/JTM6/JTM10), gap +174.911 suara. Stretch JTM12 → 8 kursi.

## Tingkat DPR RI — ⚠️ 1/11 dapil lengkap

| Dapil | Wilayah | Kursi | Status |
|---|---|---|---|
| JTRI1 | Surabaya, Sidoarjo | 10 | ❌ menunggu tabel lengkap (gerindra 543.677 tertinggi; PPP tidak tampil di media) |
| JTRI2 | Kab/Kota Pasuruan & Probolinggo | 7 | ❌ menunggu |
| JTRI3 | Banyuwangi, Situbondo, Bondowoso | 7 | ⚠️ parsial: PPP 153.261 (beritajatim/harianmerahputih); tabel penuh belum ada |
| JTRI4 | Lumajang, Jember | 8 | ❌ menunggu |
| JTRI5 | Malang, Kota Batu, Kota Malang | 8 | ❌ menunggu |
| JTRI6 | Tulungagung, Blitar, Kediri (Kab/Kota) | 9 | ❌ menunggu |
| JTRI7 | Pacitan, Ponorogo, Trenggalek, Magetan, Ngawi | 8 | ❌ menunggu (sumber beda-beda soal wilayah/kursi) |
| **JTRI8** | **Kab/Kota Mojokerto, Jombang, Nganjuk, Kab/Kota Madiun** | **10** | ✅ **lengkap di DB** (9 partai, PPP 116.554, 0 kursi karena PT 4%) |
| JTRI9 | Bojonegoro, Tuban | 6 | ❌ menunggu |
| JTRI10 | Lamongan, Gresik | 6 | ⚠️ parsial: PPP tidak tampil di pemberitaan; PDIP tertinggi 345.576 |
| JTRI11 | Bangkalan, Sampang, Pamekasan, Sumenep | 8 | ⚠️ parsial: PPP 408.412 (beritajatim.com 2024-03-15; detikJatim 20 Mar 2024 menyebut 408.402) — perlu verifikasi KPU |

Sumber kursi per dapil (jumlah kursi 87 DPR RI Jatim): idezia.com (republish daftar KPU) — perlu verifikasi PKPU 6/2023 / Dokumen D Hasil KPU RI. Zona Surabaya Raya memberi angka berbeda (mencurigakan) — tidak dipakai.

**Jangan** memasukkan data parsial ke `ref.party_result` — Sainte-Laguë butuh tabel penuh 18 partai. Minta Dokumen D Hasil Provinsi DPR RI Jawa Timur (PDF, jatim.kpu.go.id) atau impor dari KPU bila tersedia.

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
2. **Dokumen D Hasil Provinsi DPR RI** untuk 10 dapil DPR RI (PDF, jatim.kpu.go.id).
3. Keputusan DPW soal: struktur DPC/PAC se-Jatim diisi kapan; anggaran migrasi data; prioritas kab/kota di luar Mojokerto.
