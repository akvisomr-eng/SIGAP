import React, { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Kpi, Table, StatusBadge, downloadCSV, Modal, Field, notify } from '../components/ui.jsx';
import AiAssistCard, { EscalationPanel } from '../components/AiAssistCard.jsx';
import { useTable } from '../lib/useTable.js';
import { INCIDENTS } from '../lib/demoData.js';
import { kabToken } from '../lib/scope.js';

// Insiden wilayah — laporan lapangan (kritik/sengketa/pelanggaran) + SOP eskalasi
export default function DpcInsiden() {
  const { kab } = useOutletContext();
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
    const { error } = await insert({ ...form, village: form.village.trim() || '—', regency_id: kab.id, status: 'baru', reported_by_name: `DPC ${kabToken(kab)}`, created_at: new Date().toISOString() });
    if (error) { notify('Gagal menyimpan: ' + (error.message || error), 'error'); return; }
    notify('Insiden tercatat — eskalasi sesuai SOP ≤2 jam jika tinggi/kritis');
    setForm({ village: '', category: 'money_politics', severity: 'sedang', description: '' });
    setShowForm(false);
  };

  return (
    <>
      <div className="kpis">
        <Kpi label="Tinggi/Kritis" value={kritis.length} tone={kritis.length ? 'red' : 'good'} />
        <Kpi label="Belum selesai" value={terbuka.length} tone={terbuka.length ? 'gold' : 'good'} />
        <Kpi label="Total terlapor" value={wilayah.length} />
      </div>

      <div className="alert info">SOP ringkas: <b>amankan bukti → 2 saksi netral → lapor Bawaslu setempat ≤2 jam (tinggi/kritis) → eskalasi DPW → pantau sampai BA/putusan.</b> Jangan konfrontasi massa. APK dirusak → foto + Polsek. Money politics → tangkap tangan BAWASlU, bukan warga.</div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Insiden — {kab.name}</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={() => setShowForm(true)}>+ Lapor Insiden</button>
            <button className="btn secondary" onClick={() => downloadCSV(`insiden_${kab.id}.csv`, wilayah)}>⬇ CSV</button>
          </div>
        </div>
        <Table>
          <thead><tr><th>Waktu</th><th>Desa/Kec.</th><th>Kategori</th><th>Severity</th><th>Deskripsi</th><th>Status</th><th></th><th>🤖 AI</th></tr></thead>
          <tbody>
            {wilayah.map((i) => (
              <tr key={i.id}>
                <td className="small">{String(i.created_at || '').slice(0, 16).replace('T', ' ')}</td>
                <td>{i.village}</td>
                <td className="small">{String(i.category).replace(/_/g, ' ')}</td>
                <td><StatusBadge status={i.severity} /></td>
                <td className="small" style={{ maxWidth: 260 }}>{i.description}</td>
                <td><StatusBadge status={i.status} /></td>
                <td>{!['ditangani', 'ditolak_laporan'].includes(i.status) && <button className="btn secondary small" onClick={() => update(i.id, { status: 'ditangani' })}>Tandai Ditangani</button>}</td>
                <td><button className="btn secondary small" onClick={() => setAiFor(i)}>🧠 Analisis</button></td>
              </tr>
            ))}
            {wilayah.length === 0 && <tr><td colSpan="8" className="mut">Tidak ada insiden tercatat untuk {kab.name}. Tetap waspada hari-H.</td></tr>}
          </tbody>
        </Table>
      </div>

      <EscalationPanel toLevels={['dpc']} title="Eskalasi masuk ke DPC (dari PAC / Relawan / AI)" />

      {aiFor && (
        <Modal title="🧠 Analisis AI — Insiden" onClose={() => setAiFor(null)} wide footer={<button className="btn" onClick={() => setAiFor(null)}>Tutup</button>}>
          <AiAssistCard kind="incident" incident={aiFor} />
        </Modal>
      )}

      {showForm && (
        <Modal title="Lapor Insiden Wilayah" onClose={() => setShowForm(false)}
          footer={<><button className="btn secondary" onClick={() => setShowForm(false)}>Batal</button><button className="btn" onClick={submit}>Kirim Laporan</button></>}>
          <form onSubmit={submit}>
            <div className="form-grid">
              <Field label="Desa/Kecamatan"><input value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} placeholder="mis. Mojosari" /></Field>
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
