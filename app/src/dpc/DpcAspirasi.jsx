import React, { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Kpi, Table, StatusBadge, downloadCSV, Modal, Field, notify } from '../components/ui.jsx';
import { useTable } from '../lib/useTable.js';
import { ASPIRASI } from '../lib/demoData.js';
import { dapilToRegency } from '../lib/portal.js';
import { kabToken } from '../lib/scope.js';

// Aspirasi masyarakat — tiket per dapil; DPC melihat & menindak yang terpetakan ke wilayahnya
export default function DpcAspirasi() {
  const { kab } = useOutletContext();
  const { rows, insert, update } = useTable('ticket', ASPIRASI, { schema: 'field', limit: 500 });
  const wilayah = useMemo(() => (rows || []).filter((t) => dapilToRegency(t.dapil) === kab.id), [rows, kab.id]);
  const [showForm, setShowForm] = useState(false);
  const dapilCodes = useMemo(() => [...new Set(wilayah.map((t) => t.dapil))], [wilayah]);
  const [form, setForm] = useState({ ticket_no: '', category: 'infrastruktur', dapil: '', subject: '', priority: 2, status: 'baru' });

  const counts = { baru: wilayah.filter((t) => t.status === 'baru').length, diproses: wilayah.filter((t) => t.status === 'diproses').length, selesai: wilayah.filter((t) => t.status === 'selesai').length };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim()) { notify('Subjek wajib', 'error'); return; }
    const { error } = await insert({ ...form, ticket_no: form.ticket_no || `SP-2026-${String(Date.now()).slice(-4)}`, subject: form.subject.trim(), opened_at: new Date().toISOString() });
    if (error) { notify('Gagal menyimpan: ' + (error.message || error), 'error'); return; }
    notify('Tiket aspirasi tercatat');
    setForm({ ticket_no: '', category: 'infrastruktur', dapil: form.dapil, subject: '', priority: 2, status: 'baru' });
    setShowForm(false);
  };

  return (
    <>
      <div className="kpis">
        <Kpi label="Baru" value={counts.baru} tone="gold" />
        <Kpi label="Diproses" value={counts.diproses} tone="blue" />
        <Kpi label="Selesai" value={counts.selesai} tone="good" />
        <Kpi label="Total wilayah" value={wilayah.length} />
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Tiket aspirasi — {kab.name}</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={() => setShowForm(true)}>+ Tiket Baru</button>
            <button className="btn secondary" onClick={() => downloadCSV(`aspirasi_${kab.id}.csv`, wilayah)}>⬇ CSV</button>
          </div>
        </div>
        <Table>
          <thead><tr><th>No. Tiket</th><th>Kategori</th><th>Dapil</th><th>Subjek</th><th>Prioritas</th><th>Masuk</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {wilayah.map((t) => (
              <tr key={t.id}>
                <td><b>{t.ticket_no}</b></td><td>{t.category}</td><td>{t.dapil || '—'}</td>
                <td className="small" style={{ maxWidth: 280 }}>{t.subject}</td>
                <td>{'●'.repeat(Number(t.priority) || 1)}</td>
                <td className="small">{String(t.opened_at || '').slice(0, 10)}</td>
                <td><StatusBadge status={t.status} /></td>
                <td>{t.status !== 'selesai' && <button className="btn secondary small" onClick={() => update(t.id, { status: t.status === 'baru' ? 'diproses' : 'selesai' })}>{t.status === 'baru' ? 'Proses' : 'Selesaikan'}</button>}</td>
              </tr>
            ))}
            {wilayah.length === 0 && <tr><td colSpan="8" className="mut">Belum ada tiket untuk {kab.name}. Tiket masuk dari PAC / formulir warga / media sosial.</td></tr>}
          </tbody>
        </Table>
      </div>

      {showForm && (
        <Modal title="Tiket Aspirasi Baru" onClose={() => setShowForm(false)}
          footer={<><button className="btn secondary" onClick={() => setShowForm(false)}>Batal</button><button className="btn" onClick={submit}>Simpan Tiket</button></>}>
          <form onSubmit={submit}>
            <Field label="Subjek / keluhan"><input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required placeholder="mis. Jalan rusak Blega–Galis 4,2 km" /></Field>
            <div className="form-grid">
              <Field label="Kategori"><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['infrastruktur', 'kesehatan', 'pendidikan', 'ekonomi', 'keagamaan', 'lingkungan', 'hukum', 'lainnya'].map((c) => <option key={c} value={c}>{c}</option>)}</select></Field>
              <Field label="Dapil"><select value={form.dapil} onChange={(e) => setForm({ ...form, dapil: e.target.value })}><option value="">— pilih —</option>{dapilCodes.map((d) => <option key={d} value={d}>{d}</option>)}</select></Field>
            </div>
            <div className="form-grid">
              <Field label="Prioritas (1 tinggi – 3 rendah)"><select value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}>{[1, 2, 3].map((p) => <option key={p} value={p}>{p}</option>)}</select></Field>
              <Field label="Unit pengusul"><input value={'DPC ' + kabToken(kab)} readOnly /></Field>
            </div>
            <button type="submit" style={{ display: 'none' }} />
          </form>
        </Modal>
      )}
    </>
  );
}
