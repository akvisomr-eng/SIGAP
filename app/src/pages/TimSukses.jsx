import React, { useState } from 'react';
import { Kpi, Table, StatusBadge, Modal, Field, notify } from '../components/ui.jsx';
import { useTable } from '../lib/useTable.js';
import { demoMode } from '../lib/supabase.js';
import { TIM_SUKSES, fmt } from '../lib/demoData.js';

export default function TimSukses() {
  const { rows, insert, update, remove, error } = useTable('page_worker', TIM_SUKSES, { schema: 'field', limit: 500 });
  const [form, setForm] = useState({ nama: '', peran: 'Saksi C1', wilayah: 'Bangkalan', tps_count: 0 });
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [formError, setFormError] = useState(null);
  const totalTps = rows.reduce((a, r) => a + (Number(r.tps_count) || 0), 0);

  const payload = (base) => (demoMode
    ? { ...base, tps_count: Number(base.tps_count) || 0, status: base.status || 'Aktif' }
    : { full_name: base.nama, status: 'aktif', started_on: new Date().toISOString().slice(0, 10) });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.nama.trim()) return;
    const { error: insErr } = await insert(payload(form));
    if (insErr) { setFormError(insErr.message || String(insErr)); return; }
    setFormError(null);
    setForm({ nama: '', peran: 'Saksi C1', wilayah: 'Bangkalan', tps_count: 0 });
    notify('Tim sukses ditambahkan');
  };

  const saveEdit = async () => {
    const patch = demoMode
      ? { nama: editing.nama, peran: editing.peran, wilayah: editing.wilayah, tps_count: Number(editing.tps_count) || 0, status: editing.status || 'Aktif' }
      : { full_name: editing.nama, status: editing.status === 'Aktif' || editing.status === 'aktif' ? 'aktif' : 'nonaktif' };
    const { error: upErr } = await update(editing.id, patch);
    if (upErr) { notify('Gagal update: ' + (upErr.message || upErr), 'error'); return; }
    notify('Data diperbarui');
    setEditing(null);
  };

  const doDelete = async () => {
    const { error: delErr } = await remove(confirmDel.id);
    if (delErr) { notify('Gagal hapus: ' + (delErr.message || delErr), 'error'); } else notify('Baris dihapus', 'warn');
    setConfirmDel(null);
  };

  return (
    <>
      <div className="kpis">
        <Kpi label="Tim sukses terdaftar" value={rows.length} tone="blue" />
        <Kpi label="Total TPS dipegang" value={fmt(totalTps)} sub="target: 1 saksi tetap + 1 cadangan / TPS" tone="good" />
        <Kpi label="Peran" value="Saksi · Kader · Relawan" sub="page_worker (skema field)" />
      </div>
      <div className="panel">
        <h2>Tambah tim sukses</h2>
        <form className="form-grid" onSubmit={submit}>
          <div><label>Nama lengkap</label><input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} placeholder="mis. H. Abdullah" required /></div>
          <div><label>Peran</label>
            <select value={form.peran} onChange={(e) => setForm({ ...form, peran: e.target.value })}>
              {['Koordinator Saksi', 'Kader Coklit', 'Relawan Digital', 'Penggerak PAC', 'Koordinator Ranting', 'Saksi C1', 'Saksi Cadangan'].map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div><label>Wilayah (DPC)</label><input value={form.wilayah} onChange={(e) => setForm({ ...form, wilayah: e.target.value })} /></div>
          <div><label>Jumlah TPS dipegang</label><input type="number" min="0" value={form.tps_count} onChange={(e) => setForm({ ...form, tps_count: e.target.value })} /></div>
          <div><label>&nbsp;</label><button className="btn" type="submit">+ Tambah</button></div>
        </form>
        {(formError || error) && <div className="alert" style={{ marginTop: 10 }}>⚠️ {formError || error}</div>}
        <p className="mut small" style={{ marginTop: 10 }}>Live: nama disimpan ke <code>field.page_worker(full_name)</code>; peran/wilayah/jumlah TPS terhubung via <code>party_unit_id</code> &amp; <code>field.page_worker_day</code>.</p>
      </div>
      <div className="panel">
        <h2>Daftar tim sukses</h2>
        <Table>
          <thead><tr><th>Nama</th><th>Peran</th><th>Wilayah</th><th>TPS</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><b>{r.nama || r.full_name}</b></td>
                <td>{r.peran || '—'}</td>
                <td>{r.wilayah || '—'}</td>
                <td>{fmt(r.tps_count ?? 0)}</td>
                <td><StatusBadge status={r.status === 'aktif' ? 'Aktif' : r.status} /></td>
                <td style={{ whiteSpace: 'nowrap' }}><button className="btn secondary small" onClick={() => setEditing({ id: r.id, nama: r.nama || r.full_name || '', peran: r.peran || 'Saksi C1', wilayah: r.wilayah || '', tps_count: r.tps_count ?? 0, status: r.status || 'Aktif' })}>Edit</button>{' '}<button className="btn danger small" onClick={() => setConfirmDel(r)}>Hapus</button></td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      {editing && (
        <Modal title="Edit tim sukses" onClose={() => setEditing(null)}
          footer={<><button className="btn secondary" onClick={() => setEditing(null)}>Batal</button><button className="btn" onClick={saveEdit}>Simpan</button></>}>
          <div className="form-grid">
            <Field label="Nama"><input value={editing.nama} onChange={(e) => setEditing({ ...editing, nama: e.target.value })} /></Field>
            <Field label="Peran"><select value={editing.peran} onChange={(e) => setEditing({ ...editing, peran: e.target.value })}>{['Koordinator Saksi', 'Kader Coklit', 'Relawan Digital', 'Penggerak PAC', 'Koordinator Ranting', 'Saksi C1', 'Saksi Cadangan'].map((p) => <option key={p}>{p}</option>)}</select></Field>
            <Field label="Wilayah"><input value={editing.wilayah} onChange={(e) => setEditing({ ...editing, wilayah: e.target.value })} /></Field>
            <Field label="TPS dipegang"><input type="number" min="0" value={editing.tps_count} onChange={(e) => setEditing({ ...editing, tps_count: e.target.value })} /></Field>
            <Field label="Status"><select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}><option value="Aktif">Aktif</option><option value="Nonaktif">Nonaktif</option></select></Field>
          </div>
        </Modal>
      )}
      {confirmDel && (
        <Modal title="Hapus tim sukses?" onClose={() => setConfirmDel(null)}
          footer={<><button className="btn secondary" onClick={() => setConfirmDel(null)}>Batal</button><button className="btn danger" onClick={doDelete}>Hapus</button></>}>
          <p>Hapus <b>{confirmDel.nama || confirmDel.full_name}</b> ({confirmDel.peran || '—'}, {confirmDel.wilayah || '—'})?</p>
        </Modal>
      )}
    </>
  );
}
