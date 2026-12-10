import React from 'react';
import { useAuth } from '../lib/auth.jsx';
import Landing from '../pages/Landing.jsx';

// MODE DEMO: lolos langsung (tanpa kredensial). MODE LIVE: wajib sesi Supabase.
export default function RequireAuth({ children }) {
  const { demoMode, loading, session } = useAuth();
  if (demoMode) return children;
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b1220', color: '#a7f3d0', fontFamily: 'Segoe UI, system-ui, sans-serif' }}>
        <div style={{ textAlign: 'center' }}><div style={{ fontSize: 42 }}>☾★</div><p>Memuat SIGAP 2029…</p></div>
      </div>
    );
  }
  if (!session) return <Landing />;
  return children;
}
