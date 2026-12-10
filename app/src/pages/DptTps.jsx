import React, { useEffect, useMemo, useState } from 'react';
import { Kpi, Table, Modal, Field, downloadCSV, notify } from '../components/ui.jsx';
import { supabase, demoMode, schemaTable } from '../lib/supabase.js';
import { DPT_TPS_2029, KABKOTA, fmt } from '../lib/demoData.js';

const LS = 'sigap_demo_dpt_tps_2029';
const loadDemo = () => { try { return JSON.parse(localStorage.getItem(LS) || 'null') || DPT_TPS_2029; } catch { return DPT_TPS_2029; } };
const saveDemo = (rows) => { try { localStorage.setItem(LS, JSON.stringify(rows)); } catch {} };
const ELECTION_2029 = 2;

export default function DptTps() {
  const [rows, setRows] = useState(demoMode ? loadDemo() : []);
  const [tpsOptions, setTpsOptions] = useState([]);
  const [q, setQ] = useState('');
  const [kab, setKab] = useState('semua');
  const [editing, setEditing] = useState(null); // row | {} new
  const [confirmDel, setConfirmDel] = useState(null);
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState(null);
  const [form, setForm] = useState({ code: '', name: '', desa: '', regency: '3526', dpt_laki: 150, dpt_perempuan: 150 });

  useEffect(() => {
    if (demoMode) return;
    (async () => {
      const t = await schemaTable('ref', 'tps').select('id, code, name, dpt_count').limit(5000);
      const d = await schemaTable('ref', 'dpt_tps').select('*').limit(10000);
      if (t.data) setTpsOptions(t.data);
      const byId = new Map((t.data || []).map((x) => [x.id, x]));
      if (d.data) setRows(d.data.map((r) => ({ ...r, code: byId.get(r.tps_id)?.code, name: byId.get(r.tps_id)?.name, desa: '—', regency: null, village: '—' })));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = rows.filter((r) => {
    if (kab !== 'semua' && String(r.regency || r.regency_id || '').slice(0, 4) !== kab) return false;
    if (!q) return true;
    const hay = `${r.code || ''} ${r.name || ''} ${r.desa || r.village || ''}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });

  const totL = filtered.reduce((a, r) => a + (Number(r.dpt_laki) || 0), 0);
  const totP = filtered.reduce((a, r) => a + (Number(r.dpt_perempuan) || 0), 0);
  const avg = filtered.length ? Math.round((totL + totP) / filtered.length) : 0;
  const kabName = (id) => { const s = String(id ?? '').slice(0, 4); if (!s || s === 'null') return '—'; return KABKOTA.find((k) => String(k.code) === s)?.name || '—'; };

  const openNew = () => { setEditing({}); setForm({ code: '', name: '', desa: '', regency: '3526', dpt_laki: 150, dpt_perempuan: 150 }); };
  const openEdit = (r) => {
    setEditing(r);
    setForm({ code: r.code || '', name: r.name || '', desa: r.desa || r.village || '', regency: String(r.regency || r.regency_id || '3526').slice(0, 4), dpt_laki: r.dpt_laki, dpt_perempuan: r.dpt_perempuan });
  };

  const persist = async (nextRows) => {
    setRows(nextRows);
    if (demoMode) saveDemo(nextRows);
  };

  const saveForm = async () => {
    const laki = Math.max(0, Number(form.dpt_laki) || 0);
    const per = Math.max(0, Number(form.dpt_perempuan) || 0);
    if (editing && editing.id) {
      const next = rows.map((r) => (r.id === editing.id ? { ...r, ...form, dpt_laki: laki, dpt_perempuan: per } : r));
      if (!demoMode) {
        const { error } = await schemaTable('ref', 'dpt_tps').update({ dpt_laki: laki, dpt_perempuan: per }).eq('tps_id', editing.tps_id || editing.id);
        if (error) { notify('Gagal update: ' + error.message, 'error'); return; }
      }
      await persist(next);
      notify('DPT TPS tersimpan');
    } else {
      const newRow = { id: Date.now(), ...form, regency: form.regency, desa: form.desa, dpt_laki: laki, dpt_perempuan: per, source: 'manual', note: 'Input manual' };
      if (!demoMode) {
        const tps = tpsOptions.find((t) => (t.code || '').toLowerCase() === (form.code || '').toLowerCase());
        if (!tps) { notify('Kode TPS tidak ditemukan di ref.tps — impor TPS KPU dulu', 'error'); return; }
        const { error } = await schemaTable('ref', 'dpt_tps').upsert({ election_id: ELECTION_2029, tps_id: tps.id, dpt_laki: laki, dpt_perempuan: per, source: 'manual' }, { onConflict: 'election_id,tps_id' });
        if (error) { notify('Gagal simpan: ' + error.message, 'error'); return; }
      }
      await persist([newRow, ...rows]);
      notify('Baris DPT TPS ditambahkan');
    }
    setEditing(null);
  };

  const doDelete = async () => {
    const r = confirmDel;
    if (!demoMode) {
      const { error } = await schemaTable('ref', 'dpt_tps').delete().eq('tps_id', r.tps_id || r.id);
      if (error) { notify('Gagal hapus: ' + error.message, 'error'); setConfirmDel(null); return; }
    }
    await persist(rows.filter((x) => x.id !== r.id));
    notify('Baris dihapus', 'warn');
    setConfirmDel(null);
  };

  const importCsv = async () => {
    setImportMsg(null);
    const lines = importText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) { setImportMsg('Tempel minimal 1 baris: kode_tps,dpt_laki,dpt_perempuan'); return; }
    let ok = 0, fail = 0; const added = [];
    for (const line of lines) {
      const [code, lRaw, pRaw] = line.split(/[,;\t]/).map((s) => (s || '').trim());
      const laki = Number(lRaw), per = Number(pRaw);
      if (!code || !Number.isFinite(laki) || !Number.isFinite(per)) { fail++; continue; }
      if (demoMode) {
        added.push({ id: Date.now() + Math.random(), tps_id: null, code, name: code, desa: '—', regency: '3500', dpt_laki: laki, dpt_perempuan: per, source: 'import_kpu', note: 'Import CSV' });
        ok++;
      } else {
        const tps = tpsOptions.find((t) => (t.code || '').toLowerCase() === code.toLowerCase());
        if (!tps) { fail++; continue; }
        const { error } = await schemaTable('ref', 'dpt_tps').upsert({ election_id: ELECTION_2029, tps_id: tps.id, dpt_laki: laki, dpt_perempuan: per, source: 'import_kpu', import_batch: 'WEB-' + Date.now() }, { onConflict: 'election_id,tps_id' });
        if (error) fail++; else ok++;
      }
    }
    if (added.length) await persist([...added, ...rows]);
    setImportMsg(`Impor: ${ok} baris tersimpan, ${fail} ditolak.`);
    if (ok) { setImportText(''); notify(`${ok} baris DPT terimpor`); }
  };

  return (
    <>
      <div className="alert info"><b>DPT per TPS 2029</b> — modul data tetap pemilih tingkat TPS (tabel <code>ref.dpt_tps</code>). Angka resmi menunggu penetapan KPU 2029; sementara memakai backbone 2024 + proyeksi pertumbuhan. Sumber resmi: cekdptonline.kpu.go.id. DPT 2024 nasional = 204.588.719 (Kep. KPU 857/2023 jo. 1760/2023 &amp; 301/2024); Jatim = 31.402.838.</div>

      <div className="kpis">
        <Kpi label="Σ DPT (tampilan)" value={fmt(totL + totP)} sub={`${fmt(totL)} L + ${fmt(totP)} P`} tone="blue" />
        <Kpi label="Baris TPS terisi" value={rows.length} sub="dari ± 107.000 TPS Jatim" tone="gold" />
        <Kpi label="Rata-rata DPT/TPS" value={fmt(avg)} sub="target ± 300/TPS" />
        <Kpi label="Cakupan vs backbone" value={rows.length > 8 ? '≥ contoh' : 'contoh awal'} sub="impor masal via panel kanan" tone="gold" />
      </div>

      <div className="grid2">
        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, border: 0, padding: 0 }}>Daftar DPT per TPS</h2>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn secondary small" onClick={() => downloadCSV('dpt_tps_2029.csv', filtered.map((r) => ({ kode: r.code, tps: r.name, desa: r.desa || r.village, kab: kabName(r.regency || r.regency_id), dpt_laki: r.dpt_laki, dpt_perempuan: r.dpt_perempuan, dpt_total: (Number(r.dpt_laki) || 0) + (Number(r.dpt_perempuan) || 0), sumber: r.source })))}>⬇ CSV</button>
              <button className="btn small" onClick={openNew}>+ Tambah TPS</button>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, margin: '10px 0', flexWrap: 'wrap' }}>
            <input style={{ maxWidth: 240 }} placeholder="Cari kode/TPS/desa…" value={q} onChange={(e) => setQ(e.target.value)} />
            <select style={{ maxWidth: 220 }} value={kab} onChange={(e) => setKab(e.target.value)}>
              <option value="semua">Semua kab/kota</option>
              {KABKOTA.map((k) => <option key={k.code} value={k.code}>{k.name}</option>)}
            </select>
          </div>
          <Table>
            <thead><tr><th>Kode</th><th>TPS / Desa</th><th>Kab/Kota</th><th>L</th><th>P</th><th>Σ</th><th>Aksi</th></tr></thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.code}</b></td>
                  <td>{r.name}{(r.desa || r.village) ? <div className="mut small">{r.desa || r.village}</div> : null}</td>
                  <td className="small">{kabName(r.regency || r.regency_id)}</td>
                  <td>{fmt(r.dpt_laki)}</td><td>{fmt(r.dpt_perempuan)}</td>
                  <td><b>{fmt((Number(r.dpt_laki) || 0) + (Number(r.dpt_perempuan) || 0))}</b></td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className="btn secondary small" onClick={() => openEdit(r)}>Edit</button>{' '}
                    <button className="btn danger small" onClick={() => setConfirmDel(r)}>Hapus</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan="7" className="mut">Tidak ada baris cocok filter.</td></tr>}
            </tbody>
          </Table>
        </div>

        <div className="panel">
          <h2>Impor DPT per TPS (CSV)</h2>
          <p className="mut small">Satu baris per TPS: <code>kode_tps,dpt_laki,dpt_perempuan</code>. Contoh: <code>MJ4-C001,208,202</code>. Duplikat (election+tps) di-upsert otomatis. Unggah file asli KPU menyusul.</p>
          <textarea rows="10" style={{ width: '100%', fontFamily: 'monospace' }} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder={'MJ4-C001,208,202\nMJ4-C002,191,189\nBK1-C001,155,157'} />
          <button className="btn" style={{ marginTop: 8 }} onClick={importCsv}>Impor ke Database</button>
          {importMsg && <p className="small" style={{ marginTop: 8 }}>{importMsg}</p>}
          <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '16px 0' }} />
          <h2>Cara resmi mendapatkan DPT 2029</h2>
          <ol className="small" style={{ lineHeight: 1.9 }}>
            <li>Pantau <b>jdih.kpu.go.id</b> — Keputusan penetapan DPT Nasional 2029 (rujukan: Kep. KPU 857/2023 jo. 1760/2023 &amp; 301/2024 untuk 2024).</li>
            <li>Unduh <b>DPT per TPS</b> dari KPU kab/kota (biasanya Excel/PDF per desa).</li>
            <li>Konversi ke CSV kolom <code>kode_tps,dpt_laki,dpt_perempuan</code> → impor di panel ini.</li>
            <li>Cocokkan total dengan backbone (DPT page) ± toleransi efisiensi; selisih &gt; 2% = lapor ke KPU setempat.</li>
          </ol>
        </div>
      </div>

      {editing && (
        <Modal title={editing.id ? 'Edit DPT TPS' : 'Tambah DPT TPS'} onClose={() => setEditing(null)}
          footer={<><button className="btn secondary" onClick={() => setEditing(null)}>Batal</button><button className="btn" onClick={saveForm}>Simpan</button></>}>
          <div className="form-grid">
            <Field label="Kode TPS"><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="mis. BK1-C001" /></Field>
            <Field label="Nama TPS"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="TPS 001 Blega 1" /></Field>
            <Field label="Desa/Kelurahan"><input value={form.desa} onChange={(e) => setForm({ ...form, desa: e.target.value })} placeholder="Blega" /></Field>
            <Field label="Kab/Kota">
              <select value={form.regency} onChange={(e) => setForm({ ...form, regency: e.target.value })}>
                {KABKOTA.map((k) => <option key={k.code} value={k.code}>{k.name}</option>)}
              </select>
            </Field>
            <Field label="DPT Laki-laki"><input type="number" min="0" value={form.dpt_laki} onChange={(e) => setForm({ ...form, dpt_laki: e.target.value })} /></Field>
            <Field label="DPT Perempuan"><input type="number" min="0" value={form.dpt_perempuan} onChange={(e) => setForm({ ...form, dpt_perempuan: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
      {confirmDel && (
        <Modal title="Hapus baris DPT TPS?" onClose={() => setConfirmDel(null)}
          footer={<><button className="btn secondary" onClick={() => setConfirmDel(null)}>Batal</button><button className="btn danger" onClick={doDelete}>Hapus</button></>}>
          <p>Hapus <b>{confirmDel.code} — {confirmDel.name}</b> (Σ {fmt((Number(confirmDel.dpt_laki) || 0) + (Number(confirmDel.dpt_perempuan) || 0))} pemilih)? Tindakan ini tidak bisa dibatalkan.</p>
        </Modal>
      )}
    </>
  );
}
