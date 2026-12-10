import React, { useEffect, useMemo, useState } from 'react';
import { Kpi, Table, Modal, Field, downloadCSV, notify } from '../components/ui.jsx';
import { demoMode } from '../lib/supabase.js';
import { CAMPAIGN_CATEGORIES, DEFAULT_TEMPLATES, SEGMENTS, applyTemplate, waLink, smsLink, mailtoLink, xShareLink, fbShareLink, PAID_PROVIDERS, sendViaPaidProvider } from '../lib/campaign.js';
import { AUDIENCE } from '../lib/demoData.js';

const LS_TPL = 'sigap_campaign_templates';
const LS_AUD = 'sigap_audience';
const LS_REL = 'sigap_relawan';
const LS_GW = 'sigap_gateway_config';
const LS_SENT = 'sigap_sent_log';
const load = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || fallback; } catch { return fallback; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export default function Kampanye() {
  const [tab, setTab] = useState('kirim');
  const [templates, setTemplates] = useState(() => load(LS_TPL, DEFAULT_TEMPLATES));
  const [audience, setAudience] = useState(() => load(LS_AUD, AUDIENCE));
  const [relawan, setRelawan] = useState(() => load(LS_REL, []));
  const [sentCount, setSentCount] = useState(() => load(LS_SENT, { total: 0 }).total || 0);
  const [vars, setVars] = useState({ nama: 'Bapak/Ibu', daerah: 'Blega', perayaan: 'Idul Fitri', ucapan: 'mohon maaf lahir dan batin', tanggal: '15 Februari 2027' });
  const [catFilter, setCatFilter] = useState('Semua');
  const [segFilter, setSegFilter] = useState('Semua');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const [tplForm, setTplForm] = useState({ category: CAMPAIGN_CATEGORIES[0], text: '' });
  const [confirmDel, setConfirmDel] = useState(null);
  const [audForm, setAudForm] = useState({ nama: '', phone: '', email: '', desa: '', dapil: '', segmen: SEGMENTS[0], consent: true });
  const [editAud, setEditAud] = useState(null);
  const [impAud, setImpAud] = useState('');
  const [relForm, setRelForm] = useState({ nama: '', phone: '', desa: '', peran: 'Relawan' });
  const [gw, setGw] = useState(() => load(LS_GW, { provider: 'fonnte', url: '', token: '', phone_id: '' }));
  const [gwMsg, setGwMsg] = useState('');
  const [calDone, setCalDone] = useState(() => load('sigap_kalender_done', {}));

  useEffect(() => { save(LS_TPL, templates); }, [templates]);
  useEffect(() => { save(LS_AUD, audience); }, [audience]);
  useEffect(() => { save(LS_REL, relawan); }, [relawan]);
  useEffect(() => { save(LS_GW, gw); }, [gw]);
  useEffect(() => { save('sigap_kalender_done', calDone); }, [calDone]);

  const filteredTemplates = templates.filter((t) => (catFilter === 'Semua' || t.category === catFilter));
  const filteredAudience = audience.filter((a) => (segFilter === 'Semua' || a.segmen === segFilter) && (!q || `${a.nama} ${a.desa} ${a.dapil} ${a.phone}`.toLowerCase().includes(q.toLowerCase())));
  const bumpSent = () => { const n = sentCount + 1; setSentCount(n); save(LS_SENT, { total: n }); };
  const copy = (text) => { navigator.clipboard?.writeText(text); notify('Pesan tersalin ke clipboard'); };
  const openAud = (a) => {
    if (a === 'new') { setAudForm({ nama: '', phone: '', email: '', desa: '', dapil: '', segmen: SEGMENTS[0], consent: true }); setEditAud('new'); return; }
    setAudForm({ nama: a.nama, phone: a.phone, email: a.email || '', desa: a.desa, dapil: a.dapil, segmen: a.segmen, consent: a.consent });
    setEditAud(a);
  };

  const [currentTplId, setCurrentTplId] = useState(DEFAULT_TEMPLATES[0].id);
  const currentTpl = templates.find((t) => t.id === currentTplId) || templates[0];
  const previewMsg = applyTemplate(currentTpl?.text || '', vars);

  const saveTpl = () => {
    if (!tplForm.text.trim()) return;
    if (editing === 'new') { setTemplates([{ id: 'u' + Date.now(), ...tplForm }, ...templates]); notify('Template ditambahkan'); }
    else if (editing) { setTemplates(templates.map((t) => (t.id === editing.id ? { ...t, ...tplForm } : t))); notify('Template diperbarui'); }
    setEditing(null);
  };

  const importAudience = () => {
    const lines = impAud.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let ok = 0;
    const added = [];
    for (const line of lines) {
      const [nama, phone, desa, dapil, segmen] = line.split(/[,;\t]/).map((s) => (s || '').trim());
      if (!nama || !phone) continue;
      added.push({ id: Date.now() + Math.random(), nama, phone, email: '', desa: desa || '—', dapil: dapil || '—', segmen: SEGMENTS.includes(segmen) ? segmen : 'Umum', consent: true, respons: '—' });
      ok++;
    }
    if (added.length) { setAudience([...added, ...audience]); setImpAud(''); }
    notify(`${ok} kontak terimpor (consent dianggap true — verifikasi!)`, ok ? 'ok' : 'warn');
  };

  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i);
    const tpl = templates[i % Math.max(1, templates.length)];
    const channels = ['WhatsApp', 'Instagram', 'Email', 'WhatsApp', 'Facebook', 'WhatsApp', 'TikTok/Reels'];
    return { i, date: d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' }), tema: tpl?.category, pesan: tpl?.text, kanal: channels[d.getDay() % channels.length], key: d.toDateString() };
  });

  return (
    <>
      <div className="alert info"><b>Kampanye &amp; Audiens PPP Jatim</b> — jalur <b>GRATIS</b> (wa.me / sms: / mailto: / share medsos / copy) dan struktur <b>siap gateway berbayar</b> (Fonnte, WhatsApp Cloud API/Meta, Twilio) — aktif bila kredensial diisi (belum diperlukan sekarang). Etika: hanya kontak opt-in, personalisasi, jam 06–08 / 18–20 WIB, sertakan opsi berhenti.</div>

      <div className="kpis">
        <Kpi label="Kontak audiens (opt-in)" value={audience.filter((a) => a.consent).length} sub="dari total terdaftar" tone="blue" />
        <Kpi label="Template aktif" value={templates.length} sub="editable + bisa ditambah" tone="gold" />
        <Kpi label="Klik kirim (perkiraan)" value={sentCount} sub="tersimpan di browser ini" />
        <Kpi label="Gateway berbayar" value="NONAKTIF" sub="Rp 0 — aktif saat siap" tone="red" />
      </div>

      <div className="tabs">
        {[['kirim', '✍️ Template & Kirim'], ['audiens', '👥 Audiens & Segmen'], ['kalender', '🗓️ Kalender Konten 30 Hari'], ['relawan', '🙋 Relawan & Saksi'], ['gateway', '🔌 Gateway Berbayar (opsional)']].map(([k, l]) => (
          <button key={k} className={'tab' + (tab === k ? ' active' : '')} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'kirim' && (
        <div className="grid2">
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, border: 0, padding: 0 }}>Pustaka template</h2>
              <button className="btn small" onClick={() => { setEditing('new'); setTplForm({ category: CAMPAIGN_CATEGORIES[0], text: '' }); }}>+ Template</button>
            </div>
            <div className="tabs" style={{ marginTop: 10, marginBottom: 8 }}>
              <button className={'tab' + (catFilter === 'Semua' ? ' active' : '')} onClick={() => setCatFilter('Semua')}>Semua</button>
              {CAMPAIGN_CATEGORIES.map((c) => <button key={c} className={'tab' + (catFilter === c ? ' active' : '')} onClick={() => setCatFilter(c)}>{c}</button>)}
            </div>
            {filteredTemplates.map((t) => (
              <div key={t.id} className="agent-card" style={{ marginBottom: 8, borderColor: currentTplId === t.id ? 'var(--accent)' : 'var(--line)' }}>
                <div className="agent-head"><b className="small">{t.category}</b><button className="btn secondary small" onClick={() => setCurrentTplId(t.id)}>{currentTplId === t.id ? '✓ Dipilih' : 'Pilih'}</button></div>
                <p className="small" style={{ margin: '6px 0' }}>{applyTemplate(t.text, vars)}</p>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn secondary small" onClick={() => { setEditing(t); setTplForm({ category: t.category, text: t.text }); }}>Edit</button>
                  <button className="btn danger small" onClick={() => setConfirmDel(t)}>Hapus</button>
                  <button className="btn secondary small" onClick={() => copy(applyTemplate(t.text, vars))}>Copy</button>
                </div>
              </div>
            ))}
          </div>

          <div>
            <div className="panel">
              <h2>Personalisasi & pratinjau</h2>
              <div className="form-grid">
                {[['nama', 'Nama penerima (sampel)'], ['daerah', 'Daerah/desa'], ['perayaan', 'Nama perayaan'], ['ucapan', 'Ucapan'], ['tanggal', 'Tanggal (pelatihan/HM)']].map(([k, l]) => (
                  <Field key={k} label={l}><input value={vars[k]} onChange={(e) => setVars({ ...vars, [k]: e.target.value })} /></Field>
                ))}
              </div>
              <div className="agent-card" style={{ marginTop: 10, borderColor: 'var(--accent)' }}><div className="who mut small" style={{ marginBottom: 4 }}>PRATINJAU PESAN</div><div className="small">{previewMsg}</div></div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                <a className="btn small" href={waLink('6281234567890', previewMsg)} target="_blank" rel="noreferrer" onClick={bumpSent}>WhatsApp</a>
                <a className="btn small" href={smsLink('+6281234567890', previewMsg)} onClick={bumpSent}>SMS</a>
                <a className="btn small" href={mailtoLink('', 'DPW PPP Jawa Timur', previewMsg)} onClick={bumpSent}>Email</a>
                <a className="btn secondary small" href={xShareLink(previewMsg)} target="_blank" rel="noreferrer">X</a>
                <a className="btn secondary small" href={fbShareLink('https://ppp.or.id')} target="_blank" rel="noreferrer">Facebook</a>
                <button className="btn secondary small" onClick={() => copy(previewMsg)}>Copy caption</button>
              </div>
            </div>

            <div className="panel">
              <h2>Kirim per kontak (segmen: {segFilter === 'Semua' ? 'semua' : segFilter})</h2>
              <select style={{ marginBottom: 8 }} value={segFilter} onChange={(e) => setSegFilter(e.target.value)}>
                <option value="Semua">Semua segmen</option>
                {SEGMENTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                {filteredAudience.filter((a) => a.consent).map((a) => {
                  const m = applyTemplate(currentTpl.text, { ...vars, nama: a.nama.split(' ')[0], daerah: a.desa });
                  return (
                    <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
                      <div style={{ flex: 1 }}><b className="small">{a.nama}</b><div className="mut small">{a.desa} • {a.dapil} • {a.segmen}</div></div>
                      <a className="btn small" href={waLink(a.phone, m)} target="_blank" rel="noreferrer" onClick={bumpSent} title="WhatsApp">WA</a>
                      <a className="btn small" href={smsLink(a.phone, m)} onClick={bumpSent} title="SMS">SMS</a>
                      {a.email && <a className="btn small" href={mailtoLink(a.email, 'DPW PPP Jawa Timur', m)} onClick={bumpSent} title="Email">@</a>}
                    </div>
                  );
                })}
                {filteredAudience.filter((a) => a.consent).length === 0 && <p className="mut small">Tidak ada kontak opt-in pada segmen ini.</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'audiens' && (
        <>
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div><h2 style={{ margin: 0, border: 0, padding: 0 }}>Audiens & segmen</h2><p className="mut small">{audience.length} kontak • {audience.filter((a) => a.consent).length} opt-in • hanya opt-in yang dikirimi pesan</p></div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn small" onClick={() => openAud('new')}>+ Kontak</button>
                <button className="btn secondary small" onClick={() => downloadCSV('audiens_ppp.csv', audience)}>⬇ CSV</button>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, margin: '10px 0', flexWrap: 'wrap' }}>
              <input style={{ maxWidth: 260 }} placeholder="Cari nama/desa/dapil/telp…" value={q} onChange={(e) => setQ(e.target.value)} />
              <select style={{ maxWidth: 200 }} value={segFilter} onChange={(e) => setSegFilter(e.target.value)}><option value="Semua">Semua segmen</option>{SEGMENTS.map((s) => <option key={s} value={s}>{s}</option>)}</select>
            </div>
            <Table>
              <thead><tr><th>Nama</th><th>Telepon</th><th>Desa</th><th>Dapil</th><th>Segmen</th><th>Opt-in</th><th>Respons</th><th>Aksi</th></tr></thead>
              <tbody>
                {filteredAudience.map((a) => (
                  <tr key={a.id}><td><b>{a.nama}</b></td><td>{a.phone}</td><td>{a.desa}</td><td>{a.dapil}</td><td>{a.segmen}</td><td>{a.consent ? '✅' : '⛔'}</td><td>{a.respons}</td>
                    <td style={{ whiteSpace: 'nowrap' }}><button className="btn secondary small" onClick={() => openAud(a)}>Edit</button>{' '}<button className="btn danger small" onClick={() => setAudience(audience.filter((x) => x.id !== a.id))}>Hapus</button></td></tr>
                ))}
              </tbody>
            </Table>
          </div>
          <div className="panel">
            <h2>Impor kontak (CSV paste)</h2>
            <p className="mut small">Satu baris: <code>nama,telepon,desa,dapil,segmen</code>. Contoh: <code>H. Fulan,+62812xxxx,Blega,BK4,UMKM &amp; pedagang</code>.</p>
            <textarea rows="4" style={{ width: '100%', fontFamily: 'monospace' }} value={impAud} onChange={(e) => setImpAud(e.target.value)} placeholder={'H. Fulan,+6281234567890,Blega,BK4,UMKM & pedagang\nNy. Fulanah,+6281234567891,Kadur,PM4,Ibu rumah tangga'} />
            <button className="btn" style={{ marginTop: 8 }} onClick={importAudience}>Impor Kontak</button>
          </div>
        </>
      )}

      {tab === 'kalender' && (
        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div><h2 style={{ margin: 0, border: 0, padding: 0 }}>Kalender konten 30 hari ke depan</h2><p className="mut small">Rotasi otomatis template Anda • centang yang sudah tayang • ideal 06–08 / 18–20 WIB</p></div>
            <button className="btn secondary small" onClick={() => downloadCSV('kalender_konten.csv', days.map((d) => ({ hari: d.i + 1, tanggal: d.date, tema: d.tema, kanal: d.kanal, pesan: d.pesan })))}>⬇ CSV</button>
          </div>
          <Table>
            <thead><tr><th>#</th><th>Tanggal</th><th>Tema</th><th>Kanal</th><th>Contoh pesan (personalisasi dulu)</th><th>Tayang</th></tr></thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.key}>
                  <td>{d.i + 1}</td><td>{d.date}</td><td>{d.tema}</td><td>{d.kanal}</td>
                  <td className="small" style={{ maxWidth: 420 }}>{d.pesan}</td>
                  <td><input type="checkbox" checked={!!calDone[d.key]} onChange={() => setCalDone({ ...calDone, [d.key]: !calDone[d.key] })} /></td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}

      {tab === 'relawan' && (
        <div className="grid2">
          <div className="panel">
            <h2>Formulir bergabung (relawan / saksi / kader)</h2>
            <p className="mut small">Tunjukkan form ini ke warga di posko/acara. Data tersimpan di perangkat ini (mode demo) — saat live terhubung tabel kader.</p>
            <form className="form-grid" onSubmit={(e) => { e.preventDefault(); if (!relForm.nama.trim()) return; setRelawan([{ id: Date.now(), ...relForm, ts: new Date().toISOString() }, ...relawan]); setRelForm({ nama: '', phone: '', desa: '', peran: 'Relawan' }); notify('Selamat datang, ' + relForm.nama.split(' ')[0] + '!'); }}>
              <Field label="Nama lengkap"><input value={relForm.nama} onChange={(e) => setRelForm({ ...relForm, nama: e.target.value })} required /></Field>
              <Field label="Telepon/WA"><input value={relForm.phone} onChange={(e) => setRelForm({ ...relForm, phone: e.target.value })} placeholder="08…" /></Field>
              <Field label="Desa/Kab"><input value={relForm.desa} onChange={(e) => setRelForm({ ...relForm, desa: e.target.value })} /></Field>
              <Field label="Peran"><select value={relForm.peran} onChange={(e) => setRelForm({ ...relForm, peran: e.target.value })}>{['Relawan', 'Saksi TPS', 'Saksi Cadangan', 'Kader PAC', 'Relawan Digital'].map((p) => <option key={p}>{p}</option>)}</select></Field>
              <div><label>&nbsp;</label><button className="btn" type="submit">Daftar</button></div>
            </form>
          </div>
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2 style={{ margin: 0, border: 0, padding: 0 }}>Pendaftar ({relawan.length})</h2><button className="btn secondary small" onClick={() => downloadCSV('relawan_baru.csv', relawan)}>⬇ CSV</button></div>
            <Table><thead><tr><th>Nama</th><th>Telepon</th><th>Desa</th><th>Peran</th><th></th></tr></thead>
              <tbody>{relawan.map((r) => <tr key={r.id}><td><b>{r.nama}</b></td><td>{r.phone}</td><td>{r.desa}</td><td>{r.peran}</td><td><button className="btn danger small" onClick={() => setRelawan(relawan.filter((x) => x.id !== r.id))}>Hapus</button></td></tr>)}
              {relawan.length === 0 && <tr><td colSpan="5" className="mut">Belum ada pendaftar.</td></tr>}</tbody>
            </Table>
          </div>
        </div>
      )}

      {tab === 'gateway' && (
        <div className="panel">
          <h2>Gateway berbayar (opsional — Rp 0 dipertahankan dulu)</h2>
          <div className="alert" style={{ marginBottom: 10 }}>⚠️ Kirim otomatis massal butuh gateway + kepatuhan (UU PDP, anti-spam, consent terdokumentasi). <b>Tidak diaktifkan sekarang.</b> Struktur di bawah sudah disiapkan — saat siap bayar, isi kredensial dan provider langsung jalan tanpa ubah kode lain.</div>
          <Table>
            <thead><tr><th>Provider</th><th>Dokumentasi</th><th>Env/kredensial</th><th>Catatan</th></tr></thead>
            <tbody>{PAID_PROVIDERS.map((p) => <tr key={p.id}><td><b>{p.name}</b></td><td className="small">{p.docs}</td><td className="small"><code>{p.env}</code></td><td className="small">{p.note}</td></tr>)}</tbody>
          </Table>
          <div className="form-grid" style={{ marginTop: 12 }}>
            <Field label="Provider dipilih"><select value={gw.provider} onChange={(e) => setGw({ ...gw, provider: e.target.value })}>{PAID_PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
            <Field label="URL endpoint (custom/opsional)"><input value={gw.url} onChange={(e) => setGw({ ...gw, url: e.target.value })} placeholder="https://api.fonnte.com/send" /></Field>
            <Field label="API token / key"><input type="password" value={gw.token} onChange={(e) => setGw({ ...gw, token: e.target.value })} placeholder="tempel token di sini" /></Field>
            <Field label="Phone number ID (WA Cloud API)"><input value={gw.phone_id} onChange={(e) => setGw({ ...gw, phone_id: e.target.value })} placeholder="opsional" /></Field>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button className="btn secondary" onClick={async () => { setGwMsg('Mengirim test…'); try { await sendViaPaidProvider(gw.provider, { to: '6281234567890', message: 'Tes dari SIGAP Kampanye (jangan dibalas).' }, gw); setGwMsg('✅ Test terkirim.'); } catch (e) { setGwMsg('⛔ ' + e.message); } }}>Kirim test (akan gagal bila belum diisi/dibayar)</button>
            <button className="btn danger" onClick={() => setGw({ provider: 'fonnte', url: '', token: '', phone_id: '' })}>Hapus kredensial</button>
          </div>
          {gwMsg && <p className="small" style={{ marginTop: 8 }}>{gwMsg}</p>}
          <p className="mut small" style={{ marginTop: 8 }}>Kredensial tersimpan hanya di browser ini (localStorage), tidak dikirim ke mana pun selain gateway yang Anda pilih. Untuk produksi, pindah ke environment server/Supabase Edge Function.</p>
        </div>
      )}

      {editing && (
        <Modal title={editing === 'new' ? 'Template baru' : 'Edit template'} onClose={() => setEditing(null)}
          footer={<><button className="btn secondary" onClick={() => setEditing(null)}>Batal</button><button className="btn" onClick={saveTpl}>Simpan</button></>}>
          <Field label="Kategori"><select value={tplForm.category} onChange={(e) => setTplForm({ ...tplForm, category: e.target.value })}>{CAMPAIGN_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Isi pesan (variabel: {nama} {daerah} {perayaan} {ucapan} {tanggal})"><textarea rows="5" value={tplForm.text} onChange={(e) => setTplForm({ ...tplForm, text: e.target.value })} placeholder="Assalamu’alaikum {nama}…" /></Field>
        </Modal>
      )}
      {confirmDel && (
        <Modal title="Hapus template?" onClose={() => setConfirmDel(null)}
          footer={<><button className="btn secondary" onClick={() => setConfirmDel(null)}>Batal</button><button className="btn danger" onClick={() => { setTemplates(templates.filter((x) => x.id !== confirmDel.id)); setConfirmDel(null); notify('Template dihapus', 'warn'); }}>Hapus</button></>}>
          <p>Hapus template <b>{confirmDel.category}</b>?</p>
        </Modal>
      )}
      {editAud && (
        <Modal title={editAud === 'new' ? 'Kontak baru' : 'Edit kontak'} onClose={() => setEditAud(null)} wide
          footer={<><button className="btn secondary" onClick={() => setEditAud(null)}>Batal</button><button className="btn" onClick={() => {
            if (editAud === 'new') { if (!audForm.nama.trim() || !audForm.phone.trim()) { notify('Nama & telepon wajib', 'error'); return; } setAudience([{ id: Date.now(), respons: '—', ...audForm }, ...audience]); }
            else setAudience(audience.map((x) => (x.id === editAud.id ? { ...x, ...audForm } : x)));
            setEditAud(null); notify('Kontak tersimpan');
          }}>Simpan</button></>}>
          <div className="form-grid">
            <Field label="Nama"><input value={audForm.nama} onChange={(e) => setAudForm({ ...audForm, nama: e.target.value })} /></Field>
            <Field label="Telepon/WA"><input value={audForm.phone} onChange={(e) => setAudForm({ ...audForm, phone: e.target.value })} placeholder="+62…" /></Field>
            <Field label="Email"><input value={audForm.email} onChange={(e) => setAudForm({ ...audForm, email: e.target.value })} /></Field>
            <Field label="Desa"><input value={audForm.desa} onChange={(e) => setAudForm({ ...audForm, desa: e.target.value })} /></Field>
            <Field label="Dapil"><input value={audForm.dapil} onChange={(e) => setAudForm({ ...audForm, dapil: e.target.value })} placeholder="mis. BK4" /></Field>
            <Field label="Segmen"><select value={audForm.segmen} onChange={(e) => setAudForm({ ...audForm, segmen: e.target.value })}>{SEGMENTS.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Opt-in (setuju dikirimi)"><select value={audForm.consent ? 'ya' : 'tidak'} onChange={(e) => setAudForm({ ...audForm, consent: e.target.value === 'ya' })}><option value="ya">Ya</option><option value="tidak">Tidak</option></select></Field>
          </div>
        </Modal>
      )}
    </>
  );
}
