import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { Table, ProgressBar, StatusBadge, Kpi, downloadCSV } from '../components/ui.jsx';
import { miliarShort } from '../lib/demoData.js';
import { progForWilayah } from '../lib/scope.js';

// Program & kegiatan yang menyentuh wilayah ini (lead menyebut kab, atau program DPW-wide)
export default function DpcProgram() {
  const { kab } = useOutletContext();
  const programs = progForWilayah(kab);
  const planned = programs.reduce((a, p) => a + (Number(p.planned) || 0), 0);
  const spent = programs.reduce((a, p) => a + (Number(p.spent) || 0), 0);
  const kritis = programs.filter((p) => p.status === 'berjalan' && p.spent / Math.max(1, Number(p.planned) || 1) < 0.25);

  return (
    <>
      <div className="kpis">
        <Kpi label="Program wilayah" value={programs.length} sub="termasuk program DPW-wide" tone="blue" />
        <Kpi label="Total rencana" value={miliarShort(planned)} />
        <Kpi label="Total terserap" value={miliarShort(spent)} sub={`${planned > 0 ? ((spent / planned) * 100).toFixed(1) : 0}% serapan`} tone="good" />
        <Kpi label="Serapan kritis" value={kritis.length} sub="< 25% & berjalan" tone={kritis.length ? 'red' : 'good'} />
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Program &amp; Kegiatan — {kab.name}</h2>
          <button className="btn secondary" onClick={() => downloadCSV(`program_${String(kab.name).replace(/\s+/g, '_')}.csv`, programs)}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>Kode</th><th>Program</th><th>Lead</th><th>Rencana</th><th>Terserap</th><th>Serapan</th><th>Target</th><th>Status</th></tr></thead>
          <tbody>
            {programs.map((p) => {
              const pct = p.planned > 0 ? (p.spent / p.planned) * 100 : 0;
              return (
                <tr key={p.id}>
                  <td><b>{p.code}</b></td>
                  <td style={{ maxWidth: 320 }}><div className="small">{p.name}</div><div className="mut small">{p.category} • {p.starts_on} → {p.ends_on}</div></td>
                  <td>{p.lead}</td>
                  <td>{miliarShort(p.planned)}</td>
                  <td>{miliarShort(p.spent)}</td>
                  <td style={{ minWidth: 130 }}><ProgressBar value={pct} warn={pct < 25} /><span className="mut small">{pct.toFixed(1)}%</span></td>
                  <td className="small" style={{ maxWidth: 220 }}>{p.target}</td>
                  <td><StatusBadge status={p.status} /></td>
                </tr>
              );
            })}
            {programs.length === 0 && <tr><td colSpan="8" className="mut">Belum ada program yang menyebut {kab.name} sebagai lead — ajukan kebutuhan wilayah Anda lewat modul <b>Usulan Program</b>.</td></tr>}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>Rincian resmi mengikuti <code>service.program</code>; angka rencana/terserap adalah contoh perencanaan sampai realisasi diinput via Keuangan &amp; Serapan.</p>
      </div>
    </>
  );
}
