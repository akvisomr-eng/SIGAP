import React, { useEffect, useMemo, useState } from 'react';
import { Kpi, Table, StatusBadge, downloadCSV } from '../components/ui.jsx';
import { supabase, demoMode, schemaTable } from '../lib/supabase.js';
import { kabkotaTargets, fmt } from '../lib/demoData.js';

const fmtStatus = (s) => s;
const sum = (rows, key) => rows.reduce((a, r) => a + (Number(r[key]) || 0), 0);

export default function Forecast() {
  const [liveRows, setLiveRows] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('dprd_kabkota');

  useEffect(() => {
    if (demoMode) return;
    schemaTable('report', 'v_forecast_2029').select('*').then(({ data, error }) => {
      if (error) setError(error.message); else setLiveRows(data || []);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const kabRows = useMemo(() => {
    if (liveRows) return liveRows.filter((r) => r.body_level === 'dprd_kabkota');
    return kabkotaTargets.dapil.map((r) => ({
      code: r.code, name: r.name, body_level: 'dprd_kabkota', regency_id: r.id,
      seat_count: r.seats, ppp_votes_2024: r.ppp_votes_2024, target_votes: r.target_votes_2029,
      min_votes: r.min_votes_for_target_2029, gap_votes: r.gap_votes, target_seats: r.target_seats_2029,
      status: r.status, method: 'Sainte-Lague',
    }));
  }, [liveRows]);
  const provRows = useMemo(() => (liveRows ? liveRows.filter((r) => r.body_level === 'dprd_provinsi') : []), [liveRows]);
  const riRows = useMemo(() => (liveRows ? liveRows.filter((r) => r.body_level === 'dpr_ri') : []), [liveRows]);

  const t = kabkotaTargets.totals;
  const shown = tab === 'dprd_kabkota' ? kabRows : tab === 'dprd_provinsi' ? provRows : riRows;
  const shownTotalGap = sum(shown, 'gap_votes');
  const shownSeats = sum(shown, 'target_seats');
  const shownBaseline = sum(shown, 'ppp_votes_2024');
  const shownTarget = sum(shown, 'target_votes');

  return (
    <>
      <div className="kpis">
        <Kpi label="DPR RI (3 dapil)" value="797.596 suara" sub="REBUT JTRI3/8/11 • gap +119.369 • hanya jika lolos PT" tone="red" />
        <Kpi label="DPRD Provinsi (8 dapil inti)" value="979.960 suara" sub="stretch 8 kursi: 1.092.348" tone="gold" />
        <Kpi label="DPRD Kab/Kota (6 wilayah)" value={`${fmt(t.target_votes_2029)} suara`} sub={`${t.target_seats_2029} kursi • gap +${fmt(t.gap_votes)}`} tone="good" />
        <Kpi label="Baseline 2024 (k/k)" value={`${fmt(t.ppp_votes_2024)} • ${t.ppp_seats_2024} kursi`} sub="Sainte-Laguë tanpa PT" tone="blue" />
      </div>

      <div className="alert info">Metode: <b>Sainte-Laguë tanpa parliamentary threshold</b> (khusus DPRD kab/kota &amp; provinsi; DPR RI tunduk PT nasional 2029). Asumsi: total suara valid tumbuh <b>+5%</b>, target per dapil = minimum peringkat terakhir + <b>margin +12%</b>. Status: <span className="badge b-green">PERTAHANKAN</span> mempertahankan kursi 2024 • <span className="badge b-red">REBUT</span> merebut kursi • <span className="badge b-blue">NAIK</span> menambah kursi • <span className="badge b-gold">PANTAU</span> batas tipis.</div>
      {error && <div className="alert">⚠️ Mode live gagal memuat report.v_forecast_2029: {error}</div>}

      <div className="tabs">
        <button className={'tab' + (tab === 'dprd_kabkota' ? ' active' : '')} onClick={() => setTab('dprd_kabkota')}>DPRD Kab/Kota ({kabRows.length})</button>
        <button className={'tab' + (tab === 'dprd_provinsi' ? ' active' : '')} onClick={() => setTab('dprd_provinsi')}>DPRD Provinsi ({provRows.length})</button>
        <button className={'tab' + (tab === 'dpr_ri' ? ' active' : '')} onClick={() => setTab('dpr_ri')}>DPR RI ({riRows.length})</button>
      </div>

      <div className="kpis">
        <Kpi label="Σ Baseline 2024" value={fmt(shownBaseline)} tone="blue" />
        <Kpi label="Σ Target 2029" value={fmt(shownTarget)} tone="good" />
        <Kpi label="Σ Gap" value={`+${fmt(shownTotalGap)}`} tone="gold" />
        <Kpi label="Σ Kursi target" value={shownSeats} />
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 10 }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Rincian per dapil</h2>
          <button className="btn secondary small" onClick={() => downloadCSV(`forecast_${tab}.csv`, shown)}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>Dapil</th><th>Nama</th><th>Kursi</th><th>PPP 2024</th><th>Min. suara</th><th>Target 2029</th><th>Gap</th><th>Kursi tgt</th><th>Status</th></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.code}>
                <td><b>{r.code}</b></td>
                <td>{r.name}</td>
                <td>{r.seat_count}</td>
                <td>{fmt(r.ppp_votes_2024)}</td>
                <td>{fmt(r.min_votes)}</td>
                <td>{fmt(r.target_votes)}</td>
                <td>+{fmt(r.gap_votes)}</td>
                <td>{r.target_seats}</td>
                <td><StatusBadge status={fmtStatus(r.status)} /></td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan="9" className="mut">Data {tab} hanya tersedia di mode live (report.v_forecast_2029). Mode demo memuat 40 dapil kab/kota tervalidasi.</td></tr>}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>Sumber: {demoMode ? 'data/targets_kabkota_2029.json (Sainte-Laguë, divalidasi)' : 'report.v_forecast_2029 (Supabase live)'}. DPT 2029 resmi belum terbit — proyeksi berbasis baseline 2024.</p>
      </div>
    </>
  );
}
