import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { Kpi, ProgressBar, StatusBadge, Table } from '../components/ui.jsx';
import { KABKOTA, PROGRAMS, TOTAL_BUDGET, TOTAL_SPENT, TPS_RESULTS, ASPIRASI, PROPOSALS, kabkotaTargets, fmt, miliarShort } from '../lib/demoData.js';
import { runAllAgents, generateDailyBrief } from '../lib/ai/agents.js';
import { EscalationPanel } from '../components/AiAssistCard.jsx';
import { digestLines } from '../lib/aiEngine.js';

export default function Dashboard() {
  const t = kabkotaTargets.totals;
  const madura = kabkotaTargets.dapil.filter((r) => ['BK', 'SG', 'PM', 'SM'].some((p) => r.code.startsWith(p)));
  const maduraTarget = madura.reduce((a, r) => a + r.target_votes_2029, 0);
  const maduraGap = madura.reduce((a, r) => a + r.gap_votes, 0);
  const aspirasiOpen = ASPIRASI.filter((a) => a.status !== 'selesai').length;
  const proposalsOpen = PROPOSALS.filter((p) => ['diajukan', 'dipertimbangkan'].includes(p.status)).length;
  const dpcVerified = KABKOTA.filter((k) => k.dpc === 'Terverifikasi').length;
  const pacTotal = KABKOTA.reduce((a, k) => a + k.pac, 0);
  const spentPct = (TOTAL_SPENT / TOTAL_BUDGET) * 100;
  const allFindings = runAllAgents();
  const critAi = allFindings.flatMap((x) => x.findings).filter((f) => f.severity === 'crit').length;
  const topActions = generateDailyBrief(allFindings).slice(0, 3);
  const aiDigest = React.useMemo(() => digestLines({ level: 'dpw', incidentsPending: 0, proposalsPending: proposalsOpen, skEmpty: null }), [proposalsOpen]);

  const byRegion = useMemo(() => {
    const regions = {};
    for (const r of kabkotaTargets.dapil) {
      regions[r.regency] = regions[r.regency] || { region: r.regency.replace('Kab. ', ''), 'PPP 2024': 0, 'Target 2029': 0 };
      regions[r.regency]['PPP 2024'] += r.ppp_votes_2024;
      regions[r.regency]['Target 2029'] += r.target_votes_2029;
    }
    return Object.values(regions).sort((a, b) => b['Target 2029'] - a['Target 2029']);
  }, []);

  return (
    <>
      <div className="alert info">
        <b>Ruang perintah DPW PPP Jawa Timur 2029.</b> Super Admin = Provinsi; dashboard DPC &amp; PAC <b>memakai data yang sama</b> (satu codebase) — setiap laporan dari bawah mengalir ke sini, dan setiap arahan dari sini turun ke bawah. PR #1 belum di-merge per keputusan Anda.
      </div>

      <div className="panel" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', borderColor: '#14532d' }}>
        <b style={{ fontSize: 12, letterSpacing: 1, color: '#86efac' }}>PORTAL LAPISAN BAWAH →</b>
        <Link className="btn secondary small" to="/dpc">🏙️ Konsol DPC (Kab/Kota)</Link>
        <Link className="btn secondary small" to="/pac">🏘️ Konsol PAC (Kecamatan)</Link>
        <Link className="btn secondary small" to="/relawan">📱 SIGAP Relawan (Android/PWA)</Link>
        <span className="mut small">data wilayah tersaring otomatis • installable di HP (Add to Home Screen)</span>
      </div>

      <div className="panel" style={{ borderColor: '#7f1d1d' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ margin: 0, border: 0, padding: 0 }}>🤖 War Room Analisator — {critAi} temuan kritis hari ini</h2>
            <ol className="small" style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.7 }}>
              {topActions.map((a, i) => <li key={i}><b>{a.severity === 'crit' ? '🔴' : '🟡'}</b> {a.title}</li>)}
            </ol>
          </div>
          <Link className="btn" to="/ai">Buka War Room →</Link>
        </div>
      </div>

      <div className="panel" style={{ borderColor: '#1e3a8a' }}>
        <h2 style={{ margin: 0, border: 0, padding: 0 }}>🧠 Saran AI Hari Ini</h2>
        <ul style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.8, fontSize: 13 }}>
          {aiDigest.map((l, i) => <li key={i}>{l}</li>)}
        </ul>
        <p className="mut small" style={{ marginTop: 6 }}>Dihasilkan AI lokal-first (rule-based, offline, tanpa biaya API) di atas data dashboard. Analisis mendalam: buka menu Insiden / Usulan Program / Organisasi — AI menganalisa + menyiapkan eskalasi ke jenjang di atas.</p>
      </div>
      <EscalationPanel toLevels={['dpw']} title="Eskalasi membutuhkan keputusan DPW (dari DPC/PAC/Relawan / AI)" />

      <div className="kpis">
        <Kpi label="Kursi Kab/Kota 2024" value="34" sub="6/38 wilayah terisi data SL-terverifikasi" tone="blue" />
        <Kpi label="Target 2029 (6 wilayah)" value="45 kursi" sub={`gap +${fmt(t.gap_votes)} suara`} tone="good" />
        <Kpi label="Madura 4/4" value="28 kursi" sub={`Σ target ${fmt(maduraTarget)} • gap +${fmt(maduraGap)}`} tone="gold" />
        <Kpi label="DPC terverifikasi" value={`${dpcVerified}/38`} sub={`${fmt(pacTotal)} PAC terdaftar`} />
        <Kpi label="Serapan program" value={`${spentPct.toFixed(1)}%`} sub={`${miliarShort(TOTAL_SPENT)} dari ${miliarShort(TOTAL_BUDGET)} direncanakan`} tone="gold" />
        <Kpi label="Aspirasi terbuka" value={aspirasiOpen} sub="SP-2026: 5 baru/diproses per dapil" tone="red" />
        <Kpi label="Usulan program masuk" value={proposalsOpen} sub="menunggu review DPW" tone="blue" />
        <Kpi label="TPS tercakup (demo)" value={TPS_RESULTS.length} sub="hari-H: input saksi real-time" />
      </div>

      <div className="grid2">
        <div className="panel">
          <h2>PPP 2024 vs Target 2029 per wilayah</h2>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byRegion} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#22304f" />
                <XAxis dataKey="region" tick={{ fill: '#8fa3bf', fontSize: 11 }} />
                <YAxis tick={{ fill: '#8fa3bf', fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}rb`} />
                <Tooltip contentStyle={{ background: '#141f36', border: '1px solid #22304f', borderRadius: 8 }} />
                <Legend />
                <Bar dataKey="PPP 2024" fill="#60a5fa" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Target 2029" fill="#2dd4bf" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <h2>Feed TPS Real-Time (dummy — aktif hari-H)</h2>
          {TPS_RESULTS.map((r) => (
            <div key={r.id} className="feed-item">
              <span className="mut" style={{ minWidth: 64 }}>{new Date(r.entered_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
              <span style={{ flex: 1 }}><b>{r.tps}</b> — PPP <b>{r.votes}</b> suara <span className="mut">({r.source === 'saksi_app' ? 'Saksi' : 'Import Excel'})</span></span>
              <StatusBadge status={r.status} />
            </div>
          ))}
          <div style={{ marginTop: 10 }}><Link className="btn secondary small" to="/tps-realtime">Buka modul TPS Real-Time →</Link></div>
        </div>
      </div>

      <div className="panel">
        <h2>Program berjalan — serapan vs rencana</h2>
        <Table>
          <thead><tr><th>Program</th><th>Lead</th><th>Rencana</th><th>Terserap</th><th>%</th><th>Progres</th><th>Status</th></tr></thead>
          <tbody>
            {PROGRAMS.slice(0, 5).map((p) => {
              const pct = (p.spent / p.planned) * 100;
              return (
                <tr key={p.id}>
                  <td><b>{p.code}</b> {p.name}</td>
                  <td>{p.lead}</td>
                  <td>{miliarShort(p.planned)}</td>
                  <td>{miliarShort(p.spent)}</td>
                  <td>{pct.toFixed(0)}%</td>
                  <td><ProgressBar value={pct} warn={pct < 25} /></td>
                  <td><StatusBadge status={p.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </Table>
        <div style={{ marginTop: 10 }}><Link className="btn secondary small" to="/program">Semua program &amp; kegiatan →</Link></div>
      </div>

      <div className="alert">
        ⚠️ <b>Ingat PT Nasional:</b> seluruh target DPR RI 2029 (JTRI3/JTRI8/JTRI11, Σ 797.596 suara) hanya berarti jika PPP lolos ambang batas parlemen 2029. Kursi DPRD kab/kota &amp; provinsi tidak terikat PT.
      </div>
    </>
  );
}
