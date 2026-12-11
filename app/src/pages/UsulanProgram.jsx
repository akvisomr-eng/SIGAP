import React, { useState } from 'react';
import { Kpi, Table, StatusBadge, Modal, Field, notify } from '../components/ui.jsx';
import AiAssistCard, { EscalationPanel } from '../components/AiAssistCard.jsx';
import { useTable } from '../lib/useTable.js';
import { demoMode } from '../lib/supabase.js';
import { PROPOSALS, KABKOTA, miliarShort } from '../lib/demoData.js';

const NEXT = { diajukan: 'dipertimbangkan', dipertimbangkan: 'disetujui', disetujui: 'dijalankan' };
const NEXT_LABEL = { diajukan: 'Tandai dipertimbangkan', dipertimbangkan: 'Setujui', disetujui: 'Tandai dijalankan' };

export default function UsulanProgram() {
  const { rows, update, insert, remove, error } = useTable('program_proposal', PROPOSALS, { schema: 'service', limit: 200 });
  const [filter, setFilter] = useState('semua');
  const [showAjukan, setShowAjukan] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [aiFor, setAiFor] = useState(null);
  const [ajukan, setAjukan] = useState({ title: '', regency_id: 3526, category: 'ekonomi', beneficiary_est: 5000, budget_proposed: 500000000, proposed_by_name: '', proposed_by_unit: 'DPC Bangkalan' });
  const filtered = rows.filter((r) => (filter === 'semua' ? true : r.status === filter));
  const open = rows.filter((r) => ['diajukan', 'dipertimbangkan'].includes(r.status)).length;
  const approved = rows.filter((r) => ['disetujui', 'dijalankan'].includes(r.status)).length;
  const regencyName = (id) => KABKOTA.find((k) => k.id === Number(id))?.name || `Kode ${id}`;

  const CATEGORIES = ['infrastruktur', 'pendidikan', 'kesehatan', 'ekonomi', 'sosial', 'lingkungan', 'keagamaan', 'lainnya'];

  const submitAjukan = async (e) => {
    e?.preventDefault?.();
    if (!ajukan.title.trim() || !ajukan.proposed_by_name.trim()) { notify('Judul & nama pengusul wajib', 'error'); return; }
    const payload = {
      code: 'UP-2026-' + String(rows.length + 1).padStart(3, '0'),
      ...ajukan,
      beneficiary_est: Number(ajukan.beneficiary_est) || 0,
      budget_proposed: Number(ajukan.budget_proposed) || 0,
      status: 'diajukan',
    };
    const { error: insErr } = await insert(payload);
    if (insErr) { notify('Gagal mengajukan: ' + (insErr.message || insErr), 'error'); return; }
    notify('Usulan terkirim ke DPW');
    setAjukan({ title: '', regency_id: 3526, category: 'ekonomi', beneficiary_est: 5000, budget_proposed: 500000000, proposed_by_name: '', proposed_by_unit: 'DPC Bangkalan' });
    setShowAjukan(false);
  };

  const doDelete = async () => {
    const { error: delErr } = await remove(confirmDel.id);
    if (delErr) notify('Gagal hapus: ' + (delErr.message || delErr), 'error'); else notify('Usulan dihapus', 'warn');
    setConfirmDel(null);
  };

  return (
    <>
      <div className="kpis">
        <Kpi label="Total usulan" value={rows.length} tone="blue" />
        <Kpi label="Menunggu review" value={open} tone="gold" />
        <Kpi label="Disetujui / dijalankan" value={approved} tone="good" />
      </div>
      <div className="panel">
        <div className="alert info" style={{ marginBottom: 10 }}>Alur: <b>PAC/DPC/caleg → diajukan → dipertimbangkan (tim teknis DPW) → disetujui (ketua DPW) → dijalankan</b>. Tersimpan di <code>service.program_proposal</code>.</div>
        {error && <div className="alert" style={{ marginBottom: 10 }}>⚠️ {error}</div>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          <select style={{ maxWidth: 220 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="semua">Semua status</option>
            {['diajukan', 'dipertimbangkan', 'disetujui', 'ditolak', 'dijalankan'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="btn" onClick={() => setShowAjukan(true)}>+ Ajukan Usulan (PAC/DPC)</button>
        </div>
        <Table>
          <thead><tr><th>Kode</th><th>Judul</th><th>Kab/Kota</th><th>Pengusul</th><th>Estimasi</th><th>Penerima</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td><b>{r.code}</b></td>
                <td>{r.title}</td>
                <td>{regencyName(r.regency_id)}</td>
                <td className="small">{r.proposed_by_name ? `${r.proposed_by_name} · ${r.proposed_by_unit}` : '—'}</td>
                <td className="small">{r.budget_proposed != null ? miliarShort(r.budget_proposed) : '—'}</td>
                <td className="small">{r.beneficiary_est != null ? Number(r.beneficiary_est).toLocaleString('id-ID') + ' jiwa' : '—'}</td>
                <td><StatusBadge status={r.status} /></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn secondary small" onClick={() => setAiFor(r)}>🧠 AI</button>{' '}
                  {NEXT[r.status] && <button className="btn small" onClick={() => update(r.id, { status: NEXT[r.status] })}>{NEXT_LABEL[r.status]}</button>}{' '}
                  {['diajukan', 'dipertimbangkan'].includes(r.status) && <button className="btn danger small" onClick={() => update(r.id, { status: 'ditolak', review_note: 'Ditolak via dashboard' })}>Tolak</button>}{' '}
                  <button className="btn secondary small" onClick={() => setConfirmDel(r)}>Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>{demoMode ? 'Mode demo — tersimpan di browser.' : 'Live — terhubung service.program_proposal.'} Pengajuan via tombol “+ Ajukan Usulan”; review &amp; approval berjenjang tersedia di halaman ini.</p>
      </div>

      <EscalationPanel toLevels={['dpw']} title="Eskalasi membutuhkan keputusan DPW" />

      {aiFor && (
        <Modal wide title={`🧠 Analisis AI — ${aiFor.code}`} onClose={() => setAiFor(null)} footer={<button className="btn" onClick={() => setAiFor(null)}>Tutup</button>}>
          <AiAssistCard kind="proposal" proposal={aiFor} compact />
        </Modal>
      )}

      {showAjukan && (
        <Modal wide title="Ajukan usulan program (PAC/DPC/caleg)" onClose={() => setShowAjukan(false)}
          footer={<><button className="btn secondary" onClick={() => setShowAjukan(false)}>Batal</button><button className="btn" onClick={submitAjukan}>Kirim Usulan</button></>}>
          <Field label="Judul usulan"><input autoFocus value={ajukan.title} onChange={(e) => setAjukan({ ...ajukan, title: e.target.value })} placeholder="mis. Ambulans desa gratis Bangkalan timur" /></Field>
          <div className="form-grid">
            <Field label="Kab/Kota"><select value={ajukan.regency_id} onChange={(e) => setAjukan({ ...ajukan, regency_id: Number(e.target.value) })}>{KABKOTA.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select></Field>
            <Field label="Kategori"><select value={ajukan.category} onChange={(e) => setAjukan({ ...ajukan, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Estimasi penerima (jiwa)"><input type="number" min="0" value={ajukan.beneficiary_est} onChange={(e) => setAjukan({ ...ajukan, beneficiary_est: e.target.value })} /></Field>
            <Field label="Estimasi anggaran (Rp)"><input type="number" min="0" step="50000000" value={ajukan.budget_proposed} onChange={(e) => setAjukan({ ...ajukan, budget_proposed: e.target.value })} /></Field>
          </div>
          <div className="form-grid">
            <Field label="Nama pengusul"><input value={ajukan.proposed_by_name} onChange={(e) => setAjukan({ ...ajukan, proposed_by_name: e.target.value })} placeholder="mis. PAC Blega / Ketua DPC" /></Field>
            <Field label="Satuan pengusul"><input value={ajukan.proposed_by_unit} onChange={(e) => setAjukan({ ...ajukan, proposed_by_unit: e.target.value })} placeholder="mis. DPC Bangkalan" /></Field>
          </div>
        </Modal>
      )}
      {confirmDel && (
        <Modal title="Hapus usulan?" onClose={() => setConfirmDel(null)}
          footer={<><button className="btn secondary" onClick={() => setConfirmDel(null)}>Batal</button><button className="btn danger" onClick={doDelete}>Hapus</button></>}>
          <p>Hapus <b>{confirmDel.code}</b> — “{confirmDel.title}”?</p>
        </Modal>
      )}
    </>
  );
}
