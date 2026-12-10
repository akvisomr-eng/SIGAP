import React from 'react';

export function Kpi({ label, value, sub, tone }) {
  return (
    <div className={'kpi' + (tone ? ' ' + tone : '')}>
      <div className="lbl">{label}</div>
      <div className="val">{value}</div>
      {sub && <div className="sub">{sub}</div>}
    </div>
  );
}

export function StatusBadge({ status }) {
  const map = {
    verified: ['b-green', 'Terverifikasi'], pending: ['b-gold', 'Menunggu'], rejected: ['b-red', 'Ditolak'], disputed: ['b-purple', 'Sengketa'],
    baru: ['b-blue', 'Baru'], diproses: ['b-gold', 'Diproses'], selesai: ['b-green', 'Selesai'],
    diajukan: ['b-blue', 'Diajukan'], dipertimbangkan: ['b-gold', 'Dipertimbangkan'], disetujui: ['b-green', 'Disetujui'], ditolak: ['b-red', 'Ditolak'], dijalankan: ['b-green', 'Dijalankan'],
    berjalan: ['b-green', 'Berjalan'], selesai_program: ['b-gray', 'Selesai'], draft: ['b-gray', 'Draft'],
    'Terverifikasi': ['b-green', 'Terverifikasi'], 'Belum': ['b-red', 'Belum'], 'Aktif': ['b-green', 'Aktif'],
    REBUT: ['b-red', 'REBUT'], PERTAHANKAN: ['b-green', 'PERTAHANKAN'], NAIK: ['b-blue', 'NAIK'], PANTAU: ['b-gold', 'PANTAU'],
  };
  const [cls, label] = map[status] || ['b-gray', status];
  return <span className={'badge ' + cls}>{label}</span>;
}

export function ProgressBar({ value, warn }) {
  const pct = Math.max(0, Math.min(100, value || 0));
  return (
    <div className={'progress' + (warn ? ' warn' : '')} title={pct.toFixed(1) + '%'}>
      <div style={{ width: pct + '%' }} />
    </div>
  );
}

export function Table({ children }) {
  return <div style={{ overflowX: 'auto' }}><table className="tbl">{children}</table></div>;
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}

export function PanelTitle({ children }) {
  return <h2>{children}</h2>;
}

export function downloadCSV(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (v) => (v == null ? '' : String(v).includes(',') || String(v).includes('"') || String(v).includes('\n') ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
