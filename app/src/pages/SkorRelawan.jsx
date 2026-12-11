// Skor Kualitas Relawan — alat pembinaan & audit profesionalisme, BUKAN penghukuman.
// Komponen (bobot bisa disetel pimpinan, tersimpan otomatis):
//   1) Kunjungan tercatat (Visit Intelligence)  2) P1 yang diselesaikan (closed-loop)
//   3) Kepatuhan biaya: pengajuan disetujui & bernota  4) Kartu yang menjadi relawan
// Keputusan akhir tetap pada manusia (PAC/DPC/DPW). Data contoh ditandai; di LIVE memakai data perangkat ini.
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Kpi, Table, downloadCSV, notify } from '../components/ui.jsx';
import { TIM_SUKSES } from '../lib/demoData.js';
import { getVisits, getProspects, getCosts, rp } from '../lib/visitIntel.js';
import { loadScope, saveScope } from '../lib/portal.js';

// Baseline CONTOH untuk tim inti (agar halaman hidup saat belum ada data lapangan)
const DEMO_BASE = [
  { nama: 'H. Subaidi', wilayah: 'Bangkalan', kunjungan: 46, p1Selesai: 9, rekrut: 6, approval: 96 },
  { nama: 'Ny. Robiah', wilayah: 'Pamekasan', kunjungan: 38, p1Selesai: 7, rekrut: 5, approval: 91 },
  { nama: 'Moh. Hosen', wilayah: 'Sampang', kunjungan: 29, p1Selesai: 5, rekrut: 3, approval: 88 },
  { nama: 'Siti Aminah', wilayah: 'Sumenep', kunjungan: 52, p1Selesai: 11, rekrut: 8, approval: 97 },
  { nama: 'A. Wafa', wilayah: 'Mojokerto', kunjungan: 18, p1Selesai: 2, rekrut: 1, approval: 74 },
  { nama: 'Lukman Hakim', wilayah: 'Jember', kunjungan: 33, p1Selesai: 6, rekrut: 4, approval: 93 },
];
const DEFAULT_WEIGHTS = { kunjungan: 30, p1: 30, nota: 25, rekrut: 15 };
const stars = (s) => (s >= 85 ? 5 : s >= 70 ? 4 : s >= 55 ? 3 : s >= 40 ? 2 : 1);
const badge = (s) => s >= 85 ? ['Unggul', 'b-green'] : s >= 70 ? ['Baik', 'b-green'] : s >= 55 ? ['Cukup', 'b-gold'] : s >= 40 ? ['Perlu pendampingan', 'b-gold'] : ['Perlu pembinaan intensif', 'b-red'];

export default function SkorRelawan() {
  const [weights, setWeights] = useState(() => ({ ...DEFAULT_WEIGHTS, ...loadScope('sigap_skor_weights', {}) }));
  const [open, setOpen] = useState(null);
  const setW = (k, v) => { const next = { ...weights, [k]: Math.max(0, Math.min(100, Number(v) || 0)) }; setWeights(next); saveScope('sigap_skor_weights', next); };
  const wTotal = weights.kunjungan + weights.p1 + weights.nota + weights.rekrut || 1;

  const rows = useMemo(() => {
    // Gabungkan baseline contoh + agregat nyata dari Visit Intelligence di perangkat ini
    const agg = new Map();
    const bump = (nama, key, n = 1) => { if (!nama) return; const a = agg.get(nama) || { nama, kunjungan: 0, p1Total: 0, p1Selesai: 0, rekrut: 0, biayaDiajukan: 0, biayaDisetujui: 0, biayaBerNota: 0 }; a[key] += n; agg.set(nama, a); };
    for (const v of getVisits()) bump(v.created_by_name, 'kunjungan');
    for (const p of getProspects({})) {
      if (p.aiTier === 'P1') bump(p.created_by_name, 'p1Total');
      if (p.aiTier === 'P1' && ['rekrut', 'simpatisan', 'followup2'].includes(p.status)) bump(p.created_by_name, 'p1Selesai');
      if (p.status === 'rekrut') bump(p.assigned_name || p.created_by_name, 'rekrut');
    }
    for (const c of getCosts({})) { bump(c.created_by_name, 'biayaDiajukan'); if (c.status === 'approved') bump(c.created_by_name, 'biayaDisetujui'); if (c.receipt || c.receipt_hash) bump(c.created_by_name, 'biayaBerNota'); }

    const names = new Map();
    for (const b of DEMO_BASE) names.set(b.nama, { nama: b.nama, wilayah: b.wilayah, demo: true, kunjungan: b.kunjungan, p1Selesai: b.p1Selesai, rekrut: b.rekrut, approval: b.approval, sumber: 'contoh' });
    for (const [nama, a] of agg) {
      const cur = names.get(nama) || { nama, wilayah: 'perangkat ini', demo: false, kunjungan: 0, p1Selesai: 0, rekrut: 0, approval: 100, sumber: 'data perangkat' };
      cur.kunjungan += a.kunjungan;
      cur.p1Selesai += a.p1Selesai;
      cur.rekrut += a.rekrut;
      if (a.biayaDiajukan > 0) cur.approval = Math.round((a.biayaDisetujui / a.biayaDiajukan) * 100);
      cur.sumber = names.has(nama) && a.kunjungan ? 'contoh + data' : 'data perangkat';
      names.set(nama, cur);
    }
    const arr = [...names.values()].map((r) => {
      const kunjunganScore = Math.min(100, Math.round((r.kunjungan / 40) * 100));
      const p1Score = Math.min(100, Math.round((r.p1Selesai / 8) * 100));
      const notaScore = r.approval;
      const rekrutScore = Math.min(100, Math.round((r.rekrut / 6) * 100));
      const score = Math.round((kunjunganScore * weights.kunjungan + p1Score * weights.p1 + notaScore * weights.nota + rekrutScore * weights.rekrut) / wTotal);
      return { ...r, kunjunganScore, p1Score, notaScore, rekrutScore, score, bintang: stars(score) };
    });
    return arr.sort((a, b) => b.score - a.score).map((r, i) => ({ ...r, rank: i + 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weights, wTotal]);

  const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.score, 0) / rows.length) : 0;
  const unggul = rows.filter((r) => r.score >= 85).length;
  const pend = rows.filter((r) => r.score < 55).length;
  const selected = rows.find((r) => r.nama === open) || null;

  return (
    <>
      <div className="kpis">
        <Kpi label="Relawan dinilai" value={rows.length} sub="contoh + data perangkat" tone="blue" />
        <Kpi label="Rata-rata skor" value={`${avg}/100`} tone={avg >= 70 ? 'good' : 'gold'} />
        <Kpi label="Unggul (≥85)" value={unggul} tone="good" />
        <Kpi label="Perlu pendampingan (<55)" value={pend} tone={pend ? 'red' : 'good'} />
      </div>

      <div className="alert info">⚖️ <b>Skor ini alat pembinaan, bukan vonis.</b> Input: kunjungan tercatat, P1 yang diselesaikan (closed-loop), kepatuhan biaya (disetujui &amp; bernota), kartu menjadi relawan. Pimpinan menilai dengan konteks (wilayah berat, bencana, beban kerja). <b>Tidak ada data pilihan perorangan — tidak pernah.</b> Disengketakan? Bawa bukti ke DPC/DPW — skor bisa dikoreksi manual.</div>

      <div className="panel">
        <h2>Bobot Penilaian (disesuaikan pimpinan — tersimpan otomatis)</h2>
        <div className="form-grid">
          {[['kunjungan', 'Kunjungan tercatat'], ['p1', 'P1 diselesaikan (closed-loop)'], ['nota', 'Kepatuhan biaya (nota & disetujui)'], ['rekrut', 'Kartu → relawan']].map(([k, label]) => (
            <label key={k} className="small">{label}: <b>{weights[k]}</b> / 100<input type="range" min="0" max="100" value={weights[k]} onChange={(e) => setW(k, e.target.value)} style={{ width: '100%' }} aria-label={label} /></label>
          ))}
        </div>
        <p className="mut small">Total bobot {wTotal} — otomatis dinormalisasi. Default: Kunjungan 30 • P1 30 • Nota 25 • Rekrut 15.</p>
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Leaderboard Relawan</h2>
          <button className="btn secondary" onClick={() => downloadCSV('skor_relawan.csv', rows.map((r) => ({ rank: r.rank, nama: r.nama, wilayah: r.wilayah, kunjungan: r.kunjungan, p1_selesai: r.p1Selesai, rekrut: r.rekrut, kepatuhan_biaya_pct: r.approval, skor: r.score, bintang: r.bintang, sumber: r.sumber })))}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>#</th><th>Nama</th><th>Wilayah</th><th>Kunjungan</th><th>P1</th><th>Rekrut</th><th>Nota %</th><th>Skor</th><th>Bintang</th><th>Predikat</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const [pred, cls] = badge(r.score);
              return (
                <tr key={r.nama} onClick={() => setOpen(open === r.nama ? null : r.nama)} style={{ cursor: 'pointer' }} title="Klik untuk rincian">
                  <td><b>{r.rank}</b></td>
                  <td><b>{r.nama}</b><div className="mut small">{r.sumber}</div></td>
                  <td className="small">{r.wilayah}</td>
                  <td>{r.kunjungan}</td>
                  <td>{r.p1Selesai}</td>
                  <td>{r.rekrut}</td>
                  <td>{r.approval}%</td>
                  <td><b>{r.score}</b></td>
                  <td>{'★'.repeat(r.bintang)}{'☆'.repeat(5 - r.bintang)}</td>
                  <td><span className={'badge ' + cls}>{pred}</span></td>
                </tr>
              );
            })}
          </tbody>
        </Table>
        {selected && (
          <div style={{ marginTop: 12, background: '#0b1220', border: '1px solid #22304f', borderRadius: 10, padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <b>Rincian — {selected.nama} ({selected.wilayah})</b>
              <button className="btn secondary" style={{ padding: '3px 10px' }} onClick={() => { navigator.clipboard?.writeText(`Skor ${selected.score}/100 — ${selected.nama} (${selected.wilayah}). Komponen: Kunjungan ${selected.kunjunganScore}/100, P1 ${selected.p1Score}/100, Nota ${selected.notaScore}/100, Rekrut ${selected.rekrutScore}/100.`); notify('Ringkasan tersalin'); }}>📋 Salin</button>
            </div>
            <ul className="small" style={{ lineHeight: 1.9, margin: '8px 0 0', paddingLeft: 18 }}>
              <li>Kunjungan: {selected.kunjungan} tercatat → {selected.kunjunganScore}/100 (40 kunjungan = 100)</li>
              <li>P1 diselesaikan: {selected.p1Selesai} → {selected.p1Score}/100 (8 = 100)</li>
              <li>Kepatuhan biaya: {selected.approval}% pengajuan disetujui → {selected.notaScore}/100</li>
              <li>Kartu → relawan: {selected.rekrut} → {selected.rekrutScore}/100 (6 = 100)</li>
              <li><b>Skor akhir: {selected.score}/100 • {badge(selected.score)[0]}</b> — bobot: Kunjungan {weights.kunjungan}, P1 {weights.p1}, Nota {weights.nota}, Rekrut {weights.rekrut}</li>
            </ul>
            <p className="mut small" style={{ margin: '8px 0 0' }}>{selected.score >= 70 ? 'Pertahankan: jadikan mentor untuk relawan lain & kepercayaan lebih di lapangan.' : selected.score >= 55 ? 'Pendampingan: pasangkan dengan relawan unggul di kunjungan gabungan; review mingguan 30 menit.' : 'Intervensi: cek beban & hambatan (waktu/alat/transport), berikan pelatihan canvassing, evaluasi 30 hari.'} <Link to="/kunjungan" style={{ color: '#c4b5fd' }}>Kartu kunjungan →</Link></p>
          </div>
        )}
      </div>

      <p className="mut small" style={{ textAlign: 'center' }}>Skor memperhitungkan <b>jumlah aksi nyata yang tercatat</b>, bukan popularitas. Kartu Contoh diberi label; di LIVE, angka berasal dari aktivitas yang Anda catat sendiri di perangkat ini (mode demo) / dari Supabase (LIVE).</p>
    </>
  );
}
