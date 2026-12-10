import React, { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Kpi, Table, StatusBadge, downloadCSV, notify, Modal, Field } from '../components/ui.jsx';
import { useTable } from '../lib/useTable.js';
import { demoMode } from '../lib/supabase.js';
import { TPS_RESULTS, fmt } from '../lib/demoData.js';

// TPS Real-Time (Hari-H) — pemantauan suara C1 wilayah + verifikasi berjenjang DPC
export default function DpcTps() {
  const { kab } = useOutletContext();
  const { rows, update, error } = useTable('tps_result', TPS_RESULTS, { schema: 'field', limit: 1000 });
  const [rejectFor, setRejectFor] = useState(null);
  const [reason, setReason] = useState('');

  const tps = useMemo(() => (rows || []).filter((r) => Number(r.regency_id) === kab.id), [rows, kab.id]);
  const pending = tps.filter((r) => r.status === 'pending');
  const verified = tps.filter((r) => r.status === 'verified');
  const totalVotes = verified.reduce((a, r) => a + (Number(r.votes) || 0), 0);

  const verify = async (id) => {
    const { error: err } = await update(id, { status: 'verified', verified_at: new Date().toISOString() });
    notify(err ? 'Gagal verifikasi: ' + (err.message || err) : 'TPS diverifikasi ✓', err ? 'error' : 'ok');
  };
  const reject = async () => {
    const { error: err } = await update(rejectFor, { status: 'rejected', rejection_reason: reason || 'Tidak sesuai C1' });
    notify(err ? 'Gagal menolak: ' + (err.message || err) : 'Ditolak — saksi wajib kirim ulang', err ? 'error' : 'ok');
    setRejectFor(null); setReason('');
  };

  return (
    <>
      <div className="kpis">
        <Kpi label="Suara verified" value={fmt(totalVotes)} tone="good" />
        <Kpi label="TPS verified" value={verified.length} />
        <Kpi label="Menunggu verifikasi" value={pending.length} tone={pending.length ? 'gold' : 'good'} />
        <Kpi label="Cakupan wilayah" value={tps.length} sub="baris hasil tercatat" />
      </div>
      {error && <div className="alert">Gagal memuat data live: {error}</div>}

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Rekap C1 — {kab.name}</h2>
          <button className="btn secondary" onClick={() => downloadCSV(`tps_${kab.id}.csv`, tps)}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>TPS</th><th>Suara PPP</th><th>Sumber</th><th>Masuk</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {tps.map((r) => (
              <tr key={r.id}>
                <td><b>{r.tps || ('TPS #' + r.tps_id)}</b></td>
                <td>{fmt(r.votes)}</td>
                <td>{r.source}</td>
                <td className="small">{String(r.entered_at || '').slice(0, 16).replace('T', ' ')}</td>
                <td><StatusBadge status={r.status} /></td>
                <td>
                  {r.status === 'pending'
                    ? <span style={{ display: 'inline-flex', gap: 6 }}><button className="btn small" onClick={() => verify(r.id)}>✓ Verifikasi</button><button className="btn danger small" onClick={() => setRejectFor(r.id)}>Tolak</button></span>
                    : <span className="mut small">—</span>}
                </td>
              </tr>
            ))}
            {tps.length === 0 && <tr><td colSpan="6" className="mut">Belum ada hasil masuk untuk wilayah ini. Saksi mengirim C1 lewat aplikasi <b>SIGAP Relawan</b>; data muncul di sini real-time.</td></tr>}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>{demoMode ? 'Data contoh.' : 'Live: data dari field.tps_result (insert oleh saksi terkunci TPS-nya; verifikasi hanya peran berwenang).'} Verifikasi DPC bersifat dua-arah: salah → Tolak dengan alasan → saksi kirim ulang.</p>
      </div>

      {rejectFor && (
        <Modal title="Tolak hasil C1" onClose={() => setRejectFor(null)}
          footer={<><button className="btn secondary" onClick={() => setRejectFor(null)}>Batal</button><button className="btn danger" onClick={reject}>Tolak</button></>}>
          <Field label="Alasan penolakan"><input value={reason} onChange={(e) => setReason(e.target.value)} autoFocus placeholder="mis. angka C1 plano ≠ C1 saksi / foto buram" /></Field>
        </Modal>
      )}
    </>
  );
}
