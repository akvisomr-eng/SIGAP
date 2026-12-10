import React, { useState } from 'react';
import { Kpi, Table, StatusBadge } from '../components/ui.jsx';
import { useTable } from '../lib/useTable.js';
import { demoMode } from '../lib/supabase.js';
import { TIM_SUKSES, fmt } from '../lib/demoData.js';

export default function TimSukses() {
  const { rows, insert, error } = useTable('page_worker', TIM_SUKSES, { schema: 'field', limit: 500 });
  const [form, setForm] = useState({ nama: '', peran: 'Saksi C1', wilayah: 'Bangkalan', tps_count: 0 });
  const [formError, setFormError] = useState(null);
  const totalTps = rows.reduce((a, r) => a + (Number(r.tps_count) || 0), 0);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.nama.trim()) return;
    const payload = demoMode
      ? { ...form, tps_count: Number(form.tps_count) || 0, status: 'Aktif' }
      : { full_name: form.nama, status: 'aktif', started_on: new Date().toISOString().slice(0, 10) };
    const { error: insErr } = await insert(payload);
    if (insErr) { setFormError(insErr.message || String(insErr)); return; }
    setFormError(null);
    setForm({ nama: '', peran: 'Saksi C1', wilayah: 'Bangkalan', tps_count: 0 });
  };

  return (
    <>
      <div className="kpis">
        <Kpi label="Tim sukses terdaftar" value={rows.length} tone="blue" />
        <Kpi label="Total TPS dipegang" value={fmt(totalTps)} sub="target: 1 saksi/TPS + kader coklit" tone="good" />
        <Kpi label="Peran" value="Saksi · Kader · Relawan" sub="page_worker (skema field)" />
      </div>
      <div className="panel">
        <h2>Tambah tim sukses</h2>
        <form className="form-grid" onSubmit={submit}>
          <div><label>Nama lengkap</label><input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} placeholder="mis. H. Abdullah" required /></div>
          <div><label>Peran</label>
            <select value={form.peran} onChange={(e) => setForm({ ...form, peran: e.target.value })}>
              {['Koordinator Saksi', 'Kader Coklit', 'Relawan Digital', 'Penggerak PAC', 'Koordinator Ranting', 'Saksi C1'].map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div><label>Wilayah (DPC)</label><input value={form.wilayah} onChange={(e) => setForm({ ...form, wilayah: e.target.value })} /></div>
          <div><label>Jumlah TPS dipegang</label><input type="number" min="0" value={form.tps_count} onChange={(e) => setForm({ ...form, tps_count: e.target.value })} /></div>
          <div><label>&nbsp;</label><button className="btn" type="submit">+ Tambah</button></div>
        </form>
        {(formError || error) && <div className="alert" style={{ marginTop: 10 }}>⚠️ {formError || error}</div>}
        <p className="mut small" style={{ marginTop: 10 }}>Live: nama disimpan ke <code>field.page_worker(full_name)</code>; rincian peran/wilayah/jumlah TPS terhubung via <code>party_unit_id</code> &amp; <code>field.page_worker_day</code> (tabel tersedia di schema live).</p>
      </div>
      <div className="panel">
        <h2>Daftar tim sukses</h2>
        <Table>
          <thead><tr><th>Nama</th><th>Peran</th><th>Wilayah</th><th>TPS</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><b>{r.nama || r.full_name}</b></td>
                <td>{r.peran || '—'}</td>
                <td>{r.wilayah || '—'}</td>
                <td>{fmt(r.tps_count ?? 0)}</td>
                <td><StatusBadge status={r.status === 'aktif' ? 'Aktif' : r.status} /></td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </>
  );
}
