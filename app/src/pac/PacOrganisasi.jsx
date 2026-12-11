import React from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { Kpi, Table, StatusBadge } from '../components/ui.jsx';
import OrgAccessGuide from '../components/OrgAccessGuide.jsx';
import OrgStruktur from '../components/OrgStruktur.jsx';
import { estTpsFromDpt } from '../lib/portal.js';

// Struktur organisasi & hak akses dari jenjang PAC — siapa berwenang di kecamatan ini
export default function PacOrganisasi() {
  const { kab, kecamatan, token, effRegency } = useOutletContext();
  const desaList = ['Blega', 'Blega Utara', 'Klatakan', 'Aenganyar']; // contoh — demo/live dari ref.village
  const estTpsTotal = estTpsFromDpt(kab.dpt / Math.max(1, kab.pac || 1));

  return (
    <>
      <div className="alert info">Di sinilah letak PAC di pohon organisasi: <b>DPW → DPC {token} → PAC {kecamatan}</b>. Hak akses aplikasi diturunkan dari simpul ini — bukan dari kemauan siapa pun.</div>

      <div className="kpis">
        <Kpi label="Jenjang" value="PAC" sub={`Kecamatan ${kecamatan}`} tone="gold" />
        <Kpi label="Induk" value={`DPC ${token}`} sub={kab.name} tone="good" />
        <Kpi label="Est. TPS kecamatan" value={estTpsTotal} sub="±270 pemilih/TPS" tone="blue" />
        <Kpi label="Peran di PAC" value="3" sub="PAC • Desa • Saksi TPS" />
      </div>

      <div className="panel">
        <h2>Posisi PAC {kecamatan} di Pohon</h2>
        <div style={{ display: 'grid', gap: 8 }}>
          <div style={{ background: '#101f3d', border: '1px solid #1e3a8a', borderRadius: 12, padding: '10px 14px' }}><b style={{ color: '#bfdbfe' }}>🏛️ DPW PPP Jawa Timur</b><div className="mut small">Menetapkan strategi, anggaran, &amp; peran tingkat provinsi</div></div>
          <div style={{ background: '#052e1b', border: '1px solid #166534', borderRadius: 12, padding: '10px 14px', marginLeft: 20 }}><b style={{ color: '#86efac' }}>🏙️ DPC {token}</b> <StatusBadge status={kab.dpc} /><div className="mut small">Memverifikasi PAC &amp; mengonsolidasikan laporan ke DPW</div></div>
          <div style={{ background: '#241505', border: '2px solid #f59e0b', borderRadius: 12, padding: '10px 14px', marginLeft: 40 }}><b style={{ color: '#fcd34d' }}>🏘️ PAC {kecamatan} — Anda di sini</b><div className="mut small">Eksekusi tingkat kecamatan: coklit, kader, saksi, aspirasi, insiden</div></div>
          <div style={{ background: '#1c1917', border: '1px solid #57534e', borderRadius: 12, padding: '10px 14px', marginLeft: 60 }}><b style={{ color: '#d6d3d1' }}>🌾 Ranting — Desa/Kelurahan</b><div className="mut small">Penggerak tingkat desa: {desaList.join(', ')} (daftar contoh)</div></div>
        </div>
        <p className="mut small" style={{ marginTop: 10 }}>Eskalasi berjenjang: <b>PAC → DPC {token} → DPW → Bawaslu/Kesbangpol</b> (pelanggaran) • <b>Relawan/Saksi → PAC/DPC</b> (laporan C1 &amp; insiden).</p>
      </div>

      <div className="panel">
        <h2>Siapa Berwenang di PAC {kecamatan}</h2>
        <Table>
          <thead><tr><th>Peran (role_assignment)</th><th>Scope</th><th>Akses aplikasi</th><th>Ditetapkan oleh</th></tr></thead>
          <tbody>
            <tr><td><b>subdistrict_coordinator</b></td><td className="small">subdistrict_id kecamatan ini</td><td>Konsol PAC (terkunci ke {kecamatan})</td><td>Admin Provinsi (super_admin/national_admin)</td></tr>
            <tr><td><b>village_coordinator</b></td><td className="small">village_id desanya</td><td>Konsol PAC (terkunci ke desanya)</td><td>Admin Provinsi</td></tr>
            <tr><td><b>page_worker</b></td><td className="small">tps_id TPS-nya</td><td>SIGAP Relawan (terkunci ke TPS)</td><td>Admin Provinsi (atau DPC atas nama DPW)</td></tr>
            <tr><td><b>district_coordinator</b></td><td className="small">regency_id — {effRegency}</td><td>Konsol DPC (semua PAC di bawahnya) — bukan Konsol PAC</td><td>Admin Provinsi</td></tr>
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 8 }}>Ingin mengubah/menambah pengurus PAC? <b>Tidak bisa dari konsol ini</b> — usulkan ke DPC {token}; penetapan resmi hanya oleh Admin Provinsi lewat menu <b>Pengguna &amp; Peran</b> (DPW). Lihat panduan lengkap di bawah.</p>
      </div>

      <OrgAccessGuide />
          <OrgStruktur mode="pac" />
    </>
  );
}
