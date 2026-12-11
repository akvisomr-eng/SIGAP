// KunjunganForm — form "Kunjungan Rumah" dinamis per keperluan (Relawan).
// Tiap keperluan punya kolom sendiri (nama/alamat/dst untuk kunjungan individu door-to-door).
// Data tetap TERENKRIPSI (AES-256-GCM) di HP — tidak keluar perangkat tanpa izin.
import React, { useEffect, useState } from 'react';
import { notify, downloadCSV } from './ui.jsx';
import { getGps } from '../lib/portal.js';
import { encryptJson, decryptJson } from '../lib/cryptoVault.js';
import { addProspect, findDuplicate } from '../lib/visitIntel.js';

// ---- Skema kolom per keperluan ----
export const KUNJUNGAN_SCHEMAS = {
  coklit: {
    label: 'Coklit / pendataan warga', ico: '🗳️', hint: 'Pendataan & verifikasi data pemilih per rumah (dengan koordinasi Pantarlih/PAC)',
    personField: 'namaKK',
    fields: [
      { k: 'namaKK', label: 'Nama Kepala Keluarga', placeholder: 'mis. H. Rahman Bin Sukri', type: 'text' },
      { k: 'alamat', label: 'Alamat rumah', placeholder: 'Jl. Melati No. 4, Dusun Blega Barat', span2: true },
      { k: 'jiwa', label: 'Jml. anggota keluarga', type: 'number', min: 1, placeholder: '5' },
      { k: 'dptStatus', label: 'Status pendataan', type: 'select', options: ['Belum diverifikasi', 'Sudah terdaftar DPT', 'Belum terdaftar — catat untuk Pantarlih', 'Pindah/meninggal — catat untuk pemutakhiran', 'Data beda dengan KK/KTP-el'] },
      { k: 'temuan', label: 'Temuan di rumah ini', type: 'textarea', placeholder: 'mis. 2 warga belum KTP-el, 1 KK pindah sejak 2024, KK baru menikah' },
      { k: 'tindakLanjut', label: 'Tindak lanjut', type: 'text', placeholder: 'mis. sudah diserahkan ke Pantarlih Desa / PAC' },
    ],
  },
  sosialisasi: {
    label: 'Sosialisasi program', ico: '📣', hint: 'Penyampaian program/informasi partai ke warga atau forum',
    personField: null,
    fields: [
      { k: 'namaTempat', label: 'Nama tempat / posko', placeholder: 'mis. Posko Blega Barat / Masjid Al-Ikhlas', type: 'text' },
      { k: 'alamat', label: 'Alamat tempat', placeholder: 'Dusun & patokan (mis. sebelah balai RT 02)', span2: true },
      { k: 'peserta', label: 'Jml. peserta', type: 'number', min: 1, placeholder: '25' },
      { k: 'materi', label: 'Materi / program yang dibahas', type: 'select', options: ['Program Harga Kebutuhan Rakyat', 'Beasiswa & pendidikan', 'Bantuan UMKM / ekonomi umat', 'Pendaftaran & coklit 2029', 'Pelayanan publik & aspirasi', 'Kegiatan sosial / keagamaan PAC', 'Lainnya'] },
      { k: 'tokoh', label: 'Tokoh / penggerak hadir', type: 'text', placeholder: 'mis. H. Sulaiman (ketua takmir), Kades' },
      { k: 'respons', label: 'Respons warga', type: 'select', options: ['Antusias', 'Biasa saja', 'Banyak tanya / diskusi', 'Skeptis', 'Menolak'] },
    ],
  },
  aspirasi: {
    label: 'Serap aspirasi warga', ico: '🗒️', hint: 'Mencatat usulan/keluhan warga — bahan struktur partai & wakil rakyat',
    personField: 'nama',
    fields: [
      { k: 'nama', label: 'Nama warga', placeholder: 'mis. Siti Aminah', type: 'text', required: true },
      { k: 'noHp', label: 'No. HP (opsional)', placeholder: '08…', type: 'tel' },
      { k: 'alamat', label: 'Alamat lengkap', placeholder: 'Jl. Kenanga No. 12, Dusun Blega Timur', span2: true },
      { k: 'kategori', label: 'Kategori aspirasi', type: 'select', options: ['Infrastruktur (jalan/irigasi/listrik/air)', 'Pertanian & perikanan', 'Pendidikan & beasiswa', 'Kesehatan', 'UMKM & ekonomi', 'Sosial & keagamaan', 'Kependudukan & layanan publik', 'Lainnya'] },
      { k: 'prioritas', label: 'Prioritas', type: 'select', options: ['Mendesak', 'Menengah', 'Jangka panjang'] },
      { k: 'aspirasi', label: 'Aspirasi / keluhan yang disampaikan', type: 'textarea', placeholder: 'mis. jalan dusun rusak 400 m, susah dilewati saat hujan — warga minta diperbaiki sebelum musim tanam' },
    ],
  },
  'jemput-bola': {
    label: 'Jemput bola (lansia/disabilitas)', ico: '♿', hint: 'Mendatangi langsung warga yang tidak bisa datang sendiri',
    personField: 'nama',
    fields: [
      { k: 'nama', label: 'Nama warga', placeholder: 'mis. Mbah Karjo', type: 'text', required: true },
      { k: 'umur', label: 'Usia', type: 'number', min: 0, placeholder: '78' },
      { k: 'alamat', label: 'Alamat lengkap', placeholder: 'Gg. Melati 2, Dusun Blega Barat', span2: true },
      { k: 'kondisi', label: 'Kondisi', type: 'select', options: ['Lansia mandiri', 'Lansia perlu pendampingan', 'Disabilitas fisik', 'Disabilitas netra/wicara', 'Sakit / pasien', 'Hamil / nifas butuh bantuan', 'Lainnya'] },
      { k: 'bantuan', label: 'Bantuan yang dibutuhkan', type: 'textarea', placeholder: 'mis. dibantu coklit & surat keterangan, diantar ke posko coklit, pengurusan KK/KTP' },
      { k: 'pendamping', label: 'Pendamping / kontak keluarga', type: 'text', placeholder: 'mis. anaknya: Siti (0812…)' },
    ],
  },
};
const ORDER = ['coklit', 'sosialisasi', 'aspirasi', 'jemput-bola'];
const emptyFields = () => ORDER.reduce((acc, key) => ({ ...acc, [key]: {} }), {});

export default function KunjunganForm({ profile }) {
  const [keperluan, setKeperluan] = useState('coklit');
  const [fields, setFields] = useState(emptyFields);
  const [rtRw, setRtRw] = useState('');
  const [catatan, setCatatan] = useState('');
  const [gps, setGps] = useState(null);
  const [kunjungan, setKunjungan] = useState([]);

  const persistKunjungan = async (rows) => {
    try { const env = await encryptJson(rows); localStorage.setItem('sigap_relawan_kunjungan_enc', JSON.stringify(env)); }
    catch (e) { notify('Gagal menyimpan kunjungan terenkripsi: ' + (e?.message || e), 'error'); }
  };

  // Muat dari brankas terenkripsi (migrasi plaintext lama otomatis & dihapus)
  useEffect(() => {
    (async () => {
      try {
        const raw = localStorage.getItem('sigap_relawan_kunjungan_enc');
        if (raw) { const dec = await decryptJson(JSON.parse(raw)); setKunjungan(Array.isArray(dec) ? dec : []); return; }
        const legacy = (() => { try { return JSON.parse(localStorage.getItem('sigap_relawan_kunjungan') || '[]'); } catch { return []; } })();
        try { localStorage.removeItem('sigap_relawan_kunjungan'); } catch { /* sudah bersih */ }
        if (Array.isArray(legacy) && legacy.length) { setKunjungan(legacy); await persistKunjungan(legacy); }
      } catch { setKunjungan([]); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const schema = KUNJUNGAN_SCHEMAS[keperluan];
  const f = fields[keperluan];
  const setF = (k, v) => setFields((prev) => ({ ...prev, [keperluan]: { ...prev[keperluan], [k]: v } }));
  const ambilGps = async () => { const g = await getGps(); if (g) { setGps(g); notify(`GPS terkunci (±${g.acc} m)`); } else notify('GPS tidak tersedia/ditolak', 'warn'); };

  const simpan = (e) => {
    e.preventDefault();
    if (!rtRw.trim()) { notify('Isi RT/RW atau titik lokasi', 'error'); return; }
    // Validasi kolom wajib skema (mis. nama warga untuk aspirasi/jemput bola)
    const missing = (schema.fields || []).filter((fd) => fd.required && !String(f[fd.k] || '').trim());
    if (missing.length) { notify(`Isi kolom wajib: ${missing.map((m) => m.label).join(', ')}`, 'error'); return; }
    const clean = Object.fromEntries(Object.entries(f).filter(([, v]) => String(v ?? '').trim() !== ''));
    const entry = { id: Date.now(), rtRw: rtRw.trim(), keperluan, ...clean, gps, catatan: catatan.trim(), created_at: new Date().toISOString() };
    const next = [entry, ...kunjungan];
    setKunjungan(next); persistKunjungan(next);
    setFields((prev) => ({ ...prev, [keperluan]: {} })); setRtRw(''); setCatatan(''); setGps(null);
    notify('Kunjungan tercatat — laporkan rekap ke PAC Anda');
  };

  const namaTampil = (k) => k.nama || k.namaKK || k.namaTempat || k.tokoh || null;
  const jadikanProspek = (k) => {
    const nama = namaTampil(k);
    if (!nama) { notify('Kunjungan ini tidak punya nama orang — isi kolom nama dulu', 'warn'); return; }
    const draft = {
      full_name: nama, phone: k.noHp || '', dusun: k.alamat || k.rtRw || '', rt: '', rw: '',
      regencyId: Number(profile?.regencyId) || 3526, kecamatan: profile?.wilayah || '',
      audience_type: k.keperluan === 'coklit' ? 'simpatisan' : 'simpatisan',
      isu: k.aspirasi || (k.kategori ? `Aspirasi: ${k.kategori}` : (k.temuan || k.bantuan || k.materi || '')),
      stance: 'netral', influence: 2, consent: false, created_by_name: profile?.nama || 'Relawan',
    };
    const dup = findDuplicate(draft);
    if (dup) { notify(`Kartu serupa sudah ada: ${dup.full_name} — tidak dibuat duplikat`, 'warn'); return; }
    addProspect(draft);
    notify('Tersimpan sebagai kartu PROSPEK — buka tab Rekrut untuk lanjut follow-up');
  };
  const hapus = (id) => { const next = kunjungan.filter((x) => x.id !== id); setKunjungan(next); persistKunjungan(next); };
  const personName = (k) => k.nama || k.namaKK || null;
  const counts = ORDER.map((key) => [key, kunjungan.filter((k) => k.keperluan === key).length]);

  return (
    <>
      <form className="rel-card" onSubmit={simpan}>
        <div className="rel-card-title">🏘️ Kunjungan Rumah / Bantu Coklit</div>

        <label className="rel-field"><span>RT/RW atau titik lokasi</span><input value={rtRw} onChange={(e) => setRtRw(e.target.value)} placeholder="mis. RT 02/RW 03, Dusun Blega Barat" required /></label>

        <label className="rel-field"><span>Keperluan</span>
          <select value={keperluan} onChange={(e) => setKeperluan(e.target.value)}>
            {ORDER.map((key) => <option key={key} value={key}>{KUNJUNGAN_SCHEMAS[key].ico} {KUNJUNGAN_SCHEMAS[key].label}</option>)}
          </select>
        </label>
        <p className="rel-hint" style={{ margin: '0 0 4px' }}>{schema.ico} <b>{schema.label}</b> — {schema.hint}</p>

        {/* Kolom dinamis sesuai keperluan */}
        <div className="rel-grid2">
          {schema.fields.map((fd) => (
            <label key={fd.k} className="rel-field" style={fd.span2 || fd.type === 'textarea' ? { gridColumn: '1 / -1' } : undefined}>
              <span>{fd.label}{fd.required ? ' *' : ''}</span>
              {fd.type === 'select'
                ? <select value={f[fd.k] || fd.options[0]} onChange={(e) => setF(fd.k, e.target.value)}>{fd.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
                : fd.type === 'textarea'
                  ? <textarea rows="2" value={f[fd.k] || ''} onChange={(e) => setF(fd.k, e.target.value)} placeholder={fd.placeholder || ''} />
                  : <input type={fd.type || 'text'} min={fd.min} inputMode={fd.type === 'number' ? 'numeric' : fd.type === 'tel' ? 'tel' : undefined} value={f[fd.k] || ''} onChange={(e) => setF(fd.k, e.target.value)} placeholder={fd.placeholder || ''} />}
            </label>
          ))}
        </div>

        <label className="rel-field"><span>Catatan tambahan (umum)</span><textarea rows="2" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="mis. jam kunjungan, sikap warga, hal khusus lainnya" /></label>
        <div className="rel-grid2">
          <button type="button" className="rel-photo-btn" onClick={ambilGps}>📍 {gps ? `GPS ✓ (±${gps.acc}m)` : 'Kunci GPS (opsional)'}</button>
        </div>
        <button className="rel-save-btn" type="submit">💾 Simpan Kunjungan</button>
        <p className="rel-hint">Data tersimpan <b>TERENKRIPSI (AES-256-GCM) di HP ini</b>. Rekap kunjungan tunjukkan ke PAC setempat saat pertemuan — jangan sebar data warga ke grup umum. Kolom nama/alamat khusus keperluan <b>aspirasi &amp; jemput bola</b> (dan nama KK pada coklit) — untuk kartu prospek individu lengkap, gunakan tab <b>🧭 Rekrut</b>.</p>
      </form>

      {/* Rekap + ekspor */}
      <div className="rel-card">
        <div className="rel-card-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span>📊 Rekap Anda ({kunjungan.length} total)</span>
          {kunjungan.length > 0 && <button className="rel-photo-btn" style={{ width: 'auto', padding: '6px 12px' }} onClick={() => downloadCSV('kunjungan_relawan.csv', kunjungan)}>⬇ CSV</button>}
        </div>
        <div className="rel-grid2" style={{ textAlign: 'center' }}>
          {counts.map(([key, n]) => <div key={key}><b style={{ fontSize: 20 }}>{n}</b><small style={{ display: 'block', color: '#7fd6a4' }}>{KUNJUNGAN_SCHEMAS[key].ico} {KUNJUNGAN_SCHEMAS[key].label}</small></div>)}
        </div>
      </div>

      {/* Daftar terakhir */}
      {kunjungan.slice(0, 15).map((k) => {
        const sch = KUNJUNGAN_SCHEMAS[k.keperluan];
        const fieldsToShow = sch ? sch.fields.filter((fd) => k[fd.k] != null && String(k[fd.k]).trim() !== '') : [];
        return (
          <div key={k.id} className="rel-queue-item">
            <div className="rel-queue-head"><b>{sch?.ico} {namaTampil(k) || k.rtRw}</b><span className="rel-status ok">{(sch?.label || k.keperluan).toUpperCase()}</span></div>
            <div className="rel-queue-body">
              <div><small className="mut">📍 {k.rtRw}{k.gps ? ` • GPS ${k.gps.lat},${k.gps.lng}` : ''}</small></div>
              {fieldsToShow.map((fd) => <div key={fd.k}><small><b>{fd.label}:</b> {String(k[fd.k])}</small></div>)}
              {k.catatan && <div><small><b>Catatan:</b> {k.catatan}</small></div>}
            </div>
            <div className="rel-queue-foot">
              <small>{new Date(k.created_at).toLocaleString('id-ID')}</small>
              <span style={{ display: 'inline-flex', gap: 6 }}>
                {personName(k) && <button className="rel-delete" style={{ color: '#c4b5fd', borderColor: '#4c1d95' }} onClick={() => jadikanProspek(k)}>🧭 Jadikan prospek</button>}
                <button className="rel-delete" onClick={() => hapus(k.id)}>Hapus</button>
              </span>
            </div>
          </div>
        );
      })}
      {kunjungan.length === 0 && <div className="rel-card"><p className="rel-hint">Belum ada kunjungan tercatat. Isi form di atas — kolom menyesuaikan keperluan yang Anda pilih.</p></div>}
    </>
  );
}
