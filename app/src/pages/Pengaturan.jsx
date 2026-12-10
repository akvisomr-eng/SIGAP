import React from 'react';
import { demoMode } from '../lib/supabase.js';

export default function Pengaturan() {
  const reset = () => {
    Object.keys(localStorage).filter((k) => k.startsWith('sigap_demo_')).forEach((k) => localStorage.removeItem(k));
    alert('Data demo di browser telah dihapus. Muat ulang halaman.');
  };

  return (
    <>
      <div className="panel">
        <h2>Mode aplikasi</h2>
        <p>Saat ini: <span className={'mode-badge' + (demoMode ? '' : ' live')}>{demoMode ? 'MODE DEMO' : 'LIVE — SUPABASE'}</span></p>
        {demoMode ? (
          <ol className="small" style={{ lineHeight: 1.9 }}>
            <li>Isi <code>app/.env</code> (lihat <code>.env.example</code>): <code>VITE_SUPABASE_URL=https://tigjhztpyemihxqawatj.supabase.co</code> dan <code>VITE_SUPABASE_ANON_KEY=…</code> (anon key dari Supabase → Project Settings → API).</li>
            <li>Jalankan ulang <code>npm run dev</code> — badge berubah menjadi LIVE.</li>
            <li>Semua modul menulis ke skema <code>field / service / money / core / ref</code> langsung (RLS + grants sudah terpasang via migrasi 0008).</li>
          </ol>
        ) : (
          <p className="small">Terhubung ke <code>tigjhztpyemihxqawatj.supabase.co</code>. Migrasi 0001–0008 terapan. Read-replica/realtime: aktifkan publication <code>supabase_realtime</code> pada <code>field.tps_result</code> untuk feed langsung.</p>
        )}
      </div>

      <div className="panel">
        <h2>Keamanan &amp; peran (RBAC)</h2>
        <ul className="small" style={{ lineHeight: 1.9 }}>
          <li><b>Super Admin Provinsi</b> (DPW): akses penuh seluruh modul + approve usulan program + verifikasi TPS.</li>
          <li><b>Admin DPC</b> (kab/kota): input/koreksi data wilayahnya sendiri (PAC/tim/program/aspirasi) — <u>tidak bisa</u> mengubah data provinsi.</li>
          <li><b>Admin PAC</b>: input tim/coklit wilayah kecamatan.</li>
          <li><b>Saksi TPS</b>: hanya input <code>field.tps_result</code> untuk TPS yang ditugaskan.</li>
          <li>Peran disimpan di <code>core.role_assignment</code> (scope_level: provinsi/kabkota/kecamatan/desa) — pencabutan peran = <code>revoked_at</code> terisi, data audit tetap tersimpan.</li>
          <li>NIK &amp; telepon terenkripsi (<code>nik_enc</code>/<code>phone_enc</code>) — jangan pernah ekspor kolom tersebut.</li>
        </ul>
      </div>

      <div className="panel">
        <h2>Dokumen acuan</h2>
        <ul className="small" style={{ lineHeight: 1.9 }}>
          <li><code>docs/JATIM_SCOPE.md</code> — lingkup 6/38 kab/kota &amp; urutan pengerjaan.</li>
          <li><code>docs/TARGET_*_2029.md</code> — target per wilayah tervalidasi Sainte-Laguë.</li>
          <li><code>docs/STRATEGI_DPW_JATIM_2029.md</code> — strategi menyeluruh (PT, marketing mix, war room).</li>
          <li><code>docs/TARGET_SUMENEP_2029.md</code> — contoh dokumen per wilayah (Sumenep).</li>
        </ul>
      </div>

      <div className="panel">
        <h2>Zona berbahaya</h2>
        <button className="btn danger" onClick={reset}>Hapus data demo di browser</button>
        <p className="mut small" style={{ marginTop: 8 }}>Hanya data mode demo (localStorage). Data live di Supabase tidak tersentuh.</p>
      </div>
    </>
  );
}
