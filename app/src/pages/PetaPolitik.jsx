import React, { useState } from 'react';
import { KABKOTA, kabkotaTargets } from '../lib/demoData.js';

// Kelas warna sebaran kekuatan PPP berdasarkan data terverifikasi (6 wilayah) vs belum terdata
export default function PetaPolitik() {
  const [filter, setFilter] = useState('semua');
  const haveTarget = kabkotaTargets.dapil;
  const rows = KABKOTA.map((k) => {
    const mine = haveTarget.filter((r) => r.regency.includes(k.name.split(' ')[1]));
    const votes = mine.reduce((a, r) => a + r.ppp_votes_2024, 0);
    const total = mine.reduce((a, r) => a + (r.total_valid_2024 || 0), 0);
    const kursi = k.kursi;
    const share = total > 0 ? (votes / total) * 100 : null;
    let cls = 'b-gray', label = 'BELUM ADA DATA';
    if (share != null) {
      if (share >= 12) { cls = 'b-green'; label = 'KUAT'; }
      else if (share >= 7) { cls = 'b-gold'; label = 'MENENGAH'; }
      else { cls = 'b-red'; label = 'BUTUH KERJA KERAS'; }
    }
    return { ...k, votes, share, cls, label, kursi };
  });
  const filtered = rows.filter((r) => filter === 'semua' ? true : filter === 'data' ? r.share != null : r.share == null);

  return (
    <>
      <div className="alert info">Peta kekuatan PPP 2024 per kab/kota. Warna: <span className="badge b-green">KUAT ≥12%</span> <span className="badge b-gold">MENENGAH 7–12%</span> <span className="badge b-red">&lt;7% butuh kerja keras</span> <span className="badge b-gray">belum ada data</span>. 6 wilayah sudah tervalidasi Sainte-Laguë; sisanya diekstrak bertahap (urutan `docs/JATIM_SCOPE.md`).</div>
      <div className="tabs">
        {[['semua', 'Semua (38)'], ['data', 'Ada data (6)'], ['kosong', 'Belum ada data']].map(([k, l]) => (
          <button key={k} className={'tab' + (filter === k ? ' active' : '')} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>
      <div className="kpis" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))' }}>
        {filtered.map((r) => (
          <div key={r.id} className="panel" style={{ margin: 0, padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'start' }}>
              <b style={{ fontSize: 13 }}>{r.name}</b>
              <span className={'badge ' + r.cls}>{r.label}</span>
            </div>
            <div className="mut small" style={{ marginTop: 8 }}>PPP 2024: {r.share != null ? `${r.votes.toLocaleString('id-ID')} • ${r.share.toFixed(1)}%` : '—'}</div>
            <div className="mut small">Kursi PPP 2024: {r.kursi ?? '—'}</div>
            <div className="mut small">DPC: {r.dpc === 'Terverifikasi' ? '✅ terverifikasi' : '⏳ belum'} • PAC: {r.pac}</div>
          </div>
        ))}
      </div>
    </>
  );
}
