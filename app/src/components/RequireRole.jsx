import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth, homeFor } from '../lib/auth.jsx';

// Gerbang peran: hanya peran di `allow` yang boleh masuk.
// Bila ditolak: tampilkan peran + tombol yang BERTINDAK (konsol saya / muat ulang / keluar),
// bukan layar buntu. Kegagalan memuat peran dibedakan dari "belum ditetapkan".
export default function RequireRole({ allow, children }) {
  const { demoMode, loading, session, role, roleError, signOut } = useAuth();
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

  const reload = () => window.location.reload();
  const konsol = homeFor(r);
  const konsolLabel = konsol === '/dpc' ? 'Buka Konsol DPC' : konsol === '/pac' ? 'Buka Konsol PAC' : konsol === '/relawan' ? 'Buka SIGAP Relawan' : 'Buka Dashboard';
  const isLoadError = !role || roleError || r === 'tanpa_peran';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(1000px 500px at 50% -10%, #14532d 0%, #0b1220 60%)', padding: 20, fontFamily: 'Segoe UI, system-ui, sans-serif', color: '#e6ecf7' }}>
      <div style={{ maxWidth: 470, width: '100%', background: '#141f36', border: '1px solid #22304f', borderRadius: 16, padding: 28, textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>{isLoadError ? '⚠️' : '🛡️'}</div>
        <h1 style={{ fontSize: 19, margin: '0 0 8px' }}>{isLoadError ? 'Peran Belum Bisa Dimuat' : 'Area Ini Bukan untuk Peran Anda'}</h1>
        <p style={{ color: '#a7f3d0', fontSize: 13, margin: '0 0 4px' }}>
          Akun Anda: <b>{session.user?.email}</b><br />
          Peran aktif: <b>{r && r !== 'tanpa_peran' ? r : (roleError ? 'gagal dimuat' : 'belum ditetapkan')}</b>
        </p>
        <p style={{ color: '#8fa3bf', fontSize: 12, lineHeight: 1.7, margin: '12px 0 16px' }}>
          {isLoadError
            ? <>Koneksi/server tidak merespons saat membaca peran Anda — <b>data Anda aman</b>. Coba muat ulang; bila berulang, hubungi Admin DPW PPP Jawa Timur memeriksa penetapan peran (menu <i>Pengguna &amp; Peran</i>).</>
            : <>Peran Anda dibatasi ke wilayah &amp; jenjangnya. Untuk halaman provinsi/DPW hanya terbuka bagi Admin Provinsi. Tidak perlu keluar — buka konsol Anda di bawah, atau hubungi Admin DPW PPP Jawa Timur bila peran Anda salah.</>}
        </p>
        <div style={{ display: 'grid', gap: 10 }}>
          {!isLoadError && (
            <Link to={konsol} style={{ background: '#22c55e', color: '#04120c', border: 0, borderRadius: 12, padding: '13px 28px', fontSize: 14, fontWeight: 800, textDecoration: 'none' }}>➡️ {konsolLabel}</Link>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button onClick={reload} style={{ background: '#22304f', color: '#e6ecf7', border: '1px solid #33415f', borderRadius: 12, padding: '11px 22px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>🔄 Muat Ulang</button>
            <button onClick={signOut} style={{ background: 'transparent', color: '#8fa3bf', border: '1px solid #33415f', borderRadius: 12, padding: '11px 22px', fontSize: 13, cursor: 'pointer' }}>Keluar</button>
          </div>
        </div>
        <p style={{ color: '#4b5b7d', fontSize: 10, margin: '14px 0 0' }}>build {typeof __APP_BUILD__ !== 'undefined' ? __APP_BUILD__ : 'dev'}</p>
      </div>
    </div>
  );
}
