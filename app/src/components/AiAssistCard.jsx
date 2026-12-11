// AiAssistCard.jsx — kartu AI yang ditanamkan di semua dashboard & SIGAP Relawan.
// Local-first (gratis, offline-ready): aturan UU/PKPU + heuristik; keputusan akhir SELALU manusia.
// Bila butuh keputusan jenjang lebih tinggi → AI memantik tombol eskalasi satu ketuk.
import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Field, notify } from './ui.jsx';
import { demoMode } from '../lib/supabase.js';
import { analyzeIncident, analyzeProposal, digestLines, levelLabel, findSimilarCases } from '../lib/aiEngine.js';
import { createEscalation, listEscalations, updateEscalation, loadKnowledge, addKnowledge } from '../lib/assist.js';

const pct = (n) => `${Math.round(n)}%`;
const Bar = ({ label, nilai, catatan }) => (
  <div style={{ marginBottom: 8 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
      <span className="mut">{label}</span><b>{Math.round(nilai)}<small className="mut">/100</small></b>
    </div>
    <div className="rel-progress" style={{ height: 8 }}><div style={{ width: `${nilai}%`, background: nilai >= 70 ? '#22c55e' : nilai >= 45 ? '#f59e0b' : '#ef4444' }} /></div>
    {catatan && <div className="mut" style={{ fontSize: 10, marginTop: 2 }}>{catatan}</div>}
  </div>
);

const NEXT_LEVEL = { pac: 'dpc', dpc: 'dpw', dpw: 'bawaslu', bawaslu: 'bawaslu' };
const SEV_COLOR = { info: '#38bdf8', sedang: '#f59e0b', tinggi: '#fb923c', kritis: '#ef4444' };

function KnowledgeAdd({ defaultTitle, defaultContent, defaultCategory, source, onDone }) {
  const [title, setTitle] = useState(defaultTitle || '');
  const [content, setContent] = useState(defaultContent || '');
  const [saving, setSaving] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (title.trim().length < 3 || content.trim().length < 10) { notify('Judul ≥3 & isi ≥10 karakter', 'error'); return; }
    setSaving(true);
    const { error } = await addKnowledge({ title: title.trim(), content: content.trim(), category: defaultCategory || 'umum', source: source || 'skenario_lapangan', tags: [defaultCategory || 'umum'] });
    setSaving(false);
    if (error) { notify('Gagal simpan: ' + (error.message || error), 'error'); return; }
    notify('Tersimpan ke pengetahuan AI organisasi ✓ — analisis berikutnya ikut belajar');
    onDone?.();
  };
  return (
    <form onSubmit={submit} style={{ display: 'grid', gap: 8, marginTop: 8 }}>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Judul kasus (mis. 'Amplop di sela pengajian RT 02')" aria-label="Judul kasus" />
      <textarea rows="2" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Apa yang terjadi, siapa, di mana, apa yang berhasil/gagal, hukumnya apa…" aria-label="Isi pelajaran" />
      <button type="submit" className="btn secondary small" disabled={saving}>{saving ? 'Menyimpan…' : '+ Simpan sebagai pengetahuan AI'}</button>
    </form>
  );
}

export default function AiAssistCard(props) {
  const { kind } = props;
  if (kind === 'digest') return <Digest {...props} />;
  if (kind === 'incident') return <IncidentAnalysis {...props} />;
  if (kind === 'proposal') return <ProposalAnalysis {...props} />;
  return null;
}

function useKnowledge() {
  const [items, setItems] = useState([]);
  useEffect(() => { let on = true; loadKnowledge().then((rows) => { if (on) setItems(rows || []); }).catch(() => {}); return () => { on = false; }; }, []);
  return items;
}

function Digest({ signals = {} }) {
  const lines = digestLines(signals);
  return (
    <div className="panel" style={{ borderColor: '#7c3aed' }}>
      <h2 style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>🧠 AI Menyarankan <span className="mut small">lokal · gratis · human-gate</span></h2>
      <ul className="rel-mini" style={{ margin: 0, paddingLeft: 18 }}>
        {lines.map((l, i) => <li key={i}>{l}</li>)}
      </ul>
      <p className="mut small" style={{ marginTop: 8 }}>Analisis otomatis dari kondisi data dashboard. Bukan keputusan — dibahas &amp; diputuskan berjenjang (PAC→DPC→DPW).</p>
    </div>
  );
}

function IncidentAnalysis({ incident, onEscalated }) {
  const knowledge = useKnowledge();
  const [showAdd, setShowAdd] = useState(false);
  const [escDone, setEscDone] = useState(null);
  const [escBusy, setEscBusy] = useState(false);
  const result = useMemo(() => analyzeIncident(incident || {}, knowledge), [incident, knowledge]);
  if (!incident) return null;

  const escalate = async () => {
    setEscBusy(true);
    const { error } = await createEscalation({
      title: `[AI] ${result.label} — ${String(incident.description || '').slice(0, 120)}`,
      detail: `${incident.description || ''}\n\nGPS: ${incident.gps ? `${incident.gps.lat},${incident.gps.lng}` : '—'} • Sumber: relawan/insiden • Analisis: ${result.agentNama} (confidence ${result.confidence}%)`,
      category: incident.category || 'lainnya', severity: result.severity,
      from_level: 'pac', to_level: result.eskalasi.ke, from_unit: incident.wilayah || null,
      ref_type: 'incident', ref_id: incident.id ?? null, ai_generated: true, ai_rationale: result.ringkasan,
    });
    setEscBusy(false);
    if (error) { notify('Gagal eskalasi: ' + (error.message || error), 'error'); return; }
    setEscDone(result.eskalasi.ke);
    notify(`Eskalasi terkirim ke ${levelLabel(result.eskalasi.ke)} ✓`);
    onEscalated?.();
  };

  return (
    <div className="alert info" style={{ borderColor: '#7c3aed' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <b>🧠 AI — {result.agentNama}</b>
        <span className="small mut">keyakinan {result.confidence}%{demoMode ? ' • mode demo' : ''}</span>
      </div>
      <p style={{ margin: '6px 0' }}><b>{result.label}.</b> {result.ringkasan}</p>
      <ol className="rel-mini" style={{ margin: '4px 0 8px' }}>{result.rekomendasi.map((r, i) => <li key={i}>{r}</li>)}</ol>
      <div className="small"><b>Regulasi:</b> {result.regulasi.join(' • ')}</div>
      {result.similar.length > 0 && <div className="mut small" style={{ marginTop: 4 }}>Skenario serupa tercatat: {result.similar.map((s) => `${s.title} (${pct(s.score * 100)})`).join(' • ')}</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
        {result.eskalasi.perlu && !escDone && (
          <button className="btn small" style={{ background: '#ef4444', color: '#fff' }} disabled={escBusy} onClick={escalate}>{escBusy ? 'Meneruskan…' : `🚨 AI: Teruskan ke ${levelLabel(result.eskalasi.ke)} sekarang`}</button>
        )}
        {escDone && <span className="badge b-green">✓ Eskalasi tercatat → {levelLabel(escDone)} (menunggu aksi jenjang atas)</span>}
        <button className="btn secondary small" onClick={() => setShowAdd((v) => !v)}>+ Jadikan pelajaran AI</button>
      </div>
      {showAdd && <KnowledgeAdd defaultTitle={`${result.label}: `} defaultContent={String(incident.description || '')} defaultCategory={incident.category || 'umum'} source="analisis_insiden" onDone={() => setShowAdd(false)} />}
    </div>
  );
}

function ProposalAnalysis({ proposal, onSetPriority, onEscalated }) {
  const knowledge = useKnowledge();
  const [showAdd, setShowAdd] = useState(false);
  const [escDone, setEscDone] = useState(null);
  const [escBusy, setEscBusy] = useState(false);
  const result = useMemo(() => analyzeProposal(proposal || {}, knowledge), [proposal, knowledge]);
  if (!proposal) return null;
  const pColor = result.kelompok === 'P1' ? '#22c55e' : result.kelompok === 'P2' ? '#f59e0b' : '#ef4444';

  const setPriority = () => { onSetPriority?.(result.kelompok, result.solusiTengah, result.total); notify(`Prioritas ${result.kelompok} diterapkan (catatan AI disimpan pada usulan)`); };
  const escalate = async () => {
    setEscBusy(true);
    const { error } = await createEscalation({
      title: `[AI] Keputusan dibutuhkan — ${String(proposal.title || '').slice(0, 120)}`,
      detail: `Usulan ${proposal.code || ''} (${proposal.proposed_by_unit || 'unit?'}). Skor AI total ${result.total}/100 • kelompok ${result.kelompok}.\nAspek: ${Object.entries(result.aspek).map(([k, v]) => `${k} ${v.nilai}`).join(', ')}\nSolusi tengah AI: ${result.solusiTengah}`,
      category: 'program_usulan', severity: 'sedang', from_level: 'dpc', to_level: 'dpw',
      from_unit: proposal.proposed_by_unit || null, ref_type: 'usulan', ref_id: proposal.id ?? proposal.code ?? null,
      ai_generated: true, ai_rationale: result.kelompokAlasan,
    });
    setEscBusy(false);
    if (error) { notify('Gagal eskalasi: ' + (error.message || error), 'error'); return; }
    setEscDone('dpw');
    notify('Eskalasi terkirim ke DPW ✓');
    onEscalated?.();
  };

  return (
    <div className="alert info" style={{ borderColor: '#7c3aed' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <b>🧠 AI — {result.agentNama}</b>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><b style={{ fontSize: 18 }}>{result.total}</b><small className="mut">/100</small><span className="badge" style={{ background: pColor, color: '#052e1b' }}>Kelompok {result.kelompok}</span></span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginTop: 8 }}>
        <Bar label="Urgensi" nilai={result.aspek.urgensi.nilai} catatan={result.aspek.urgensi.catatan} />
        <Bar label="Capaian / dampak" nilai={result.aspek.capaian.nilai} catatan={result.aspek.capaian.catatan} />
        <Bar label="Keterjangkauan" nilai={result.aspek.keterjangkauan.nilai} catatan={result.aspek.keterjangkauan.catatan} />
        <Bar label="Serapan anggaran" nilai={result.aspek.serapan.nilai} catatan={result.aspek.serapan.catatan} />
        <Bar label="Keselarasan partai–pemerintah" nilai={result.aspek.keselarasan.nilai} catatan={result.aspek.keselarasan.catatan} />
      </div>
      <div style={{ background: 'rgba(124,58,237,0.12)', border: '1px dashed #a78bfa', borderRadius: 10, padding: '8px 10px', marginTop: 8, fontSize: 12 }}>
        <b>Solusi tengah (draf AI):</b> {result.solusiTengah}
      </div>
      <div className="mut small" style={{ marginTop: 6 }}>{result.kelompokAlasan}{result.similar.length > 0 && <> • Kasus serupa: {result.similar.map((s) => s.title).join(', ')}</>}</div>
      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
        {onSetPriority && <button className="btn small" onClick={setPriority}>✓ Terapkan prioritas {result.kelompok}</button>}
        {result.kelompok !== 'P1' && !escDone && <button className="btn secondary small" disabled={escBusy} onClick={escalate}>{escBusy ? 'Meneruskan…' : '↑ AI: Minta keputusan DPW'}</button>}
        {escDone && <span className="badge b-green">✓ Eskalasi ke DPW tercatat</span>}
        <button className="btn secondary small" onClick={() => setShowAdd((v) => !v)}>+ Jadikan pelajaran AI</button>
      </div>
      {showAdd && <KnowledgeAdd defaultTitle={`Usulan ${proposal.title || ''}: `} defaultContent={`${proposal.narrative || ''}\nSkor AI: ${result.total}/100 (${result.kelompok}). Solusi tengah: ${result.solusiTengah}`} defaultCategory="program_usulan" source="analisis_usulan" onDone={() => setShowAdd(false)} />}
    </div>
  );
}

// ---------- Panel eskalasi berjenjang (dipakai DPC/PAC/Provinsi) ----------
export function EscalationPanel({ title = 'Eskalasi & Keputusan Berjenjang', toLevels = ['dpc'], limit = 20 }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = async () => { setLoading(true); setRows(await listEscalations({ toLevels, limit })); setLoading(false); };
  useEffect(() => { load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(toLevels)]);
  const act = async (row, patch, msg) => { const { error } = await updateEscalation(row.id, patch); if (error) notify('Gagal: ' + (error.message || error), 'error'); else { notify(msg); load(); } };

  return (
    <div className="panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <h2 style={{ margin: 0, border: 0, padding: 0 }}>🚨 {title} ({rows.length})</h2>
        <button className="btn secondary small" onClick={load}>↻ Muat ulang</button>
      </div>
      {loading && <p className="mut small">Memuat…</p>}
      {!loading && rows.length === 0 && <p className="mut small">Belum ada eskalasi masuk. AI akan memantik eskalasi otomatis saat analisis menemukan masalah yang butuh keputusan jenjang lebih tinggi.</p>}
      <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
        {rows.map((r) => (
          <div key={r.id} className="rel-queue-item" style={{ borderLeft: `4px solid ${SEV_COLOR[r.severity] || '#f59e0b'}` }}>
            <div className="rel-queue-head">
              <b>{r.ai_generated ? '🧠 ' : ''}{r.title}</b>
              <span className={'rel-status ' + (r.status === 'selesai' ? 'ok' : 'wait')}>{String(r.status).toUpperCase()}</span>
            </div>
            <div className="rel-queue-body small" style={{ whiteSpace: 'pre-wrap' }}>{r.detail}</div>
            <div className="rel-queue-foot">
              <small>{r.from_unit || r.from_level?.toUpperCase()} → {String(r.to_level).toUpperCase()} • {new Date(r.created_at).toLocaleString('id-ID')}{r.ai_rationale ? ` • AI: ${r.ai_rationale.slice(0, 90)}…` : ''}</small>
              <span style={{ display: 'inline-flex', gap: 6 }}>
                {r.status === 'baru' && <button className="btn secondary small" onClick={() => act(r, { status: 'diproses' }, 'Ditandai DIPROSES')}>Proses</button>}
                {r.to_level !== 'bawaslu' && r.status !== 'selesai' && <button className="btn secondary small" onClick={() => act(r, { to_level: NEXT_LEVEL[r.to_level], status: 'baru' }, `Diteruskan ke ${String(NEXT_LEVEL[r.to_level]).toUpperCase()}`)}>↑ Teruskan</button>}
                {r.status !== 'selesai' && <button className="btn small" onClick={() => act(r, { status: 'selesai', resolved_at: new Date().toISOString() }, 'Ditandai SELESAI')}>✓ Selesai</button>}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
