// aiEngine.js — SIGAP AI: analisis lokal (gratis, tanpa key, jalan offline) untuk Pemilu 2029.
//
// Prinsip:
//  • Local-first & gratis: aturan/heuristik dari UU 7/2017, PKPU, pengalaman lapangan —
//    hasilnya SARAN untuk manusia memutuskan (human gate), bukan keputusan otomatis.
//  • Pengetahuan generatif: setiap pelajaran/kasus (ai.knowledge_item di server, atau
//    localStorage di demo) dirangkum kembali ke analisis berikutnya via similarCases().
//  • Eskalasi: analisis selalu berakhir pada rekomendasi JENJANG yang berwenang.

const STOP = new Set('yang dan di ke dari untuk dengan pada adalah itu ini atau juga tidak akan ada dalam karena serta agar thd yg dst dll saja bisa kami kita anda saya dia mereka'.split(' '));
const tokens = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
export const jaccard = (a, b) => {
  const A = new Set(tokens(a)); const B = new Set(tokens(b));
  if (!A.size || !B.size) return 0;
  let inter = 0; for (const t of A) if (B.has(t)) inter += 1;
  return inter / (A.size + B.size - inter);
};

// ---------- Basis pengetahuan masalah Pemilu (kurasi 2026) ----------
// category ⊆ ops.incident.category
export const ELECTION_KB = [
  { category: 'money_politics', label: 'Politik Uang', severity: 'tinggi', target: 'dpc', waktu: '≤30 menit', keywords: ['amplop', 'uang', 'sembako', 'serangan fajar', 'bagi-bagi', 'money', 'amplop 50', 'serangan'],
    tindakan: ['Dokumentasikan diam-diam: foto/video, 2 saksi mata netral, catat waktu+lokasi+nominal', 'JANGAN konfrontasi pelaku', 'Lapor Bawaslu kab/kota ≤2 jam (formidasi temuan) + eskalasi DPC/DPW', 'Saksi catat di C1/berita acara bila terjadi di TPS'],
    regulasi: ['UU 7/2017 Pasal 278, 280(1)j, 523', 'PKPU 15/2023 (Kampanye)'], hukuman: 'Pidana penjara & denda; caleg bisa didiskualifikasi (lihat Perpu/PKPU berlaku).' },
  { category: 'intimidasi_saksi', label: 'Intimidasi terhadap Saksi/Pemilih', severity: 'kritis', target: 'dpc', waktu: 'segera', keywords: ['intimidasi', 'ancam', 'takut', 'kekerasan', 'preman', 'ancaman'],
    tindakan: ['Amankan saksi — jangan tinggal sendirian', 'Telepon 110 bila ada kekerasan langsung', 'DPW eskalasi ke Bawaslu & kepolisian', 'Dokumentasi + keterangan 2 saksi mata'],
    regulasi: ['UU 7/2017 Pasal 491–500', 'PKPU 15/2023'], hukuman: 'Tindak pidana pemilu; koordinasi Sentra Gakkumdu.' },
  { category: 'kampanye_hitam', label: 'Kampanye Hitam / Fitnah', severity: 'sedang', target: 'pac', waktu: '≤2 jam', keywords: ['fitnah', 'hoaks', 'hitam', 'gosip', 'tujuh turunan', 'anti'],
    tindakan: ['Arsipkan bukti (screenshot + URL + waktu)', 'Rilis klarifikasi resmi PAC/DPC — jangan balas dengan fitnah', 'Lapor Bawaslu bila menyerang personal/SARA', 'Naikkan ke tim konten DPW untuk counter-narasi'],
    regulasi: ['UU 7/2017 Pasal 280', 'UU ITE (bila menyebar via elektronik)'], hukuman: 'Pidana pemilu bila melanggar; klarifikasi publik wajib.' },
  { category: 'sara', label: 'Konten/Kampanye SARA', severity: 'kritis', target: 'dpw', waktu: 'segera', keywords: ['sara', 'suku', 'agama', 'ras', 'antar-golongan', 'kafir', 'pribumi'],
    tindakan: ['Hentikan penyebaran internal; jangan sebarkan ulang', 'Lapor Bawaslu + Komisi Aparat Penegak Hukum', 'DPW keluarkan pernyataan resmi netral', 'Dokumentasi & eskalasi maksimal'],
    regulasi: ['UU 7/2017 Pasal 280(1)c', 'UU 40/2008'], hukuman: 'Pidana; merusak citra partai bila dibiarkan.' },
  { category: 'perusakan_apk', label: 'Perusakan APK/BK', severity: 'sedang', target: 'pac', waktu: '≤2 jam', keywords: ['rusak', 'robek', 'perusakan', 'apk', 'baliho', 'banner'],
    tindakan: ['Foto lokasi + luas kerusakan + perkiraan waktu', 'Catat saksi mata', 'Lapor Bawaslu/polsek bila disengaja kelompok', 'Ganti APK prioritas titik strategis'],
    regulasi: ['UU 7/2017 Pasal 298', 'PKPU APK'], hukuman: 'Pidana perusakan; ganti rugi perdata.' },
  { category: 'dokumen_c1_tidak_cocok', label: 'Selisih/Ketidakcocokan Dokumen C1', severity: 'kritis', target: 'dpw', waktu: '≤30 menit', keywords: ['c1 tidak cocok', 'plano beda', 'suara berbeda', 'berita acara', 'selisih'],
    tindakan: ['TOLAK tanda tangan bila Plano ≠ C1 unggahan', 'Tulis keberatan pada Berita Acara', 'Foto Plano + C1 + lampiran', 'Saksi & saksi lain tanda-tangani BA; lapor DPC ≤30 menit → DPW → Bawaslu'],
    regulasi: ['UU 7/2017 Pasal 351–353', 'PKPU 3/2022'], hukuman: 'Dasar sengketa hasil pemilu (PHPU).' },
  { category: 'penggelembungan_suara', label: 'Indikasi Penggelembungan Suara', severity: 'kritis', target: 'dpw', waktu: 'segera', keywords: ['gelembung', 'ditambah', 'fiktif', 'suara siluman', 'kelebihan'],
    tindakan: ['Amankan foto C1 asli (Plano + C1 + D/KPU)', 'JANGAN konfrontasi KPPS', 'DPW sampaikan permintaan pembukaan kotak / rekapitulasi ulang ke Bawaslu', 'Eskalasi nasional bila bersifat sistematis'],
    regulasi: ['UU 7/2017 Pasal 504', 'PKPU Rekapitulasi'], hukuman: 'PHPU / pidana pemilu.' },
  { category: 'netralitas_asn', label: 'Netralitas ASN / Perangkat Desa', severity: 'tinggi', target: 'dpc', waktu: '≤2 jam', keywords: ['asn', 'pns', 'perangkat desa', 'kades', 'lurah', 'netralitas', 'imbauan'],
    tindakan: ['Dokumentasi: surat/WA/video + keterangan 2 saksi', 'Lapor Bawaslu + KemenPANRB/BKN', 'Eskalasi DPC → DPW', 'Pantau tindak lanjut ≤7 hari'],
    regulasi: ['UU 5/2014 (ASN)', 'PP 94/2021', 'UU 7/2017 Pasal 494'], hukuman: 'Sanksi disiplin; pidana pemilu bila terbukti kampanye.' },
  { category: 'netralitas_kades', label: 'Netralitas Kepala Desa', severity: 'tinggi', target: 'dpc', waktu: '≤2 jam', keywords: ['kades', 'kepala desa', 'lurah', 'berpihak', 'desa'],
    tindakan: ['Dokumentasi kegiatan/alat peraga berkopdes', 'Lapor Bawaslu', 'DPW koordinasi Pemkab/Kesbangpol'],
    regulasi: ['UU 6/2014 (Desa) Pasal 29', 'UU 7/2017'], hukuman: 'Sanksi administratif; pidana bila kampanye.' },
  { category: 'kotak_suara_rusak', label: 'Logistik: Kotak Suara/Surat Suara Rusak', severity: 'sedang', target: 'pac', waktu: '≤1 jam', keywords: ['kotak suara', 'surat suara', 'rusak', 'basah', 'hilang', 'logistik'],
    tindakan: ['Foto kerusakan + hitung jumlah', 'Lapor KPPS untuk berita acara kerusakan', 'DPC koordinasi KPU kab (penggantian)', 'Awasi penggantian di TPS'],
    regulasi: ['PKPU Logistik', 'UU 7/2017 Pasal 340'], hukuman: 'Logistik diganti KPU; awasi integritas.' },
  { category: 'logistik_kurang', label: 'Logistik Kurang (C6, tinta, dll)', severity: 'sedang', target: 'pac', waktu: '≤1 jam', keywords: ['kurang', 'tidak ada', 'habis', 'c6', 'tinta', 'kabel ties'],
    tindakan: ['Catat kekurangan + jumlah', 'Lapor KPPS & PPS desa', 'DPC pantau pengadaan susulan', 'Eskalasi jika berdampak pada hak pilih'],
    regulasi: ['PKPU Logistik'], hukuman: '—' },
  { category: 'lainnya', label: 'Lainnya', severity: 'sedang', target: 'pac', waktu: '≤2 jam', keywords: ['lainnya', 'lain'],
    tindakan: ['Deskripsikan kronologi: siapa, apa, kapan, di mana, saksi', 'Foto/dokumen penguat', 'Lapor DPC untuk klasifikasi & tindak lanjut'],
    regulasi: ['—'], hukuman: '—' },
];
const KB_MAP = new Map(ELECTION_KB.map((k) => [k.category, k]));

const LEVEL_LABEL = { pac: 'PAC (Kecamatan)', dpc: 'DPC (Kab/Kota)', dpw: 'DPW Provinsi', bawaslu: 'Bawaslu / Gakkumdu' };
export const levelLabel = (l) => LEVEL_LABEL[l] || l;

// ---------- Similar cases dari pengetahuan bersama + KB ----------
export function findSimilarCases(text, knowledgeItems = [], limit = 3) {
  const scored = [];
  for (const k of ELECTION_KB) scored.push({ title: k.label, score: jaccard(text, k.keywords.join(' ') + ' ' + k.label) * 0.9, source: 'kurasi' });
  for (const item of knowledgeItems) scored.push({ title: item.title, score: jaccard(text, `${item.title} ${item.content} ${(item.tags || []).join(' ')}`), source: item.source });
  return scored.filter((s) => s.score > 0.12).sort((a, b) => b.score - a.score).slice(0, limit);
}

// ---------- Analisis insiden ----------
const ESCALATE_HARD = new Set(['money_politics', 'intimidasi_saksi', 'dokumen_c1_tidak_cocok', 'penggelembungan_suara', 'sara']);

export function analyzeIncident({ category, severity, description } = {}, knowledgeItems = []) {
  const base = KB_MAP.get(category) || KB_MAP.get('lainnya');
  const text = String(description || '');
  const kwHits = base.keywords.filter((k) => text.toLowerCase().includes(k)).length;
  const sevRank = { info: 1, sedang: 2, tinggi: 3, kritis: 4 };
  const sevFinal = (sevRank[severity] || 2) >= (sevRank[base.severity] || 2) ? severity : base.severity;
  const needsEscalation = ESCALATE_HARD.has(base.category) || sevFinal === 'kritis';
  const target = needsEscalation ? (sevFinal === 'kritis' ? 'dpw' : base.target) : base.target;
  const confidence = Math.min(95, 62 + kwHits * 8 + (ESCALATE_HARD.has(base.category) ? 8 : 0));
  return {
    agent: base.category === 'dokumen_c1_tidak_cocok' || base.category === 'logistik_kurang' ? 'A3' : base.category === 'money_politics' || base.category === 'sara' ? 'A7' : 'A2',
    agentNama: base.category === 'dokumen_c1_tidak_cocok' || base.category === 'logistik_kurang' ? 'A3 — Detektif Data & Mutu Bukti' : base.category === 'money_politics' || base.category === 'sara' ? 'A7 — Pengawas Kepatuhan & Politik Uang' : 'A2 — Pengarah Harian Lapangan',
    label: base.label,
    ringkasan: `Indikasi "${base.label}" — tingkat ${sevFinal.toUpperCase()}. ${needsEscalation ? `Wajib naik ke ${LEVEL_LABEL[target]} ${base.waktu} sejak kejadian.` : `Tangani di jenjang ${LEVEL_LABEL[target]}, laporkan berkala.`}`,
    severity: sevFinal,
    rekomendasi: base.tindakan,
    regulasi: base.regulasi,
    hukuman: base.hukuman,
    confidence,
    eskalasi: { perlu: needsEscalation, ke: target, alasan: needsEscalation ? `Kategori ${base.label} berdampak suara/integritas & diatur UU — keputusan ada di jenjang lebih tinggi.` : 'Bisa ditangani jenjang setempat dengan monitoring.', waktu: base.waktu },
    similar: findSimilarCases(text, knowledgeItems),
  };
}

// ---------- Analisis usulan program PAC→DPC→DPW ----------
const GOV_PROGRAMS = ['pkh', 'blt', 'bpjs', 'kur', 'kartu sembako', 'bansos', 'prakerja', 'kip', 'pip', 'raskin', 'dana desa', 'padat karya', 'padat karya tunai', 'bantuan', 'subsid'];
const PARTY_MARWAH = ['pesantren', 'santri', 'ummat', 'ukhuwah', 'keagamaan', 'ekonomi umat', 'umkm', 'pondok', 'pengajian', 'masjid'];
const URGENCY_WORDS = ['darurat', 'mendesak', 'rusak', 'kelangkaan', 'krisis', 'belum ada', 'stunting', 'miskin', 'gizi', 'air bersih', 'banjir', 'longsor', 'rawan'];
const ANTIFRAUD = ['studi banding', 'seremonial', 'pengadaan mobil', 'honor', 'perjalanan dinas', 'fasilitas'];

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

export function analyzeProposal({ title = '', narrative = '', category = '', budget_proposed = null, beneficiary_est = null } = {}, knowledgeItems = []) {
  const text = `${title} ${narrative} ${category}`.toLowerCase();
  const budget = Number(budget_proposed) > 0 ? Number(budget_proposed) : null;
  const bene = Number(beneficiary_est) > 0 ? Number(beneficiary_est) : null;

  const urgensi = clamp(40 + URGENCY_WORDS.filter((w) => text.includes(w)).length * 12 + (text.includes('segera') ? 8 : 0));
  const capaian = bene ? clamp(bene >= 10000 ? 95 : bene >= 3000 ? 85 : bene >= 1000 ? 72 : bene >= 300 ? 56 : 38) : 55;
  let keterjangkauan = 50;
  if (budget && bene) { const ratio = budget / bene; keterjangkauan = clamp(ratio < 50000 ? 90 : ratio < 150000 ? 76 : ratio < 400000 ? 60 : ratio < 1000000 ? 44 : 28); }
  else if (budget) keterjangkauan = clamp(budget <= 250e6 ? 72 : budget <= 1e9 ? 55 : 34);
  const serapan = clamp(55 + (text.match(/pengadaan|belanja|kontraktor|material/g)?.length ? -12 : 8) + (text.includes('swakelola') || text.includes('gotong royong') ? 12 : 0) - (ANTIFRAUD.some((w) => text.includes(w)) ? 18 : 0));
  const govHit = GOV_PROGRAMS.filter((w) => text.includes(w));
  const partyHit = PARTY_MARWAH.filter((w) => text.includes(w));
  let keselarasan = 55;
  if (partyHit.length) keselarasan += 25;
  if (govHit.length) keselarasan += 18; // sinergi, bukan duplikat
  if (govHit.length && !partyHit.length) keselarasan -= 6; // risiko duplikat → arahkan jadi komplemen
  keselarasan = clamp(keselarasan);

  const total = clamp(urgensi * 0.3 + capaian * 0.22 + keterjangkauan * 0.2 + serapan * 0.13 + keselarasan * 0.15);
  const kelompok = (urgensi >= 65 && keterjangkauan >= 55 && (keselarasan >= 65 || capaian >= 65)) ? 'P1'
    : ([urgensi >= 55, keterjangkauan >= 45, keselarasan >= 55, capaian >= 55].filter(Boolean).length >= 3 ? 'P2' : 'P3');

  const solusiTengah = `Pertahankan inti program${partyHit.length ? ' yang selaras nilai partai (' + partyHit.slice(0, 2).join(', ') + ')' : ''}; ${govHit.length ? `posisikan sebagai KOMPLEMEN (bukan duplikat) dari program pemerintah yang sudah berjalan (${govHit.slice(0, 2).join(', ')}) — sinkronkan data penerima agar tepat sasaran` : 'rancang indikator keberlanjutan bersama desa/kelurahan'}; ${budget ? `pertajam RAB agar biaya/jiwa < Rp150rb${bene ? ` (target ±${Math.round(Number(budget) / Math.max(1, Number(bene))).toLocaleString('id-ID')}/jiwa saat ini)` : ''}` : 'lampirkan estimasi RAB'}; ukur 2–3 indikator output sederhana (jumlah penerima, progres mingguan) dan laporkan ke PAC→DPC→DPW.`;

  return {
    agent: 'A4', agentNama: 'A4 — Pemandu Program & Penerima Manfaat',
    aspek: {
      urgensi: { nilai: urgensi, catatan: URGENCY_WORDS.some((w) => text.includes(w)) ? 'Ada kata kunci urgensi sosial' : 'Tidak ada sinyal urgensi kuat — verifikasi kebutuhan lapangan' },
      capaian: { nilai: capaian, catatan: bene ? `Estimasi penerima ±${Number(bene).toLocaleString('id-ID')} jiwa` : 'Belum ada estimasi penerima — minta PAC lengkapi' },
      keterjangkauan: { nilai: keterjangkauan, catatan: budget ? (bene ? `Rasio ±Rp${Math.round(budget / Math.max(1, bene)).toLocaleString('id-ID')}/jiwa` : `Anggaran Rp${Number(budget).toLocaleString('id-ID')}`) : 'Anggaran belum diisi' },
      serapan: { nilai: serapan, catatan: serapan >= 65 ? 'Pola swakelola/gotong-royong menjanjikan serapan cepat' : 'Risiko serapan/ketidakefisienan — pertajam RAB' },
      keselarasan: { nilai: keselarasan, catatan: [partyHit.length ? `partai: ${partyHit.join(', ')}` : null, govHit.length ? `pemerintah: ${govHit.join(', ')}` : null].filter(Boolean).join(' • ') || 'Netral — perlu sinkronisasi program partai & pemerintah daerah' },
    },
    total,
    kelompok,
    kelompokAlasan: kelompok === 'P1' ? 'Urgensi + keterjangkauan + keselarasan/dampak memadai — prioritaskan tahun anggaran berjalan.'
      : kelompok === 'P2' ? 'Layak dengan penajaman — minta PAC perbaiki RAB/indikator, review ulang DPW.'
      : 'Skor/parameter belum memenuhi — arsipkan atau gabungkan dengan program lain.',
    solusiTengah,
    confidence: Math.min(92, 55 + (budget ? 10 : 0) + (bene ? 10 : 0) + Math.min(15, tokens(text).length)),
    similar: findSimilarCases(text, knowledgeItems),
  };
}

// ---------- Digest untuk ringkasan dashboard ----------
export function digestLines({ level = 'dpc', incidentsPending = 0, proposalsPending = 0, dpsCoverage = null, skEmpty = null } = {}) {
  const out = [];
  if (incidentsPending > 0) out.push(`${incidentsPending} insiden belum tuntas — minta AI triage tiap insiden, eskalasi yang berdampak suara ke ${level === 'pac' ? 'DPC' : 'DPW'} hari ini.`);
  if (proposalsPending > 0) out.push(`${proposalsPending} usulan menunggu — jalankan analisis AI (urgensi/capaian/serapan/keselarasan) dan kelompokkan P1→P3 sebelum diusulkan naik.`);
  if (dpsCoverage !== null && dpsCoverage < 100) out.push(`Cakupan DPS ${dpsCoverage.toFixed(0)}% — instruksikan coklit terfokus TPS belum ter-cover; laporkan selisih DPS→DPT ke ${level === 'pac' ? 'DPC' : 'DPW'}.`);
  if (skEmpty !== null && skEmpty > 0) out.push(`${skEmpty} kursi pengurus BELUM ada SK pengangkatan — minta sekretariat terbitkan SK (atau catat penunjukan sementara) agar rantai komando sah.`);
  if (!out.length) out.push('Tidak ada deviasi kritis — lanjutkan operasi standar; AI memantau terus.');
  return out;
}
