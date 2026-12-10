import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Kpi, Table, ProgressBar, StatusBadge, downloadCSV } from '../components/ui.jsx';
import { PROGRAMS, TOTAL_BUDGET, TOTAL_SPENT, miliarShort } from '../lib/demoData.js';

export default function Keuangan() {
  const chart = PROGRAMS.map((p) => ({ name: p.code, Rencana: p.planned / 1e9, Terserap: p.spent / 1e9 }));
  const gap = TOTAL_BUDGET - TOTAL_SPENT;
  const alerts = PROGRAMS.filter((p) => p.spent / p.planned < 0.25 && p.status === 'berjalan');

  return (
    <>
      <div className="kpis">
        <Kpi label="Total rencana" value={miliarShort(TOTAL_BUDGET)} tone="blue" />
        <Kpi label="Total terserap" value={miliarShort(TOTAL_SPENT)} tone="good" />
        <Kpi label="Sisa anggaran" value={miliarShort(gap)} sub={`${((gap / TOTAL_BUDGET) * 100).toFixed(1)}% belum terserap`} tone="gold" />
        <Kpi label="Serapan kritis" value={alerts.length} sub="program berjalan < 25%" tone="red" />
      </div>
      {alerts.length > 0 && (
        <div className="alert">⚠️ Serapan &lt;25% &amp; status berjalan: {alerts.map((a) => a.code).join(', ')} — perlu akselerasi penyerapan dana atau revisi perencanaan.</div>
      )}
      <div className="panel">
        <h2>Rencana vs Terserap per Program (miliar Rp)</h2>
        <div style={{ height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} margin={{ left: 0, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#22304f" />
              <XAxis dataKey="name" tick={{ fill: '#8fa3bf', fontSize: 11 }} />
              <YAxis tick={{ fill: '#8fa3bf', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#141f36', border: '1px solid #22304f', borderRadius: 8 }} />
              <Bar dataKey="Rencana" fill="#60a5fa" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Terserap" radius={[4, 4, 0, 0]}>
                {chart.map((c, i) => <Cell key={i} fill={c.Terserap / c.Rencana < 0.25 ? '#f87171' : '#2dd4bf'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Rincian serapan per program</h2>
          <button className="btn secondary small" onClick={() => downloadCSV('keuangan.csv', PROGRAMS.map(p => ({ kode: p.code, rencana: p.planned, terserap: p.spent, pct: ((p.spent / p.planned) * 100).toFixed(1) })))}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>Kode</th><th>Program</th><th>Rencana</th><th>Terserap</th><th>Serapan</th><th>Status</th></tr></thead>
          <tbody>
            {PROGRAMS.map((p) => {
              const pct = (p.spent / p.planned) * 100;
              return (
                <tr key={p.id}>
                  <td><b>{p.code}</b></td><td>{p.name}</td><td>{miliarShort(p.planned)}</td><td>{miliarShort(p.spent)}</td>
                  <td style={{ minWidth: 140 }}><ProgressBar value={pct} warn={pct < 25} /><span className="mut small">{pct.toFixed(1)}%</span></td>
                  <td><StatusBadge status={p.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>Sumber live: skema <code>money.budget_line → money.expense</code> + <code>service.program</code>. Mode demo memakai contoh dummy. Serapan dihitung otomatis dari transaksi, bukan input manual.</p>
      </div>
    </>
  );
}
