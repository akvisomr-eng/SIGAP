// VisitDashboard — dashboard bersama Kunjungan & Rekrut (PAC / DPC / Provinsi).
// PAC: verifikasi biaya ≤ batas daerahnya + kelola pipeline wilayah. DPC: semua biaya wilayah + verifikasi di atas batas PAC.
// Provinsi: seluruh Jawa Timur + ATUR batas biaya per daerah (menu Keuangan/Kunjungan) — tetap WAJIB verifikasi apa pun nominalnya.
import React, { useMemo, useState } from 'react';
import { Kpi, Table, StatusBadge, downloadCSV, Modal, Field, notify, Empty } from './ui.jsx';
import { KABKOTA } from '../lib/demoData.js';
import {
  VISIT_MODES, SKILLS, STAGES, stageLabel, getCaps, capFor, setRegionCap, rp, fmtDate,
  getProspects, getVisits, getCosts, getEvents, viStats, advanceStage, assignFollowUp, skillMatch,
  updateCostStatus, getDuplicateCount,
} from '../lib/visitIntel.js';

const tierColor = { P1: '#34d399', P2: '#fbbf24', P3: '#f87171' };
const TierBadge = ({ t }) => <span style={{ color: '#0b1220', background: tierColor[t] || '#94a3b8', borderRadius: 6, padding: '1px 8px', fontWeight: 800, fontSize: 11 }}>{t || '—'}</span>;
const stageTone = { baru: 'wait', followup1: 'wait', followup2: 'wait', rekrut: 'ok', simpatisan: 'ok', tidak: 'err', arsip: 'err' };

export default function VisitDashboard({ level = 'pac', kabId = null, kecamatan = null }) {
  const scope = useMemo(() => ({ regencyId: kabId || undefined, kecamatan: level === 'pac' ? kecamatan || undefined : undefined }), [kabId, kecamatan, level]);
  const [tick, setTick] = useState(0);
  const refresh = () => setTick((t) => t + 1);
  const caps = getCaps();
  const prospects = useMemo(() => getProspects(scope), [scope, tick]);
  const visits = useMemo(() => getVisits(), [tick]);
  const visitCountByProspect = useMemo(() => visits.reduce((m, v) => m.set(v.prospect_id, (m.get(v.prospect_id) || 0) + 1), new Map()), [visits]);
  const costs = useMemo(() => getCosts(scope), [scope, tick]);
  const stats = useMemo(() => viStats(scope), [scope, tick]);
  const events = useMemo(() => getEvents().slice(0, 12), [tick]);
  const [assignFor, setAssignFor] = useState(null);
  const [assignSkill, setAssignSkill] = useState('ekonomi');
  const [assignPick, setAssignPick] = useState(null);
  const [capEdit, setCapEdit] = useState(null); // regencyId|'default'
  const [capVal, setCapVal] = useState('');
  const [rejectFor, setRejectFor] = useState(null);
  const [rejectNote, setRejectNote] = useState('');

  const me = level === 'pac' ? `PAC ${kecamatan || ''}` : level === 'dpc' ? `DPC ${(KABKOTA.find((k) => k.id === kabId) || {}).name || ''}` : 'DPW Jawa Timur';
  const myCap = capFor(caps, kabId ?? '3526');
  const canApprove = (c) => (level === 'provinsi' ? true : level === 'dpc' ? true : Number(c.amount) <= capFor(caps, c.regencyId));
  const pending = costs.filter((c) => c.status === 'pending');
  const dupRejected = getDuplicateCount();

  // Heatmap dusun — anti penumpukan & duplikasi
  const heat = useMemo(() => {
    const m = new Map();
    for (const p of prospects) {
      const k = p.dusun || '(tanpa dusun)';
      const cur = m.get(k) || { dusun: k, total: 0, p1: 0, rekrut: 0, kunjungan: 0 };
      cur.total += 1; if (p.aiTier === 'P1') cur.p1 += 1; if (p.status === 'rekrut') cur.rekrut += 1;
      cur.kunjungan += visitCountByProspect.get(p.id) || 0;
      m.set(k, cur);
    }
    return [...m.values()].sort((a, b) => b.total - a.total);
  }, [prospects, visitCountByProspect]);

  const assignMatches = assignFor ? skillMatch(assignSkill, prospects.find((p) => p.id === assignFor)?.regencyId).slice(0, 4) : [];

  return (
    <>
      <div className="kpis">
        <Kpi label="Kartu prospek" value={stats.total} sub={`${stats.p1} prioritas (P1)`} tone="blue" />
        <Kpi label="Kunjungan tercatat" value={stats.visits} tone="good" />
        <Kpi label="Jadi relawan" value={stats.rekrut} tone="gold" />
        <Kpi label="Biaya menunggu verifikasi" value={stats.biayaPendingCount} sub={rp(stats.biayaPending)} tone="red" />
      </div>

      <div className="alert" style={{ borderColor: '#14532d' }}>🧭 <b>{me}</b> — alur verifikasi biaya: relawan ajukan + <b>nota wajib</b> → {level === 'pac' ? <>PAC memverifikasi sampai <b>{rp(myCap)}</b> (batas daerah ini); di atas itu otomatis naik ke <b>DPC</b></> : level === 'dpc' ? <>DPC memverifikasi semua biaya wilayah (termasuk di atas batas PAC)</> : <>DPW menetapkan <b>batas biaya per daerah</b>; verifikasi dilakukan PAC/DPC — DPW mengawasi &amp; audit</> }. <b>Apa pun nominalnya tetap menunggu verifikasi — tidak ada biaya otomatis cair.</b> Duplikat ditolak sistem: <b>{dupRejected}</b> kartu.</div>

      {/* ============ PIPELINE PROSPEK ============ */}
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Pipeline Prospek &amp; Follow-up</h2>
          <button className="btn secondary" onClick={() => downloadCSV(`prospek_${level}${kabId ? '_' + kabId : ''}.csv`, prospects.map((p) => ({ nama: p.full_name, hp: p.phone, dusun: p.dusun, rt: p.rt, rw: p.rw, kecamatan: p.kecamatan, jenis: p.audience_type, isu: p.isu, sikap: p.stance, ai_skor: p.aiScore, ai_tier: p.aiTier, tahap: stageLabel(p.status), penugas: p.assigned_name || '', ai_next_step: p.aiNextStep })))}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>AI</th><th>Nama / Wilayah</th><th>Isu &amp; Sikap</th><th>Tahap</th><th>Ditugaskan</th><th>Aksi</th></tr></thead>
          <tbody>
            {prospects.slice(0, 60).map((p) => (
              <React.Fragment key={p.id}>
                <tr>
                  <td><TierBadge t={p.aiTier} /><div className="mut small">{p.aiScore ?? '—'}/100</div></td>
                  <td className="small"><b>{p.full_name}</b><div className="mut">{p.kecamatan}{p.dusun ? ` • ${p.dusun} ${p.rt ? `RT ${p.rt}/RW ${p.rw}` : ''}` : ''} • {p.audience_type?.replace(/_/g, ' ')}</div><div className="mut small">🤖 {p.aiNextStep || ''}</div></td>
                  <td className="small">{p.isu || '—'}<div className="mut">{p.stance} • pengaruh {p.influence}/5{p.consent ? ' • ✅ izin PDP' : ' • ⚠️ tanpa rekaman'}</div></td>
                  <td>{stageLabel(p.status)}<div className="mut small">{visitCountByProspect.get(p.id) || 0}× dikunjungi</div></td>
                  <td className="small">{p.assigned_name || <span className="mut">—</span>}</td>
                  <td className="small" style={{ minWidth: 190 }}>
                    <select value={p.status} onChange={(e) => { advanceStage(p.id, e.target.value, me); refresh(); }} aria-label="Ubah tahap" style={{ width: '100%', marginBottom: 4 }}>
                      {STAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                    <button className="btn secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => { setAssignFor(assignFor === p.id ? null : p.id); setAssignSkill(p.aiSkill || 'ekonomi'); setAssignPick(null); }}>🤝 Tugaskan (skill-match)</button>
                  </td>
                </tr>
                {assignFor === p.id && (
                  <tr><td colSpan="6" style={{ background: '#141f36' }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                      <b>Skill dibutuhkan:</b>
                      <select value={assignSkill} onChange={(e) => { setAssignSkill(e.target.value); setAssignPick(null); }}>{SKILLS.map((s) => <option key={s}>{s}</option>)}</select>
                      {assignMatches.map(({ r, lvl }) => (
                        <span key={r.id} style={{ display: 'inline-flex', gap: 6, alignItems: 'center', border: '1px solid #22304f', borderRadius: 10, padding: '4px 8px' }}>
                          <span><b>{r.name}</b><br /><small className="mut">{r.kecamatan} • Lv {lvl}</small></span>
                          <button className="btn" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => { assignFollowUp(p.id, { assigned_name: r.name, skill: assignSkill }, me); setAssignFor(null); notify(`Follow-up ditugaskan ke ${r.name} (skill ${assignSkill})`); refresh(); }}>Tugaskan</button>
                        </span>
                      ))}
                      {assignMatches.length === 0 && <span className="mut small">Tidak ada relawan dengan skill ini di wilayah — koordinasikan lintas-dapil lewat DPC/DPW.</span>}
                    </div>
                  </td></tr>
                )}
              </React.Fragment>
            ))}
            {prospects.length === 0 && <tr><td colSpan="6" className="mut">Belum ada kartu prospek di wilayah ini.</td></tr>}
          </tbody>
        </Table>
        <p className="mut small">🤖 Skor AI (heuristik lokal UU/PKPU + sinyal lapangan): P1 ≥ 70 • P2 45–69 • P3 &lt; 45. <b>AI hanya merekomendasi urutan follow-up; keputusan prospek/tidak sepenuhnya di tangan relawan &amp; koordinator.</b> Hasil follow-up (jadi relawan/tidak) dicatat sebagai umpan balik kalibrasi AI.</p>
      </div>

      {/* ============ VERIFIKASI BIAYA ============ */}
      <div className="panel">
        <h2>Verifikasi Biaya Kunjungan {level === 'pac' ? `(PAC — sampai ${rp(myCap)})` : level === 'dpc' ? '(DPC — semua nominal)' : '(Seluruh Jawa Timur)'}</h2>
        {pending.length === 0 ? <Empty>Tidak ada biaya menunggu verifikasi. 🎉</Empty> : (
          <Table>
            <thead><tr><th>Nota</th><th>Pengaju</th><th>Kategori</th><th>Nominal</th><th>Batas daerah</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              {pending.map((c) => {
                const cap = capFor(caps, c.regencyId);
                const over = Number(c.amount) > cap;
                const allowed = canApprove(c);
                return (
                  <tr key={c.id}>
                    <td className="small">🧾 {c.receipt ? 'foto nota ✓' : '⚠️ TANPA NOTA'}<div className="mut small">{c.receipt_hash ? String(c.receipt_hash).slice(0, 12) : '—'}</div></td>
                    <td className="small">{c.created_by_name || 'Relawan'}<div className="mut small">{c.kecamatan || (KABKOTA.find((k) => k.id === c.regencyId) || {}).name} • {fmtDate(c.created_at)}</div></td>
                    <td>{c.category}</td>
                    <td><b>{rp(c.amount)}</b></td>
                    <td className="small">{rp(cap)} {over ? <span style={{ color: '#fbbf24' }}>(di atas)</span> : <span className="mut">(sesuai)</span>}</td>
                    <td><StatusBadge status={c.status} /></td>
                    <td className="small" style={{ minWidth: 170 }}>
                      {allowed
                        ? <button className="btn" style={{ padding: '4px 10px', marginRight: 6 }} onClick={() => { updateCostStatus(c.id, 'approved', me); notify('Biaya disetujui'); refresh(); }}>✓ Setujui</button>
                        : <span className="mut small" title="Di atas batas daerah — hanya DPC/DPW yang berwenang">🔒 &gt; batas PAC</span>}
                      <button className="btn secondary" style={{ padding: '4px 10px' }} onClick={() => { setRejectFor(c); setRejectNote(''); }}>Tolak</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <p className="mut small">Nota kembar terdeteksi dari sidik jari foto (hash). Biaya tanpa nota tidak bisa disetujui. Verifikasi tercatat: siapa, kapan, alasan (audit trail).</p>
      </div>

      {/* ============ HEATMAP DUSUN ============ */}
      <div className="panel">
        <h2>Konsentrasi Kunjungan per Dusun — Anti Duplikasi &amp; Penumpukan</h2>
        <Table>
          <thead><tr><th>Dusun</th><th>Kartu</th><th>P1</th><th>Jadi relawan</th><th>Total kunjungan</th><th>Status</th></tr></thead>
          <tbody>
            {heat.map((h) => (
              <tr key={h.dusun}><td><b>{h.dusun}</b></td><td>{h.total}</td><td>{h.p1}</td><td>{h.rekrut}</td><td>{h.kunjungan}</td>
                <td>{h.kunjungan > h.total * 3 ? <span style={{ color: '#fbbf24' }}>⚠️ Kunjungan berulang — cek kartu dobel</span> : h.total >= 4 ? <span style={{ color: '#34d399' }}>Wilayah panas ✓</span> : <span className="mut">Normal</span>}</td></tr>
            ))}
            {heat.length === 0 && <tr><td colSpan="6" className="mut">Belum ada data.</td></tr>}
          </tbody>
        </Table>
        <p className="mut small">Dua relawan menginput orang yang sama → sistem menolak kartu baru &amp; menggabungkan kunjungan ke kartu yang sudah ada (kunci dedup: no. HP per desa, atau nama+dusun).</p>
      </div>

      {/* ============ BATAS BIAYA PER DAERAH ============ */}
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Batas Biaya per Daerah (harga &amp; UMK berbeda!)</h2>
          {level === 'provinsi' && <button className="btn" onClick={() => { setCapEdit('default'); setCapVal(String(caps.default)); }}>Edit Default Provinsi</button>}
        </div>
        <p className="mut small">Harga konsumsi/logistik beda antar daerah — DPW menetapkan batas <b>per kabupaten/kota</b> (opsional per kecamatan menyusul). <b>Batas ≠ otomatis cair</b>: di bawah batas pun PAC tetap harus verifikasi nota; di atas batas DPC yang berwenang.</p>
        <Table>
          <thead><tr><th>Daerah</th><th>Batas / kunjungan</th><th>Catatan</th>{level === 'provinsi' && <th>Aksi</th>}</tr></thead>
          <tbody>
            <tr><td><b>Default Jawa Timur</b></td><td><b>{rp(caps.default)}</b></td><td className="small">Berlaku bila daerah tidak punya batas sendiri</td>{level === 'provinsi' && <td><button className="btn secondary" style={{ padding: '4px 10px' }} onClick={() => { setCapEdit('default'); setCapVal(String(caps.default)); }}>Ubah</button></td>}</tr>
            {Object.entries(caps.byRegion).sort(([a], [b]) => Number(a) - Number(b)).map(([id, v]) => (
              <tr key={id}><td className="small">{(KABKOTA.find((k) => String(k.id) === id) || {}).name || `Kab/Kota ${id}`}</td><td><b>{rp(v)}</b></td><td className="small mut">Khusus daerah ini</td>{level === 'provinsi' && <td><button className="btn secondary" style={{ padding: '4px 10px' }} onClick={() => { setCapEdit(id); setCapVal(String(v)); }}>Ubah</button></td>}</tr>
            ))}
            {Object.keys(caps.byRegion).length === 0 && <tr><td colSpan={level === 'provinsi' ? 4 : 3} className="mut small">Belum ada batas khusus daerah — semua memakai default {rp(caps.default)}. {level === 'provinsi' ? 'Tetapkan batas Madura/pesisir/perkotaan berbeda di sini.' : ''}</td></tr>}
          </tbody>
        </Table>
        {level === 'provinsi' && (
          <div style={{ marginTop: 10 }}>
            <label className="field-label" htmlFor="cap-add" style={{ fontSize: 12, fontWeight: 700, color: '#8fa3bf' }}>Tambah/ubah batas daerah</label>
            <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
              <select id="cap-add" defaultValue="3501" onChange={(e) => { setCapEdit(e.target.value); setCapVal(String(capFor(caps, e.target.value))); }}>{KABKOTA.map((k) => <option key={k.id} value={k.id}>{k.name.replace('Kabupaten ', 'Kab. ')}</option>)}</select>
            </div>
          </div>
        )}
      </div>

      {/* ============ AUDIT TRAIL ============ */}
      <div className="panel">
        <h2>Jejak Audit (12 terakhir)</h2>
        {events.length === 0 ? <p className="mut small">Belum ada aktivitas tercatat.</p> :
          <ul className="mut small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>{events.map((e) => <li key={e.id}><b>{fmtDate(e.at)}</b> — {e.type.replace(/_/g, ' ')}: {e.detail} <span style={{ opacity: 0.7 }}>({e.by})</span></li>)}</ul>}
        <p className="mut small">Seluruh perubahan tercatat (siapa, kapan, apa). Biaya tanpa jejak verifikasi tidak boleh dilaporkan ke KPU/Bawaslu sebagai kampanye — dan dilarang keras sebagai praktik politik uang (UU 7/2017, PKPU Kampanye).</p>
      </div>

      {capEdit !== null && (
        <Modal title={capEdit === 'default' ? 'Ubah Batas Default Provinsi' : `Ubah Batas — ${(KABKOTA.find((k) => String(k.id) === String(capEdit)) || {}).name || ''}`} onClose={() => setCapEdit(null)}
          footer={<><button className="btn secondary" onClick={() => setCapEdit(null)}>Batal</button><button className="btn" onClick={() => { setRegionCap(capEdit, capVal); setCapEdit(null); notify('Batas biaya tersimpan — berlaku langsung untuk verifikasi'); refresh(); }}>Simpan</button></>}>
          <Field label="Batas per kunjungan (Rp)"><input type="number" min="0" step="5000" value={capVal} onChange={(e) => setCapVal(e.target.value)} /></Field>
          <p className="mut small">Rekomendasi awal: samakan dengan rata-rata harga konsumsi + transport daerah ini. <b>Verifikasi nota tetap WAJIB di bawah batas sekalipun.</b></p>
        </Modal>
      )}
      {rejectFor && (
        <Modal title="Tolak Biaya" onClose={() => setRejectFor(null)}
          footer={<><button className="btn secondary" onClick={() => setRejectFor(null)}>Batal</button><button className="btn danger" onClick={() => { updateCostStatus(rejectFor.id, 'rejected', me, rejectNote || 'Ditolak verifikator'); setRejectFor(null); notify('Biaya ditolak — pengaju diberi tahu'); refresh(); }}>Tolak &amp; Catat</button></>}>
          <Field label="Alasan penolakan (wajib jelas)"><input value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} placeholder="mis. nota tidak terbaca / tidak sesuai / nominal wajar …" autoFocus /></Field>
        </Modal>
      )}
    </>
  );
}
