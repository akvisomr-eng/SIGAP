import React, { useEffect, useMemo, useState } from 'react';
import { Kpi, Table, StatusBadge, downloadCSV } from '../components/ui.jsx';
import { useTable } from '../lib/useTable.js';
import { supabase, demoMode, schemaTable } from '../lib/supabase.js';
import { TPS_RESULTS, TPS_MASTER, KABKOTA, fmt } from '../lib/demoData.js';

const PPP_PARTY_ID = 17;
const ELECTION_2029 = 2;

export default function TPSRealtime() {
  const { rows, insert, update, remove, error } = useTable('tps_result', TPS_RESULTS, { schema: 'field', limit: 500 });
  const [tpsOptions, setTpsOptions] = useState(TPS_MASTER);
  const [form, setForm] = useState({ tps_id: '', votes: '', photo: null, geo: null, note: '' });
  const [formMsg, setFormMsg] = useState(null);
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState(null);
  const [editingTps, setEditingTps] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  useEffect(() => {
    if (demoMode) return;
    schemaTable('ref', 'tps').select('id, code, name, dpt_count').limit(2000).then(({ data, error }) => {
      if (!error && data) setTpsOptions(data);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const perRegency = useMemo(() => {
    const map = {};
    for (const r of rows) {
      const key = r.regency_id || '—';
      map[key] = map[key] || { regency_id: key, tps: 0, votes: 0, verified: 0 };
      map[key].tps += 1;
      map[key].votes += Number(r.votes) || 0;
      if (r.status === 'verified') map[key].verified += 1;
    }
    return Object.values(map).sort((a, b) => b.votes - a.votes);
  }, [rows]);

  const totalVotes = rows.reduce((a, r) => a + (Number(r.votes) || 0), 0);
  const verified = rows.filter((r) => r.status === 'verified').length;
  const regencyName = (id) => KABKOTA.find((k) => k.id === id)?.name || `Kode ${id}`;

  const captureGps = () => {
    if (!navigator.geolocation) { setFormMsg('GPS tidak tersedia di browser ini.'); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => setForm((f) => ({ ...f, geo: `${pos.coords.latitude.toFixed(6)},${pos.coords.longitude.toFixed(6)}` })),
      () => setFormMsg('Izin GPS ditolak / gagal.'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const submitSaksi = async (e) => {
    e.preventDefault();
    setFormMsg(null);
    const votes = Number(form.votes);
    if (!form.tps_id || !Number.isFinite(votes) || votes < 0) { setFormMsg('Pilih TPS dan isi suara PPP (≥ 0).'); return; }
    const tps = tpsOptions.find((t) => String(t.id) === String(form.tps_id));
    const [geo_lat, geo_lng] = (form.geo || '').split(',').map(Number);
    const payload = demoMode
      ? { tps_id: Number(form.tps_id), tps: tps?.name || tps?.code, regency_id: Number(tps?.regency || tps?.id) || null, party: 'PPP', votes, source: 'saksi_app', status: 'pending', entered_at: new Date().toISOString(), photo_url: form.photo?.name || null, geo_lat: geo_lat || null, geo_lng: geo_lng || null, note: form.note }
      : { election_id: ELECTION_2029, tps_id: Number(form.tps_id), regency_id: 3516, party_id: PPP_PARTY_ID, votes, source: 'saksi_app', status: 'pending', photo_url: form.photo?.name || null, geo_lat: geo_lat || null, geo_lng: geo_lng || null, note: form.note };
    const { error: insErr } = await insert(payload);
    if (insErr) { setFormMsg('Gagal simpan: ' + (insErr.message || insErr)); return; }
    setForm({ tps_id: '', votes: '', photo: null, geo: null, note: '' });
    setFormMsg('✅ Tersimpan. Menunggu verifikasi DPC/DPW.');
  };

  const importCsv = async () => {
    setImportMsg(null);
    const lines = importText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) { setImportMsg('Tempel minimal 1 baris: kode_tps,suara_ppp'); return; }
    let ok = 0, fail = 0;
    for (const line of lines) {
      const [code, votesRaw] = line.split(/[,;\t]/).map((s) => (s || '').trim());
      const votes = Number(votesRaw);
      const tps = tpsOptions.find((t) => (t.code || '').toLowerCase() === (code || '').toLowerCase());
      if (!tps || !Number.isFinite(votes)) { fail++; continue; }
      const payload = demoMode
        ? { tps_id: tps.id, tps: tps.name || tps.code, regency_id: Number(tps.regency || tps.id) || null, party: 'PPP', votes, source: 'import_excel', status: 'pending', entered_at: new Date().toISOString() }
        : { election_id: ELECTION_2029, tps_id: tps.id, regency_id: 3516, party_id: PPP_PARTY_ID, votes, source: 'import_excel', status: 'pending' };
      const { error: insErr } = await insert(payload);
      if (insErr) fail++; else ok++;
    }
    setImportMsg(`Impor selesai: ${ok} baris tersimpan, ${fail} baris ditolak (kode TPS tidak dikenal / suara tidak valid / duplikat).`);
    if (ok) setImportText('');
  };

  return (
    <>
      <div className="alert info"><b>Hari-H (17 April 2029).</b> Saksi/TPS input perolehan suara PPP per TPS + foto C1/CWH + GPS → <code>field.tps_result</code> → roll-up otomatis per TPS/desa/kecamatan/dapil/kab-kota/provinsi. Verifikasi berjenjang: Saksi → PAC → DPC → DPW. Unggah massal via import di bawah.</div>
      <div className="kpis">
        <Kpi label="TPS terekam" value={rows.length} tone="blue" />
        <Kpi label="Σ Suara PPP (parsial)" value={fmt(totalVotes)} tone="good" />
        <Kpi label="Terverifikasi" value={`${verified}/${rows.length}`} tone="gold" />
        <Kpi label="Target TPS Jatim" value="± 107.000" sub="direntangkan dari DPT 2029" />
      </div>

      <div className="grid2">
        <div className="panel">
          <h2>Input Saksi (form per TPS)</h2>
          <form onSubmit={submitSaksi}>
            <div className="form-grid">
              <div style={{ gridColumn: 'span 2' }}><label>TPS</label>
                <select value={form.tps_id} onChange={(e) => setForm({ ...form, tps_id: e.target.value })} required>
                  <option value="">— pilih TPS —</option>
                  {tpsOptions.map((t) => <option key={t.id} value={t.id}>{t.name || t.code} (DPT {t.dpt_count})</option>)}
                </select>
              </div>
              <div><label>Suara PPP (C1)</label><input type="number" min="0" value={form.votes} onChange={(e) => setForm({ ...form, votes: e.target.value })} required /></div>
              <div><label>Foto C1 / CWH</label><input type="file" accept="image/*" onChange={(e) => setForm({ ...form, photo: e.target.files?.[0] || null })} /></div>
              <div><label>GPS</label><button type="button" className="btn secondary" onClick={captureGps}>{form.geo ? `📍 ${form.geo}` : 'Ambil lokasi GPS'}</button></div>
              <div><label>Catatan</label><input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="opsional" /></div>
            </div>
            <button className="btn" style={{ marginTop: 10 }} type="submit">Kirim Hasil TPS</button>
            {formMsg && <p className="small" style={{ marginTop: 8 }}>{formMsg}</p>}
          </form>
        </div>

        <div className="panel">
          <h2>Import Excel / CSV massal</h2>
          <p className="mut small">Tempel baris: <code>kode_tps,suara_ppp</code> — satu TPS per baris. Contoh: <code>MJ4-C001,96</code>. Duplikat (election+tps+party) ditolak DB.</p>
          <textarea rows="6" style={{ width: '100%', fontFamily: 'monospace' }} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder={'MJ4-C001,96\nMJ4-C002,121\n…'} />
          <button className="btn" style={{ marginTop: 8 }} onClick={importCsv}>Impor ke Database</button>
          {importMsg && <p className="small" style={{ marginTop: 8 }}>{importMsg}</p>}
        </div>
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Roll-up per kab/kota (dari hasil masuk)</h2>
          <button className="btn secondary small" onClick={() => downloadCSV('rollup_tps.csv', perRegency)}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>Kab/Kota</th><th>TPS masuk</th><th>Σ Suara PPP</th><th>Terverifikasi</th></tr></thead>
          <tbody>
            {perRegency.map((r) => (
              <tr key={r.regency_id}><td>{regencyName(r.regency_id)}</td><td>{r.tps}</td><td><b>{fmt(r.votes)}</b></td><td>{r.verified}/{r.tps}</td></tr>
            ))}
            {perRegency.length === 0 && <tr><td colSpan="4" className="mut">Belum ada hasil masuk.</td></tr>}
          </tbody>
        </Table>
      </div>

      <div className="panel">
        <h2>Hasil TPS terbaru</h2>
        {error && <div className="alert" style={{ marginBottom: 10 }}>⚠️ {error}</div>}
        <Table>
          <thead><tr><th>TPS</th><th>Kab/Kota</th><th>Suara PPP</th><th>Sumber</th><th>Masuk</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><b>{r.tps || r.tps_id}</b></td>
                <td>{r.regency_id ? regencyName(r.regency_id) : '—'}</td>
                <td>{fmt(r.votes)}</td>
                <td>{r.source === 'saksi_app' ? 'Saksi' : r.source === 'import_excel' ? 'Import' : r.source}</td>
                <td>{r.entered_at ? new Date(r.entered_at).toLocaleString('id-ID') : '—'}</td>
                <td><StatusBadge status={r.status} /></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {r.status === 'pending' && <><button className="btn small" onClick={() => update(r.id, { status: 'verified' })}>Verifikasi</button>{' '}<button className="btn danger small" onClick={() => update(r.id, { status: 'rejected' })}>Tolak</button>{' '}<button className="btn secondary small" onClick={() => setEditingTps({ id: r.id, votes: r.votes, note: r.note || '' })}>Edit</button>{' '}<button className="btn secondary small" onClick={() => setConfirmDel(r)}>Hapus</button></>}
                  {r.status === 'verified' && <button className="btn secondary small" onClick={() => update(r.id, { status: 'disputed' })}>Sengketakan</button>}
                  {r.status === 'disputed' && <button className="btn small" onClick={() => update(r.id, { status: 'verified' })}>Verifikasi ulang</button>}
                  {r.status === 'rejected' && <button className="btn secondary small" onClick={() => update(r.id, { status: 'pending' })}>Tinjau ulang</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
      {editingTps && (
        <Modal title="Koreksi hasil TPS (pending)" onClose={() => setEditingTps(null)}
          footer={<><button className="btn secondary" onClick={() => setEditingTps(null)}>Batal</button><button className="btn" onClick={async () => { const { error: upErr } = await update(editingTps.id, { votes: Math.max(0, Number(editingTps.votes) || 0), note: editingTps.note }); if (upErr) { notify('Gagal: ' + (upErr.message || upErr), 'error'); } else notify('Hasil TPS dikoreksi'); setEditingTps(null); }}>Simpan</button></>}>
          <Field label="Suara PPP (C1)"><input type="number" min="0" autoFocus value={editingTps.votes} onChange={(e) => setEditingTps({ ...editingTps, votes: e.target.value })} /></Field>
          <Field label="Catatan koreksi"><input value={editingTps.note} onChange={(e) => setEditingTps({ ...editingTps, note: e.target.value })} placeholder="mis. salah baca C1 Plano" /></Field>
        </Modal>
      )}
      {confirmDel && (
        <Modal title="Hapus hasil TPS?" onClose={() => setConfirmDel(null)}
          footer={<><button className="btn secondary" onClick={() => setConfirmDel(null)}>Batal</button><button className="btn danger" onClick={async () => { const { error: delErr } = await remove(confirmDel.id); if (delErr) notify('Gagal hapus: ' + (delErr.message || delErr), 'error'); else notify('Hasil TPS dihapus', 'warn'); setConfirmDel(null); }}>Hapus</button></>}>
          <p>Hapus suara <b>{confirmDel.tps || confirmDel.tps_id}</b> ({confirmDel.votes} suara)? Hanya boleh untuk status pending.</p>
        </Modal>
      )}
    </>
  );
}
