import React, { useState } from 'react';
import { Kpi, Table, StatusBadge } from '../components/ui.jsx';
import { useTable } from '../lib/useTable.js';
import { demoMode } from '../lib/supabase.js';
import { PROPOSALS, KABKOTA, miliarShort } from '../lib/demoData.js';

const NEXT = { diajukan: 'dipertimbangkan', dipertimbangkan: 'disetujui', disetujui: 'dijalankan' };
const NEXT_LABEL = { diajukan: 'Tandai dipertimbangkan', dipertimbangkan: 'Setujui', disetujui: 'Tandai dijalankan' };

export default function UsulanProgram() {
  const { rows, update, error } = useTable('program_proposal', PROPOSALS, { schema: 'service', limit: 200 });
  const [filter, setFilter] = useState('semua');
  const filtered = rows.filter((r) => (filter === 'semua' ? true : r.status === filter));
  const open = rows.filter((r) => ['diajukan', 'dipertimbangkan'].includes(r.status)).length;
  const approved = rows.filter((r) => ['disetujui', 'dijalankan'].includes(r.status)).length;
  const regencyName = (id) => KABKOTA.find((k) => k.id === id)?.name || `Kode ${id}`;

  return (
    <>
      <div className="kpis">
        <Kpi label="Total usulan" value={rows.length} tone="blue" />
        <Kpi label="Menunggu review" value={open} tone="gold" />
        <Kpi label="Disetujui / dijalankan" value={approved} tone="good" />
      </div>
      <div className="panel">
        <div className="alert info" style={{ marginBottom: 10 }}>Alur: <b>PAC/DPC/caleg → diajukan → dipertimbangkan (tim teknis DPW) → disetujui (ketua DPW) → dijalankan</b>. Tersimpan di <code>service.program_proposal</code>.</div>
        {error && <div className="alert" style={{ marginBottom: 10 }}>⚠️ {error}</div>}
        <select style={{ maxWidth: 220, marginBottom: 10 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="semua">Semua status</option>
          {['diajukan', 'dipertimbangkan', 'disetujui', 'ditolak', 'dijalankan'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <Table>
          <thead><tr><th>Kode</th><th>Judul</th><th>Kab/Kota</th><th>Pengusul</th><th>Estimasi</th><th>Penerima</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td><b>{r.code}</b></td>
                <td>{r.title}</td>
                <td>{regencyName(r.regency_id)}</td>
                <td className="small">{r.proposed_by_name ? `${r.proposed_by_name} · ${r.proposed_by_unit}` : '—'}</td>
                <td className="small">{r.budget_proposed != null ? miliarShort(r.budget_proposed) : '—'}</td>
                <td className="small">{r.beneficiary_est != null ? Number(r.beneficiary_est).toLocaleString('id-ID') + ' jiwa' : '—'}</td>
                <td><StatusBadge status={r.status} /></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {NEXT[r.status] && <button className="btn small" onClick={() => update(r.id, { status: NEXT[r.status] })}>{NEXT_LABEL[r.status]}</button>}{' '}
                  {['diajukan', 'dipertimbangkan'].includes(r.status) && <button className="btn danger small" onClick={() => update(r.id, { status: 'ditolak', review_note: 'Ditolak via dashboard' })}>Tolak</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>{demoMode ? 'Mode demo — tersimpan di browser.' : 'Live — terhubung service.program_proposal.'} Formulir pengajuan oleh PAC/DPC direncanakan di modul berikutnya; review &amp; approval tersedia di halaman ini.</p>
      </div>
    </>
  );
}
