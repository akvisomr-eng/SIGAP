// useRealtime.js — langganan Supabase Realtime (postgres_changes) dengan debounce.
// Dipakai agar dashboard DPC/PAC langsung ter-refresh saat ref.dps_tps / ref.dpt_tps
// berubah (input DPC lain, impor KPU, sinkron coklit) — tanpa reload manual.
import { useEffect, useRef } from 'react';
import { demoMode, supabase } from './supabase.js';

/**
 * @param {Array<{schema?: string, table: string}>} tables
 * @param {() => void} onChange dipanggil (debounce 300 ms) setiap ada INSERT/UPDATE/DELETE
 */
export function useRealtime(tables, onChange) {
  const cbRef = useRef(onChange);
  cbRef.current = onChange;
  const key = JSON.stringify(tables);

  useEffect(() => {
    if (demoMode || !supabase) return undefined; // demo: data lokal, tidak ada kanal realtime
    if (typeof supabase.channel !== 'function') return undefined;
    let timer = null;
    const fire = () => { clearTimeout(timer); timer = setTimeout(() => cbRef.current?.(), 300); };
    let channel = null;
    try {
      channel = supabase.channel(`sigap-rt-${Math.random().toString(36).slice(2, 8)}`);
      for (const t of tables) {
        channel = channel.on('postgres_changes', { event: '*', schema: t.schema || 'public', table: t.table }, fire);
      }
      channel.subscribe();
    } catch {
      channel = null;
    }
    return () => {
      clearTimeout(timer);
      if (channel) { try { supabase.removeChannel(channel); } catch { /* abaikan */ } }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
