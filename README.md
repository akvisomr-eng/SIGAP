# SIGAP 2029 — Pemenangan PPP Se-Jawa Timur

Dashboard, data, dan strategi untuk pemenangan **DPW PPP Jawa Timur** 2029: DPR RI, DPRD Provinsi (14 dapil), dan DPRD Kab/Kota (Madura 4/4 + Jember + Mojokerto; 32 kab/kota lain menyusul).

## Isi repo

- `web/index.html` — dashboard internal Mojokerto (di-generate dari `web/template.html` + data targets) — halaman statis internal, bukan bagian situs publik: tab **DPR RI se-Jatim (11 dapil)**, **DPRD Provinsi Jatim (14 dapil)**, dan **DPRD Kab/Kota (Madura 4/4 + Jember + Mojokerto, filter wilayah)**; filter status, grafik 2024 vs target, export CSV, estimasi TPS (Mojokerto).
- `data/jatim/dprd_provinsi_2024.json` — suara per partai/dapil DPRD Provinsi 2024 (sumber KPU via Wikipedia) — Sainte-Laguë recompute = 4 kursi PPP 2024 = hasil resmi.
- `data/targets_dprd_provinsi_2029.json` — target PPP 2029 provinsi (7 kursi inti, gap +174.911; stretch 8 kursi).
- `docs/TARGET_DPRD_PROVINSI_2029.md` — target & prioritas dapil provinsi.
- `docs/STRATEGI_DPW_JATIM_2029.md` — strategi eksekutif se-Jawa Timur.
- `docs/JATIM_SCOPE.md` — tracker cakupan data (provinsi ✅, DPR RI ✅ 11/11, kab/kota 6/38 ⚠️ — Mojokerto pilot + Jember + Bangkalan + Sampang + Pamekasan + Sumenep).
- `data/jatim/jember_2024.json` — suara per partai/dapil DPRD Kab. Jember 2024 (sumber KPU via Wikipedia/SK KPU Jember 836/2024) — Sainte-Laguë recompute = 50 kursi = infobox resmi.
- `data/targets_kabkota_2029.json` — target gabungan kab/kota (Madura 4/4 + Jember + Mojokerto, 45 kursi; Σ gap +116.134).
- `docs/TARGET_JEMBER_2029.md` — target & validasi Sainte-Laguë Jember.
- `data/jatim/dpr_ri_2024.json` — suara per partai/dapil DPR RI 2024 (sumber KPU via Wikipedia) — Sainte-Laguë recompute = 3 kursi potensial PPP = persis 3 kursi hangus PT.
- `data/targets_dpr_ri_2029.json` — target PPP 2029 DPR RI (3 kursi REBUT: JTRI3/JTRI8/JTRI11, gap +119.369; hanya bermakna jika PT lolos).
- `docs/TARGET_DPR_RI_2029.md` — target & validasi Sainte-Laguë DPR RI se-Jawa Timur.
- `data/targets_2029.json`, `docs/TARGET_2029.md`, `docs/STRATEGI_PPP_MOJOKERTO_2029.md` — Mojokerto (pilot kab/kota).
- `docs/PARLIAMENTARY_THRESHOLD_2029.md` — aturan PT 2029 (MK 116/PUU-XXI/2023; PPP usul 2,5%; berlaku hanya untuk DPR RI).
- `docs/IMPORT_TPS.md`, `scripts/allocate_tps_targets.py` — pemecahan target dapil → per TPS.
- `scripts/calculate_targets.py` (Mojokerto + JTRI8/JTM10), `scripts/calculate_targets_provinsi.py`, `scripts/build_provinsi_dataset.py`, `scripts/build_dashboard.py`.
- `supabase/migrations/20261210000000_dapil_target.sql` (Mojokerto + JTRI8/JTM10 + struktur PAC), `20261210000001_provinsi_jatim.sql` (DPRD Provinsi 14 dapil + perbaikan tabrakan kode JTRI8), `20261210000002_dpr_ri_jatim.sql` (DPR RI 11 dapil, kursi resmi + `field.dapil_target`), `20261210000003_jember_2024.sql` (DPRD Kab. Jember 7 dapil, 50 kursi + `field.dapil_target` — ketiganya sudah diterapkan ke DB), `20261210000007_sumenep_2024.sql` (Madura lengkap), `20261210000008_superadmin_provinsi.sql` (**Super Admin DPW Jatim** — terapan), `20261210000009_dpt_tps_incident.sql` (`ref.dpt_tps` DPT per TPS 2029 + `ops.incident` insiden — terapan), `20261210000010_live_hardening.sql` (penguncian LIVE: RLS tertutup per wilayah via `core.is_registered()/is_provincial()/my_regency()`, grants anon dicabut, bucket Storage `sigap-bukti`, kolom `ops.incident.photo_path` — terapan).
- **Website PUBLIK** — **LIVE di https://akvisomr-eng.github.io/SIGAP/** (root situs; statis, tanpa tautan ke aplikasi — untuk simpatisan: pilar gerakan, galeri, linimasa 2026–2029, video, berita nasional (kurasi tautan), FAQ, dan form **Jadi Relawan** → `public.volunteer_signup` insert-only). Tampilan: template **Start Bootstrap — Agency** (MIT) yang dikustomisasi — lihat `NOTICE.md`. **Aplikasi SIGAP (internal)** — **LIVE di https://akvisomr-eng.github.io/SIGAP/portal/** (workflow `.github/workflows/deploy.yml` → GitHub Pages, tiap push ke `main`/branch ini). Login Supabase wajib; mode demo tetap di lokal.
  **SIGAP 2029 Ekosistem Digital DPW PPP Jawa Timur** (SPA React + Vite + Supabase, satu codebase, empat lensa — masing-masing aplikasi mandiri, bukan sekadar dashboard super admin): **Super Admin Provinsi** (Dashboard Jatim, Master 38 Kab/Kota CRUD, DPT 2029 agregat + **DPT per TPS**, Peta Politik, DPW/DPC/PAC, Tim Sukses, RBAC/Pengguna, Program CRUD, Keuangan & input realisasi, Aspirasi CRUD, Usulan Program ajukan→approve, Forecast 2029 Sainte-Laguë, TPS Real-Time verifikasi berjenjang, **War Room multi-Agent AI** — 7 analisator lokal gratis + opsional API key, **Pengetahuan Hukum & PKPU** — 16 ringkasan regulasi + checklist, **Kampanye & Audiens** — template WA/SMS/Email/medsos click-to-send gratis + gateway berbayar tertanam dormant, **Laporan kop + cetak/PDF**). **Konsol DPC `/#/dpc`** — aplikasi mandiri kab/kota (sidebar + scope terkunci wilayah via `role_assignment`): Ringkasan (target 2024→2029 Sainte-Laguë per dapil, C1 terverifikasi, serapan), **Peta Politik & Target** (per dapil), Program & Kegiatan, **Keuangan & Serapan** (rencana vs terserap + input realisasi), **Usulan Program (PAC→DPC→DPW)**, Tim Sukses & Saksi, **TPS Real-Time Hari-H** (verifikasi/tolak C1 berjenjang), **DPS & DPT per TPS** (REALTIME — DPC isi & verifikasi; selisih DPS→DPT per kecamatan/TPS), Aspirasi, Insiden + SOP, Organisasi DPW→DPC→PAC. **Konsol PAC `/#/pac`** — aplikasi mandiri kecamatan (scope terkunci kabupaten+kecamatan): Ringkasan, **Coklit per Desa** (progres + input cepat), Kehadiran Kader, Tim Sukses & Saksi, **Peta Politik dari PAC** (indikator per desa + sasaran dapil kab), Program, **Usulan & Aspirasi Warga**, TPS Real-Time, **DPS & DPT per TPS** (mode baca, realtime), **Insiden + SOP PAC**, **Laporan PAC** (cetak A4/CSV). **SIGAP Relawan `/#/relawan`** — PWA installable di Android (bottom-nav 7 tab): Beranda (countdown + checklist Hari-H), **Sebar** (misi distribusi bahan kampanye resmi + share), **Kunjungan** (kunjungan rumah/bantu coklit + rekap), laporan C1 foto+GPS, lapor insiden, **Antrian offline-first terenkripsi AES-256-GCM** (2 mode: 🟢 Online kirim langsung via HTTPS/TLS + sesi RLS; ✈️ Offline antre di HP dgn kunci non-ekstraksi per perangkat + auto-sync saat online; resi tanpa konten), Panduan SOP saksi & nomor darurat. **Mode LIVE**: landing publik SIGAP (Masuk/Daftar, pratinjau kata sandi) + **RBAC per dashboard** (`RequireRole`: PROVINCE_ROLES untuk aplikasi provinsi, `/pengguna` khusus super admin/nasional, DPC_ROLES/PAC_ROLES/RELAWAN_ROLES untuk portal lapisan bawah; akun tanpa peran melihat layar menunggu penetapan). RLS tertutup per wilayah (migrasi 0010 & 0011, grants anon dicabut, bucket Storage `sigap-bukti` untuk foto), pendaftaran mandiri terbuka tanpa peran, peran hanya ditetapkan Admin Provinsi; API key publishable di `app/.env` (tidak di-commit). Mode demo (tanpa login) tetap tersedia bila `.env` kosong.  Cara go-live: `docs/LIVE_CHECKLIST.md`. **Struktur organisasi & matriks hak akses:** `docs/STRUKTUR_ORGANISASI.md` (juga tersaji di dalam aplikasi: `/#/organisasi`, `/#/dpc/organisasi`, `/#/pac/organisasi`).

> **Arsitektur situs (10 Des 2026):** ROOT repo = **website publik** (`index.html` statis + `site-assets/`, di-commit langsung — BUKAN mirror; TANPA tautan ke aplikasi). `/portal/` = **aplikasi React** (auto-generate dari `app/dist` oleh step "Mirror built app to portal/" di workflow; jangan edit manual; di-commit agar fallback Pages *Deploy from a branch* tetap menyajikan aplikasi). `app/` = kode sumber (publik di repo — jangan simpan secret). Artifak Actions = *staging* `_site/` (publik + `portal/`) — source code TIDAK ikut dipublikasikan.
> **Perbaikan permanen (opsional):** Settings → Pages → Source: **GitHub Actions** — setelah itu, `portal/` boleh dihapus dari repo (Actions yang membangun & menayangkan).

## Ringkasan target 2029 (inti)

| Level | 2024 | Target inti 2029 | Status |
|---|---|---|---|
| DPR RI (Jawa Timur) | 0 kursi (1.203.974 suara; 3 kursi hangus PT) | **3 kursi REBUT** (JTRI3 180.235 + JTRI8 137.068 + JTRI11 480.293 = 797.596; gap +119.369)* | ✅ data lengkap; butuh PT nasional |
| DPRD Provinsi | 4 kursi (978.008 suara) | **7 kursi** (979.960 suara; 4 pertahankan + rebut JTM13/JTM6/JTM10) | ✅ data lengkap |
| DPRD Kab/Kota Mojokerto (pilot) | 5 kursi | **10 kursi kab/kota** (5 pertahankan + rebut MJ4/KM1/KM2 + naik MJ5/KM3) | ✅ data lengkap (pilot) |
| DPRD Kab/Kota Jember | 5 kursi (95.119 suara) | **7 kursi** (5 pertahankan + rebut JE1/JE5; Σ 121.366 suara, gap +26.247) | ✅ data lengkap |
| DPRD Kab/Kota Bangkalan | 5 kursi (91.694 suara) | **6 kursi** (5 pertahankan + rebut BK5; Σ 109.124 suara, gap +17.430) | ✅ data lengkap |
| DPRD Kab/Kota Sampang | 6 kursi (85.589 suara) | **7 kursi** (SG1 pertahankan 2 + SG2/SG3/SG4/SG6 + rebut SG5; Σ 102.019 suara, gap +16.430) | ✅ data lengkap |
| DPRD Kab/Kota Pamekasan | 7 kursi (109.530 suara, Ketua DPRD PPP) | **7 kursi** (pertahankan: PM1/PM2/PM5 1 kursi + PM3/PM4 2 kursi; Σ 128.807 suara, gap +19.277) | ✅ data lengkap |
| DPRD Kab/Kota Sumenep | 6 kursi (71.947 suara, Waka II DPRD PPP) | **8 kursi** (1 per dapil; rebut SM2/SM5; Σ 86.965 suara, gap +15.018) | ✅ data lengkap |

\* Hanya berarti jika PPP lolos ambang batas parlemen 2029 (belum final, lihat dokumen PT). Kursi DPRD tidak terikat PT.

## Cara pakai

```bash
python3 scripts/calculate_targets.py          # Mojokerto + JTRI8/JTM10
python3 scripts/calculate_targets_provinsi.py # DPRD Provinsi
python3 scripts/build_dpr_ri_dataset.py       # data/jatim/dpr_ri_2024.json (sumber: Wikipedia/KPU)
python3 scripts/build_kabkota_dataset.py      # data/targets_kabkota_2029.json (Madura 4/4 + Jember + Mojokerto)
python3 scripts/build_dashboard.py            # web/index.html
python3 -m http.server 8080 --directory web   # preview

# Super Admin DPW Jatim (React SPA):
cd app && npm install && npm run dev            # http://0.0.0.0:5173 (mode demo; isi .env untuk live)
npm run build                                   # produksi → app/dist
```

Catatan: `scripts/build_dpr_ri_dataset.py` mengandung tabel suara 2024 (transkripsi manual dari Wikipedia — jangan tulis ulang dari sumber lain tanpa verifikasi ke Dokumen D Hasil KPU RI). `scripts/build_kabkota_dataset.py` mengandung tabel Jember, Bangkalan, Sampang, Pamekasan & Sumenep dengan assertion Sainte-Laguë == infobox resmi.

Supabase: SQL via Supabase `execute_query` (atau jalankan migration berurutan).
