import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { downloadCSV, notify } from '../components/ui.jsx';
import { fmt } from '../lib/demoData.js';
import { loadScope } from '../lib/portal.js';

// Laporan PAC — cetak ringkasan kehadiran, coklit & insiden (print-friendly)
export default function PacLaporan() {
  const { kab, kecamatan, effRegency, token } = useOutletContext();
  const desaRows = loadScope('sigap_pac_desa_' + effRegency, []) || [];
  const kader = loadScope('sigap_pac_kader_' + effRegency + '_' + kecamatan, []) || [];
  const aspirasi = loadScope('sigap_pac_aspirasi_' + effRegency + '_' + kecamatan, []) || [];

  const totalDpt = desaRows.reduce((a, r) => a + (Number(r.dpt) || 0), 0);
  const totalCoklit = desaRows.reduce((a, r) => a + (Number(r.tercoklit) || 0), 0);
  const pct = totalDpt > 0 ? (totalCoklit / totalDpt) * 100 : 0;
  const hadir = kader.filter((k) => k.hadir).length;

  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan PAC ${kecamatan}</title><style>
  @media print { @page { size: A4; margin: 18mm; } }
  body { font-family: Georgia, 'Times New Roman', serif; color: #111; max-width: 720px; margin: 32px auto; padding: 0 16px; font-size: 13px; line-height: 1.6; }
  h1 { font-size: 20px; margin: 0 0 2px; border-bottom: 3px solid #111; padding-bottom: 8px; }
  h2 { font-size: 14px; margin: 22px 0 6px; text-transform: uppercase; letter-spacing: .06em; border-bottom: 1px solid #999; padding-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; }
  th { background: #f1f5f9; }
  .mut { color: #475569; font-size: 11px; }
  </style></head><body>
  <h1>Laporan PAC ${kecamatan}</h1>
  <p class="mut">DPC ${token} • PPP Jawa Timur • Dicetak ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} • DPT 2029 = ESTIMASI</p>
  <h2>1. Ringkasan Coklit</h2>
  <p>Total DPT: <b>${fmt(totalDpt)}</b> • Tercoklit: <b>${fmt(totalCoklit)}</b> • Progres: <b>${pct.toFixed(1)}%</b></p>
  <table><thead><tr><th>Desa</th><th>DPT</th><th>Tercoklit</th><th>%</th></tr></thead><tbody>${desaRows.map((r) => `<tr><td>${r.desa}</td><td>${fmt(r.dpt)}</td><td>${fmt(r.tercoklit)}</td><td>${r.dpt > 0 ? ((r.tercoklit / r.dpt) * 100).toFixed(1) : 0}%</td></tr>`).join('')}${desaRows.length === 0 ? '<tr><td colspan="4">Belum ada data desa.</td></tr>' : ''}</tbody></table>
  <h2>2. Kehadiran Kader (${hadir}/${kader.length})</h2>
  <table><thead><tr><th>Nama</th><th>Peran</th><th>Hadir</th></tr></thead><tbody>${kader.map((k) => `<tr><td>${k.nama}</td><td>${k.peran}</td><td>${k.hadir ? 'Ya' : 'Tidak'}</td></tr>`).join('')}${kader.length === 0 ? '<tr><td colspan="3">Belum ada data kader.</td></tr>' : ''}</tbody></table>
  <h2>3. Aspirasi Warga (${aspirasi.length})</h2>
  <table><thead><tr><th>No</th><th>Kategori</th><th>Subjek</th><th>Status</th></tr></thead><tbody>${aspirasi.map((a) => `<tr><td>${a.ticket_no}</td><td>${a.category}</td><td>${a.subject}</td><td>${a.status}</td></tr>`).join('')}${aspirasi.length === 0 ? '<tr><td colspan="4">Belum ada aspirasi tercatat.</td></tr>' : ''}</tbody></table>
  <p class="mut" style="margin-top:24px;border-top:1px solid #999;padding-top:8px">Dokumen operasional internal partai. Bukan hasil resmi KPU. Data DPT 2029 masih ESTIMASI sampai KPU menetapkan.</p>
  </body></html>`;

  // Cetak via iframe tersembunyi — tidak bergantung pada izin popup browser.
  const printReport = () => {
    try {
      const prev = document.getElementById('pac-print-frame');
      if (prev) prev.remove();
      const iframe = document.createElement('iframe');
      iframe.id = 'pac-print-frame';
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      const doc = iframe.contentWindow && iframe.contentWindow.document;
      if (!doc) throw new Error('iframe document unavailable');
      doc.open();
      doc.write(html);
      doc.close();
      iframe.contentWindow.focus();
      setTimeout(() => {
        try { iframe.contentWindow.print(); } catch { /* abaikan — dialog cetak gagal terbuka */ }
        setTimeout(() => iframe.remove(), 60000);
      }, 150);
      notify('Menyiapkan dokumen cetak… pilih “Simpan sebagai PDF” bila ingin arsip', 'ok');
    } catch {
      notify('Gagal menyiapkan dokumen cetak — coba lagi atau gunakan tombol CSV di bawah', 'error');
    }
  };

  return (
    <>
      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Laporan PAC {kecamatan}</h2>
        <p className="mut">Ringkasan untuk dibawa ke rapat DPC: rekap coklit per desa, kehadiran kader, dan aspirasi warga tercatat. Format cetak A4.</p>
        <ul style={{ lineHeight: 2 }}>
          <li>Coklit: <b>{fmt(totalCoklit)}</b> / {fmt(totalDpt)} ({pct.toFixed(1)}%)</li>
          <li>Kader hadir: <b>{hadir}/{kader.length}</b></li>
          <li>Aspirasi tercatat: <b>{aspirasi.length}</b></li>
        </ul>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn" onClick={printReport}>🖨 Cetak / Simpan PDF</button>
          <button className="btn secondary" onClick={() => downloadCSV(`laporan_pac_${kecamatan}_coklit.csv`, desaRows)}>⬇ CSV Coklit</button>
          <button className="btn secondary" onClick={() => downloadCSV(`laporan_pac_${kecamatan}_kader.csv`, kader)}>⬇ CSV Kader</button>
          <button className="btn secondary" onClick={() => downloadCSV(`laporan_pac_${kecamatan}_aspirasi.csv`, aspirasi)}>⬇ CSV Aspirasi</button>
        </div>
        <p className="mut small" style={{ marginTop: 12 }}>Catatan: data desa/kader/aspirasi disimpan lokal di perangkat ini (mode demo). Untuk arsip resmi, simpan PDF hasil cetak atau CSV ke drive PAC.</p>
      </div>
    </>
  );
}
