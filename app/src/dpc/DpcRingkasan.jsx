import React, { useMemo } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Kpi, ProgressBar, Table, StatusBadge, Empty } from '../components/ui.jsx';
import { useTable } from '../lib/useTable.js';
import { kabkotaTargets, fmt, miliarShort, TPS_RESULTS, ASPIRASI, INCIDENTS } from '../lib/demoData.js';
import { estTpsFromDpt, dapilToRegency } from '../lib/portal.js';
import { targetsForWilayah, progForWilayah, insidenForWilayah, fmtVote } from '../lib/scope.js';
import { digestLines } from '../lib/aiEngine.js';
import { EscalationPanel } from '../components/AiAssistCard.jsx';

export default function DpcRingkasan() {
  const { kab } = useOutletContext();
  const { rows: tpsAll } = useTable('tps_result', TPS_RESULTS, { schema: 'field', limit: 1000 });
  const { rows: ticketsAll } = useTable('ticket', ASPIRASI, { schema: 'field', limit: 500 });
  const { rows: insidenAll } = useTable('incident', INCIDENTS, { schema: 'ops', limit: 200 });
  const targets = targetsForWilayah(kabkotaTargets, kab);
  const programs = progForWilayah(kab);
  const tps = useMemo(() => (tpsAll || []).filter((r) => Number(r.regency_id) === kab.id), [tpsAll, kab.id]);
  const tickets = useMemo(() => (ticketsAll || []).filter((t) => dapilToRegency(t.dapil) === kab.id), [ticketsAll, kab.id]);
  const insiden = useMemo(() => (insidenAll || []).filter((i) => Number(i.regency_id) === kab.id), [insidenAll, kab.id]);

  const verifiedVotes = tps.filter((r) => r.status === 'verified').reduce((a, r) => a + (Number(r.votes) || 0), 0);
  const pendingTps = tps.filter((r) => r.status === 'pending').length;
  const targetKursi = targets.reduce((a, r) => a + (Number(r.target_seats_2029) || 0), 0);
  const kursi2024 = targets.reduce((a, r) => a + (Number(r.ppp_seats_2024) || 0), 0);
  const votes2024 = targets.reduce((a, r) => a + (Number(r.ppp_votes_2024) || 0), 0);
  const planned = programs.reduce((a, p) => a + (Number(p.planned) || 0), 0);
  const spent = programs.reduce((a, p) => a + (Number(p.spent) || 0), 0);
  const serapan = planned > 0 ? (spent / planned) * 100 : 0;
  const insidenKritis = insiden.filter((i) => ['kritis', 'tinggi'].includes(i.severity)).length;
  const estTps = estTpsFromDpt(kab.dpt);
  const aiLines = React.useMemo(() => digestLines({ level: 'dpc', incidentsPending: insiden.filter((i) => !['ditangani', 'ditolak_laporan'].includes(i.status)).length, proposalsPending: 0 }), [insiden]);

  return (
    <>
      <div className="portal-hero">
        <div>
          <h1>{kab.name}</h1>
          <p className="mut" style={{ margin: 0 }}>
            Basis 2024: <b>{fmtVote(votes2024)} suara PPP</b> • Kursi 2024 → target 2029: <b>{kursi2024} → {targetKursi}</b> • Est. DPT ±{fmt(kab.dpt)} • Est. TPS ±{fmt(estTps)} (±270/TPS)
          </p>
        </div>
        <div className="portal-hero-badge">
          {kab.dpc === 'Terverifikasi'
            ? <span className="badge b-green">DPC TERVERIFIKASI • {kab.pac} PAC</span>
            : <span className="badge b-amber">BENTUK &amp; VERIFIKASI DPC DULU</span>}
        </div>
      </div>

      <div className="kpis">
        <Kpi label="PPP 2024" value={fmtVote(votes2024)} sub={`${targets.length} dapil tervalidasi`} tone="blue" />
        <Kpi label="Suara C1 terverifikasi" value={fmt(verifiedVotes)} sub={`${pendingTps} TPS menunggu verifikasi`} tone="good" />
        <Kpi label="Serapan wilayah" value={miliarShort(spent)} sub={`${serapan.toFixed(1)}% dari ${miliarShort(planned)} (${programs.length} program)`} tone={serapan < 25 ? 'red' : 'gold'} />
        <Kpi label="Tiket aspirasi" value={tickets.length} sub={`${tickets.filter((t) => t.status === 'baru').length} baru perlu ditindak`} />
        <Kpi label="Insiden tinggi/kritis" value={insidenKritis} sub="eskalasi sesuai SOP" tone={insidenKritis ? 'red' : 'good'} />
        <Kpi label="Progres Coklit" value="lihat PAC" sub="laporan coklit per desa di konsol PAC" />
      </div>

      <div className="panel" style={{ borderColor: '#1e3a8a' }}>
        <h2 style={{ margin: 0, border: 0, padding: 0 }}>🧠 Saran AI DPC</h2>
        <ul style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.8, fontSize: 13 }}>{aiLines.map((l, i) => <li key={i}>{l}</li>)}</ul>
        <p className="mut small" style={{ marginTop: 6 }}>AI lokal-first (offline). Analisis insiden: Konsol DPC → <Link to="/dpc/insiden">Insiden 🧠</Link>. Analisis usulan: <Link to="/dpc/usulan">Usulan 🧠</Link>. Struktur &amp; SK: <Link to="/dpc/organisasi">Organisasi</Link>.</p>
      </div>
      <EscalationPanel toLevels={['dpc']} title="Keputusan yang perlu DPC (dari PAC / Relawan / AI)" />

      {serapan > 0 && serapan < 25 && (
        <div className="alert">⚠️ Serapan anggaran wilayah baru {serapan.toFixed(1)}% — akselerasi atau ajukan revisi ke DPW lewat modul Usulan Program.</div>
      )}

      <div className="grid2">
        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: 0, border: 0, padding: 0 }}>Target 2029 per Dapil</h2><Link className="btn secondary small" to="/dpc/peta">Detail →</Link></div>
          <Table>
            <thead><tr><th>Dapil</th><th>Kursi ’24</th><th>PPP % ’24</th><th>Target ’29</th><th>Gap suara</th><th>Status</th></tr></thead>
            <tbody>
              {targets.map((t) => (
                <tr key={t.code}>
                  <td><b>{t.code}</b></td>
                  <td>{t.ppp_seats_2024 ?? '—'}</td>
                  <td>{t.ppp_share_2024_pct?.toFixed(2)}%</td>
                  <td>{t.target_seats_2029}</td>
                  <td>{fmt(t.gap_votes)}</td>
                  <td><StatusBadge status={t.status} /></td>
                </tr>
              ))}
              {targets.length === 0 && <tr><td colSpan="6" className="mut">Belum ada data dapil tervalidasi untuk wilayah ini — target dihitung dari data 2024 ketika Sainte-Laguë tersedia.</td></tr>}
            </tbody>
          </Table>
        </div>

        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: 0, border: 0, padding: 0 }}>Aspirasi terbaru</h2><Link className="btn secondary small" to="/dpc/aspirasi">Semua →</Link></div>
          {tickets.slice(0, 5).map((t) => (
            <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
              <div><b className="small">{t.ticket_no}</b> <StatusBadge status={t.status} /><div className="small" style={{ marginTop: 2 }}>{t.subject}</div></div>
              <span className="mut small">{t.dapil}</span>
            </div>
          ))}
          {tickets.length === 0 && <Empty>Belum ada tiket terpetakan ke {kab.name}.</Empty>}
        </div>
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: 0, border: 0, padding: 0 }}>Insiden terbaru wilayah</h2><Link className="btn secondary small" to="/dpc/insiden">Semua →</Link></div>
        {insiden.slice(0, 4).map((i) => (
          <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
            <div><StatusBadge status={i.severity} /> <b className="small">{String(i.category).replace(/_/g, ' ')}</b><div className="small mut" style={{ marginTop: 2 }}>{i.description?.slice(0, 110)}{(i.description || '').length > 110 ? '…' : ''}</div></div>
            <span className="mut small" style={{ whiteSpace: 'nowrap' }}>{i.village}</span>
          </div>
        ))}
        {insiden.length === 0 && <Empty>Tidak ada insiden terlapor untuk {kab.name}.</Empty>}
      </div>
    </>
  );
}
