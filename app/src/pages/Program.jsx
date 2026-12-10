import React, { useEffect, useMemo, useState } from 'react';
import { Kpi, Table, StatusBadge, ProgressBar, downloadCSV, Modal, Field, notify } from '../components/ui.jsx';
import { supabase, demoMode, schemaTable } from '../lib/supabase.js';
import { PROGRAMS as SEED, miliarShort } from '../lib/demoData.js';

const LS = 'sigap_demo_programs';
const load = () => { try { return JSON.parse(localStorage.getItem(LS) || 'null') || SEED; } catch { return SEED; } };
const save = (rows) => { try { localStorage.setItem(LS, JSON.stringify(rows)); } catch {} };

export default function Program() {
  const [rows, setRows] = useState(demoMode ? load() : []);
  const [filter, setFilter] = useState('semua');
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [form, setForm] = useState({ code: '', name: '', category: 'Organisasi', lead: 'DPW', status: 'berjalan', planned: 1000000000, spent: 0, progress: 0, target: '', starts_on: '2026-01-01', ends_on: '2029-12-31' });

  useEffect(() => {
    if (demoMode) return;
    schemaTable('service', 'program').select('*').order('id').then(({ data, error }) => {
      if (error) notify('Gagal memuat service.program: ' + error.message, 'error');
      setRows((data || []).map((r) => ({ id: r.id, code: r.code, name: r.name, category: '—', lead: '—', status: r.status, planned: 0, spent: 0, progress: 0, target: '—', starts_on: r.starts_on, ends_on: r.ends_on })));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (demoMode) save(rows); }, [rows]);

  const filtered = rows.filter((p) => filter === 'semua' || p.status === filter);
  const totalBudget = rows.reduce((a, p) => a + (Number(p.planned) || 0), 0);
  const totalSpent = rows.reduce((a, p) => a + (Number(p.spent) || 0), 0);
  const avgProgress = rows.length ? rows.reduce((a, p) => a + (Number(p.progress) || 0), 0) / rows.length : 0;

  const openNew = () => { setEditing('new'); setForm({ code: 'PRG-' + String(rows.length + 1).padStart(3, '0'), name: '', category: 'Organisasi', lead: 'DPW', status: 'berjalan', planned: 1000000000, spent: 0, progress: 0, target: '', starts_on: '2026-01-01', ends_on: '2029-12-31' }); };
  const openEdit = (p) => { setEditing(p); setForm({ ...p }); };

  const saveForm = async () => {
    if (!form.name.trim()) { notify('Nama program wajib diisi', 'error'); return; }
    const payload = { ...form, planned: Number(form.planned) || 0, spent: Number(form.spent) || 0, progress: Math.max(0, Math.min(100, Number(form.progress) || 0)) };
    if (editing === 'new') {
      const newRow = { id: Date.now(), ...payload };
      if (!demoMode) {
        const { data, error } = await schemaTable('service', 'program').insert({ code: payload.code, name: payload.name, objective: payload.name, status: payload.status, starts_on: payload.starts_on, ends_on: payload.ends_on }).select();
        if (error) { notify('Gagal simpan (live): ' + error.message, 'error'); return; }
        newRow.id = data?.[0]?.id ?? newRow.id;
      }
      setRows([newRow, ...rows]);
      notify('Program ditambahkan');
    } else {
      if (!demoMode) {
        const { error } = await schemaTable('service', 'program').update({ name: payload.name, status: payload.status, starts_on: payload.starts_on, ends_on: payload.ends_on }).eq('id', editing.id);
        if (error) { notify('Gagal update (live): ' + error.message, 'error'); return; }
      }
      setRows(rows.map((r) => (r.id === editing.id ? { ...editing, ...payload } : r)));
      notify('Program diperbarui');
    }
    setEditing(null);
  };

  const doDelete = async () => {
    const p = confirmDel;
    if (!demoMode) {
      const { error } = await schemaTable('service', 'program').delete().eq('id', p.id);
      if (error) { notify('Gagal hapus (live): ' + error.message, 'error'); setConfirmDel(null); return; }
    }
    setRows(rows.filter((x) => x.id !== p.id));
    notify('Program dihapus', 'warn');
    setConfirmDel(null);
  };

  return (
    <>
      <div className="kpis">
        <Kpi label="Total program" value={rows.length} tone="blue" />
        <Kpi label="Rencana anggaran" value={miliarShort(totalBudget)} tone="gold" />
        <Kpi label="Terserap" value={`${miliarShort(totalSpent)} (${totalBudget ? ((totalSpent / totalBudget) * 100).toFixed(1) : 0}%)`} tone="good" />
        <Kpi label="Rata-rata progres" value={`${avgProgress.toFixed(0)}%`} />
      </div>
      <div className="panel">
        <div style={{ display: 'flex', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
          <select style={{ maxWidth: 200 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="semua">Semua status</option>
            <option value="berjalan">Berjalan</option>
            <option value="selesai">Selesai</option>
          </select>
          <button className="btn" onClick={openNew}>+ Program baru</button>
          <button className="btn secondary" onClick={() => downloadCSV('program.csv', rows)}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>Kode</th><th>Program</th><th>Kategori</th><th>Lead</th><th>Rencana</th><th>Terserap</th><th>Progres</th><th>Status</th><th>Target</th><th>Aksi</th></tr></thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id}>
                <td><b>{p.code}</b></td>
                <td>{p.name}</td>
                <td>{p.category}</td>
                <td>{p.lead}</td>
                <td>{miliarShort(p.planned)}</td>
                <td>{miliarShort(p.spent)}</td>
                <td style={{ minWidth: 130 }}><ProgressBar value={p.progress} /><span className="mut small">{p.progress}%</span></td>
                <td><StatusBadge status={p.status} /></td>
                <td className="small">{p.target}</td>
                <td style={{ whiteSpace: 'nowrap' }}><button className="btn secondary small" onClick={() => openEdit(p)}>Edit</button>{' '}<button className="btn danger small" onClick={() => setConfirmDel(p)}>Hapus</button></td>
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>{demoMode ? 'Mode demo — tersimpan di browser ini.' : 'Live — terhubung service.program (rencana/serapan rinci via money.budget_line + expense).'}</p>
      </div>

      {editing && (
        <Modal wide title={editing === 'new' ? 'Program baru' : 'Edit program'} onClose={() => setEditing(null)}
          footer={<><button className="btn secondary" onClick={() => setEditing(null)}>Batal</button><button className="btn" onClick={saveForm}>Simpan</button></>}>
          <div className="form-grid">
            <Field label="Kode"><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>
            <Field label="Kategori"><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['Infrastruktur', 'Ekonomi', 'Organisasi', 'Hukum', 'Pendidikan', 'Sosial', 'Teknologi', 'Lainnya'].map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Nama program" span2><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="mis. Safari Madura…" /></Field>
            <Field label="Lead (DPC/DPW)"><input value={form.lead} onChange={(e) => setForm({ ...form, lead: e.target.value })} /></Field>
            <Field label="Status"><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="berjalan">berjalan</option><option value="selesai">selesai</option><option value="draft">draft</option></select></Field>
            <Field label="Mulai"><input type="date" value={(form.starts_on || '').slice(0, 10)} onChange={(e) => setForm({ ...form, starts_on: e.target.value })} /></Field>
            <Field label="Selesai"><input type="date" value={(form.ends_on || '').slice(0, 10)} onChange={(e) => setForm({ ...form, ends_on: e.target.value })} /></Field>
            <Field label="Rencana (Rp)"><input type="number" min="0" value={form.planned} onChange={(e) => setForm({ ...form, planned: e.target.value })} /></Field>
            <Field label="Terserap (Rp)"><input type="number" min="0" value={form.spent} onChange={(e) => setForm({ ...form, spent: e.target.value })} /></Field>
            <Field label="Progres (%)"><input type="number" min="0" max="100" value={form.progress} onChange={(e) => setForm({ ...form, progress: e.target.value })} /></Field>
            <Field label="Target/keluaran" span2><input value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} placeholder="mis. 9.000 TPS tersosialisasi" /></Field>
          </div>
        </Modal>
      )}
      {confirmDel && (
        <Modal title="Hapus program?" onClose={() => setConfirmDel(null)}
          footer={<><button className="btn secondary" onClick={() => setConfirmDel(null)}>Batal</button><button className="btn danger" onClick={doDelete}>Hapus</button></>}>
          <p>Hapus <b>{confirmDel.code} — {confirmDel.name}</b>? Rencana Rp {miliarShort(confirmDel.planned)} ikut hilang dari tampilan.</p>
        </Modal>
      )}
    </>
  );
}
