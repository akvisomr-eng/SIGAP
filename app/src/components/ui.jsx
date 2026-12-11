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
    verified: ['b-green', 'Terverifikasi'], pending: ['b-gold', 'Menunggu'], rejected: ['b-red', 'Ditolak'], disputed: ['b-purple', 'Sengketa'], approved: ['b-green', 'Disetujui'],
    baru: ['b-blue', 'Baru'], diproses: ['b-gold', 'Diproses'], selesai: ['b-green', 'Selesai'],
    diajukan: ['b-blue', 'Diajukan'], dipertimbangkan: ['b-gold', 'Dipertimbangkan'], disetujui: ['b-green', 'Disetujui'], ditolak: ['b-red', 'Ditolak'], dijalankan: ['b-green', 'Dijalankan'],
    berjalan: ['b-green', 'Berjalan'], selesai_program: ['b-gray', 'Selesai'], draft: ['b-gray', 'Draft'],
    Terverifikasi: ['b-green', 'Terverifikasi'], Belum: ['b-red', 'Belum'], Aktif: ['b-green', 'Aktif'], aktif: ['b-green', 'Aktif'],
    REBUT: ['b-red', 'REBUT'], PERTAHANKAN: ['b-green', 'PERTAHANKAN'], NAIK: ['b-blue', 'NAIK'], PANTAU: ['b-gold', 'PANTAU'],
    ditangani: ['b-gold', 'Ditangani'], eskalasi_bawaslu: ['b-red', 'Eskalasi Bawaslu'], ditolak_laporan: ['b-gray', 'Ditolak'],
    info: ['b-blue', 'INFO'], sedang: ['b-gold', 'SEDANG'], tinggi: ['b-red', 'TINGGI'], kritis: ['b-purple', 'KRITIS'],
    over: ['b-gold', 'Lewat Tenggat'], open: ['b-blue', 'Terbuka'], ok: ['b-green', 'Sehat'], warn: ['b-gold', 'Waspada'], crit: ['b-red', 'Kritis'],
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

export function PanelTitle({ children }) {
  return <h2>{children}</h2>;
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}

/* ---------- Toast ---------- */
export function notify(message, tone = 'ok') {
  try { window.dispatchEvent(new CustomEvent('app-toast', { detail: { message, tone } })); } catch { /* noop */ }
}

export function Toaster() {
  const [items, setItems] = React.useState([]);
  React.useEffect(() => {
    const h = (e) => {
      const id = Date.now() + Math.random();
      setItems((prev) => [...prev, { id, ...e.detail }]);
      setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== id)), 4200);
    };
    window.addEventListener('app-toast', h);
    return () => window.removeEventListener('app-toast', h);
  }, []);
  if (!items.length) return null;
  return (
    <div className="toaster">
      {items.map((t) => <div key={t.id} className={'toast ' + (t.tone || 'ok')}>{t.message}</div>)}
    </div>
  );
}

/* ---------- Modal ---------- */
export function Modal({ title, onClose, children, footer, wide }) {
  React.useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div className={'modal' + (wide ? ' wide' : '')} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <b>{title}</b>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup">✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Form bits ---------- */
export function Field({ label, children, span2 }) {
  return (
    <div style={span2 ? { gridColumn: 'span 2' } : undefined}>
      <label>{label}</label>
      {children}
    </div>
  );
}

/* ---------- CSV export ---------- */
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
