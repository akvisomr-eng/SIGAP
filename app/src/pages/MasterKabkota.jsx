import React, { useState } from 'react';
import { Kpi, Table, StatusBadge, downloadCSV } from '../components/ui.jsx';
import { KABKOTA, fmt } from '../lib/demoData.js';

export default function MasterKabkota() {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('semua');
  const [items, setItems] = useState(KABKOTA);

  const filtered = items.filter((r) => {
    if (filter !== 'semua' && r.dpc !== filter) return false;
    if (q && !(`${r.code} ${r.name}`.toLowerCase().includes(q.toLowerCase()))) return false;
    return true;
  });
  const terverifikasi = items.filter((r) => r.dpc === 'Terverifikasi').length;
  const dptTotal = items.reduce((a, r) => a + r.dpt, 0);

  const toggleDpc = (id) => setItems(items.map((r) => (r.id === id ? { ...r, dpc: r.dpc === 'Terverifikasi' ? 'Belum' : 'Terverifikasi' } : r)));

  return (
    <>
      <div className="kpis">
        <Kpi label="Kab/Kota" value="38" sub="29 kabupaten + 9 kota" tone="blue" />
        <Kpi label="DPC terverifikasi" value={`${terverifikasi}/38`} sub="sisa: susun & verifikasi DPC" tone="gold" />
        <Kpi label="PAC terdaftar" value={fmt(items.reduce((a, r) => a + r.pac, 0))} />
        <Kpi label="Estimasi DPT (backbone 2024)" value={fmt(dptTotal)} sub="menunggu DPT KPU 2029" tone="blue" />
      </div>
      <div className="panel">
        <div style={{ display: 'flex', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
          <input style={{ maxWidth: 280 }} placeholder="Cari nama / kode BPS…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select style={{ maxWidth: 200 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="semua">Semua DPC</option>
            <option value="Terverifikasi">DPC terverifikasi</option>
            <option value="Belum">DPC belum terbentuk</option>
          </select>
          <button className="btn secondary" onClick={() => downloadCSV('master_kabkota.csv', filtered)}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>Kode</th><th>Kab/Kota</th><th>Jenis</th><th>DPC</th><th>PAC</th><th>Est. DPT</th><th>Kursi PPP 2024</th><th>Aksi</th></tr></thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td>{r.code}</td>
                <td><b>{r.name}</b></td>
                <td>{r.kind}</td>
                <td><StatusBadge status={r.dpc} /></td>
                <td>{r.pac}</td>
                <td>{fmt(r.dpt)}</td>
                <td>{r.kursi ?? '—'}</td>
                <td><button className="btn secondary small" onClick={() => toggleDpc(r.id)}>{r.dpc === 'Terverifikasi' ? 'Turunkan status' : 'Verifikasi DPC'}</button></td>
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>Kolom DPT = estimasi backbone 2024 untuk perencanaan; angka resmi menunggu penetapan DPT KPU 2029 (lihat halaman DPT 2029). Perubahan di halaman ini tersimpan lokal (mode demo).</p>
      </div>
    </>
  );
}
