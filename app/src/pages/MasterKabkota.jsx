import React, { useEffect, useMemo, useState } from 'react';
import { Kpi, Table, StatusBadge, downloadCSV, Modal, Field, notify } from '../components/ui.jsx';
import { KABKOTA, fmt } from '../lib/demoData.js';

const LS = 'sigap_demo_kabkota';
const load = () => { try { return JSON.parse(localStorage.getItem(LS) || 'null') || KABKOTA; } catch { return KABKOTA; } };
const save = (rows) => { try { localStorage.setItem(LS, JSON.stringify(rows)); } catch {} };

export default function MasterKabkota() {
  const [items, setItems] = useState(load);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('semua');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ dpc: 'Belum', pac: 0, kursi: '' });

  useEffect(() => { save(items); }, [items]);

  const filtered = items.filter((r) => {
    if (filter !== 'semua' && r.dpc !== filter) return false;
    if (q && !(`${r.code} ${r.name}`.toLowerCase().includes(q.toLowerCase()))) return false;
    return true;
  });
  const terverifikasi = items.filter((r) => r.dpc === 'Terverifikasi').length;
  const dptTotal = items.reduce((a, r) => a + (Number(r.dpt) || 0), 0);

  const openEdit = (r) => { setEditing(r); setForm({ dpc: r.dpc, pac: r.pac, kursi: r.kursi ?? '' }); };
  const saveForm = () => {
    setItems(items.map((r) => (r.id === editing.id ? { ...r, dpc: form.dpc, pac: Math.max(0, Number(form.pac) || 0), kursi: form.kursi === '' ? null : Number(form.kursi) } : r)));
    notify(`Status ${editing.name} tersimpan`);
    setEditing(null);
  };

  return (
    <>
      <div className="kpis">
        <Kpi label="Kab/Kota" value="38" sub="29 kabupaten + 9 kota" tone="blue" />
        <Kpi label="DPC terverifikasi" value={`${terverifikasi}/38`} sub="sisa: susun & verifikasi DPC" tone="gold" />
        <Kpi label="PAC terdaftar" value={fmt(items.reduce((a, r) => a + (Number(r.pac) || 0), 0))} />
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
                <td><button className="btn secondary small" onClick={() => openEdit(r)}>Edit</button></td>
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>DPT = estimasi backbone 2024 untuk perencanaan; angka resmi menunggu penetapan KPU 2029 (lihat halaman DPT 2029 &amp; DPT per TPS 2029). Perubahan tersimpan lokal (mode demo).</p>
      </div>

      {editing && (
        <Modal title={`Edit ${editing.name}`} onClose={() => setEditing(null)}
          footer={<><button className="btn secondary" onClick={() => setEditing(null)}>Batal</button><button className="btn" onClick={saveForm}>Simpan</button></>}>
          <div className="form-grid">
            <Field label="Status DPC"><select value={form.dpc} onChange={(e) => setForm({ ...form, dpc: e.target.value })}><option>Terverifikasi</option><option>Belum</option></select></Field>
            <Field label="Jumlah PAC"><input type="number" min="0" value={form.pac} onChange={(e) => setForm({ ...form, pac: e.target.value })} /></Field>
            <Field label="Kursi PPP 2024 (kosongkan bila belum ada)"><input type="number" min="0" value={form.kursi} onChange={(e) => setForm({ ...form, kursi: e.target.value })} placeholder="—" /></Field>
          </div>
        </Modal>
      )}
    </>
  );
}
