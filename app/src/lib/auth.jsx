import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, demoMode } from './supabase.js';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(!demoMode);

  const loadRole = useCallback(async (userId) => {
    if (!userId) { setRole(null); return; }
    try {
      const { data } = await supabase.schema('core').from('role_assignment').select('role, scope_level').eq('user_id', userId).is('revoked_at', null).limit(1);
      const r = (data && data[0]) || null;
      setRole(r ? { role: r.role, scope: r.scope_level } : { role: 'tanpa_peran', scope: '—' });
    } catch {
      setRole(null); // RLS: user tanpa role_assignment tidak bisa membaca — tampilkan "tanpa peran"
    }
  }, []);

  useEffect(() => {
    if (demoMode) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      loadRole(data.session?.user?.id);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      loadRole(newSession?.user?.id);
    });
    return () => sub?.subscription?.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = (email, password) => supabase.auth.signInWithPassword({ email, password });
  const signOut = () => supabase.auth.signOut();

  return (
    <AuthCtx.Provider value={{ session, user: session?.user ?? null, role, loading, demoMode, signIn, signOut }}>
      {children}
    </AuthCtx.Provider>
  );
}
