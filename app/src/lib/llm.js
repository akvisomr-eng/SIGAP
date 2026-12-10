// Jembatan opsional ke LLM (hybrid mode). Tanpa key → semua fungsi AI memakai aturan lokal (gratis).
// Key disimpan di localStorage browser (BUKAN di repo). Anjurkan pakai key khusus dengan limit kecil.

const LS_KEY = 'sigap_ai_config';

export function getAiConfig() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch { return {}; }
}
export function saveAiConfig(cfg) {
  localStorage.setItem(LS_KEY, JSON.stringify(cfg));
}
export function clearAiConfig() {
  localStorage.removeItem(LS_KEY);
}

export const AI_PROVIDERS = [
  { id: 'anthropic', name: 'Anthropic (Claude)', model: 'claude-haiku-4-5', baseUrl: 'https://api.anthropic.com/v1/messages', headerStyle: 'anthropic' },
  { id: 'openai', name: 'OpenAI (GPT)', model: 'gpt-4o-mini', baseUrl: 'https://api.openai.com/v1/chat/completions', headerStyle: 'openai' },
  { id: 'google', name: 'Google (Gemini)', model: 'gemini-2.0-flash', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent', headerStyle: 'google' },
  { id: 'custom', name: 'Endpoint kompatibel OpenAI (Groq/OpenRouter/lokal)', model: 'llama-3.1-8b-instant', baseUrl: '', headerStyle: 'openai' },
];

export async function callLLM(question, contextSummary) {
  const cfg = getAiConfig();
  if (!cfg.provider || !cfg.apiKey) throw new Error('API key belum diisi. Pengaturan → Kecerdasan Buatan (Opsional).');
  const system = `Anda analis pemenangan PPP Jawa Timur 2029 di aplikasi SIGAP. Data ringkas: ${contextSummary}. Jawab singkat, praktis, Bahasa Indonesia. Jika menyebut angka, sebut sumbernya. Jika tidak yakin, katakan tidak yakin dan arahkan ke modul SIGAP terkait. Jangan mengarang pasal UU/PKPU — jika ragu, sebut "verifikasi di JDIH KPU".`;

  if (cfg.headerStyle === 'anthropic') {
    const res = await fetch(cfg.baseUrl || 'https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': cfg.apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: cfg.model || 'claude-haiku-4-5', max_tokens: 700, system, messages: [{ role: 'user', content: question }] }),
    });
    if (!res.ok) throw new Error('LLM error ' + res.status);
    const data = await res.json();
    return data?.content?.[0]?.text || '(kosong)';
  }
  if (cfg.headerStyle === 'google') {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + (cfg.model || 'gemini-2.0-flash') + ':generateContent?key=' + encodeURIComponent(cfg.apiKey), {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ system_instruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: question }] }] }),
    });
    if (!res.ok) throw new Error('LLM error ' + res.status);
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || '(kosong)';
  }
  // openai-compatible (juga untuk custom/Groq/OpenRouter)
  const baseUrl = cfg.baseUrl || 'https://api.openai.com/v1/chat/completions';
  const res = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + cfg.apiKey },
    body: JSON.stringify({ model: cfg.model || 'gpt-4o-mini', messages: [{ role: 'system', content: system }, { role: 'user', content: question }], max_tokens: 700 }),
  });
  if (!res.ok) throw new Error('LLM error ' + res.status);
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || '(kosong)';
}
