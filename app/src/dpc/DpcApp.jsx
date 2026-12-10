import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Kpi, Table, StatusBadge, ProgressBar, Modal, Field, notify, downloadCSV } from '../components/ui.jsx';
import { useTable } from '../lib/useTable.js';
import { demoMode } from '../lib/supabase.js';
import { useAuth, PROVINCE_ROLES } from '../lib/auth.jsx';
import { KABKOTA, TPS_RESULTS, ASPIRASI, PROPOSALS, INCIDENTS, PROGRAMS, TIM_SUKSES, fmt, miliarShort } from '../lib/demoData.js';
import { dapilToRegency, loadScope, saveScope, estTpsFromDpt } from '../lib/portal.js';
const TABS = [
  ['ringkasan', '📊 Ringkasan'],
  ['tps', '🟢 TPS & Verifikasi C1'],
  ['aspirasi', '📣 Aspirasi & Usulan'],
  ['serapan', '💰 Serapan Wilayah'],
  ['insiden', '🚨 Insiden Wilayah'],
];

export default function DpcApp() {
  const { role } = useAuth();
  // Kordinator DPC terkunci ke kabupaten/kota tugasnya (dari role_assignment); admin provinsi bebas memilih
  const lockedRegency = !demoMode && role?.role === 'district_coordinator' && role?.regencyId ? Number(role.regencyId) : null;
  const [scope, setScope] = useState(() => loadScope('sigap_dpc_scope', { regencyId: lockedRegency || 3526 }));
  const [tab, setTab] = useState('ringkasan');
  const [showAjukan, setShowAjukan] = useState(false);
  const [ajukan, setAjukan] = useState({ title: '', category: 'ekonomi', beneficiary_est: 5000, budget_proposed: 300000000, proposed_by_name: '', proposed_by_unit: '' });

  const effRegency = lockedRegency || Number(scope.regencyId);
  const kab = KABKOTA.find((k) => k.id === effRegency) || KABKOTA[26];
  const pick = (id) => { const next = { regencyId: Number(id) }; setScope(next); saveScope('sigap_dpc_scope', next); };

  const { rows: tpsAll, update: updateTps, error: tpsError } = useTable('tps_result', TPS_RESULTS, { schema: 'field', limit: 1000 });
  const { rows: propAll, insert: insertProposal, error: propError } = useTable('program_proposal', PROPOSALS, { schema: 'service', limit: 200 });

  const tps = useMemo(() => tpsAll.filter((r) => Number(r.regency_id) === kab.id), [tpsAll, kab.id]);
  const tpsVerified = tps.filter((r) => r.status === 'verified').reduce((a, r) => a + (Number(r.votes) || 0), 0);
  const tpsPending = tps.filter((r) => r.status === 'pending').length;
  const estTps = estTpsFromDpt(kab.dpt);

  const aspirasi = useMemo(() => ASPIRASI.filter((a) => dapilToRegency(a.dapil) === kab.id), [kab.id]);
  const usulan = useMemo(() => propAll.filter((p) => Number(p.regency_id) === kab.id), [propAll, kab.id]);
  const insiden = useMemo(() => INCIDENTS.filter((i) => Number(i.regency_id) === kab.id), [kab.id]);
  const programWilayah = useMemo(() => {
    const home = kab.name.replace(/^Kabupaten |^Kota /, '');
    return PROGRAMS.filter((p) => (p.lead || '').toLowerCase().includes(home.split(' ')[0].toLowerCase()) || (p.lead || '') === 'DPW' || (p.lead || '').includes('DPC') && (p.lead || '').includes(home.split(' ')[0]));
  }, [kab.name]);
  const target = programWilayah.reduce((a, p) => a + (Number(p.planned) || 0), 0);
  const terserap = programWilayah.reduce((a, p) => a + (Number(p.spent) || 0), 0);
  const timWilayah = TIM_SUKSES.filter((t) => kab.name.toLowerCase().includes(String(t.wilayah).split(' ')[0].toLowerCase()));
  const serapan30 = target > 0 && terserap / target < 0.3;

  const submitAjukan = async (e) => {
    e?.preventDefault?.();
    if (!ajukan.title.trim() || !ajukan.proposed_by_name.trim()) { notify('Judul & nama pengusul wajib', 'error'); return; }
    const { error } = await insertProposal({ code: 'UP-2026-' + String(propAll.length + 1).padStart(3, '0'), ...ajukan, regency_id: kab.id, beneficiary_est: Number(ajukan.beneficiary_est) || 0, budget_proposed: Number(ajukan.budget_proposed) || 0, status: 'diajukan', proposed_by_unit: ajukan.proposed_by_unit || `DPC ${kab.name.replace(/^(Kabupaten|Kota) /, '')}` });
    if (error) { notify('Gagal mengajukan: ' + (error.message || error), 'error'); return; }
    notify('Usulan terkirim ke DPW — menunggu review');
    setAjukan({ title: '', category: 'ekonomi', beneficiary_est: 5000, budget_proposed: 300000000, proposed_by_name: '', proposed_by_unit: '' });
    setShowAjukan(false);
  };

  return (
    <div className="portal">
      <header className="portal-top no-print">
        <div className="portal-brand"><div className="logo small-logo">PPP</div><div><b>SIGAP DPC — Konsol Kabupaten/Kota</b><div className="mut small">Admin DPC: kelola wilayah Anda, lapor ke DPW</div></div></div>
        <div className="portal-scope">
          <label className="small mut" htmlFor="dpc-scope">Wilayah tugas</label>
          <select id="dpc-scope" value={kab.id} onChange={(e) => pick(e.target.value)} disabled={!!lockedRegency} title={lockedRegency ? 'Terkunci ke wilayah tugas Anda' : 'Pilih wilayah'} style={lockedRegency ? { opacity: 0.75, cursor: 'not-allowed' } : undefined}>
            {KABKOTA.map((k) => <option key={k.id} value={k.id}>{k.name}{k.dpc === 'Belum' ? ' (DPC belum terbentuk)' : ''}</option>)}
          </select>
          <span className={'mode-badge' + (demoMode ? '' : ' live')}>{demoMode ? 'DEMO' : 'LIVE'}</span>
          {(demoMode || (role?.role && PROVINCE_ROLES.includes(role.role))) && <Link className="btn secondary small" to="/">← Provinsi</Link>}
        </div>
      </header>

      <main className="portal-main">
        <div className="portal-hero">
          <div>
            <h1>{kab.name}</h1>
            <p className="mut">Target 2029: {kab.kursi != null ? <><b>{kab.kursi} kursi</b> PPP 2024 → pertahankan &amp; tambah. </> : <>belum ada kursi 2024 — <b>target rebut minimal 1</b>. </>}Est. DPT ±{fmt(kab.dpt)} • PAC terdaftar {kab.pac} • est. TPS ±{fmt(estTps)} (±270/TPS, perencanaan).</p>
          </div>
          <div className="portal-hero-badge">{kab.dpc === 'Terverifikasi' ? <span className="badge b-green">DPC TERVERIFIKASI</span> : <span className="badge b-amber">BENTUK &amp; VERIFIKASI DPC DULU</span>}</div>
        </div>

        <div className="tabs no-print" style={{ marginBottom: 14 }}>
          {TABS.map(([id, label]) => <button key={id} className={'tab' + (tab === id ? ' active' : '')} onClick={() => setTab(id)}>{label}</button>)}
        </div>

        {tab === 'ringkasan' && <>
          <div className="kpis">
            <Kpi label="Est. DPT (backbone 2024)" value={fmt(kab.dpt)} sub="menunggu DPT KPU 2029" tone="blue" />
            <Kpi label="TPS dilaporkan (contoh)" value={tps.length} sub={`${tpsPending} pending verifikasi`} tone="gold" />
            <Kpi label="Suara masuk (contoh)" value={fmt(tpsVerified)} sub="hanya yang terverifikasi" tone="good" />
            <Kpi label="Tim sukses wilayah" value={timWilayah.length} sub={timWilayah.map((t) => t.nama).slice(0, 2).join(', ') || 'belum terdata'} tone="blue" />
            <Kpi label="Aspirasi masuk" value={aspirasi.length} sub={`${aspirasi.filter((a) => a.status !== 'selesai').length} belum selesai`} tone="gold" />
            <Kpi label="Usulan ke DPW" value={usulan.length} sub={`${usulan.filter((u) => u.status === 'diajukan').length} baru`} tone="good" />
          </div>
          <div className="panel">
            <h2>Arahan DPW untuk DPC {kab.name.replace(/^(Kabupaten|Kota) /, '')}</h2>
            <ol className="small" style={{ lineHeight: 1.9 }}>
              <li><b>Saksi:</b> pastikan 1 saksi tetap + 1 cadangan per TPS (target ±{fmt(estTps)} TPS). Rekap via <Link to="/dpc" onClick={() => setTab('tps')}>TPS &amp; Verifikasi C1</Link>.</li>
              <li><b>Coklit:</b> sinkronkan data dengan PAC tiap kecamatan (lihat konsol PAC). Selisih DPT/TPS → lapor ke Bawaslu &amp; KPU setempat (lihat modul Regulasi di Provinsi atau SOP di Relawan).</li>
              <li><b>Aspirasi:</b> tindak lanjuti semua tiket belum selesai; ekspor rekap dari tab Aspirasi & Usulan.</li>
              <li><b>Program:</b> kawal program berjalan di wilayah — laporan serapan tiap Senin ke DPW (tab Serapan Wilayah).</li>
              <li><b>Insiden:</b> laporkan ≤30 menit via tab Insiden; eskalasi ke Bawaslu kab/kota bila lebih dari 2 jam tidak ada tindak.</li>
            </ol>
          </div>
        </>}

        {tab === 'tps' && <>
          {tpsError && <div className="alert">⚠️ {tpsError}</div>}
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div><h2 style={{ margin: 0, border: 0, padding: 0 }}>Laporan C1 dari Saksi (contoh)</h2><p className="mut small">Verifikasi bertingkat: DPC memverifikasi laporan TPS di wilayahnya → DPW memverifikasi laporan antarwilayah.</p></div>
              <button className="btn secondary" onClick={() => downloadCSV(`c1_${kab.name.replace(/\s+/g, '_')}.csv`, tps)}>⬇ CSV</button>
            </div>
            <Table>
              <thead><tr><th>TPS</th><th>Suara PPP</th><th>Sumber</th><th>Masuk</th><th>Status</th><th>Aksi DPC</th></tr></thead>
              <tbody>
                {tps.map((r) => (
                  <tr key={r.id}>
                    <td><b>{r.tps}</b><div className="mut small">TPS #{r.tps_id}</div></td>
                    <td>{fmt(r.votes)}</td>
                    <td>{r.source === 'saksi_app' ? 'Aplikasi Relawan' : r.source === 'import_excel' ? 'Import Excel' : r.source}</td>
                    <td className="small">{r.entered_at ? new Date(r.entered_at).toLocaleString('id-ID') : '—'}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {r.status === 'pending' && <><button className="btn small" onClick={() => { updateTps(r.id, { status: 'verified' }); notify('C1 terverifikasi oleh DPC'); }}>Verifikasi</button>{' '}<button className="btn danger small" onClick={() => { updateTps(r.id, { status: 'rejected' }); notify('C1 ditolak — minta saksi kirim ulang foto Plano', 'warn'); }}>Tolak</button></>}
                      {r.status === 'verified' && <button className="btn secondary small" onClick={() => { updateTps(r.id, { status: 'disputed' }); notify('Disengketakan — DPW akan meninjau', 'warn'); }}>Sengketakan</button>}
                      {r.status !== 'pending' && r.status !== 'verified' && <span className="mut small">dikirim ke DPW</span>}
                    </td>
                  </tr>
                ))}
                {tps.length === 0 && <tr><td colSpan="6" className="mut">Belum ada laporan C1 untuk {kab.name}. Saksi mengirim via aplikasi Relawan (<code>/#/relawan</code>).</td></tr>}
              </tbody>
            </Table>
            <p className="mut small" style={{ marginTop: 8 }}>Live: tabel <code>field.tps_result</code>, sumber <code>saksi_app | import_excel | entry_manual</code>. Foto Plano &amp; GPS tercatat per TPS (modul Relawan).</p>
          </div>
        </>}

        {tab === 'aspirasi' && <>
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h2 style={{ margin: 0, border: 0, padding: 0 }}>Aspirasi {kab.name.replace(/^(Kabupaten|Kota) /, '')} ({aspirasi.length})</h2>
              <button className="btn secondary" onClick={() => downloadCSV(`aspirasi_${kab.code}.csv`, aspirasi)}>⬇ CSV</button>
            </div>
            <Table>
              <thead><tr><th>No. Tiket</th><th>Dapil</th><th>Aspirasi</th><th>Kategori</th><th>Status</th></tr></thead>
              <tbody>
                {aspirasi.map((a) => <tr key={a.id}><td><b>{a.ticket_no}</b></td><td>{a.dapil}</td><td>{a.subject}</td><td>{a.category}</td><td><StatusBadge status={a.status} /></td></tr>)}
                {aspirasi.length === 0 && <tr><td colSpan="5" className="mut">Belum ada tiket aspirasi terpetakan ke wilayah ini — input tiket di menu Aspirasi (Provinsi) atau PAC.</td></tr>}
              </tbody>
            </Table>
          </div>
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div><h2 style={{ margin: 0, border: 0, padding: 0 }}>Usulan Program dari wilayah Anda</h2><p className="mut small">Klik setuju/tolak penetapan prioritas; DPW tetap pemutus akhir.</p></div>
              <button className="btn" onClick={() => setShowAjukan(true)}>+ Ajukan Usulan</button>
            </div>
            {propError && <div className="alert" style={{ marginTop: 8 }}>⚠️ {propError}</div>}
            <Table>
              <thead><tr><th>Kode</th><th>Usulan</th><th>Est. Penerima</th><th>Anggaran</th><th>Status</th></tr></thead>
              <tbody>
                {usulan.map((p) => <tr key={p.id}><td><b>{p.code}</b></td><td>{p.title}</td><td>{fmt(p.beneficiary_est)}</td><td>{miliarShort(p.budget_proposed)}</td><td><StatusBadge status={p.status} /></td></tr>)}
                {usulan.length === 0 && <tr><td colSpan="5" className="mut">Belum ada usulan dari wilayah — klik “+ Ajukan Usulan”.</td></tr>}
              </tbody>
            </Table>
          </div>
        </>}

        {tab === 'serapan' && <>
          <div className="kpis">
            <Kpi label="Rencana wilayah + provinsi" value={miliarShort(target)} tone="blue" />
            <Kpi label="Terserap" value={miliarShort(terserap)} sub={target > 0 ? `${((terserap / target) * 100).toFixed(1)}%` : '—'} tone={serapan30 ? 'red' : 'good'} />
            <Kpi label="Program relevan" value={programWilayah.length} tone="gold" />
          </div>
          {serapan30 && <div className="alert">⚠️ Serapan wilayah &lt;30% — akselerasi: rapat DPC mingguan, sahkan bukti bayar, tutup PO menunda.</div>}
          <div className="panel">
            <h2>Program menyentuh wilayah {kab.name.replace(/^(Kabupaten|Kota) /, '')}</h2>
            <Table>
              <thead><tr><th>Kode</th><th>Program</th><th>Rencana</th><th>Terserap</th><th>Progres</th><th>Status</th></tr></thead>
              <tbody>
                {programWilayah.map((p) => <tr key={p.id}><td><b>{p.code}</b></td><td>{p.name}</td><td>{miliarShort(p.planned)}</td><td>{miliarShort(p.spent)}</td><td style={{ minWidth: 130 }}><ProgressBar value={p.progress} /><span className="mut small">{p.progress}%</span></td><td><StatusBadge status={p.status} /></td></tr>)}
                {programWilayah.length === 0 && <tr><td colSpan="6" className="mut">Belum ada program spesifik — ajukan usulan baru di tab Aspirasi &amp; Usulan.</td></tr>}
              </tbody>
            </Table>
          </div>
        </>}

        {tab === 'insiden' && <>
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div><h2 style={{ margin: 0, border: 0, padding: 0 }}>Insiden lapangan di wilayah ({insiden.length})</h2><p className="mut small">SOP ≤30 menit lapor → ≤2 jam tindak awal → ≤24 jam eskalasi DPW/Bawaslu.</p></div>
              <Link className="btn" to="/ai">Buka War Room AI →</Link>
            </div>
            <Table>
              <thead><tr><th>Waktu</th><th>Desa</th><th>Kategori</th><th>Severity</th><th>Ringkasan</th><th>Status</th></tr></thead>
              <tbody>
                {insiden.map((i) => <tr key={i.id}><td className="small">{new Date(i.created_at).toLocaleString('id-ID')}</td><td>{i.village || '—'}</td><td>{String(i.category).replace(/_/g, ' ')}</td><td><StatusBadge status={i.severity} /></td><td className="small">{String(i.description).slice(0, 90)}…</td><td><StatusBadge status={i.status} /></td></tr>)}
                {insiden.length === 0 && <tr><td colSpan="6" className="mut">Tidak ada insiden tercatat di {kab.name}. Lapor lewat aplikasi Relawan atau modul War Room.</td></tr>}
              </tbody>
            </Table>
          </div>
        </>}
      </main>

      {showAjukan && (
        <Modal wide title={`Ajukan usulan — ${kab.name}`} onClose={() => setShowAjukan(false)}
          footer={<><button className="btn secondary" onClick={() => setShowAjukan(false)}>Batal</button><button className="btn" onClick={submitAjukan}>Kirim ke DPW</button></>}>
          <Field label="Judul usulan"><input autoFocus value={ajukan.title} onChange={(e) => setAjukan({ ...ajukan, title: e.target.value })} placeholder="mis. Pasar nelayan Dungkek" /></Field>
          <div className="form-grid">
            <Field label="Kategori"><select value={ajukan.category} onChange={(e) => setAjukan({ ...ajukan, category: e.target.value })}>{['infrastruktur', 'pendidikan', 'kesehatan', 'ekonomi', 'sosial', 'lingkungan', 'keagamaan', 'lainnya'].map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Est. penerima (jiwa)"><input type="number" min="0" value={ajukan.beneficiary_est} onChange={(e) => setAjukan({ ...ajukan, beneficiary_est: e.target.value })} /></Field>
            <Field label="Estimasi anggaran (Rp)"><input type="number" min="0" step="50000000" value={ajukan.budget_proposed} onChange={(e) => setAjukan({ ...ajukan, budget_proposed: e.target.value })} /></Field>
          </div>
          <Field label="Nama pengusul (PAC/DPC)"><input value={ajukan.proposed_by_name} onChange={(e) => setAjukan({ ...ajukan, proposed_by_name: e.target.value })} placeholder="mis. PAC Blega / Ketua DPC" /></Field>
        </Modal>
      )}
    </div>
  );
}
