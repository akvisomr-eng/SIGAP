import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { KNOWLEDGE, KNOWLEDGE_CATEGORIES, QUICK_TEMPLATES } from '../lib/knowledge.js';
import { notify, downloadCSV, Table } from '../components/ui.jsx';

export default function Regulasi() {
  const [params] = useSearchParams();
  const [cat, setCat] = useState('Semua');
  const [q, setQ] = useState(params.get('q') || '');
  const [checked, setChecked] = useState(() => { try { return JSON.parse(localStorage.getItem('sigap_reg_checklist') || '{}'); } catch { return {}; } });

  useEffect(() => { localStorage.setItem('sigap_reg_checklist', JSON.stringify(checked)); }, [checked]);

  const filtered = KNOWLEDGE.filter((k) => {
    if (cat !== 'Semua' && k.cat !== cat) return false;
    if (!q.trim()) return true;
    const hay = `${k.id} ${k.title} ${k.source} ${k.summary} ${(k.tags || []).join(' ')}`.toLowerCase();
    return q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
  });

  const totalChecklist = KNOWLEDGE.flatMap((k) => k.aksi).length;
  const checkedCount = Object.values(checked).filter(Boolean).length;
  const bawaslu = QUICK_TEMPLATES[0];

  const toggle = (id, idx) => setChecked((c) => ({ ...c, [`${id}:${idx}`]: !c[`${id}:${idx}`] }));

  return (
    <>
      <div className="alert info"><b>Pengetahuan Hukum &amp; PKPU</b> — ringkasan edukatif untuk kader PPP Jatim (acuan kerangka 2024; <b>regulasi 2029 belum terbit, verifikasi di jdih.kpu.go.id</b>). <b>Bukan nasihat hukum.</b> Untuk kasus nyata: koordinasi tim hukum DPW. Cetak / ekspor ringkasan untuk pelatihan kader.</div>

      <div className="kpis">
        <div className="kpi blue"><div className="lbl">Entri regulasi</div><div className="val">{KNOWLEDGE.length}</div><div className="sub">UU 7/2017 + PKPU 3/2022 · 15/2023 · 18/2023 + Kep. KPU 857/2023</div></div>
        <div className="kpi good"><div className="lbl">Checklist dicentang</div><div className="val">{checkedCount}/{totalChecklist}</div><div className="sub">tersimpan di browser ini</div></div>
        <div className="kpi gold"><div className="lbl">Jalur pengaduan</div><div className="val">Bawaslu</div><div className="sub">kab/kota → provinsi → RI · berjenjang</div></div>
        <div className="kpi"><div className="lbl">Sengketa hasil</div><div className="val">MK</div><div className="sub">PHPU pileg · 3 hari kerja</div></div>
      </div>

      <div className="panel">
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input style={{ maxWidth: 320 }} placeholder="Cari: money politics, C1, saksi, masa tenang…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn secondary small" onClick={() => downloadCSV('ringkasan_regulasi_ppp.csv', KNOWLEDGE.map((k) => ({ id: k.id, kategori: k.cat, judul: k.title, sumber: k.source, boleh: k.boleh.join(' | '), jangan: k.jangan.join(' | '), aksi: k.aksi.join(' | ') })))}>⬇ Ekspor CSV</button>
          <a className="btn small" href={`mailto:bawaslu.jatim@bawaslu.go.id?subject=${encodeURIComponent(bawaslu.subject)}&body=${encodeURIComponent(bawaslu.body)}`}>✉ Lapor cepat ke Bawaslu (email)</a>
        </div>
        <div className="tabs" style={{ marginTop: 12 }}>
          <button className={'tab' + (cat === 'Semua' ? ' active' : '')} onClick={() => setCat('Semua')}>Semua ({KNOWLEDGE.length})</button>
          {KNOWLEDGE_CATEGORIES.map((c) => <button key={c} className={'tab' + (cat === c ? ' active' : '')} onClick={() => setCat(c)}>{c} ({KNOWLEDGE.filter((k) => k.cat === c).length})</button>)}
        </div>
        <p className="mut small">{filtered.length} entri tampil. Klik langkah “➤” untuk mencentang checklist kesiapan tim Anda.</p>
      </div>

      {filtered.map((k) => (
        <div key={k.id} className="reg-card">
          <div className="src">{k.id} • {k.cat} • {k.source}</div>
          <h4>{k.title}</h4>
          <p className="small" style={{ color: 'var(--mut)', marginBottom: 8 }}>{k.summary}</p>
          <div className="grid2" style={{ gap: 12 }}>
            <div><div className="small"><b>BOLEH</b></div><ul className="reg-list boleh">{k.boleh.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
            <div><div className="small"><b>JANGAN</b></div><ul className="reg-list jangan">{k.jangan.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
          </div>
          <div className="small" style={{ marginTop: 8 }}><b>JIKA TERJADI (SOP):</b></div>
          {k.aksi.map((s, i) => (
            <label key={i} className="checkline"><input type="checkbox" checked={!!checked[`${k.id}:${i}`]} onChange={() => toggle(k.id, i)} /><span>{s}</span></label>
          ))}
        </div>
      ))}
      {filtered.length === 0 && <div className="panel mut">Tidak ada entri cocok. Coba kata kunci lain, mis. “money”, “C1”, “masa tenang”.</div>}

      <div className="panel">
        <h2>Simulasi lisan — pelanggaran & jawabannya</h2>
        <TableLike />
      </div>
    </>
  );
}

function TableLike() {
  const rows = [
    ['“Saksi menolak tanda tangan C1 karena selisih”', 'BENAR & WAJIB — tulis keberatan di BA + foto C1; jangan ttd kosong (REG-005)'],
    ['“Kades kampanye di acara dinas”', 'Pelanggaran netralitas — dokumentasikan & lapor Bawaslu + Inspektorat (REG-007)'],
    ['“Bagi sembako hari H”', 'Money politics hari H = pidana; lapor segera (REG-001); bila masif: PHPU/TSM (REG-011)'],
    ['“Iklan medsos tanggal 12 Feb”', 'Masa tenang — kampanye berhenti total; laporkan (REG-013)'],
    ['“C1 tulis 96 suara tapi plano 106”', 'Selisih plano = bukti utama; tahan BA; lapor (REG-014)'],
  ];
  return (
    <Table>
      <thead><tr><th>Situasi lapangan</th><th>Analisis Analisator</th></tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}><td>{r[0]}</td><td className="small">{r[1]}</td></tr>)}</tbody>
    </Table>
  );
}
