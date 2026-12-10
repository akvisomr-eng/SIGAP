import React, { useState } from 'react';
import { Kpi, Table, StatusBadge, Modal, Field, notify } from '../components/ui.jsx';
import { useTable } from '../lib/useTable.js';
import { demoMode } from '../lib/supabase.js';
import { ASPIRASI } from '../lib/demoData.js';

const KATEGORI = ['infrastruktur', 'kesehatan', 'ekonomi', 'pendidikan', 'sosial', 'keagamaan', 'lingkungan', 'lainnya'];

export default function Aspirasi() {
  const { rows, insert, update, remove, error } = useTable('ticket', ASPIRASI, { schema: 'field', limit: 500 });
  const [form, setForm] = useState({ dapil: '', subject: '', category: 'infrastruktur' });
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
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
    notify('Aspirasi tercatat');
  };

  const saveEdit = async () => {
    const patch = { subject: editing.subject, category: editing.category, status: editing.status, ...(demoMode ? { dapil: editing.dapil } : {}) };
    const { error: upErr } = await update(editing.id, patch);
    if (upErr) { notify('Gagal update: ' + (upErr.message || upErr), 'error'); return; }
    notify('Aspirasi diperbarui');
    setEditing(null);
  };

  const doDelete = async () => {
    const { error: delErr } = await remove(confirmDel.id);
    if (delErr) notify('Gagal hapus: ' + (delErr.message || delErr), 'error'); else notify('Aspirasi dihapus', 'warn');
    setConfirmDel(null);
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
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn secondary small" onClick={() => setEditing({ id: r.id, subject: r.subject || '', category: r.category || 'infrastruktur', status: r.status || 'baru', dapil: r.dapil || '' })}>Edit</button>{' '}
                  <button className="btn danger small" onClick={() => setConfirmDel(r)}>Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      {editing && (
        <Modal title="Edit aspirasi" onClose={() => setEditing(null)}
          footer={<><button className="btn secondary" onClick={() => setEditing(null)}>Batal</button><button className="btn" onClick={saveEdit}>Simpan</button></>}>
          <Field label="Dapil"><select value={editing.dapil} onChange={(e) => setEditing({ ...editing, dapil: e.target.value })}><option value="">—</option>{['JTRI-3', 'JTRI-8', 'JTRI-11', 'P-1', 'P-2', 'P-4', 'P-13', 'SM-1', 'SM-4', 'PM-3', 'SG-5', 'BK-2', 'Lainnya'].map((d) => <option key={d}>{d}</option>)}</select></Field>
          <Field label="Kategori"><select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>{KATEGORI.map((k) => <option key={k}>{k}</option>)}</select></Field>
          <Field label="Isi aspirasi"><textarea rows="3" value={editing.subject} onChange={(e) => setEditing({ ...editing, subject: e.target.value })} /></Field>
          <Field label="Status"><select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}><option value="baru">baru</option><option value="diproses">diproses</option><option value="selesai">selesai</option></select></Field>
        </Modal>
      )}
      {confirmDel && (
        <Modal title="Hapus aspirasi?" onClose={() => setConfirmDel(null)}
          footer={<><button className="btn secondary" onClick={() => setConfirmDel(null)}>Batal</button><button className="btn danger" onClick={doDelete}>Hapus</button></>}>
          <p>Hapus tiket <b>{confirmDel.ticket_no}</b> — “{confirmDel.subject}”?</p>
        </Modal>
      )}
    </>
  );
}
