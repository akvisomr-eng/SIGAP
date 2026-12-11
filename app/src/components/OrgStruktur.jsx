// OrgStruktur.jsx — Struktur Organisasi DPW→DPC→PAC + SK Pengangkatan (lengkap).
// Province: semua wilayah • DPC: DPC + PAC se-kab/kota (edit) • PAC: unitnya sendiri (baca + usulkan).
// Data: core.party_unit + core.party_position (+ core.profile untuk nama pengguna).
// SK: nomor/tanggal/berkas (unggah ke Storage sigap-bukti/org-sk) + riwayat pengurus.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { Kpi, Table, Modal, Field, notify } from './ui.jsx';
import { demoMode, schemaTable, supabase } from '../lib/supabase.js';
import { KABKOTA } from '../lib/demoData.js';
import { CONTOH_KECAMATAN } from '../lib/scope.js';

const LS_DEMO = 'sigap_demo_org_positions';
const JABATAN_SL = ['KETUA UMUM', 'KETUA', 'WAKIL KETUA', 'SEKRETARIS', 'WAKIL SEKRETARIS', 'BENDAHARA', 'WAKIL BENDAHARA', 'KETUA BIDANG', 'SEKRETARIS BIDANG', 'KOORDINATOR', 'ANGGOTA'];

const loadLs = (k) => { try { const raw = localStorage.getItem(k); const a = raw ? JSON.parse(raw) : null; return Array.isArray(a) ? a : null; } catch { return null; } };
const saveLs = (k, rows) => { try { localStorage.setItem(k, JSON.stringify(rows)); } catch {} };

const coreJabatan = (t) => /^(ketua umum|ketua|wakil ketua|sekretaris|wakil sekretaris|bendahara|wakil bendahara)$/i.test(String(t || '').trim());

export default function OrgStruktur({ mode = 'province' }) {
  const { role, session } = useAuth();
  const ctx = useOutletContext();
  const effRegency = ctx?.effRegency ?? null;
  const kecamatan = ctx?.kecamatan ?? null;
  const lockedSubdistrict = ctx?.lockedSubdistrict ?? null;

  const roleName = role?.role || (demoMode ? 'super_admin' : '');
  const isProvince = ['super_admin', 'national_admin', 'province_coordinator'].includes(roleName) || demoMode;
  const canEditUnit = (u) => {
    if (demoMode) return true;
    if (['super_admin', 'national_admin', 'province_coordinator'].includes(roleName)) return true;
    if (mode === 'dpc' && ['district_coordinator'].includes(roleName)) return Number(u.regency_id) === Number(effRegency);
    return false; // PAC: hanya baca — usulkan perubahan ke DPC/DPW
  };

  const [units, setUnits] = useState([]);
  const [positions, setPositions] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [editing, setEditing] = useState(null); // position | { party_unit_id } (baru)
  const [skUploading, setSkUploading] = useState(false);
  const [form, setForm] = useState({});

  // ---------- Demo seed ----------
  const demoUnits = useMemo(() => {
    const list = [{ id: 'dpw', parent_id: null, level: 'dpw', code: 'DPW-JTM', name: 'DPW PPP Jawa Timur', regency_id: null, subdistrict_id: null }];
    for (const k of KABKOTA) list.push({ id: 'dpc-' + k.id, parent_id: 'dpw', level: 'dpc', code: 'DPC-' + k.id, name: 'DPC PPP ' + k.name, regency_id: k.id, subdistrict_id: null });
    for (const [rid, listKec] of Object.entries(CONTOH_KECAMATAN)) for (const kec of listKec) list.push({ id: `pac-${rid}-${kec}`, parent_id: 'dpc-' + rid, level: 'pac', code: 'PAC-' + kec.toUpperCase(), name: 'PAC PPP ' + kec, regency_id: Number(rid), subdistrict_id: null });
    return list;
  }, []);
  const demoSeedPositions = () => ([
    { id: 'demo-1', party_unit_id: 'dpc-3526', title: 'KETUA', holder_name: '[CONTOH] Ketua DPC Bangkalan', user_id: null, term_start: '2025-08-15', term_end: '2030-08-15', is_current: true, sk_number: '01/SK/DPW-PPP/VIII/2025', sk_date: '2025-08-15', sk_url: null, sk_notes: 'SK DPW — ilustrasi' },
    { id: 'demo-2', party_unit_id: 'dpc-3526', title: 'SEKRETARIS', holder_name: '[CONTOH] Sekretaris DPC', user_id: null, term_start: '2025-08-15', term_end: '2030-08-15', is_current: true, sk_number: '02/SK/DPW-PPP/VIII/2025', sk_date: '2025-08-15', sk_url: null, sk_notes: 'SK DPW — ilustrasi' },
    { id: 'demo-3', party_unit_id: 'dpc-3526', title: 'BENDAHARA', holder_name: '[CONTOH] Bendahara DPC', user_id: null, term_start: null, term_end: null, is_current: true, sk_number: null, sk_date: null, sk_url: null, sk_notes: 'Belum ada SK — WAJIB terbitkan' },
  ]);

  const reload = useCallback(async () => {
    setLoading(true);
    if (demoMode) {
      let list = demoUnits;
      if (mode === 'dpc') list = demoUnits.filter((u) => (u.level === 'dpc' && Number(u.regency_id) === Number(effRegency)) || (u.level === 'pac' && Number(u.regency_id) === Number(effRegency)));
      if (mode === 'pac') list = demoUnits.filter((u) => u.level === 'pac' && String(u.name).toLowerCase().includes(String(kecamatan || '').toLowerCase()));
      setUnits(list);
      setPositions(loadLs(LS_DEMO) || demoSeedPositions());
      setProfiles([]);
      setLoading(false);
      return;
    }
    const { data: uData, error: uErr } = await schemaTable('core', 'party_unit').select('*').eq('is_active', true).limit(500);
    if (uErr) { notify('Gagal memuat party_unit: ' + uErr.message, 'error'); setLoading(false); return; }
    let list = uData || [];
    if (mode === 'dpc') list = list.filter((u) => (u.level === 'dpc' || u.level === 'pac') && Number(u.regency_id) === Number(effRegency));
    else if (mode === 'pac') {
      if (lockedSubdistrict) list = list.filter((u) => u.level === 'pac' && Number(u.subdistrict_id) === Number(lockedSubdistrict));
      else list = list.filter((u) => u.level === 'pac' && String(u.name).toLowerCase().includes(String(kecamatan || '').toLowerCase()));
    }
    setUnits(list);
    const ids = list.map((u) => u.id);
    if (ids.length) {
      const { data: pData, error: pErr } = await schemaTable('core', 'party_position').select('*').in('party_unit_id', ids).order('is_current', { ascending: false });
      if (pErr) notify('Gagal memuat pengurus: ' + pErr.message, 'error');
      setPositions(pData || []);
    } else { setPositions([]); }
    // Daftar pengguna untuk dropdown "pengurus dari akun" (seluruh profil aktif)
    const { data: prof } = await schemaTable('core', 'profile').select('user_id, full_name, email, phone').eq('is_active', true).limit(200);
    setProfiles(prof || []);
    setLoading(false);
  }, [mode, effRegency, kecamatan, lockedSubdistrict, demoMode, demoUnits]);

  useEffect(() => { reload(); }, [reload]);

  const profileById = useMemo(() => new Map(profiles.map((p) => [p.user_id, p])), [profiles]);
  const unitById = useMemo(() => new Map(units.map((u) => [String(u.id), u])), [units]);
  const visiblePositions = positions.filter((p) => showHistory ? true : p.is_current);
  const byUnit = useMemo(() => {
    const m = new Map();
    for (const p of visiblePositions) { const k = String(p.party_unit_id); if (!m.has(k)) m.set(k, []); m.get(k).push(p); }
    return m;
  }, [visiblePositions]);

  const missingSK = useMemo(() => units.filter((u) => {
    const ps = (positions || []).filter((p) => String(p.party_unit_id) === String(u.id) && p.is_current);
    return ['KETUA', 'KETUA UMUM', 'SEKRETARIS', 'BENDAHARA'].some((jab) => {
      const p = ps.find((x) => String(x.title).toUpperCase() === jab);
      return !p || !p.sk_number;
    });
  }).length, [units, positions]);

  const openNew = (unit) => {
    setEditing({ party_unit_id: unit.id });
    setForm({ title: 'KETUA', useAccount: 'no', user_id: '', holder_name: '', term_start: '', term_end: '', sk_number: '', sk_date: '', sk_url: '', sk_notes: '' });
  };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ title: p.title, useAccount: p.user_id ? 'yes' : 'no', user_id: p.user_id || '', holder_name: p.holder_name || '', term_start: p.term_start || '', term_end: p.term_end || '', sk_number: p.sk_number || '', sk_date: p.sk_date || '', sk_url: p.sk_url || '', sk_notes: p.sk_notes || '' });
  };

  const uploadSk = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { notify('Maks 5 MB', 'error'); return; }
    if (demoMode) { setForm((f) => ({ ...f, sk_url: `org-sk/contoh-${file.name}` })); notify('Mode demo: nama berkas dicatat'); return; }
    setSkUploading(true);
    const ext = (file.name.split('.').pop() || 'pdf').toLowerCase();
    const path = `org-sk/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from('sigap-bukti').upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });
    setSkUploading(false);
    if (error) { notify('Gagal unggah SK: ' + error.message, 'error'); return; }
    const url = supabase.storage.from('sigap-bukti').getPublicUrl(path).data.publicUrl;
    setForm((f) => ({ ...f, sk_url: url }));
    notify('Berkas SK terunggah ✓');
  };

  const save = async () => {
    const title = String(form.title || '').trim().toUpperCase();
    if (title.length < 2) { notify('Jabatan wajib', 'error'); return; }
    const holderName = form.useAccount === 'yes' ? null : String(form.holder_name || '').trim();
    const userId = form.useAccount === 'yes' ? (form.user_id || null) : null;
    if (form.useAccount === 'yes' && !userId) { notify('Pilih pengguna, atau ganti ke "nama bebas"', 'error'); return; }
    if (form.useAccount === 'no' && !holderName) { notify('Isi nama pengurus', 'error'); return; }
    const payload = { party_unit_id: editing.party_unit_id ?? editing.id, title, user_id: userId, holder_name: holderName, term_start: form.term_start || null, term_end: form.term_end || null, is_current: true, sk_number: form.sk_number || null, sk_date: form.sk_date || null, sk_url: form.sk_url || null, sk_notes: form.sk_notes || null };
    if (demoMode) {
      const cur = loadLs(LS_DEMO) || demoSeedPositions();
      // Satu kursi = satu pemegang aktif: pemegang jabatan sama di unit sama dinaikkan ke riwayat
      const seatKey = (x) => String(x.party_unit_id) + '|' + String(x.title).toUpperCase();
      const demoted = cur.map((x) => (!editing?.id && String(x.party_unit_id) === String(payload.party_unit_id) && String(x.title).toUpperCase() === title && x.is_current ? { ...x, is_current: false } : x));
      const next = editing?.id ? demoted.map((p) => (String(p.id) === String(editing.id) ? { ...p, ...payload } : p)) : [...demoted, { id: 'demo-' + Date.now(), ...payload }];
      saveLs(LS_DEMO, next);
      notify('Pengurus tersimpan (demo)'); setEditing(null); reload(); return;
    }
    const unitId = payload.party_unit_id;
    // Nonaktifkan pemegang jabatan yang sama di unit yang sama (satu kursi = satu pemegang aktif)
    {
      let q = schemaTable('core', 'party_position').update({ is_current: false }).eq('party_unit_id', unitId).eq('title', title).eq('is_current', true);
      if (editing?.id) q = q.neq('id', editing.id);
      await q;
    }
    const q = editing?.id
      ? schemaTable('core', 'party_position').update(payload).eq('id', editing.id)
      : schemaTable('core', 'party_position').insert(payload);
    const { error } = await q;
    if (error) { notify('Gagal simpan: ' + error.message, 'error'); return; }
    notify(editing?.id ? 'Pengurus diperbarui ✓' : 'Pengurus ditambahkan ✓');
    setEditing(null); reload();
  };

  const toggleCurrent = async (p) => {
    if (demoMode) { const cur = loadLs(LS_DEMO) || demoSeedPositions(); saveLs(LS_DEMO, cur.map((x) => (String(x.id) === String(p.id) ? { ...x, is_current: !x.is_current } : x))); reload(); return; }
    const { error } = await schemaTable('core', 'party_position').update({ is_current: !p.is_current }).eq('id', p.id);
    if (error) notify('Gagal: ' + error.message, 'error'); else { notify(p.is_current ? 'Dinonaktifkan (masuk riwayat)' : 'Diaktifkan kembali'); reload(); }
  };
  const removeForever = async (p) => {
    if (!isProvince && !demoMode) { notify('Hapus permanen hanya untuk Admin Provinsi', 'error'); return; }
    if (!window.confirm('Hapus permanen pengurus ini dari database? (Undo tidak tersedia)')) return;
    if (demoMode) { const cur = loadLs(LS_DEMO) || demoSeedPositions(); saveLs(LS_DEMO, cur.filter((x) => String(x.id) !== String(p.id))); reload(); return; }
    const { error } = await schemaTable('core', 'party_position').delete().eq('id', p.id);
    if (error) notify('Gagal: ' + error.message, 'error'); else { notify('Terhapus permanen', 'warn'); reload(); }
  };

  const levelLabel = { dpw: 'DPW (Provinsi)', dpc: 'DPC (Kab/Kota)', pac: 'PAC (Kecamatan)', ranting: 'Ranting (Desa)' };
  const grouped = useMemo(() => {
    const order = ['dpw', 'dpc', 'pac'];
    const m = new Map();
    for (const u of units) { const k = u.level; if (!m.has(k)) m.set(k, []); m.get(k).push(u); }
    return order.filter((k) => m.has(k)).map((k) => ({ level: k, units: m.get(k).sort((a, b) => String(a.name).localeCompare(String(b.name))) }));
  }, [units]);

  return (
    <>
      <div className="kpis">
        <Kpi label="Unit organisasi" value={units.length} sub={mode === 'province' ? 'semua tingkat' : mode === 'dpc' ? 'DPC + PAC se-wilayah' : 'unit Anda'} />
        <Kpi label="Kursi terisi" value={positions.filter((p) => p.is_current).length} sub="pengurus aktif" tone="good" />
        <Kpi label="Kursi inti tanpa SK" value={missingSK} sub="Ketua/Sekretaris/Bendahara" tone={missingSK ? 'red' : 'good'} />
        <Kpi label="Mode" value={demoMode ? 'DEMO' : 'LIVE'} sub={demoMode ? 'data ilustrasi' : 'core.party_unit'} />
      </div>

      <div className="alert info"><b>SK Pengangkatan.</b> Setiap pengurus wajib punya: jabatan, pemegang (akun/nama), periode, dan <b>SK (nomor + tanggal + berkas)</b>. {mode === 'pac' ? 'PAC: lihat & usulkan koreksi ke DPC/DPW — perubahan hanya oleh DPC/Admin Provinsi.' : 'Perubahan hanya oleh Admin Provinsi & Koordinator DPC (untuk wilayahnya). Saksi/pengurus tanpa SK = rantai komando tidak sah.'}</div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Bagan Pengurus + SK</h2>
          <span style={{ display: 'inline-flex', gap: 8 }}>
            <button className="btn secondary small" onClick={() => setShowHistory((v) => !v)}>{showHistory ? 'Sembunyikan riwayat' : 'Tampilkan riwayat pengurus'}</button>
            <button className="btn secondary small" onClick={reload}>↻ Muat ulang</button>
          </span>
        </div>
        {loading && <p className="mut">Memuat…</p>}
        {grouped.map(({ level, units: list }) => (
          <div key={level} style={{ marginTop: 14 }}>
            <h3 style={{ color: '#fcd34d', borderBottom: '1px solid #334155', paddingBottom: 6 }}>{levelLabel[level] || level.toUpperCase()} ({list.length})</h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {list.map((u) => {
                const ps = (byUnit.get(String(u.id)) || []);
                const canEdit = canEditUnit(u);
                return (
                  <div key={u.id} style={{ border: '1px solid #1e3a8a', borderRadius: 12, padding: 12, background: '#0d1b35' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                      <div><b>{u.name}</b> <span className="mut small">{u.code}</span></div>
                      {canEdit && <button className="btn small" onClick={() => openNew(u)}>+ Pengurus / SK</button>}
                    </div>
                    {ps.length === 0 && <p className="mut small" style={{ margin: '8px 0 0' }}>Belum ada pengurus tercatat{showHistory ? '' : ' (atau semua nonaktif)'} — klik{' '}{canEdit ? '“+ Pengurus / SK”' : 'hubungi DPC/DPW'}.</p>}
                    {ps.length > 0 && (
                      <Table>
                        <thead><tr><th>Jabatan</th><th>Nama</th><th>Periode</th><th>SK</th><th></th></tr></thead>
                        <tbody>
                          {ps.map((p) => { const prof = p.user_id ? profileById.get(p.user_id) : null; const nama = prof?.full_name || p.holder_name || '—'; const core = coreJabatan(p.title); return (
                            <tr key={p.id} style={{ opacity: p.is_current ? 1 : 0.55 }}>
                              <td><b>{p.title}</b>{core && !p.sk_number && <span className="badge" style={{ marginLeft: 6, background: '#ef4444', color: '#fff' }}>TANPA SK</span>}</td>
                              <td>{nama}{prof?.email && <div className="mut" style={{ fontSize: 10 }}>{prof.email}{prof.phone ? ` • ${prof.phone}` : ''}</div>}</td>
                              <td className="small">{p.term_start || '—'} → {p.term_end || 'sekarang'}</td>
                              <td className="small">{p.sk_number ? <><b>{p.sk_number}</b><div className="mut" style={{ fontSize: 10 }}>{p.sk_date || ''}</div>{p.sk_url && <a href={p.sk_url} target="_blank" rel="noreferrer" className="btn secondary small" style={{ marginTop: 4 }}>📄 Lihat SK</a>}</> : <span className="mut">belum ada SK</span>}</td>
                              <td>{canEdit && <span style={{ display: 'inline-flex', gap: 6 }}>
                                <button className="btn secondary small" onClick={() => openEdit(p)}>✏️</button>
                                <button className="btn secondary small" title={p.is_current ? 'Nonaktifkan (riwayat)' : 'Aktifkan kembali'} onClick={() => toggleCurrent(p)}>{p.is_current ? '⏸' : '▶'}</button>
                                {isProvince && <button className="btn danger small" onClick={() => removeForever(p)}>🗑</button>}
                              </span>}</td>
                            </tr>
                          ); })}
                        </tbody>
                      </Table>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <Modal title={editing.id ? 'Edit Pengurus' : 'Tambah Pengurus / SK'} onClose={() => setEditing(null)} wide footer={(
          <>
            <button className="btn secondary" onClick={() => setEditing(null)}>Batal</button>
            <button className="btn" onClick={save}>💾 Simpan</button>
          </>
        )}>
          <div className="form-grid">
            <Field label="Jabatan"><input list="jabatan-list" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ketik/pilih…" /><datalist id="jabatan-list">{JABATAN_SL.map((j) => <option key={j} value={j} />)}</datalist></Field>
            <Field label="Mengisi kursi di"><input value={unitById.get(String(editing.party_unit_id ?? editing.id))?.name || '—'} disabled /></Field>
            <Field label="Sumber nama"><select value={form.useAccount || 'no'} onChange={(e) => setForm({ ...form, useAccount: e.target.value })}><option value="no">Nama bebas (belum punya akun)</option><option value="yes">Pengguna terdaftar</option></select></Field>
            {form.useAccount === 'yes'
              ? <Field label="Pengguna"><select value={form.user_id || ''} onChange={(e) => setForm({ ...form, user_id: e.target.value })}><option value="">— pilih —</option>{profiles.length === 0 && <option value="">(daftar pengguna belum dimuat / kosong)</option>}{profiles.map((p) => <option key={p.user_id} value={p.user_id}>{p.full_name || p.email || p.user_id}</option>)}</select></Field>
              : <Field label="Nama pengurus"><input value={form.holder_name || ''} onChange={(e) => setForm({ ...form, holder_name: e.target.value })} placeholder="mis. H. Ahmad (belum punya akun)" /></Field>}
            <Field label="Periode mulai"><input type="date" value={form.term_start || ''} onChange={(e) => setForm({ ...form, term_start: e.target.value })} /></Field>
            <Field label="Periode selesai"><input type="date" value={form.term_end || ''} onChange={(e) => setForm({ ...form, term_end: e.target.value })} /></Field>
            <Field label="No. SK Pengangkatan"><input value={form.sk_number || ''} onChange={(e) => setForm({ ...form, sk_number: e.target.value })} placeholder="mis. 01/SK/DPW-PPP/VIII/2026" /></Field>
            <Field label="Tanggal SK"><input type="date" value={form.sk_date || ''} onChange={(e) => setForm({ ...form, sk_date: e.target.value })} /></Field>
            <Field label="Berkas SK (PDF/JPG ≤5MB)" span2><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={uploadSk} />{skUploading && <small className="mut">Mengunggah…</small>}{form.sk_url && <small><a href={form.sk_url} target="_blank" rel="noreferrer">✓ Berkas tersimpan — buka</a></small>}</Field>
            <Field label="Atau tautan SK (opsional)" span2><input value={form.sk_url || ''} onChange={(e) => setForm({ ...form, sk_url: e.target.value })} placeholder="https://… (Drive/Dropbox/dll)" /></Field>
            <Field label="Catatan penerbit SK" span2><input value={form.sk_notes || ''} onChange={(e) => setForm({ ...form, sk_notes: e.target.value })} placeholder="mis. terbit oleh DPW, menetapkan mulai 15 Agt 2025" /></Field>
          </div>
          <p className="mut small" style={{ marginTop: 8 }}>Kelengkapan SK = syarat keabsahan rantai komando &amp; pencairan bantuan/atribut. Satu kursi = satu pemegang aktif; yang lama otomatis masuk riwayat.</p>
        </Modal>
      )}
    </>
  );
}
