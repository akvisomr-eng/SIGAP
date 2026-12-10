import React, { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { error } = await signIn(email.trim(), password);
    setBusy(false);
    if (error) setMsg(error.message || 'Gagal masuk — periksa email & kata sandi.');
  };

  return (
    <div style={{ minHeight: '100vh', background: 'radial-gradient(1000px 500px at 50% -10%, #14532d 0%, #0b1220 60%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, fontFamily: 'Segoe UI, system-ui, sans-serif', color: '#e6ecf7' }}>
      <form onSubmit={submit} style={{ width: '100%', maxWidth: 420, background: '#141f36', border: '1px solid #22304f', borderRadius: 16, padding: 28, boxShadow: '0 30px 80px rgba(0,0,0,.5)' }}>
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div style={{ width: 72, height: 72, margin: '0 auto 10px', borderRadius: 18, background: 'radial-gradient(circle at 35% 35%, #22c55e, #14532d)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, color: '#04120c' }}>☾★</div>
          <h1 style={{ fontSize: 20, margin: 0, letterSpacing: 1 }}>SIGAP 2029</h1>
          <p style={{ color: '#8fa3bf', fontSize: 12, margin: '6px 0 0', letterSpacing: .5 }}>SISTEM INFORMASI GERAKAN ALLIANCE PEMILU<br />DPW PPP Jawa Timur</p>
        </div>
        <label style={{ display: 'grid', gap: 6, fontSize: 12, color: '#a7f3d0', marginBottom: 12 }}>
          Email dinas
          <input type="email" autoComplete="username" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="nama@ppp-jatim.id" style={{ background: '#0b1220', border: '1px solid #22304f', color: '#e6ecf7', borderRadius: 10, padding: '12px 14px', fontSize: 14 }} />
        </label>
        <label style={{ display: 'grid', gap: 6, fontSize: 12, color: '#a7f3d0', marginBottom: 14 }}>
          Kata sandi
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" style={{ background: '#0b1220', border: '1px solid #22304f', color: '#e6ecf7', borderRadius: 10, padding: '12px 14px', fontSize: 14 }} />
        </label>
        {msg && <div style={{ background: '#2a0f0f', border: '1px solid #7f1d1d', color: '#fecaca', borderRadius: 10, padding: '10px 12px', fontSize: 12, marginBottom: 12 }}>⚠️ {msg}</div>}
        <button type="submit" disabled={busy} style={{ width: '100%', background: '#22c55e', color: '#04120c', border: 0, borderRadius: 12, padding: 14, fontSize: 15, fontWeight: 800, cursor: 'pointer', opacity: busy ? .7 : 1 }}>{busy ? 'Memeriksa…' : 'Masuk'}</button>
        <p style={{ color: '#8fa3bf', fontSize: 10, lineHeight: 1.6, marginTop: 14, textAlign: 'center' }}>Akun hanya diterbitkan oleh Admin Provinsi (pendaftaran publik ditutup).<br />Lupa kata sandi? Hubungi Admin DPW PPP Jatim.<br />Akses diawasi &amp; dicatat (audit: core.role_assignment, ops.activity).</p>
      </form>
    </div>
  );
}
