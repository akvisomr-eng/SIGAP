import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, demoMode } from './supabase.js';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

// Peran yang boleh membuka aplikasi provinsi (super admin dashboard dkk.)
export const PROVINCE_ROLES = ['super_admin', 'national_admin', 'province_coordinator', 'analyst', 'finance_officer', 'auditor'];
export const DPC_ROLES = [...PROVINCE_ROLES, 'district_coordinator'];
export const PAC_ROLES = [...PROVINCE_ROLES, 'subdistrict_coordinator', 'village_coordinator'];
export const RELAWAN_ROLES = [...PROVINCE_ROLES, 'district_coordinator', 'subdistrict_coordinator', 'village_coordinator', 'page_worker'];

// Konsol beranda untuk setiap peran — dipakai tombol "Buka Konsol Saya" di gerbang akses.
export const homeFor = (r) => {
  const role = typeof r === 'string' ? r : r?.role;
  if (!role || role === 'tanpa_peran') return '/';
  if (PROVINCE_ROLES.includes(role)) return '/';
  if (role === 'district_coordinator') return '/dpc';
  if (role === 'subdistrict_coordinator' || role === 'village_coordinator') return '/pac';
  if (role === 'page_worker') return '/relawan';
  return '/';
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [role, setRole] = useState(null);
  const [roleError, setRoleError] = useState(false);
  const [loading, setLoading] = useState(!demoMode);

  const loadRole = useCallback(async (userId) => {
    if (!userId) { setRole(null); setRoleError(false); return; }
    try {
      const { data, error } = await supabase.schema('core').from('role_assignment')
        .select('role, scope_level, province_id, regency_id, subdistrict_id, village_id, tps_id')
        .eq('user_id', userId).is('revoked_at', null).order('granted_at', { ascending: false }).limit(1);
      if (error) throw error; // → roleError: tampilkan "gagal memuat" + muat ulang, BUKAN "belum punya peran"
      const r = (data && data[0]) || null;
      setRoleError(false);
      setRole(r ? {
        role: r.role,
        scope: r.scope_level,
        provinceId: r.province_id ?? null,
        regencyId: r.regency_id ?? null,
        subdistrictId: r.subdistrict_id ?? null,
        villageId: r.village_id ?? null,
        tpsId: r.tps_id ?? null,
      } : { role: 'tanpa_peran', scope: null });
    } catch {
      setRole(null);
      setRoleError(true); // gagal memuat (jaringan/RLS/server) — jangan disangka "belum ditetapkan"
    }
  }, []);

  useEffect(() => {
    if (demoMode) { setLoading(false); return; }
    let alive = true;
    // Muat peran DULU, baru buka gerbang — mencegah layar "Belum Ada Akses"
    // tampil sesaat (atau menetap) saat query role_assignment belum selesai.
    const apply = async (userId) => {
      setLoading(true);
      try { await loadRole(userId); } finally { if (alive) setLoading(false); }
    };
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      apply(data.session?.user?.id);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      apply(newSession?.user?.id);
    });
    return () => { alive = false; sub?.subscription?.unsubscribe(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = (email, password) => supabase.auth.signInWithPassword({ email, password });
  const signUp = (email, password, fullName) =>
    supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
  const signOut = () => supabase.auth.signOut();

  return (
    <AuthCtx.Provider value={{ session, user: session?.user ?? null, role, roleError, loading, demoMode, signIn, signUp, signOut }}>
      {children}
    </AuthCtx.Provider>
  );
}
