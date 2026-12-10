import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth, PROVINCE_ROLES } from '../lib/auth.jsx';

// Panduan struktur organisasi & hak akses — dipakai di semua aplikasi (Provinsi/DPC/PAC).
const TREE = [
  { ico: '🏛️', name: 'DPW PPP Jawa Timur', sub: 'Provinsi — strategi, anggaran, verifikasi akhir', bg: '#101f3d', bd: '#1e3a8a', tx: '#bfdbfe' },
  { ico: '🏙️', name: 'DPC — 38 Kab/Kota', sub: 'kab/kota — eksekusi wilayah (6 terverifikasi: Madura 4/4, Jember, Mojokerto)', bg: '#052e1b', bd: '#166534', tx: '#86efac' },
  { ico: '🏘️', name: 'PAC — ±656 Kecamatan', sub: 'kecamatan — coklit, kader, saksi, usulan', bg: '#241505', bd: '#b45309', tx: '#fcd34d' },
  { ico: '🌾', name: 'Ranting — Desa/Kelurahan', sub: 'desa/kelurahan — penggerak tingkat akar rumput', bg: '#1c1917', bd: '#57534e', tx: '#d6d3d1' },
  { ico: '🗳️', name: 'Saksi TPS — ±77 ribu TPS', sub: 'hari-H — rekap C1 foto + GPS lewat aplikasi Relawan', bg: '#0f172a', bd: '#475569', tx: '#cbd5e1' },
];

const ROLES = [
  { role: 'super_admin / national_admin', scope: 'national / provincial', app: 'Semua aplikasi + menu Pengguna & Peran', cls: 'b-purple', note: 'Satu-satunya peran yang boleh menetapkan/mencabut peran' },
  { role: 'province_coordinator', scope: 'provincial', app: 'Dashboard provinsi & seluruh modul provinsi', cls: 'b-blue', note: 'Eksekutif provinsi' },
  { role: 'analyst / finance_officer / auditor', scope: 'provincial', app: 'Dashboard provinsi & modul sesuai fungsi (analis/keuangan/audit)', cls: 'b-blue', note: 'Tidak bisa /pengguna' },
  { role: 'district_coordinator', scope: 'district (regency_id)', app: 'Konsol DPC — wilayahnya terkunci otomatis', cls: 'b-green', note: 'Satu DPC per kab/kota' },
  { role: 'subdistrict_coordinator / village_coordinator', scope: 'subdistrict (subdistrict_id) / village (village_id)', app: 'Konsol PAC — kecamatannya (atau desanya) terkunci', cls: 'b-amber', note: 'Satu PAC per kecamatan' },
  { role: 'page_worker', scope: 'tps (tps_id)', app: 'SIGAP Relawan — TPS-nya terkunci', cls: 'b-gold', note: 'Saksi/kader di TPS' },
  { role: 'tanpa peran', scope: '—', app: 'Landing saja — menunggu penetapan Admin Provinsi', cls: 'b-gray', note: 'Daftar mandiri tidak otomatis dapat peran' },
];

export default function OrgAccessGuide() {
  const { role, demoMode } = useAuth();
  const isAdmin = demoMode || ['super_admin', 'national_admin'].includes(role?.role);

  return (
    <div className="panel">
      <h2>🏛️ Struktur Organisasi &amp; Hak Akses — Acuan Resmi</h2>
      <div className="grid2">
        <div>
          <p className="mut small" style={{ marginTop: 0 }}>Pohon berjenjang (skema <code>core.party_unit</code>); peran terikat ke simpul pohon (skema <code>core.role_assignment</code>):</p>
          <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
            {TREE.map((t, i) => (
              <div key={t.name} style={{ marginLeft: i * 16, background: t.bg, border: `1px solid ${t.bd}`, borderRadius: 10, padding: '8px 12px' }}>
                <div style={{ color: t.tx, fontWeight: 800, fontSize: 13 }}>{t.ico} {t.name}</div>
                <div className="mut small">{t.sub}</div>
              </div>
            ))}
          </div>
          <p className="mut small" style={{ marginTop: 8 }}>Alur persetujuan: <b>PAC mengusulkan → DPC memverifikasi → DPW menetapkan</b>. Alur peran: <b>daftar mandiri (tanpa peran) → Admin Provinsi tetapkan → aplikasi terbuka sesuai peran</b>.</p>
        </div>
        <div>
          <p className="mut small" style={{ marginTop: 0 }}>Hak akses per peran (live: dicek gerbang <code>RequireRole</code>/RLS; demo: semua terbuka):</p>
          <table className="tbl" style={{ fontSize: 11 }}>
            <thead><tr><th>Peran (role_assignment.role)</th><th>Scope</th><th>Aplikasi yang terbuka</th></tr></thead>
            <tbody>
              {ROLES.map((r) => (
                <tr key={r.role}>
                  <td><b>{r.role}</b><div className="mut small">{r.note}</div></td>
                  <td className="small">{r.scope}</td>
                  <td className="small">{r.app}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mut small" style={{ marginTop: 8 }}>
            Peran <b>hanya bisa</b> ditetapkan/dicabut oleh <b>super_admin / national_admin</b>
            {isAdmin ? <> lewat menu <Link to="/pengguna">Pengguna &amp; Peran</Link> (live menulis ke <code>core.role_assignment</code>; pencabutan = <code>revoked_at</code>)</> : <> lewat menu <b>Pengguna &amp; Peran</b> (khusus Admin Provinsi)</>}.
            RLS menutup tabel ke peran berwenang (<code>app.is_admin()</code>).
          </p>
          <p className="mut small">Referensi lengkap: <code>docs/STRUKTUR_ORGANISASI.md</code> • Prinsip: <b>minimal privilege</b> — peran terendah yang cukup, bukan hak provinsi untuk semua.</p>
        </div>
      </div>
    </div>
  );
}
