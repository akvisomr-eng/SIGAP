// assist.js — jembatan LIVE/DEMO untuk: Eskalasi Berjenjang (ops.escalation) &
// Pengetahuan AI bersama (core.ai_knowledge). Demo = localStorage; LIVE = Supabase + RLS.
import { demoMode, schemaTable } from './supabase.js';

const LS_ESC = 'sigap_demo_escalation';
const LS_KNOW = 'sigap_demo_ai_knowledge';

const loadLs = (k) => { try { const raw = localStorage.getItem(k); const a = raw ? JSON.parse(raw) : []; return Array.isArray(a) ? a : []; } catch { return []; } };
const saveLs = (k, rows) => { try { localStorage.setItem(k, JSON.stringify(rows)); } catch {} };

// ---------- Eskalasi ----------
export async function createEscalation({ title, detail, category = 'lainnya', severity = 'sedang', from_level = 'pac', to_level = 'dpc', from_unit = null, ref_type = 'manual', ref_id = null, ai_generated = false, ai_rationale = null }) {
  const row = { title, detail: detail || null, category, severity, from_level, to_level, from_unit, ref_type, ref_id: ref_id != null ? String(ref_id) : null, status: 'baru', ai_generated, ai_rationale, created_at: new Date().toISOString() };
  if (demoMode) { const next = [{ id: Date.now(), ...row }, ...loadLs(LS_ESC)]; saveLs(LS_ESC, next); return { data: next[0], error: null }; }
  const { data, error } = await schemaTable('ops', 'escalation').insert(row).select();
  return { data: data?.[0], error };
}

export async function listEscalations({ toLevels = null, limit = 50 } = {}) {
  if (demoMode) return loadLs(LS_ESC);
  let q = schemaTable('ops', 'escalation').select('*').order('created_at', { ascending: false }).limit(limit);
  if (toLevels?.length) q = q.in('to_level', toLevels);
  const { data, error } = await q;
  if (error) return [];
  return data || [];
}

export async function updateEscalation(id, patch) {
  if (demoMode) { const next = loadLs(LS_ESC).map((r) => (r.id === id ? { ...r, ...patch } : r)); saveLs(LS_ESC, next); return { error: null }; }
  const { error } = await schemaTable('ops', 'escalation').update(patch).eq('id', id);
  return { error };
}

// ---------- Pengetahuan AI ----------
export async function loadKnowledge(limit = 100) {
  if (demoMode) return loadLs(LS_KNOW);
  const { data, error } = await schemaTable('core', 'ai_knowledge').select('*').order('created_at', { ascending: false }).limit(limit);
  if (error) return [];
  return data || [];
}

export async function addKnowledge({ category = 'umum', title, content, tags = [], source = 'skenario_lapangan', scope_level = 'provinsi', confidence = 70 }) {
  const row = { category, title, content, tags, source, scope_level, confidence, created_at: new Date().toISOString() };
  if (demoMode) { const next = [{ id: Date.now(), ...row }, ...loadLs(LS_KNOW)]; saveLs(LS_KNOW, next); return { data: next[0], error: null }; }
  const { data, error } = await schemaTable('core', 'ai_knowledge').insert(row).select();
  return { data: data?.[0], error };
}
