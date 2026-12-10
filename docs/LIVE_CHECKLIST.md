# Checklist Go-Live SIGAP 2029 — DPW PPP Jawa Timur
Tanggal: 10 Desember 2026 · Status: **LIVE** — situs PUBLIK di https://akvisomr-eng.github.io/SIGAP/ (root, tanpa tautan ke aplikasi) · **aplikasi SIGAP** di https://akvisomr-eng.github.io/SIGAP/portal/ (GitHub Pages via workflow `deploy.yml`). Langkah tersisa: klik Settings → Pages → Source: GitHub Actions (permanen, opsional — fallback legacy tetap berfungsi); akun & domain kustom (opsional).

## Yang sudah dikerjakan & terverifikasi
- [x] Hardening RLS migrasi 0010 (apply bertahap via tooling, semua policy `authenticated` + `core.is_registered()` / `core.is_provincial()` / `core.my_regency()`):
  - `field.tps_result`, `ops.incident`, `service.program_proposal`, `ref.dpt_tps` — sebelumnya `public` (terbuka penuh), sekarang tertutup.
  - `ops.incident.photo_path` ditambahkan untuk URL bukti.
  - Grant `anon` dicabut (`42501 permission denied` terbukti dari dalam DB untuk semua tabel terbuka sebelumnya).
  - Uji `set role authenticated` tanpa JWT: **0 baris** terlihat.
- [x] Bucket Storage **`sigap-bukti`** (public-read nama acak; upload hanya user terdaftar; delete hanya Provinsi) — migrasi `live_hardening_storage` terapan.
- [x] API key **publishable** `sigap_web_app` dibuat (9 Des 2026? — 10 Des 2026, d876d424-…); aman dibundel di frontend. **Bukan secret key.**
- [x] `app/.env` (gitignored) berisi URL + publishable key → `npm run build` OK; preview dev server sekarang **LIVE + halaman login**.
- [x] Auth nyata: `lib/auth.jsx` (AuthProvider + `signUp`), `RequireAuth` membungkus semua rute (Super Admin, DPC, PAC, Relawan), `pages/Landing.jsx` (landing publik: hero, fitur, tabel peran, kartu Masuk/Daftar dengan pratinjau kata sandi), chip peran + tombol **Keluar** di topbar.
- [x] **RBAC (10 Des 2026)**: `RequireRole` + `PROVINCE_ROLES` (`super_admin`, `national_admin`, `province_coordinator`, `analyst`, `finance_officer`, `auditor`), `DPC_ROLES` (+`district_coordinator`), `PAC_ROLES` (+`subdistrict_coordinator`, `village_coordinator`), `RELAWAN_ROLES` (+`page_worker`). Rute: `/` & aplikasi provinsi → PROVINCE_ROLES; `/pengguna` → super_admin/national_admin saja; `/dpc` → DPC_ROLES; `/pac` → PAC_ROLES; `/relawan` → RELAWAN_ROLES. Akses langsung via URL ditolak + halaman "Belum Ada Akses / menunggu penetapan peran". Sidebar & palet Ctrl-K disembunyikan sesuai peran. DPC/PAC/Relawan terkunci ke wilayah tugas dari `core.role_assignment` (regency_id/tps_id) untuk peran terkunci.
- [x] Pendaftaran mandiri dibuka kembali (`disable_signup=false`, autoconfirm ON karena SMTP belum ada) — akun baru **tanpa peran** sampai Admin Provinsi menetapkan di Pengguna & Peran.
- [x] Migrasi 0011: `field.tps_result` insert dibatasi provinsi/wilayah sendiri/TPS sendiri (`core.my_tps_ids()`); baca ikut dibatasi; `service.program_proposal` tidak bisa menitipkan usulan untuk wilayah orang lain.
- [x] 4 akun demo dibuat (superadmin/DPC/PAC/saksi) dengan peran + scope; kredensial dikirim ke admin lewat chat (TIDAK ditulis di repo). Ganti password sebelum pemakaian produksi.
- [x] Fix `email_change` NULL di 4 akun demo (10 Des 2026) — seed SQL manual meninggalkan `email_change` NULL → GoTrue gagal scan kolom string → error 500 "Database error querying schema" / "Database error finding user" pada Masuk & Daftar. Kolom token (`confirmation_token`, `recovery_token`, `email_change*`) untuk user hasil seed SQL HARUS di-set '' (bukan NULL). Dibuat via Dashboard/GoTrue = aman.
- [x] Relawan live-sync: upload foto C1/insiden ke `sigap-bukti` → `photo_url`/`photo_path` tersimpan; `election_id=2` (2029), `party_id=17` (PPP); FK ke `ref.tps` — dropdown C1 mode live memuat TPS asli dari DB; `regency_id` dipilih relawan (38 kab/kota).
- [x] Verifikasi migrasi 0010 via `pg_policies`: tidak ada policy `public` tersisa pada tabel lapangan; grants anon dicabut.

## Langkah manual terakhir (10 menit, oleh admin)
1. **Buat akun tim** — Supabase Dashboard → Authentication → Users → *Add user …* (email + password) — atau biarkan tim daftar sendiri di landing (akun tanpa peran) lalu tetapkan peran lewat SQL di bawah. Minimal: 1 akun untuk Anda (super admin), 1 untuk koordinator DPC, 1 untuk komandan PAC.
2. **Isi peran** — SQL Editor:
   ```sql
   -- Super Admin Provinsi (Anda)
   insert into core.role_assignment (user_id, role, scope_level)
   select id, 'super_admin', 'national' from auth.users where email = 'ANDA@contoh.id';
   -- Admin DPC Kab/Kota (regency_id = kode BPS)
   insert into core.role_assignment (user_id, role, scope_level, regency_id)
   select id, 'district_coordinator', 'district', 3526 from auth.users where email = 'DPC@contoh.id';
   ```
   (`role_assignment` id auto-increment; kolom wajib: user_id, role, scope_level.)
3. **Deploy** — Proyek Vercel `sigap` (team `akvisio-autohost`): buka project → Settings → General:
   - **Root Directory** = `app/` (bukan repo root)
   - Framework: **Vite** (auto-detect via `app/vercel.json`: build `npm run build`, output `dist`, header keamanan sudah diatur)
   - Env vars: `VITE_SUPABASE_URL=https://tigjhztpyemihxqawatj.supabase.co`, `VITE_SUPABASE_ANON_KEY=<publishable key sigap_web_app>` (bukan secret!)
   - Save → Redeploy. Domain `sigap.pppmojokerto.id` sudah diizinkan di auth (site_url); arahkan CNAME → `cname.vercel-dns.com` di DNS domain, lalu tambahkan domain di Vercel → Settings → Domains.
   - **Catatan repo**: Vercel GitHub integration belum tercatat ada deployment (GitHub Deployments API hanya menunjukkan `github-pages` dari 10 Des 03:38). Pushes ke branch `arena/883957f9-sigap` TIDAK otomatis deploy jika project belum tersambung — sambungkan repo di Vercel → Git atau gunakan `npx vercel` manual.
   - SPA memakai HashRouter (`/#/…`) → tidak perlu rewrite rules; `app/vercel.json` cukup.
4. **Domain kustom (opsional)**: arahkan CNAME `sigap.pppmojokerto.id` → `akvisomr-eng.github.io` di DNS, lalu Settings → Pages → Custom domain. Root situs = website publik DPW PPP Jatim (sengaja: tanpa tautan ke aplikasi); aplikasi berada di `/SIGAP/portal/`.

## Catatan & batasan yang disengaja
- **Bucket `sigap-bukti` public-read** dengan nama file acak (UUID): URL tidak bisa ditebak; URL hanya tersebar lewat `field.tps_result.photo_url` / `ops.incident.photo_path` yang hanya terbaca akun terdaftar. Cukup untuk Rp 0; bila perlu privasi penuh, ubah bucket jadi private + Signed URL (butuh kode view foto — sampaikan bila diinginkan).
- **DPT 2029 TETAP ESTIMASI** sampai KPU menetapkan DPT resmi; impor menggantikan data contoh (`ref.dpt_tps`, migrasi 0009).
- **2 TPS contoh** di `ref.tps` (910001/910002, ber-label CONTOH) — akan digantikan data resmi KPU per TPS.
- **Angka suara contoh** pada `field.tps_result` 2029 adalah simulasi pra-Pemilu; bukan hasil resmi.
- Scope RLS: provinsi = semua; `regency_id != null` = hanya wilayah itu; `NULL` regency = semua wilayah (mis. super_admin/viewer pusat). Saksi (`scope_level='tps'`) tetap bisa mengirim laporan tetapi tidak bisa memverifikasi.
- PR #1 **belum** di-merge (menunggu keputusan Anda).
- Backup: Supabase free tier punya backup harian terbatas; ekspor berkala tabel penting via `pg_dump` disarankan sebelum Hari-H.
