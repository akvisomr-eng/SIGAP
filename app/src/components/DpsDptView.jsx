// DpsDptView — halaman bersama DPS & DPT per TPS untuk portal DPC dan PAC.
// Data LIVE dari ref.tps ⋈ ref.village ⋈ ref.subdistrict + ref.dps_tps / ref.dpt_tps,
// tersinkron REALTIME (postgres_changes) antar perangkat tanpa reload.
// Mode demo: data contoh [ILUSTRASI] + persist localStorage.
// PAC = mode baca (hierarki: PAC usulan → DPC verifikasi → DPW tetapkan).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Kpi, Table, ProgressBar, downloadCSV, notify, Modal, Field } from './ui.jsx';
import { useAuth } from '../lib/auth.jsx';
import { demoMode, schemaTable } from '../lib/supabase.js';
import { useRealtime } from '../lib/useRealtime.js';
import { DPT_TPS_2029, fmt } from '../lib/demoData.js';

const ELECTION_2029 = 2;
const DPT_LS = 'sigap_demo_dpt_tps_2029';
const DPS_LS = 'sigap_demo_dps_tps_2029';
const ESTIMASI_FACTOR = 0.962; // [ESTIMASI] pratinjau bila tabel dps_tps belum ada / dps kosong — BUKAN angka KPU

const loadLs = (key) => { try { const raw = localStorage.getItem(key); const arr = raw ? JSON.parse(raw) : null; return Array.isArray(arr) ? arr : null; } catch { return null; } };
const saveLs = (key, rows) => { try { localStorage.setItem(key, JSON.stringify(rows)); } catch {} };

// Demo seed: turunan dari DPT_TPS_2029 (data ilustrasi)
const demoSeed = () => {
  const dpt = loadLs(DPT_LS) || DPT_TPS_2029.map((r) => ({ ...r }));
  const dps = loadLs(DPS_LS) || dpt.map((r) => ({
    id: 'dps-' + r.id, code: r.code, name: r.name, village: r.village, regency: r.regency,
    dps_laki: Math.round((Number(r.dpt_laki) || 0) * ESTIMASI_FACTOR),
    dps_perempuan: Math.round((Number(r.dpt_perempuan) || 0) * ESTIMASI_FACTOR),
    source: 'coklit',
  }));
  return { dpt, dps };
};

export default function DpsDptView({ mode = 'dpc' }) {
  const { role } = useAuth();
  const { kab, effRegency, kecamatan, lockedSubdistrict } = useOutletContext();
  const isPac = mode === 'pac';
  const canEdit = demoMode
    ? !isPac
    : !!role && ['super_admin', 'national_admin', 'province_coordinator', 'district_coordinator'].includes(role.role);

  const [rows, setRows] = useState([]);
  const [dpsAvailable, setDpsAvailable] = useState(true);
  const [loading, setLoading] = useState(!demoMode);
  const [liveErr, setLiveErr] = useState(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ dps_laki: 0, dps_perempuan: 0, dpt_laki: 0, dpt_perempuan: 0, source: 'manual', notes: '' });
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState(null);

  const regencyKey = String(effRegency || '').slice(0, 4);

  const reload = useCallback(async () => {
    if (demoMode) {
      const { dpt, dps } = demoSeed();
      const dpsByCode = new Map(dps.map((r) => [String(r.code).toLowerCase(), r]));
      let merged = dpt.map((r) => {
        const d = dpsByCode.get(String(r.code).toLowerCase()) || {};
        return {
          tps_id: r.tps_id ?? r.id, code: r.code || '—', name: r.name || r.desa || '—', village: r.village || r.desa || '—', subdistrict: r.kecamatan || '—',
          regency: String(r.regency || regencyKey),
          dpt_laki: Number(r.dpt_laki) || 0, dpt_perempuan: Number(r.dpt_perempuan) || 0, dptSource: r.source,
          dps_laki: Number(d.dps_laki) || 0, dps_perempuan: Number(d.dps_perempuan) || 0, dpsSource: d.source || 'coklit',
        };
      });
      merged = merged.filter((r) => String(r.regency).slice(0, 4) === regencyKey);
      if (isPac && kecamatan) {
        const kec = String(kecamatan).toLowerCase();
        const scoped = merged.filter((r) => String(r.village || '').toLowerCase().includes(kec));
        if (scoped.length) merged = scoped;
      }
      setRows(merged);
      setDpsAvailable(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setLiveErr(null);
    try {
      const [t, v, sd, dptR, dpsR] = await Promise.all([
        schemaTable('ref', 'tps').select('id, code, name, dpt_count, village_id').limit(20000),
        schemaTable('ref', 'village').select('id, name, subdistrict_id').limit(20000),
        schemaTable('ref', 'subdistrict').select('id, name, regency_id').limit(2000),
        schemaTable('ref', 'dpt_tps').select('tps_id, dpt_laki, dpt_perempuan, source').eq('election_id', ELECTION_2029).limit(20000),
        schemaTable('ref', 'dps_tps').select('tps_id, dps_laki, dps_perempuan, source').eq('election_id', ELECTION_2029).limit(20000),
      ]);
      if (t.error) throw new Error('ref.tps: ' + t.error.message);
      const villageById = new Map((v.data || []).map((x) => [x.id, x]));
      const subById = new Map((sd.data || []).map((x) => [x.id, x]));
      const dptByTps = new Map((dptR.data || []).map((x) => [x.tps_id, x]));
      if (dpsR.error) setDpsAvailable(false); else setDpsAvailable(true);
      const dpsByTps = new Map((dpsR.data || []).map((x) => [x.tps_id, x]));
      let merged = (t.data || []).map((tp) => {
        const vil = villageById.get(tp.village_id);
        const sub = vil ? subById.get(vil.subdistrict_id) : null;
        const dpt = dptByTps.get(tp.id);
        const dps = dpsByTps.get(tp.id);
        const dL = dps ? Number(dps.dps_laki) || 0 : null;
        const dP = dps ? Number(dps.dps_perempuan) || 0 : null;
        return {
          tps_id: tp.id, code: tp.code || ('TPS #' + tp.id), name: tp.name || tp.code, village: vil?.name || '—',
          subdistrict: sub?.name || '—', subdistrict_id: sub?.id ?? null, regency_id: sub?.regency_id ?? null,
          dpt_laki: dpt ? Number(dpt.dpt_laki) || 0 : 0, dpt_perempuan: dpt ? Number(dpt.dpt_perempuan) || 0 : 0, dptSource: dpt?.source || null,
          dps_laki: dL ?? Math.round((dpt ? Number(dpt.dpt_laki) || 0 : Number(tp.dpt_count) || 0) * ESTIMASI_FACTOR),
          dps_perempuan: dP ?? Math.round((dpt ? Number(dpt.dpt_perempuan) || 0 : Number(tp.dpt_count) || 0) * ESTIMASI_FACTOR),
          dpsSource: dps?.source || (dps ? null : 'estimasi'),
        };
      });
      merged = merged.filter((r) => Number(r.regency_id) === Number(effRegency));
      if (isPac && lockedSubdistrict) merged = merged.filter((r) => Number(r.subdistrict_id) === Number(lockedSubdistrict));
      else if (isPac && kecamatan && kecamatan !== '—') {
        const kec = String(kecamatan).toLowerCase();
        const scoped = merged.filter((r) => String(r.subdistrict).toLowerCase().includes(kec));
        if (scoped.length) merged = scoped;
      }
      setRows(merged);
    } catch (err) {
      setLiveErr(String(err?.message || err));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [demoMode, regencyKey, effRegency, isPac, kecamatan, lockedSubdistrict]);

  useEffect(() => { reload(); }, [reload]);

  // Realtime: INSERT/UPDATE/DELETE pada ref.dps_tps / ref.dpt_tps memicu reload (debounce 300 ms)
  useRealtime([{ schema: 'ref', table: 'dps_tps' }, { schema: 'ref', table: 'dpt_tps' }], reload);

  const filtered = useMemo(() => rows.filter((r) => {
    if (!q) return true;
    return `${r.code} ${r.name} ${r.village} ${r.subdistrict}`.toLowerCase().includes(q.toLowerCase());
  }), [rows, q]);

  const totDps = filtered.reduce((a, r) => a + (Number(r.dps_laki) || 0) + (Number(r.dps_perempuan) || 0), 0);
  const totDpt = filtered.reduce((a, r) => a + (Number(r.dpt_laki) || 0) + (Number(r.dpt_perempuan) || 0), 0);
  const covDps = filtered.filter((r) => (Number(r.dps_laki) || 0) + (Number(r.dps_perempuan) || 0) > 0).length;
  const covDpt = filtered.filter((r) => (Number(r.dpt_laki) || 0) + (Number(r.dpt_perempuan) || 0) > 0).length;

  const breakdown = useMemo(() => {
    const map = new Map();
    for (const r of filtered) {
      const key = isPac ? (r.village || '—') : (r.subdistrict || '—');
      const cur = map.get(key) || { wilayah: key, tps: 0, dps: 0, dpt: 0 };
      cur.tps += 1;
      cur.dps += (Number(r.dps_laki) || 0) + (Number(r.dps_perempuan) || 0);
      cur.dpt += (Number(r.dpt_laki) || 0) + (Number(r.dpt_perempuan) || 0);
      map.set(key, cur);
    }
    return [...map.values()].sort((a, b) => b.dps - a.dps);
  }, [filtered, isPac]);

  const openEdit = (r) => {
    setEditing(r);
    setForm({ dps_laki: r.dps_laki, dps_perempuan: r.dps_perempuan, dpt_laki: r.dpt_laki, dpt_perempuan: r.dpt_perempuan, source: 'manual', notes: '' });
  };

  const saveEdit = async () => {
    const dL = Math.max(0, Number(form.dps_laki) || 0);
    const dP = Math.max(0, Number(form.dps_perempuan) || 0);
    const tL = Math.max(0, Number(form.dpt_laki) || 0);
    const tP = Math.max(0, Number(form.dpt_perempuan) || 0);
    if (demoMode) {
      const dps = (loadLs(DPS_LS) || demoSeed().dps).map((r) => (String(r.code).toLowerCase() === String(editing.code).toLowerCase() ? { ...r, dps_laki: dL, dps_perempuan: dP, source: form.source } : r));
      const dpt = (loadLs(DPT_LS) || DPT_TPS_2029.map((r) => ({ ...r }))).map((r) => (String(r.code).toLowerCase() === String(editing.code).toLowerCase() ? { ...r, dpt_laki: tL, dpt_perempuan: tP, source: form.source } : r));
      saveLs(DPS_LS, dps); saveLs(DPT_LS, dpt);
      notify('DPS & DPT tersimpan (lokal, mode demo)');
      setEditing(null); reload();
      return;
    }
    const notas = form.notes?.trim() || null;
    const src = form.source;
    const up1 = await schemaTable('ref', 'dps_tps').upsert({ election_id: ELECTION_2029, tps_id: editing.tps_id, dps_laki: dL, dps_perempuan: dP, source: src, notes: notas, imported_at: new Date().toISOString() }, { onConflict: 'election_id,tps_id' });
    if (up1.error) { notify('Gagal simpan DPS: ' + up1.error.message, 'error'); return; }
    const up2 = await schemaTable('ref', 'dpt_tps').upsert({ election_id: ELECTION_2029, tps_id: editing.tps_id, dpt_laki: tL, dpt_perempuan: tP, source: src, notes: notas, imported_at: new Date().toISOString() }, { onConflict: 'election_id,tps_id' });
    if (up2.error) { notify('DPS tersimpan, DPT gagal: ' + up2.error.message, 'error'); setEditing(null); reload(); return; }
    notify('DPS & DPT tersinkron ke server ✓');
    setEditing(null);
    reload();
  };

  const doImport = async () => {
    setImportMsg(null);
    const lines = importText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) { setImportMsg('Tempel minimal 1 baris: kode_tps,dps_laki,dps_perempuan'); return; }
    let ok = 0, fail = 0;
    if (demoMode) {
      const base = loadLs(DPS_LS) || demoSeed().dps;
      const byCode = new Map(base.map((r) => [String(r.code).toLowerCase(), r]));
      const next = [...base];
      for (const line of lines) {
        const [code, lRaw, pRaw] = line.split(/[,;\t]/).map((s) => (s || '').trim());
        const dL = Number(lRaw), dP = Number(pRaw);
        if (!code || !Number.isFinite(dL) || !Number.isFinite(dP)) { fail += 1; continue; }
        const cur = byCode.get(code.toLowerCase());
        if (cur) Object.assign(cur, { dps_laki: Math.max(0, dL), dps_perempuan: Math.max(0, dP), source: 'import_kpu' });
        else next.push({ id: 'imp-' + Date.now() + '-' + ok, code, name: code, village: '—', regency: regencyKey, dps_laki: Math.max(0, dL), dps_perempuan: Math.max(0, dP), source: 'import_kpu' });
        ok += 1;
      }
      saveLs(DPS_LS, next);
    } else {
      const tpsAll = await schemaTable('ref', 'tps').select('id, code').limit(20000);
      const byCode = new Map((tpsAll.data || []).map((t) => [String(t.code || '').toLowerCase(), t]));
      for (const line of lines) {
        const [code, lRaw, pRaw] = line.split(/[,;\t]/).map((s) => (s || '').trim());
        const dL = Number(lRaw), dP = Number(pRaw);
        const tps = byCode.get(String(code || '').toLowerCase());
        if (!tps || !Number.isFinite(dL) || !Number.isFinite(dP)) { fail += 1; continue; }
        const { error } = await schemaTable('ref', 'dps_tps').upsert(
          { election_id: ELECTION_2029, tps_id: tps.id, dps_laki: Math.max(0, dL), dps_perempuan: Math.max(0, dP), source: 'import_kpu', import_batch: 'WEB-' + Date.now() },
          { onConflict: 'election_id,tps_id' }
        );
        if (error) fail += 1; else ok += 1;
      }
    }
    setImportMsg(`Impor DPS: ${ok} baris tersimpan, ${fail} ditolak.`);
    if (ok) { setImportText(''); notify(`${ok} baris DPS terimpor`); reload(); }
  };

  return (
    <>
      <div className="alert info">
        <b>DPS &amp; DPT per TPS — 2029.</b> DPT = <b>ESTIMASI</b> (baseline 2024; nasional 204.588.719, Jatim 31.402.838) dan DPS = <b>menunggu penetapan KPU</b>. Sumber resmi: cekdptonline.kpu.go.id. Situs ini <b>bukan situs resmi KPU/partai</b>; angka untuk perencanaan internal pemenangan.
        {!demoMode && <> • <span className="mut">Data tersambung ke server dan tersinkron <b>realtime</b> antar perangkat (DPC ↔ PAC ↔ Provinsi).</span></>}
      </div>
      {isPac && <div className="alert"><b>Mode baca — PAC.</b> PAC mengusulkan &amp; mencoklit → <b>DPC memverifikasi dan mengisi</b> → DPW menetapkan. Hubungi DPC wilayah Anda untuk koreksi data.</div>}
      {!dpsAvailable && <div className="alert warn"><b>Tabel <code>ref.dps_tps</code> belum tersedia di server.</b> Menampilkan <b>ESTIMASI pratinjau</b> (±96,2% × DPT, bukan angka KPU). Jalankan migrasi <code>20261210130000_dps_dpt_realtime.sql</code> lalu impor DPS resmi via CSV di bawah — tampilan akan berubah menjadi data sebenarnya secara realtime.</div>}
      {liveErr && <div className="alert">Gagal memuat data live: {liveErr}</div>}

      <div className="kpis">
        <Kpi label="Total DPS" value={loading ? '…' : fmt(totDps)} sub={dpsAvailable ? 'Daftar Pemilih Sementara' : 'ESTIMASI pratinjau'} tone="gold" />
        <Kpi label="Total DPT" value={loading ? '…' : fmt(totDpt)} sub="ESTIMASI baseline 2024" />
        <Kpi label="Selisih DPS−DPT" value={loading ? '…' : fmt(totDps - totDpt)} sub="indikasi jumlah yang belum tetap" tone={totDps - totDpt >= 0 ? 'good' : 'red'} />
        <Kpi label="TPS ter-cover DPS" value={`${covDps}/${filtered.length}`} sub={filtered.length ? ((covDps / filtered.length) * 100).toFixed(1) + '%' : '—'} tone={covDps === filtered.length && filtered.length > 0 ? 'good' : 'gold'} />
        <Kpi label="TPS ter-cover DPT" value={`${covDpt}/${filtered.length}`} sub={filtered.length ? ((covDpt / filtered.length) * 100).toFixed(1) + '%' : '—'} />
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>{isPac ? 'Per Desa (wilayah PAC)' : 'Per Kecamatan — ' + (kab?.name || '')}</h2>
          <button className="btn secondary" onClick={() => downloadCSV(`dps_dpt_${isPac ? 'pac' : 'dpc'}_${regencyKey}.csv`, filtered)}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>{isPac ? 'Desa' : 'Kecamatan'}</th><th>TPS</th><th>DPS</th><th>DPT</th><th>Δ DPS−DPT</th><th>Cakupan</th></tr></thead>
          <tbody>
            {breakdown.map((b) => (
              <tr key={b.wilayah}>
                <td><b>{b.wilayah}</b></td><td>{b.tps}</td><td>{fmt(b.dps)}</td><td>{fmt(b.dpt)}</td><td>{fmt(b.dps - b.dpt)}</td>
                <td style={{ minWidth: 120 }}><ProgressBar value={b.dpt > 0 ? Math.min(100, (b.dps / b.dpt) * 100) : (b.dps > 0 ? 100 : 0)} /></td>
              </tr>
            ))}
            {breakdown.length === 0 && <tr><td colSpan="6" className="mut">{loading ? 'Memuat…' : 'Belum ada TPS/data pada wilayah ini.'}</td></tr>}
          </tbody>
        </Table>
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Detail per TPS ({filtered.length})</h2>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari kode/nama TPS/desa/kecamatan…" aria-label="Cari TPS" style={{ minWidth: 220 }} />
        </div>
        <Table>
          <thead><tr><th>TPS</th><th>Desa</th><th>DPS L</th><th>DPS P</th><th>DPS</th><th>DPT</th><th>Sumber</th>{canEdit && <th></th>}</tr></thead>
          <tbody>
            {filtered.map((r) => {
              const dpsTot = (Number(r.dps_laki) || 0) + (Number(r.dps_perempuan) || 0);
              const dptTot = (Number(r.dpt_laki) || 0) + (Number(r.dpt_perempuan) || 0);
              return (
                <tr key={r.tps_id}>
                  <td><b>{r.code}</b><br /><small className="mut">{r.name}</small></td>
                  <td>{r.village}</td>
                  <td>{fmt(r.dps_laki)}</td><td>{fmt(r.dps_perempuan)}</td><td>{fmt(dpsTot)}</td><td>{fmt(dptTot)}</td>
                  <td className="small">{(r.dpsSource === 'estimasi' ? 'ESTIMASI' : (r.dpsSource || '—')).toUpperCase()}</td>
                  {canEdit && <td><button className="btn secondary small" onClick={() => openEdit(r)}>✏️ Edit</button></td>}
                </tr>
              );
            })}
            {filtered.length === 0 && <tr><td colSpan={canEdit ? 8 : 7} className="mut">{loading ? 'Memuat…' : 'Tidak ada data. Impor DPS resmi via CSV di bawah (khusus DPC/DPW) atau impor TPS KPU dulu.'}</td></tr>}
          </tbody>
        </Table>
        {canEdit && (
          <div style={{ marginTop: 14 }}>
            <h2>Impor DPS massal (CSV)</h2>
            <p className="mut small">Satu baris per TPS: <code>kode_tps,dps_laki,dps_perempuan</code> — mis. <code>BK1-C001,208,202</code>. Impor menimpa nilai DPS TPS. Untuk DPT gunakan menu provinsi <b>/dpt-tps</b> atau tombol Edit per TPS.</p>
            <textarea rows="3" style={{ width: '100%' }} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder={' kode_tps,dps_laki,dps_perempuan\nBK1-C001,208,202'} />
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }}>
              <button className="btn" onClick={doImport}>Impor DPS</button>
              {importMsg && <span className="small mut">{importMsg}</span>}
            </div>
          </div>
        )}
      </div>

      {editing && (
        <Modal title={`Edit DPS & DPT — ${editing.code}`} onClose={() => setEditing(null)} footer={(
          <>
            <button className="btn secondary" onClick={() => setEditing(null)}>Batal</button>
            <button className="btn" onClick={saveEdit}>💾 Simpan &amp; Sinkronkan</button>
          </>
        )}>
          <div className="rel-grid2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <Field label="DPS laki-laki"><input type="number" min="0" value={form.dps_laki} onChange={(e) => setForm({ ...form, dps_laki: e.target.value })} /></Field>
            <Field label="DPS perempuan"><input type="number" min="0" value={form.dps_perempuan} onChange={(e) => setForm({ ...form, dps_perempuan: e.target.value })} /></Field>
            <Field label="DPT laki-laki"><input type="number" min="0" value={form.dpt_laki} onChange={(e) => setForm({ ...form, dpt_laki: e.target.value })} /></Field>
            <Field label="DPT perempuan"><input type="number" min="0" value={form.dpt_perempuan} onChange={(e) => setForm({ ...form, dpt_perempuan: e.target.value })} /></Field>
            <Field label="Sumber"><select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}><option value="manual">manual</option><option value="coklit">coklit</option><option value="import_kpu">import KPU</option></select></Field>
            <Field label="Catatan (opsional)"><input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="mis. hasil coklit 12 Des 2026" /></Field>
          </div>
          <p className="mut small" style={{ marginTop: 8 }}>Tersimpan ke <code>ref.dps_tps</code> &amp; <code>ref.dpt_tps</code>; perangkat DPC/PAC lain ikut ter-update <b>realtime</b>. DPS/DPT resmi tetap menunggu penetapan KPU — jangan isi dengan angka rekaan.</p>
        </Modal>
      )}
    </>
  );
}
