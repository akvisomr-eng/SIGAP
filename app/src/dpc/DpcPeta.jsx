import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Kpi, Table, StatusBadge } from '../components/ui.jsx';
import { kabkotaTargets, fmt } from '../lib/demoData.js';
import { targetsForWilayah, fmtVote } from '../lib/scope.js';

// Peta Politik dari jenjang DPC — detail per dapil (Sainte-Laguë, data 2024 tervalidasi untuk 6 wilayah)
export default function DpcPeta() {
  const { kab } = useOutletContext();
  const targets = targetsForWilayah(kabkotaTargets, kab);
  const votes2024 = targets.reduce((a, r) => a + (Number(r.ppp_votes_2024) || 0), 0);
  const kursi2024 = targets.reduce((a, r) => a + (Number(r.ppp_seats_2024) || 0), 0);
  const kursiTarget = targets.reduce((a, r) => a + (Number(r.target_seats_2029) || 0), 0);
  const chart = targets.map((t) => ({ name: t.code, 'PPP 2024': t.ppp_votes_2024, 'Target 2029': t.target_votes_2029 }));

  return (
    <>
      <div className="alert info">Data Sainte-Laguë per dapil (2024 terverifikasi, 6 wilayah). Wilayah tanpa data tervalidasi menampilkan kartu <b>ESTIMASI</b> — jangan dijadikan dasar final sampai DPT &amp; rekap resmi masuk. Warna status: <StatusBadge status="PERTAHANKAN" /> <StatusBadge status="REBUT" /> <StatusBadge status="NAIK" /> <StatusBadge status="PANTAU" /></div>
      <div className="kpis">
        <Kpi label="Suara PPP 2024" value={fmtVote(votes2024)} sub={`${targets.length} dapil tervalidasi`} tone="blue" />
        <Kpi label="Kursi 2024" value={kursi2024} tone="gold" />
        <Kpi label="Target kursi 2029" value={kursiTarget} tone="good" />
        <Kpi label="Gap terbesar" value={fmtVote(targets.reduce((m, t) => Math.max(m, Number(t.gap_votes) || 0), 0))} sub="suara menuju target" />
      </div>

      {chart.length > 0 && (
        <div className="panel">
          <h2>PPP 2024 vs Target 2029 per Dapil</h2>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ left: 0, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#22304f" />
                <XAxis dataKey="name" tick={{ fill: '#8fa3bf', fontSize: 11 }} />
                <YAxis tick={{ fill: '#8fa3bf', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#141f36', border: '1px solid #22304f', borderRadius: 8 }} />
                <Bar dataKey="PPP 2024" fill="#60a5fa" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Target 2029" fill="#2dd4bf" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="panel">
        <h2>Rincian per Dapil — {kab.name}</h2>
        <Table>
          <thead><tr><th>Dapil</th><th>Kursi</th><th>PPP 2024</th><th>%</th><th>Peringkat</th><th>Kursi PPP</th><th>Target 2029</th><th>Target suara</th><th>Gap</th><th>Est. TPS</th><th>Status</th></tr></thead>
          <tbody>
            {targets.map((t) => (
              <tr key={t.code}>
                <td><b>{t.code}</b><div className="mut small">{t.name}</div></td>
                <td>{t.seats}</td>
                <td>{fmtVote(t.ppp_votes_2024)}</td>
                <td>{t.ppp_share_2024_pct?.toFixed(2)}%</td>
                <td>#{t.ppp_rank_2024 ?? '—'}</td>
                <td>{t.ppp_seats_2024}</td>
                <td>{t.target_seats_2029}</td>
                <td>{fmtVote(t.target_votes_2029)} ({t.target_share_2029_pct?.toFixed(2)}%)</td>
                <td><b>{fmtVote(t.gap_votes)}</b></td>
                <td>{t.est_tps ?? '—'}</td>
                <td><StatusBadge status={t.status} /></td>
              </tr>
            ))}
            {targets.length === 0 && <tr><td colSpan="11" className="mut">Belum ada data Sainte-Laguë untuk wilayah ini. Target dihitung dari DPT &amp; hasil 2024 setelah tersedia (6 wilayah tervalidasi: Mojokerto, Jember, Bangkalan, Sampang, Pamekasan, Sumenep + provinsi).</td></tr>}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>Sumber: file data <code>data/targets_kabkota_2029.json</code> (transkripsi KPU/Wikipedia, diverifikasi assertion Sainte-Laguë). DPT 2029 = <b>ESTIMASI</b>; data resmi menunggu KPU. est_tps = perkiraan jumlah TPS dapil.</p>
      </div>
    </>
  );
}
