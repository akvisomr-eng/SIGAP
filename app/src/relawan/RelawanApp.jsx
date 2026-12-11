import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { notify } from '../components/ui.jsx';
import { demoMode, schemaTable, supabase } from '../lib/supabase.js';
import { useAuth, PROVINCE_ROLES } from '../lib/auth.jsx';
import { TPS_MASTER, KABKOTA, fmt } from '../lib/demoData.js';
import { countdown, getGps, fileToScaledDataUrl, loadScope, saveScope } from '../lib/portal.js';
import { enqueueReport, loadReports, removeReport, addReceipt, listReceipts } from '../lib/offlineQueue.js';
import { encryptJson, decryptJson } from '../lib/cryptoVault.js';
import ChatPanel from '../components/ChatPanel.jsx';
import RekrutTab from '../components/RekrutTab.jsx';
import { ELECTION_KB, analyzeIncident } from '../lib/aiEngine.js';
import { createEscalation } from '../lib/assist.js';

const load = (k, f) => loadScope(k, f);
const save = saveScope;
const INSIDEN_KATEGORI = ['money_politics', 'intimidasi_saksi', 'kampanye_hitam', 'sara', 'perusakan_apk', 'dokumen_c1_tidak_cocok', 'penggelembungan_suara', 'netralitas_asn', 'netralitas_kades', 'logistik_kurang', 'lainnya'];

function TabBtn({ id, current, onClick, ico, label }) {
  return <button className={'rel-tab' + (current === id ? ' active' : '')} onClick={() => onClick(id)} aria-label={label}><span>{ico}</span><small>{label}</small></button>;
}

export default function RelawanApp() {
  const { role } = useAuth();
  // Saksi (page_worker) terkunci ke TPS tugasnya (dari role_assignment)
  const lockedTps = !demoMode && role?.role === 'page_worker' && role?.tpsId ? Number(role.tpsId) : null;
  const [tab, setTab] = useState('beranda');
  const cd = useMemo(() => countdown(), []);
  const [profile, setProfile] = useState(() => load('sigap_relawan_profile', { nama: '', peran: 'Saksi C1', wilayah: 'Blega, Bangkalan', regencyId: 3526 }));
  const [liveTps, setLiveTps] = useState([]);
  React.useEffect(() => {
    if (!demoMode) schemaTable('ref', 'tps').select('id, name, code').limit(500).then(({ data, error }) => { if (!error && data) setLiveTps(data); }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const tpsOptions = (!demoMode && liveTps.length)
    ? liveTps.map((t) => ({ id: t.id, name: t.name || t.code }))
    : TPS_MASTER.map((t) => ({ id: t.id, name: t.name + (demoMode ? '' : ' (contoh — belum ada di ref.tps)') }));
  const [queue, setQueue] = useState([]);
  const [queueReady, setQueueReady] = useState(false);
  const [mode, setModeState] = useState(() => load('sigap_relawan_mode', 'online'));
  const modeRef = React.useRef(mode);
  const syncingRef = React.useRef(false);
  const [receipts, setReceipts] = useState(() => listReceipts());
  const [syncMsg, setSyncMsg] = useState('');
  const [syncing, setSyncing] = useState(false);

  // Form C1
  const [c1, setC1] = useState({ tpsId: lockedTps ?? TPS_MASTER[0].id, tpsLain: '', suaraPpp: '', suaraSah: '', foto: null, gps: null });
  // Form insiden
  const [inc, setInc] = useState({ category: 'money_politics', severity: 'tinggi', description: '', foto: null, gps: null });
  // Checklist hari-H
  const [checks, setChecks] = useState(() => load('sigap_hariH_checks', { sk: false, ktp: false, c6c7: false, plano: false, hp: false, powerbank: false, materai: false, jas: false }));
  const CHECK_ITEMS = [
    ['sk', 'SK saksi & surat tugas (print + digital)'],
    ['ktp', 'KTP asli + fotocopi 2 lembar'],
    ['c6c7', 'Formulir C6/C7 (jika bertugas di TPS sendiri)'],
    ['plano', 'Alat tulis + papan C1 Plano (bila diminta KPPS)'],
    ['hp', 'HP terisi penuh + paket data aktif'],
    ['powerbank', 'Powerbank minimal 10.000 mAh'],
    ['materai', 'Materai 10.000 (2 lembar)'],
    ['jas', 'Jaket/rompi saksi + atribut PPP'],
  ];

  // AI Lapangan (offline-first)
  const [aiForm, setAiForm] = useState({ category: 'money_politics', severity: 'tinggi', description: '' });
  const [aiResult, setAiResult] = useState(null);
  const [aiAsk, setAiAsk] = useState('');
  const [aiAnswer, setAiAnswer] = useState(null);
  const [aiEscBusy, setAiEscBusy] = useState(false);
  const [aiEscDone, setAiEscDone] = useState(null);
  const jalankanAi = (e) => { e.preventDefault(); if (!aiForm.description.trim()) { notify('Isi kronologi dulu', 'error'); return; } setAiResult(analyzeIncident({ ...aiForm, description: aiForm.description.trim() })); setAiEscDone(null); };
  const tanyaAi = (e) => {
    e.preventDefault();
    const q = aiAsk.trim().toLowerCase();
    if (q.length < 3) { notify('Ketik pertanyaan ≥3 huruf', 'error'); return; }
    const scored = ELECTION_KB.map((k) => ({ k, hits: k.keywords.filter((w) => q.includes(w)).length + (q.includes(k.category.replace(/_/g, ' ')) ? 2 : 0) })).filter((x) => x.hits > 0).sort((a, b) => b.hits - a.hits);
    setAiAnswer(scored.length ? scored.slice(0, 2).map((x) => x.k) : 'none');
  };
  const eskalasiAi = async () => {
    if (!aiResult) return;
    setAiEscBusy(true);
    const { error } = await createEscalation({ title: `[AI Relawan] ${aiResult.label} — ${aiForm.description.slice(0, 100)}`, detail: `${aiForm.description}\n\nAnalisis AI: ${aiResult.agentNama} (confidence ${aiResult.confidence}%).`, category: aiForm.category, severity: aiResult.severity, from_level: 'pac', to_level: aiResult.eskalasi.ke, from_unit: profile.wilayah || null, ref_type: 'manual', ref_id: null, ai_generated: true, ai_rationale: aiResult.ringkasan });
    setAiEscBusy(false);
    if (error) notify('Gagal meneruskan (offline?) — telepon DPC langsung: ' + (error.message || error), 'error');
    else { setAiEscDone(aiResult.eskalasi.ke); notify('Teruskan ke ' + aiResult.eskalasi.ke.toUpperCase() + ' tercatat ✓'); }
  };

  const TUGAS_SEED = [
    { id: 'wa-1', judul: 'Pesan WA: “Ayo coklit! Pastikan nama Anda masuk DPT”', jenis: 'Pesan WA', teks: 'Saudara/i, pastikan nama Anda & keluarga terdaftar dalam DPT 2029. Periksa ke TPS terdekat atau hubungi kader PPP di desa Anda. #Coklit2029 #PPPJawaTimur' },
    { id: 'wa-2', judul: 'Poster: “Satu TPS, Satu Kemenangan”', jenis: 'Poster', teks: 'Unduh poster resmi dari grup PAC Anda dan sebarkan ke status WhatsApp / story IG.' },
    { id: 'wa-3', judul: 'Video 30″: program “Harga Kebutuhan Rakyat”', jenis: 'Video', teks: 'Video kampanye 30 detik — sebarkan ke grup keluarga & RT/RW.' },
    { id: 'wa-4', judul: 'Ajakan hadir pengajian akbar PAC', jenis: 'Pesan WA', teks: 'Undangan: Pengajian Akbar PAC setempat — hadirkan warga. Lihat grup PAC untuk waktu & tempat.' },
  ];
  const [tugas, setTugas] = useState(() => load('sigap_relawan_tugas', { tersebar: 0, target: 30, doneIds: [] }));
  const [kunjungan, setKunjungan] = useState([]);

  // Brankas terenkripsi: muat antrean + kunjungan warga (migrasi plaintext lama otomatis & dihapus)
  const persistKunjungan = async (rows) => {
    try {
      const env = await encryptJson(rows);
      localStorage.setItem('sigap_relawan_kunjungan_enc', JSON.stringify(env));
    } catch (e) {
      notify('Gagal menyimpan kunjungan terenkripsi: ' + (e?.message || e), 'error');
    }
  };
  React.useEffect(() => {
    (async () => {
      try {
        const rows = await loadReports();
        setQueue(rows);
      } catch (e) {
        setSyncMsg('Brankas terenkripsi tidak bisa dibuka: ' + (e?.message || e));
      } finally {
        setQueueReady(true);
      }
      try {
        const raw = localStorage.getItem('sigap_relawan_kunjungan_enc');
        if (raw) {
          const dec = await decryptJson(JSON.parse(raw));
          setKunjungan(Array.isArray(dec) ? dec : []);
        } else {
          const legacy = loadScope('sigap_relawan_kunjungan', []);
          try { localStorage.removeItem('sigap_relawan_kunjungan'); } catch { /* sudah bersih */ }
          if (Array.isArray(legacy) && legacy.length) { setKunjungan(legacy); await persistKunjungan(legacy); }
        }
      } catch { setKunjungan([]); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const setMode = (m) => { setModeState(m); modeRef.current = m; save('sigap_relawan_mode', m); };
  const [visit, setVisit] = useState({ rtRw: '', keperluan: 'coklit', catatan: '' });
  const [installPrompt, setInstallPrompt] = useState(null);
  React.useEffect(() => {
    const h = (e) => { e.preventDefault(); setInstallPrompt(e); };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  const bagikanTugas = async (item) => {
    try {
      if (navigator.share) await navigator.share({ title: item.judul, text: item.teks });
      else { await navigator.clipboard?.writeText(item.teks); notify('Teks disalin — tempel ke WA/IG'); }
      const next = { ...tugas, tersebar: tugas.tersebar + 1, doneIds: [...new Set([...(tugas.doneIds || []), item.id])] };
      setTugas(next); save('sigap_relawan_tugas', next);
    } catch { /* user batal share */ }
  };
  const tambahKunjungan = (e) => {
    e.preventDefault();
    if (!visit.rtRw.trim()) { notify('Isi RT/RW atau keterangan lokasi', 'error'); return; }
    const next = [{ id: Date.now(), ...visit, rtRw: visit.rtRw.trim(), catatan: visit.catatan.trim(), created_at: new Date().toISOString() }, ...kunjungan];
    setKunjungan(next); persistKunjungan(next);
    setVisit({ rtRw: '', keperluan: 'coklit', catatan: '' });
    notify('Kunjungan tercatat — laporkan rekap ke PAC Anda');
  };
  const pasangApk = async () => { if (!installPrompt) return; installPrompt.prompt(); try { await installPrompt.userChoice; } catch {} setInstallPrompt(null); };

  const setProfileSave = (next) => { setProfile(next); save('sigap_relawan_profile', next); };

  const setChecksSave = (k) => { const next = { ...checks, [k]: !checks[k] }; setChecks(next); save('sigap_hariH_checks', next); };

  const pickFoto = async (e, target) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try { const dataUrl = await fileToScaledDataUrl(file, 800, 0.7); target === 'c1' ? setC1({ ...c1, foto: dataUrl }) : setInc({ ...inc, foto: dataUrl }); notify('Foto tersimpan & diperkecil untuk hemat memori'); }
    catch { notify('Gagal membaca foto', 'error'); }
  };
  const ambilGps = async (target) => { const gps = await getGps(); if (gps) { target === 'c1' ? setC1({ ...c1, gps }) : setInc({ ...inc, gps }); notify('Lokasi terkunci'); } else notify('GPS tidak tersedia/ditolak', 'warn'); };

  // Kirim langsung ke server (mode Online). Bila offline/gagal → panggiler menyimpan ke brankas terenkripsi.
  const sendQueueItem = async (item) => {
    if (demoMode) { await new Promise((r) => setTimeout(r, 150)); return { ok: true }; } // simulasi
    try {
      let photoUrl = null;
      if (item.foto) {
        const blob = await (await fetch(item.foto)).blob();
        const uid = (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
        const path = `${item.kind}/${uid}.jpg`;
        const { error: upErr } = await supabase.storage.from('sigap-bukti').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
        if (upErr) throw upErr;
        photoUrl = supabase.storage.from('sigap-bukti').getPublicUrl(path).data.publicUrl;
      }
      if (item.kind === 'insiden') {
        const { error } = await schemaTable('ops', 'incident').insert({ reported_by_name: item.reported_by, regency_id: item.regency ?? null, village: item.wilayah || null, category: item.category, severity: item.severity, description: item.description + (item.gps ? ` [GPS ${item.gps.lat},${item.gps.lng}]` : ''), photo_path: photoUrl, status: 'baru' });
        if (error) throw error;
      } else if (item.kind === 'c1') {
        const { error } = await schemaTable('field', 'tps_result').insert({ election_id: 2, tps_id: item.tps_id || null, regency_id: item.regency ?? null, party_id: 17, votes: item.votes, source: 'saksi_app', status: 'pending', photo_url: photoUrl, geo_lat: item.gps?.lat ?? null, geo_lng: item.gps?.lng ?? null });
        if (error) throw error;
      } else {
        return { ok: false, error: 'jenis laporan tidak dikenal' };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: String(err?.message || err) };
    }
  };

  // MODE ONLINE → kirim langsung (TLS/HTTPS + sesi auth + RLS); gagal → brankas terenkripsi.
  // MODE OFFLINE → selalu brankas terenkripsi di HP; disinkron saat online.
  const sendOrQueue = async (item, label) => {
    if (modeRef.current === 'online') {
      if (navigator.onLine) {
        const res = await sendQueueItem(item);
        if (res.ok) { addReceipt(item); setReceipts(listReceipts()); notify(`${label} terkirim ke server ✓`); return; }
        notify(`Gagal kirim (${res.error}) — tersimpan terenkripsi di antrean`, 'warn');
      } else {
        notify('Perangkat offline — disimpan terenkripsi di antrean', 'warn');
      }
    }
    try {
      const rec = await enqueueReport(item);
      setQueue((qq) => [...qq, rec]);
      notify(`${label} tersimpan TERENKRIPSI di HP — tap "Sinkronkan" saat online`);
    } catch (e) {
      notify('Gagal menyimpan terenkripsi: ' + (e?.message || e), 'error');
    }
  };

  const simpanC1 = async (e) => {
    e.preventDefault();
    const ppp = Number(c1.suaraPpp); const sah = Number(c1.suaraSah);
    if (Number.isNaN(ppp) || Number.isNaN(sah) || ppp < 0 || sah <= 0 || ppp > sah) { notify('Suara PPP harus 0–suara sah', 'error'); return; }
    const tpsMaster = tpsOptions.find((t) => t.id === Number(c1.tpsId));
    await sendOrQueue({ kind: 'c1', tps_id: tpsMaster?.id, tps: tpsMaster?.name || c1.tpsLain || 'TPS lainnya', regency: Number(profile.regencyId) || null, votes: ppp, suara_sah: sah, foto: c1.foto, gps: c1.gps, reported_by: profile.nama || 'Relawan', wilayah: profile.wilayah, created_at: new Date().toISOString() }, 'Laporan C1');
    setC1({ tpsId: TPS_MASTER[0].id, tpsLain: '', suaraPpp: '', suaraSah: '', foto: null, gps: null });
    setTab('antrian');
  };

  const simpanInsiden = async (e) => {
    e.preventDefault();
    if (!inc.description.trim()) { notify('Deskripsi wajib', 'error'); return; }
    await sendOrQueue({ kind: 'insiden', category: inc.category, severity: inc.severity, description: inc.description.trim(), foto: inc.foto, gps: inc.gps, reported_by: profile.nama || 'Relawan', wilayah: profile.wilayah, regency: Number(profile.regencyId) || null, created_at: new Date().toISOString() }, 'Insiden');
    setInc({ category: 'money_politics', severity: 'tinggi', description: '', foto: null, gps: null });
    setTab('antrian');
  };

  const sinkronkan = async () => {
    const pending = queue.filter((q) => !q.synced && !q.corrupt);
    if (pending.length === 0) { setSyncMsg('Semua laporan sudah tersinkron.'); return; }
    if (syncingRef.current) return;
    syncingRef.current = true; setSyncing(true); setSyncMsg('');
    let ok = 0, gagal = 0;
    const remaining = [];
    for (const item of queue) {
      if (item.synced || item.corrupt) { remaining.push(item); continue; }
      const res = (demoMode || navigator.onLine) ? await sendQueueItem(item) : { ok: false, error: 'perangkat offline' };
      if (res.ok) { await removeReport(item.id); addReceipt(item); ok += 1; }
      else { remaining.push({ ...item, sync_error: res.error }); gagal += 1; }
    }
    setQueue(remaining);
    setReceipts(listReceipts());
    setSyncMsg(`Tersinkron ${ok} laporan${gagal ? `, ${gagal} gagal (tetap terenkripsi di HP — coba lagi)` : ''}${demoMode ? ' (mode demo — simulasi)' : ''}.`);
    setSyncing(false); syncingRef.current = false;
  };

  const sinkronkanRef = React.useRef(sinkronkan);
  sinkronkanRef.current = sinkronkan;
  React.useEffect(() => {
    const onOnline = () => { sinkronkanRef.current?.(); };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pendingCount = queue.filter((q) => !q.synced).length;

  return (
    <div className="relawan-shell">
      <header className="relawan-top">
        <div className="relawan-brand"><span className="relawan-logo">☾★</span><div><b>SIGAP Relawan</b><small>DPW PPP JATIM • {demoMode ? 'MODE DEMO' : 'LIVE'} • v2 🔐</small></div></div>
        {(demoMode || (role?.role && PROVINCE_ROLES.includes(role.role))) && <Link to="/" className="relawan-admin-link">🏛️ Panel Admin →</Link>}
        {!demoMode && role?.role === 'district_coordinator' && <Link to="/dpc" className="relawan-admin-link">🏙️ Konsol DPC →</Link>}
        {!demoMode && ['subdistrict_coordinator', 'village_coordinator'].includes(role?.role) && <Link to="/pac" className="relawan-admin-link">🏘️ Konsol PAC →</Link>}
      </header>

      {tab === 'beranda' && <main className="relawan-body">
        <div className="rel-hero">
          <div className="rel-countdown"><b>{cd.text}</b><small>menuju Pemilu 2029 (target internal — sesuaikan bila PKPU jadwal terbit)</small></div>
        </div>
        {installPrompt && (
          <button className="rel-save-btn" style={{ background: '#fbbf24' }} onClick={pasangApk}>📲 Pasang SIGAP Relawan di HP (ikon layaknya aplikasi)</button>
        )}
        <div className="rel-card">
          <div className="rel-card-title">📡 Mode Pelaporan (Android)</div>
          <div className="rel-mode-row" role="group" aria-label="Mode pelaporan">
            <button type="button" className={'rel-mode-btn' + (mode === 'online' ? ' active' : '')} onClick={() => setMode('online')}>🟢 ONLINE<br /><small>kirim langsung ke server</small></button>
            <button type="button" className={'rel-mode-btn' + (mode === 'offline' ? ' active' : '')} onClick={() => setMode('offline')}>✈️ OFFLINE<br /><small>antre terenkripsi di HP</small></button>
          </div>
          <p className="rel-hint">Transport online diamankan <b>TLS/HTTPS + sesi login (RLS)</b>; salinan lokal selalu <b>AES-256-GCM</b>. Saat sinyal kembali, antrean tersinkron otomatis.</p>
        </div>
        <label className="rel-field"><span>Nama Anda</span><input value={profile.nama} onChange={(e) => setProfileSave({ ...profile, nama: e.target.value })} placeholder="mis. Lukman Hakim" /></label>
        <label className="rel-field"><span>Peran</span><select value={profile.peran} onChange={(e) => setProfileSave({ ...profile, peran: e.target.value })}>{['Saksi C1', 'Saksi Cadangan', 'Kader Coklit', 'Relawan Digital', 'Penggerak PAC', 'Koordinator TPS'].map((p) => <option key={p}>{p}</option>)}</select></label>
        <label className="rel-field"><span>Wilayah tugas</span><input value={profile.wilayah} onChange={(e) => setProfileSave({ ...profile, wilayah: e.target.value })} placeholder="mis. Blega, Bangkalan" /></label>
        <label className="rel-field"><span>Kabupaten/Kota (untuk verifikasi wilayah)</span><select value={profile.regencyId} onChange={(e) => setProfileSave({ ...profile, regencyId: Number(e.target.value) })}>{KABKOTA.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select></label>

        <div className="rel-card">
          <div className="rel-card-title">✅ Checklist Hari-H</div>
          {CHECK_ITEMS.map(([k, label]) => (
            <button key={k} className={'rel-check' + (checks[k] ? ' done' : '')} onClick={() => setChecksSave(k)}><span className="rel-check-box">{checks[k] ? '✓' : ''}</span>{label}</button>
          ))}
          <div className="rel-progress"><div style={{ width: `${(Object.values(checks).filter(Boolean).length / CHECK_ITEMS.length) * 100}%` }} /></div>
        </div>

        <div className="rel-card accent">
          <div className="rel-card-title">🚨 Ingat — 3 Tindakan Cepat</div>
          <ol className="rel-mini"><li>Foto &amp; amankan bukti (tanpa konfrontasi).</li><li>Catat 2 saksi mata netral + waktu + lokasi.</li><li>Lapor <b>≤30 menit</b> ke DPC/DPW — jangan tunda, jangan sendirian.</li></ol>
        </div>
      </main>}

      {tab === 'c1' && <main className="relawan-body">
        <form className="rel-card" onSubmit={simpanC1}>
          <div className="rel-card-title">🗳️ Lapor Hasil C1 (Saksi)</div>
          <label className="rel-field"><span>TPS Anda</span>
            <select value={lockedTps ?? c1.tpsId} onChange={(e) => setC1({ ...c1, tpsId: e.target.value })} disabled={!!lockedTps} title={lockedTps ? 'Terkunci ke TPS tugas Anda' : 'TPS'} style={lockedTps ? { opacity: 0.75, cursor: 'not-allowed' } : undefined}>
              {tpsOptions.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              <option value="lain">TPS lainnya (ketik di bawah)</option>
            </select>
          </label>
          {c1.tpsId === 'lain' && <label className="rel-field"><span>Nama TPS manual</span><input value={c1.tpsLain} onChange={(e) => setC1({ ...c1, tpsLain: e.target.value })} placeholder="mis. TPS 012 Galis 3" /></label>}
          <div className="rel-grid2">
            <label className="rel-field"><span>Suara PPP</span><input inputMode="numeric" type="number" min="0" value={c1.suaraPpp} onChange={(e) => setC1({ ...c1, suaraPpp: e.target.value })} required /></label>
            <label className="rel-field"><span>Suara sah semua parpol</span><input inputMode="numeric" type="number" min="1" value={c1.suaraSah} onChange={(e) => setC1({ ...c1, suaraSah: e.target.value })} required /></label>
          </div>
          <div className="rel-grid2">
            <label className="rel-photo-btn"><input type="file" accept="image/*" capture="environment" hidden onChange={(e) => pickFoto(e, 'c1')} /><span>📷 {c1.foto ? 'Ganti foto C1 Plano' : 'Foto C1 Plano'}</span></label>
            <button type="button" className="rel-photo-btn" onClick={() => ambilGps('c1')}>📍 {c1.gps ? `GPS ✓ (±${c1.gps.acc}m)` : 'Ambil GPS'}</button>
          </div>
          {c1.foto && <img className="rel-foto-preview" src={c1.foto} alt="Preview C1 Plano" />}
          <button className="rel-save-btn" type="submit">{mode === 'online' ? '🌐 Kirim Laporan C1' : '✈️ Simpan di HP (Terenkripsi)'}</button>
          <p className="rel-hint">Saksi: <b>jangan tanda tangani C1 bila Plano tidak cocok</b>. Tulis keberatan di berita acara — foto &amp; kirim.</p>
        </form>
      </main>}

      {tab === 'insiden' && <main className="relawan-body">
        <form className="rel-card" onSubmit={simpanInsiden}>
          <div className="rel-card-title">🚨 Lapor Insiden / Pelanggaran</div>
          <div className="rel-chip-row">
            {INSIDEN_KATEGORI.map((k) => <button type="button" key={k} className={'rel-chip' + (inc.category === k ? ' active' : '')} onClick={() => setInc({ ...inc, category: k })}>{k.replace(/_/g, ' ')}</button>)}
          </div>
          <label className="rel-field"><span>Tingkat keparahan</span><select value={inc.severity} onChange={(e) => setInc({ ...inc, severity: e.target.value })}><option value="info">info — tidak urgent</option><option value="sedang">sedang</option><option value="tinggi">tinggi</option><option value="kritis">KRITIS — lapor DPC sekarang</option></select></label>
          <label className="rel-field"><span>Apa yang terjadi? (lokasi + saksi mata)</span><textarea rows="3" value={inc.description} onChange={(e) => setInc({ ...inc, description: e.target.value })} placeholder="mis. Pembagian amplop ±50 ribu + kaos di sela pengajian, warga RT 02 — saksi: H. Zaini" required /></label>
          <div className="rel-grid2">
            <label className="rel-photo-btn"><input type="file" accept="image/*" capture="environment" hidden onChange={(e) => pickFoto(e, 'insiden')} /><span>📷 {inc.foto ? 'Ganti foto bukti' : 'Foto bukti'}</span></label>
            <button type="button" className="rel-photo-btn" onClick={() => ambilGps('insiden')}>📍 {inc.gps ? `GPS ✓ (±${inc.gps.acc}m)` : 'Ambil GPS'}</button>
          </div>
          {inc.foto && <img className="rel-foto-preview" src={inc.foto} alt="Preview bukti insiden" />}
          <button className="rel-save-btn danger" type="submit">{mode === 'online' ? '🌐 Kirim Insiden' : '✈️ Simpan di HP (Terenkripsi)'}</button>
          <p className="rel-hint"><b>Kritis?</b> Setelah menyimpan, langsung telepon DPC/DPW — jangan tunggu sinkron online.</p>
        </form>
      </main>}

      {tab === 'sosialisasi' && <main className="relawan-body">
        <div className="rel-card">
          <div className="rel-card-title">📣 Misi Sebar Hari Ini</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><b style={{ fontSize: 22 }}>{tugas.tersebar} <small style={{ fontSize: 11, color: '#7fd6a4' }}>/ target {tugas.target}</small></b><span className="rel-status ok">{Math.min(100, Math.round((tugas.tersebar / tugas.target) * 100))}%</span></div>
          <div className="rel-progress"><div style={{ width: `${Math.min(100, (tugas.tersebar / tugas.target) * 100)}%` }} /></div>
          <p className="rel-hint">Sebar bahan resmi ke status WA / grup / story. <b>Hanya materi resmi PAC/DPC/DPW</b> — jangan sebarkan hoaks. Setiap “Bagikan” dihitung 1.</p>
        </div>
        {TUGAS_SEED.map((item) => (
          <div key={item.id} className="rel-card">
            <div className="rel-card-title">{item.jenis === 'Video' ? '🎬' : item.jenis === 'Poster' ? '🖼️' : '💬'} {item.jenis}</div>
            <p style={{ margin: 0, fontSize: 13 }}>{item.judul}</p>
            <button className="rel-save-btn" onClick={() => bagikanTugas(item)}>📤 Bagikan Sekarang</button>
          </div>
        ))}
        <div className="rel-card accent">
          <div className="rel-card-title">⛔ Jangan Lakukan</div>
          <ul className="rel-mini"><li>Jangan sebarkan isu SARA / hoaks — ini pelanggaran & merugikan partai.</li><li>Jangan kampanye di luar masa kampanye resmi (PKPU).</li><li>Jangan sebar data warga — hanya dengan persetujuan (opt-in).</li></ul>
        </div>
      </main>}

      {tab === 'kunjungan' && <main className="relawan-body">
        <form className="rel-card" onSubmit={tambahKunjungan}>
          <div className="rel-card-title">🏘️ Kunjungan Rumah / Bantu Coklit</div>
          <label className="rel-field"><span>RT/RW atau titik lokasi</span><input value={visit.rtRw} onChange={(e) => setVisit({ ...visit, rtRw: e.target.value })} placeholder="mis. RT 02/RW 03, Dusun Blega Barat" required /></label>
          <label className="rel-field"><span>Keperluan</span><select value={visit.keperluan} onChange={(e) => setVisit({ ...visit, keperluan: e.target.value })}><option value="coklit">Coklit / pendataan warga</option><option value="sosialisasi">Sosialisasi program</option><option value="aspirasi">Serap aspirasi warga</option><option value="jemput-bola">Jemput bola (lansia/disabilitas)</option></select></label>
          <label className="rel-field"><span>Catatan (jumlah KK, temuan, tindak lanjut)</span><textarea rows="2" value={visit.catatan} onChange={(e) => setVisit({ ...visit, catatan: e.target.value })} placeholder="mis. 12 KK ditemui, 3 warga belum terdaftar — sudah dicatat untuk pantarlih" /></label>
          <button className="rel-save-btn" type="submit">💾 Simpan Kunjungan</button>
          <p className="rel-hint">Data tersimpan <b>TERENKRIPSI (AES-256-GCM) di HP ini</b>. Rekap kunjungan tunjukkan ke PAC setempat saat pertemuan — jangan sebar data warga ke grup umum.</p>
        </form>
        <div className="rel-card">
          <div className="rel-card-title">📊 Rekap Anda</div>
          <div className="rel-grid2" style={{ textAlign: 'center' }}>
            <div><b style={{ fontSize: 22 }}>{kunjungan.length}</b><small style={{ display: 'block', color: '#7fd6a4' }}>total kunjungan</small></div>
            <div><b style={{ fontSize: 22 }}>{kunjungan.filter((k) => k.keperluan === 'coklit').length}</b><small style={{ display: 'block', color: '#7fd6a4' }}>kunjungan coklit</small></div>
          </div>
        </div>
        {kunjungan.slice(0, 10).map((k) => (
          <div key={k.id} className="rel-queue-item">
            <div className="rel-queue-head"><b>🏘️ {k.rtRw}</b><span className="rel-status ok">{k.keperluan.toUpperCase()}</span></div>
            <div className="rel-queue-body">{k.catatan || '—'}</div>
            <div className="rel-queue-foot"><small>{new Date(k.created_at).toLocaleString('id-ID')}</small><button className="rel-delete" onClick={() => { const next = kunjungan.filter((x) => x.id !== k.id); setKunjungan(next); persistKunjungan(next); }}>Hapus</button></div>
          </div>
        ))}
      </main>}

      {tab === 'rekrut' && <RekrutTab profile={profile} />}

      {tab === 'antrian' && <main className="relawan-body">
        <div className="rel-card">
          <div className="rel-card-title">📡 Antrian Laporan ({pendingCount} belum tersinkron)</div>
          <div className="rel-mode-row" role="group" aria-label="Mode pelaporan">
            <button type="button" className={'rel-mode-btn' + (mode === 'online' ? ' active' : '')} onClick={() => setMode('online')}>🟢 ONLINE<br /><small>kirim langsung</small></button>
            <button type="button" className={'rel-mode-btn' + (mode === 'offline' ? ' active' : '')} onClick={() => setMode('offline')}>✈️ OFFLINE<br /><small>antre di HP</small></button>
          </div>
          <p className="rel-hint">🔐 Semua laporan &amp; foto tersimpan sebagai <b>envelope AES-256-GCM</b> (kunci non-ekstraksi per perangkat, IndexedDB <code>sigap-offline</code>). Tidak ada konten terbaca sebagai teks — offline maupun online. Transport: HTTPS/TLS + sesi login (RLS).</p>
          <button className="rel-save-btn" onClick={sinkronkan} disabled={syncing || !queueReady}>{!queueReady ? 'Membuka brankas…' : syncing ? 'Menyinkronkan…' : '🔄 Sinkronkan Sekarang'}</button>
          {syncMsg && <p className="rel-hint">{syncMsg}</p>}
        </div>
        {queue.slice().reverse().map((q) => (q.corrupt ? (
          <div key={q.id} className="rel-queue-item">
            <div className="rel-queue-head"><b>⚠️ Laporan tidak bisa didekripsi</b><span className="rel-status wait">RUSAK</span></div>
            <div className="rel-queue-foot"><small>Kunci perangkat berbeda atau data rusak — hapus bila tidak diperlukan.</small><button className="rel-delete" onClick={async () => { await removeReport(q.id); setQueue(queue.filter((x) => x.id !== q.id)); }}>Hapus</button></div>
          </div>
        ) : (
          <div key={q.id} className={'rel-queue-item' + (q.synced ? ' synced' : '')}>
            <div className="rel-queue-head"><b>{q.kind === 'c1' ? `🗳️ C1 — ${q.tps}` : `🚨 ${String(q.category).replace(/_/g, ' ')}`}</b><span className={'rel-status ' + (q.synced ? 'ok' : 'wait')}>{q.synced ? 'TERKIRIM' : 'MENUNGGU'}</span></div>
            <div className="rel-queue-body">{q.kind === 'c1' ? `Suara PPP ${fmt(q.votes)} / sah ${fmt(q.suara_sah)}` : q.description}</div>
            <div className="rel-queue-foot"><small>{new Date(q.created_at).toLocaleString('id-ID')}{q.gps ? ` • GPS ${q.gps.lat},${q.gps.lng}` : ''}{q.sync_error ? ` • ⚠️ ${q.sync_error}` : ''}</small><button className="rel-delete" onClick={async () => { await removeReport(q.id); setQueue(queue.filter((x) => x.id !== q.id)); }}>Hapus</button></div>
          </div>
        )))}
        {queue.length === 0 && <div className="rel-card"><p className="rel-hint">{queueReady ? <>Belum ada laporan. Saat di TPS, gunakan tab <b>Lapor C1</b> — data tersimpan terenkripsi di HP ini.</> : 'Membuka brankas terenkripsi…'}</p></div>}
        {receipts.length > 0 && (
          <div className="rel-card">
            <div className="rel-card-title">🧾 Resi Terkirim ({receipts.length})</div>
            <p className="rel-hint">Hanya id, jenis &amp; waktu — tanpa konten (prinsip data minimization).</p>
            {receipts.slice(0, 5).map((r) => (
              <div key={r.id + (r.synced_at || '')} className="rel-queue-item synced">
                <div className="rel-queue-head"><b>{r.kind === 'c1' ? '🗳️ C1' : '🚨 Insiden'}</b><span className="rel-status ok">TERKIRIM</span></div>
                <div className="rel-queue-foot"><small>{new Date(r.synced_at || r.created_at).toLocaleString('id-ID')}</small></div>
              </div>
            ))}
          </div>
        )}
      </main>}

      {tab === 'ai' && <main className="relawan-body">
        <form className="rel-card" onSubmit={jalankanAi}>
          <div className="rel-card-title">🧠 AI Lapangan — Asisten Pemilu</div>
          <p className="rel-hint" style={{ marginTop: 0 }}>Jalan di HP Anda (offline). Aturan UU 7/2017 &amp; PKPU. Keputusan akhir tetap pada <b>Anda &amp; DPC/DPW</b>.</p>
          <label className="rel-field"><span>Jenis masalah</span><select value={aiForm.category} onChange={(e) => setAiForm({ ...aiForm, category: e.target.value })}>{ELECTION_KB.map((k) => <option key={k.category} value={k.category}>{k.label}</option>)}</select></label>
          <label className="rel-field"><span>Keparahan</span><select value={aiForm.severity} onChange={(e) => setAiForm({ ...aiForm, severity: e.target.value })}>{['info', 'sedang', 'tinggi', 'kritis'].map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
          <label className="rel-field"><span>Kronologi</span><textarea rows="3" value={aiForm.description} onChange={(e) => setAiForm({ ...aiForm, description: e.target.value })} placeholder="apa, siapa, kapan, di mana, bukti yang ada…" required /></label>
          <button className="rel-save-btn" type="submit">Analisis Sekarang</button>
        </form>
        {aiResult && (
          <div className="rel-card" style={{ borderColor: '#7c3aed' }}>
            <div className="rel-card-title">🧠 {aiResult.agentNama}</div>
            <p style={{ fontSize: 13, margin: '4px 0' }}><b>{aiResult.label}</b> — {aiResult.ringkasan}</p>
            <ol className="rel-mini">{aiResult.rekomendasi.map((r, i) => <li key={i}>{r}</li>)}</ol>
            <p className="rel-hint" style={{ margin: '6px 0 0' }}>Regulasi: {aiResult.regulasi.join(' • ')} • Keyakinan AI {aiResult.confidence}%</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              {aiResult.eskalasi.perlu && !aiEscDone && <button className="rel-save-btn danger" onClick={eskalasiAi} disabled={aiEscBusy}>{aiEscBusy ? 'Meneruskan…' : `🚨 Teruskan ke ${aiResult.eskalasi.ke.toUpperCase()} sekarang`}</button>}
              {aiEscDone && <span className="rel-status ok">✓ Eskalasi → {String(aiEscDone).toUpperCase()} tercatat</span>}
            </div>
            <p className="rel-hint">Butuh keputusan di atas wewenang Anda? AI meneruskan otomatis — Anda tetap harus telepon DPC bila kritis.</p>
          </div>
        )}
        <form className="rel-card" onSubmit={tanyaAi}>
          <div className="rel-card-title">❓ Tanya Aturan &amp; Solusi</div>
          <label className="rel-field"><span>Pertanyaan bebas</span><input value={aiAsk} onChange={(e) => setAiAsk(e.target.value)} placeholder="mis. money politics apa yang harus dilakukan?" aria-label="Tanya AI" /></label>
          <button className="rel-save-btn" type="submit">Cari Jawaban</button>
          {aiAnswer === 'none' && <p className="rel-hint">Belum ketemu di basis pengetahuan. Coba kata kunci: money politics, intimidasi, C1, logistik, ASN, APK…</p>}
          {Array.isArray(aiAnswer) && aiAnswer.map((k) => (
            <div key={k.category} style={{ marginTop: 8, borderTop: '1px solid #14532d', paddingTop: 8 }}>
              <b>{k.label}</b>
              <ol className="rel-mini">{k.tindakan.map((t, i) => <li key={i}>{t}</li>)}</ol>
              <p className="rel-hint" style={{ margin: 0 }}>{k.regulasi.join(' • ')}</p>
            </div>
          ))}
        </form>
      </main>}

      {tab === 'chat' && <main className="relawan-body" style={{ padding: '8px 8px 96px' }}>
        <ChatPanel compact />
      </main>}

      {tab === 'panduan' && <main className="relawan-body">
        <div className="rel-card">
          <div className="rel-card-title">📋 SOP Saksi Hari-H</div>
          <ol className="rel-mini">
            <li><b>06.30</b> hadir di TPS: serahkan SK &amp; surat tugas ke KPPS; foto kotak suara sebelum dibuka.</li>
            <li><b>07.00</b> pencoblosan dipantau — catat setiap intimidasi/money politics; foto diam-diam bukti.</li>
            <li><b>13.00</b> penghitungan: cocokkan C1 Plano ↔ C1. <b>Tolak tanda tangan bila tidak cocok.</b></li>
            <li><b>≤14.00</b> foto C1 &amp; kirim via tab <b>Lapor C1</b> + GPS.</li>
            <li><b>Selesai</b> serah terima C1 bermaterai ke DPC — jangan pulang sendiri.</li>
          </ol>
        </div>
        <div className="rel-card">
          <div className="rel-card-title">📘 Aturan Emas (UU 7/2017 &amp; PKPU)</div>
          <ul className="rel-mini">
            <li>Saksi wajib jujur &amp; netral di dalam TPS — <b>dilarang kampanye</b> di lingkungan TPS.</li>
            <li>Uang/barang dari paslon mana pun = money politics — <b>jangan terima</b>, laporkan.</li>
            <li>APK/banner berlogo parpol di luar zona = pelanggaran — laporkan ≤2 jam.</li>
            <li>Pemilih beda dengan DPT/A.DP → jangan dilayani di TPS — bantu arahkan ke TPS yang benar.</li>
          </ul>
        </div>
        <div className="rel-card">
          <div className="rel-card-title">📞 Nomor Darurat</div>
          <ul className="rel-mini">
            <li><b>Bawaslu kab/kota</b> — pelanggaran Pemilu (≤2 jam sejak kejadian).</li>
            <li><b>Sentra Gakkumdu</b> — pidana Pemilu.</li>
            <li><b>DPC wilayah Anda</b> — koordinator saksi (lihat grup WhatsApp DPC).</li>
            <li><b>DPW PPP Jatim</b> — eskalasi: sengketa/kekerasan/logistik.</li>
            <li><b>110</b> Polri — ancaman kekerasan langsung.</li>
          </ul>
        </div>
        <div className="rel-card">
          <div className="rel-card-title">🏛️ Posisi Anda di SIGAP</div>
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.7 }}>DPW Jawa Timur → DPC (kab/kota) → PAC (kecamatan) → Ranting (desa) → <b>Anda: Saksi/Kader TPS</b>.<br />Aplikasi ini terbuka karena peran <b>page_worker</b> terkunci ke TPS tugas Anda — bukan hak akses umum.</p>
          <ul className="rel-mini"><li><b>Peran hanya dari Admin Provinsi</b> (super admin/nasional) lewat menu Pengguna &amp; Peran di dashboard provinsi — tidak diberikan otomatis saat daftar.</li><li>Butuh ubah tugas/TPS atau peran dicabut? Hubungi <b>DPC wilayah Anda</b> / DPW; pencabutan tercatat (<code>revoked_at</code>).</li><li>Tanpa peran, Anda hanya melihat halaman depan — tidak ada data partai.</li></ul>
        </div>
        {(demoMode || (role?.role && PROVINCE_ROLES.includes(role.role)))
          ? <p className="rel-hint" style={{ textAlign: 'center' }}>Pasal lengkap: buka <Link to="/regulasi">Pengetahuan Hukum &amp; PKPU</Link> di panel admin.</p>
          : <p className="rel-hint" style={{ textAlign: 'center' }}>Ringkasan aturan di atas berlaku langsung di TPS — pasal lengkap ada di konsol provinsi.</p>}
      </main>}

      <nav className="relawan-bottom scroll">
        <TabBtn id="beranda" current={tab} onClick={setTab} ico="🏠" label="Beranda" />
        <TabBtn id="sosialisasi" current={tab} onClick={setTab} ico="📣" label="Sebar" />
        <TabBtn id="kunjungan" current={tab} onClick={setTab} ico="🏘️" label="Kunjungan" />
        <TabBtn id="rekrut" current={tab} onClick={setTab} ico="🧭" label="Rekrut" />
        <TabBtn id="c1" current={tab} onClick={setTab} ico="🗳️" label="Lapor C1" />
        <TabBtn id="insiden" current={tab} onClick={setTab} ico="🚨" label="Insiden" />
        <TabBtn id="ai" current={tab} onClick={setTab} ico="🧠" label="AI Lapangan" />
        <TabBtn id="chat" current={tab} onClick={setTab} ico="💬" label="Chat" />
        <TabBtn id="antrian" current={tab} onClick={setTab} ico="📡" label={`Antrian${pendingCount ? ` (${pendingCount})` : ''}`} />
        <TabBtn id="panduan" current={tab} onClick={setTab} ico="📘" label="Panduan" />
      </nav>
    </div>
  );
}
