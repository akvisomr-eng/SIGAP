import React, { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Link } from 'react-router-dom';
import { Kpi, Table, ProgressBar, StatusBadge, downloadCSV, Modal, Field, notify, Empty } from '../components/ui.jsx';
import { viStats, getCaps, capFor, rp } from '../lib/visitIntel.js';
import { miliarShort, PROGRAMS } from '../lib/demoData.js';
import { progForWilayah } from '../lib/scope.js';

// Keuangan & serapan wilayah — rencana vs realisasi program yang menyentuh kab ini
export default function DpcKeuangan() {
  const { kab } = useOutletContext();
  const scoped = progForWilayah(kab);
  const LS_P = 'sigap_dpc_programs_' + kab.id;
  const LS_E = 'sigap_dpc_expenses_' + kab.id;
  const loadP = () => { try { return JSON.parse(localStorage.getItem(LS_P) || 'null') || scoped; } catch { return scoped; } };
  const loadE = () => { try { return JSON.parse(localStorage.getItem(LS_E) || '[]'); } catch { return []; } };

  const [programs, setPrograms] = useState(loadP);
  const [expenses, setExpenses] = useState(loadE);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ program_id: scoped[0]?.id || 1, spent_at: new Date().toISOString().slice(0, 10), amount: 10000000, payee_name: '', description: '' });

  // Ganti wilayah → reseed dari cakupan wilayah baru (hasil catat disimpan per wilayah)
  useEffect(() => { setPrograms(loadP()); setExpenses(loadE()); /* eslint-disable-next-line */ }, [kab.id]);

  const totalBudget = programs.reduce((a, p) => a + (Number(p.planned) || 0), 0);
  const totalSpent = programs.reduce((a, p) => a + (Number(p.spent) || 0), 0);
  const gap = totalBudget - totalSpent;
  const serapan = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
  const chart = programs.map((p) => ({ name: p.code, Rencana: p.planned / 1e9, Terserap: p.spent / 1e9 }));

  useEffect(() => { try { localStorage.setItem(LS_P, JSON.stringify(programs)); localStorage.setItem(LS_E, JSON.stringify(expenses)); } catch { /* penuh */ } }, [programs, expenses, LS_P, LS_E]);

  const recordExpense = () => {
    const amount = Number(form.amount) || 0;
    if (amount <= 0) { notify('Nominal harus > 0', 'error'); return; }
    const target = programs.find((p) => p.id === Number(form.program_id));
    if (!target) return;
    setExpenses((prev) => [{ id: Date.now(), program_id: target.id, program_code: target.code, program_name: target.name, spent_at: form.spent_at, amount, payee_name: form.payee_name || '—', description: form.description || '—' }, ...prev]);
    setPrograms(programs.map((p) => (p.id === target.id ? { ...p, spent: (Number(p.spent) || 0) + amount } : p)));
    setShowForm(false);
    notify(`Realisasi Rp ${(amount / 1e9).toFixed(2)} miliar dicatat ke ${target.code}`);
  };

  const viD = viStats({ regencyId: kab.id });
  const dpcCap = capFor(getCaps(), kab.id);
  return (
    <>
      <div className="kpis">
        <Kpi label="Rencana wilayah" value={miliarShort(totalBudget)} tone="blue" />
        <Kpi label="Terserap" value={miliarShort(totalSpent)} sub={`${serapan.toFixed(1)}%`} tone="good" />
        <Kpi label="Sisa" value={miliarShort(gap)} tone="gold" />
        <Kpi label="Cakupan" value={programs.length} sub="program (DPW-wide + wilayah)" />
      </div>

      <div className="panel">
        <h2>Rencana vs Terserap per Program (miliar Rp)</h2>
        <div style={{ height: 260 }}>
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Rincian program wilayah</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={() => setShowForm(true)}>+ Input Realisasi</button>
            <button className="btn secondary" onClick={() => downloadCSV(`realisasi_${kab.id}.csv`, expenses)}>⬇ CSV</button>
          </div>
        </div>
        <Table>
          <thead><tr><th>Kode</th><th>Program</th><th>Rencana</th><th>Terserap</th><th>Serapan</th><th>Status</th></tr></thead>
          <tbody>
            {programs.map((p) => {
              const pct = p.planned > 0 ? (p.spent / p.planned) * 100 : 0;
              return <tr key={p.id}><td><b>{p.code}</b></td><td className="small">{p.name}</td><td>{miliarShort(p.planned)}</td><td>{miliarShort(p.spent)}</td><td style={{ minWidth: 130 }}><ProgressBar value={pct} warn={pct < 25} /><span className="mut small">{pct.toFixed(1)}%</span></td><td><StatusBadge status={p.status} /></td></tr>;
            })}
            {programs.length === 0 && <tr><td colSpan="6" className="mut">Belum ada program untuk wilayah ini.</td></tr>}
          </tbody>
        </Table>
        <p className="mut small" style={{ marginTop: 10 }}>Realisasi tercatat per wilayah di perangkat ini dan ikut menambah kolom Terserap. Live: struktur `money.expense`/`money.budget_line` sudah tersedia; impor dari akuntansi partai menyusul setelah FY2029 ditutup.</p>
      </div>


      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>💰 Biaya Kunjungan Relawan (Visit Intelligence)</h2>
          <Link className="btn secondary" to="/dpc/kunjungan">Buka Kunjungan &amp; Verifikasi →</Link>
        </div>
        <div className="kpis" style={{ marginTop: 10 }}>
          <Kpi label="Menunggu verifikasi" value={viD.biayaPendingCount} sub={rp(viD.biayaPending)} tone="red" />
          <Kpi label="Disetujui (total)" value={rp(viD.biayaDisetujui)} tone="good" />
          <Kpi label="Batas daerah" value={rp(dpcCap)} sub="per kunjungan — DPW atur di menu Kunjungan" tone="gold" />
        </div>
        <p className="mut small">Biaya kunjungan relawan (konsumsi/transport dll) WAJIB nota + verifikasi berjenjang: ≤ batas PAC diverifikasi PAC, di atas batas DPC. Apa pun nominalnya tidak ada yang otomatis cair. Hanya wilayah kab/kota ini.</p>
      </div>

      {showForm && (
        <Modal title="Input Realisasi (expense)" onClose={() => setShowForm(false)}
          footer={<><button className="btn secondary" onClick={() => setShowForm(false)}>Batal</button><button className="btn" onClick={recordExpense}>Catat Realisasi</button></>}>
          <Field label="Program"><select value={form.program_id} onChange={(e) => setForm({ ...form, program_id: e.target.value })}>{programs.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name.slice(0, 60)}</option>)}</select></Field>
          <div className="form-grid">
            <Field label="Tanggal"><input type="date" value={form.spent_at} onChange={(e) => setForm({ ...form, spent_at: e.target.value })} /></Field>
            <Field label="Nominal (Rp)"><input type="number" min="0" step="1000000" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
          </div>
          <Field label="Payee / vendor"><input value={form.payee_name} onChange={(e) => setForm({ ...form, payee_name: e.target.value })} placeholder="mis. CV Barokah Jaya (percetakan)" /></Field>
          <Field label="Keterangan"><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="mis. 5.000 poster pesisir" /></Field>
        </Modal>
      )}
    </>
  );
}
