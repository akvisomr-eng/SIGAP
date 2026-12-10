import React, { useState } from 'react';
import { Kpi, Table, StatusBadge, ProgressBar, downloadCSV } from '../components/ui.jsx';
import { PROGRAMS, TOTAL_BUDGET, TOTAL_SPENT, miliarShort } from '../lib/demoData.js';

export default function Program() {
  const [filter, setFilter] = useState('semua');
  const filtered = PROGRAMS.filter((p) => filter === 'semua' ? true : p.status === filter);
  const spentPct = (TOTAL_SPENT / TOTAL_BUDGET) * 100;
  const avgProgress = PROGRAMS.reduce((a, p) => a + p.progress, 0) / PROGRAMS.length;

  return (
    <>
      <div className="kpis">
        <Kpi label="Total program" value={PROGRAMS.length} tone="blue" />
        <Kpi label="Rencana anggaran" value={miliarShort(TOTAL_BUDGET)} tone="gold" />
        <Kpi label="Terserap" value={`${miliarShort(TOTAL_SPENT)} (${spentPct.toFixed(1)}%)`} tone="good" />
        <Kpi label="Rata-rata progres" value={`${avgProgress.toFixed(0)}%`} />
      </div>
      <div className="panel">
        <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
          <select style={{ maxWidth: 200 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="semua">Semua status</option>
            <option value="berjalan">Berjalan</option>
            <option value="selesai">Selesai</option>
          </select>
          <button className="btn secondary" onClick={() => downloadCSV('program.csv', PROGRAMS)}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>Kode</th><th>Program</th><th>Kategori</th><th>Lead</th><th>Rencana</th><th>Terserap</th><th>Progres</th><th>Status</th><th>Target</th></tr></thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id}>
                <td><b>{p.code}</b></td>
                <td>{p.name}</td>
                <td>{p.category}</td>
                <td>{p.lead}</td>
                <td>{miliarShort(p.planned)}</td>
                <td>{miliarShort(p.spent)}</td>
                <td style={{ minWidth: 130 }}><ProgressBar value={p.progress} /><span className="mut small">{p.progress}%</span></td>
                <td><StatusBadge status={p.status} /></td>
                <td className="small">{p.target}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </>
  );
}
