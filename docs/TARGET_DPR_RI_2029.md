# Target DPR RI Jawa Timur 2029 — SIGAP 2029

> Sumber baseline: KPU via Wikipedia, tabel **Hasil pemilihan umum 2024** di "Daftar anggota DPR RI 2024–2029" (akses 10 Des 2026). Data di-commit sebagai `data/jatim/dpr_ri_2024.json`; target di `data/targets_dpr_ri_2029.json`. Sainte-Laguë recompute diverifikasi dua arah (lihat bawah). Metode: sama seperti DPRD Provinsi — pertumbuhan suara sah +5%, margin aman +12%.
>
> **Catatan kritis:** semua kursi DPR RI 2029 ini hanya bermakna jika PPP **lolos ambang batas parlemen (PT)** nasional. Putusan MK 116/PUU-XXI/2023 menyatakan PT 4% konstitusional bersyarat dan tidak boleh diberlakukan lagi untuk 2029 tanpa revisi UU; pemerintah usul 5%, PPP usul 2,5%. Status 2029 belum final — lihat `docs/PARLIAMENTARY_THRESHOLD_2029.md`. Kursi provinsi/kab/kota **tidak** terikat PT.

## Baseline 2024 — 11 dapil, 87 kursi, suara sah 23.543.816

| Dapil | Wilayah | Kursi | Suara sah | PPP 2024 | % PPP | Kursi resmi PPP |
|---|---|---|---|---|---|---|
| JTRI1 | Surabaya, Sidoarjo | 10 | 2.577.260 | 37.481 | 1,45% | 0 |
| JTRI2 | Kab/Kota Pasuruan & Probolinggo | 7 | 1.815.735 | 74.397 | 4,10% | 0 |
| JTRI3 | Banyuwangi, Bondowoso, Situbondo | 7 | 1.765.632 | 153.261 | 8,68% | 0 (SL: 1, hangus) |
| JTRI4 | Lumajang, Jember | 8 | 1.950.637 | 110.575 | 5,67% | 0 |
| JTRI5 | Kab. Malang, Kota Batu, Kota Malang | 8 | 2.130.823 | 89.288 | 4,19% | 0 |
| JTRI6 | Tulungagung, Kab/Kota Blitar, Kab/Kota Kediri | 9 | 2.472.394 | 70.669 | 2,86% | 0 |
| JTRI7 | Pacitan, Ponorogo, Trenggalek, Magetan, Ngawi | 8 | 2.205.537 | 31.418 | 1,42% | 0 |
| JTRI8 | Kab/Kota Mojokerto, Jombang, Nganjuk, Kab/Kota Madiun | 10 | 2.633.103 | 116.554 | 4,43% | 0 (SL: 1, hangus) |
| JTRI9 | Bojonegoro, Tuban | 6 | 1.486.082 | 25.212 | 1,70% | 0 |
| JTRI10 | Lamongan, Gresik | 6 | 1.528.742 | 86.707 | 5,67% | 0 |
| JTRI11 | Bangkalan, Sampang, Pamekasan, Sumenep | 8 | 2.977.871 | **408.412** | 13,71% | 0 (SL: 1, hangus) |
| **Σ** | | **87** | **23.543.816** | **1.203.974** | **5,11%** | **0** |

Validasi Sainte-Laguë: jika semua partai diikutsertakan, PPP menang 1 kursi di JTRI3, JTRI8, JTRI11 — sama persis dengan laporan bahwa 3 kursi PPP "hangus" karena gagal PT. Dengan alokasi resmi (partai di bawah PT dikecualikan), recompute menghasilkan susunan kursi persis sesuai hasil nyata (JTRI3 → PDIP ke-2 menggantikan PPP; JTRI7 → Demokrat 2; JTRI11 → PDIP ke-2; JTRI3 Golkar 1; JTRI1 cocok dengan berita: Gerindra 2, PDIP 2, dst.). Total kursi 87 ✓.

## Target 2029 (skenario PT lolos — kursial dipertimbangkan hanya jika PT terpenuhi)

| Dapil | Min. Sainte-Laguë 2029 | Target (margin 12%) | Gap vs 2024 | Prioritas |
|---|---|---|---|---|
| **JTRI3** | 160.924 | **180.235** | +26.974 | REBUT (termurah setelah JTRI8) |
| **JTRI8** | 122.382 | **137.068** | +20.514 | REBUT (terintegrasi dengan target provinsi JTM10 & kab/kota Mojokerto) |
| **JTRI11** | 428.833 | **480.293** | +71.881 | REBUT (basis terkuat PPP se-Jatim; Madura) |
| Lainnya (8 dapil) | — | — | — | PANTAU |
| **Σ 3 kursi** | | **797.596** | **+119.369** | |

Catatan: target JTRI8 137.068 identik dengan baseline Mojokerto pilot (sama perhitungan, data lengkap kini tersedia). Suara sah 2029 diestimasi +5% per dapil; kuota 1 kursi dihitung ulang dengan total 2029 dan dialokasikan Sainte-Laguë terhadap komposisi 2024 yang ditumbuhkan 5% (asumsi sederhana, bukan prediksi).

## Ketergantungan kritis

1. **PT nasional 2029** — jika PPP kembali gagal di bawah PT, ketiga kursi ini hangus. Semua target di atas bernilai 0 tanpa ini; lihat `docs/PARLIAMENTARY_THRESHOLD_2029.md` dan advokasi PT 2,5%.
2. **Verifikasi KPU** — tabel ini berbasis rekap KPU yang dipublikasikan Wikipedia; sebelum penetapan target per TPS dan saksi, cocokkan dengan Dokumen D Hasil KPU RI Provinsi Jawa Timur (jatim.kpu.go.id).
3. **Angka Demokrat JTRI1** (130.189 wiki vs 130.129 berita) — selisih 60 suara; tidak memengaruhi alokasi kursi maupun target PPP.
4. **JTRI11**: detikJatim menulis 408.402, beritajatim.com 408.412 — dipakai 408.412 (Wikipedia & beritajatim selaras); verifikasi ke Dokumen D Hasil.
5. **Kursi JTRI8 = 10** (Idezia & DB) — infobox Wikipedia sempat menyebut 11; body artikel & alokasi kursi 87 membuktikan 10.

## Langkah berikutnya

1. Impor susunan ini ke DB — sudah diterapkan (`supabase/migrations/20261210000002_dpr_ri_jatim.sql`; `field.dapil_target` election_id=2: JTRI3/JTRI8/JTRI11).
2. Turunkan target per kabupaten/kota di dalam JTRI3/JTRI8/JTRI11 begitu data D Hasil kab/kota masuk (Kab. Bangkalan & Sumenep paling mendesak, target provinsi JTM14).
3. Saksi 100% di TPS strategis JTRI8 & JTRI11 pada 2029.
