import React from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { demoMode } from '../lib/supabase';

const GROUPS = [
  { label: 'Utama', items: [
    ['/', '📊', 'Dashboard Provinsi'],
    ['/master-kabkota', '🗺️', 'Master Kab/Kota (38)'],
    ['/dpt', '🗳️', 'DPT 2029'],
    ['/peta-politik', '🎨', 'Peta Politik per Kab/Kota'],
  ]},
  { label: 'Organisasi', items: [
    ['/organisasi', '🏢', 'DPW / DPC / PAC'],
    ['/tim-sukses', '🤝', 'Tim Sukses & Saksi'],
    ['/pengguna', '👥', 'Pengguna & Peran'],
  ]},
  { label: 'Pemenangan', items: [
    ['/program', '🚀', 'Program & Kegiatan'],
    ['/keuangan', '💰', 'Keuangan & Serapan'],
    ['/aspirasi', '📣', 'Aspirasi Masyarakat'],
    ['/usulan-program', '📝', 'Usulan Program (PAC→DPW)'],
    ['/forecast', '🔮', 'Forecast Suara 2029'],
    ['/tps-realtime', '🟢', 'TPS Real-Time (Hari-H)'],
  ]},
  { label: 'Administratif', items: [
    ['/laporan', '📄', 'Laporan & Export'],
    ['/pengaturan', '⚙️', 'Pengaturan & Mode'],
  ]},
];

const TITLES = {
  '/': 'Dashboard Super Admin Provinsi Jawa Timur',
  '/master-kabkota': 'Master Data 38 Kab/Kota',
  '/dpt': 'Daftar Pemilih Tetap (DPT) 2029',
  '/peta-politik': 'Peta Politik per Kab/Kota',
  '/organisasi': 'Struktur Organisasi — DPW / DPC / PAC',
  '/tim-sukses': 'Tim Sukses, Kader & Saksi',
  '/pengguna': 'Pengguna & Role Assignment',
  '/program': 'Program & Kegiatan Pemenangan',
  '/keuangan': 'Keuangan — Rencana vs Serapan',
  '/aspirasi': 'Aspirasi Masyarakat per Dapil',
  '/usulan-program': 'Usulan Program dari PAC / DPC',
  '/forecast': 'Forecast Perolehan Suara 2029',
  '/tps-realtime': 'Input Perolehan Suara TPS Real-Time',
  '/laporan': 'Laporan & Ekspor Data',
  '/pengaturan': 'Pengaturan Aplikasi',
};

export default function Layout() {
  const { pathname } = useLocation();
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
        {GROUPS.map((g) => (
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
          <h1>{TITLES[pathname] || 'SIGAP 2029'}</h1>
          <div className="spacer" />
          <span className={'mode-badge' + (demoMode ? '' : ' live')}>{demoMode ? 'MODE DEMO' : 'LIVE — SUPABASE'}</span>
        </div>
        <div className="content">
          <Outlet />
        </div>
      </div>
    </>
  );
}
