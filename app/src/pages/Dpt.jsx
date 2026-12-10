import React, { useState } from 'react';
import { Kpi, Table, downloadCSV } from '../components/ui.jsx';
import { KABKOTA, DPT_TOTAL, fmt } from '../lib/demoData.js';

export default function Dpt() {
  const [q, setQ] = useState('');
  const filtered = KABKOTA.filter((r) => !q || `${r.code} ${r.name}`.toLowerCase().includes(q.toLowerCase()));

  const totalFmt = fmt(DPT_TOTAL);

  return (
    <>
      <div className="alert info">
        <b>Catatan penting:</b> DPT resmi 2029 belum diterbitkan KPU (penetapan diperkirakan 2028). Tabel di bawah = estimasi backbone 2024 untuk perencanaan &amp; target (± jumlah pemilih/TPS), ditandai <b>ESTIMASI</b>. Setelah KPU menetapkan DPT 2029, impor melalui tombol upload di bawah — seluruh target TPS &amp; forecast otomatis dihitung ulang.
      </div>
      <div className="kpis">
        <Kpi label="Est. DPT Jawa Timur" value={totalFmt} sub="backbone 2024, ESTIMASI" tone="blue" />
        <Kpi label="Kab/Kota terdata" value="38/38" sub="kode BPS terintegrasi" tone="good" />
        <Kpi label="Target TPS 2029" value="± 107.000" sub="direntangkan dari DPT & DPT per TPS (KPU 2024)" tone="gold" />
        <Kpi label="TPS dengan kader" value="2.100+" sub="coverage kader di 6 wilayah terdata" tone="blue" />
      </div>

      <div className="panel">
        <h2>Impor DPT 2029 (saat resmi terbit)</h2>
        <p className="mut small">Format CSV/Excel: <code>kode_bps, nama_kabkota, desa, tps, dpt, dpt_laki, dpt_perempuan</code> — satu baris per TPS. Validasi otomatis: total ≠ DPT KPU → ditolak; kode BPS tidak dikenal → ditolak.</p>
        <div className="form-grid" style={{ marginTop: 10 }}>
          <div><label>Berkas DPT (.csv / .xlsx)</label><input type="file" accept=".csv,.xlsx" /></div>
          <div><label>Sumber dokumen</label><input placeholder="mis. SK KPU Prov. Jatim No. …/2029" /></div>
          <div><label>&nbsp;</label><button className="btn" onClick={() => alert('Mode demo: impor DPT dinonaktifkan. Aktifkan Supabase (.env) untuk impor sungguhan.')}>Validasi &amp; Impor</button></div>
        </div>
      </div>

      <div className="panel">
        <h2>DPT per Kab/Kota — estimasi</h2>
        <input style={{ maxWidth: 260, marginBottom: 10 }} placeholder="Cari kab/kota…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div style={{ marginBottom: 8 }}><button className="btn secondary" onClick={() => downloadCSV('dpt_estimasi.csv', filtered.map(r => ({ kode: r.code, kabkota: r.name, est_dpt: r.dpt })))}>⬇ CSV</button></div>
        <Table>
          <thead><tr><th>Kode</th><th>Kab/Kota</th><th>Est. DPT</th><th>Status</th></tr></thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}><td>{r.code}</td><td>{r.name}</td><td>{fmt(r.dpt)}</td><td><span className="badge b-gold">ESTIMASI</span></td></tr>
            ))}
          </tbody>
        </Table>
      </div>
    </>
  );
}
