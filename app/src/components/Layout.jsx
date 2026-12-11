import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { demoMode, supabase } from '../lib/supabase';
import { useAuth, PROVINCE_ROLES, DPC_ROLES, PAC_ROLES, RELAWAN_ROLES } from '../lib/auth.jsx';
import { Toaster } from './ui.jsx';
import { PITCH_ALLOW } from './ProvinceGate.jsx';

const PITCH = import.meta.env.VITE_PITCH === '1';

const PROVINCE_ONLY = ['super_admin', 'national_admin'];
// Item sidebar → peran yang boleh melihatnya (demo mode: semua tampil)
const ITEM_ROLES = {
  '/dpc': DPC_ROLES,
  '/pac': PAC_ROLES,
  '/relawan': RELAWAN_ROLES,
  '/pengguna': PROVINCE_ONLY,
};

const GROUPS = [
  { label: 'Utama', items: [
    ['/', '📊', 'Dashboard Provinsi'],
    ['/chat', '💬', 'Komunikasi (DM / Grup)'],
  ]},
  { label: 'Data & Master', items: [
    ['/master-kabkota', '🗺️', 'Master Kab/Kota (38)'],
    ['/dpt', '🗳️', 'DPT 2029 (agregat)'],
    ['/dpt-tps', '🎯', 'DPT per TPS 2029'],
    ['/peta-politik', '🎨', 'Peta Politik per Kab/Kota'],
    ['/organisasi', '🏢', 'DPW / DPC / PAC'],
    ['/tim-sukses', '🤝', 'Tim Sukses & Saksi'],
    ['/pengguna', '👥', 'Pengguna & Peran'],
  ]},
  { label: 'Pemenangan', items: [
    ['/program', '🚀', 'Program & Kegiatan'],
    ['/keuangan', '💰', 'Keuangan & Serapan'],
    ['/kunjungan', '🧭', 'Kunjungan & Rekrut'],
    ['/aspirasi', '📣', 'Aspirasi Masyarakat'],
    ['/usulan-program', '📝', 'Usulan Program (PAC→DPW)'],
    ['/forecast', '🔮', 'Forecast Suara 2029'],
    ['/tps-realtime', '🟢', 'TPS Real-Time (Hari-H)'],
    ['/command-center', '🛰️', 'Command Center Hari-H'],
    ['/gotv', '🔔', 'GOTV — Ajak Warga Hadir'],
    ['/target-tps', '🎯', 'Peta Target TPS (Merah/Kuning/Hijau)'],
    ['/skor-relawan', '⭐', 'Skor Kualitas Relawan'],
  ]},
  { label: 'Intelijen & Kepatuhan', items: [
    ['/ai', '🤖', 'War Room — Multi-Agent AI'],
    ['/regulasi', '⚖️', 'Pengetahuan Hukum & PKPU'],
    ['/integrasi-evoting', '🔌', 'Integrasi & Kesiapan E-Voting'],
  ]},
  { label: 'Kampanye & Audiens', items: [
    ['/kampanye', '📣', 'Kampanye WA / SMS / Email / Medsos'],
  ]},
  { label: 'Portal Lapisan Bawah', items: [
    ['/dpc', '🏙️', 'Konsol DPC (Kab/Kota)'],
    ['/pac', '🏘️', 'Konsol PAC (Kecamatan)'],
    ['/relawan', '📱', 'SIGAP Relawan (Android/PWA)'],
  ]},
  { label: 'Administratif', items: [
    ['/laporan', '📄', 'Laporan & Ekspor'],
    ['/pengaturan', '⚙️', 'Pengaturan & Mode'],
  ]},
];

const scopeText = (s) => ({ national: 'provinsi/nasional', provincial: 'provinsi', province: 'provinsi', district: 'kab/kota', subdistrict: 'kecamatan', tps: 'TPS' }[String(s)] || String(s || '—'));

const GROUPS_PITCH = PITCH
  ? GROUPS.map((g) => ({ ...g, items: g.items.filter(([to]) => PITCH_ALLOW.has(to)) })).filter((g) => g.items.length > 0)
  : GROUPS;

const TITLES = {
  '/': 'Dashboard Super Admin Provinsi Jawa Timur',
  '/chat': 'Komunikasi — Chat Antar Relawan & Grup',
  '/master-kabkota': 'Master Data 38 Kab/Kota',
  '/dpt': 'Daftar Pemilih Tetap (DPT) 2029 — Agregat',
  '/dpt-tps': 'DPT per TPS 2029 — Data Tetap Pemilih Tingkat TPS',
  '/peta-politik': 'Peta Politik per Kab/Kota',
  '/organisasi': 'Struktur Organisasi — DPW / DPC / PAC',
  '/tim-sukses': 'Tim Sukses, Kader & Saksi',
  '/pengguna': 'Pengguna & Role Assignment',
  '/program': 'Program & Kegiatan Pemenangan',
  '/keuangan': 'Keuangan — Rencana vs Serapan',
  '/kunjungan': 'Kunjungan & Rekrut Relawan (Visit Intelligence)',
  '/aspirasi': 'Aspirasi Masyarakat per Dapil',
  '/usulan-program': 'Usulan Program dari PAC / DPC',
  '/forecast': 'Forecast Perolehan Suara 2029',
  '/tps-realtime': 'Input Perolehan Suara TPS Real-Time',
  '/command-center': 'Command Center Hari-H',
  '/gotv': 'GOTV — Ajak Warga Hadir & Memilih',
  '/target-tps': 'Peta Target TPS — Merah/Kuning/Hijau',
  '/skor-relawan': 'Skor Kualitas Relawan (Pembinaan, Bukan Vonis)',
  '/ai': 'War Room — Multi-Agent Analisator AI',
  '/regulasi': 'Pengetahuan Hukum Pemilu & PKPU',
  '/integrasi-evoting': 'Integrasi & Kesiapan E-Voting',
  '/kampanye': 'Kampanye & Audiens — WA / SMS / Email / Medsos',
  '/laporan': 'Laporan & Ekspor Data',
  '/pengaturan': 'Pengaturan Aplikasi',
};

function CommandPalette({ open, onClose, items }) {
  const ALL = items;
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef(null);
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = s ? ALL.filter((x) => `${x.label} ${x.group}`.toLowerCase().includes(s)) : ALL;
    return list.slice(0, 12);
  }, [q]);
  useEffect(() => { if (open) { setQ(''); setIdx(0); setTimeout(() => inputRef.current?.focus(), 30); } }, [open]);
  useEffect(() => { setIdx(0); }, [q]);
  if (!open) return null;
  const go = (to) => { onClose(); navigate(to); };
  return (
    <div className="palette-overlay" onMouseDown={onClose}>
      <div className="palette" onMouseDown={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari menu / modul… (mis. ‘dpt tps’, ‘kampanye’, ‘ai’)"
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, matches.length - 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
            else if (e.key === 'Enter' && matches[idx]) go(matches[idx].to);
          }}
        />
        <div className="palette-list">
          {matches.map((m, i) => (
            <button key={m.to} className={'palette-item' + (i === idx ? ' active' : '')} onMouseEnter={() => setIdx(i)} onClick={() => go(m.to)}>
              <span>{m.ico}</span><span style={{ flex: 1 }}>{m.label}</span><span className="mut small">{m.group}</span>
            </button>
          ))}
          {matches.length === 0 && <div className="empty">Tidak ada hasil untuk “{q}”</div>}
        </div>
        <div style={{ padding: '6px 12px', borderTop: '1px solid var(--line)' }} className="mut small"><kbd>↑↓</kbd> navigasi • <kbd>Enter</kbd> buka • <kbd>Esc</kbd> tutup • <kbd>Ctrl K</kbd> buka palet</div>
      </div>
    </div>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [palOpen, setPalOpen] = useState(false);
  const { user, role, signOut, demoMode: liveDemo } = useAuth();
  const sessionUser = liveDemo ? null : user;
  const visibleGroups = useMemo(() => {
    const can = (to) => {
      const allow = ITEM_ROLES[to];
      if (!allow || liveDemo) return true;
      return role?.role && allow.includes(role.role);
    };
    return GROUPS_PITCH
      .map((g) => ({ ...g, items: g.items.filter(([to]) => can(to)) }))
      .filter((g) => g.items.length > 0);
  }, [role, liveDemo]);

  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); setPalOpen((v) => !v); }
      else if (e.key === 'Escape') setPalOpen(false);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const allVisible = useMemo(() => visibleGroups.flatMap((g) => g.items.map(([to, ico, label]) => ({ to, ico, label, group: g.label }))), [visibleGroups]);
  const title = TITLES[pathname] || (pathname.startsWith('/laporan/') ? 'Pratinjau Laporan — Kop DPW PPP Jawa Timur' : 'SIGAP 2029');

  return (
    <>
      <aside className="sidebar">
        <div className="brand">
          <div className="logo">PPP</div>
          <div>
            <b>SIGAP 2029</b>
            <small>Super Admin DPW Jatim</small>
          </div>
        </div>
        <button className="nav-item" onClick={() => setPalOpen(true)} style={{ marginBottom: 4, border: '1px dashed var(--line)' }}>
          <span className="ico">🔎</span>Cari menu… <kbd style={{ marginLeft: 'auto' }}>Ctrl K</kbd>
        </button>
        {visibleGroups.map((g) => (
          <div key={g.label}>
            <div className="nav-group">{g.label}</div>
            {g.items.map(([to, ico, label]) => (
              <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
                <span className="ico">{ico}</span>{label}
              </NavLink>
            ))}
          </div>
        ))}
      </aside>
      <div className="main">
        <div className="topbar">
          <h1>{title}</h1>
          <div className="spacer" />
          <button className="btn secondary small no-print" onClick={() => setPalOpen(true)}>🔎 <kbd>Ctrl K</kbd></button>
          <span className={'mode-badge' + (demoMode ? '' : ' live')}>{demoMode ? 'MODE DEMO' : 'LIVE — SUPABASE'}</span>
          {sessionUser && (
            <span className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="badge b-green" title={sessionUser.email}>{role ? `${role.role} · ${scopeText(role.scope)}` : sessionUser.email}</span>
              <button className="btn secondary small" onClick={signOut}>Keluar</button>
            </span>
          )}
        </div>
        <div className="content">
          <Outlet />
        </div>
      </div>
      <CommandPalette open={palOpen} onClose={() => setPalOpen(false)} items={allVisible} />
      {PITCH && <div role="status" style={{ background: '#b45309', color: '#1c0f02', padding: '6px 12px', textAlign: 'center', fontSize: 11.5, fontWeight: 700, letterSpacing: 0.3 }}>MODE PRESENTASI — TAMPILAN TERBATAS • BELUM DEPLOY RESMI • JANGAN DIKUTIP KELUAR</div>}
      <Toaster />
    </>
  );
}
