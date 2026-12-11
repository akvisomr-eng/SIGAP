import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Layout from './Layout.jsx';
import { useAuth, PROVINCE_ROLES } from '../lib/auth.jsx';

// Gerbang aplikasi provinsi: hanya PROVINCE_ROLES (super admin/nasional/
// kordinator provinsi/analis/keuangan/auditor) yang boleh melihat dashboard
// provinsi. Peran lapisan bawah dialihkan otomatis ke konsolnya masing-masing;
// akun login tanpa peran melihat layar menunggu penetapan.
const PITCH = import.meta.env.VITE_PITCH === '1';
// Menu yang boleh tampil di MODE PRESENTASI (showcase ke pimpinan) — sisanya 404→'/'
export const PITCH_ALLOW = new Set(['/', '/keuangan', '/kunjungan', '/command-center', '/gotv', '/target-tps', '/skor-relawan', '/integrasi-evoting', '/tps-realtime', '/dpc', '/pac', '/relawan']);
export default function ProvinceGate() {
  const location = useLocation();
  const { demoMode, loading, role, roleError, signOut } = useAuth();
  if (PITCH && !PITCH_ALLOW.has(location.pathname)) return <Navigate to="/" replace />;
  if (demoMode) return <Layout />;
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b1220', color: '#a7f3d0', fontFamily: 'Segoe UI, system-ui, sans-serif' }}>
        <p>Memuat SIGAP 2029…</p>
      </div>
    );
  }
  const r = role?.role;
  if (r && PROVINCE_ROLES.includes(r)) return <Layout />;
  if (r === 'district_coordinator') return <Navigate to="/dpc" replace />;
  if (r === 'subdistrict_coordinator' || r === 'village_coordinator') return <Navigate to="/pac" replace />;
  if (r === 'page_worker') return <Navigate to="/relawan" replace />;

  // Login sah, tetapi peran belum ditetapkan / gagal dimuat — bukan layar error, hanya menunggu.
  const isLoadError = !role || roleError;
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(1000px 500px at 50% -10%, #14532d 0%, #0b1220 60%)', padding: 20, fontFamily: 'Segoe UI, system-ui, sans-serif', color: '#e6ecf7' }}>
      <div style={{ maxWidth: 460, background: '#141f36', border: '1px solid #22304f', borderRadius: 16, padding: 28, textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>{isLoadError ? '⚠️' : '🕐'}</div>
        <h1 style={{ fontSize: 19, margin: '0 0 8px' }}>{isLoadError ? 'Peran Belum Bisa Dimuat' : 'Menunggu Penetapan Peran'}</h1>
        <p style={{ color: '#a7f3d0', fontSize: 13, margin: '0 0 4px' }}>{isLoadError ? 'Koneksi/server tidak merespons saat membaca peran Anda — data Anda aman.' : 'Akun Anda berhasil masuk, tetapi belum memiliki peran di SIGAP.'}</p>
        <p style={{ color: '#8fa3bf', fontSize: 12, lineHeight: 1.7, margin: '12px 0 16px' }}>
          {isLoadError
            ? <>Coba muat ulang; bila berulang, hubungi Admin DPW PPP Jawa Timur — penetapan peran diperiksa lewat menu <i>Pengguna &amp; Peran</i>.</>
            : <>Peran (super admin provinsi, kordinator DPC/PAC, saksi TPS, dll.) <b>hanya bisa diberikan oleh Admin Provinsi</b> melalui menu <i>Pengguna &amp; Peran</i>. Hubungi Admin DPW PPP Jawa Timur untuk penetapan peran.</>}
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button onClick={() => window.location.reload()} style={{ background: '#22304f', color: '#e6ecf7', border: '1px solid #33415f', borderRadius: 12, padding: '12px 22px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>🔄 Muat Ulang</button>
          <button onClick={signOut} style={{ background: '#22c55e', color: '#04120c', border: 0, borderRadius: 12, padding: '12px 22px', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>Keluar</button>
        </div>
      </div>
    </div>
  );
}
