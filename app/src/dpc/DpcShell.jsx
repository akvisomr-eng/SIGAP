import React, { useMemo, useState } from 'react';
import PortalShell from '../components/PortalShell.jsx';
import { useAuth } from '../lib/auth.jsx';
import { KABKOTA } from '../lib/demoData.js';
import { loadScope, saveScope } from '../lib/portal.js';
import { demoMode } from '../lib/supabase.js';

export const DPC_ITEMS = [
  { to: '/dpc', end: true, ico: '📊', label: 'Ringkasan' },
  { to: '/dpc/peta', ico: '🎨', label: 'Peta Politik & Target' },
  { to: '/dpc/program', ico: '🚀', label: 'Program & Kegiatan' },
  { to: '/dpc/keuangan', ico: '💰', label: 'Keuangan & Serapan' },
  { to: '/dpc/kunjungan', ico: '🧭', label: 'Kunjungan & Biaya Rekrut' },
  { to: '/dpc/usulan', ico: '📝', label: 'Usulan Program (PAC→DPW)' },
  { to: '/dpc/tim', ico: '🤝', label: 'Tim Sukses & Saksi' },
  { to: '/dpc/tps', ico: '🟢', label: 'TPS Real-Time (Hari-H)' },
  { to: '/dpc/dps-dpt', ico: '🗳️', label: 'DPS & DPT' },
  { to: '/dpc/aspirasi', ico: '📣', label: 'Aspirasi Masyarakat' },
  { to: '/dpc/insiden', ico: '🚨', label: 'Insiden Wilayah' },
  { to: '/dpc/organisasi', ico: '🏢', label: 'Organisasi DPC–PAC' },
  { to: '/dpc/chat', ico: '💬', label: 'Komunikasi (DM / Grup)' },
];

export default function DpcShell() {
  const { role } = useAuth();
  const lockedRegency = !demoMode && role?.role === 'district_coordinator' && role?.regencyId ? Number(role.regencyId) : null;
  const [scope, setScope] = useState(() => loadScope('sigap_dpc_scope', { regencyId: lockedRegency || 3526 }));
  const effRegency = lockedRegency || Number(scope.regencyId);
  const kab = useMemo(() => KABKOTA.find((k) => k.id === effRegency) || KABKOTA.find((k) => k.id === 3516) || KABKOTA[0], [effRegency]);
  const setRegency = (id) => { const next = { regencyId: Number(id) }; setScope(next); saveScope('sigap_dpc_scope', next); };

  const scopeNode = (
    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
      {lockedRegency ? (
        <span className="portal-lock" title="Peran Anda terkunci ke wilayah ini (role_assignment)">🔒 {kab.name}</span>
      ) : (
        <>
          <label className="mut small" htmlFor="dpc-scope" style={{ whiteSpace: 'nowrap' }}>Wilayah tugas</label>
          <select id="dpc-scope" value={kab.id} onChange={(e) => setRegency(e.target.value)} aria-label="Pilih wilayah">
            {KABKOTA.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
          </select>
          <span className="portal-lock free" title="Admin provinsi — bebas melihat semua wilayah">🏛️ Provinsi</span>
        </>
      )}
    </span>
  );

  return (
    <PortalShell
      theme="dpc"
      logoInitials="DPC"
      title="SIGAP DPC"
      subtitle="Konsol Kab/Kota"
      items={DPC_ITEMS}
      scopeNode={scopeNode}
      outletContext={{ kab, effRegency, lockedRegency, setRegency }}
      footerNote="Lapor ke DPW PPP Jawa Timur. Data 2024–2029: PPP + KPU; DPT 2029 masih ESTIMASI."
    />
  );
}
