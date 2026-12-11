import React, { useEffect, useMemo, useState } from 'react';
import PortalShell from '../components/PortalShell.jsx';
import { useAuth } from '../lib/auth.jsx';
import { KABKOTA } from '../lib/demoData.js';
import { loadScope, saveScope } from '../lib/portal.js';
import { demoMode, supabase } from '../lib/supabase.js';
import { CONTOH_KECAMATAN, kabToken } from '../lib/scope.js';

export const PAC_ITEMS = [
  { to: '/pac', end: true, ico: '📊', label: 'Ringkasan' },
  { to: '/pac/coklit', ico: '🗳️', label: 'Coklit Desa' },
  { to: '/pac/kader', ico: '👥', label: 'Kehadiran Kader' },
  { to: '/pac/tim', ico: '🤝', label: 'Tim Sukses & Saksi' },
  { to: '/pac/peta', ico: '🎨', label: 'Peta Politik (dari PAC)' },
  { to: '/pac/program', ico: '🚀', label: 'Program & Kegiatan' },
  { to: '/pac/kunjungan', ico: '💰', label: 'Biaya & Kunjungan Rekrut' },
  { to: '/pac/usulan', ico: '📝', label: 'Usulan & Aspirasi' },
  { to: '/pac/tps', ico: '🟢', label: 'TPS Real-Time' },
  { to: '/pac/dps-dpt', ico: '🗳️', label: 'DPS & DPT' },
  { to: '/pac/insiden', ico: '🚨', label: 'Insiden & SOP' },
  { to: '/pac/organisasi', ico: '🏢', label: 'Organisasi & Peran' },
  { to: '/pac/laporan', ico: '📄', label: 'Laporan PAC' },
  { to: '/pac/chat', ico: '💬', label: 'Komunikasi (DM / Grup)' },
];

export default function PacShell() {
  const { role } = useAuth();
  const isPacRole = role && ['subdistrict_coordinator', 'village_coordinator'].includes(role.role);
  const lockedRegency = !demoMode && isPacRole && role.regencyId ? Number(role.regencyId) : null;
  const lockedSubdistrict = !demoMode && isPacRole && role.subdistrictId ? Number(role.subdistrictId) : null;
  // Nama kecamatan dikunci dari ref.subdistrict (LIVE) bila peran terkunci ke subdistrict
  const [lockedSubName, setLockedSubName] = useState(null);
  useEffect(() => {
    if (!lockedSubdistrict) return undefined;
    let on = true;
    supabase.schema('ref').from('subdistrict').select('name').eq('id', lockedSubdistrict).maybeSingle()
      .then(({ data, error }) => { if (on && !error && data?.name) setLockedSubName(data.name); })
      .catch(() => {});
    return () => { on = false; };
  }, [lockedSubdistrict]);
  const [scope, setScope] = useState(() => loadScope('sigap_pac_scope', { regencyId: lockedRegency || 3526, kecamatan: (lockedRegency && CONTOH_KECAMATAN[lockedRegency]) ? CONTOH_KECAMATAN[lockedRegency][0] : 'Blega' }));
  const effRegency = lockedRegency || Number(scope.regencyId);
  const kecamatanList = CONTOH_KECAMATAN[effRegency] || [];
  const listKec = lockedSubName || (kecamatanList.includes(scope.kecamatan) ? scope.kecamatan : (kecamatanList[0] || '—'));
  const kecamatan = lockedSubName || listKec;
  const kab = useMemo(() => KABKOTA.find((k) => k.id === effRegency) || KABKOTA.find((k) => k.id === 3526) || KABKOTA[0], [effRegency]);
  const token = kabToken(kab);

  const setRegency = (id) => { if (lockedRegency) return; const next = { regencyId: Number(id), kecamatan: (CONTOH_KECAMATAN[Number(id)] || ['—'])[0] }; setScope(next); saveScope('sigap_pac_scope', next); };
  const setKecamatan = (kec) => { const next = { ...scope, kecamatan: kec }; setScope(next); saveScope('sigap_pac_scope', next); };

  const scopeNode = (
    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
      {lockedRegency ? (
        <span className="portal-lock" title="Peran Anda terkunci ke wilayah ini (role_assignment)">🔒 PAC {kecamatan}, {kab.name}</span>
      ) : (
        <>
          <label className="mut small" htmlFor="pac-scope" style={{ whiteSpace: 'nowrap' }}>Wilayah</label>
          <select id="pac-scope" value={kab.id} onChange={(e) => setRegency(e.target.value)} aria-label="Kabupaten/Kota">
            {KABKOTA.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
          </select>
          <select value={kecamatan} onChange={(e) => setKecamatan(e.target.value)} aria-label="Kecamatan">
            {kecamatanList.map((k) => <option key={k} value={k}>{k}</option>)}
            {kecamatanList.length === 0 && <option>{kecamatan}</option>}
          </select>
        </>
      )}
    </span>
  );

  return (
    <PortalShell
      theme="pac"
      logoInitials="PAC"
      title="SIGAP PAC"
      subtitle="Konsol Kecamatan"
      items={PAC_ITEMS}
      scopeNode={scopeNode}
      outletContext={{ kab, effRegency, lockedRegency, lockedSubdistrict, kecamatan, setKecamatan, kecamatanList, token }}
      footerNote="PAC mengusulkan → DPC memverifikasi → DPW menetapkan. DPT 2029 masih ESTIMASI."
    />
  );
}
