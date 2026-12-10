import React, { useEffect, useState } from 'react';
import { Kpi, Table, Modal, Field, notify } from '../components/ui.jsx';
import { demoMode, supabase } from '../lib/supabase.js';

// Pengguna & Peran — penetapan peran lewat core.role_assignment (SATU-SATUNYA sumber
// RBAC SIGAP). Live: hanya super_admin / national_admin (route + RLS app.is_admin()).
const ROLES = [
  ['super_admin', 'Super Admin Provinsi'], ['national_admin', 'Super Admin Nasional'],
  ['province_coordinator', 'Kordinator Provinsi'], ['analyst', 'Analis Provinsi'],
  ['finance_officer', 'Keuangan Provinsi'], ['auditor', 'Auditor'],
  ['district_coordinator', 'Kordinator DPC (kab/kota)'], ['subdistrict_coordinator', 'Kordinator PAC (kecamatan)'],
  ['village_coordinator', 'Kordinator Desa/Kelurahan'], ['page_worker', 'Saksi TPS / Kader TPS'],
];
const ROLE_LABEL = Object.fromEntries(ROLES);
const SCOPES = [['national', 'Nasional'], ['provincial', 'Provinsi'], ['district', 'Kab/Kota (regency_id)'], ['subdistrict', 'Kecamatan (subdistrict_id)'], ['village', 'Desa/Kelurahan (village_id)'], ['tps', 'TPS (tps_id)']];
const LS = 'sigap_demo_role_assignment_v2';
const SEED = [
  { id: 'seed-1', user_id: 'demo.superadmin@ppp2029.id', role: 'super_admin', scope_level: 'national', regency_id: null, subdistrict_id: null, village_id: null, tps_id: null, province_id: null, granted_at: '2026-12-09T00:00:00Z', revoked_at: null },
  { id: 'seed-2', user_id: 'demo.dpc@ppp2029.id', role: 'district_coordinator', scope_level: 'district', regency_id: 3516, subdistrict_id: null, village_id: null, tps_id: null, province_id: null, granted_at: '2026-12-09T00:00:00Z', revoked_at: null },
  { id: 'seed-3', user_id: 'demo.pac@ppp2029.id', role: 'subdistrict_coordinator', scope_level: 'subdistrict', regency_id: 3516, subdistrict_id: 351608, village_id: null, tps_id: null, province_id: null, granted_at: '2026-12-09T00:00:00Z', revoked_at: null },
  { id: 'seed-4', user_id: 'demo.saksi@ppp2029.id', role: 'page_worker', scope_level: 'tps', regency_id: null, subdistrict_id: null, village_id: null, tps_id: 910001, province_id: null, granted_at: '2026-12-09T00:00:00Z', revoked_at: null },
];
const loadDemo = () => { try { const raw = JSON.parse(localStorage.getItem(LS) || 'null'); return Array.isArray(raw) ? raw : SEED; } catch { return SEED; } };
const saveDemo = (rows) => { try { localStorage.setItem(LS, JSON.stringify(rows)); } catch { /* penuh */ } };

export default function Pengguna() {
  const [rows, setRows] = useState(() => (demoMode ? loadDemo() : []));
  const [loading, setLoading] = useState(!demoMode);
  const [loadError, setLoadError] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | row
  const [confirmRevoke, setConfirmRevoke] = useState(null);
  const [form, setForm] = useState({ user_id: '', role: 'district_coordinator', scope_level: 'district', regency_id: '', subdistrict_id: '', village_id: '', tps_id: '', province_id: '' });

  const reload = async () => {
    if (demoMode) return;
    setLoading(true); setLoadError(null);
    const { data, error } = await supabase.schema('core').from('role_assignment').select('*').order('granted_at', { ascending: false }).limit(1000);
    if (error) setLoadError(error.message); else setRows(data || []);
    setLoading(false);
  };
  useEffect(() => { reload(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => { if (demoMode) saveDemo(rows); }, [rows]);

  const active = rows.filter((r) => !r.revoked_at);
  const nDistrict = active.filter((r) => r.scope_level === 'district').length;
  const nSub = active.filter((r) => r.scope_level === 'subdistrict' || r.scope_level === 'village').length;
  const nTps = active.filter((r) => r.scope_level === 'tps').length;
  const nProv = active.filter((r) => ['national', 'provincial', 'province'].includes(String(r.scope_level))).length;

  const openNew = () => { setForm({ user_id: '', role: 'district_coordinator', scope_level: 'district', regency_id: '', subdistrict_id: '', village_id: '', tps_id: '', province_id: '' }); setEditing('new'); };

  const scopeValid = () => {
    const f = form;
    if (!f.user_id.trim()) return 'user_id (UUID) wajib diisi';
    if (f.scope_level === 'district' && !f.regency_id) return 'regency_id wajib untuk peran DPC';
    if (f.scope_level === 'subdistrict' && !f.subdistrict_id) return 'subdistrict_id wajib untuk peran PAC';
    if (f.scope_level === 'village' && !f.village_id) return 'village_id wajib untuk peran desa';
    if (f.scope_level === 'tps' && !f.tps_id) return 'tps_id wajib untuk saksi TPS';
    return null;
  };

  const insertRow = async (row) => {
    if (demoMode) return { error: null, data: { id: 'demo-' + Date.now(), ...row } };
    const { data, error } = await supabase.schema('core').from('role_assignment').insert(row).select().single();
    return { data, error };
  };
  const patchRow = async (id, patch) => {
    if (demoMode) return { error: null };
    const { error } = await supabase.schema('core').from('role_assignment').update(patch).eq('id', id);
    return { error };
  };

  const saveForm = async (e) => {
    e?.preventDefault();
    const invalid = scopeValid();
    if (invalid) { notify(invalid, 'error'); return; }
    const num = (v) => (v === '' || v == null ? null : Number(v));
    const row = {
      user_id: form.user_id.trim(),
      role: form.role,
      scope_level: form.scope_level,
      province_id: num(form.province_id),
      regency_id: num(form.regency_id),
      subdistrict_id: num(form.subdistrict_id),
      village_id: num(form.village_id),
      tps_id: num(form.tps_id),
      revoked_at: null,
    };
    if (editing !== 'new') {
      const { error } = await patchRow(editing.id, { role: row.role, scope_level: row.scope_level, province_id: row.province_id, regency_id: row.regency_id, subdistrict_id: row.subdistrict_id, village_id: row.village_id, tps_id: row.tps_id });
      if (error) { notify('Gagal menyimpan: ' + error.message, 'error'); return; }
      setRows(rows.map((r) => (r.id === editing.id ? { ...r, ...row } : r)));
      notify('Penugasan diperbarui');
    } else {
      const { data, error } = await insertRow(row);
      if (error) { notify('Gagal menetapkan: ' + error.message + ' (perlu super_admin/national_admin)', 'error'); return; }
      setRows([{ id: data?.id || ('row-' + Date.now()), ...row, granted_at: new Date().toISOString() }, ...rows]);
      notify('Peran ditetapkan — pengguna kini punya akses sesuai peran');
    }
    setEditing(null);
  };

  const setRevoked = async (row, revoked) => {
    const { error } = await patchRow(row.id, { revoked_at: revoked ? new Date().toISOString() : null });
    if (error) { notify('Gagal: ' + error.message, 'error'); return; }
    setRows(rows.map((r) => (r.id === row.id ? { ...r, revoked_at: revoked ? new Date().toISOString() : null } : r)));
    notify(revoked ? 'Peran dicabut (revoked_at terisi)' : 'Peran diaktifkan kembali');
    setConfirmRevoke(null);
  };

  const geo = (r) => [r.regency_id ? `kab ${r.regency_id}` : null, r.subdistrict_id ? `kec ${r.subdistrict_id}` : null, r.village_id ? `desa ${r.village_id}` : null, r.tps_id ? `TPS ${r.tps_id}` : null, r.province_id ? `prov ${r.province_id}` : null].filter(Boolean).join(' • ') || '—';
  const shortId = (id) => (String(id || '').length > 12 ? String(id).slice(0, 8) + '…' : String(id || '—'));

  return (
    <>
      <div className="alert info">Satu-satunya sumber RBAC SIGAP: <code>core.role_assignment</code>. <b>Daftar mandiri tidak otomatis dapat peran.</b> Hanya <b>super_admin / national_admin</b> yang boleh menetapkan/mencabut peran (route ini + RLS <code>app.is_admin()</code>). Hierarki: <b>Provinsi ⊃ DPC (kab/kota) ⊃ PAC (kecamatan) ⊃ Ranting/Desa ⊃ Saksi TPS</b> — peran hanya membuka konsol sesuai tingkatnya.</div>

      <div className="kpis">
        <Kpi label="Penugasan aktif" value={active.length} tone="good" />
        <Kpi label="Provinsi (nasional+prov)" value={nProv} tone="blue" />
        <Kpi label="DPC (kab/kota)" value={nDistrict} tone="gold" />
        <Kpi label="PAC/Desa" value={nSub} />
        <Kpi label="Saksi TPS" value={nTps} />
      </div>

      {loadError && <div className="alert">Gagal memuat live: {loadError}. Halaman ini perlu super_admin/national_admin (RLS membatasi).</div>}

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Penugasan peran {demoMode ? '(mode demo — tersimpan di browser)' : '(LIVE — core.role_assignment)'}</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={openNew}>+ Tetapkan peran</button>
            {!demoMode && <button className="btn secondary" onClick={reload}>↻ Muat ulang</button>}
          </div>
        </div>
        <Table>
          <thead><tr><th>{demoMode ? 'Email (contoh)' : 'user_id'}</th><th>Peran</th><th>Scope</th><th>Wilayah</th><th>Ditetapkan</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan="7" className="mut">Memuat dari Supabase…</td></tr>}
            {!loading && rows.map((r) => (
              <tr key={r.id}>
                <td className="small">{demoMode ? r.user_id : <span title={r.user_id}>{shortId(r.user_id)}</span>}</td>
                <td><b>{ROLE_LABEL[r.role] || r.role}</b></td>
                <td className="small">{SCOPES.find(([id]) => id === r.scope_level)?.[1] || r.scope_level}</td>
                <td className="small">{geo(r)}</td>
                <td className="small">{String(r.granted_at || r.created_at || '').slice(0, 10) || '—'}</td>
                <td>{r.revoked_at ? <span className="badge b-gray">Dicabut</span> : <span className="badge b-green">Aktif</span>}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn secondary small" onClick={() => { setEditing(r); setForm({ user_id: r.user_id, role: r.role, scope_level: r.scope_level, regency_id: r.regency_id ?? '', subdistrict_id: r.subdistrict_id ?? '', village_id: r.village_id ?? '', tps_id: r.tps_id ?? '', province_id: r.province_id ?? '' }); }}>Edit</button>{' '}
                  {!r.revoked_at
                    ? <button className="btn danger small" onClick={() => setConfirmRevoke(r)}>Cabut</button>
                    : <button className="btn small" onClick={() => setRevoked(r, false)}>Aktifkan</button>}
                </td>
              </tr>
            ))}
            {!loading && rows.length === 0 && <tr><td colSpan="7" className="mut">Belum ada penugasan. {demoMode ? '' : 'Tetapkan peran untuk pengguna terdaftar.'}</td></tr>}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>
          {demoMode
            ? 'Mode demo — tersimpan di browser Anda. Data contoh: 4 akun demo (superadmin/dpc/pac/saksi).'
            : 'LIVE: perubahan langsung berlaku (gerbang RequireRole membaca ulang saat reload; RLS mengecek app.is_admin() pada setiap tulis).'}
          {' '}Nama &amp; email pengguna tidak bisa dibaca dari konsol (auth.users tidak diekspos ke klien) — cari <code>user_id</code> di Supabase Dashboard → Authentication → Users, atau lewat undangan (pengguna daftar mandiri lewat landing, lalu Anda tetapkan perannya di sini). Detail: <code>docs/STRUKTUR_ORGANISASI.md</code>.
        </p>
      </div>

      {editing && (
        <Modal title={editing === 'new' ? 'Tetapkan Peran Baru' : 'Edit Penugasan'} onClose={() => setEditing(null)} wide
          footer={<><button className="btn secondary" onClick={() => setEditing(null)}>Batal</button><button className="btn" onClick={saveForm}>Simpan</button></>}>
          <form onSubmit={saveForm}>
            <Field label="user_id (UUID dari Supabase Auth)"><input value={form.user_id} onChange={(e) => setForm({ ...form, user_id: e.target.value })} required={editing === 'new'} disabled={editing !== 'new'} placeholder="mis. 9f3b…c4a1 (Dashboard → Authentication → Users)" style={editing !== 'new' ? { opacity: 0.6 } : undefined} /></Field>
            <div className="form-grid">
              <Field label="Peran (role)"><select value={form.role} onChange={(e) => { const role = e.target.value; const scope = role === 'district_coordinator' ? 'district' : role === 'subdistrict_coordinator' ? 'subdistrict' : role === 'village_coordinator' ? 'village' : role === 'page_worker' ? 'tps' : (role.startsWith('province') ? 'provincial' : 'national'); setForm({ ...form, role, scope_level: scope }); }}>{ROLES.map(([id, label]) => <option key={id} value={id}>{label} — {id}</option>)}</select></Field>
              <Field label="Scope level"><select value={form.scope_level} onChange={(e) => setForm({ ...form, scope_level: e.target.value })}>{SCOPES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></Field>
            </div>
            <div className="form-grid">
              {(form.scope_level === 'district' || form.scope_level === 'subdistrict') && <Field label="regency_id (kode BPS, mis. 3516)"><input type="number" value={form.regency_id} onChange={(e) => setForm({ ...form, regency_id: e.target.value })} placeholder="3516" /></Field>}
              {form.scope_level === 'subdistrict' && <Field label="subdistrict_id (mis. 351608)"><input type="number" value={form.subdistrict_id} onChange={(e) => setForm({ ...form, subdistrict_id: e.target.value })} placeholder="351608" /></Field>}
              {form.scope_level === 'village' && <Field label="village_id"><input type="number" value={form.village_id} onChange={(e) => setForm({ ...form, village_id: e.target.value })} /></Field>}
              {form.scope_level === 'tps' && <Field label="tps_id (mis. 910001)"><input type="number" value={form.tps_id} onChange={(e) => setForm({ ...form, tps_id: e.target.value })} placeholder="910001" /></Field>}
              {(form.scope_level === 'provincial') && <Field label="province_id (opsional — kosong = seluruh Jatim)"><input type="number" value={form.province_id} onChange={(e) => setForm({ ...form, province_id: e.target.value })} placeholder="35" /></Field>}
            </div>
            <p className="mut small">Peran terendah yang cukup — jangan berikan hak provinsi untuk tugas kecamatan. Pencabutan mengisi <code>revoked_at</code> (audit), bukan menghapus baris.</p>
            <button type="submit" style={{ display: 'none' }} />
          </form>
        </Modal>
      )}
      {confirmRevoke && (
        <Modal title="Cabut peran?" onClose={() => setConfirmRevoke(null)}
          footer={<><button className="btn secondary" onClick={() => setConfirmRevoke(null)}>Batal</button><button className="btn danger" onClick={() => setRevoked(confirmRevoke, true)}>Cabut Peran</button></>}>
          <p>Cabut peran <b>{ROLE_LABEL[confirmRevoke.role] || confirmRevoke.role}</b> ({geo(confirmRevoke)})? Akses langsung tertutup pada muat ulang berikutnya; data audit tersimpan (<code>revoked_at</code>).</p>
        </Modal>
      )}
    </>
  );
}
