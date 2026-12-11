import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Table, StatusBadge, Kpi, downloadCSV, Modal, Field, notify, Empty } from '../components/ui.jsx';
import AiAssistCard, { EscalationPanel } from '../components/AiAssistCard.jsx';
import { useTable } from '../lib/useTable.js';
import { PROPOSALS, ASPIRASI, miliarShort } from '../lib/demoData.js';
import { dapilToRegency, loadScope, saveScope } from '../lib/portal.js';
import { kabToken } from '../lib/scope.js';

// Usulan program PAC→DPC→DPW + aspirasi warga tingkat kecamatan
export default function PacUsulan() {
  const { kab, kecamatan, effRegency, token } = useOutletContext();
  const { rows, insert } = useTable('program_proposal', PROPOSALS, { schema: 'service', limit: 200 });
  const aspirasiKey = 'sigap_pac_aspirasi_' + effRegency + '_' + kecamatan;
  const [aspirasi, setAspirasi] = useState(() => loadScope(aspirasiKey, ASPIRASI.filter((a) => dapilToRegency(a.dapil) === kab.id)));
  const [showForm, setShowForm] = useState(false);
  const [ajukan, setAjukan] = useState({ title: '', category: 'ekonomi', beneficiary_est: 1000, budget_proposed: 150000000, proposed_by_name: '', proposed_by_unit: '' });
  const [aspirasiForm, setAspirasiForm] = useState({ subject: '', category: 'infrastruktur' });
  const [aiFor, setAiFor] = useState(null);

  useEffect(() => { setAspirasi(loadScope(aspirasiKey, []) || []); }, [aspirasiKey]);
  const saveAspirasi = (next) => { setAspirasi(next); saveScope(aspirasiKey, next); };

  const wilayah = (rows || []).filter((p) => Number(p.regency_id) === kab.id);

  const submitUsulan = async (e) => {
    e.preventDefault();
    if (!ajukan.title.trim() || !ajukan.proposed_by_name.trim()) { notify('Judul & pengusul wajib', 'error'); return; }
    const { error } = await insert({
      code: 'UP-2026-' + String((rows || []).length + 1).padStart(3, '0'),
      ...ajukan,
      title: ajukan.title.trim(),
      regency_id: kab.id,
      beneficiary_est: Number(ajukan.beneficiary_est) || 0,
      budget_proposed: Number(ajukan.budget_proposed) || 0,
      status: 'diajukan',
      proposed_by_unit: ajukan.proposed_by_unit.trim() || `PAC ${kecamatan}, ${token}`,
      created_at: new Date().toISOString(),
    });
    if (error) { notify('Gagal mengajukan: ' + (error.message || error), 'error'); return; }
    notify('Usulan terkirim ke DPC & DPW');
    setAjukan({ title: '', category: 'ekonomi', beneficiary_est: 1000, budget_proposed: 150000000, proposed_by_name: '', proposed_by_unit: '' });
    setShowForm(false);
  };

  const addAspirasi = (e) => {
    e.preventDefault();
    if (!aspirasiForm.subject.trim()) return;
    saveAspirasi([{ id: Date.now(), ticket_no: `PAC-${String(Date.now()).slice(-4)}`, category: aspirasiForm.category, dapil: '—', subject: aspirasiForm.subject.trim(), status: 'baru', priority: 2, opened_at: new Date().toISOString(), kecamatan }, ...aspirasi]);
    setAspirasiForm({ subject: '', category: 'infrastruktur' });
    notify('Aspirasi warga tercatat');
  };

  return (
    <>
      <div className="kpis">
        <Kpi label="Usulan wilayah ini" value={wilayah.length} tone="blue" />
        <Kpi label="Disetujui/dijalankan" value={wilayah.filter((p) => ['disetujui', 'dijalankan'].includes(p.status)).length} tone="good" />
        <Kpi label="Aspirasi warga" value={aspirasi.length} sub={`PAC ${kecamatan}`} tone="gold" />
      </div>

      <div className="grid2">
        <div className="panel" style={{ margin: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><h2 style={{ margin: 0, border: 0, padding: 0 }}>Usulan Program (PAC→DPW)</h2><button className="btn" onClick={() => setShowForm(true)}>+ Ajukan</button></div>
          <Table>
            <thead><tr><th>Kode</th><th>Judul</th><th>Anggaran</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {wilayah.map((p) => <tr key={p.id}><td><b>{p.code}</b></td><td className="small" style={{ maxWidth: 220 }}>{p.title}</td><td>{miliarShort(p.budget_proposed)}</td><td><StatusBadge status={p.status} /></td><td><button className="btn secondary small" onClick={() => setAiFor(p)}>🧠 AI</button></td></tr>)}
              {wilayah.length === 0 && <tr><td colSpan="5" className="mut">Belum ada usulan. PAC → DPC → DPW.</td></tr>}
            </tbody>
          </Table>
        </div>

        <div className="panel" style={{ margin: 0 }}>
          <h2 style={{ border: 0, padding: 0 }}>Aspirasi Warga — {kecamatan}</h2>
          <form onSubmit={addAspirasi} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            <select value={aspirasiForm.category} onChange={(e) => setAspirasiForm({ ...aspirasiForm, category: e.target.value })} aria-label="Kategori">{['infrastruktur', 'kesehatan', 'pendidikan', 'ekonomi', 'keagamaan', 'lingkungan', 'hukum', 'lainnya'].map((c) => <option key={c} value={c}>{c}</option>)}</select>
            <input value={aspirasiForm.subject} onChange={(e) => setAspirasiForm({ ...aspirasiForm, subject: e.target.value })} placeholder="mis. Jalan rusak RT 03 RW 02…" style={{ flex: 1, minWidth: 200 }} aria-label="Subjek aspirasi" />
            <button type="submit" className="btn">Catat</button>
          </form>
          <Table>
            <thead><tr><th>No</th><th>Kategori</th><th>Subjek</th><th>Status</th></tr></thead>
            <tbody>
              {aspirasi.map((a) => <tr key={a.id}><td className="small">{a.ticket_no}</td><td>{a.category}</td><td className="small" style={{ maxWidth: 220 }}>{a.subject}</td><td><StatusBadge status={a.status} /></td></tr>)}
              {aspirasi.length === 0 && <tr><td colSpan="4" className="mut">Belum ada aspirasi tercatat — input dari pertemuan warga / pesan masuk.</td></tr>}
            </tbody>
          </Table>
        </div>
      </div>

      <EscalationPanel toLevels={['pac']} title="Eskalasi membutuhkan keputusan jenjang di atas (dari Relawan / AI)" />

      {aiFor && (
        <Modal title={`🧠 Analisis AI — ${aiFor.code}`} onClose={() => setAiFor(null)} wide footer={<button className="btn" onClick={() => setAiFor(null)}>Tutup</button>}>
          <AiAssistCard kind="proposal" proposal={aiFor} />
        </Modal>
      )}

      {showForm && (
        <Modal title="Ajukan Usulan Program ke DPC/DPW" onClose={() => setShowForm(false)}
          footer={<><button className="btn secondary" onClick={() => setShowForm(false)}>Batal</button><button className="btn" onClick={submitUsulan}>Kirim Usulan</button></>}>
          <form onSubmit={submitUsulan}>
            <Field label="Judul program"><input value={ajukan.title} onChange={(e) => setAjukan({ ...ajukan, title: e.target.value })} required placeholder="mis. Ambulans desa gratis" /></Field>
            <div className="form-grid">
              <Field label="Kategori"><select value={ajukan.category} onChange={(e) => setAjukan({ ...ajukan, category: e.target.value })}>{['ekonomi', 'kesehatan', 'pendidikan', 'infrastruktur', 'sosial', 'hukum', 'keagamaan', 'lingkungan'].map((c) => <option key={c} value={c}>{c}</option>)}</select></Field>
              <Field label="Est. penerima"><input type="number" min="0" value={ajukan.beneficiary_est} onChange={(e) => setAjukan({ ...ajukan, beneficiary_est: e.target.value })} /></Field>
            </div>
            <div className="form-grid">
              <Field label="Anggaran usulan (Rp)"><input type="number" min="0" step="10000000" value={ajukan.budget_proposed} onChange={(e) => setAjukan({ ...ajukan, budget_proposed: e.target.value })} /></Field>
              <Field label="Nama pengusul"><input value={ajukan.proposed_by_name} onChange={(e) => setAjukan({ ...ajukan, proposed_by_name: e.target.value })} required placeholder="mis. H. Zaini (Ketua PAC)" /></Field>
            </div>
            <Field label="Unit pengusul (default: PAC wilayah ini)"><input value={ajukan.proposed_by_unit} onChange={(e) => setAjukan({ ...ajukan, proposed_by_unit: e.target.value })} placeholder={`PAC ${kecamatan}, ${token}`} /></Field>
            <button type="submit" style={{ display: 'none' }} />
          </form>
        </Modal>
      )}
    </>
  );
}
