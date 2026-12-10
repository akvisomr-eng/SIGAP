# Struktur Organisasi & Hak Akses SIGAP 2029

Satu-satunya sumber kebenaran akses: **`core.role_assignment`** (Peran ↔ peran tersebut). Halaman resmi: menu **Pengguna & Peran** (`/#/pengguna`) — hanya `super_admin` / `national_admin` (route `PROVINCE_ONLY` + RLS `app.is_admin()`).

## Pohon organisasi (`core.party_unit`)

```
DPW PPP Jawa Timur            (provinsi)
└── DPC — 38 Kab/Kota        (kab/kota; 6 terverifikasi: Madura 4/4, Jember, Mojokerto)
    └── PAC — ±656 Kecamatan (kecamatan)
        └── Ranting — Desa/Kelurahan
            └── Saksi TPS — ±77 ribu TPS (Jatim, ESTIMASI)
```

Alur persetujuan program & keputusan: **PAC mengusulkan → DPC memverifikasi → DPW menetapkan**.

## Hierarki peran → aplikasi yang terbuka

| Peran (`role`) | `scope_level` | Terbuka otomatis |
|---|---|---|
| `super_admin`, `national_admin` | `national` / `provincial` | **Semua** aplikasi + menu **Pengguna & Peran** (`/pengguna`) |
| `province_coordinator` | `provincial` | Dashboard provinsi & seluruh modul provinsi |
| `analyst`, `finance_officer`, `auditor` | `provincial` | Dashboard provinsi & modul sesuai fungsi (bukan `/pengguna`) |
| `district_coordinator` | `district` (`regency_id`) | **Konsol DPC** (`/dpc`) — terkunci ke kab/kotanya |
| `subdistrict_coordinator` | `subdistrict` (`subdistrict_id`) | **Konsol PAC** (`/pac`) — terkunci ke kecamatannya |
| `village_coordinator` | `village` (`village_id`) | **Konsol PAC** — terkunci ke desanya |
| `page_worker` | `tps` (`tps_id`) | **SIGAP Relawan** (`/relawan`) — terkunci ke TPS-nya |
| *(tanpa peran)* | — | Landing saja; layar "Menunggu Penetapan Peran" |

Aturan operasional:

1. **Pendaftaran mandiri (landing) tidak otomatis memberi peran.** Peran hanya ditetapkan `super_admin`/`national_admin`.
2. Peran mengikuti **minimal privilege**: peran terendah yang cukup, bukan hak provinsi untuk semua.
3. Pencabutan = isi `revoked_at` (audit) — baris tidak dihapus; peran langsung tidak berlaku pada muat ulang berikutnya.
4. Data dikunci di dua lapis: **RLS** di database (`app.is_admin()`, `core.is_registered()`, `core.my_regency()`, dll.) + **gerbang UI** (`RequireRole` / `ProvinceGate`) — aplikasi tidak pernah menampilkan data di luar wilayah pengguna.
5. PAC tidak bisa menaikkan dirinya; DPC tidak bisa menetapkan peran; **hanya Admin Provinsi**.

## Cara menetapkan peran (langsung, tanpa SQL)

1. Pengguna mendaftar mandiri lewat landing (tanpa peran) **atau** dibuat oleh admin.
2. Admin Provinsi buka **`/#/pengguna`** → *Tetapkan peran*:
   - `user_id` (UUID) — dari Supabase Dashboard → Authentication → Users (email pengguna yang terdaftar);
   - `role` + `scope_level`;
   - isi wilayah sesuai scope (`regency_id` untuk DPC, `subdistrict_id` untuk PAC, `tps_id` untuk Saksi, dst.).
3. Simpan → RLS mengecek `app.is_admin()` → akses terbuka pada muat ulang berikutnya.

Alternatif SQL (darurat, lewat Supabase SQL Editor — hanya admin):

```sql
-- beri peran DPC Mojokerto pada user tertentu
insert into core.role_assignment (user_id, role, scope_level, regency_id)
values ('<uuid>', 'district_coordinator', 'district', 3516);

-- cabut peran (audit-friendly)
update core.role_assignment set revoked_at = now() where user_id = '<uuid>' and revoked_at is null;
```

## Acuan di aplikasi

- **Provinsi** `/#/organisasi` — status DPC/PAC + jumlah penugasan aktif per tingkat + pohon & tabel peran.
- **Konsol DPC** `/#/dpc/organisasi` — posisi DPC-nya di pohon + acuan peran.
- **Konsol PAC** `/#/pac/organisasi` — posisi PAC-nya di pohon + siapa berwenang di kecamatan itu.
- **SIGAP Relawan** `/#/relawan` → tab *Panduan* — posisi saksi/kader & cara menghubungi penetap peran.
