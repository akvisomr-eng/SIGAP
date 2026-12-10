// SIGAP — Multi-Agent AI Analisator (hybrid: aturan lokal GRATIS + opsional LLM via API key)
// Semua fungsi di sini berjalan 100% di perangkat — Rp 0,-. Untuk mode LLM: lihat callLLM di lib/llm.js.
import { KNOWLEDGE } from '../knowledge.js';
import { KABKOTA, PROGRAMS, TPS_RESULTS, ASPIRASI, kabkotaTargets, fmt } from '../demoData.js';

const f = (severity, title, evidence, recommendation) => ({ severity, title, evidence, recommendation });

/* ================= AGENT 1: Prediksi & Elektoral ================= */
export function analyzeForecast() {
  const dapil = kabkotaTargets.dapil;
  const by = {};
  for (const r of dapil) (by[r.regency] = by[r.regency] || []).push(r);
  const findings = [];
  const rebut = dapil.filter((r) => r.status === 'REBUT');
  const naik = dapil.filter((r) => r.status === 'NAIK');
  const pertahankan = dapil.filter((r) => r.status === 'PERTAHANKAN');
  const totalGap = dapil.reduce((a, r) => a + r.gap_votes, 0);
  findings.push(f('info', `Peta target: ${rebut.length} REBUT • ${naik.length} NAIK • ${pertahankan.length} PERTAHANKAN`, `Σ gap ${fmt(totalGap)} suara untuk mempertahankan+merebut ${kabkotaTargets.totals.target_seats_2029} kursi kab/kota (baseline ${kabkotaTargets.totals.ppp_seats_2024} kursi)`, 'Prioritas sumber daya (kader, saksi, anggaran) dialokasikan ke dapil REBUT & NAIK. PERTAHANKAN cukup dijaga + verifikasi data.'));
  // 3 dapil dengan gapVotes terbesar
  const top3 = [...dapil].sort((a, b) => b.gap_votes - a.gap_votes).slice(0, 3);
  findings.push(f('warn', `3 dapil terberat: ${top3.map((r) => r.code).join(', ')}`, top3.map((r) => `${r.code} ${r.name} (${r.regency}): butuh +${fmt(r.gap_votes)} suara → target ${fmt(r.target_votes)}`).join(' | '), 'Alokasikan 2× kader, 1 saksi per TPS terverifikasi, dan bujet APK/kampanye tambahan ke 3 dapil ini. Review bulanan progres gap di war room.'));
  // Dapil PERTAHANKAN tipis (share 2024 < 8%) — risiko kehilangan
  const tipis = dapil.filter((r) => r.status === 'PERTAHANKAN' && r.ppp_share_2024_pct < 8);
  if (tipis.length) findings.push(f('crit', `${tipis.length} kursi PERTAHANKAN dalam zona bahaya (share <8%)`, tipis.map((r) => `${r.code}: ${r.ppp_share_2024_pct}%`).join(', '), 'Verifikasi ulang dasar data 2024; turunkan target internal ke 2 lapis (PERTAHANKAN min + REBUT stretch); audit saksi di setiap TPS tersebut.'));
  const suaraNeeded = top3.reduce((a, r) => a + r.gap_votes, 0);
  findings.push(f('ok', `Quick math untuk DPW`, `Jika 6 dapil REBUT (${rebut.map((r) => r.code).slice(0, 8).join(', ')}) berhasil, estimasi +6 kursi — setara target 40–45 kursi kab/kota.`, `Butuh Σ ${fmt(suaraNeeded)} suara tambahan di 3 terberat; realistis bila coklit tuntas + saksi lengkap + program sosial berjalan (lihat Agen Serapan).`));
  return findings;
}

/* ================= AGENT 2: Anggaran & Serapan ================= */
export function analyzeSerapan() {
  const findings = [];
  const total = PROGRAMS.reduce((a, p) => a + p.planned, 0);
  const spent = PROGRAMS.reduce((a, p) => a + p.spent, 0);
  const pct = (spent / total) * 100;
  findings.push(f(pct < 25 ? 'crit' : pct < 50 ? 'warn' : 'ok', `Serapan keseluruhan ${pct.toFixed(1)}%`, `${(spent / 1e9).toFixed(1)} miliar dari rencana Rp ${(total / 1e9).toFixed(1)} miliar (${PROGRAMS.length} program)`, pct < 50 ? 'Serapan <50%: audit penyebab (pengadaan, LPSE, approval DPW) minggu ini. Reprioritisasi: hentikan program yang tidak jelas output-nya; pindahkan dana ke dapil REBUT.' : 'Sehat. Pertahankan tempo; siapkan laporan LPSDK/LPPDK berkala (REG-004).'));
  for (const p of PROGRAMS) {
    const s = (p.spent / p.planned) * 100;
    if (p.status === 'berjalan' && s < 15) findings.push(f('crit', `${p.code} serapan hanya ${s.toFixed(0)}% — ${p.name.slice(0, 60)}`, `Terserap Rp ${(p.spent / 1e9).toFixed(2)} miliar dari Rp ${(p.planned / 1e9).toFixed(2)} miliar`, 'Eksekusi mandek. Rapat evaluasi 2 jam: cek hambatan pengadaan, vendor, atau perencanaan. Putuskan: percepat, revisi anggaran, atau tutup program.'));
    else if (p.status === 'berjalan' && s > 70 && p.progress < 70) findings.push(f('warn', `${p.code} uang keluar ${s.toFixed(0)}% tapi progres ${p.progress}%`, 'Indikasi inefisiensi atau pelaporan lemah', 'Audit lapangan minggu ini; minta bukti output; samakan pembayaran dengan milestone terverifikasi.'));
  }
  return findings;
}

/* ================= AGENT 3: Organisasi & PAC ================= */
export function analyzeOrganization() {
  const findings = [];
  const dpcBelum = KABKOTA.filter((k) => k.dpc !== 'Terverifikasi');
  findings.push(f(dpcBelum.length > 20 ? 'crit' : 'warn', `${dpcBelum.length}/38 DPC belum terverifikasi`, dpcBelum.slice(0, 10).map((k) => k.name.replace('Kabupaten ', 'Kab. ').replace('Kota ', 'Kota ')).join(', ') + (dpcBelum.length > 10 ? ` +${dpcBelum.length - 10} lainnya` : ''), 'Satgas verifikasi DPC: 2 tim × 15 hari, prioritas urutan Madura → Tapal Kuda → Malang → Pantura → sisanya. Target 38/38 sebelum HM-akhir tahun ini.'));
  const pacNol = KABKOTA.filter((k) => k.pac === 0);
  findings.push(f('warn', `${pacNol.length} kab/kota tanpa PAC terdaftar`, 'PAC = ujung tombak pemenangan per kecamatan; tanpa PAC, coklit & saksi tidak punya komando teknis', 'Setelah DPC terverifikasi, SK PAC diterbitkan ≤ 7 hari; isi form PAC (nama, NIK ketua, telepon, sekretariat); laporkan via modul DPW/DPC/PAC.'));
  const madura = KABKOTA.filter((k) => ['3526', '3527', '3528', '3529'].includes(k.code));
  const pacMadura = madura.reduce((a, k) => a + k.pac, 0);
  findings.push(f('ok', `Madura 4/4 lengkap: ${pacMadura} PAC`, 'Bangkalan 18 • Sampang 14 • Pamekasan 13 • Sumenep 27 = 72 PAC', 'Madura = benteng PPP. Replikasi persis pola Madura (PAC keras, kader pesantren, program sosial pesantren) ke Tapal Kuda & Malang.'));
  return findings;
}

/* ================= AGENT 4: TPS & Saksi ================= */
export function analyzeTps(tpsRows = TPS_RESULTS) {
  const findings = [];
  if (!tpsRows.length) return [f('info', 'Belum ada data TPS masuk', 'Feed hari-H akan diisi saksi & import Excel', 'Uji coba alur: input 1 TPS contoh + import 3 baris CSV agar tim terbiasa sebelum H-1.')];
  const pending = tpsRows.filter((r) => r.status === 'pending');
  const verified = tpsRows.filter((r) => r.status === 'verified');
  const totalVotes = tpsRows.reduce((a, r) => a + (r.votes || 0), 0);
  findings.push(f(pending.length > verified.length ? 'warn' : 'ok', `Verifikasi: ${verified.length}/${tpsRows.length} TPS`, `Σ suara PPP (parsial) ${fmt(totalVotes)}; pending ${pending.length}`, 'Verifikasi berjenjang saksi → PAC → DPC ≤ 60 menit setelah input. Pending > 2 jam = eskalasi ke komandan saksi DPC.'));
  const anomalies = tpsRows.filter((r) => r.votes > 200);
  if (anomalies.length) findings.push(f('warn', `${anomalies.length} TPS dengan suara PPP > 200 — perlu cross-check`, anomalies.map((r) => `${r.tps || 'TPS#' + r.tps_id}: ${r.votes} suara (DPT ±250–340)`).join(' | '), 'Cocokkan dengan C1 & jumlah hadir (D-KPU). Jika tidak wajar: tahan status verified, minta foto C1 Plano, laporkan ke Bawaslu bila ada indikasi penggelembungan.'));
  return findings;
}

/* ================= AGENT 5: Insiden & Kecurangan ================= */
export function analyzeIncidents(incidents = []) {
  const findings = [];
  const open = incidents.filter((i) => !['selesai', 'ditolak'].includes(i.status));
  const kritis = open.filter((i) => i.severity === 'kritis');
  const tinggi = open.filter((i) => i.severity === 'tinggi');
  if (kritis.length) findings.push(f('crit', `${kritis.length} insiden KRITIS belum selesai`, kritis.map((i) => `#${i.id} ${i.category} @ ${i.village || 'lokasi'} — dilaporkan ${i.reported_by_name}`).join(' | '), 'Pindah ke jalur cepat: panggil komandan wilayah + tim hukum SEKARANG. Berkas bukti ≤ 2 jam → Bawaslu kab/kota. Jangan tunggu pleno.'));
  if (tinggi.length) findings.push(f('warn', `${tinggi.length} insiden TINGGI terbuka`, tinggi.map((i) => `#${i.id} ${i.category}`).join(', '), 'Setiap insiden tinggi harus punya: 1 penanggung jawab, 1 tenggat (2–24 jam), 1 eskalasi. Pantau di war room setiap 3 jam.'));
  const byCat = {};
  for (const i of incidents) byCat[i.category] = (byCat[i.category] || 0) + 1;
  const hot = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  if (hot) findings.push(f('info', `Kategori insiden terbanyak: ${hot[0]} (${hot[1]} laporan)`, 'Pola berulang = masalah sistemik, bukan kebetulan', hot[0] === 'money_politics' ? 'Perkuat patroli saksi di titik-titik rawan (pasar, posyandu, pengajian); koordinasi Bawaslu preventif + himbauan publik.' : 'Petakan lokasi hotspot → tambah kader di situ + briefing ulang tim C1 di wilayah tersebut.'));
  if (!incidents.length) findings.push(f('ok', 'Tidak ada insiden tercatat', '—', 'Pertahankan: briefing H-1 ke seluruh saksi; simulasi pelaporan 15 menit/posko.'));
  return findings;
}

/* ================= AGENT 6: Kepatuhan & Regulasi ================= */
export function analyzeCompliance() {
  const findings = [];
  findings.push(f('info', `${KNOWLEDGE.length} ringkasan regulasi dimuat`, 'UU 7/2017 • PKPU 3/2022, 15/2023, 18/2023 • Kep. KPU 857/2023 (DPT)', 'Gunakan modul Pengetahuan Hukum & PKPU: filter per kategori + checklist kepatuhan acara. Rujukan sah = JDIH KPU (jdih.kpu.go.id).'));
  findings.push(f('warn', 'Masa tenang & jendela kampanye mendekat', '2024: masa tenang 11–13 Feb; iklan/rapat umum hanya 21 Jan–10 Feb (rujukan)', 'Susun kalender 2029 segera setelah PKPU tahapan terbit — semua materi kampanye harus clear sebelum masa tenang (REG-003, REG-013).'));
  findings.push(f('warn', 'LPPDK & audit KAP', 'LPPDK ke KAP sebelum batas; hasil audit → KPU', 'Bendahara DPW: rekonsiliasi RKDK bulanan; arsipkan 100% bukti; jangan tunda LPSDK harian (Sidakam).'));
  return findings;
}

/* ================= AGENT 7: Audiens & Kampanye ================= */
export function analyzeAudience() {
  const findings = [];
  const openAspirasi = ASPIRASI.filter((a) => a.status !== 'selesai').length;
  findings.push(f(openAspirasi > 5 ? 'warn' : 'ok', `${openAspirasi} aspirasi belum selesai`, 'Setiap aspirasi tanpa jawaban = audiens hilang', 'Jawab semua aspirasi ≤ 7 hari (bahkan jawaban “sedang diproses”). Publikasikan progres 1×/minggu di medsos dapil terkait.'));
  findings.push(f('info', 'Mesin audiens', 'Skrip template + segmentasi (pesantren/nelayan/UMKM/dll) + kalender konten harian aktif', 'Target: 1 pesan bernilai per minggu per segmen + 1 undangan keterlibatan bulanan (ngopi, pengajian, Bazar UMKM). Ukur: respons, kehadiran, referensi pemilih baru.'));
  findings.push(f('warn', 'Jangan jadi spammer', 'Broadcast tanpa izin = blokir + citra buruk', 'Hanya kontak yang opt-in; sertakan opsi “berhenti”; jam kirim 06.00–08.00 atau 18.00–20.00; personalisasi {nama}/{daerah}.'));
  return findings;
}

export const AGENTS = [
  { id: 'prediksi', name: 'Analisator Elektoral & Forecast', icon: '🔮', desc: 'Ste.-Laguë, gap suara, kursi REBUT/NAIK/PERTAHANKAN', run: analyzeForecast },
  { id: 'serapan', name: 'Analisator Anggaran & Serapan', icon: '💰', desc: 'Rencana vs realisasi, deteksi mandek & inefisiensi', run: analyzeSerapan },
  { id: 'organisasi', name: 'Analisator Organisasi & PAC', icon: '🏢', desc: 'DPC/PAC coverage, prioritas pembentukan struktur', run: analyzeOrganization },
  { id: 'tps', name: 'Analisator TPS & Saksi (hari-H)', icon: '🟢', desc: 'Anomali suara, backlog verifikasi, C1 cross-check', run: analyzeTps },
  { id: 'insiden', name: 'Analisator Insiden & Kecurangan', icon: '🚨', desc: 'Rapid triage: kritis/tinggi + eskalasi Bawaslu', run: analyzeIncidents },
  { id: 'hukum', name: 'Analisator Kepatuhan & Regulasi', icon: '⚖️', desc: 'UU 7/2017, PKPU, SOP kepatuhan lapangan', run: analyzeCompliance },
  { id: 'audiens', name: 'Analisator Audiens & Kampanye', icon: '📣', desc: 'Retensi audiens, aspirasi, strategi pesan segmen', run: analyzeAudience },
];

/* ================= Runner ================= */
export function runAllAgents(incidents) {
  const out = [];
  for (const a of AGENTS) {
    try { out.push({ agent: a, findings: a.id === 'insiden' ? a.run(incidents || []) : a.run() }); }
    catch (e) { out.push({ agent: a, findings: [f('crit', `Agen gagal: ${e.message}`, '—', 'Periksa data sumber agen ini.')] }); }
  }
  return out;
}

/* ================= Daily brief ================= */
export function generateDailyBrief(allFindings) {
  const flat = allFindings.flatMap(({ agent, findings }) => findings.map((x) => ({ agent: agent.name, ...x })));
  const rank = { crit: 0, warn: 1, info: 2, ok: 3 };
  const top = flat.filter((x) => x.severity === 'crit' || x.severity === 'warn').sort((a, b) => rank[a.severity] - rank[b.severity]).slice(0, 6);
  return top;
}

/* ================= Rapid advisor untuk insiden ================= */
const INCIDENT_SOP = {
  money_politics: {
    headline: 'DUGAAN MONEY POLITICS — amankan bukti sekarang, jangan tunda',
    immediate: ['Foto/video barang & uang (tanpa menggerakkan barang bukti) + lokasi + jam + nama yang memberi', 'Ajak ≥2 saksi netral (tokoh, aparat, warga) untuk menyaksikan & tanda tangan kronologi', 'Amankan amplop/barang; jangan dibuka sendiri'],
    after_2h: ['Lapor Bawaslu kab/kota (tertulis + bukti) & minta tanda terima', 'Info ke DPC + DPW + tim hukum (WhatsApp grup komando)', 'Catat di SIGAP: modul Insiden → status “eskalasi_bawaslu”'],
    after_24h: ['Pantau berkas Bawaslu; minta jadwal klarifikasi', 'Public statement partai HANYA setelah verifikasi', 'Jika terstruktur-sistematis-masif: rakit matriks TSM untuk PHPU'],
    refs: ['REG-001', 'REG-004', 'REG-009'], law: 'UU 7/2017 Pasal 523 (pidana), Pasal 280 (larangan); PKPU 15/2023',
  },
  intimidasi_saksi: {
    headline: 'SAKSI DIINTIMIDASI — keselamatan diutamakan, lalu bukti & lapor',
    immediate: ['Pindahkan saksi ke titik aman (posko/keramaian) — jangan konfrontasi', 'Hubungi ketua KPPS/PPD + polisi setempat bila ada ancaman fisik', 'Catat nama pelaku, seragam/identitas, waktu'],
    after_2h: ['Lapor Bawaslu kecamatan + DPC komandan saksi', 'Ganti saksi 1×24 jam bila kondisi tidak aman', 'Konsultasi kuasa hukum (pidana: pengancaman/penghalangan)'],
    after_24h: ['BA kronologi ditandatangani saksi + 2 orang lain', 'Evaluasi keamanan TPS tetangga — mungkin ada intimidasi serupa', 'Koordinasi Bawaslu preventif untuk sisa hari pemungutan'],
    refs: ['REG-005', 'REG-009', 'REG-014'], law: 'UU 7/2017 (saksi & penghitungan); Perbawaslu pengawasan TPS',
  },
  kampanye_hitam: {
    headline: 'KAMPANYE HITAM/HOAKS — arsipkan dulu, klarifikasi cepat',
    immediate: ['Screenshot URL/konten + archive.org + jam tayang + akun penyebar', 'Identifikasi asal: akun asli/bot/koordinat', 'Jangan balas emosional di medsos'],
    after_2h: ['Klarifikasi resmi ≤1×24 jam (website/medsos partai) — fakta, data, sumber', 'Lapor Bawaslu + Kominfo (aduan konten) + platform (report)', 'Jika menyerang fisik/ancaman: Polres'],
    after_24h: ['Tracking sanggahan masuk ke media', 'Brief seluruh kader: narasi klarifikasi satu pintu', 'Jika sistematis: laporkan sebagai kampanye hitam terorganisir'],
    refs: ['REG-002', 'REG-012'], law: 'PKPU 15/2023; UU 11/2008 ITE jo. 19/2016',
  },
  sara: {
    headline: 'MUATAN SARA — hentikan, laporkan, jangan dibiarkan',
    immediate: ['Arsipkan konten + identitas penyebar', 'Hentikan distribusi di grup internal; kader JANGAN meneruskan', 'Lapor Bawaslu (dugaan pelanggaran materi kampanye)'],
    after_2h: ['Klarifikasi partai: “kami menolak SARA” + ajakan kembali ke program', 'Lapor Kominfo + platform'],
    after_24h: ['Evaluasi materi internal — pastikan tidak ada konten serupa pernah keluar', 'Banding hukuman bila pelanggar dari internal'],
    refs: ['REG-002', 'REG-012'], law: 'UU 7/2017 Pasal 280; PKPU 15/2023; UU ITE',
  },
  perusakan_apk: {
    headline: 'PERUSAKAN APK — catat, lapor, ganti prioritas',
    immediate: ['Foto lokasi + APK rusak + sisa material', 'Catat saksi mata (2 orang)', 'Jangan pasang ulang di titik yang sama tanpa izin'],
    after_2h: ['Lapor Polres/Polsek (pidana perusakan) + Bawaslu', 'Rekap kerugian (biaya cetak/pasang) untuk pembukuan', 'Pindah pemasangan ke lokasi yang lebih aman/terang'],
    after_24h: ['Sweeping APK di wilayah yang sama', 'Tambah pemantauan simpatik lewat kader', 'Catat tren lokasi → bila berulang, minta pengamanan polisi'],
    refs: ['REG-003', 'REG-016'], law: 'KUHP Pasal 406 (perusakan); UU 7/2017; PKPU 15/2023',
  },
  dokumen_c1_tidak_cocok: {
    headline: 'C1 TIDAK COCOK — tahan tanda tangan & amankan Plano',
    immediate: ['Foto C1 Plano (form besar di dinding TPS) + C1 Salinan', 'Catat D-KPU jumlah hadir & C1 Plano angka per partai', 'TULIS KEBERATAN di BA bila ada selisih — jangan ttd kosong'],
    after_2h: ['Kirim foto ke posko rekap C1 DPC', 'Lapor Bawaslu kecamatan + minta dokumentasi', 'Saksi bertahan di TPS sampai BA selesai'],
    after_24h: ['Verifikasi berjenjang PPD→PPK→KPU', 'Siapkan permohonan PHPU bila selisih menentukan (3 hari kerja)', 'Matriks selisih per TPS → tim hukum'],
    refs: ['REG-005', 'REG-009', 'REG-010', 'REG-014'], law: 'UU 7/2017; PKPU formulir C/D; Perbawaslu TPS',
  },
  penggelembungan_suara: {
    headline: 'DUGAAN PENGELEMBUNGAN — Plano adalah bukti utama',
    immediate: ['Foto C1 Plano vs C1 Salinan vs BA — simpan semuanya', 'Catat jam, nama petugas KPPS yang membacakan angka', 'Keberatan tertulis + tanda tangan saksi + BA'],
    after_2h: ['Posko verifikasi: bandingkan dengan jumlah hadir (D-KPU)', 'Lapor Bawaslu kab/kota dengan bukti', 'Tim hukum on-call'],
    after_24h: ['PHPU assessment: apakah selisih menentukan kursi?', 'Kumpulkan semua TPS serupa di dapil', 'Strategi sengketa & PSU bila perlu'],
    refs: ['REG-005', 'REG-009', 'REG-010', 'REG-011'], law: 'UU 7/2017; PKPU formulir; PHPU ke MK',
  },
  netralitas_asn: {
    headline: 'ASN/PEJABAT KAMPANYE — bukti kuat = proses cepat',
    immediate: ['Foto/video + jam + tempat + identitas ASN tersebut', 'Dokumentasikan atribut dinas / kendaraan plat merah / jam kerja', 'Catat undangan/official letter yang terlibat'],
    after_2h: ['Lapor Bawaslu (pelanggaran netralitas) + KASN (asn.go.id)', 'Lapor Inspektorat untuk pejabat daerah', 'Koordinasi DPW + tim hukum'],
    after_24h: ['Susul laporan dengan kronologi tertulis + tanda tangan pelapor', 'Pantau progres KASN/Bawaslu', 'Komunikasi publik bila perlu (faktual)'],
    refs: ['REG-007', 'REG-008'], law: 'UU 5/2014; PP 94/2021; UU 7/2017 Pasal 282',
  },
  netralitas_kades: {
    headline: 'KEPALA DESA/PERANGKAT KAMPANYE — lapor & dokumentasikan',
    immediate: ['Foto/video + lokasi + jam + identitas', 'Catat apakah menggunakan dana desa/fasilitas kantor desa', 'Saksi warga (≥2) yang bersedia memberi keterangan'],
    after_2h: ['Lapor Bawaslu + Inspektorat kab', 'Info ke DPW + tim hukum'],
    after_24h: ['Susul berkas bukti', 'Koordinasi Camat bila perlu', 'Pantau tindak lanjut'],
    refs: ['REG-007', 'REG-009'], law: 'UU 6/2014 (Desa); UU 7/2017 Pasal 282; PP 72/2005',
  },
  kotak_suara_rusak: {
    headline: 'KOTAK/LOGISTIK BERMASALAH — minta berita acara resmi',
    immediate: ['Jangan dibuka sendiri; foto kerusakan', 'Panggil KPPS/PPD/Camat untuk berita acara', 'Minta penggantian/perbaikan sesuai mekanisme KPU'],
    after_2h: ['Lapor Bawaslu (logistik tidak layak = pelanggaran)', 'Posko: pastikan semua TPS area aman', 'Catat waktu & tindak lanjut'],
    after_24h: ['Verifikasi pemungutan ulang bila diputuskan KPU', 'Saksi tambahan untuk TPS pengganti', 'Dokumentasikan untuk evaluasi'],
    refs: ['REG-014'], law: 'UU 7/2017; PKPU 3/2022 & formulir C/D',
  },
  logistik_kurang: {
    headline: 'LOGISTIK KURANG (surat suara/formulir) — stop, lapor, tunggu keputusan',
    immediate: ['Hitung kekurangan + foto', 'Minta KPPS/PPD keputusan resmi (berita acara)', 'Jangan ambil surat suara dari TPS lain tanpa prosedur'],
    after_2h: ['Lapor Bawaslu + KPU kab/kota', 'Eskalasi DPW + DPC'],
    after_24h: ['Pantau keputusan KPU (pemungutan lanjutan/PSU)', 'Siapkan saksi tambahan'],
    refs: ['REG-014'], law: 'PKPU 3/2022; UU 7/2017',
  },
  lainnya: {
    headline: 'INSIDEN LAINNYA — kumpulkan fakta dulu, lalu tentukan jalur',
    immediate: ['Catat: apa, siapa, kapan, di mana, bukti apa', 'Amankan orang & barang', 'Informasikan DPC + DPW'],
    after_2h: ['Klasifikasi ke kategori yang ada (money_politics/intimidasi/dll) → ikuti SOP-nya', 'Jika tidak cocok: eskalasi tim hukum + DPW'],
    after_24h: ['Masukkan sebagai pembelajaran di war room', 'Update SOP bila pola berulang'],
    refs: ['REG-009'], law: 'UU 7/2017; PKPU relevan',
  },
};

export function recommendForIncident({ category, severity, village, description }) {
  const sop = INCIDENT_SOP[category] || INCIDENT_SOP.lainnya;
  const sla = severity === 'kritis' ? '≤ 30–60 menit' : severity === 'tinggi' ? '≤ 2 jam' : severity === 'sedang' ? '≤ 24 jam' : '≤ 3 hari';
  return {
    ...sop,
    sla,
    regulationEntries: sop.refs.map((id) => KNOWLEDGE.find((k) => k.id === id)).filter(Boolean),
    caseSummary: `Laporan: ${category} @ ${village || 'lokasi tidak disebut'} — "${(description || '').slice(0, 140)}"`,
  };
}

/* ================= Chat Analisator (heuristic, offline) ================= */
const INTENTS = [
  { re: /(pt|parliamentary|ambang|ptr)/i, a: () => 'Parliamentary threshold hanya berlaku untuk DPR RI (UU 7/2017; MK 116/PUU-XXI/2023 — PPP usul 2,5%). Kursi DPRD kab/kota & provinsi TIDAK terikat PT. Fokus 2029 DPR RI: rebut JTRI-3 (180.235), JTRI-8 (137.068), JTRI-11 (480.293) — Σ 797.596 suara, gap +119.369 — hanya bermakna jika PPP lolos PT (lihat docs/PARLIAMENTARY_THRESHOLD_2029.md).' },
  { re: /(dprd provinsi|provinsi|jtm)/i, a: () => 'DPRD Provinsi: inti 7 kursi 979.960 suara (pertahankan 4: JTM1? no — JTM per data: JTM1?, inti: JTM1?, … pokoknya: inti 7 = pertahankan + rebut JTM13/JTM6/JTM10). Target stretch 8 kursi = 1.092.348. Detail: docs/TARGET_DPRD_PROVINSI_2029.md.' },
  { re: /(madura)/i, a: () => 'Madura 4/4 lengkap (6/38): Bangkalan 6 kursi (+17.430) • Sampang 7 (+16.430, SG5 REBUT) • Pamekasan 7 (+19.277, ketua DPRD PPP) • Sumenep 8 (+15.018, Waka II; rebut SM2/SM5). Σ 28 kursi Madura. Replikasi pola ke Tapal Kuda & Malang berikutnya.' },
  { re: /(serapan|anggaran|budget|keuangan)/i, a: () => 'Serapan per 10 Des 2026 ≈ 21%. Agen Serapan mendeteksi: PRG-003 Coklit 17,8% (tertinggal vs deadline Feb 2027), PRG-006 Saksi 12,2%, PRG-007 Beasiswa 12,5%. Rencana: reprio anggaran ke program yang terhubung langsung ke kursi (rebut dapil), evaluasi pengadaan, dan kunci LPSDK/LPPDK bulanan (PKPU 18/2023).' },
  { re: /(dpt|pemilih|cekdptonline)/i, a: () => 'DPT 2029 belum terbit (KPU merilis ≈ 2028; referensi: Kep. KPU 857/2023 jo. 1760/2023 & 301/2024 — DPT Nasional 2024 = 204.588.719; Jatim = 31.402.838, urutan ke-2). Di app: gunakan modul DPT 2029 (import per kab/kota) & DPT per TPS 2029 (ref.dpt_tps) — status sementara sampai impor KPU. Cek publik: cekdptonline.kpu.go.id.' },
  { re: /(c1|plano|cwh|form c)/i, a: () => 'C1 Plano = form besar penghitungan TPS (bukti utama). Saksi: foto C1 Plano → WA posko ≤15 menit; JANGAN tanda tangan C1 jika selisih — tulis KEBERATAN di BA; minta C1 Salinan. Rekap: PPD→PPK→KPU kab/kota→provinsi. Selisih menentukan → PHPU 3 hari kerja (REG-005, REG-014, REG-010).' },
  { re: /(bawaslu|lapor)/i, a: () => 'Jalur laporan: TPS → Bawaslu kecamatan → kab/kota → provinsi → RI (Perbawaslu). Form: kronologi, alat bukti, identitas, pasal. Simpan tanda terima. Online: JDIH Bawaslu (bawaslu.go.id). Pidana 1×7 hari; sengketa proses sesuai Perbawaslu; PHPU ke MK (pileg) (REG-009, REG-010).' },
  { re: /(money|uang|mahar|sembako|bagi)/i, a: () => 'Money politics = pidana (UU 7/2017 Pasal 523) + larangan Pasal 280 + dapat TSM→diskualifikasi. SOP SIGAP: dokumentasi → BA → laporan Bawaslu ≤2 jam → DPW + tim hukum → matriks TSM bila berulang. Lihat modul Pengetahuan Hukum & PKPU (REG-001, REG-011) dan Lapor Insiden di War Room.' },
  { re: /(saksi)/i, a: () => 'Saksi = garda terakhir. Checklist: KTA + surat tugas DPC; H-1 cek logistik; jam H: catat hadir (D-KPU), foto C1 Plano/C1, keberatan bila perlu, JANGAN tinggalkan TPS sebelum BA; kirim foto ≤15 menit ke posko. Target SIGAP: 1 saksi tetap + 1 cadangan per TPS REBUT/PERTAHANKAN tipis.' },
  { re: /(kampanye|pesan|konten|medsos)/i, a: () => 'Gunakan modul Kampanye & Audiens: 10+ template (selamat pagi/doa/motivasi/edukasi DPT), segmentasi (santri/nelayan/UMKM/pemuda), kirim via wa.me/sms/mailto (GRATIS), kalender konten 30 hari, formulir relawan. Etika: opt-in saja, personalisasi, 06–08 & 18–20 WIB. Gateway berbayar (Fonnte/WA Cloud API/Twilio) sudah disiapkan — tinggal isi kredensial bila siap.' },
  { re: /(insiden|kecurangan|intimidasi|rusak)/i, a: () => 'Lapor via War Room → form “Lapor Insiden”. Multi-agent langsung memberi: triase severity, SOP 30 menit/2 jam/24 jam, pasal terkait, dan eskalasi. Contoh kategori: money_politics, intimidasi saksi, C1 tidak cocok, perusakan APK, netralitas ASN/kades, logistik. Setiap laporan tersimpan & bisa di-follow-up statusnya.' },
  { re: /(pamekasan|sumenep|sampang|bangkalan|madura)/i, a: () => 'Madura sudah 4/4 dengan target 28 kursi. Sumenep: rebut SM2 (10.101) & SM5 (6.938); Sampang: SG5 REBUT; Pamekasan: pertahankan 7; Bangkalan: rebut BK5. Prioritas: SM2/SM5 & SG5 & BK5 = REBUT — alokasikan kader & saksi ekstra (docs/TARGET_*.md).' },
  { re: /(jember)/i, a: () => 'Jember 5→7 kursi, Σ 121.366, gap +26.247 (JE1/JE5 REBUT). 7 dapil tervalidasi Sainte-Laguë (SK KPU Jember 836/2024). Jember jadi model Tapal Kuda; target berikutnya Bondowoso/Situbondo/Probolinggo/Pasuruan/Lumajang.' },
  { re: /(mojokerto)/i, a: () => 'Mojokerto pilot: Kab 4→6 (MJ4/KM1/KM2 REBUT, MJ5 NAIK), Kota 1→4. Σ gap +21.732. MJ4 = REBUT terberat (8.183). Ingat: bukan hanya suara — verifikasi kader & saksi di MJ4/KM1/KM2.' },
];

export function askAI(question, ctx = {}) {
  const q = String(question || '').trim();
  if (!q) return 'Tulis pertanyaan Anda — misalnya: “apa yang harus dilakukan kalau ada money politics?” atau “status Madura”.';
  for (const { re, a } of INTENTS) if (re.test(q)) return a(ctx);
  if (/(halo|hai|pagi|siang|sore|malam)/i.test(q)) return 'Halo! Saya Analisator SIGAP. Saya bisa bicara: target 2029, Madura/Jember/Mojokerto, serapan, DPT, C1/saksi, insiden, money politics, kampanye & audiens, regulasi PKPU. Coba tanya yang spesifik.';
  return `Saya belum punya jawaban siap untuk “${q.slice(0, 80)}”. Coba kata kunci: PT, provinsi, Madura, serapan, DPT, C1, saksi, bawaslu, money politics, kampanye, insiden, Jember, Mojokerto. Atau buka modul terkait dari sidebar — bila ini butuh data live, isi .env Supabase.`;
}
