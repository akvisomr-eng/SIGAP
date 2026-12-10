import React from 'react';
import { Link } from 'react-router-dom';
import { Kpi, downloadCSV } from '../components/ui.jsx';
import { KABKOTA, PROGRAMS, TOTAL_BUDGET, TOTAL_SPENT, ASPIRASI, PROPOSALS, TPS_RESULTS, kabkotaTargets, fmt, miliarShort } from '../lib/demoData.js';
import { demoMode } from '../lib/supabase.js';

export default function Laporan() {
  const t = kabkotaTargets.totals;
  const spentPct = (TOTAL_SPENT / TOTAL_BUDGET) * 100;

  const docs = [
    { id: 'ringkasan-eksekutif', icon: '📋', title: 'Ringkasan Eksekutif Target 2029', desc: 'Untuk Ketua DPW & 38 Ketua DPC — posisi, risiko, langkah 90 hari', tag: 'Pimpinan' },
    { id: 'serapan', icon: '💰', title: 'Laporan Realisasi Serapan Anggaran', desc: 'Per program: rencana vs terserap vs progres + temuan auditor', tag: 'Keuangan' },
    { id: 'aspirasi', icon: '📣', title: 'Rekap Aspirasi Masyarakat per Dapil', desc: 'Status penanganan + komitmen 7 hari', tag: 'Administrasi' },
    { id: 'tps', icon: '🟢', title: 'Rekap Hasil TPS (Simulasi / Hari-H)', desc: 'Alur C1 → posko → PHPU; contoh roll-up per kab/kota', tag: 'Saksi' },
  ];

  const reports = [
    { title: 'Master 38 Kab/Kota + status DPC/PAC', desc: 'Kode BPS, DPC terverifikasi, PAC, est. DPT', file: 'master_kabkota.csv', rows: KABKOTA },
    { title: 'Estimasi DPT per Kab/Kota (backbone 2024)', desc: 'DPT resmi 2029 menunggu KPU — data sementara', file: 'dpt_estimasi.csv', rows: KABKOTA.map(r => ({ kode: r.code, kabkota: r.name, est_dpt: r.dpt })) },
    { title: 'Forecast DPRD Kab/Kota 2029 (Sainte-Laguë)', desc: `${kabkotaTargets.dapil.length} dapil tervalidasi (6 wilayah)`, file: 'forecast_kabkota_2029.csv', rows: kabkotaTargets.dapil },
    { title: 'Program & kegiatan pemenangan', desc: 'Kode, status, progres, rencana vs serapan', file: 'program.csv', rows: PROGRAMS },
    { title: 'Realisasi serapan anggaran', desc: 'Rencana vs terserap per program', file: 'serapan.csv', rows: PROGRAMS.map(p => ({ kode: p.code, program: p.name, rencana_rp: p.planned, terserap_rp: p.spent, serapan_pct: ((p.spent / p.planned) * 100).toFixed(1) })) },
    { title: 'Aspirasi masyarakat per dapil', desc: 'Tiket masuk + status penanganan', file: 'aspirasi.csv', rows: ASPIRASI },
    { title: 'Usulan program (PAC/DPC → DPW)', desc: 'Status review & approval', file: 'usulan_program.csv', rows: PROPOSALS },
    { title: 'Hasil TPS (real-time / demo)', desc: 'Perolehan suara PPP per TPS + status', file: 'tps_result.csv', rows: TPS_RESULTS },
  ];

  return (
    <>
      <div className="kpis">
        <Kpi label="Target DPRD Kab/Kota 2029" value={`${fmt(t.target_votes_2029)} • ${t.target_seats_2029} kursi`} sub={`gap +${fmt(t.gap_votes)} (baseline ${fmt(t.ppp_votes_2024)} • ${t.ppp_seats_2024} kursi)`} tone="good" />
        <Kpi label="DPR RI (3 dapil prioritas)" value="797.596 suara" sub="JTRI3/8/11 — gap +119.369, syarat PT lolos" tone="red" />
        <Kpi label="DPRD Provinsi (8 dapil inti)" value="979.960 suara" sub="stretch 8 kursi: 1.092.348" tone="gold" />
        <Kpi label="Serapan program" value={`${spentPct.toFixed(1)}%`} sub={`${miliarShort(TOTAL_SPENT)} / ${miliarShort(TOTAL_BUDGET)}`} tone="blue" />
      </div>

      <div className="panel">
        <h2>📄 Pratinjau dokumen resmi (kop DPW PPP Jatim) — cetak jadi PDF</h2>
        <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
          {docs.map((d) => (
            <Link key={d.id} to={`/laporan/${d.id}`} className="agent-card" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
              <div style={{ fontSize: 26 }}>{d.icon}</div>
              <b>{d.title}</b>
              <p className="mut small" style={{ margin: '6px 0 8px' }}>{d.desc}</p>
              <span className="badge b-blue">{d.tag}</span> <span className="badge b-gray">Pratinjau &amp; cetak →</span>
            </Link>
          ))}
        </div>
        <p className="mut small" style={{ marginTop: 10 }}>Klik dokumen → pratinjau ber-kop di layar → tombol <b>Cetak / Simpan PDF</b> (print-to-PDF bawaan browser; gratis). Untuk laporan DPW lain, bilang saja — paket dokumen bisa ditambah.</p>
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div><h2 style={{ margin: 0, border: 0, padding: 0 }}>Ekspor data mentah (CSV)</h2><p className="mut small">Sainte-Laguë tanpa PT • growth +5% • margin +12% • {demoMode ? 'mode demo (data contoh)' : 'live Supabase'}</p></div>
        </div>
      </div>
      {reports.map((r) => (
        <div className="panel" key={r.file} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div><b>{r.title}</b><div className="mut small">{r.desc}</div></div>
          <button className="btn secondary" onClick={() => downloadCSV(r.file, r.rows)}>⬇ {r.file}</button>
        </div>
      ))}
    </>
  );
}
