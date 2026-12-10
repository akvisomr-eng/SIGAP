import React from 'react';
import { useAuth } from '../lib/auth.jsx';

// Gerbang peran: hanya peran di `allow` yang boleh masuk.
// User login tanpa peran yang cocok melihat layar "menunggu penetapan peran".
export default function RequireRole({ allow, children }) {
  const { demoMode, loading, session, role, signOut } = useAuth();
  if (demoMode) return children;
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b1220', color: '#a7f3d0', fontFamily: 'Segoe UI, system-ui, sans-serif' }}>
        <p>Memuat SIGAP 2029…</p>
      </div>
    );
  }
  if (!session) return children; // RequireAuth di luar sudah menangani layar masuk
  const r = role?.role;
  const ok = r && allow.includes(r);
  if (ok) return children;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(1000px 500px at 50% -10%, #14532d 0%, #0b1220 60%)', padding: 20, fontFamily: 'Segoe UI, system-ui, sans-serif', color: '#e6ecf7' }}>
      <div style={{ maxWidth: 460, background: '#141f36', border: '1px solid #22304f', borderRadius: 16, padding: 28, textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>🛡️</div>
        <h1 style={{ fontSize: 19, margin: '0 0 8px' }}>Belum Ada Akses ke Area Ini</h1>
        <p style={{ color: '#a7f3d0', fontSize: 13, margin: '0 0 4px' }}>
          Akun Anda: <b>{session.user?.email}</b><br />
          Peran aktif: <b>{r && r !== 'tanpa_peran' ? r : 'belum ditetapkan'}</b>
        </p>
        <p style={{ color: '#8fa3bf', fontSize: 12, lineHeight: 1.7, margin: '12px 0 16px' }}>
          Peran (super admin provinsi, kordinator DPC/PAC, saksi TPS, dll.) <b>hanya bisa diberikan oleh Admin Provinsi</b> melalui menu <i>Pengguna &amp; Peran</i> — tidak diberikan otomatis saat daftar. Hubungi Admin DPW PPP Jawa Timur untuk penetapan peran, lalu muat ulang halaman ini.
        </p>
        <button onClick={signOut} style={{ background: '#22c55e', color: '#04120c', border: 0, borderRadius: 12, padding: '12px 28px', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>Keluar</button>
        <p style={{ color: '#4b5b7d', fontSize: 10, margin: '14px 0 0' }}>build {typeof __APP_BUILD__ !== 'undefined' ? __APP_BUILD__ : 'dev'}</p>
      </div>
    </div>
  );
}
