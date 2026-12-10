import React from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { KABKOTA, PROGRAMS, TOTAL_BUDGET, TOTAL_SPENT, ASPIRASI, TPS_RESULTS, TPS_MASTER, kabkotaTargets, fmt, miliarShort } from '../lib/demoData.js';

function Kop({ org = 'sambung' }) {
  return (
    <div className="kop-head">
      <svg className="kop-logo" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="46" fill="#0d5c37" stroke="#fbbf24" strokeWidth="5" />
        <text x="50" y="60" textAnchor="middle" fontSize="28" fontWeight="800" fill="#ffffff" fontFamily="Georgia, serif">PPP</text>
      </svg>
      <div className="kop-text">
        <div className="org1">DEWAN PIMPINAN WILAYAH</div>
        <div className="org2">PARTAI PERSATUAN PEMBANGUNAN</div>
        <div className="org3">PROVINSI JAWA TIMUR</div>
        <div className="org4">Jl. Pahlawan — Surabaya • dpw@pppjatim.or.id • (031) 000-0000</div>
      </div>
      <svg className="kop-logo" viewBox="0 0 100 100" aria-hidden="true">
        <path d="M50 4 L61 35 L95 35 L67 55 L78 88 L50 66 L22 88 L33 55 L5 35 L39 35 Z" fill="#fbbf24" stroke="#0d5c37" strokeWidth="3" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

const DOCS = {
  'ringkasan-eksekutif': { no: '001/DPW-JTM/XII/2026', title: 'RINGKASAN EKSEKUTIF — TARGET PEMENANGAN 2029 SE-JAWA TIMUR', date: 'Surabaya, 10 Desember 2026' },
  'serapan': { no: '002/DPW-JTM/XII/2026', title: 'LAPORAN REALISASI SERAPAN ANGGARAN PROGRAM', date: 'Surabaya, 10 Desember 2026' },
  'aspirasi': { no: '003/DPW-JTM/XII/2026', title: 'REKAP ASPIRASI MASYARAKAT PER DAPIL', date: 'Surabaya, 10 Desember 2026' },
  'tps': { no: '004/DPW-JTM/XII/2026', title: 'REKAP HASIL TPS (SIMULASI / HARI-H)', date: 'Surabaya, 10 Desember 2026' },
};

export default function ReportPreview() {
  const { doc } = useParams();
  const meta = DOCS[doc];
  if (!meta) return <Navigate to="/laporan" replace />;
  const t = kabkotaTargets.totals;
  const spentPct = (TOTAL_SPENT / TOTAL_BUDGET) * 100;
  const perRegency = {};
  for (const r of TPS_RESULTS) {
    const cur = perRegency[r.regency_id] || (perRegency[r.regency_id] = { n: 0, votes: 0, verified: 0 });
    cur.n += 1; cur.votes += r.votes; if (r.status === 'verified') cur.verified += 1;
  }

  return (
    <>
      <div className="no-print" style={{ display: 'flex', gap: 8, marginBottom: 12, alignItems: 'center' }}>
        <Link className="btn secondary" to="/laporan">← Kembali ke Laporan</Link>
        <button className="btn" onClick={() => window.print()}>🖨 Cetak / Simpan PDF</button>
        <span className="mut small">Pratinjau resmi — {meta.no}</span>
      </div>

      <div className="kop">
        <Kop />
        <div className="doc-title">{meta.title}</div>
        <div className="doc-no">Nomor: {meta.no} • {meta.date}</div>

        {doc === 'ringkasan-eksekutif' && (
          <>
            <p>Kepada Yth. Ketua DPW PPP Jawa Timur dan seluruh Ketua DPC 38 kab/kota di tempat.</p>
            <p>Dengan hormat, bersama ini kami sampaikan ringkasan eksekutif posisi pemenangan se-Jawa Timur per <b>10 Desember 2026</b> sebagai bahan keputusan pimpinan.</p>
            <table>
              <thead><tr><th>Tingkat</th><th>2024 (baseline)</th><th>Target inti 2029</th><th>Gap</th></tr></thead>
              <tbody>
                <tr><td>DPR RI (JTRI 3/8/11)</td><td>0 kursi — 1.203.974 suara (hangus PT)</td><td><b>3 kursi REBUT</b> — 797.596 suara</td><td>+119.369</td></tr>
                <tr><td>DPRD Provinsi (8 dapil inti)</td><td>4 kursi — 978.008 suara</td><td><b>7 kursi</b> — 979.960 suara (stretch 8: 1.092.348)</td><td>+174.911</td></tr>
                <tr><td>DPRD Kab/Kota (6/38 terisi)</td><td>34 kursi — 506.710 suara</td><td><b>45 kursi</b> — 622.844 suara</td><td>+116.134</td></tr>
              </tbody>
            </table>
            <p><b>Capaian Madura 4/4 (6/38 kab/kota tervalidasi Sainte-Laguë):</b> Bangkalan 6 kursi (+17.430) • Sampang 7 (+16.430; rebut SG5) • Pamekasan 7 (+19.277) • Sumenep 8 (+15.018; rebut SM2 &amp; SM5) • Jember 7 (+26.247; JE1/JE5) • Mojokerto 10 gabungan kab+kota (+21.732; MJ4/KM1/KM2).</p>
            <p><b>Risiko utama:</b> (1) Parliamentary threshold DPR RI — 797.596 suara hanya bermakna bila PPP lolos PT 2029; (2) serapan anggaran baru ±{spentPct.toFixed(0)}% — perlu akselerasi &amp; reprio ke dapil REBUT; (3) 31 DPC belum terverifikasi; ratusan PAC belum terbentuk; (4) DPT 2029 belum terbit — semua angka DPT bersifat sementara.</p>
            <p><b>Langkah 90 hari:</b> (i) verifikasi 31 DPC &amp; pembentukan PAC prioritas Tapal Kuda—Malang—Pantura; (ii) audit serapan &amp; reprio Rp 20 miliar ke program yang berujung suara; (iii) latihan saksi &amp; simulasi C1 berjenjang di seluruh REBUT/NAIK; (iv) konsolidasi audiens (target +250.000 kontak opt-in via SIGAP Kampanye).</p>
            <p>Demikian ringkasan ini; atas perhatian pimpinan kami sampaikan terima kasih.</p>
          </>
        )}

        {doc === 'serapan' && (
          <>
            <p>Laporan posisi per <b>10 Desember 2026</b>. Sumber: SIGAP — skema <code>service.program</code> + <code>money.budget_line/expense</code>.</p>
            <table>
              <thead><tr><th>Kode</th><th>Program</th><th>Rencana (Rp miliar)</th><th>Terserap (Rp miliar)</th><th>Serapan</th><th>Progres</th></tr></thead>
              <tbody>
                {PROGRAMS.map((p) => (
                  <tr key={p.id}><td>{p.code}</td><td>{p.name}</td><td>{(p.planned / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 })}</td><td>{(p.spent / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 })}</td><td>{((p.spent / p.planned) * 100).toFixed(1)}%</td><td>{p.progress}%</td></tr>
                ))}
                <tr><td colSpan="2"><b>TOTAL</b></td><td><b>{(TOTAL_BUDGET / 1e9).toFixed(2)}</b></td><td><b>{(TOTAL_SPENT / 1e9).toFixed(2)}</b></td><td><b>{spentPct.toFixed(1)}%</b></td><td>—</td></tr>
              </tbody>
            </table>
            <p><b>Temuan auditor (Analisator SIGAP):</b> PRG-003 (Coklit) 17,8% menjelang deadline — eskalasi; PRG-006 (Saksi) 12,2% — perlu rekrutmen massal; PRG-007 (Beasiswa) 12,5% — verifikasi penerima; PRG-008 (OPS Center) 65,3% — sehat. Rekomendasi: reprio 25–30% sisa anggaran ke program terhubung langsung ke kursi (dapil REBUT).</p>
            <p>Kewajiban pelaporan: LPSDK berjalan (Sidakam), LPPDK ke KAP sebelum batas, audit KAP → KPU (PKPU 18/2023).</p>
          </>
        )}

        {doc === 'aspirasi' && (
          <>
            <p>Rekapitulasi aspirasi masyarakat yang masuk via SIGAP per <b>10 Desember 2026</b>.</p>
            <table>
              <thead><tr><th>Status</th><th>Jumlah</th></tr></thead>
              <tbody>
                {['baru', 'diproses', 'selesai'].map((s) => <tr key={s}><td style={{ textTransform: 'capitalize' }}>{s}</td><td>{ASPIRASI.filter((a) => a.status === s).length}</td></tr>)}
                <tr><td><b>Total</b></td><td><b>{ASPIRASI.length}</b></td></tr>
              </tbody>
            </table>
            <table>
              <thead><tr><th>No. Tiket</th><th>Dapil</th><th>Aspirasi</th><th>Kategori</th><th>Status</th></tr></thead>
              <tbody>{ASPIRASI.map((a) => <tr key={a.id}><td>{a.ticket_no}</td><td>{a.dapil || '—'}</td><td>{a.subject}</td><td>{a.category}</td><td>{a.status}</td></tr>)}</tbody>
            </table>
            <p><b>Komitmen:</b> setiap aspirasi dijawab ≤ 7 hari; aspirasi infrastruktur diverifikasi lapangan ≤ 14 hari; hasil dibawa ke reses berikutnya. Publikasi progres 1×/minggu di kanal dapil.</p>
          </>
        )}

        {doc === 'tps' && (
          <>
            <p><b>SIMULASI — bukan hasil resmi.</b> Menunjukkan alur rekap real-time hari pemungutan suara (C1 → TPS → PPD → PPK → KPU kab/kota → provinsi → RI; sengketa: PHPU MK).</p>
            <table>
              <thead><tr><th>Kab/Kota</th><th>TPS masuk</th><th>Σ Suara PPP</th><th>C1 terverifikasi</th></tr></thead>
              <tbody>
                {Object.entries(perRegency).map(([rid, v]) => <tr key={rid}><td>{KABKOTA.find((k) => k.id === Number(rid))?.name || rid}</td><td>{v.n}</td><td>{fmt(v.votes)}</td><td>{v.verified}/{v.n}</td></tr>)}
              </tbody>
            </table>
            <table>
              <thead><tr><th>TPS</th><th>Suara PPP</th><th>Sumber</th><th>Status</th></tr></thead>
              <tbody>{TPS_RESULTS.map((r) => <tr key={r.id}><td>{r.tps || r.tps_id}</td><td>{fmt(r.votes)}</td><td>{r.source}</td><td>{r.status}</td></tr>)}</tbody>
            </table>
            <p><b>Catatan saksi:</b> C1 Plano adalah bukti utama; keberatan ditulis di BA; foto C1 dikirim ke posko ≤15 menit; verifikasi berjenjang; selisih menentukan → PHPU 3 hari kerja (REG-005, REG-010, REG-014).</p>
          </>
        )}

        <div className="kop-sign">
          <div className="sign">
            <div>Surabaya, {meta.date.split(', ')[1]}</div>
            <div><b>Ketua DPW PPP Jawa Timur</b></div>
            <div className="space"></div>
            <div style={{ textDecoration: 'underline', fontWeight: 700 }}>_______________________</div>
            <div className="small">Mengetahui: Sekretaris DPW • Bendahara DPW</div>
          </div>
        </div>
        <p className="small" style={{ marginTop: 18, color: '#666', borderTop: '1px solid #ccc', paddingTop: 8 }}>Dokumen internal partai — dilarang disebarluaskan tanpa izin DPW. Angka DPT &amp; target 2029 bersifat sementara menunggu penetapan KPU. Sumber data: SIGAP 2029 (Sainte-Laguë; growth +5%; margin +12%) &amp; dokumen KPU/Bawaslu terkait.</p>
      </div>
    </>
  );
}
