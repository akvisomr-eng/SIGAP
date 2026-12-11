import React from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { Kpi, Table, StatusBadge, Empty } from '../components/ui.jsx';
import { KABKOTA, TIM_SUKSES } from '../lib/demoData.js';
import { kabToken, CONTOH_KECAMATAN } from '../lib/scope.js';
import { useAuth, PAC_ROLES } from '../lib/auth.jsx';
import OrgAccessGuide from '../components/OrgAccessGuide.jsx';
import OrgStruktur from '../components/OrgStruktur.jsx';

// Struktur organisasi wilayah: DPW → DPC kab → PAC kecamatan

export default function DpcOrganisasi() {
  const { kab } = useOutletContext();
  const { role, demoMode } = useAuth();
  const canOpenPac = demoMode || (role?.role && PAC_ROLES.includes(role.role));
  const token = kabToken(kab);
  const pacList = CONTOH_KECAMATAN[kab.id] || [];
  const formed = Math.min(kab.pac || 0, pacList.length || kab.pac || 0);
  const totalPac = kab.pac || 0;
  const tim = TIM_SUKSES.filter((t) => String(t.wilayah || '').toLowerCase().includes(token.toLowerCase()));

  return (
    <>
      <div className="kpis">
        <Kpi label="Status DPC" value={kab.dpc === 'Terverifikasi' ? 'Terverifikasi' : 'Belum'} tone={kab.dpc === 'Terverifikasi' ? 'good' : 'red'} />
        <Kpi label="PAC terbentuk" value={totalPac} sub="dari total kecamatan" tone="blue" />
        <Kpi label="Tim Sukses wilayah" value={tim.length} sub="dari database" />
        <Kpi label="Target kursi 2029" value={kab.kursi ?? '—'} sub="kursi PPP 2024" tone="gold" />
      </div>

      {/* Struktur berjenjang */}
      <div className="panel">
        <h2>Struktur Berjenjang — {kab.name}</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          <div style={{ background: '#101f3d', border: '1px solid #1e3a8a', borderRadius: 12, padding: '10px 14px' }}><b style={{ color: '#bfdbfe' }}>DPW PPP Jawa Timur</b><div className="mut small">Strategi, anggaran, verifikasi akhir • 38 kab/kota</div></div>
          <div style={{ background: '#052e1b', border: '1px solid #166534', borderRadius: 12, padding: '10px 14px', marginLeft: 24 }}><b style={{ color: '#86efac' }}>DPC {token}</b> <StatusBadge status={kab.dpc} /><div className="mut small">Eksekusi wilayah • {kab.pac} PAC terbentuk • est. DPT ±{kab.dpt.toLocaleString('id-ID')}</div></div>
          <div style={{ marginLeft: 48, display: 'grid', gap: 6 }}>
            {pacList.slice(0, totalPac).map((kec, idx) => (
              <div key={kec} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, background: '#0d2417', border: '1px solid #14532d', borderRadius: 10, padding: '8px 12px', fontSize: 12 }}>
                <span><b>PAC {kec}</b>{idx >= 16 ? ' (penggabungan)' : ''}</span>
                <span className="badge b-green">terbentuk</span>
              </div>
            ))}
            {pacList.length === 0 && <Empty>Daftar PAC untuk wilayah ini belum dipetakan — konfirmasi ke DPW atau buat manual di menu PAC.</Empty>}
            {pacList.length > 0 && pacList.length < totalPac && <div className="mut small">+ {totalPac - pacList.length} PAC lainnya (belum ada daftar nama kecamatan di sistem — lengkapi via konsol PAC).</div>}
          </div>
        </div>
        <p className="mut small" style={{ marginTop: 10 }}>Alur persetujuan: <b>PAC mengusulkan → DPC memverifikasi → DPW menetapkan.</b> Pembentukan/verifikasi PAC dilakukan DPC via menu {canOpenPac ? <Link to="/pac">Konsol PAC</Link> : <b>Konsol PAC (khusus peran PAC / Admin Provinsi)</b>} dengan admin wilayah masing-masing.</p>
      </div>

      <OrgAccessGuide />

      <div className="panel">
        <h2>Koordinator &amp; Penggerak di Wilayah</h2>
        <Table>
          <thead><tr><th>Nama</th><th>Peran</th><th>Wilayah</th><th>Cakupan TPS</th></tr></thead>
          <tbody>
            {tim.map((t) => <tr key={t.id}><td><b>{t.nama}</b></td><td>{t.peran}</td><td>{t.wilayah}</td><td>{t.tps_count}</td></tr>)}
            {tim.length === 0 && <tr><td colSpan="4" className="mut">Belum ada data pengurus wilayah — isi via menu Tim Sukses &amp; Saksi.</td></tr>}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>Saksi/capres/wali: verifikasi SK &amp; surat tugas sebelum hari-H (lihat Hari-H Checklist di aplikasi Relawan).</p>
      </div>
          <OrgStruktur mode="dpc" />
    </>
  );
}
