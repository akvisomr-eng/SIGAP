import React, { useState } from 'react';
import { Kpi, Table, StatusBadge } from '../components/ui.jsx';
import { useTable } from '../lib/useTable.js';
import { demoMode } from '../lib/supabase.js';
import { ASPIRASI } from '../lib/demoData.js';

const KATEGORI = ['infrastruktur', 'kesehatan', 'ekonomi', 'pendidikan', 'sosial', 'keagamaan', 'lingkungan', 'lainnya'];

export default function Aspirasi() {
  const { rows, insert, update, error } = useTable('ticket', ASPIRASI, { schema: 'field', limit: 500 });
  const [form, setForm] = useState({ dapil: '', subject: '', category: 'infrastruktur' });
  const [formError, setFormError] = useState(null);
  const open = rows.filter((r) => r.status !== 'selesai').length;
  const selesai = rows.length - open;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim()) return;
    const payload = {
      ticket_no: 'SP-2026-' + String(rows.length + 1).padStart(4, '0'),
      category: form.category,
      subject: form.subject,
      status: 'baru',
      opened_at: new Date().toISOString(),
      ...(demoMode ? { dapil: form.dapil, priority: 2 } : {}),
    };
    const { error: insErr } = await insert(payload);
    if (insErr) { setFormError(insErr.message || String(insErr)); return; }
    setFormError(null);
    setForm({ dapil: '', subject: '', category: 'infrastruktur' });
  };

  const fmtDate = (s) => (s ? new Date(s).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

  return (
    <>
      <div className="kpis">
        <Kpi label="Aspirasi tercatat" value={rows.length} tone="blue" />
        <Kpi label="Belum selesai" value={open} tone="gold" />
        <Kpi label="Selesai" value={selesai} tone="good" />
      </div>
      <div className="panel">
        <h2>Catat aspirasi masyarakat (reses / kunjungan / formulir)</h2>
        <form className="form-grid" onSubmit={submit}>
          <div><label>Dapil</label>
            <select value={form.dapil} onChange={(e) => setForm({ ...form, dapil: e.target.value })}>
              <option value="">— pilih dapil —</option>
              {['JTRI-3', 'JTRI-8', 'JTRI-11', 'P-1', 'P-2', 'P-4', 'P-13', 'SM-1', 'SM-4', 'PM-3', 'SG-5', 'BK-2', 'Lainnya'].map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div><label>Kategori</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{KATEGORI.map((k) => <option key={k}>{k}</option>)}</select>
          </div>
          <div style={{ gridColumn: 'span 2' }}><label>Isi aspirasi</label><textarea rows="2" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="mis. Perbaikan jalan desa …" required /></div>
          <div><label>&nbsp;</label><button className="btn" type="submit">+ Catat Aspirasi</button></div>
        </form>
        {(formError || error) && <div className="alert" style={{ marginTop: 10 }}>⚠️ {formError || error}</div>}
      </div>
      <div className="panel">
        <h2>Daftar aspirasi per dapil</h2>
        <Table>
          <thead><tr><th>No. Tiket</th><th>Dapil</th><th>Aspirasi</th><th>Kategori</th><th>Status</th><th>Masuk</th><th>Aksi</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><b>{r.ticket_no}</b></td>
                <td>{r.dapil || '—'}</td>
                <td>{r.subject}</td>
                <td>{r.category}</td>
                <td><StatusBadge status={r.status} /></td>
                <td>{fmtDate(r.opened_at)}</td>
                <td>
                  <select value={r.status} onChange={(e) => update(r.id, { status: e.target.value })} style={{ padding: '4px 6px', fontSize: 12 }}>
                    <option value="baru">baru</option>
                    <option value="diproses">diproses</option>
                    <option value="selesai">selesai</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </>
  );
}
