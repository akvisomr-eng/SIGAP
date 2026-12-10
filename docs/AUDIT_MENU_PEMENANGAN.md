# Audit Menu SIGAP 2029 — Kebutuhan Pemenangan (DPC, PAC, Relawan)

Tanggal: 2026-12-10 • Cakupan: portal **DPC** (kabupaten/kota), **PAC** (kecamatan), **SIGAP Relawan** (Android, kader/saksi/page worker)
Kriteria: (1) kredibilitas hukum (UU 7/2017, PKPU), (2) langsung memengaruhi suara/ kursi pada 2029, (3) hierarki berjenjang (PAC→DPC→DPW), (4) data terintegrasi & tersinkron real-time.

## 1. Ringkasan eksekutif

- Seluruh menu inti pemenangan **ada** di ketiga portal; dua menu yang sebelumnya belum ada dan bersifat krusial kini **ditambahkan di PR ini**: **DPS & DPT per TPS** pada DPC dan PAC — data dari `ref.dps_tps` / `ref.dpt_tps`, tersinkron **realtime** (`postgres_changes`) antar perangkat & berjenjang.
- Pelaporan relawan kini **2 versi (🟢 Online / ✈️ Offline)**: online = kirim langsung via HTTPS/TLS + sesi auth + RLS; offline = antre di HP dengan **enkripsi AES-256-GCM** (WebCrypto, kunci non-ekstraksi per perangkat, IndexedDB `sigap-offline`). Foto bukti ikut terenkripsi. Tidak ada plaintext tersisa (legacy auto-migrasi).
- Beberapa menu penting **diusulkan untuk fase 2** (butuh keputusan/anggaran/kemitraan data) — lihat §5. TIDAK diimplementasikan tanpa persetujuan.

## 2. DPC (Konsol Kabupaten/Kota) — audit

| Menu | Status | Nilai pemenangan | Catatan |
|---|---|---|---|
| 📊 Ringkasan | ADA | Kompas eksekutif kab/kota | KPI DPT, kursi, progres |
| 🎨 Peta Politik & Target | ADA | Penentuan target kursi & dapil | Basis alokasi saksi & sumber daya |
| 🚀 Program & Kegiatan | ADA | Mesin kampanye lapangan | Kalender & realisasi kegiatan |
| 💰 Keuangan & Serapan | ADA | **Kepatuhan dana kampanye (UU 7/2017: LPSDK/LKDK ke KPU)** | Serapan vs pagu; auditor-friendly |
| 📝 Usulan Program (PAC→DPW) | ADA | Aspirasi bawah→atas terukur | Hierarki berjenjang |
| 🤝 Tim Sukses & Saksi | ADA | Kru inti kemenangan | Penugasan per TPS |
| 🟢 TPS Real-Time (Hari-H) | ADA | Command center hari pencoblosan | Verifikasi berjenjang C1 |
| 🗳️ **DPS & DPT** | **BARU (PR ini)** | **Daftar pemilih = bahan baku #1 pemenangan** | Realtime; DPC isi/verifikasi; PAC baca |
| 📣 Aspirasi Masyarakat | ADA | Reservoir issue & narasi | Umpan balik program |
| 🚨 Insiden Wilayah | ADA | Proteksi suara (money politics, intimidasi) | Eskalasi Bawaslu ≤2 jam |
| 🏢 Organisasi DPC–PAC | ADA | Struktur & peran berjenjang | Role dari provinsi |

**Kesenjangan tersisa (usulan, belum ada):** Survei & Elektabilitas Tracker; Media Monitoring (sentimen berita); Logistik & APK; LKDK otomatis-dari-Keuangan; War-room gabungan provinsi. → §5

## 3. PAC (Konsol Kecamatan) — audit

| Menu | Status | Nilai pemenangan | Catatan |
|---|---|---|---|
| 📊 Ringkasan | ADA | Kompas kecamatan | |
| 🗳️ Coklit Desa | ADA* | Pemutakhiran data pemilih (pantarlih-sentris) | *Masih localStorage — lihat §4 Rekomendasi 1 |
| 👥 Kehadiran Kader | ADA | Disiplin mesin partai | Absensi rapat PAC |
| 🤝 Tim Sukses & Saksi | ADA | Saksi per TPS se-kecamatan | |
| 🎨 Peta Politik (dari PAC) | ADA | Target per desa | |
| 🚀 Program & Kegiatan | ADA | Agenda lapangan | |
| 📝 Usulan & Aspirasi | ADA | Aspirasi desa→DPC | |
| 🟢 TPS Real-Time | ADA | Pantau C1 se-kecamatan | |
| 🗳️ **DPS & DPT** | **BARU (PR ini)** | DPS/DPT TPS se-kecamatan, mode baca | PAC mengusulkan → DPC verifikasi → DPW tetapkan |
| 🚨 Insiden & SOP | ADA | SOP pelanggaran ≤2 jam (Bawaslu) | |
| 🏢 Organisasi & Peran | ADA | Kader & pengurus ranting | |
| 📄 Laporan PAC | ADA | Konsolidasi ke DPC | |

## 4. SIGAP Relawan (Android) — audit

| Menu/Tab | Status | Nilai pemenangan | Catatan |
|---|---|---|---|
| 🏠 Beranda (profil, countdown, checklist Hari-H) | ADA | Kesiapan saksi | + badge **Mode Online/Offline** (BARU) |
| 📣 Sebar (misi sosial media) | ADA | Amplifikasi narasi resmi | Hanya materi resmi |
| 🏘️ Kunjungan (rumah/coklit) | ADA + **terenkripsi (BARU)** | Go-to-door pemilih | Catatan warga kini AES-256-GCM |
| 🗳️ Lapor C1 (+foto Plano/GPS) | ADA | Data hasil TPS resmi-partai | **2 mode (Online/Offline) + foto terenkripsi di antrean** |
| 🚨 Insiden (kategori/severity/foto/GPS) | ADA | Dokumentasi pelanggaran | **2 mode (Online/Offline)** |
| 📡 Antrian (sync manual + auto + resi) | ADA + **brankas AES-256-GCM (BARU)** | Zero data-loss di lapangan | Resi tanpa konten; auto-sync saat online |
| 📘 Panduan (SOP saksi, aturan emas, darurat) | ADA | Compliance & keselamatan | UU 7/2017 & PKPU |

**Catatan “2 versi”:** yang dikirim ke Android adalah web-app PWA (install via “Tambah ke Layar Utama” — prompt sudah ada). Versi native (TWA/Capacitor APK) = fase 2 (§5).

## 5. Usulan fase 2 (TIDAK diimplementasikan tanpa persetujuan Anda)

1. **Coklit desa → `field.coklit_desa` (DB + RLS + realtime)** — menggantikan localStorage `sigap_pac_desa_*`; rekap PAC otomatis mengalir ke DPC. Butuh migrasi DDL (approval).
2. **LKDK/LPSDK otomatis** — generate formulir dana kampanye dari Keuangan untuk pelaporan ke KPU (butuh validasi tim hukum).
3. **Survei & Elektabilitas Tracker** — input hasil survei internal + tren (butuh vendor/kontrak data; bukan angka karangan).
4. **Media Monitoring** — sentimen berita/medsos (butuh API/langganan berbayar).
5. **Logistik & APK inventory** — gudang, distribusi atribut per TPS.
6. **CRM Relawan & Kaderisasi** — pipeline simpatisan→kader→pengurus→caleg.
7. **Native APK (TWA/Capacitor)** — Play Store internal untuk page worker.
8. **War-room provinsi gabungan** — satu layar nasional (DPT, saksi, insiden, C1 masuk) untuk DPW.
9. **Privatisasi bucket `sigap-bukti`** — saat ini public-read (nama acak); ubah ke private + signed URL = butuh keputusan + update kode (Tiket terbuka).
10. **Sinkron C1 Plano → DPS/DPT validasi lapangan** — silang-cek jumlah pemilih vs kehadiran.

## 6. Keputusan keamanan yang diambil PR ini

- Antrean relawan: **AES-256-GCM**, IV 12-byte acak per enkripsi, kunci 256-bit non-ekstraktabel (IndexedDB `sigap-vault`). Tidak ada fallback plaintext; legacy `sigap_relawan_queue` dienkripsi otomatis lalu dihapus.
- Sinkron: online → HTTPS/TLS + JWT sesi + RLS (`p_tps_insert`, `p_incident_insert`); setelah sukses salinan lokal dihapus; tersisa **resi tanpa konten** (id/jenis/waktu).
- Kunjungan warga: envelope terenkripsi `sigap_relawan_kunjungan_enc` (migrasi otomatis dari plaintext).
- `ref.dps_tps`: RLS pola `dpt_tps` (read = terdaftar; write = provinsi/kab pemilik wilayah via join; delete = provinsi). **Sudah diterapkan ke DB live 2026-12-10 (dengan persetujuan eksplisit)** via migrasi `dps_dpt_realtime` — publication `supabase_realtime` mencakup `ref.dps_tps` & `ref.dpt_tps` (REPLICA IDENTITY FULL).
- Realtime publication `supabase_realtime` + `REPLICA IDENTITY FULL` hanya utk `ref.dps_tps` & `ref.dpt_tps`.

## 7. Jawaban atas “menu apa saja yang perlu ada”

Kritis & sudah ada/baru: **Ringkasan, Peta Target, Program, Keuangan (LKDK), Tim & Saksi, TPS Real-Time, DPS & DPT (BARU), Insiden, Aspirasi, Organisasi, Coklit (PAC), Laporan (PAC), Sebar/Kunjungan/C1/Insiden/Antrian/Panduan (Relawan)**.
Tidak ada menu penting yang perlu **dihapus**; satu-satunya gap fungsional yang disentuh PR ini adalah **DPS & DPT** dan **keamanan pelaporan** — sisanya sudah memadai untuk pemenangan 2029.
