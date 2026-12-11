import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Table, StatusBadge, Kpi, downloadCSV, Modal, Field, notify, Empty } from '../components/ui.jsx';
import AiAssistCard, { EscalationPanel } from '../components/AiAssistCard.jsx';
import { useTable } from '../lib/useTable.js';
import { PROPOSALS, miliarShort } from '../lib/demoData.js';
import { kabToken } from '../lib/scope.js';

// Usulan Program — alur PAC → DPC → DPW. Konsol DPC melihat & mengajukan usulannya.
export default function DpcUsulan() {
  const { kab } = useOutletContext();
  const { rows, insert } = useTable('program_proposal', PROPOSALS, { schema: 'service', limit: 200 });
  const wilayah = (rows || []).filter((p) => Number(p.regency_id) === kab.id);
  const [showForm, setShowForm] = useState(false);
  const [aiFor, setAiFor] = useState(null);
  const [form, setForm] = useState({ title: '', category: 'ekonomi', beneficiary_est: 5000, budget_proposed: 300000000, proposed_by_name: '', proposed_by_unit: '' });

  const counts = ['diajukan', 'dipertimbangkan', 'disetujui', 'dijalankan', 'ditolak'].map((s) => [s, wilayah.filter((p) => p.status === s).length]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.proposed_by_name.trim()) { notify('Judul & nama pengusul wajib', 'error'); return; }
    const { error } = await insert({
      code: 'UP-2026-' + String((rows || []).length + 1).padStart(3, '0'),
      ...form,
      title: form.title.trim(),
      regency_id: kab.id,
      beneficiary_est: Number(form.beneficiary_est) || 0,
      budget_proposed: Number(form.budget_proposed) || 0,
      status: 'diajukan',
      proposed_by_unit: form.proposed_by_unit.trim() || `DPC ${kabToken(kab)}`,
      created_at: new Date().toISOString(),
    });
    if (error) { notify('Gagal mengajukan: ' + (error.message || error), 'error'); return; }
    notify('Usulan terkirim ke DPW — menunggu review');
    setForm({ title: '', category: 'ekonomi', beneficiary_est: 5000, budget_proposed: 300000000, proposed_by_name: '', proposed_by_unit: '' });
    setShowForm(false);
  };

  return (
    <>
      <div className="kpis">
        {counts.map(([s, n]) => <Kpi key={s} label={'Status: ' + s} value={n} tone={s === 'disetujui' || s === 'dijalankan' ? 'good' : s === 'ditolak' ? 'red' : 'gold'} />)}
        <Kpi label="Total tercatat" value={wilayah.length} tone="blue" />
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Usulan dari wilayah ini — {kab.name}</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={() => setShowForm(true)}>+ Ajukan Usulan</button>
            <button className="btn secondary" onClick={() => downloadCSV(`usulan_${kab.id}.csv`, wilayah)}>⬇ CSV</button>
          </div>
        </div>
        <Table>
          <thead><tr><th>Kode</th><th>Judul</th><th>Kategori</th><th>Penerima</th><th>Anggaran</th><th>Pengusul</th><th>Tanggal</th><th>Status</th><th>🧠 AI</th></tr></thead>
          <tbody>
            {wilayah.map((p) => (
              <tr key={p.id}><td><b>{p.code}</b></td><td className="small" style={{ maxWidth: 280 }}>{p.title}</td><td>{p.category}</td><td>{Number(p.beneficiary_est || 0).toLocaleString('id-ID')}</td><td>{miliarShort(p.budget_proposed)}</td><td className="small">{p.proposed_by_name}<div className="mut small">{p.proposed_by_unit}</div></td><td className="small">{String(p.created_at || '').slice(0, 10)}</td><td><StatusBadge status={p.status} /></td><td><button className="btn secondary small" onClick={() => setAiFor(p)}>🧠 Analisis</button></td></tr>
            ))}
            {wilayah.length === 0 && <tr><td colSpan="9" className="mut">Belum ada usulan tercatat untuk wilayah ini. PAC mengusulkan → Anda review → DPW memutuskan.</td></tr>}
          </tbody>
        </Table>
      </div>

      <EscalationPanel toLevels={['dpc']} title="Eskalasi ke DPC (dari PAC / AI) — review usulan" />

      {aiFor && (
        <Modal title={`🧠 Analisis AI — ${aiFor.code}`} onClose={() => setAiFor(null)} wide footer={<button className="btn" onClick={() => setAiFor(null)}>Tutup</button>}>
          <AiAssistCard kind="proposal" proposal={aiFor} />
        </Modal>
      )}

      {showForm && (
        <Modal title="Ajukan Usulan Program ke DPW" onClose={() => setShowForm(false)}
          footer={<><button className="btn secondary" onClick={() => setShowForm(false)}>Batal</button><button className="btn" onClick={submit}>Kirim Usulan</button></>}>
          <form onSubmit={submit}>
            <Field label="Judul program"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="mis. Gerobak UMKM pesantren (PAC Blega)" required /></Field>
            <div className="form-grid">
              <Field label="Kategori"><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['ekonomi', 'kesehatan', 'pendidikan', 'infrastruktur', 'sosial', 'hukum', 'keagamaan', 'lingkungan', 'teknologi'].map((c) => <option key={c} value={c}>{c}</option>)}</select></Field>
              <Field label="Est. penerima"><input type="number" min="0" value={form.beneficiary_est} onChange={(e) => setForm({ ...form, beneficiary_est: e.target.value })} /></Field>
            </div>
            <div className="form-grid">
              <Field label="Anggaran usulan (Rp)"><input type="number" min="0" step="10000000" value={form.budget_proposed} onChange={(e) => setForm({ ...form, budget_proposed: e.target.value })} /></Field>
              <Field label="Nama pengusul"><input value={form.proposed_by_name} onChange={(e) => setForm({ ...form, proposed_by_name: e.target.value })} placeholder="mis. H. Zaini (Ketua PAC Blega)" required /></Field>
            </div>
            <Field label="Unit pengusul (default: DPC wilayah ini)"><input value={form.proposed_by_unit} onChange={(e) => setForm({ ...form, proposed_by_unit: e.target.value })} placeholder={`DPC ${kabToken(kab)}`} /></Field>
            <button type="submit" style={{ display: 'none' }} />
          </form>
        </Modal>
      )}
    </>
  );
}
