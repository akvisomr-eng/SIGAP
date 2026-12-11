// Command Center Hari-H — satu layar untuk DPW Jawa Timur di hari pemungutan suara.
// Mengikat: hasil TPS (useTable field.tps_result — sumber yang sama dengan TPS Real-Time),
// insiden terbaru, dan antrean Visit Intelligence (biaya & P1 follow-up).
// Prinsip: HANYA agregat per TPS — tidak ada data pilihan perorangan, tidak akan pernah.
import React from 'react';
import { Link } from 'react-router-dom';
import { Kpi, Table, StatusBadge, notify } from '../components/ui.jsx';
import { TPS_RESULTS, TPS_MASTER, KABKOTA, INCIDENTS, fmt } from '../lib/demoData.js';
import { useTable } from '../lib/useTable.js';
import { demoMode } from '../lib/supabase.js';
import { countdown } from '../lib/portal.js';
import { viStats, getProspects, rp } from '../lib/visitIntel.js';

const kabName = (id) => (KABKOTA.find((k) => k.id === Number(id)) || {}).name || `Kab/Kota ${id}`;

export default function CommandCenter() {
  const { rows, update } = useTable('tps_result', TPS_RESULTS, { schema: 'field', limit: 500 });
  const cd = countdown();
  const vi = viStats({});
  const p1Pending = getProspects({}).filter((p) => p.aiTier === 'P1' && ['baru', 'followup1', 'followup2'].includes(p.status)).length;

  const totalVotes = rows.reduce((a, r) => a + (Number(r.votes) || 0), 0);
  const verified = rows.filter((r) => r.status === 'verified').length;
  const pendingVerify = rows.filter((r) => r.status !== 'verified');
  const masterReported = TPS_MASTER.filter((m) => rows.some((r) => Number(r.tps_id) === Number(m.id))).length;

  // Roll-up per kab/kota
  const byKab = new Map();
  for (const r of rows) {
    const id = Number(r.regency_id) || 0;
    const cur = byKab.get(id) || { id, tpsMasuk: new Set(), suara: 0, verified: 0, total: 0 };
    cur.tpsMasuk.add(r.tps_id); cur.suara += Number(r.votes) || 0; cur.total += 1; if (r.status === 'verified') cur.verified += 1;
    byKab.set(id, cur);
  }
  const kabRows = [...byKab.values()].sort((a, b) => b.suara - a.suara);

  const verifyRow = async (id) => { const { error } = await update(id, { status: 'verified' }); if (error) notify('Gagal verifikasi: ' + error.message, 'error'); else notify('TPS terverifikasi ✓'); };
  const sevTone = { kritis: 'b-purple', tinggi: 'b-red', sedang: 'b-gold', info: 'b-blue' };

  return (
    <>
      <div className="alert" style={{ borderColor: '#16a34a', display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div><b>🟢 COMMAND CENTER HARI-H — {demoMode ? 'MODE DEMO (data contoh/simulasi)' : 'LIVE'}</b><br /><span className="small">Hitung mundur: <b>{cd.text}</b> • Semua angka agregat per TPS — <b>tidak ada data pilihan perorangan</b>. Hasil resmi hanya rekapitulasi KPU; ini alat bantu internal.</span></div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link className="btn secondary" to="/tps-realtime">Input TPS →</Link>
          <Link className="btn secondary" to="/kunjungan">Kunjungan &amp; Biaya →</Link>
          <Link className="btn secondary" to="/ai">War Room AI →</Link>
        </div>
      </div>

      <div className="kpis">
        <Kpi label="TPS melapor (demo)" value={`${rows.length}`} sub={`dari contoh ${TPS_MASTER.length} TPS • ${masterReported} unik`} tone="blue" />
        <Kpi label="Σ Suara PPP (parsial)" value={fmt(totalVotes)} tone="good" />
        <Kpi label="Terverifikasi" value={`${verified}/${rows.length}`} sub={pendingVerify.length ? `${pendingVerify.length} menunggu verifikasi` : 'semua terverifikasi'} tone={pendingVerify.length ? 'gold' : 'good'} />
        <Kpi label="P1 belum follow-up" value={p1Pending} sub="prioritas kunjungan" tone="gold" />
        <Kpi label="Biaya menunggu verifikasi" value={vi.biayaPendingCount} sub={rp(vi.biayaPending)} tone="red" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 16 }}>
        {/* ====== Kolom kiri: TPS ====== */}
        <div className="panel">
          <h2>📡 Laporan C1 Masuk per Kab/Kota</h2>
          <Table>
            <thead><tr><th>Kab/Kota</th><th>TPS masuk</th><th>Σ Suara PPP</th><th>Terverifikasi</th></tr></thead>
            <tbody>
              {kabRows.map((k) => (
                <tr key={k.id}><td className="small">{kabName(k.id)}</td><td>{k.tpsMasuk.size}</td><td><b>{fmt(k.suara)}</b></td><td>{k.verified}/{k.total}</td></tr>
              ))}
              {kabRows.length === 0 && <tr><td colSpan="4" className="mut">Belum ada laporan — saksi di TPS kirim via Portal Relawan tab "Lapor C1".</td></tr>}
            </tbody>
          </Table>
          <p className="mut small">Alur: saksi foto C1 + GPS di HP → antrean terenkripsi → sinkron → verifikasi berjenjang Saksi → PAC → DPC → DPW. Jangan pernah menandatangani C1 bila Plano ≠ C1 — tulis keberatan di berita acara.</p>
        </div>

        {/* ====== Kolom kanan: verifikasi + insiden + visit intel ====== */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="panel" style={{ margin: 0 }}>
            <h2>⏳ Menunggu Verifikasi ({pendingVerify.length})</h2>
            {pendingVerify.length === 0 ? <p className="mut small">Semua TPS terverifikasi ✓</p> : (
              <Table>
                <thead><tr><th>TPS</th><th>Kab/Kota</th><th>Suara</th><th>Aksi</th></tr></thead>
                <tbody>
                  {pendingVerify.map((r) => (
                    <tr key={r.id}><td className="small"><b>{r.tps}</b><div className="mut">{r.source}</div></td><td className="small">{kabName(r.regency_id)}</td><td>{fmt(r.votes)}</td><td><button className="btn" style={{ padding: '4px 10px' }} onClick={() => verifyRow(r.id)}>✓ Verifikasi</button></td></tr>
                  ))}
                </tbody>
              </Table>
            )}
          </div>

          <div className="panel" style={{ margin: 0 }}>
            <h2>🚨 Insiden Terbuka ({INCIDENTS.filter((i) => i.status === 'baru').length} baru)</h2>
            {INCIDENTS.map((i) => (
              <div key={i.id} className="rel-queue-item" style={{ marginBottom: 8 }}>
                <div className="rel-queue-head"><b>{i.village}, {kabName(i.regency_id)}</b><span className={'badge ' + (sevTone[i.severity] || 'b-gray')}>{String(i.severity).toUpperCase()}</span></div>
                <div className="rel-queue-body small">{String(i.description).slice(0, 140)}{String(i.description).length > 140 ? '…' : ''}</div>
                <div className="rel-queue-foot"><small>{i.status.replace(/_/g, ' ')}</small><Link to="/ai" className="small" style={{ color: '#c4b5fd' }}>Bahas di War Room AI →</Link></div>
              </div>
            ))}
          </div>

          <div className="panel" style={{ margin: 0 }}>
            <h2>🧭 Visit Intelligence — Hari Ini</h2>
            <div className="kpis" style={{ marginTop: 6 }}>
              <Kpi label="Kunjungan tercatat" value={vi.visits} tone="blue" />
              <Kpi label="Kartu prospek" value={vi.total} sub={`${vi.p1} P1`} />
              <Kpi label="Jadi relawan" value={vi.rekrut} tone="good" />
            </div>
            <p className="mut small">Antrean: <Link to="/kunjungan" style={{ color: '#c4b5fd' }}>{vi.biayaPendingCount} biaya menunggu verifikasi ({rp(vi.biayaPending)})</Link> • <Link to="/kunjungan" style={{ color: '#c4b5fd' }}>{p1Pending} P1 belum follow-up</Link></p>
          </div>
        </div>
      </div>

      <p className="mut small" style={{ textAlign: 'center', marginTop: 4 }}>Command Center = alat koordinasi internal PPP Jawa Timur — bukan rekapitulasi resmi. Hasil sah hanya yang ditetapkan KPU berjenjang (PPWP → KPU kab/kota → KPU Provinsi → KPU RI). Pelanggaran terdeteksi? Link War Room AI → eskalasi sesuai SOP Bawaslu ≤2 jam.</p>
    </>
  );
}
