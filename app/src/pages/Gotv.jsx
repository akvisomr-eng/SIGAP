// GOTV (Get Out The Vote) — rencana & template legal untuk mengajak basis hadir ke TPS.
// Prinsip: hanya ke kontak opt-in, selalu ada cara berhenti (STOP), tanpa hoaks, tanpa politik uang,
// tanpa tekanan/paksaan memilih — mengajak HADIR & memilih sesuai nurani.
// Catatan: "memastikan pilihan" mustahil & ilegal (kerahasiaan suara); yang kita kejar: HADIR + TERHITUNG.
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Kpi, PanelTitle, notify } from '../components/ui.jsx';
import { loadScope, saveScope } from '../lib/portal.js';

const PHASES = [
  { fase: 'H-30', fokus: 'Pastikan Coklit & kesadaran', template: 'Assalamualaikum {nama}. Pekan ini tim PPP {daerah} berkeliling mencocokkan data pemilih. Mohon cek nama Anda di cekdptonline.kpu.go.id — atau balas pesan ini, kami bantu. Salam, Relawan PPP {daerah}. Balas STOP untuk berhenti.' },
  { fase: 'H-14', fokus: 'Profil kandidat & visi-misi (edukasi, bukan janji)', template: '{nama}, kenalilah siapa yang akan Anda percaya 5 tahun ke depan. PPP {daerah} mengusung program nyata: Harga Kebutuhan Rakyat, beasiswa santri, UMKM naik kelas. Sesi pojok warga: {tanggal} di {daerah}. — PPP' },
  { fase: 'H-7', fokus: 'Ingat hari-H & TPS Anda', template: '{nama}, 7 hari lagi menuju pencoblosan. TPS Anda: {tps}. Jam buka 07.00–13.00. Bawa KTP-el/e-KTP. Keluarga Anda di {daerah}, ayo hadir bersama. Salam PPP.' },
  { fase: 'H-3', fokus: 'Jemput bola: lansia/disabilitas/sakit', template: 'Assalamualaikum {nama} — tim PPP {daerah} siap membantu keluarga lansia/yang butuh pendampingan ke TPS {tps} (kursi roda/kendaraan tersedia). Konfirmasi bila memerlukan bantuan. Aamiin.' },
  { fase: 'H-1', fokus: 'Pesan terakhir & doa', template: '{nama}, BESOK hari penentuan. Semoga Allah memberi kita pemimpin yang amanah & merakyat. Jaga kartu suara Bapak/Ibu/Saudara — gunakan hak suara dengan nurani. Sampai jumpa di TPS. — PPP {daerah}' },
  { fase: 'Hari-H +2 jam', fokus: 'Cek partisipasi (internal saksi saja)', template: '(Hanya untuk grup SAKSI & kader internal) {nama}, laporan C1 per TPS wajib masuk ≤2 jam setelah penghitungan. Foto + kirim via aplikasi Relawan. Jangan broadcast ke grup umum.' },
];
const LS = 'sigap_gotv_plan';
const loadPlan = () => { try { return JSON.parse(localStorage.getItem(LS) || 'null') || PHASES.map((p) => ({ ...p, id: p.fase, target: 100, done: false })); } catch { return []; } };

export default function Gotv() {
  const [plan, setPlan] = useState(loadPlan);
  useEffect(() => { try { localStorage.setItem(LS, JSON.stringify(plan)); } catch { /* penuh */ } }, [plan]);
  const done = plan.filter((p) => p.done).length;
  const copy = (text, fase) => { try { navigator.clipboard?.writeText(text); notify(`Template ${fase} tersalin — tempel di /kampanye atau WA`); } catch { notify('Clipboard diblokir — salin manual dari teks', 'warn'); } };
  const toggle = (id) => setPlan((p) => p.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));
  const setTarget = (id, v) => setPlan((p) => p.map((x) => (x.id === id ? { ...x, target: Math.max(0, Number(v) || 0) } : x)));

  return (
    <>
      <div className="kpis">
        <Kpi label="Fase rencana" value={plan.length} tone="blue" />
        <Kpi label="Selesai" value={`${done}/${plan.length}`} tone={done >= plan.length ? 'good' : 'gold'} />
        <Kpi label="Target kontak (contoh)" value={plan.reduce((a, p) => a + (p.target || 0), 0)} sub="isi target nyata per daerah Anda" />
        <Kpi label="Prinsip" value="Opt-in" sub="hanya kontak yang setuju; STOP selalu tersedia" tone="good" />
      </div>

      <div className="alert" style={{ borderColor: '#16a34a' }}>✅ <b>Batas legal GOTV — dipatuhi aplikasi ini:</b> (1) hanya ke kontak <b>opt-in</b>; selalu sertakan cara berhenti (<b>STOP</b>); (2) <b>dilarang</b> politik uang/iming-iming imbalan pilih; (3) <b>dilarang</b> hoaks &amp; kampanye hitam; (4) <b>dilarang</b> tekanan/intimidasi — pilihan adalah hak konstitusional; (5) tidak ada pengiriman otomatis tanpa gateway yang Anda isi kredensialnya di Pengaturan. Aplikasi ini menyiapkan <b>rencana + template + tanda centang</b>; eksekusi via <Link to="/kampanye">Kampanye WA/SMS</Link> atau manual.</div>

      <div className="panel">
        <PanelTitle>📅 Rencana Ajakan Hadir (H-30 → Hari-H)</PanelTitle>
        <table className="tbl">
          <thead><tr><th>Fase</th><th>Fokus</th><th>Target kontak</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {plan.map((p) => (
              <tr key={p.id}>
                <td><b>{p.fase}</b></td>
                <td className="small">{p.fokus}</td>
                <td><input type="number" min="0" value={p.target} onChange={(e) => setTarget(p.id, e.target.value)} style={{ width: 80 }} aria-label={`Target ${p.fase}`} /></td>
                <td><button className={'rel-check' + (p.done ? ' done' : '')} style={{ width: 'auto', padding: '4px 10px' }} onClick={() => toggle(p.id)} aria-pressed={p.done}><span className="rel-check-box">{p.done ? '✓' : ''}</span> {p.done ? 'Selesai' : 'Belum'}</button></td>
                <td className="small" style={{ minWidth: 220 }}><button className="btn secondary" style={{ padding: '4px 10px' }} onClick={() => copy(p.template, p.fase)}>📋 Salin template</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mut small">Template memakai variabel {'{nama} {daerah} {tps} {tanggal}'} — ditukar otomatis di <Link to="/kampanye">halaman Kampanye</Link>. Khusus H-1, tambahkan doa &amp; nama calon sesuai arahan DPW.</p>
      </div>

      <div className="panel">
        <h2>Lihat Template Lengkap per Fase</h2>
        {plan.map((p) => (
          <div key={p.id} style={{ marginBottom: 10, borderBottom: '1px solid #22304f', paddingBottom: 10 }}>
            <div className="field-label" style={{ fontWeight: 700, color: '#7fd6a4' }}>{p.fase} — {p.fokus}</div>
            <p className="small" style={{ margin: '4px 0', whiteSpace: 'pre-wrap', background: '#0b1220', border: '1px solid #22304f', borderRadius: 10, padding: 10 }}>{p.template}</p>
          </div>
        ))}
      </div>

      <div className="panel">
        <h2>Ukur yang Bisa Diukur Secara Legal</h2>
        <ol className="small" style={{ lineHeight: 1.9, margin: 0, paddingLeft: 18 }}>
          <li><b>Partisipasi TPS basis</b> vs DPT — dilaporkan saksi per TPS (agregat). Bandingkan dengan Pemilu 2024: naik/tetap/turun per desa.</li>
          <li><b>Persentase kehadiran posko &amp; kegiatan</b> (H-30…H) — diukur dari tab Kehadiran Kader (PAC).</li>
          <li><b>Rasio balas pesan / klik tautan</b> (bila via gateway resmi) — metrik engagement, bukan pilihan.</li>
          <li>❌ JANGAN ukur "siapa coblos siapa" — mustahil &amp; ilegal. Target kita: <b>hadir, terdaftar, membawa undangan/keluarga</b>, suara <b>terhitung</b> (C1 baik).</li>
        </ol>
        <p className="mut small">Eksekusi massal butuh gateway: isi kredensial di <Link to="/pengaturan">Pengaturan → Gateway Kampanye</Link>. Tanpa gateway, kirim wa.me manual dari <Link to="/kampanye">Kampanye</Link> — legal &amp; transparan.</p>
      </div>
    </>
  );
}
