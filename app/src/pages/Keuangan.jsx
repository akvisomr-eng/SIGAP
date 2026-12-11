import React, { useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Link } from 'react-router-dom';
import { Kpi, Table, ProgressBar, StatusBadge, downloadCSV, Modal, Field, notify } from '../components/ui.jsx';
import { viStats, getCaps, capFor, rp } from '../lib/visitIntel.js';
import { demoMode } from '../lib/supabase.js';
import { PROGRAMS as SEED, TOTAL_BUDGET, TOTAL_SPENT, miliarShort } from '../lib/demoData.js';

const LS_P = 'sigap_demo_programs';
const LS_E = 'sigap_demo_expenses';
const loadPrograms = () => { try { return JSON.parse(localStorage.getItem(LS_P) || 'null') || SEED; } catch { return SEED; } };
const loadExpenses = () => { try { return JSON.parse(localStorage.getItem(LS_E) || '[]'); } catch { return []; } };

export default function Keuangan() {
  const [programs, setPrograms] = useState(demoMode ? loadPrograms() : SEED);
  const [expenses, setExpenses] = useState(() => loadExpenses());
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ program_id: SEED[0]?.id || 1, spent_at: new Date().toISOString().slice(0, 10), amount: 50000000, payee_name: '', description: '' });

  const totalBudget = programs.reduce((a, p) => a + (Number(p.planned) || 0), 0);
  const totalSpent = programs.reduce((a, p) => a + (Number(p.spent) || 0), 0);
  const gap = totalBudget - totalSpent;
  const alerts = programs.filter((p) => p.status === 'berjalan' && Number(p.planned) > 0 && p.spent / p.planned < 0.25);
  const chart = programs.map((p) => ({ name: p.code, Rencana: p.planned / 1e9, Terserap: p.spent / 1e9 }));

  useEffect(() => { if (demoMode) localStorage.setItem(LS_P, JSON.stringify(programs)); }, [programs]);
  useEffect(() => { localStorage.setItem(LS_E, JSON.stringify(expenses)); }, [expenses]);

  const recordExpense = () => {
    const amount = Number(form.amount) || 0;
    if (amount <= 0) { notify('Nominal harus > 0', 'error'); return; }
    const target = programs.find((p) => p.id === Number(form.program_id));
    if (!target) return;
    const next = expenses.concat({ id: Date.now(), program_id: target.id, program_code: target.code, program_name: target.name, spent_at: form.spent_at, amount, payee_name: form.payee_name || '—', description: form.description || '—' });
    setExpenses(next);
    setPrograms(programs.map((p) => (p.id === target.id ? { ...p, spent: (Number(p.spent) || 0) + amount } : p)));
    setShowForm(false);
    notify(`Realisasi Rp ${(amount / 1e9).toFixed(2)} miliar dicatat ke ${target.code}`);
  };

  const viP = viStats({});
  const provCap = capFor(getCaps(), 'default');
  return (
    <>
      <div className="kpis">
        <Kpi label="Total rencana" value={miliarShort(totalBudget)} tone="blue" />
        <Kpi label="Total terserap" value={miliarShort(totalSpent)} tone="good" />
        <Kpi label="Sisa anggaran" value={miliarShort(gap)} sub={gap >= 0 ? `${((gap / totalBudget) * 100).toFixed(1)}% belum terserap` : 'MELEBIHI RENCANA'} tone="gold" />
        <Kpi label="Serapan kritis" value={alerts.length} sub="program berjalan < 25%" tone="red" />
      </div>
      {alerts.length > 0 && <div className="alert">⚠️ Serapan &lt;25% &amp; status berjalan: {alerts.map((a) => a.code).join(', ')} — akselerasi penyerapan atau revisi perencanaan.</div>}

      <div className="panel">
        <h2>Rencana vs Terserap per Program (miliar Rp)</h2>
        <div style={{ height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} margin={{ left: 0, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#22304f" />
              <XAxis dataKey="name" tick={{ fill: '#8fa3bf', fontSize: 11 }} />
              <YAxis tick={{ fill: '#8fa3bf', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#141f36', border: '1px solid #22304f', borderRadius: 8 }} />
              <Bar dataKey="Rencana" fill="#60a5fa" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Terserap" radius={[4, 4, 0, 0]}>
                {chart.map((c, i) => <Cell key={i} fill={c.Rencana > 0 && c.Terserap / c.Rencana < 0.25 ? '#f87171' : '#2dd4bf'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Rincian per program</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={() => setShowForm(true)}>+ Input Realisasi (expense)</button>
            <button className="btn secondary" onClick={() => downloadCSV('realisasi_expense.csv', expenses)}>⬇ Riwayat CSV</button>
          </div>
        </div>
        <Table>
          <thead><tr><th>Kode</th><th>Program</th><th>Rencana</th><th>Terserap</th><th>Serapan</th><th>Status</th></tr></thead>
          <tbody>
            {programs.map((p) => {
              const pct = p.planned > 0 ? (p.spent / p.planned) * 100 : 0;
              return (
                <tr key={p.id}>
                  <td><b>{p.code}</b></td><td>{p.name}</td><td>{miliarShort(p.planned)}</td><td>{miliarShort(p.spent)}</td>
                  <td style={{ minWidth: 140 }}><ProgressBar value={pct} warn={pct < 25} /><span className="mut small">{pct.toFixed(1)}%</span></td>
                  <td><StatusBadge status={p.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </div>

      <div className="panel">
        <h2>Riwayat realisasi (expense)</h2>
        <Table>
          <thead><tr><th>Tanggal</th><th>Program</th><th>Nominal</th><th>Payee</th><th>Keterangan</th><th></th></tr></thead>
          <tbody>
            {expenses.slice().reverse().map((e) => (
              <tr key={e.id}><td>{e.spent_at}</td><td>{e.program_code}</td><td>{miliarShort(e.amount)}</td><td>{e.payee_name}</td><td className="small">{e.description}</td><td><button className="btn danger small" onClick={() => { setExpenses(expenses.filter((x) => x.id !== e.id)); setPrograms(programs.map((p) => (p.id === e.program_id ? { ...p, spent: Math.max(0, (Number(p.spent) || 0) - e.amount) } : p))); notify('Realisasi dibatalkan', 'warn'); }}>Batalkan</button></td></tr>
            ))}
            {expenses.length === 0 && <tr><td colSpan="6" className="mut">Belum ada realisasi tercatat manual. Gunakan “+ Input Realisasi”.</td></tr>}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>{demoMode ? 'Mode demo — realisasi tersimpan di browser & langsung menambah kolom Terserap.' : 'Live: struktur money.expense sudah tersedia; input via modul ini akan diaktifkan setelah money.budget_line terisi (Fiscal Year 2029).'}</p>
      </div>


      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>💰 Biaya Kunjungan Relawan (Visit Intelligence)</h2>
          <Link className="btn secondary" to="/kunjungan">Buka Kunjungan &amp; Verifikasi →</Link>
        </div>
        <div className="kpis" style={{ marginTop: 10 }}>
          <Kpi label="Menunggu verifikasi" value={viP.biayaPendingCount} sub={rp(viP.biayaPending)} tone="red" />
          <Kpi label="Disetujui (total)" value={rp(viP.biayaDisetujui)} tone="good" />
          <Kpi label="Batas daerah" value={rp(provCap)} sub="per kunjungan — DPW atur di menu Kunjungan" tone="gold" />
        </div>
        <p className="mut small">Biaya kunjungan relawan (konsumsi/transport dll) WAJIB nota + verifikasi berjenjang: ≤ batas PAC diverifikasi PAC, di atas batas DPC. Apa pun nominalnya tidak ada yang otomatis cair. Angka agregat seluruh Jawa Timur.</p>
      </div>

      {showForm && (
        <Modal title="Input Realisasi (expense)" onClose={() => setShowForm(false)}
          footer={<><button className="btn secondary" onClick={() => setShowForm(false)}>Batal</button><button className="btn" onClick={recordExpense}>Catat Realisasi</button></>}>
          <Field label="Program"><select value={form.program_id} onChange={(e) => setForm({ ...form, program_id: e.target.value })}>{programs.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name.slice(0, 60)}</option>)}</select></Field>
          <div className="form-grid">
            <Field label="Tanggal"><input type="date" value={form.spent_at} onChange={(e) => setForm({ ...form, spent_at: e.target.value })} /></Field>
            <Field label="Nominal (Rp)"><input type="number" min="0" step="1000000" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
          </div>
          <Field label="Payee / vendor"><input value={form.payee_name} onChange={(e) => setForm({ ...form, payee_name: e.target.value })} placeholder="mis. CV. Barokah Jaya (percetakan)" /></Field>
          <Field label="Keterangan"><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="mis. 50.000 poster pesisir Sumenep" /></Field>
        </Modal>
      )}
    </>
  );
}
