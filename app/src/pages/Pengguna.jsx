import React, { useEffect, useState } from 'react';
import { Kpi, Table, Modal, Field, notify } from '../components/ui.jsx';

const LS = 'sigap_demo_users';
const SEED = [
  { id: 1, nama: 'Andi Prasetyo', email: 'andi@dpw-jatim.ppp.or.id', role: 'super_admin', scope: 'Provinsi Jatim', unit: 'DPW', aktif: true },
  { id: 2, nama: 'Siti Rahmah', email: 'siti@sumenep.ppp.or.id', role: 'admin_dpc', scope: 'Kab. Sumenep', unit: 'DPC Sumenep', aktif: true },
  { id: 3, nama: 'Badrul Huda', email: 'badrul@pamekasan.ppp.or.id', role: 'admin_dpc', scope: 'Kab. Pamekasan', unit: 'DPC Pamekasan', aktif: true },
  { id: 4, nama: 'Imam Syafi\'i', email: 'imam@bangkalan.ppp.or.id', role: 'admin_dpc', scope: 'Kab. Bangkalan', unit: 'DPC Bangkalan', aktif: true },
  { id: 5, nama: 'Lutfia Zahra', email: 'lutfia@dpw-jatim.ppp.or.id', role: 'tim_keuangan', scope: 'Provinsi Jatim', unit: 'DPW', aktif: true },
  { id: 6, nama: 'Rizky Ramadhan', email: 'rizky@sampang.ppp.or.id', role: 'saksi_tps', scope: 'Kab. Sampang', unit: 'DPC Sampang', aktif: false },
];
const load = () => { try { return JSON.parse(localStorage.getItem(LS) || 'null') || SEED; } catch { return SEED; } };
const save = (rows) => { try { localStorage.setItem(LS, JSON.stringify(rows)); } catch {} };

const ROLE_LABEL = { super_admin: 'Super Admin Provinsi', admin_dpc: 'Admin DPC (kab/kota)', admin_pac: 'Admin PAC (kecamatan)', tim_keuangan: 'Tim Keuangan', saksi_tps: 'Saksi TPS', kader: 'Kader / Relawan', viewer: 'Viewer' };

export default function Pengguna() {
  const [roles, setRoles] = useState(load);
  const [editing, setEditing] = useState(null);
  const [confirmRevoke, setConfirmRevoke] = useState(null);
  const [form, setForm] = useState({ nama: '', email: '', role: 'admin_dpc', scope: '', unit: '' });

  useEffect(() => { save(roles); }, [roles]);

  const aktif = roles.filter((r) => r.aktif).length;

  const openNew = () => { setEditing('new'); setForm({ nama: '', email: '', role: 'admin_dpc', scope: '', unit: '' }); };
  const openEdit = (r) => { setEditing(r); setForm({ nama: r.nama, email: r.email, role: r.role, scope: r.scope, unit: r.unit }); };
  const saveForm = () => {
    if (!form.nama.trim() || !form.email.trim()) { notify('Nama & email wajib', 'error'); return; }
    if (editing === 'new') setRoles([{ id: Date.now(), aktif: true, ...form }, ...roles]);
    else setRoles(roles.map((r) => (r.id === editing.id ? { ...r, ...form } : r)));
    notify(editing === 'new' ? 'Penugasan ditambahkan (undangan email terkirim — simulasi)' : 'Penugasan diperbarui');
    setEditing(null);
  };

  return (
    <>
      <div className="alert info">Hierarki peran (skema <code>core.role_assignment</code>): <b>Super Admin Provinsi ⊃ Admin DPC (kab/kota) ⊃ Admin PAC ⊃ Saksi/Kader</b>. Kab/kota <u>tidak dapat</u> mengubah data provinsi; pencabutan peran mengisi <code>revoked_at</code> (audit).</div>
      <div className="kpis">
        <Kpi label="Pengguna aktif" value={aktif} tone="good" />
        <Kpi label="Total penugasan" value={roles.length} tone="blue" />
        <Kpi label="Admin DPC" value={roles.filter((r) => r.role === 'admin_dpc').length} tone="gold" />
        <Kpi label="Saksi TPS" value={roles.filter((r) => r.role === 'saksi_tps').length} tone="blue" />
      </div>
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Penugasan peran</h2>
          <button className="btn" onClick={openNew}>+ Tugas baru</button>
        </div>
        <Table>
          <thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Cakupan</th><th>Unit</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {roles.map((r) => (
              <tr key={r.id}>
                <td><b>{r.nama}</b></td><td>{r.email}</td><td>{ROLE_LABEL[r.role] || r.role}</td><td>{r.scope}</td><td>{r.unit}</td>
                <td><span className={'badge ' + (r.aktif ? 'b-green' : 'b-gray')}>{r.aktif ? 'Aktif' : 'Nonaktif'}</span></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn secondary small" onClick={() => openEdit(r)}>Edit</button>{' '}
                  {r.aktif
                    ? <button className="btn danger small" onClick={() => setConfirmRevoke(r)}>Cabut</button>
                    : <button className="btn small" onClick={() => setRoles(roles.map((x) => (x.id === r.id ? { ...x, aktif: true } : x)))}>Aktifkan</button>}{' '}
                  <button className="btn secondary small" onClick={() => { setRoles(roles.filter((x) => x.id !== r.id)); notify('Penugasan dihapus', 'warn'); }}>Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>Mode demo — tersimpan di browser. Live: <code>core.role_assignment</code> (scope_level + geo) + undangan via Supabase Auth.</p>
      </div>

      {editing && (
        <Modal title={editing === 'new' ? 'Penugasan baru' : 'Edit penugasan'} onClose={() => setEditing(null)}
          footer={<><button className="btn secondary" onClick={() => setEditing(null)}>Batal</button><button className="btn" onClick={saveForm}>Simpan</button></>}>
          <div className="form-grid">
            <Field label="Nama lengkap"><input value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} /></Field>
            <Field label="Email"><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Peran"><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Cakupan (scope geo)"><input value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })} placeholder="mis. Kab. Sumenep / kec. Blega / provinsi" /></Field>
            <Field label="Unit organisasi"><input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="mis. DPC Sumenep" /></Field>
          </div>
        </Modal>
      )}
      {confirmRevoke && (
        <Modal title="Cabut peran?" onClose={() => setConfirmRevoke(null)}
          footer={<><button className="btn secondary" onClick={() => setConfirmRevoke(null)}>Batal</button><button className="btn danger" onClick={() => { setRoles(roles.map((x) => (x.id === confirmRevoke.id ? { ...x, aktif: false } : x))); setConfirmRevoke(null); notify('Peran dicabut (revoked_at terisi)', 'warn'); }}>Cabut Peran</button></>}>
          <p>Cabut peran <b>{ROLE_LABEL[confirmRevoke.role]}</b> dari <b>{confirmRevoke.nama}</b> ({confirmRevoke.scope})? Data audit tetap tersimpan.</p>
        </Modal>
      )}
    </>
  );
}
