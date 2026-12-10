import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Table, downloadCSV, notify, Field } from '../components/ui.jsx';
import { loadScope, saveScope } from '../lib/portal.js';

const seedKader = [
  { id: 1, nama: 'H. Zaini', peran: 'Ketua PAC', hadir: true },
  { id: 2, nama: 'Siti Rahmah', peran: 'Sekretaris PAC', hadir: true },
  { id: 3, nama: 'Moh. Toha', peran: 'Saksi TPS', hadir: false },
  { id: 4, nama: 'Dewi', peran: 'Relawan coklit', hadir: true },
];

// Absensi & kehadiran kader PAC — dipakai rapat, coklit, hari-H
export default function PacKader() {
  const { effRegency, kecamatan } = useOutletContext();
  const key = 'sigap_pac_kader_' + effRegency + '_' + kecamatan;
  const [kader, setKader] = useState(() => loadScope(key, seedKader) || seedKader);
  const [form, setForm] = useState({ nama: '', peran: 'Kader', hadir: true });

  useEffect(() => { setKader(loadScope(key, seedKader) || seedKader); }, [key]);
  useEffect(() => { saveScope(key, kader); }, [kader, key]);

  const hadir = kader.filter((k) => k.hadir).length;

  const add = (e) => {
    e.preventDefault();
    if (!form.nama.trim()) { notify('Nama wajib', 'error'); return; }
    setKader([{ id: Date.now(), nama: form.nama.trim(), peran: form.peran, hadir: form.hadir }, ...kader]);
    setForm({ nama: '', peran: 'Kader', hadir: true });
  };
  const toggle = (id) => setKader(kader.map((k) => (k.id === id ? { ...k, hadir: !k.hadir } : k)));
  const allHadir = () => setKader(kader.map((k) => ({ ...k, hadir: true })));
  const remove = (id) => setKader(kader.filter((k) => k.id !== id));

  return (
    <>
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Kader PAC {kecamatan} — {hadir}/{kader.length} hadir</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn secondary" onClick={allHadir}>Tandai Semua Hadir</button>
            <button className="btn secondary" onClick={() => downloadCSV(`kader_${kecamatan}.csv`, kader)}>⬇ CSV</button>
          </div>
        </div>
        <Table>
          <thead><tr><th>Nama</th><th>Peran</th><th>Hadir</th><th></th></tr></thead>
          <tbody>
            {kader.map((k) => (
              <tr key={k.id}>
                <td><b>{k.nama}</b></td><td>{k.peran}</td>
                <td><button className={'badge ' + (k.hadir ? 'b-green' : 'b-red')} style={{ border: 0, cursor: 'pointer' }} onClick={() => toggle(k.id)}>{k.hadir ? 'HADIR' : 'TIDAK'}</button></td>
                <td><button className="btn danger small" onClick={() => remove(k.id)}>Hapus</button></td>
              </tr>
            ))}
            {kader.length === 0 && <tr><td colSpan="4" className="mut">Belum ada kader — tambahkan di bawah.</td></tr>}
          </tbody>
        </Table>
      </div>

      <div className="panel">
        <h2>Tambah Kader / Saksi</h2>
        <form onSubmit={add} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end' }}>
          <Field label="Nama lengkap"><input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} required placeholder="mis. Moh. Toha" /></Field>
          <Field label="Peran"><select value={form.peran} onChange={(e) => setForm({ ...form, peran: e.target.value })}>{['Kader', 'Ketua PAC', 'Sekretaris PAC', 'Saksi TPS', 'Relawan coklit', 'Penggerak pemuda', 'Penggerak perempuan'].map((p) => <option key={p} value={p}>{p}</option>)}</select></Field>
          <Field label="Kehadiran awal"><select value={form.hadir ? 'ya' : 'tidak'} onChange={(e) => setForm({ ...form, hadir: e.target.value === 'ya' })}><option value="ya">Hadir</option><option value="tidak">Tidak</option></select></Field>
          <button type="submit" className="btn">+ Tambah</button>
        </form>
      </div>
    </>
  );
}
