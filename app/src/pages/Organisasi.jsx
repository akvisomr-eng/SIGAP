import React from 'react';
import { Kpi, Table, StatusBadge } from '../components/ui.jsx';
import { KABKOTA, fmt } from '../lib/demoData.js';

export default function Organisasi() {
  const dpcVerified = KABKOTA.filter((k) => k.dpc === 'Terverifikasi').length;
  const pacTotal = KABKOTA.reduce((a, k) => a + k.pac, 0);
  const pacMadura = KABKOTA.filter((k) => ['3526','3527','3528','3529'].includes(k.code)).reduce((a, k) => a + k.pac, 0);

  return (
    <>
      <div className="alert info">Pohon organisasi resmi (skema <code>core.party_unit</code>): <b>DPW Jawa Timur → DPC (38) → PAC (per kecamatan) → Ranting → Anak Ranting</b>. Terhubung ke <code>core.party_position</code> (pengurus), <code>field.page_worker</code> (kader/saksi), dan <code>ref.tps</code>.</div>
      <div className="kpis">
        <Kpi label="DPW" value="1" sub="DPW PPP Jawa Timur" tone="good" />
        <Kpi label="DPC terverifikasi" value={`${dpcVerified}/38`} tone="gold" />
        <Kpi label="PAC terdaftar" value={fmt(pacTotal)} sub={`Madura: ${pacMadura} PAC`} tone="blue" />
        <Kpi label="Target struktur" value="38 DPC + 656 PAC" sub="1 PAC per kecamatan (total Jatim ±656)" />
      </div>
      <div className="panel">
        <h2>Status DPC &amp; PAC per Kab/Kota</h2>
        <Table>
          <thead><tr><th>Kab/Kota</th><th>DPC</th><th>PAC</th><th>% PAC vs kecamatan</th><th>Aksi</th></tr></thead>
          <tbody>
            {KABKOTA.filter((k) => k.dpc === 'Terverifikasi' || k.pac > 0).map((k) => (
              <tr key={k.id}>
                <td><b>{k.name}</b></td>
                <td><StatusBadge status={k.dpc} /></td>
                <td>{k.pac}</td>
                <td>{Math.min(100, Math.round((k.pac / 28) * 100))}%</td>
                <td><button className="btn secondary small" onClick={() => alert('Mode demo: generate PAC dari DPT/desa akan aktif saat Supabase terhubung (tabel core.party_unit).')}>Generate PAC</button></td>
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>DPC belum terverifikasi: {KABKOTA.length - dpcVerified}. Prioritas pembentukan mengikuti <code>docs/JATIM_SCOPE.md</code> (Madura ✅ → Tapal Kuda → Malang → Pantura → lainnya).</p>
      </div>
    </>
  );
}
