import React, { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Kpi, Table, downloadCSV, Modal, Field, notify } from '../components/ui.jsx';
import { useTable } from '../lib/useTable.js';
import { TIM_SUKSES } from '../lib/demoData.js';
import { kabToken } from '../lib/scope.js';

// Tim Sukses & Saksi kecamatan — jaringan pemenangan di tingkat PAC
export default function PacTim() {
  const { kab, kecamatan, token } = useOutletContext();
  const { rows, insert } = useTable('page_worker', TIM_SUKSES, { schema: 'field', limit: 500 });
  const [q, setQ] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ nama: '', peran: 'Saksi C1', wilayah: '', tps_count: 1 });

  const wilayah = useMemo(() => {
    const t = token.toLowerCase();
    const kec = kecamatan.toLowerCase();
    const all = rows || [];
    const hitKec = all.filter((r) => String(r.wilayah || '').toLowerCase().includes(kec));
    const hitKab = all.filter((r) => String(r.wilayah || '').toLowerCase().includes(t));
    return { hitKec, pool: hitKab.length ? hitKab : hitKec };
  }, [rows, token, kecamatan]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return wilayah.pool.filter((r) => !s || [r.nama, r.peran, r.wilayah].join(' ').toLowerCase().includes(s));
  }, [wilayah, q]);

  const saksi = wilayah.pool.filter((r) => /saksi/i.test(r.peran)).length;
  const totalTps = wilayah.pool.reduce((a, r) => a + (Number(r.tps_count) || 0), 0);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.nama.trim()) { notify('Nama wajib', 'error'); return; }
    const { error } = await insert({ ...form, nama: form.nama.trim(), wilayah: form.wilayah.trim() || `${kecamatan}, ${kab.name}`, tps_count: Number(form.tps_count) || 0, status: 'Aktif' });
    if (error) { notify('Gagal menyimpan: ' + (error.message || error), 'error'); return; }
    notify('Tim/saksi ditambahkan');
    setForm({ nama: '', peran: 'Saksi C1', wilayah: '', tps_count: 1 });
    setShowForm(false);
  };

  return (
    <>
      <div className="kpis">
        <Kpi label="Tercatat di wilayah" value={wilayah.pool.length} sub={`${wilayah.hitKec.length} menyebut ${kecamatan}`} tone="blue" />
        <Kpi label="Saksi C1" value={saksi} />
        <Kpi label="Cakupan TPS" value={totalTps.toLocaleString('id-ID')} tone="gold" />
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Tim Sukses &amp; Saksi — {kecamatan}</h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari…" aria-label="Cari" style={{ minWidth: 180 }} />
            <button className="btn" onClick={() => setShowForm(true)}>+ Tambah</button>
            <button className="btn secondary" onClick={() => downloadCSV(`tim_${kecamatan}.csv`, filtered)}>⬇ CSV</button>
          </div>
        </div>
        <Table>
          <thead><tr><th>Nama</th><th>Peran</th><th>Wilayah</th><th>Cakupan TPS</th><th>Status</th></tr></thead>
          <tbody>
            {filtered.map((r) => <tr key={r.id}><td><b>{r.nama}</b></td><td>{r.peran}</td><td>{r.wilayah}</td><td>{r.tps_count}</td><td><span className="badge b-green">{r.status || 'Aktif'}</span></td></tr>)}
            {filtered.length === 0 && <tr><td colSpan="5" className="mut">Belum ada data — tambahkan saksi/penggerak dari PAC ini.</td></tr>}
          </tbody>
        </Table>
      </div>

      {showForm && (
        <Modal title="Tambah Tim / Saksi" onClose={() => setShowForm(false)}
          footer={<><button className="btn secondary" onClick={() => setShowForm(false)}>Batal</button><button className="btn" onClick={submit}>Simpan</button></>}>
          <form onSubmit={submit}>
            <Field label="Nama lengkap"><input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} required placeholder="mis. Moh. Toha" /></Field>
            <div className="form-grid">
              <Field label="Peran"><select value={form.peran} onChange={(e) => setForm({ ...form, peran: e.target.value })}>{['Saksi C1', 'Koordinator Saksi', 'Kader Coklit', 'Relawan Digital', 'Penggerak Ranting', 'Pendataan'].map((p) => <option key={p} value={p}>{p}</option>)}</select></Field>
              <Field label="Wilayah"><input value={form.wilayah} onChange={(e) => setForm({ ...form, wilayah: e.target.value })} placeholder={`${kecamatan}, ${kab.name}`} /></Field>
            </div>
            <Field label="Cakupan TPS (jumlah)"><input type="number" min="0" value={form.tps_count} onChange={(e) => setForm({ ...form, tps_count: e.target.value })} /></Field>
            <button type="submit" style={{ display: 'none' }} />
          </form>
        </Modal>
      )}
    </>
  );
}
