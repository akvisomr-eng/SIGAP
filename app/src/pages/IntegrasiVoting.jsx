// Integrasi & Kesiapan E-Voting — SIGAP siap menjadi "plugin" saat sistem pemungutan suara elektronik berlaku.
// Fakta jujur: sampai hari ini belum ada UU/PKPU yang memberlakukan e-voting nasional. Halaman ini adalah KESIAPAN, bukan klaim.
// Prinsip mutlak: integrasi hanya level AGREGAT per TPS — kerahasiaan suara perorangan tidak pernah disentuh.
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Kpi, PanelTitle, notify } from '../components/ui.jsx';
import { loadScope, saveScope } from '../lib/portal.js';

const CHECKLIST = [
  { group: '⚖️ Legal & Regulasi', items: [
    'Undang-Undang perubahan UU 7/2017 tentang Pemilu yang mengatur e-voting resmi (BUKAN wacana)',
    'PKPU teknis: standar sistem, sertifikasi, tata cara, audit',
    'Keputusan KPU/putusan MK terkait konstitusionalitas e-voting',
    'Masa transisi: ketentuan pemungutan suara campuran (fisik + elektronik) bila ada',
    'Aturan kampanye digital di sekitar TPS elektronik',
    'Sanksi & sengketa hasil khusus e-voting (PHPU elektronik)',
  ]},
  { group: '🔐 Teknis & Keamanan', items: [
    'End-to-end verifiable voting (pemilih bisa verifikasi suaranya TANPA membukanya)',
    'Audit pihak ketiga independen terhadap sistem KPU (bukan sistem partai)',
    'Sertifikasi alat: pengacakan kertas/struk verifikasi, audit trail kriptografis',
    'Data center nasional + cadangan daya + replikasi lintas wilayah',
    'Proteksi UU PDP: tidak ada tautan identitas ↔ pilihan; akses tercatat',
    'Uji beban & simulasi bencana (jaringan mati, listrik padam, alat rusak)',
    'Fallback manual yang sah bila e-voting gagal di TPS',
  ]},
  { group: '👥 SDM & Organisasi', items: [
    'Saksi/petugas terlatih untuk memverifikasi mesin & hasil di TPS',
    'Simulasi nasional terbatas sebelum hari-H',
    'Sosialisasi ke pemilih (termasuk lansia & disabilitas — risiko digital divide)',
    'Tim respons insiden digital 24 jam',
    'Integrasi SOP SIGAP (C1 → e-C1) dilatih ke semua relawan',
  ]},
  { group: '🔌 Integrasi SIGAP (plugin siap pakai)', items: [
    'Adapter resmi diterbitkan SETELAH PKPU e-voting terbit (jangan bikin sebelum aturan ada)',
    'Hasil elektronik per TPS mengalir ke modul "TPS Real-Time (Hari-H)" HANYA agregat',
    'Kode hash/struk verifikasi TPS dicocokkan dengan laporan saksi (anti-kecurangan)',
    'Tidak ada impor data pilihan perorangan — pernah, tidak, tidak akan',
    'Audit log setiap akses integrasi; akses berjenjang DPC→DPW',
  ]},
];

const ADAPTER_SPEC = `// Kontrak integrasi SIGAP ↔ KPU e-Voting (draft, non-fungsional sampai regulasi terbit)
// Base URL contoh: https://evoting.kpu.go.id/api/v1  (ILUSTRASI — final mengikuti PKPU)
GET /tps/{kode_tps}/hasil-agregat        → { tps, suara_sah, suara: { "PPP": n, ... }, hash_receipt, waktu_cetak }
GET /tps/{kode_tps}/status-mesin         → { tps, status: "ok|gangguan", waktu_cek }
POST /verifikasi/hash-receipt            → { valid: true|false, tps, hash }
// Aturan: TIDAK ADA endpoint identitas pemilih ↔ pilihan. Permintaan seperti itu ditolak gateway.
// Auth: OAuth2 + mTLS + audit log wajib. Data masuk ke tabel report.tps_result terenkripsi,
// berstatus "pending verifikasi saksi" — bukan otomatis sah.`;

const PHASES = [
  ['Fase 0 — Sekarang', 'Pemantauan regulasi (UU/PKPU), penguatan saksi & C1, data TPS rapi (sudah jalan).'],
  ['Fase 1 — Regulasi terbit', 'Kembangkan adapter terhadap spesifikasi PKPU; uji coba internal; pelatihan saksi.'],
  ['Fase 2 — Uji coba resmi terbatas', 'Ikut simulasi/pilot KPU bila diundang; catat temuan; perbaiki SIGAP.'],
  ['Fase 3 — Hari-H e-voting', 'Agregat TPS otomatis masuk TPS Real-Time; saksi tetap memverifikasi; tidak ada data perorangan.'],
];

export default function IntegrasiVoting() {
  const [checks, setChecks] = useState(() => loadScope('sigap_evoting_checks', {}));
  useEffect(() => { saveScope('sigap_evoting_checks', checks); }, [checks]);
  const total = CHECKLIST.reduce((a, g) => a + g.items.length, 0);
  const done = Object.values(checks).filter(Boolean).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const toggle = (key) => setChecks((c) => ({ ...c, [key]: !c[key] }));

  return (
    <>
      <div className="kpis">
        <Kpi label="Status e-voting nasional" value="BELUM BERLAKU" sub="menunggu UU/PKPU — jangan percaya klaim 'sudah e-voting'" tone="red" />
        <Kpi label="Kesiapan SIGAP" value={`${pct}%`} sub={`${done}/${total} poin checklist`} tone={pct >= 80 ? 'good' : 'gold'} />
        <Kpi label="Prinsip #1" value="Kerahasiaan" sub="agregat per TPS — tidak pernah perorangan" tone="blue" />
        <Kpi label="Jalur integrasi" value="Adapter" sub="diaktifkan hanya setelah regulasi terbit" />
      </div>

      <div className="alert" style={{ borderColor: '#b45309' }}>⚠️ <b>Fakta, bukan klaim:</b> sampai hari ini Indonesia <b>belum</b> memberlakukan e-voting untuk Pemilu; pemungutan suara tetap dengan surat suara fisik &amp; coblos. Bila regulasi terbit nanti, SIGAP sudah menyiapkan <b>kerangka plugin (adapter)</b> — bukan sistem tandingan KPU. Tidak ada apapun di halaman ini yang menggantikan KPU atau mempercepat klaim resmi.</div>

      <div className="panel">
        <PanelTitle>🗳️ Apa yang berubah (dan tidak berubah) bagi SIGAP saat e-voting berlaku</PanelTitle>
        <ul className="small" style={{ lineHeight: 1.9, margin: 0, paddingLeft: 18 }}>
          <li><b>TETAP:</b> saksi di TPS, verifikasi hasil, foto/hash bukti, eskalasi sengketa, CRM relawan, kunjungan &amp; rekrut — semua berjalan sama.</li>
          <li><b>BERUBAH:</b> "foto C1 plano" menjadi <b>verifikasi hash/struk e-voting</b>; "input TPS realtime" menerima <b>agregat elektronik</b> (setelah diverifikasi saksi), bukan ketikan manual semata.</li>
          <li><b>TIDAK PERNAH BERUBAH:</b> tidak ada pencatatan pilihan perorangan; rekam jejak siapa memilih apa tidak akan pernah diimpor, dibeli, atau dibuat.</li>
        </ul>
      </div>

      <div className="panel">
        <h2>Checklist Kesiapan (simpan otomatis)</h2>
        {CHECKLIST.map((g) => (
          <div key={g.group} style={{ marginBottom: 14 }}>
            <div className="field-label" style={{ fontWeight: 700, color: '#c4b5fd', marginBottom: 6 }}>{g.group}</div>
            {g.items.map((item) => {
              const key = g.group + '::' + item;
              return (
                <button key={key} className={'rel-check' + (checks[key] ? ' done' : '')} style={{ display: 'flex', width: '100%', textAlign: 'left' }} onClick={() => toggle(key)} aria-pressed={!!checks[key]}>
                  <span className="rel-check-box">{checks[key] ? '✓' : ''}</span><span style={{ fontSize: 13 }}>{item}</span>
                </button>
              );
            })}
          </div>
        ))}
        <div className="rel-progress" aria-hidden><div style={{ width: `${pct}%` }} /></div>
        <p className="mut small" style={{ marginTop: 6 }}>{done}/{total} poin selesai. Checklist ini alat internal — status resmi ada di KPU/UU/PKPU.</p>
      </div>

      <div className="panel">
        <h2>🔌 Spesifikasi Adapter Integrasi (draft)</h2>
        <pre style={{ background: '#0b1220', border: '1px solid #22304f', borderRadius: 10, padding: 14, overflowX: 'auto', fontSize: 11.5, lineHeight: 1.6 }}>{ADAPTER_SPEC}</pre>
        <p className="mut small">Field final mengikuti PKPU — struktur di atas ilustrasi arah desain: agregat per TPS + hash verifikasi + audit, TANPA identitas pemilih. Adapter dikembangkan SETELAH regulasi terbit; sampai itu, tombol "uji koneksi" sengaja tidak disediakan (tidak ada yang bisa dikoneksikan).</p>
      </div>

      <div className="panel">
        <h2>Roadmap (4 fase)</h2>
        <ol className="small" style={{ lineHeight: 1.9, margin: 0, paddingLeft: 18 }}>{PHASES.map(([t, d]) => <li key={t}><b>{t}</b> — {d}</li>)}</ol>
        <p className="mut small">Modul terkait yang sudah hidup: <Link to="/tps-realtime">TPS Real-Time (Hari-H)</Link> • <Link to="/relawan">Portal Relawan (lapor C1)</Link> • <Link to="/regulasi">Pengetahuan Hukum &amp; PKPU</Link> • <Link to="/kunjungan">Kunjungan &amp; Rekrut</Link>.</p>
      </div>

      <div className="panel">
        <h2>Yang SIGAP tolak dengan tegas</h2>
        <ul className="small" style={{ lineHeight: 1.9, margin: 0, paddingLeft: 18 }}>
          <li>Teknologi/firma yang mengklaim bisa mengetahui <b>siapa memilih siapa</b> (dari mesin, struk, atau "bocoran") — selain ilegal, data semacam itu melanggar UU PDP.</li>
          <li>Integrasi yang mengekspor data pemilih partai/relawan menjadi basis co-voter targeting individual di dalam bilik suara.</li>
          <li>Klaim "SIGAP sudah mendukung e-voting sekarang" — <b>belum ada yang bisa mendukung apa yang belum diatur</b>. Kami membangun kesiapan, bukan hype.</li>
        </ul>
      </div>
    </>
  );
}
