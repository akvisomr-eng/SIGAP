import React, { useEffect, useState } from 'react';
import { Kpi, Table, StatusBadge } from '../components/ui.jsx';
import OrgAccessGuide from '../components/OrgAccessGuide.jsx';
import OrgStruktur from '../components/OrgStruktur.jsx';
import { KABKOTA, fmt } from '../lib/demoData.js';
import { demoMode, supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';

export default function Organisasi() {
  const { role } = useAuth();
  const isAdmin = ['super_admin', 'national_admin'].includes(role?.role);
  const [liveCounts, setLiveCounts] = useState(null);

  useEffect(() => {
    if (demoMode || !isAdmin) return undefined;
    let on = true;
    supabase.schema('core').from('role_assignment').select('scope_level').is('revoked_at', null).limit(5000)
      .then(({ data, error }) => {
        if (!on || error || !data) return;
        const c = {};
        data.forEach((r) => { const k = String(r.scope_level || '—'); c[k] = (c[k] || 0) + 1; });
        setLiveCounts(c);
      });
    return () => { on = false; };
  }, [isAdmin]);

  return (
    <>
      <div className="alert info">Pohon organisasi resmi (skema <code>core.party_unit</code>): <b>DPW Jawa Timur → DPC (38) → PAC (per kecamatan) → Ranting → Anak Ranting</b>. Terhubung ke <code>core.party_position</code> (pengurus), <code>field.page_worker</code> (kader/saksi), dan <code>ref.tps</code>.</div>
      <div className="kpis">
        <Kpi label="DPW" value="1" sub="DPW PPP Jawa Timur" tone="good" />
        <Kpi label="DPC terverifikasi" value={`${KABKOTA.filter((k) => k.dpc === 'Terverifikasi').length}/38`} tone="gold" />
        <Kpi label="PAC terdaftar" value={fmt(KABKOTA.reduce((a, k) => a + (k.pac || 0), 0))} sub={`Madura: ${KABKOTA.filter((k) => [3526, 3527, 3528, 3529].includes(k.id)).reduce((a, k) => a + (k.pac || 0), 0)} PAC`} tone="blue" />
        <Kpi label="Target struktur" value="38 DPC + 656 PAC" sub="1 PAC per kecamatan (total Jatim ±656)" />
      </div>
      <div className="panel">
        <h2>Status DPC &amp; PAC per Kab/Kota</h2>
        <Table>
          <thead><tr><th>Kab/Kota</th><th>DPC</th><th>PAC</th><th>% PAC vs kecamatan</th><th>Aksi</th></tr></thead>
          <tbody>
            {KABKOTA.filter((k) => k.dpc === 'Terverifikasi' || k.pac > 0).map((k) => (
              <tr key={k.id}>
                <td><b>{k.name}</b></td>
                <td><StatusBadge status={k.dpc} /></td>
                <td>{k.pac}</td>
                <td>{Math.min(100, Math.round((k.pac / 28) * 100))}%</td>
                <td><button className="btn secondary small" onClick={() => alert('Mode demo: generate PAC dari DPT/desa akan aktif saat Supabase terhubung (tabel core.party_unit).')}>Generate PAC</button></td>
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>DPC belum terverifikasi: {KABKOTA.length - KABKOTA.filter((k) => k.dpc === 'Terverifikasi').length}. Prioritas pembentukan mengikuti <code>docs/JATIM_SCOPE.md</code> (Madura ✅ → Tapal Kuda → Malang → Pantura → lainnya).</p>
      </div>

      {(isAdmin || demoMode) && (
        <div className="panel">
          <h2>Penanggung Jawab Aktif per Tingkat {demoMode ? '(contoh — mode demo)' : '(live dari core.role_assignment)'}</h2>
          <div className="kpis">
            <Kpi label="Nasional" value={liveCounts?.national ?? (demoMode ? 2 : '—')} tone="purple" />
            <Kpi label="Kab/Kota (district)" value={liveCounts?.district ?? (demoMode ? 2 : '—')} tone="good" />
            <Kpi label="Kecamatan (subdistrict)" value={liveCounts?.subdistrict ?? (demoMode ? 1 : '—')} tone="gold" />
            <Kpi label="Desa (village)" value={liveCounts?.village ?? (demoMode ? 0 : '—')} />
            <Kpi label="TPS (saksi)" value={liveCounts?.tps ?? (demoMode ? 3 : '—')} tone="blue" />
          </div>
          {!demoMode && !liveCounts && isAdmin && <p className="mut small">Memuat jumlah penugasan… (jika kosong: tidak ada peran aktif atau RLS membatasi).</p>}
          <p className="mut small">Detail &amp; penetapan peran: menu <b>Pengguna &amp; Peran</b> (khusus super admin/nasional).</p>
        </div>
      )}

      <OrgStruktur mode="province" />
      <OrgAccessGuide />
    </>
  );
}
