import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Kpi, Table, StatusBadge, ProgressBar, Modal, Field, notify, downloadCSV } from '../components/ui.jsx';
import { demoMode } from '../lib/supabase.js';
import { KABKOTA, INCIDENTS, fmt } from '../lib/demoData.js';
import { loadScope, saveScope } from '../lib/portal.js';
import { useAuth } from '../lib/auth.jsx';

// Contoh daftar kecamatan (untuk demo; live mode mengambil dari ref.district)
const CONTOH_KECAMATAN = {
  3526: ['Bangkalan', 'Arosbaya', 'Blega', 'Burneh', 'Kamal', 'Kwanyar', 'Labang', 'Modung', 'Sepulu', 'Socah', 'Tanah Merah', 'Tanjung Bumi', 'Klampis', 'Menganti', 'Sooko', 'Sreseh', 'Kwanyar Barat', 'Tragah'],
  3527: ['Sampang', 'Camplong', 'Pangarengan', 'Sreseh', 'Torjun', 'Torjun Timur', 'Robatal', 'Jrengik', 'Tambelangan', 'Ketapang', 'Banyuates', 'Omben', 'Kedundung', 'Sokobanah'],
  3528: ['Pamekasan', 'Pasean', 'Galis', 'Waru', 'Proppo', 'Pegantenan', 'Kadur', 'Pakong', 'Palengaan', 'Tlanakan', 'Larangan', 'Pademawu', 'Batumarmar'],
  3529: ['Sumenep', 'Dungkek', 'Lenteng', 'Gapura', 'Saronggi', 'Bluto', 'Dasuk', 'Abuyan', 'Kalianget', 'Ganding', 'Guluk-Guluk', 'Batuan', 'Manding', 'Pragaan', 'Nonggunong', 'Gayam', 'Raas', 'Masalembu', 'Kangayan', 'Sapeken', 'Kangean'],
  3516: ['Mojosari', 'Mojoanyar', 'Jetis', 'Trowulan', 'Pacet', 'Trawas', 'Kutorejo', 'Pungging', 'Bangsal', 'Puri', 'Gedeg', 'Kemlagi', 'Dlanggu', 'Gondang', 'Sooko'],
  3509: ['Kaliwates', 'Patrang', 'Ajung', 'Arjasa', 'Sumbersari', 'Sumberbaru', 'Rambipuji', 'Bangsalsari', 'Panti', 'Pakusari', 'Balung', 'Puger', 'Ambulu', 'Wuluhan', 'Silo', 'Ledokombo', 'Jelbuk', 'Sukorambi', 'Mayang', 'Mumbulsari', 'Tempurejo', 'Tanggul', 'Kencong', 'Gumukmas'],
};

const loadKec = (regencyId) => loadScope('sigap_pac_desa_' + regencyId, null);
const saveKec = (regencyId, rows) => saveScope('sigap_pac_desa_' + regencyId, rows);

export default function PacApp() {
  const { role } = useAuth();
  // Kordinator PAC/desa terkunci ke kab/kota tugasnya (dari role_assignment); admin provinsi bebas memilih
  const lockedRegency = !demoMode && role && ['subdistrict_coordinator', 'village_coordinator'].includes(role.role) && role.regencyId ? Number(role.regencyId) : null;
  const defaultKec = lockedRegency ? (CONTOH_KECAMATAN[lockedRegency] || ['—'])[0] : 'Blega';
  const [scope, setScope] = useState(() => loadScope('sigap_pac_scope', { regencyId: lockedRegency || 3526, kecamatan: defaultKec }));
  const [tab, setTab] = useState('coklit');
  const [form, setForm] = useState({ desa: '', dpt: 300, tercoklit: 0 });
  const [absForm, setAbsForm] = useState({ nama: '', hadir: true });
  const [incidentForm, setIncidentForm] = useState({ category: 'money_politics', severity: 'sedang', description: '' });
  const [incidentMsg, setIncidentMsg] = useState('');

  const effRegency = lockedRegency || Number(scope.regencyId);
  const kab = KABKOTA.find((k) => k.id === effRegency) || KABKOTA[26];
  const kecamatanList = CONTOH_KECAMATAN[kab.id] || [];
  const effKecamatan = lockedRegency && !CONTOH_KECAMATAN[lockedRegency]?.includes(scope.kecamatan) ? (CONTOH_KECAMATAN[lockedRegency] || ['—'])[0] : scope.kecamatan;
  const pickKab = (id) => { if (lockedRegency) return; const next = { regencyId: Number(id), kecamatan: (CONTOH_KECAMATAN[Number(id)] || ['—'])[0] }; setScope(next); saveScope('sigap_pac_scope', next); setTab('coklit'); };
  const pickKec = (kec) => { const next = { ...scope, kecamatan: kec }; setScope(next); saveScope('sigap_pac_scope', next); };

  const [desaRows, setDesaRows] = useState(() => loadKec(kab.id) || [
    { id: 1, desa: 'Blega', dpt: 2450, tercoklit: 1830 },
    { id: 2, desa: 'Blega Utara', dpt: 1890, tercoklit: 1205 },
    { id: 3, desa: 'Klatakan', dpt: 1540, tercoklit: 460 },
    { id: 4, desa: 'Aenganyar', dpt: 2210, tercoklit: 2210 },
  ]);
  const [kader, setKader] = useState(() => loadScope('sigap_pac_kader_' + kab.id + '_' + effKecamatan, [
    { id: 1, nama: 'H. Zaini', peran: 'Ketua PAC', hadir: true },
    { id: 2, nama: 'Siti Rahmah', peran: 'Sekretaris PAC', hadir: true },
    { id: 3, nama: 'Moh. Toha', peran: 'Saksi TPS', hadir: false },
    { id: 4, nama: 'Dewi', peran: 'Relawan coklit', hadir: true },
  ]));
  React.useEffect(() => { setDesaRows(loadKec(kab.id) || []); setKader(loadScope('sigap_pac_kader_' + kab.id + '_' + effKecamatan, [])); }, [kab.id, effKecamatan]);
  React.useEffect(() => { saveKec(kab.id, desaRows); }, [desaRows, kab.id]);
  React.useEffect(() => { saveScope('sigap_pac_kader_' + kab.id + '_' + effKecamatan, kader); }, [kader, kab.id, effKecamatan]);

  const totalDpt = desaRows.reduce((a, r) => a + (Number(r.dpt) || 0), 0);
  const totalCoklit = desaRows.reduce((a, r) => a + (Number(r.tercoklit) || 0), 0);
  const pct = totalDpt > 0 ? (totalCoklit / totalDpt) * 100 : 0;

  const submitDesa = (e) => {
    e.preventDefault();
    if (!form.desa.trim()) { notify('Nama desa wajib', 'error'); return; }
    setDesaRows([{ id: Date.now(), desa: form.desa.trim(), dpt: Number(form.dpt) || 0, tercoklit: Number(form.tercoklit) || 0 }, ...desaRows]);
    setForm({ desa: '', dpt: 300, tercoklit: 0 });
    notify('Desa/kelurahan ditambahkan');
  };
  const submitAbsen = (e) => {
    e.preventDefault();
    if (!absForm.nama.trim()) return;
    setKader([{ id: Date.now(), nama: absForm.nama.trim(), peran: 'Kader', hadir: absForm.hadir }, ...kader]);
    setAbsForm({ nama: '', hadir: true });
    notify('Kader ditambahkan');
  };
  const submitIncident = (e) => {
    e.preventDefault();
    if (!incidentForm.description.trim()) return;
    const queue = loadScope('sigap_relawan_queue', []);
    queue.push({ id: Date.now(), kind: 'insiden', kecamatan: effKecamatan, regency: kab.id, ...incidentForm, created_at: new Date().toISOString(), synced: false });
    saveScope('sigap_relawan_queue', queue);
    setIncidentMsg(`Terkirim ke antrian insiden DPC/DPW (${effKecamatan}). SOP: lapor ≤30 mnt, tindak awal ≤2 jam.`);
    setIncidentForm({ category: 'money_politics', severity: 'sedang', description: '' });
    notify('Insiden tersimpan ke antrian sinkron');
  };

  const insidenWilayah = INCIDENTS.filter((i) => Number(i.regency_id) === kab.id);

  return (
    <div className="portal">
      <header className="portal-top no-print">
        <div className="portal-brand"><div className="logo small-logo">PPP</div><div><b>SIGAP PAC — Konsol Kecamatan</b><div className="mut small">Admin PAC: coklit, kader &amp; saksi tingkat desa/kelurahan</div></div></div>
        <div className="portal-scope">
          <select value={kab.id} onChange={(e) => pickKab(e.target.value)} aria-label="Kabupaten/Kota" disabled={!!lockedRegency} title={lockedRegency ? 'Terkunci ke wilayah tugas Anda' : 'Kabupaten/Kota'} style={lockedRegency ? { opacity: 0.75, cursor: 'not-allowed' } : undefined}>
            {KABKOTA.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
          </select>
          <select value={effKecamatan} onChange={(e) => pickKec(e.target.value)} aria-label="Kecamatan">
            {kecamatanList.map((k) => <option key={k}>{k}</option>)}
            {kecamatanList.length === 0 && <option>{effKecamatan}</option>}
          </select>
          <span className={'mode-badge' + (demoMode ? '' : ' live')}>{demoMode ? 'DEMO' : 'LIVE'}</span>
          <Link className="btn secondary small" to="/dpc">Konsol DPC →</Link>
        </div>
      </header>

      <main className="portal-main">
        <div className="portal-hero">
          <div>
            <h1>Kecamatan {effKecamatan}</h1>
            <p className="mut">{kab.name} • target: coklit 100%, 100% TPS bersaksi, 0 pelanggaran tidak dilaporkan.</p>
          </div>
          <div className="portal-hero-badge"><span className="badge b-green">{pct.toFixed(0)}% TERCOKLIT</span></div>
        </div>

        <div className="tabs no-print" style={{ marginBottom: 14 }}>
          {[['coklit', '📋 Coklit Desa'], ['kader', '🤝 Kader & Absensi'], ['insiden', '🚨 Lapor Insiden'], ['sop', '📘 SOP PAC']].map(([id, label]) => <button key={id} className={'tab' + (tab === id ? ' active' : '')} onClick={() => setTab(id)}>{label}</button>)}
        </div>

        {tab === 'coklit' && <>
          <div className="kpis">
            <Kpi label="Est. DPT kecamatan" value={fmt(totalDpt)} tone="blue" />
            <Kpi label="Tercoklit" value={`${fmt(totalCoklit)} (${pct.toFixed(1)}%)`} tone={pct >= 90 ? 'good' : pct >= 60 ? 'gold' : 'red'} />
            <Kpi label="Desa/Kelurahan" value={desaRows.length} tone="gold" />
            <Kpi label="Est. TPS (±270)" value={fmt(Math.max(1, Math.round(totalDpt / 270)))} tone="blue" />
          </div>
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <h2 style={{ margin: 0, border: 0, padding: 0 }}>Progress coklit per desa</h2>
              <button className="btn secondary" onClick={() => downloadCSV(`coklit_${effKecamatan}.csv`, desaRows)}>⬇ CSV</button>
            </div>
            <Table>
              <thead><tr><th>Desa/Kelurahan</th><th>Est. DPT</th><th>Tercoklit</th><th>Progress</th><th>Aksi</th></tr></thead>
              <tbody>
                {desaRows.map((r) => {
                  const p = r.dpt > 0 ? (r.tercoklit / r.dpt) * 100 : 0;
                  return (
                    <tr key={r.id}>
                      <td><b>{r.desa}</b></td><td>{fmt(r.dpt)}</td><td>{fmt(r.tercoklit)}</td>
                      <td style={{ minWidth: 140 }}><ProgressBar value={p} warn={p < 80} /><span className="mut small">{p.toFixed(0)}%</span></td>
                      <td style={{ whiteSpace: 'nowrap' }}><button className="btn small" onClick={() => setDesaRows(desaRows.map((x) => (x.id === r.id ? { ...x, tercoklit: Math.min(x.dpt, Number(x.tercoklit) + Math.round(x.dpt * 0.05)) } : x)))}>+5% coklit</button>{' '}<button className="btn danger small" onClick={() => setDesaRows(desaRows.filter((x) => x.id !== r.id))}>Hapus</button></td>
                    </tr>
                  );
                })}
                {desaRows.length === 0 && <tr><td colSpan="5" className="mut">Belum ada data desa — tambah di bawah.</td></tr>}
              </tbody>
            </Table>
            <form className="form-grid" onSubmit={submitDesa} style={{ marginTop: 12 }}>
              <Field label="Desa/Kelurahan baru"><input value={form.desa} onChange={(e) => setForm({ ...form, desa: e.target.value })} placeholder="mis. Batas Timur" /></Field>
              <Field label="Est. DPT"><input type="number" min="0" value={form.dpt} onChange={(e) => setForm({ ...form, dpt: e.target.value })} /></Field>
              <Field label="Sudah tercoklit"><input type="number" min="0" value={form.tercoklit} onChange={(e) => setForm({ ...form, tercoklit: e.target.value })} /></Field>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}><button className="btn" type="submit">+ Tambah Desa</button></div>
            </form>
            <p className="mut small" style={{ marginTop: 8 }}>Live: data coklit → <code>ref.dpt_tps</code> (impor KPU) + <code>field.village_progress</code> (diusulkan pada migrasi berikutnya). Tersimpan sementara di perangkat ini.</p>
          </div>
        </>}

        {tab === 'kader' && <>
          <div className="panel">
            <h2>Absensi &amp; tugas kader PAC {effKecamatan}</h2>
            <form className="form-grid" onSubmit={submitAbsen}>
              <Field label="Nama kader"><input value={absForm.nama} onChange={(e) => setAbsForm({ ...absForm, nama: e.target.value })} placeholder="mis. H. Zaini" /></Field>
              <Field label="Hadir rapat/tugas?"><select value={absForm.hadir ? 'ya' : 'tidak'} onChange={(e) => setAbsForm({ ...absForm, hadir: e.target.value === 'ya' })}><option value="ya">Hadir</option><option value="tidak">Tidak hadir</option></select></Field>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}><button className="btn" type="submit">+ Tambah Kader</button></div>
            </form>
            <Table>
              <thead><tr><th>Nama</th><th>Peran</th><th>Hadir</th><th>Aksi</th></tr></thead>
              <tbody>
                {kader.map((k) => (
                  <tr key={k.id}>
                    <td><b>{k.nama}</b></td><td>{k.peran}</td>
                    <td><StatusBadge status={k.hadir ? 'verified' : 'pending'} /></td>
                    <td style={{ whiteSpace: 'nowrap' }}><button className="btn secondary small" onClick={() => setKader(kader.map((x) => (x.id === k.id ? { ...x, hadir: !x.hadir } : x)))}>{k.hadir ? 'Tandai absen' : 'Tandai hadir'}</button>{' '}<button className="btn danger small" onClick={() => setKader(kader.filter((x) => x.id !== k.id))}>Hapus</button></td>
                  </tr>
                ))}
                {kader.length === 0 && <tr><td colSpan="4" className="mut">Belum ada kader terdata.</td></tr>}
              </tbody>
            </Table>
          </div>
        </>}

        {tab === 'insiden' && <>
          <div className="panel">
            <h2>Lapor insiden cepat → DPC → DPW</h2>
            <p className="mut small">Kategori = pelanggaran kampanye/Pemilu yang WAJIB dilaporkan (UU 7/2017, PKPU 15/2023, Perbawaslu). Jangan sungkan — lebih baik lapor daripada simpan.</p>
            <form onSubmit={submitIncident}>
              <div className="form-grid">
                <Field label="Kategori"><select value={incidentForm.category} onChange={(e) => setIncidentForm({ ...incidentForm, category: e.target.value })}>{['money_politics', 'intimidasi_saksi', 'kampanye_hitam', 'sara', 'perusakan_apk', 'dokumen_c1_tidak_cocok', 'penggelembungan_suara', 'netralitas_asn', 'netralitas_kades', 'kotak_suara_rusak', 'logistik_kurang', 'lainnya'].map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}</select></Field>
                <Field label="Severity"><select value={incidentForm.severity} onChange={(e) => setIncidentForm({ ...incidentForm, severity: e.target.value })}><option value="info">info</option><option value="sedang">sedang</option><option value="tinggi">tinggi</option><option value="kritis">kritis</option></select></Field>
              </div>
              <Field label="Deskripsi singkat + lokasi + saksi"><textarea rows="3" value={incidentForm.description} onChange={(e) => setIncidentForm({ ...incidentForm, description: e.target.value })} placeholder="mis. Pembagian amplop ±50 ribu di sela pengajian, warga RT 02 — saksi: H. Zaini &amp; Siti Rahmah" required /></Field>
              <button className="btn" type="submit">🚨 Kirim Laporan (≤30 mnt)</button>
              {incidentMsg && <p className="small" style={{ marginTop: 8, color: '#a7f3d0' }}>{incidentMsg}</p>}
            </form>
          </div>
          <div className="panel">
            <h2>Insiden tercatat di {kab.name}</h2>
            <Table>
              <thead><tr><th>Waktu</th><th>Desa</th><th>Kategori</th><th>Severity</th><th>Status</th></tr></thead>
              <tbody>
                {insidenWilayah.map((i) => <tr key={i.id}><td className="small">{new Date(i.created_at).toLocaleString('id-ID')}</td><td>{i.village || '—'}</td><td>{String(i.category).replace(/_/g, ' ')}</td><td><StatusBadge status={i.severity} /></td><td><StatusBadge status={i.status} /></td></tr>)}
                {insidenWilayah.length === 0 && <tr><td colSpan="5" className="mut">Belum ada insiden di wilayah ini.</td></tr>}
              </tbody>
            </Table>
          </div>
        </>}

        {tab === 'sop' && <>
          <div className="panel">
            <h2>SOP PAC menjelang &amp; hari-H</h2>
            <ol className="small" style={{ lineHeight: 2 }}>
              <li><b>H-30:</b> rapat PAC — tetapkan saksi tetap &amp; cadangan per TPS; serahkan SK saksi ke DPC.</li>
              <li><b>H-14:</b> simulasi pemungutan suara di balai; cek logistik (tinta, APK, formulir C6/C7) pra-penempelan.</li>
              <li><b>H-7:</b> coklit 100% — sisir rumah yang <i>pernah dipasangi stiker PPP</i> dan <i>rumah tokoh/kiyai</i> yang mendukung.</li>
              <li><b>Hari-H (07.00):</b> saksi hadir ≤06.30 bawa SK, KTP, dan surat tugas; terima C6/C7 dari KPPS; foto logistik saat dibuka.</li>
              <li><b>09.00–13.00:</b> pencoblosan berlangsung — saksi catat intimidasi/money politics, foto bukti, lapor ≤30 menit.</li>
              <li><b>13.00:</b> hitung suara per TPS — saksi cocokkan C1 Plano vs C1; <b>tolak tanda tangan bila tidak cocok</b>, tulis keberatan di berita acara.</li>
              <li><b>≤14.00:</b> foto C1 &amp; kirim via aplikasi Relawan; koordinasi DPC bila ada sengketa.</li>
              <li><b>Selesai:</b> serah-terima C1 bermaterai ke DPC; pulang bersama, jangan sendiri.</li>
            </ol>
          </div>
          <div className="panel">
            <h2>Nomor darurat</h2>
            <ul className="small" style={{ lineHeight: 2 }}>
              <li><b>Bawaslu kab/kota:</b> lapor pelanggaran Pemilu ≤2 jam sejak kejadian (Perbawaslu 7/2020).</li>
              <li><b>Sentra Gakkumdu:</b> pidana Pemilu — Bawaslu + Polri + Kejaksaan.</li>
              <li><b>Hotline DPW PPP Jatim 24 jam:</b> hubungi admin DPC/DPW (lihat Pengaturan di Super Admin).</li>
              <li><b>KPU kab/kota:</b> sinkron DPT/TPS (A.DP, A.Tb).</li>
            </ul>
            <p className="mut small">Detail pasal: buka modul <b>Pengetahuan Hukum &amp; PKPU</b> di Super Admin (<code>/#/regulasi</code>).</p>
          </div>
        </>}
      </main>
    </div>
  );
}
