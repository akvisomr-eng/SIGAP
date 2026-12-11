// Tab "Rekrut" — Kunjungan & Rekrut (Visit Intelligence) untuk PORTAL RELAWAN.
// Mencatat: GPS kunjungan, mode, sikap prospek, biaya+nota (wajib bila > Rp0), consent rekaman, skor AI lokal.
// AI hanya MENYARANKAN; keputusan akhir: relawan + PAC/DPC manusia. UU PDP: rekam/foto hanya dengan izin subjek.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { notify } from './ui.jsx';
import { KABKOTA } from '../lib/demoData.js';
import { getGps, fileToScaledDataUrl } from '../lib/portal.js';
import {
  VISIT_MODES, AUD_TYPES, SKILLS, STAGES, stageLabel, getCaps, capFor, rp, fmtDate,
  addProspect, addVisit, findDuplicate, getProspects, skillMatch, getMySkills, saveMySkills, hashReceipt,
} from '../lib/visitIntel.js';

const emptyDraft = (regencyId) => ({ full_name: '', phone: '', regencyId: regencyId || 3526, kecamatan: '', dusun: '', rt: '', rw: '', audience_type: 'simpatisan', isu: '', stance: 'netral', influence: 3, consent: false, mode: 'door_to_door', summary: '', objections: '' });

export default function RekrutTab({ profile }) {
  const [draft, setDraft] = useState(() => emptyDraft(profile?.regencyId));
  const [gps, setGps] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [withCost, setWithCost] = useState(false);
  const [cost, setCost] = useState({ category: 'konsumsi', amount: '', receipt: null, receipt_hash: null });
  const [saving, setSaving] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const recRef = useRef(null);
  const chunksRef = useRef([]);
  const [mySkills, setMySkills] = useState(() => getMySkills());
  const [helpFor, setHelpFor] = useState(null); // prospect id yang diminta bantuan
  const [helpSkill, setHelpSkill] = useState('ekonomi');
  const [helpPick, setHelpPick] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => { setDraft((d) => ({ ...d, regencyId: Number(profile?.regencyId) || d.regencyId })); }, [profile?.regencyId]);
  const caps = useMemo(() => getCaps(), [tick]);
  const myCap = capFor(caps, draft.regencyId);
  const dup = useMemo(() => (draft.full_name.trim() || draft.phone.trim() ? findDuplicate(draft) : null), [draft]);
  const myProspects = useMemo(() => { const all = getProspects({}); const mine = all.filter((p) => p.created_by_name === (profile?.nama || 'Relawan')); return (mine.length ? mine : all).slice(0, 6); }, [tick, profile?.nama]);

  const setField = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const ambilGps = async () => { const g = await getGps(); if (g) { setGps(g); notify(`GPS terkunci (±${g.acc} m)`); } else notify('GPS tidak tersedia/ditolak', 'warn'); };
  const pickReceipt = async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const url = await fileToScaledDataUrl(f, 700, 0.6); setCost((c) => ({ ...c, receipt: url, receipt_hash: hashReceipt(url) })); notify('Foto nota tersimpan — akan diverifikasi PAC/DPC'); } catch { notify('Gagal membaca foto nota', 'error'); } };

  const startRec = async () => {
    if (!draft.consent) { notify('Centang izin subjek dulu — rekaman hanya dengan persetujuan (UU PDP)', 'warn'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream); chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data?.size) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (blob.size > 2_500_000) { notify('Rekaman terlalu besar — maksimal ~15 detik. Coba lagi.', 'warn'); setAudioUrl(null); return; }
        const fr = new FileReader(); fr.onload = () => setAudioUrl(fr.result); fr.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      recRef.current = rec; rec.start(); setRecording(true);
    } catch { notify('Mikrofon tidak diizinkan/tidak tersedia', 'error'); }
  };
  const stopRec = () => { try { recRef.current?.stop(); } catch { /* sudah berhenti */ } setRecording(false); };

  const simpan = async (e) => {
    e.preventDefault();
    const nama = draft.full_name.trim();
    if (nama.length < 3) { notify('Nama prospek minimal 3 huruf', 'error'); return; }
    if (withCost && (!(Number(cost.amount) > 0))) { notify('Isi nominal biaya (atau matikan sakelar biaya)', 'error'); return; }
    if (withCost && !cost.receipt) { notify('Biaya wajib disertai FOTO NOTA — ini profesionalisme & syarat verifikasi', 'error'); return; }
    setSaving(true);
    try {
      let targetId;
      if (dup) { targetId = dup.id; notify(`Kartu "${dup.full_name}" sudah ada — kunjungan DIGABUNGKAN (anti duplikat)`, 'warn'); }
      else { const p = addProspect({ ...draft, full_name: nama, created_by_name: profile?.nama || 'Relawan' }); targetId = p.id; }
      addVisit({ prospect_id: targetId, mode: draft.mode, summary: draft.summary, objections: draft.objections, gps, audio: !!audioUrl, photo, created_by_name: profile?.nama || 'Relawan', regencyId: draft.regencyId, kecamatan: draft.kecamatan, cost: withCost ? { category: cost.category, amount: Number(cost.amount), receipt: true, receipt_hash: cost.receipt_hash } : null });
      notify(withCost ? 'Kunjungan + biaya tersimpan — kirim ke PAC untuk verifikasi' : 'Kunjungan tersimpan ke kartu prospek');
      setDraft(emptyDraft(profile?.regencyId)); setGps(null); setPhoto(null); setAudioUrl(null); setWithCost(false); setCost({ category: 'konsumsi', amount: '', receipt: null, receipt_hash: null }); setTick((t) => t + 1);
    } finally { setSaving(false); }
  };

  const toggleSkill = (s) => { const next = mySkills.includes(s) ? mySkills.filter((x) => x !== s) : [...mySkills, s]; setMySkills(next); saveMySkills(next); };
  const matches = helpFor ? skillMatch(helpSkill, draft.regencyId).slice(0, 4) : [];

  return (
    <main className="relawan-body">
      <form className="rel-card" onSubmit={simpan}>
        <div className="rel-card-title">🧭 Kunjungan &amp; Rekrut (Visit Intelligence)</div>
        <p className="rel-hint" style={{ marginTop: 0 }}>AI lokal menilai prospek — <b>rekomendasi saja</b>; keputusan akhir tetap <b>Anda + PAC/DPC</b>. Data hanya untuk internal partai; <b>rekaman/foto hanya dengan izin subjek (UU PDP)</b>.</p>

        {dup && <div className="rel-hint" style={{ background: '#422006', border: '1px solid #a16207', borderRadius: 10, padding: 10, color: '#fde68a' }}>⚠️ <b>Anti Duplikat:</b> kartu serupa sudah ada — <b>{dup.full_name}</b> ({stageLabel(dup.status)}, AI {dup.aiScore ?? '—'}) di <b>{dup.kecamatan || 'wilayah ini'}</b>. Kunjungan Anda akan DIGABUNGKAN ke kartu ini, bukan kartu baru. Jangan buang waktu mengunjungi ulang tanpa alasan.</div>}

        <label className="rel-field"><span>Nama calon (warga/tokoh)</span><input value={draft.full_name} onChange={(e) => setField('full_name', e.target.value)} placeholder="mis. H. Sulaiman — pengurus masjid" required /></label>
        <div className="rel-grid2">
          <label className="rel-field"><span>No. HP (untuk dedup &amp; follow-up)</span><input inputMode="tel" value={draft.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="08…" /></label>
          <label className="rel-field"><span>Kab/Kota</span><select value={draft.regencyId} onChange={(e) => setField('regencyId', Number(e.target.value))}>{KABKOTA.map((k) => <option key={k.id} value={k.id}>{k.name.replace('Kabupaten ', 'Kab. ').replace('Kota ', 'Kota ')}</option>)}</select></label>
        </div>
        <div className="rel-grid2">
          <label className="rel-field"><span>Kecamatan</span><input value={draft.kecamatan} onChange={(e) => setField('kecamatan', e.target.value)} placeholder="mis. Blega" /></label>
          <label className="rel-field"><span>Dusun</span><input value={draft.dusun} onChange={(e) => setField('dusun', e.target.value)} placeholder="mis. Blega Barat" /></label>
        </div>
        <div className="rel-grid2">
          <label className="rel-field"><span>RT</span><input value={draft.rt} onChange={(e) => setField('rt', e.target.value)} placeholder="02" /></label>
          <label className="rel-field"><span>RW</span><input value={draft.rw} onChange={(e) => setField('rw', e.target.value)} placeholder="03" /></label>
        </div>
        <label className="rel-field"><span>Jenis calon</span><select value={draft.audience_type} onChange={(e) => setField('audience_type', e.target.value)}>{AUD_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className="rel-field"><span>Isu / masalah yang disampaikan</span><input value={draft.isu} onChange={(e) => setField('isu', e.target.value)} placeholder="mis. harga sembako, bantuan UMKM, jalan desa rusak, beasiswa santri…" /></label>
        <div className="rel-grid2">
          <label className="rel-field"><span>Sikap terhadap PPP</span><select value={draft.stance} onChange={(e) => setField('stance', e.target.value)}><option value="pro">Pro</option><option value="netral">Netral / belum bergabung</option><option value="kontra">Kontra</option><option value="belum_tahu">Belum tahu</option></select></label>
          <label className="rel-field"><span>Pengaruh di warga (1–5)</span><select value={draft.influence} onChange={(e) => setField('influence', Number(e.target.value))}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}{n === 5 ? ' — tokoh' : n === 4 ? ' — dituakan' : ''}</option>)}</select></label>
        </div>
        <label className="rel-field"><span>Mode kunjungan</span><select value={draft.mode} onChange={(e) => setField('mode', e.target.value)}>{VISIT_MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className="rel-field"><span>Ringkasan obrolan</span><textarea rows="2" value={draft.summary} onChange={(e) => setField('summary', e.target.value)} placeholder="poin utama yang dibicarakan…" /></label>
        <label className="rel-field"><span>Keberatan / keraguan</span><input value={draft.objections} onChange={(e) => setField('objections', e.target.value)} placeholder="mis. takut dicap, belum yakin bisa menang…" /></label>

        <label className="rel-check" style={{ width: '100%' }}><span className={'rel-check-box' + (draft.consent ? ' done' : '')} onClick={() => setField('consent', !draft.consent)}>{draft.consent ? '✓' : ''}</span><span onClick={() => setField('consent', !draft.consent)} style={{ cursor: 'pointer' }}>Subjek <b>SETUJU</b> direkam/dihubungi — paham keperluan &amp; haknya (UU PDP)</span></label>

        <div className="rel-grid2">
          <button type="button" className="rel-photo-btn" onClick={ambilGps}>📍 {gps ? `GPS ✓ (±${gps.acc}m)` : 'Kunci GPS kunjungan'}</button>
          <button type="button" className="rel-photo-btn" onClick={recording ? stopRec : startRec} style={recording ? { background: '#7f1d1d' } : undefined}>{recording ? '⏹ Hentikan rekaman' : audioUrl ? '🎙️ Suara tersimpan ✓' : '🎙️ Rekam suara (opsional)'}</button>
        </div>
        {audioUrl && <p className="rel-hint">🎙️ Rekaman terlampir pada kunjungan ini (tersimpan di perangkat; hanya dengan izin subjek).</p>}

        <div className="rel-card" style={{ boxShadow: 'none', border: withCost ? '1px solid #b45309' : '1px solid var(--line)', margin: '4px 0 0' }}>
          <label className="rel-check" style={{ width: '100%', marginBottom: withCost ? 10 : 0 }}><span className={'rel-check-box' + (withCost ? ' done' : '')} onClick={() => setWithCost((v) => !v)}>{withCost ? '✓' : ''}</span><span onClick={() => setWithCost((v) => !v)} style={{ cursor: 'pointer' }}><b>💰 Ada biaya kunjungan</b> (konsumsi/transport dll) — <u>WAJIB foto nota</u></span></label>
          {withCost && <>
            <div className="rel-grid2">
              <label className="rel-field"><span>Kategori</span><select value={cost.category} onChange={(e) => setCost({ ...cost, category: e.target.value })}><option value="konsumsi">Konsumsi</option><option value="transport">Transport</option><option value="dokumentasi">Dokumentasi</option><option value="lainnya">Lainnya</option></select></label>
              <label className="rel-field"><span>Nominal (Rp)</span><input inputMode="numeric" type="number" min="0" value={cost.amount} onChange={(e) => setCost({ ...cost, amount: e.target.value })} placeholder="85000" /></label>
            </div>
            <p className="rel-hint" style={{ margin: '0 0 6px' }}>Batas biaya daerah ini: <b>{rp(myCap)}</b> — di atas itu, biaya <b>hanya bisa disetujui DPC</b>. Di bawah itu, PAC boleh memverifikasi. <u>Apa pun nominalnya tetap menunggu verifikasi.</u> Angka batas diatur DPW di menu Keuangan per daerah.</p>
            <label className="rel-photo-btn"><input type="file" accept="image/*" capture="environment" hidden onChange={pickReceipt} /><span>🧾 {cost.receipt ? 'Ganti foto nota ✓' : 'Foto nota (WAJIB)'}</span></label>
            {cost.receipt && <img className="rel-foto-preview" src={cost.receipt} alt="Nota" />}
          </>}
        </div>

        <button className="rel-save-btn" type="submit" disabled={saving}>{saving ? 'Menyimpan…' : '💾 Simpan Kunjungan + Analisis AI'}</button>
      </form>

      <div className="rel-card">
        <div className="rel-card-title">🧠 Skill Saya (untuk ditugaskan follow-up)</div>
        <div className="rel-chip-row">{SKILLS.map((s) => <button key={s} type="button" className={'rel-chip' + (mySkills.includes(s) ? ' active' : '')} onClick={() => toggleSkill(s)}>{s}</button>)}</div>
        <p className="rel-hint">Skill dipakai PAC/DPC untuk menugaskan relawan yang paling cocok dengan kebutuhan prospek — bukan soal senioritas, tapi soal cocok.</p>
      </div>

      <div className="rel-card">
        <div className="rel-card-title">📋 Kartu Terakhir {myProspects.some((p) => p.created_by_name === (profile?.nama || 'Relawan')) ? 'Saya' : '(wilayah — contoh/demo)'}</div>
        {myProspects.length === 0 && <p className="rel-hint">Belum ada kartu. Simpan kunjungan pertama Anda di atas.</p>}
        {myProspects.map((p) => (
          <div key={p.id} className="rel-queue-item">
            <div className="rel-queue-head"><b>{p.full_name}</b><span className="rel-status ok">{p.aiTier || '—'} • {p.aiScore ?? '—'}</span></div>
            <div className="rel-queue-body">{stageLabel(p.status)} • {p.kecamatan || '—'} • Isu: {p.isu || '—'}<br /><small>🤖 {p.aiNextStep || '—'}</small></div>
            <div className="rel-queue-foot"><small>{fmtDate(p.created_at)}{p.assigned_name ? ` • Tugas: ${p.assigned_name}` : ''}</small>
              <button className="rel-delete" style={{ color: '#7fd6a4', borderColor: '#14532d' }} onClick={() => { setHelpFor(p.id); setHelpSkill(p.aiSkill || 'ekonomi'); setHelpPick(null); }}>🙋 Minta bantuan relawan lain</button>
            </div>
          </div>
        ))}
      </div>

      {helpFor && (
        <div className="rel-card" style={{ borderColor: '#7c3aed' }}>
          <div className="rel-card-title">🤝 Cari Relawan dengan Skill Cocok</div>
          <label className="rel-field"><span>Skill yang dibutuhkan prospek</span><select value={helpSkill} onChange={(e) => { setHelpSkill(e.target.value); setHelpPick(null); }}>{SKILLS.map((s) => <option key={s}>{s}</option>)}</select></label>
          {matches.length === 0 && <p className="rel-hint">Belum ada relawan dengan skill itu di wilayah ini — ajukan ke PAC untuk mencari lintas-dapil.</p>}
          {matches.map(({ r, lvl }) => (
            <div key={r.id} className="rel-queue-item">
              <div className="rel-queue-head"><b>{r.name}</b><span className="rel-status ok">skill {helpSkill} • Lv {lvl}</span></div>
              <div className="rel-queue-body"><small>{r.kecamatan}{Number(r.regencyId) === Number(draft.regencyId) ? ' — SEWILAYAH' : ' — beda kab/kota (via DPC)'}</small></div>
              <div className="rel-queue-foot"><small> </small><button className="rel-save-btn" style={{ width: 'auto', padding: '6px 14px' }} onClick={() => { setHelpPick(r.id); notify(`Diusulkan ke PAC: tugaskan ${r.name} — menunggu konfirmasi koordinator`); }}>{helpPick === r.id ? '✓ Diusulkan' : 'Tugaskan'}</button></div>
            </div>
          ))}
          <button className="rel-photo-btn" style={{ marginTop: 8 }} onClick={() => setHelpFor(null)}>Tutup</button>
        </div>
      )}
    </main>
  );
}
