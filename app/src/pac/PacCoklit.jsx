import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Kpi, Table, ProgressBar, downloadCSV, notify, Field, Modal } from '../components/ui.jsx';
import { fmt } from '../lib/demoData.js';
import { loadScope, saveScope } from '../lib/portal.js';

const seedDesa = [
  { id: 1, desa: 'Blega', dpt: 2450, tercoklit: 1830 },
  { id: 2, desa: 'Blega Utara', dpt: 1890, tercoklit: 1205 },
  { id: 3, desa: 'Klatakan', dpt: 1540, tercoklit: 460 },
  { id: 4, desa: 'Aenganyar', dpt: 2210, tercoklit: 2210 },
];

// Rekap coklit per desa — data dasar DPT kecamatan (ESTIMASI menunggu DPT resmi KPU)
export default function PacCoklit() {
  const { effRegency, kecamatan, token } = useOutletContext();
  const [desaRows, setDesaRows] = useState(() => loadScope('sigap_pac_desa_' + effRegency, seedDesa) || seedDesa);
  const [form, setForm] = useState({ desa: '', dpt: 300, tercoklit: 0 });

  useEffect(() => { setDesaRows(loadScope('sigap_pac_desa_' + effRegency, seedDesa) || seedDesa); }, [effRegency]);
  useEffect(() => { saveScope('sigap_pac_desa_' + effRegency, desaRows); }, [desaRows, effRegency]);

  const totalDpt = desaRows.reduce((a, r) => a + (Number(r.dpt) || 0), 0);
  const totalCoklit = desaRows.reduce((a, r) => a + (Number(r.tercoklit) || 0), 0);
  const pct = totalDpt > 0 ? (totalCoklit / totalDpt) * 100 : 0;

  const addDesa = (e) => {
    e.preventDefault();
    if (!form.desa.trim()) { notify('Nama desa wajib', 'error'); return; }
    setDesaRows([{ id: Date.now(), desa: form.desa.trim(), dpt: Number(form.dpt) || 0, tercoklit: Number(form.tercoklit) || 0 }, ...desaRows]);
    setForm({ desa: '', dpt: 300, tercoklit: 0 });
    notify('Desa ditambahkan');
  };
  const removeDesa = (id) => setDesaRows(desaRows.filter((r) => r.id !== id));
  const bump = (id, delta) => setDesaRows(desaRows.map((r) => (r.id === id ? { ...r, tercoklit: Math.max(0, Math.min(r.dpt, (Number(r.tercoklit) || 0) + delta)) } : r)));

  return (
    <>
      <div className="kpis">
        <Kpi label="Progres Coklit" value={pct.toFixed(1) + '%'} sub={`${fmt(totalCoklit)} / ${fmt(totalDpt)}`} tone={pct >= 80 ? 'good' : 'gold'} />
        <Kpi label="Desa tercoklit penuh" value={desaRows.filter((r) => r.dpt > 0 && r.tercoklit >= r.dpt).length} tone="good" />
        <Kpi label="Desa &lt; 50%" value={desaRows.filter((r) => r.dpt > 0 && r.tercoklit / r.dpt < 0.5).length} tone="red" />
        <Kpi label="Total desa" value={desaRows.length} />
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Desa/Kelurahan — PAC {kecamatan}</h2>
          <button className="btn secondary" onClick={() => downloadCSV(`coklit_${kecamatan}.csv`, desaRows)}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>Desa/Kel</th><th>DPT</th><th>Tercoklit</th><th>%</th><th>Progress</th><th>Aksi cepat</th><th></th></tr></thead>
          <tbody>
            {desaRows.map((r) => {
              const p = r.dpt > 0 ? (r.tercoklit / r.dpt) * 100 : 0;
              return (
                <tr key={r.id}>
                  <td><b>{r.desa}</b></td><td>{fmt(r.dpt)}</td><td>{fmt(r.tercoklit)}</td><td>{p.toFixed(1)}%</td>
                  <td style={{ minWidth: 140 }}><ProgressBar value={p} warn={p < 50} /></td>
                  <td><span style={{ display: 'inline-flex', gap: 6 }}><button className="btn secondary small" onClick={() => bump(r.id, 25)}>+25</button><button className="btn secondary small" onClick={() => bump(r.id, 100)}>+100</button></span></td>
                  <td><button className="btn danger small" onClick={() => removeDesa(r.id)}>Hapus</button></td>
                </tr>
              );
            })}
            {desaRows.length === 0 && <tr><td colSpan="7" className="mut">Belum ada data desa — tambahkan di bawah.</td></tr>}
          </tbody>
        </Table>
      </div>

      <div className="panel">
        <h2>Tambah Desa/Kelurahan</h2>
        <form onSubmit={addDesa} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end' }}>
          <Field label="Nama desa/kelurahan"><input value={form.desa} onChange={(e) => setForm({ ...form, desa: e.target.value })} required placeholder="mis. Blega" /></Field>
          <Field label="DPT (jiwa)"><input type="number" min="0" value={form.dpt} onChange={(e) => setForm({ ...form, dpt: e.target.value })} /></Field>
          <Field label="Tercoklit"><input type="number" min="0" value={form.tercoklit} onChange={(e) => setForm({ ...form, tercoklit: e.target.value })} /></Field>
          <button type="submit" className="btn">+ Tambah</button>
        </form>
        <p className="mut small" style={{ marginTop: 10 }}>DPT 2029 = <b>ESTIMASI</b> (baseline 2024); ganti dengan data resmi saat KPU menetapkan. Data tersimpan di perangkat (mode demo) &amp; akan tersinkron ke <code>ref.dpt_tps</code> saat mode live penuh.</p>
      </div>
    </>
  );
}
