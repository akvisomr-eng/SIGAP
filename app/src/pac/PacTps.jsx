import React, { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Kpi, Table, StatusBadge, downloadCSV, Modal, Field, notify } from '../components/ui.jsx';
import { useTable } from '../lib/useTable.js';
import { demoMode } from '../lib/supabase.js';
import { TPS_RESULTS, fmt } from '../lib/demoData.js';
import { tpsForWilayah, fmtVote } from '../lib/scope.js';

// TPS Real-Time Hari-H — rekap C1 saksi untuk wilayah PAC + verifikasi
export default function PacTps() {
  const { kab } = useOutletContext();
  const { rows, update, error } = useTable('tps_result', TPS_RESULTS, { schema: 'field', limit: 1000 });
  const [rejectFor, setRejectFor] = useState(null);
  const [reason, setReason] = useState('');

  const wilayah = useMemo(() => tpsForWilayah(rows, kab), [rows, kab]);
  const pending = wilayah.filter((r) => r.status === 'pending');
  const verified = wilayah.filter((r) => r.status === 'verified');
  const totalVotes = verified.reduce((a, r) => a + (Number(r.votes) || 0), 0);

  const verify = async (id) => {
    const { error: err } = await update(id, { status: 'verified', verified_at: new Date().toISOString() });
    notify(err ? 'Gagal verifikasi: ' + (err.message || err) : 'TPS diverifikasi ✓', err ? 'error' : 'ok');
  };
  const reject = async () => {
    const { error: err } = await update(rejectFor, { status: 'rejected', rejection_reason: reason || 'Tidak sesuai C1' });
    notify(err ? 'Gagal: ' + (err.message || err) : 'Ditolak — saksi kirim ulang', err ? 'error' : 'ok');
    setRejectFor(null); setReason('');
  };

  return (
    <>
      <div className="alert info">Rekap C1 manual dari saksi. Data masuk dari aplikasi <b>SIGAP Relawan</b> (foto/input TPS) dan diverifikasi berjenjang: Saksi → PAC → DPC. Angka operasional, bukan hasil resmi KPU.</div>
      <div className="kpis">
        <Kpi label="Suara terverifikasi" value={fmtVote(totalVotes)} tone="good" />
        <Kpi label="TPS verified" value={verified.length} />
        <Kpi label="Menunggu" value={pending.length} tone={pending.length ? 'gold' : 'good'} />
        <Kpi label="Total baris" value={wilayah.length} sub={kab.name} />
      </div>
      {error && <div className="alert">Gagal memuat live: {error}</div>}

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Rekap C1 — {kab.name}</h2>
          <button className="btn secondary" onClick={() => downloadCSV(`tps_${kab.id}.csv`, wilayah)}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>TPS</th><th>Suara PPP</th><th>Sumber</th><th>Masuk</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {wilayah.map((r) => (
              <tr key={r.id}>
                <td><b>{r.tps || ('TPS #' + r.tps_id)}</b></td>
                <td>{fmt(r.votes)}</td>
                <td>{r.source}</td>
                <td className="small">{String(r.entered_at || '').slice(0, 16).replace('T', ' ')}</td>
                <td><StatusBadge status={r.status} /></td>
                <td>{r.status === 'pending'
                  ? <span style={{ display: 'inline-flex', gap: 6 }}><button className="btn small" onClick={() => verify(r.id)}>✓ Verifikasi</button><button className="btn danger small" onClick={() => setRejectFor(r.id)}>Tolak</button></span>
                  : <span className="mut small">—</span>}
                </td>
              </tr>
            ))}
            {wilayah.length === 0 && <tr><td colSpan="6" className="mut">Belum ada hasil masuk dari wilayah ini.</td></tr>}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>{demoMode ? 'Data contoh.' : 'Live: field.tps_result — insert saksi terkunci ke TPS-nya; verifikasi oleh peran berwenang.'} DPT 2029 = ESTIMASI.</p>
      </div>

      {rejectFor && (
        <Modal title="Tolak hasil C1" onClose={() => setRejectFor(null)}
          footer={<><button className="btn secondary" onClick={() => setRejectFor(null)}>Batal</button><button className="btn danger" onClick={reject}>Tolak</button></>}>
          <Field label="Alasan penolakan"><input value={reason} onChange={(e) => setReason(e.target.value)} autoFocus placeholder="mis. angka tidak cocok / foto buram" /></Field>
        </Modal>
      )}
    </>
  );
}
