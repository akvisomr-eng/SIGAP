import React, { useMemo } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Kpi, ProgressBar, Table, Empty } from '../components/ui.jsx';
import { fmt } from '../lib/demoData.js';
import { estTpsFromDpt, loadScope } from '../lib/portal.js';
import { digestLines } from '../lib/aiEngine.js';
import { EscalationPanel } from '../components/AiAssistCard.jsx';

const seedDesa = [
  { id: 1, desa: 'Blega', dpt: 2450, tercoklit: 1830 },
  { id: 2, desa: 'Blega Utara', dpt: 1890, tercoklit: 1205 },
  { id: 3, desa: 'Klatakan', dpt: 1540, tercoklit: 460 },
  { id: 4, desa: 'Aenganyar', dpt: 2210, tercoklit: 2210 },
];
const seedKader = [
  { id: 1, nama: 'H. Zaini', peran: 'Ketua PAC', hadir: true },
  { id: 2, nama: 'Siti Rahmah', peran: 'Sekretaris PAC', hadir: true },
  { id: 3, nama: 'Moh. Toha', peran: 'Saksi TPS', hadir: false },
  { id: 4, nama: 'Dewi', peran: 'Relawan coklit', hadir: true },
];

export default function PacRingkasan() {
  const { kab, kecamatan, effRegency, token } = useOutletContext();
  const desaRows = loadScope('sigap_pac_desa_' + effRegency, seedDesa) || seedDesa;
  const kader = loadScope('sigap_pac_kader_' + effRegency + '_' + kecamatan, seedKader) || seedKader;

  const totalDpt = desaRows.reduce((a, r) => a + (Number(r.dpt) || 0), 0);
  const totalCoklit = desaRows.reduce((a, r) => a + (Number(r.tercoklit) || 0), 0);
  const pct = totalDpt > 0 ? (totalCoklit / totalDpt) * 100 : 0;
  const hadir = kader.filter((k) => k.hadir).length;
  const estTps = estTpsFromDpt(totalDpt || kab.dpt / Math.max(1, kab.pac || 1));
  const aiLines = React.useMemo(() => digestLines({ level: 'pac', incidentsPending: 0, proposalsPending: 0, dpsCoverage: pct }), [pct]);

  return (
    <>
      <div className="portal-hero">
        <div>
          <h1>Kecamatan {kecamatan}</h1>
          <p className="mut" style={{ margin: 0 }}>DPC {token} • Est. DPT ±{fmt(totalDpt)} • Est. TPS ±{fmt(estTps)} • Coklit <b>{pct.toFixed(1)}%</b> • Kehadiran kader <b>{hadir}/{kader.length}</b></p>
        </div>
        <div className="portal-hero-badge"><span className="badge b-amber">TARGET: COKLIT 100% SEBELUM HM</span></div>
      </div>

      <div className="kpis">
        <Kpi label="Progres Coklit" value={pct.toFixed(1) + '%'} sub={`${fmt(totalCoklit)} / ${fmt(totalDpt)} pemilih`} tone={pct >= 80 ? 'good' : pct >= 50 ? 'gold' : 'red'} />
        <Kpi label="Desa/Kelurahan" value={desaRows.length} />
        <Kpi label="Kader hadir" value={`${hadir}/${kader.length}`} tone={hadir === kader.length ? 'good' : 'gold'} />
        <Kpi label="Est. TPS kecamatan" value={fmt(estTps)} sub="±270 pemilih/TPS" tone="blue" />
      </div>
      <div className="panel" style={{ borderColor: '#1e3a8a' }}>
        <h2 style={{ margin: 0, border: 0, padding: 0 }}>🧠 Saran AI PAC</h2>
        <ul style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.8, fontSize: 13 }}>{aiLines.map((l, i) => <li key={i}>{l}</li>)}</ul>
        <p className="mut small" style={{ marginTop: 6 }}>AI lokal-first (offline). Analisis insiden: <Link to="/pac/insiden">Insiden 🧠</Link>. Analisis usulan: <Link to="/pac/usulan">Usulan 🧠</Link>. Struktur &amp; SK PAC: <Link to="/pac/organisasi">Organisasi</Link>.</p>
      </div>
      <EscalationPanel toLevels={['pac']} title="Keputusan dari jenjang di atas / AI untuk PAC" />

      {pct < 50 && <div className="alert">⚠️ Coklit baru {pct.toFixed(1)}% — kerahkan kader ke desa tertinggal (lihat tab Coklit) sebelum masa HM ditutup KPU.</div>}

      <div className="panel">
        <h2>Coklit per Desa — DPT vs Tercoklit</h2>
        <div style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={desaRows} margin={{ left: 0, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#22304f" />
              <XAxis dataKey="desa" tick={{ fill: '#8fa3bf', fontSize: 10 }} />
              <YAxis tick={{ fill: '#8fa3bf', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#141f36', border: '1px solid #22304f', borderRadius: 8 }} />
              <Bar dataKey="dpt" name="DPT" fill="#60a5fa" radius={[4, 4, 0, 0]} />
              <Bar dataKey="tercoklit" name="Tercoklit" fill="#2dd4bf" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid2">
        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: 0, border: 0, padding: 0 }}>Desa tertinggal (coklit &lt; 70%)</h2><Link className="btn secondary small" to="/pac/coklit">Kelola →</Link></div>
          <Table>
            <thead><tr><th>Desa</th><th>DPT</th><th>Tercoklit</th><th>%</th></tr></thead>
            <tbody>
              {desaRows.filter((r) => (r.dpt > 0 ? r.tercoklit / r.dpt < 0.7 : false)).map((r) => (
                <tr key={r.id}><td><b>{r.desa}</b></td><td>{fmt(r.dpt)}</td><td>{fmt(r.tercoklit)}</td><td>{r.dpt > 0 ? ((r.tercoklit / r.dpt) * 100).toFixed(1) : 0}%</td></tr>
              ))}
              {desaRows.filter((r) => (r.dpt > 0 ? r.tercoklit / r.dpt < 0.7 : false)).length === 0 && <tr><td colSpan="4" className="mut">Semua desa ≥ 70% coklit. Bagus!</td></tr>}
            </tbody>
          </Table>
        </div>
        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: 0, border: 0, padding: 0 }}>Absensi hari ini</h2><Link className="btn secondary small" to="/pac/kader">Kelola →</Link></div>
          {kader.map((k) => <div key={k.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '7px 0', borderBottom: '1px solid var(--line)', fontSize: 12 }}><span><b>{k.nama}</b> <span className="mut">— {k.peran}</span></span><span className={'badge ' + (k.hadir ? 'b-green' : 'b-red')}>{k.hadir ? 'HADIR' : 'TIDAK'}</span></div>)}
          {kader.length === 0 && <Empty>Belum ada kader tercatat.</Empty>}
        </div>
      </div>
    </>
  );
}
