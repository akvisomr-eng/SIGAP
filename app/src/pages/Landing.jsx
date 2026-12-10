import React, { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';

const FITUR = [
  ['📊', 'Dashboard Provinsi', 'Ringkasan eksekutif 38 kab/kota: suara, serapan, insiden, prioritas.'],
  ['🗺️', 'Master Kab/Kota & DPT', 'DPT 2029 agregat & per TPS (ESTIMASI sampai KPU terbit).'],
  ['🎨', 'Peta Politik', 'Elektabilitas & basis suara per kab/kota, dapil & TPS.'],
  ['🏢', 'Organisasi DPW·DPC·PAC', 'Struktur kepengurusan berjenjang sampai tingkat TPS.'],
  ['🤝', 'Tim Sukses & Saksi', 'Database relawan, kader, saksi C1 & monitoring hari-H.'],
  ['🚀', 'Program & Serapan', 'Eksekusi program pemenangan & realisasi anggaran wilayah.'],
  ['📣', 'Aspirasi & Usulan', 'Kanal aspirasi masyarakat; usulan PAC→DPC→DPW.'],
  ['🔮', 'Forecast 2029', 'Proyeksi perolehan suara berbasis tren & survei.'],
  ['🟢', 'TPS Real-Time', 'Input C1 hari-H, live ke war room provinsi.'],
  ['🤖', 'War Room AI', 'Multi-agent analisator: intelijen, narasi, taktik, hukum.'],
  ['⚖️', 'Regulasi & PKPU', 'Basis pengetahuan hukum pemilu (PKPU 3/2022, 15/2023, 18/2023).'],
  ['📄', 'Laporan & Ekspor', 'Cetak resmi kop DPW PPP Jatim (PDF/siap cetak).'],
];

const PERAN = [
  ['Super Admin / Admin Provinsi', 'Seluruh provinsi', 'Semua modul, kelola pengguna & peran, pengaturan'],
  ['Koordinator DPC (Kabupaten/Kota)', 'Wilayah kab/kota', 'Konsol DPC: TPS, aspirasi, serapan, usulan wilayah'],
  ['Koordinator PAC (Kecamatan)', 'Wilayah kecamatan', 'Konsol PAC: coklit, kehadiran kader, insiden wilayah'],
  ['Saksi / Tim Sukses (TPS)', 'TPS bertugas', 'SIGAP Relawan: kirim C1 & insiden otomatis tersinkron'],
];

const inputStyle = { background: '#0b1220', border: '1px solid #22304f', color: '#e6ecf7', borderRadius: 10, padding: '12px 14px', fontSize: 14, width: '100%', boxSizing: 'border-box' };
const labelStyle = { display: 'grid', gap: 6, fontSize: 12, color: '#a7f3d0', marginBottom: 12 };

function PasswordInput({ value, onChange, placeholder, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <input
        type={show ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        required
        minLength={6}
        placeholder={placeholder}
        style={{ ...inputStyle, paddingRight: 48 }}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
        title={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
        style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 0, color: '#8fa3bf', cursor: 'pointer', fontSize: 17, padding: 6 }}
      >
        {show ? '🙈' : '👁️'}
      </button>
    </div>
  );
}

function AuthCard() {
  const { signIn, signUp } = useAuth();
  const [tab, setTab] = useState('masuk'); // 'masuk' | 'daftar'
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [msg, setMsg] = useState(null);
  const [msgKind, setMsgKind] = useState('error');
  const [busy, setBusy] = useState(false);

  const fail = (text) => { setMsgKind('error'); setMsg(text); };
  const ok = (text) => { setMsgKind('ok'); setMsg(text); };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      if (tab === 'masuk') {
        const { error } = await signIn(email.trim(), password);
        if (error) fail(error.message || 'Gagal masuk — periksa email & kata sandi.');
        // sukses: AuthProvider mengubah sesi → layar ini tergantikan aplikasi
      } else {
        if (password !== konfirmasi) { fail('Konfirmasi kata sandi tidak cocok.'); setBusy(false); return; }
        if (password.length < 6) { fail('Kata sandi minimal 6 karakter.'); setBusy(false); return; }
        const { error } = await signUp(email.trim(), password, nama.trim());
        if (error) { fail(error.message || 'Pendaftaran gagal.'); return; }
        ok('Pendaftaran berhasil! Akun Anda menunggu penetapan peran oleh Admin Provinsi sebelum bisa membuka dashboard. Silakan masuk.');
        setTab('masuk');
        setPassword(''); setKonfirmasi('');
      }
    } catch (err) {
      fail(err?.message || 'Terjadi kesalahan tak terduga.');
    } finally {
      setBusy(false);
    }
  };

  const tabBtn = (id, label) => (
    <button
      type="button"
      onClick={() => { setTab(id); setMsg(null); }}
      style={{ flex: 1, padding: '12px 0', fontSize: 14, fontWeight: 700, border: 0, cursor: 'pointer', borderRadius: 10, background: tab === id ? '#22c55e' : 'transparent', color: tab === id ? '#04120c' : '#a7f3d0' }}
    >
      {label}
    </button>
  );

  return (
    <form onSubmit={submit} style={{ background: '#141f36', border: '1px solid #22304f', borderRadius: 16, padding: 24, boxShadow: '0 30px 80px rgba(0,0,0,.5)' }}>
      <div style={{ display: 'flex', gap: 6, background: '#0b1220', border: '1px solid #22304f', borderRadius: 12, padding: 6, marginBottom: 16 }}>
        {tabBtn('masuk', '🔑 Masuk')}
        {tabBtn('daftar', '📝 Daftar')}
      </div>

      {tab === 'daftar' && (
        <label style={labelStyle}>
          Nama lengkap
          <input type="text" autoComplete="name" value={nama} onChange={(e) => setNama(e.target.value)} required placeholder="mis. Budi Santoso" style={inputStyle} />
        </label>
      )}
      <label style={labelStyle}>
        Email dinas
        <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="nama@ppp-jatim.id" style={inputStyle} />
      </label>
      <label style={labelStyle}>
        Kata sandi
        <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete={tab === 'masuk' ? 'current-password' : 'new-password'} />
      </label>
      {tab === 'daftar' && (
        <label style={labelStyle}>
          Ulangi kata sandi
          <PasswordInput value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} placeholder="••••••••" autoComplete="new-password" />
        </label>
      )}

      {msg && (
        <div style={{ background: msgKind === 'ok' ? '#052e1b' : '#2a0f0f', border: `1px solid ${msgKind === 'ok' ? '#166534' : '#7f1d1d'}`, color: msgKind === 'ok' ? '#bbf7d0' : '#fecaca', borderRadius: 10, padding: '10px 12px', fontSize: 12, marginBottom: 12, lineHeight: 1.6 }}>
          {msgKind === 'ok' ? '✅ ' : '⚠️ '}{msg}
        </div>
      )}

      <button type="submit" disabled={busy} style={{ width: '100%', background: '#22c55e', color: '#04120c', border: 0, borderRadius: 12, padding: 14, fontSize: 15, fontWeight: 800, cursor: 'pointer', opacity: busy ? 0.7 : 1 }}>
        {busy ? 'Memproses…' : tab === 'masuk' ? 'Masuk' : 'Daftar Akun'}
      </button>
      <p style={{ color: '#8fa3bf', fontSize: 10, lineHeight: 1.7, marginTop: 12, textAlign: 'center' }}>
        Pendaftaran terbuka untuk pengurus &amp; tim. Akun baru <b>belum memiliki peran</b> — peran hanya ditetapkan Admin Provinsi (menu <i>Pengguna &amp; Peran</i>). Akses diawasi &amp; dicatat.
      </p>
    </form>
  );
}

export default function Landing() {
  return (
    <div style={{ minHeight: '100vh', background: '#0b1220', color: '#e6ecf7', fontFamily: 'Segoe UI, system-ui, sans-serif' }}>
      {/* NAV */}
      <header style={{ position: 'sticky', top: 0, zIndex: 10, backdropFilter: 'blur(8px)', background: 'rgba(11,18,32,.85)', borderBottom: '1px solid #1e2a45' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'radial-gradient(circle at 35% 35%, #22c55e, #14532d)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, color: '#04120c' }}>PPP</div>
            <div><b style={{ letterSpacing: 1 }}>SIGAP 2029</b><div style={{ fontSize: 10, color: '#8fa3bf' }}>DPW PPP Jawa Timur</div></div>
          </div>
          <nav style={{ marginLeft: 'auto', display: 'flex', gap: 16, fontSize: 13 }}>
            <a href="#fitur" style={{ color: '#a7f3d0', textDecoration: 'none' }}>Fitur</a>
            <a href="#peran" style={{ color: '#a7f3d0', textDecoration: 'none' }}>Peran &amp; Akses</a>
            <a href="#masuk" style={{ background: '#22c55e', color: '#04120c', borderRadius: 8, padding: '6px 14px', fontWeight: 800, textDecoration: 'none' }}>Masuk / Daftar</a>
          </nav>
        </div>
      </header>

      {/* HERO + AUTH */}
      <section style={{ background: 'radial-gradient(1100px 520px at 50% -10%, #14532d 0%, #0b1220 62%)' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', padding: '48px 20px 56px', display: 'grid', gap: 36, gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', alignItems: 'center' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#052e1b', border: '1px solid #166534', color: '#86efac', borderRadius: 999, padding: '5px 14px', fontSize: 11, letterSpacing: 0.5, marginBottom: 16 }}>☾★ SISTEM INFORMASI GERAKAN ALLIANCE PEMILU</div>
            <h1 style={{ fontSize: 42, lineHeight: 1.15, margin: '0 0 14px', fontWeight: 900 }}>SIGAP <span style={{ color: '#22c55e' }}>2029</span></h1>
            <p style={{ fontSize: 17, color: '#cbd5e1', lineHeight: 1.7, margin: '0 0 18px' }}>Satu sistem komando pemenangan untuk <b>DPW PPP Jawa Timur</b> — dari war room provinsi sampai saksi TPS di hari-H. Data, relawan, program, dan insiden tersinkron real-time.</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
              {[['38', 'Kab/Kota'], ['±31,4 jt', 'Estimasi DPT Jatim*'], ['6', 'Lapisan Wilayah'], ['10', 'Peran Pengguna']].map(([n, l]) => (
                <div key={l} style={{ background: '#141f36', border: '1px solid #22304f', borderRadius: 12, padding: '10px 16px' }}>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#a7f3d0' }}>{n}</div>
                  <div style={{ fontSize: 10, color: '#8fa3bf' }}>{l}</div>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 10.5, color: '#64748b', lineHeight: 1.6 }}>*Angka DPT 2029 adalah <b>ESTIMASI</b>; data resmi menunggu KPU menerbitkan DPT Pemilu 2029. Sumber model: PKPU No. 3/2022, 15/2023, 18/2023.</p>
          </div>
          <div id="masuk" style={{ scrollMarginTop: 90 }}>
            <AuthCard />
          </div>
        </div>
      </section>

      {/* FITUR */}
      <section id="fitur" style={{ maxWidth: 1120, margin: '0 auto', padding: '40px 20px 8px', scrollMarginTop: 80 }}>
        <h2 style={{ fontSize: 24, margin: '0 0 4px' }}>Semua yang dibutuhkan mesin pemenangan</h2>
        <p style={{ color: '#8fa3bf', margin: '0 0 18px', fontSize: 13 }}>Satu login — modul yang tampil menyesuaikan peran Anda.</p>
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))' }}>
          {FITUR.map(([ico, t, d]) => (
            <div key={t} style={{ background: '#101a30', border: '1px solid #1e2a45', borderRadius: 14, padding: 16 }}>
              <div style={{ fontSize: 22, marginBottom: 6 }}>{ico}</div>
              <b style={{ fontSize: 13.5 }}>{t}</b>
              <p style={{ color: '#8fa3bf', fontSize: 11.5, lineHeight: 1.6, margin: '6px 0 0' }}>{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PERAN */}
      <section id="peran" style={{ maxWidth: 1120, margin: '0 auto', padding: '36px 20px 56px', scrollMarginTop: 80 }}>
        <h2 style={{ fontSize: 24, margin: '0 0 4px' }}>Peran &amp; hak akses</h2>
        <p style={{ color: '#8fa3bf', margin: '0 0 14px', fontSize: 13 }}>Setiap dashboard terkunci sesuai peran. Peran ditetapkan Admin Provinsi — bukan otomatis saat daftar.</p>
        <div style={{ overflowX: 'auto', border: '1px solid #22304f', borderRadius: 14 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, minWidth: 640 }}>
            <thead>
              <tr style={{ background: '#141f36', color: '#a7f3d0', textAlign: 'left' }}>
                <th style={{ padding: '12px 16px' }}>Peran</th>
                <th style={{ padding: '12px 16px' }}>Cakupan</th>
                <th style={{ padding: '12px 16px' }}>Akses</th>
              </tr>
            </thead>
            <tbody>
              {PERAN.map(([r, c, a]) => (
                <tr key={r} style={{ borderTop: '1px solid #1e2a45' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 700 }}>{r}</td>
                  <td style={{ padding: '12px 16px', color: '#cbd5e1' }}>{c}</td>
                  <td style={{ padding: '12px 16px', color: '#cbd5e1' }}>{a}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ borderTop: '1px solid #1e2a45', background: '#080d1a' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', padding: '22px 20px', fontSize: 11, color: '#64748b', lineHeight: 1.8 }}>
          <b style={{ color: '#a7f3d0' }}>SIGAP 2029 — DPW Partai Persatuan Pembangunan Jawa Timur</b><br />
          Akses terbatas untuk pengurus &amp; tim berwenang. Seluruh aktivitas dicatat (audit). Penyalahgunaan data adalah pelanggaran disiplin partai &amp; peraturan perundang-undangan.<br />
          DPT 2029 = ESTIMASI sampai KPU menerbitkan; PKPU No. 3/2022 · No. 15/2023 · No. 18/2023.
        </div>
      </footer>
    </div>
  );
}
