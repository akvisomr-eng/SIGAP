import React, { useState } from 'react';
import { notify, Field, Modal } from '../components/ui.jsx';
import { demoMode } from '../lib/supabase.js';
import { AI_PROVIDERS, getAiConfig, saveAiConfig, clearAiConfig, callLLM } from '../lib/llm.js';

export default function Pengaturan() {
  const [ai, setAi] = useState(() => { const c = getAiConfig(); return { provider: c.provider || 'anthropic', apiKey: c.apiKey || '', model: c.model || '', baseUrl: c.baseUrl || '' }; });
  const [aiMsg, setAiMsg] = useState('');
  const [testing, setTesting] = useState(false);

  const providerDef = AI_PROVIDERS.find((p) => p.id === ai.provider) || AI_PROVIDERS[0];

  const simpanAi = () => {
    if (!ai.apiKey.trim()) { notify('Isi API key dulu (atau hapus untuk mode lokal gratis)', 'error'); return; }
    saveAiConfig({ provider: ai.provider, apiKey: ai.apiKey.trim(), model: ai.model.trim() || providerDef.model, baseUrl: ai.baseUrl.trim() || providerDef.baseUrl, headerStyle: providerDef.headerStyle });
    notify('Konfigurasi AI tersimpan di browser ini');
  };
  const testAi = async () => {
    setTesting(true); setAiMsg('Menghubungi LLM…');
    try { const r = await callLLM('Balas singkat: serapan anggaran SIGAP saat ini berapa persen?', 'Serapan ±21% (10 Des 2026)'); setAiMsg('✅ ' + r.slice(0, 400)); }
    catch (e) { setAiMsg('⛔ ' + e.message); }
    setTesting(false);
  };
  const hapusAi = () => { clearAiConfig(); setAi({ provider: 'anthropic', apiKey: '', model: '', baseUrl: '' }); setAiMsg(''); notify('Konfigurasi AI dihapus — kembali ke mode lokal gratis', 'warn'); };

  const reset = () => {
    Object.keys(localStorage).filter((k) => k.startsWith('sigap_')).forEach((k) => localStorage.removeItem(k));
    alert('Seluruh data demo & konfigurasi SIGAP di browser ini telah dihapus. Muat ulang halaman.');
  };

  return (
    <>
      <div className="panel">
        <h2>Mode aplikasi</h2>
        <p>Saat ini: <span className={'mode-badge' + (demoMode ? '' : ' live')}>{demoMode ? 'MODE DEMO' : 'LIVE — SUPABASE'}</span></p>
        {demoMode ? (
          <ol className="small" style={{ lineHeight: 1.9 }}>
            <li>Isi <code>app/.env</code> (lihat <code>.env.example</code>): <code>VITE_SUPABASE_URL=https://tigjhztpyemihxqawatj.supabase.co</code> dan <code>VITE_SUPABASE_ANON_KEY=sb_publishable_…</code> (publishable key — aman dibundel di frontend; jangan pakai secret key).</li>
            <li>Jalankan ulang <code>npm run dev</code> — badge berubah menjadi LIVE dan <b>halaman login muncul</b>.</li>
            <li>Akun tim dibuat oleh Admin Provinsi lewat Supabase Dashboard → Authentication → Users (pendaftaran publik <b>ditutup</b>). Setelah dibuat, isi penugasan peran di SQL: <code>insert into core.role_assignment (user_id, role, scope_level, regency_id) select id, 'district_coordinator', 'district', 3526 from auth.users where email = '…';</code> (regency_id hanya untuk admin kab/kota; <code>NULL</code> = provinsi/nasional).</li>
            <li>RLS tertutup per wilayah (migrasi 0010): publik tidak bisa membaca/menulis apa pun; data hanya untuk akun yang punya peran; DPC hanya melihat wilayahnya; hanya Provinsi yang bisa menghapus &amp; memverifikasi lintas wilayah.</li>
            <li>Foto C1 &amp; insiden: bucket Storage <code>sigap-bukti</code> (public-read dengan nama acak; upload hanya user terdaftar).</li>
            <li>Pelaporan relawan v2: 2 mode (🟢 Online kirim langsung lewat TLS/HTTPS + sesi login; ✈️ Offline antre di HP) — semua salinan lokal <b>terenkripsi AES-256-GCM</b> (kunci non-ekstraksi per perangkat, IndexedDB <code>sigap-offline</code>); sinkron otomatis saat online; resi tanpa konten.</li>
            <li>DPS &amp; DPT per TPS tersedia di menu <b>DPC → DPS &amp; DPT</b> dan <b>PAC → DPS &amp; DPT</b>, tersinkron <b>realtime</b> dari <code>ref.dps_tps</code>/<code>ref.dpt_tps</code> (migrasi 20261210130000 — jalankan sebelum dipakai di produksi).</li>
          </ol>
        ) : (
          <p className="small">Terhubung ke <code>tigjhztpyemihxqawatj.supabase.co</code>. Migrasi 0001–0010 (0010 = hardening: RLS tertutup + Storage bukti) + 20261210130000 (DPS &amp; DPT per TPS + publication realtime — <b>jalankan migrasi ini untuk mengaktifkan menu DPS &amp; DPT dan sinkron realtime</b>). Anda masuk sebagai akun terdaftar — akses dibatasi peran di <code>core.role_assignment</code>. Menu <b>DPC/PAC → DPS &amp; DPT</b> menampilkan <code>ref.dps_tps</code>/<code>ref.dpt_tps</code> dan ter-refresh realtime (<code>postgres_changes</code>).</p>
        )}
      </div>

      <div className="panel">
        <h2>Kecerdasan Buatan (Opsional — default GRATIS)</h2>
        <p className="mut small">SIGAP berjalan penuh dengan <b>multi-agent aturan lokal</b> (gratis, tanpa key). Isi API key di bawah <b>hanya jika</b> ingin jawaban chat LLM. Key disimpan di browser ini saja — tidak dikirim ke mana pun kecuali penyedia LLM yang dipilih, dan tidak pernah masuk repo.</p>
        <div className="form-grid">
          <Field label="Penyedia"><select value={ai.provider} onChange={(e) => setAi({ ...ai, provider: e.target.value, model: '', baseUrl: '' })}>{AI_PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Model (kosong = default)"><input value={ai.model} onChange={(e) => setAi({ ...ai, model: e.target.value })} placeholder={providerDef.model} /></Field>
          <Field label="API key"><input type="password" value={ai.apiKey} onChange={(e) => setAi({ ...ai, apiKey: e.target.value })} placeholder="sk-… / AIza… / …" /></Field>
          <Field label="Base URL (custom/OpenAI-compatible)"><input value={ai.baseUrl} onChange={(e) => setAi({ ...ai, baseUrl: e.target.value })} placeholder={providerDef.baseUrl || 'https://api.openai.com/v1/chat/completions'} /></Field>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <button className="btn" onClick={simpanAi}>Simpan konfigurasi</button>
          <button className="btn secondary" onClick={testAi} disabled={testing}>{testing ? 'Menguji…' : 'Uji panggil LLM'}</button>
          <button className="btn danger" onClick={hapusAi}>Hapus key (kembali gratis)</button>
        </div>
        {aiMsg && <p className="small" style={{ marginTop: 8, whiteSpace: 'pre-wrap' }}>{aiMsg}</p>}
        <p className="mut small" style={{ marginTop: 8 }}>Biaya ditanggung key Anda. Estimasi: Claude Haiku / GPT-4o-mini / Gemini Flash sangat murah (ratusan–ribuan rupiah per jawaban). Anjurkan limit penggunaan + key khusus.</p>
      </div>

      <div className="panel">
        <h2>Kampanye — jalur gateway berbayar</h2>
        <p className="small">Kampanye WA/SMS/Email/medsos saat ini memakai <b>jalur gratis click-to-send</b> (wa.me / sms: / mailto: / share). Struktur gateway berbayar (Fonnte, WhatsApp Cloud API/Meta, Twilio, endpoint kustom) sudah disiapkan di <b>Kampanye → tab Gateway Berbayar</b> — isi kredensial saat siap, tanpa mengubah kode.</p>
      </div>

      <div className="panel">
        <h2>Keamanan &amp; peran (RBAC)</h2>
        <ul className="small" style={{ lineHeight: 1.9 }}>
          <li><b>Super Admin Provinsi</b> (DPW): akses penuh + approve usulan + verifikasi TPS + hapus/koreksi.</li>
          <li><b>Admin DPC</b> (kab/kota): input/koreksi data wilayahnya — <u>tidak bisa</u> mengubah data provinsi.</li>
          <li><b>Admin PAC</b>: input tim/coklit kecamatan. <b>Saksi TPS</b>: hanya <code>field.tps_result</code> TPS-nya.</li>
          <li>NIK &amp; telepon terenkripsi (<code>nik_enc</code>/<code>phone_enc</code>) — jangan pernah ekspor.</li>
          <li>Audit: <code>core.role_assignment.revoked_at</code>, <code>ops.activity</code>, <code>field.ticket</code>, <code>ops.incident</code>.</li>
        </ul>
      </div>

      <div className="panel">
        <h2>Dokumen acuan</h2>
        <ul className="small" style={{ lineHeight: 1.9 }}>
          <li><code>docs/JATIM_SCOPE.md</code> — lingkup 6/38 kab/kota &amp; urutan.</li>
          <li><code>docs/TARGET_*_2029.md</code> — target per wilayah tervalidasi Sainte-Laguë.</li>
          <li><code>docs/STRATEGI_DPW_JATIM_2029.md</code> — strategi menyeluruh.</li>
          <li><code>docs/IMPORT_TPS.md</code> — alur impor data TPS/DPT.</li>
          <li>Modul <b>Pengetahuan Hukum &amp; PKPU</b> di aplikasi ini — ringkasan regulasi (uu/PKPU 2022–2024).</li>
        </ul>
      </div>

      <div className="panel">
        <h2>Zona berbahaya</h2>
        <button className="btn danger" onClick={reset}>Hapus seluruh data demo &amp; konfigurasi di browser</button>
        <p className="mut small" style={{ marginTop: 8 }}>Hanya data browser ini (localStorage). Data live di Supabase tidak tersentuh.</p>
      </div>
    </>
  );
}
