import React, { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Kpi, Table, StatusBadge, downloadCSV, Modal, Field, notify } from '../components/ui.jsx';
import AiAssistCard, { EscalationPanel } from '../components/AiAssistCard.jsx';
import { useTable } from '../lib/useTable.js';
import { INCIDENTS } from '../lib/demoData.js';
import { kabToken } from '../lib/scope.js';

// Insiden & SOP dari jenjang PAC — lapor ke DPC/DPO, jangan konfrontasi
export default function PacInsiden() {
  const { kab, kecamatan } = useOutletContext();
  const { rows, insert, update } = useTable('incident', INCIDENTS, { schema: 'ops', limit: 500 });
  const wilayah = useMemo(() => (rows || []).filter((i) => Number(i.regency_id) === kab.id), [rows, kab.id]);
  const [showForm, setShowForm] = useState(false);
  const [aiFor, setAiFor] = useState(null);
  const [form, setForm] = useState({ village: '', category: 'money_politics', severity: 'sedang', description: '' });

  const kritis = wilayah.filter((i) => ['kritis', 'tinggi'].includes(i.severity));
  const terbuka = wilayah.filter((i) => !['ditangani', 'ditolak_laporan'].includes(i.status));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.description.trim()) { notify('Deskripsi wajib', 'error'); return; }
    const { error } = await insert({ ...form, village: form.village.trim() || kecamatan, regency_id: kab.id, status: 'baru', reported_by_name: `PAC ${kecamatan}`, created_at: new Date().toISOString() });
    if (error) { notify('Gagal menyimpan: ' + (error.message || error), 'error'); return; }
    notify('Insiden tercatat — diteruskan ke DPC & DPO');
    setForm({ village: '', category: 'money_politics', severity: 'sedang', description: '' });
    setShowForm(false);
  };

  return (
    <>
      <div className="panel" style={{ borderColor: '#7f1d1d', background: 'linear-gradient(180deg, rgba(127,29,29,.22), transparent)' }}>
        <h2 style={{ margin: 0, color: '#fca5a5', border: 0, padding: 0 }}>🚨 SOP Insiden PAC</h2>
        <ol style={{ margin: '8px 0 0', paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li><b>Amankan bukti</b> (foto/video/2 saksi netral) — <u>jangan konfrontasi</u> pelaku.</li>
          <li><b>Laporkan ≤ 30 menit</b> lewat form ini / tombol darurat di aplikasi Relawan → masuk ke DPC &amp; DPO.</li>
          <li><b>Eskalasi berjenjang:</b> PAC → DPC → DPW → Bawaslu/Kesbangpol untuk tinggi/kritis (≤2 jam).</li>
          <li><b>Jangan publikasikan</b> tuduhan belum terverifikasi — risiko delik aduan.</li>
        </ol>
      </div>
      <div className="kpis">
        <Kpi label="Tinggi/Kritis" value={kritis.length} tone={kritis.length ? 'red' : 'good'} />
        <Kpi label="Belum selesai" value={terbuka.length} tone={terbuka.length ? 'gold' : 'good'} />
        <Kpi label="Total terlapor" value={wilayah.length} />
      </div>
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Insiden wilayah — {kecamatan}, {kabToken(kab)}</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn danger" onClick={() => setShowForm(true)}>+ Lapor Insiden</button>
            <button className="btn secondary" onClick={() => downloadCSV(`insiden_pac_${kecamatan}.csv`, wilayah)}>⬇ CSV</button>
          </div>
        </div>
        <Table>
          <thead><tr><th>Waktu</th><th>Desa/Kec.</th><th>Kategori</th><th>Severity</th><th>Deskripsi</th><th>Status</th><th></th><th>🧠 AI</th></tr></thead>
          <tbody>
            {wilayah.map((i) => (
              <tr key={i.id}>
                <td className="small">{String(i.created_at || '').slice(0, 16).replace('T', ' ')}</td>
                <td>{i.village}</td>
                <td className="small">{String(i.category).replace(/_/g, ' ')}</td>
                <td><StatusBadge status={i.severity} /></td>
                <td className="small" style={{ maxWidth: 260 }}>{i.description}</td>
                <td><StatusBadge status={i.status} /></td>
                <td>{!['ditangani', 'ditolak_laporan'].includes(i.status) && <button className="btn secondary small" onClick={() => update(i.id, { status: 'ditangani' })}>Tandai</button>}</td>
                <td><button className="btn secondary small" onClick={() => setAiFor(i)}>🧠 Analisis</button></td>
              </tr>
            ))}
            {wilayah.length === 0 && <tr><td colSpan="8" className="mut">Tidak ada insiden tercatat di {kecamatan}. Tetap waspada pada hari-H.</td></tr>}
          </tbody>
        </Table>
      </div>

      <EscalationPanel toLevels={['pac']} title="Eskalasi masuk ke PAC (dari Saksi/Relawan / AI)" />

      {aiFor && (
        <Modal title="🧠 Analisis AI — Insiden" onClose={() => setAiFor(null)} wide footer={<button className="btn" onClick={() => setAiFor(null)}>Tutup</button>}>
          <AiAssistCard kind="incident" incident={aiFor} />
        </Modal>
      )}

      {showForm && (
        <Modal title="Lapor Insiden — PAC" onClose={() => setShowForm(false)}
          footer={<><button className="btn secondary" onClick={() => setShowForm(false)}>Batal</button><button className="btn danger" onClick={submit}>Kirim Laporan</button></>}>
          <form onSubmit={submit}>
            <div className="form-grid">
              <Field label="Desa/Kelurahan"><input value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} placeholder={kecamatan} /></Field>
              <Field label="Severity"><select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>{['info', 'sedang', 'tinggi', 'kritis'].map((s) => <option key={s} value={s}>{s}</option>)}</select></Field>
            </div>
            <Field label="Kategori"><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['money_politics', 'intimidasi_saksi', 'kampanye_hitam', 'sara', 'perusakan_apk', 'dokumen_c1_tidak_cocok', 'penggelembungan_suara', 'netralitas_asn', 'netralitas_kades', 'logistik_kurang', 'kotak_suara_rusak', 'lainnya'].map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}</select></Field>
            <Field label="Deskripsi kejadian"><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="apa, siapa, kapan, di mana, bukti…" required style={{ minHeight: 90 }} /></Field>
            <button type="submit" style={{ display: 'none' }} />
          </form>
        </Modal>
      )}
    </>
  );
}
