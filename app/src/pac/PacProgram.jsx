import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { Table, ProgressBar, StatusBadge, Kpi, downloadCSV } from '../components/ui.jsx';
import { miliarShort } from '../lib/demoData.js';
import { progForWilayah } from '../lib/scope.js';

// Program & kegiatan yang menyentuh wilayah PAC ini
export default function PacProgram() {
  const { kab, token } = useOutletContext();
  const programs = progForWilayah(kab);
  const planned = programs.reduce((a, p) => a + (Number(p.planned) || 0), 0);
  const spent = programs.reduce((a, p) => a + (Number(p.spent) || 0), 0);

  return (
    <>
      <div className="kpis">
        <Kpi label="Program wilayah" value={programs.length} tone="blue" />
        <Kpi label="Rencana" value={miliarShort(planned)} />
        <Kpi label="Terserap" value={miliarShort(spent)} sub={`${planned > 0 ? ((spent / planned) * 100).toFixed(1) : 0}%`} tone="good" />
      </div>
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Program &amp; Kegiatan — {kab.name}</h2>
          <button className="btn secondary" onClick={() => downloadCSV(`program_pac_${kab.id}.csv`, programs)}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>Kode</th><th>Program</th><th>Lead</th><th>Rencana</th><th>Terserap</th><th>Serapan</th><th>Status</th></tr></thead>
          <tbody>
            {programs.map((p) => {
              const pct = p.planned > 0 ? (p.spent / p.planned) * 100 : 0;
              return <tr key={p.id}><td><b>{p.code}</b></td><td className="small" style={{ maxWidth: 320 }}>{p.name}<div className="mut small">{p.category} • {p.starts_on} → {p.ends_on}</div></td><td>{p.lead}</td><td>{miliarShort(p.planned)}</td><td>{miliarShort(p.spent)}</td><td style={{ minWidth: 130 }}><ProgressBar value={pct} warn={pct < 25} /><span className="mut small">{pct.toFixed(1)}%</span></td><td><StatusBadge status={p.status} /></td></tr>;
            })}
            {programs.length === 0 && <tr><td colSpan="7" className="mut">Belum ada program untuk wilayah ini — ajukan kebutuhan Anda lewat menu <b>Usulan &amp; Aspirasi</b>.</td></tr>}
          </tbody>
        </Table>
      </div>
    </>
  );
}
