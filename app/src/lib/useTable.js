import { useCallback, useEffect, useState } from 'react';
import { supabase, demoMode, schemaTable } from './supabase';

/**
 * useTable — ambil data dari Supabase (live) atau demo seed (localStorage).
 * opts.schema: nama schema (mis. 'field'); tanpa schema = public.
 */
export function useTable(name, demoData, opts = {}) {
  const storageKey = 'sigap_demo_' + name;
  const [rows, setRows] = useState(demoData);
  const [loading, setLoading] = useState(!demoMode);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (demoMode) {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
        if (Array.isArray(saved)) setRows(saved);
      } catch { /* abaikan */ }
      setLoading(false);
      return;
    }
    let q = opts.schema ? schemaTable(opts.schema, name).select('*') : supabase.from(name).select('*');
    if (opts.limit) q = q.limit(opts.limit);
    q.then(({ data, error }) => {
      if (error) setError(error.message);
      if (data) setRows(data);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  const persistDemo = (next) => {
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* penuh */ }
  };

  const insert = useCallback(async (row) => {
    const full = { id: Date.now(), created_at: new Date().toISOString(), ...row };
    if (demoMode) {
      setRows((prev) => { const next = [full, ...prev]; persistDemo(next); return next; });
      return { data: full, error: null };
    }
    const target = opts.schema ? schemaTable(opts.schema, name) : supabase.from(name);
    const { data, error } = await target.insert(row).select();
    return { data: data?.[0], error };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, opts.schema]);

  const update = useCallback(async (id, patch) => {
    if (demoMode) {
      setRows((prev) => { const next = prev.map((r) => (r.id === id ? { ...r, ...patch } : r)); persistDemo(next); return next; });
      return { error: null };
    }
    const target = opts.schema ? schemaTable(opts.schema, name) : supabase.from(name);
    const { error } = await target.update(patch).eq('id', id);
    return { error };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, opts.schema]);

  const remove = useCallback(async (id) => {
    if (demoMode) {
      setRows((prev) => { const next = prev.filter((r) => r.id !== id); persistDemo(next); return next; });
      return { error: null };
    }
    const target = opts.schema ? schemaTable(opts.schema, name) : supabase.from(name);
    const { error } = await target.delete().eq('id', id);
    return { error };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, opts.schema]);

  return { rows, loading, error, insert, update, remove, demoMode };
}
