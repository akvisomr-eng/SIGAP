import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const demoMode = !url || !anonKey;
export const supabase = demoMode ? null : createClient(url, anonKey);

// Skema non-public: pakai .schema('field' | 'service' | 'report' | 'money' | 'core')
export function schemaTable(schema, table) {
  return supabase.schema(schema).from(table);
}
