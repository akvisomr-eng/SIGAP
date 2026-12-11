// Peta Target TPS — klasifikasi MERAH/KUNING/HIJAU per TPS dari baseline suara 2024 (contoh) + DPT.
// Hijau = basis suara sehat • Kuning = peluang/belum ada baseline • Merah = perlu gempur.
// Angka contoh — batas ambang bisa disetel sendiri; proyeksi internal, bukan jaminan/hasil resmi.
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Kpi, Table, downloadCSV, notify } from '../components/ui.jsx';
import { DPT_TPS_2029, TPS_RESULTS, fmt } from '../lib/demoData.js';
import { loadScope, saveScope } from '../lib/portal.js';

const DEFAULTS = { hijauDari: 15, merahDiBawah: 8, relawanHijau: 0, relawanKuning: 1, relawanMerah: 2, targetSuaraPerTps: 30 };

export default function TargetTps() {
  const [cfg, setCfg] = useState(() => ({ ...DEFAULTS, ...loadScope('sigap_target_tps_cfg', {}) }));
  const save = (next) => { setCfg(next); saveScope('sigap_target_tps_cfg', next); };
  const set = (k, v) => save({ ...cfg, [k]: Math.max(0, Number(v) || 0) });

  const rows = useMemo(() => DPT_TPS_2029.map((t) => {
    const dpt = (Number(t.dpt_laki) || 0) + (Number(t.dpt_perempuan) || 0);
    const res = TPS_RESULTS.find((r) => Number(r.tps_id) === Number(t.tps_id));
    const pct = res && dpt ? (Number(res.votes) / dpt) * 100 : null;
    const tier = pct == null ? 'kuning' : pct >= cfg.hijauDari ? 'hijau' : pct < cfg.merahDiBawah ? 'merah' : 'kuning';
    return { ...t, dpt, suara: res ? res.votes : null, pct, tier };
  }), [cfg]);

  const hijau = rows.filter((r) => r.tier === 'hijau').length;
  const kuning = rows.filter((r) => r.tier === 'kuning').length;
  const merah = rows.filter((r) => r.tier === 'merah').length;
  const relawanNeeded = hijau * cfg.relawanHijau + kuning * cfg.relawanKuning + merah * cfg.relawanMerah;
  const estimasi = rows.reduce((a, r) => a + Math.round((r.dpt * cfg.targetSuaraPerTps) / 100), 0);
  const badge = (t) => <span className={'badge ' + (t === 'hijau' ? 'b-green' : t === 'merah' ? 'b-red' : 'b-gold')}>{t.toUpperCase()}</span>;
  const aksi = (t) => t === 'hijau' ? 'Pertahankan: saksi terbaik + pantau lawan' : t === 'merah' ? 'Gempur: canvassing harian + tokoh + event mingguan' : 'Jemput: data baseline + kunjungan berulang';

  return (
    <>
      <div className="kpis">
        <Kpi label="🟢 Hijau (pertahankan)" value={hijau} sub={`≥ ${cfg.hijauDari}% baseline`} tone="good" />
        <Kpi label="🟡 Kuning (jemput)" value={kuning} sub="termasuk TPS tanpa baseline" tone="gold" />
        <Kpi label="🔴 Merah (gempur)" value={merah} sub={`< ${cfg.merahDiBawah}% baseline`} tone="red" />
        <Kpi label="Relawan disarankan" value={relawanNeeded} sub={`${cfg.relawanHijau}H/${cfg.relawanKuning}K/${cfg.relawanMerah}M per TPS`} />
        <Kpi label="Estimasi suara potensial" value={fmt(estimasi)} sub={`target ${cfg.targetSuaraPerTps}% DPT (internal)`} tone="blue" />
      </div>

      <div className="alert info">🎯 <b>Cara pakai:</b> baseline = suara PPP ÷ DPT TPS (2024, contoh). Setel ambang &amp; rasio relawan sesuai strategi DPW — tersimpan otomatis. Alokasi <b>lebih banyak ke TPS merah &amp; kuning</b>, bukan sebar merata. Detail TPS lain (±107.000) menyusul impor DPT 2029 CSV. <b>Proyeksi internal — bukan hasil/jaminan resmi.</b></div>

      <div className="panel">
        <h2>Setel Strategi (otomatis tersimpan)</h2>
        <div className="form-grid">
          <label className="small">Ambang HIJAU ≥ (%) <input type="number" min="0" max="100" value={cfg.hijauDari} onChange={(e) => set('hijauDari', e.target.value)} /></label>
          <label className="small">Ambang MERAH &lt; (%) <input type="number" min="0" max="100" value={cfg.merahDiBawah} onChange={(e) => set('merahDiBawah', e.target.value)} /></label>
          <label className="small">Relawan / TPS hijau <input type="number" min="0" value={cfg.relawanHijau} onChange={(e) => set('relawanHijau', e.target.value)} /></label>
          <label className="small">Relawan / TPS kuning <input type="number" min="0" value={cfg.relawanKuning} onChange={(e) => set('relawanKuning', e.target.value)} /></label>
          <label className="small">Relawan / TPS merah <input type="number" min="0" value={cfg.relawanMerah} onChange={(e) => set('relawanMerah', e.target.value)} /></label>
          <label className="small">Target suara per TPS (% DPT) <input type="number" min="1" max="100" value={cfg.targetSuaraPerTps} onChange={(e) => set('targetSuaraPerTps', e.target.value)} /></label>
        </div>
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, border: 0, padding: 0 }}>Klasifikasi TPS Contoh ({rows.length})</h2>
          <button className="btn secondary" onClick={() => downloadCSV('target_tps.csv', rows.map((r) => ({ kode: r.code, tps: r.name, desa: r.village, kab: r.regency, dpt: r.dpt, suara_2029_demo: r.suara ?? '', pct: r.pct == null ? '' : r.pct.toFixed(1), tier: r.tier, aksi: aksi(r.tier) })))}>⬇ CSV</button>
        </div>
        <Table>
          <thead><tr><th>TPS</th><th>Desa / Kab</th><th>DPT</th><th>Baseline</th><th>Tier</th><th>Aksi prioritas</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} style={{ background: r.tier === 'merah' ? 'rgba(248,113,113,0.07)' : r.tier === 'hijau' ? 'rgba(52,211,153,0.06)' : undefined }}>
                <td className="small"><b>{r.name}</b><div className="mut">{r.code}</div></td>
                <td className="small">{r.village} • {r.regency}</td>
                <td>{fmt(r.dpt)}</td>
                <td>{r.pct == null ? <span className="mut">belum ada</span> : <>{fmt(r.suara)} suara <b>({r.pct.toFixed(1)}%)</b></>}</td>
                <td>{badge(r.tier)}</td>
                <td className="small">{aksi(r.tier)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="mut small">TPS tanpa baseline otomatis <b>kuninga</b> — bukan berarti jelek; artinya belum ada data. Kirim saksi/relawan coklit untuk mengambil baseline C1 2024 dari arsip DPC atau laporan Plano tersimpan. Ekspor CSV → jadi lampiran SK alokasi relawan DPC/PAC.</p>
        <p className="mut small">Data contoh terbatas 8 TPS; impor massal DPT &amp; C1 historis: buka <Link to="/dpt-tps">DPT per TPS 2029</Link> &amp; <Link to="/tps-realtime">TPS Real-Time → impor CSV</Link>.</p>
      </div>
    </>
  );
}
