import React from 'react';
import { Kpi, downloadCSV } from '../components/ui.jsx';
import { KABKOTA, DPT_TOTAL, PROGRAMS, TOTAL_BUDGET, TOTAL_SPENT, ASPIRASI, PROPOSALS, TPS_RESULTS, TPS_MASTER, kabkotaTargets, fmt, miliarShort } from '../lib/demoData.js';
import { demoMode } from '../lib/supabase.js';

export default function Laporan() {
  const t = kabkotaTargets.totals;
  const reports = [
    { title: 'Master 38 Kab/Kota + status DPC/PAC', desc: 'Kode BPS, DPC terverifikasi, PAC, est. DPT', file: 'master_kabkota.csv', rows: KABKOTA },
    { title: 'Estimasi DPT per Kab/Kota (backbone 2024)', desc: 'DPT resmi 2029 menunggu KPU — data sementara', file: 'dpt_estimasi.csv', rows: KABKOTA.map(r => ({ kode: r.code, kabkota: r.name, est_dpt: r.dpt })) },
    { title: 'Forecast DPRD Kab/Kota 2029 (Sainte-Laguë)', desc: `${kabkotaTargets.dapil.length} dapil tervalidasi (6 wilayah)`, file: 'forecast_kabkota_2029.csv', rows: kabkotaTargets.dapil },
    { title: 'Program & kegiatan pemenangan', desc: 'Kode, status, progres, rencana vs serapan', file: 'program.csv', rows: PROGRAMS },
    { title: 'Realisasi serapan anggaran', desc: 'Rencana vs terserap per program (miliar Rp)', file: 'serapan.csv', rows: PROGRAMS.map(p => ({ kode: p.code, program: p.name, rencana_rp: p.planned, terserap_rp: p.spent, serapan_pct: ((p.spent / p.planned) * 100).toFixed(1) })) },
    { title: 'Aspirasi masyarakat per dapil', desc: 'Tiket masuk + status penanganan', file: 'aspirasi.csv', rows: ASPIRASI },
    { title: 'Usulan program (PAC/DPC → DPW)', desc: 'Status review & approval', file: 'usulan_program.csv', rows: PROPOSALS },
    { title: 'Hasil TPS (real-time / demo)', desc: 'Perolehan suara PPP per TPS + status verifikasi', file: 'tps_result.csv', rows: TPS_RESULTS },
  ];

  return (
    <>
      <div className="kpis">
        <Kpi label="Target DPRD Kab/Kota 2029" value={`${fmt(t.target_votes_2029)} • ${t.target_seats_2029} kursi`} sub={`gap +${fmt(t.gap_votes)} (baseline ${fmt(t.ppp_votes_2024)} • ${t.ppp_seats_2024} kursi)`} tone="good" />
        <Kpi label="DPR RI (3 dapil prioritas)" value="797.596 suara" sub="JTRI3/8/11 — gap +119.369, syarat PT lolos" tone="red" />
        <Kpi label="DPRD Provinsi (8 dapil inti)" value="979.960 suara" sub="stretch 8 kursi: 1.092.348" tone="gold" />
        <Kpi label="Total program berjalan" value={PROGRAMS.length} sub={`Serapan ${miliarShort(TOTAL_SPENT)} / ${miliarShort(TOTAL_BUDGET)}`} tone="blue" />
      </div>
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div><h2 style={{ margin: 0, border: 0, padding: 0 }}>Pusat laporan &amp; ekspor</h2><p className="mut small">Seluruh angka: Sainte-Laguë tanpa PT • growth +5% • margin +12% • {demoMode ? 'mode demo (data contoh)' : 'live Supabase'}.</p></div>
          <button className="btn secondary" onClick={() => window.print()}>🖨 Cetak / PDF</button>
        </div>
      </div>
      {reports.map((r) => (
        <div className="panel" key={r.file} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div><b>{r.title}</b><div className="mut small">{r.desc}</div></div>
          <button className="btn secondary" onClick={() => downloadCSV(r.file, r.rows)}>⬇ {r.file}</button>
        </div>
      ))}
      <div className="alert info">Laporan resmi (PDF nota pimpinan) dirakit dari ekspor ini + narasi <code>docs/TARGET_2029.md</code> + <code>docs/STRATEGI_DPW_JATIM_2029.md</code>. Untuk pengiriman ke DPC/PAC, gunakan modul Pengaturan → Peran untuk distribusi tersegmentasi.</div>
    </>
  );
}
