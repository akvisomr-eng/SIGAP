import React from 'react';
import { Kpi, Table, StatusBadge } from '../components/ui.jsx';

// Demo: contoh penugasan peran (skema core.role_assignment; revoked_at = audit)
const ROLES = [
  { id: 1, nama: 'Andi Prasetyo', email: 'andi@dpw-jatim.ppp.or.id', role: 'super_admin', scope: 'Provinsi Jatim', unit: 'DPW', aktif: true },
  { id: 2, nama: 'Siti Rahmah', email: 'siti@sumenep.ppp.or.id', role: 'admin_dpc', scope: 'Kab. Sumenep', unit: 'DPC Sumenep', aktif: true },
  { id: 3, nama: 'Badrul Huda', email: 'badrul@pamekasan.ppp.or.id', role: 'admin_dpc', scope: 'Kab. Pamekasan', unit: 'DPC Pamekasan', aktif: true },
  { id: 4, nama: 'Imam Syafi\'i', email: 'imam@bangkalan.ppp.or.id', role: 'admin_dpc', scope: 'Kab. Bangkalan', unit: 'DPC Bangkalan', aktif: true },
  { id: 5, nama: 'Lutfia Zahra', email: 'lutfia@dpw-jatim.ppp.or.id', role: 'tim_keuangan', scope: 'Provinsi Jatim', unit: 'DPW', aktif: true },
  { id: 6, nama: 'Rizky Ramadhan', email: 'rizky@sampang.ppp.or.id', role: 'saksi_tps', scope: 'Kab. Sampang', unit: 'DPC Sampang', aktif: false },
];

const ROLE_LABEL = { super_admin: 'Super Admin Provinsi', admin_dpc: 'Admin DPC (kab/kota)', admin_pac: 'Admin PAC (kecamatan)', tim_keuangan: 'Tim Keuangan', saksi_tps: 'Saksi TPS', kader: 'Kader / Relawan', viewer: 'Viewer' };

export default function Pengguna() {
  const aktif = ROLES.filter((r) => r.aktif).length;
  return (
    <>
      <div className="alert info">Hierarki peran (skema <code>core.role_assignment</code>): <b>Super Admin Provinsi ⊃ Admin DPC (kab/kota) ⊃ Admin PAC ⊃ Saksi/Kader</b>. Kab/kota <u>tidak dapat</u> mengubah data tingkat provinsi; perubahan peran tercatat (revoked_at) untuk audit.</div>
      <div className="kpis">
        <Kpi label="Pengguna aktif" value={aktif} tone="good" />
        <Kpi label="Admin DPC" value={ROLES.filter((r) => r.role === 'admin_dpc').length} tone="blue" />
        <Kpi label="Peran lain" value={ROLES.length - 3} sub="keuangan, saksi, kader" tone="gold" />
      </div>
      <div className="panel">
        <h2>Penugasan peran</h2>
        <Table>
          <thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Cakupan</th><th>Unit</th><th>Status</th></tr></thead>
          <tbody>
            {ROLES.map((r) => (
              <tr key={r.id}>
                <td><b>{r.nama}</b></td><td>{r.email}</td><td>{ROLE_LABEL[r.role] || r.role}</td><td>{r.scope}</td><td>{r.unit}</td>
                <td><span className={'badge ' + (r.aktif ? 'b-green' : 'b-gray')}>{r.aktif ? 'Aktif' : 'Nonaktif'}</span></td>
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>Undangan: DPW → undangan email ber-token (Supabase Auth invite) → peran otomatis tercatat di <code>core.role_assignment</code> dengan scope geo (provinsi/kab/kota/kecamatan/desa).</p>
      </div>
    </>
  );
}
