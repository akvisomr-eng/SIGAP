import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Kpi, Table, StatusBadge, Modal, Field, notify } from '../components/ui.jsx';
import { useTable } from '../lib/useTable.js';
import { demoMode } from '../lib/supabase.js';
import { getAiConfig, callLLM, AI_PROVIDERS } from '../lib/llm.js';
import { AGENTS, runAllAgents, generateDailyBrief, askAI, recommendForIncident } from '../lib/ai/agents.js';
import { INCIDENTS, KABKOTA, fmt } from '../lib/demoData.js';

const CONTEXT = 'PPP Jatim 2029: 38 kab/kota (6 terisi: Bangkalan, Sampang, Pamekasan, Sumenep, Jember, Mojokerto); target DPRD kab/kota 45 kursi Σ622.844 gap +116.134; DPR RI 3 REBUT Σ797.596 gap +119.369 (butuh PT); DPRD Provinsi 7 inti Σ979.960; serapan ±21% (10 Des 2026); DPT resmi belum terbit; Madura 28 kursi lengkap; 31 DPC belum terverifikasi.';
const SEV_CLS = { crit: 'crit', warn: 'warn', ok: 'ok', info: 'info' };
const SEV_LBL = { crit: 'KRITIS', warn: 'WASPADA', ok: 'SEHAT', info: 'INFO' };

const INCIDENT_CATEGORIES = [
  ['money_politics', 'Money politics / amplop'],
  ['intimidasi_saksi', 'Intimidasi saksi/KPPS'],
  ['kampanye_hitam', 'Kampanye hitam / hoaks'],
  ['sara', 'SARA'],
  ['perusakan_apk', 'Perusakan APK'],
  ['dokumen_c1_tidak_cocok', 'C1 / Plano tidak cocok'],
  ['penggelembungan_suara', 'Penggelembungan suara'],
  ['netralitas_asn', 'Netralitas ASN/pejabat'],
  ['netralitas_kades', 'Netralitas kades/perangkat'],
  ['kotak_suara_rusak', 'Kotak suara rusak'],
  ['logistik_kurang', 'Logistik kurang'],
  ['lainnya', 'Lainnya'],
];

export default function AIWarRoom() {
  const [tab, setTab] = useState('warroom');
  const { rows: incidents, insert, update, error: incidentsError } = useTable('incident', INCIDENTS, { schema: 'ops', limit: 200 });
  const [allFindings, setAllFindings] = useState(null);
  const [openAgent, setOpenAgent] = useState(null);
  const [chat, setChat] = useState([{ who: 'ai', text: 'Assalamu’alaikum! Saya Analisator SIGAP. Tanya apa saja — target 2029, Madura, serapan, C1, saksi, Bawaslu, money politics, DPT, kampanye. Contoh: “apa yang harus dilakukan kalau ada money politics?”' }]);
  const [q, setQ] = useState('');
  const [thinking, setThinking] = useState(false);
  const [form, setForm] = useState({ reported_by_name: '', regency_id: 3526, village: '', category: 'money_politics', severity: 'tinggi', description: '' });
  const [advPreview, setAdvPreview] = useState(null);
  const llmOn = Boolean(getAiConfig().apiKey);

  useEffect(() => { setAllFindings(runAllAgents(incidents)); }, [incidents]);
  const brief = useMemo(() => (allFindings ? generateDailyBrief(allFindings) : []), [allFindings]);
  const critCount = (allFindings || []).flatMap((x) => x.findings).filter((x) => x.severity === 'crit').length;
  const warnCount = (allFindings || []).flatMap((x) => x.findings).filter((x) => x.severity === 'warn').length;

  const previewAdvice = () => setAdvPreview(recommendForIncident(form));

  const submitIncident = async (e) => {
    e.preventDefault();
    if (!form.description.trim() || !form.reported_by_name.trim()) return;
    const advice = recommendForIncident(form);
    const payload = { ...form, ai_brief: advice.headline + ' — SLA ' + advice.sla, status: 'baru' };
    const { error } = await insert(payload);
    if (error) { notify('Gagal simpan: ' + (error.message || error), 'error'); return; }
    notify('Insiden tercatat + analisis Analisator terlampir');
    setForm({ reported_by_name: '', regency_id: 3526, village: '', category: 'money_politics', severity: 'tinggi', description: '' });
    setAdvPreview(null);
  };

  const sendChat = async (e) => {
    e?.preventDefault();
    const question = q.trim(); if (!question || thinking) return;
    setChat((c) => [...c, { who: 'user', text: question }]); setQ(''); setThinking(true);
    let answer;
    try {
      if (llmOn) answer = await callLLM(question, CONTEXT);
      else answer = askAI(question);
    } catch (err) {
      answer = askAI(question) + '\n\n(Catatan: LLM gagal — ' + err.message + '; jawaban di atas memakai mesin aturan lokal.)';
    }
    setChat((c) => [...c, { who: 'ai', text: answer }]); setThinking(false);
  };

  const regencyName = (id) => KABKOTA.find((k) => k.id === Number(id))?.name || `Kode ${id}`;

  return (
    <>
      <div className="alert info"><b>War Room Analisator</b> — multi-agent AI lokal (gratis, tanpa API key): 7 analis bekerja di perangkat Anda menganalisis data SIGAP. {llmOn ? <><b>Mode hybrid aktif</b> — pertanyaan chat juga dijawab LLM via key Anda (biaya ditanggung key Anda).</> : <>Tambah API key opsional di <Link to="/pengaturan">Pengaturan → Kecerdasan Buatan</Link> untuk jawaban LLM.</>}</div>

      <div className="kpis">
        <Kpi label="Temuan KRITIS (semua agen)" value={critCount} tone="red" />
        <Kpi label="Temuan WASPADA" value={warnCount} tone="gold" />
        <Kpi label="Agen aktif" value={AGENTS.length} tone="blue" />
        <Kpi label="Insiden terbuka" value={incidents.filter((i) => !['selesai', 'ditolak'].includes(i.status)).length} tone="gold" />
      </div>

      <div className="tabs">
        {[['warroom', '🧭 War Room (ringkas)'], ['agen', '🤖 Analisator per Agen'], ['insiden', '🚨 Lapor Insiden & Rapid SOP'], ['chat', '💬 Tanya Analisator']].map(([k, l]) => (
          <button key={k} className={'tab' + (tab === k ? ' active' : '')} onClick={() => setTab(k)}>{l}</button>
        ))}
        <button className="btn secondary small" style={{ marginLeft: 'auto' }} onClick={() => setAllFindings(runAllAgents(incidents))}>↻ Jalankan ulang semua agen</button>
      </div>

      {tab === 'warroom' && (
        <>
          <div className="panel">
            <h2>Prioritas hari ini (otomatis dari semua agen)</h2>
            {brief.length === 0 && <p className="mut">Tidak ada temuan kritis/waspada. Pertahankan!</p>}
            {brief.map((b, i) => (
              <div key={i} className={'finding ' + SEV_CLS[b.severity]}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{b.severity === 'crit' ? '🔴' : '🟡'} {b.title}</b><span className="mut small">{b.agent}</span></div>
                <div className="mut small" style={{ marginTop: 4 }}>{b.evidence}</div>
                <div style={{ marginTop: 4 }}>➤ {b.recommendation}</div>
              </div>
            ))}
          </div>
          <div className="panel">
            <h2>Status kesehatan pemenangan</h2>
            <Table>
              <thead><tr><th>Dimensi</th><th>Status</th><th>Catatan singkat</th></tr></thead>
              <tbody>
                <tr><td>Target kursi 2029</td><td><StatusBadge status="warn" /></td><td>45 kursi kab/kota (6/38 wilayah terisi data); DPR RI butuh lolos PT</td></tr>
                <tr><td>Serapan anggaran</td><td><StatusBadge status="crit" /></td><td>±21% per 10 Des 2026 — perlu reprio massif</td></tr>
                <tr><td>Struktur organisasi</td><td><StatusBadge status="warn" /></td><td>31 DPC + ratusan PAC belum terverifikasi</td></tr>
                <tr><td>Hari-H readiness</td><td><StatusBadge status="info" /></td><td>TPS real-time siap; latihan saksi belum massal</td></tr>
                <tr><td>Audiens & medsos</td><td><StatusBadge status="info" /></td><td>Mesin konten aktif; perlu perluasan segmen</td></tr>
              </tbody>
            </Table>
          </div>
        </>
      )}

      {tab === 'agen' && (
        <div className="grid2">
          {(allFindings || []).map(({ agent, findings }) => (
            <div key={agent.id} className="agent-card">
              <div className="agent-head"><b>{agent.icon} {agent.name}</b><span className="mut small">{findings.filter((f) => f.severity === 'crit').length}🔴 {findings.filter((f) => f.severity === 'warn').length}🟡</span></div>
              <p className="mut small" style={{ margin: '6px 0' }}>{agent.desc}</p>
              <button className="btn secondary small" onClick={() => setOpenAgent(openAgent === agent.id ? null : agent.id)}>{openAgent === agent.id ? 'Sembunyikan' : `Tampilkan ${findings.length} temuan`}</button>
              {openAgent === agent.id && findings.map((f2, j) => (
                <div key={j} className={'finding ' + SEV_CLS[f2.severity]} style={{ marginTop: 8 }}>
                  <b style={{ fontSize: 11, color: f2.severity === 'crit' ? 'var(--red)' : f2.severity === 'warn' ? 'var(--gold)' : 'var(--text)' }}>{SEV_LBL[f2.severity]} — {f2.title}</b>
                  <div className="mut small" style={{ marginTop: 3 }}>{f2.evidence}</div>
                  <div style={{ marginTop: 3 }}>➤ {f2.recommendation}</div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {tab === 'insiden' && (
        <>
          <div className="grid2">
            <div className="panel">
              <h2>Form laporan insiden (tim sukses → DPW)</h2>
              <form className="form-grid" onSubmit={submitIncident}>
                <Field label="Nama pelapor (saksi/kader)"><input value={form.reported_by_name} onChange={(e) => setForm({ ...form, reported_by_name: e.target.value })} placeholder="mis. Lukman Hakim" required /></Field>
                <Field label="Kab/Kota">
                  <select value={form.regency_id} onChange={(e) => setForm({ ...form, regency_id: Number(e.target.value) })}>
                    {KABKOTA.map((k) => <option key={k.code} value={k.id}>{k.name}</option>)}
                  </select>
                </Field>
                <Field label="Desa / lokasi kejadian"><input value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} placeholder="mis. Camplong, depan posyandu" /></Field>
                <Field label="Kategori">
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {INCIDENT_CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </Field>
                <Field label="Tingkat keparahan">
                  <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                    <option value="info">info</option><option value="sedang">sedang</option><option value="tinggi">tinggi</option><option value="kritis">kritis</option>
                  </select>
                </Field>
                <Field label="Uraian kejadian" span2><textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Apa yang terjadi, siapa, kapan, bukti apa yang diamankan…" required /></Field>
              </form>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <button className="btn secondary" onClick={previewAdvice}>⚡ Analisis Analisator (lihat SOP)</button>
                <button className="btn" onClick={submitIncident}>Simpan Laporan + Lampirkan Analisis</button>
              </div>
              {advPreview && (
                <div className="agent-card" style={{ marginTop: 12, borderColor: 'var(--gold)' }}>
                  <b style={{ color: 'var(--gold)' }}>🚨 {advPreview.headline}</b>
                  <p className="small" style={{ margin: '6px 0' }}>SLA respons: <b>{advPreview.sla}</b> • Dasar: {advPreview.law}</p>
                  <div className="small"><b>Langkah ≤ 30 menit:</b><ul className="reg-list aksi">{advPreview.immediate.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
                  <div className="small"><b>Dalam 2 jam:</b><ul className="reg-list aksi">{advPreview.after_2h.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
                  <div className="small"><b>Dalam 24 jam:</b><ul className="reg-list aksi">{advPreview.after_24h.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
                  <div className="small"><b>Pasal/rujukan:</b> {advPreview.regulationEntries.map((r) => <div key={r.id}>• {r.id} — {r.title}</div>)}</div>
                </div>
              )}
            </div>
            <div className="panel">
              <h2>Riwayat insiden & tindak lanjut</h2>
              {incidentsError && <div className="alert">⚠️ {incidentsError}</div>}
              <Table>
                <thead><tr><th>Waktu</th><th>Kategori</th><th>Lokasi</th><th>Sev</th><th>Status</th><th>Analisis AI</th><th>Aksi</th></tr></thead>
                <tbody>
                  {incidents.map((i) => (
                    <tr key={i.id}>
                      <td className="small">{new Date(i.created_at || Date.now()).toLocaleString('id-ID')}</td>
                      <td className="small">{i.category}</td>
                      <td className="small">{i.village || regencyName(i.regency_id)}</td>
                      <td><StatusBadge status={i.severity} /></td>
                      <td>
                        <select value={i.status} onChange={(e) => update(i.id, { status: e.target.value, ...(e.target.value === 'selesai' ? { resolved_at: new Date().toISOString() } : {}) })} style={{ padding: '4px 6px', fontSize: 11 }}>
                          <option value="baru">baru</option><option value="ditangani">ditangani</option><option value="eskalasi_bawaslu">eskalasi_bawaslu</option><option value="selesai">selesai</option><option value="ditolak">ditolak</option>
                        </select>
                      </td>
                      <td className="small mut" style={{ maxWidth: 220 }}>{i.ai_brief || '—'}</td>
                      <td><button className="btn small" onClick={() => setAdvPreview(recommendForIncident(i))}>SOP</button></td>
                    </tr>
                  ))}
                  {incidents.length === 0 && <tr><td colSpan="7" className="mut">Belum ada laporan.</td></tr>}
                </tbody>
              </Table>
            </div>
          </div>
        </>
      )}

      {tab === 'chat' && (
        <div className="panel">
          <h2>Tanya Analisator {llmOn ? '(mode hybrid: LLM + mesin aturan)' : '(mesin aturan lokal — gratis)'}</h2>
          <div className="chat-log">
            {chat.map((m, i) => (
              <div key={i} className={'chat-bubble ' + m.who}><div className="who">{m.who === 'ai' ? 'Analisator SIGAP' : 'Anda'}</div>{m.text}</div>
            ))}
            {thinking && <div className="chat-bubble ai"><div className="who">Analisator SIGAP</div>Berpikir…</div>}
          </div>
          <form onSubmit={sendChat} style={{ display: 'flex', gap: 8 }}>
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="mis. ‘apa yang harus dilakukan kalau ada money politics?’" style={{ flex: 1 }} />
            <button className="btn" type="submit" disabled={thinking}>Kirim</button>
          </form>
          <p className="mut small" style={{ marginTop: 8 }}>{llmOn ? 'Jawaban via LLM (key Anda) dengan konteks data SIGAP. Isi key di Pengaturan → Kecerdasan Buatan.' : 'Mode gratis: jawaban dari rules engine SIGAP. Isi API key (opsional) di Pengaturan untuk kecerdasan LLM penuh — tetap bisa tanpa biaya bila tidak diisi.'}</p>
        </div>
      )}
    </>
  );
}
