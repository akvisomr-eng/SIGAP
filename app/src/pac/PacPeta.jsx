import React, { useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Kpi, Table, StatusBadge, ProgressBar, downloadCSV } from '../components/ui.jsx';
import { kabkotaTargets, fmt } from '../lib/demoData.js';
import { targetsForWilayah, fmtVote } from '../lib/scope.js';
import { estTpsFromDpt, loadScope } from '../lib/portal.js';

const seedDesa = [
  { id: 1, desa: 'Blega', dpt: 2450, tercoklit: 1830 },
  { id: 2, desa: 'Blega Utara', dpt: 1890, tercoklit: 1205 },
  { id: 3, desa: 'Klatakan', dpt: 1540, tercoklit: 460 },
  { id: 4, desa: 'Aenganyar', dpt: 2210, tercoklit: 2210 },
];

// Peta Politik dari jenjang PAC — indikator per desa + sasaran dapil kabupaten
export default function PacPeta() {
  const { kab, kecamatan, effRegency, token } = useOutletContext();
  const desaRows = loadScope('sigap_pac_desa_' + effRegency, seedDesa) || seedDesa;
  const targets = targetsForWilayah(kabkotaTargets, kab);
  const totalDpt = desaRows.reduce((a, r) => a + (Number(r.dpt) || 0), 0);

  const desaTargets = useMemo(() => desaRows.map((r) => {
    const share = totalDpt > 0 ? (Number(r.dpt) || 0) / totalDpt : 0;
    return { ...r, share, estTps: estTpsFromDpt(r.dpt), estVotesTarget: 0 };
  }), [desaRows, totalDpt]);

  return (
    <>
      <div className="alert info">Peta ini <b>dari jenjang PAC</b>: indikator per desa (DPT, est. TPS, progres coklit) + sasaran dapil kabupaten (data Sainte-Laguë tervalidasi). Angka per desa = <b>ESTIMASI perencanaan</b>, bukan hasil resmi KPU.</div>

      <div className="kpis">
        <Kpi label="Desa terpetakan" value={desaRows.length} tone="blue" />
        <Kpi label="Est. TPS kecamatan" value={fmt(estTpsFromDpt(totalDpt))} sub="±270/TPS" />
        <Kpi label="Dapil tervalidasi" value={targets.length} sub={targets.map((t) => t.code).join(', ') || '—'} tone="gold" />
        <Kpi label="Target kursi kab" value={targets.reduce((a, t) => a + (Number(t.target_seats_2029) || 0), 0) || '—'} tone="good" />
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}><h2 style={{ margin: 0, border: 0, padding: 0 }}>Indikator per Desa — PAC {kecamatan}</h2><button className="btn secondary" onClick={() => downloadCSV(`peta_pac_${kecamatan}.csv`, desaTargets)}>⬇ CSV</button></div>
        <Table>
          <thead><tr><th>Desa</th><th>DPT</th><th>Est. TPS</th><th>% DPT kec.</th><th>Coklit</th><th>Progres</th></tr></thead>
          <tbody>
            {desaTargets.map((r) => {
              const p = r.dpt > 0 ? (r.tercoklit / r.dpt) * 100 : 0;
              return <tr key={r.id}><td><b>{r.desa}</b></td><td>{fmt(r.dpt)}</td><td>{r.estTps}</td><td>{(r.share * 100).toFixed(1)}%</td><td>{fmt(r.tercoklit)} / {fmt(r.dpt)}</td><td style={{ minWidth: 130 }}><ProgressBar value={p} warn={p < 50} /><span className="mut small">{p.toFixed(1)}%</span></td></tr>;
            })}
            {desaTargets.length === 0 && <tr><td colSpan="6" className="mut">Isi data DPT per desa dulu di menu <b>Coklit Desa</b>.</td></tr>}
          </tbody>
        </Table>
      </div>

      <div className="panel">
        <h2>Sasaran Dapil — {kab.name}</h2>
        <Table>
          <thead><tr><th>Dapil</th><th>PPP 2024</th><th>%</th><th>Kursi PPP ’24</th><th>Target ’29</th><th>Gap suara</th><th>Status</th></tr></thead>
          <tbody>
            {targets.map((t) => <tr key={t.code}><td><b>{t.code}</b></td><td>{fmtVote(t.ppp_votes_2024)}</td><td>{t.ppp_share_2024_pct?.toFixed(2)}%</td><td>{t.ppp_seats_2024}</td><td>{t.target_seats_2029}</td><td>{fmtVote(t.gap_votes)}</td><td><StatusBadge status={t.status} /></td></tr>)}
            {targets.length === 0 && <tr><td colSpan="7" className="mut">Belum ada data Sainte-Laguë untuk wilayah ini — akan tersedia saat ekstraksi 6 wilayah diperluas.</td></tr>}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>Target kursi &amp; gap suara per dapil: Sainte-Laguë 2024 (tervalidasi) untuk 6 wilayah; sisanya menyusul. Ini panduan perencanaan, bukan klaim kemenangan.</p>
      </div>
    </>
  );
}
