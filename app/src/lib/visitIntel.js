// visitIntel.js — Modul Kunjungan & Rekrut (Visit Intelligence) SIGAP 2029
// Satu sumber data untuk PORTAL RELAWAN + dashboard PAC/DPC/PROVINSI.
// Local-first (demo) dengan write-through ke Supabase bila LIVE; AI = heuristik lokal (keputusan akhir manusia).
import { demoMode, schemaTable } from './supabase.js';
import { KABKOTA } from './demoData.js';

const LS = { p: 'sigap_vi_prospects', v: 'sigap_vi_visits', c: 'sigap_vi_costs', x: 'sigap_vi_caps', r: 'sigap_vi_roster', e: 'sigap_vi_events', dup: 'sigap_vi_dup_rejected', my: 'sigap_vi_my_skills' };
const loadJ = (k, f) => { try { const raw = localStorage.getItem(k); return raw ? JSON.parse(raw) : f; } catch { return f; } };
const saveJ = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* penuh */ } };
export const rp = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
export const fmtDate = (iso) => { try { return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return iso; } };
export const normPhone = (s) => String(s || '').replace(/[^0-9]/g, '');
export const hashReceipt = (dataUrl) => { // djb2 fingerprint — deteksi nota kembar
  const s = String(dataUrl || ''); const step = Math.max(1, Math.floor(s.length / 40000));
  let h = 5381; for (let i = 0; i < s.length; i += step) { h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; }
  return 'fp' + h.toString(16);
};

// ============ BATAS BIAYA PER DAERAH (harganya beda antar daerah) ============
export const DEFAULT_CAP = 50000;
export const getCaps = () => { const c = loadJ(LS.x, null); return c && typeof c === 'object' ? { default: DEFAULT_CAP, ...c, byRegion: { ...(c.byRegion || {}) } } : { default: DEFAULT_CAP, byRegion: {} }; };
export const saveCaps = (caps) => saveJ(LS.x, caps);
export const capFor = (caps, regencyId) => Number(caps?.byRegion?.[String(regencyId)] ?? caps?.default ?? DEFAULT_CAP);
export const setRegionCap = (regencyId, amount) => { const c = getCaps(); const v = Math.max(0, Number(amount) || 0); if (regencyId === 'default') c.default = v; else c.byRegion = { ...c.byRegion, [String(regencyId)]: v }; saveCaps(c); return c; };

// ============ AI LOKAL: skor prospek (0–100) — rekomendasi, bukan keputusan ============
const AUD_BASE = { calon_relawan: 45, tokoh_agama: 42, tokoh_adat: 40, komunitas: 35, tokoh_perangkat: 30, perangkat: 30, simpatisan: 28, pemilih: 12 };
const HOT_WORDS = ['harga', 'sembako', 'umkm', 'lapangan kerja', 'beasiswa', 'sekolah', 'listrik', 'air bersih', 'pertanian', 'tani', 'bantuan', 'sekolah', 'pesantren', 'modal'];
const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
export function scoreProspect({ audience_type = 'simpatisan', stance = 'netral', influence = 1, isu = '', consent = false, mode = 'door_to_door' } = {}) {
  const reasons = [];
  let s = AUD_BASE[audience_type] ?? 28;
  reasons.push(`Audiens ${audience_type.replace(/_/g, ' ')} (+${AUD_BASE[audience_type] ?? 28})`);
  const stancePts = { pro: 25, netral: 10, belum_tahu: 0, kontra: -20 }[stance] ?? 0;
  s += stancePts; reasons.push(`Sikap ${stance.replace(/_/g, ' ')} (${stancePts >= 0 ? '+' : ''}${stancePts})`);
  const inf = Math.max(1, Math.min(5, Number(influence) || 1));
  s += inf * 5; reasons.push(`Pengaruh ${inf}/5 (+${inf * 5})`);
  const isuLow = String(isu || '').toLowerCase();
  const hot = HOT_WORDS.filter((w) => isuLow.includes(w));
  if (hot.length) { s += 10; reasons.push(`Isu hangat: ${hot.slice(0, 3).join(', ')} (+10)`); }
  if (!isuLow.trim()) { s -= 6; reasons.push('Isu belum terekam (-6)'); }
  if (consent) { s += 8; reasons.push('Bersedia direkam/dihubungi (+8)'); }
  if (mode === 'pengajian' || mode === 'musyawarah' || mode === 'community') { s += 4; reasons.push('Ketemu via forum komunitas (+4)'); }
  s = clamp(s);
  const tier = s >= 70 ? 'P1' : s >= 45 ? 'P2' : 'P3';
  const skill = /umkm|harga|modal|usaha/.test(isuLow) ? 'ekonomi' : /pesantren|pengajian|ustad|ulama|masjid/.test(isuLow) ? 'agama' : /adat|budaya|tradisi/.test(isuLow) ? 'adat' : /app|data|c1|digital/.test(isuLow) ? 'teknis' : 'komunikasi';
  const nextStep = tier === 'P1' ? 'Follow-up ≤7 hari oleh relawan + koordinator PAC; siapkan form rekrut/verifikasi lapangan'
    : tier === 'P2' ? 'Follow-up ≤14 hari; undang ke pembinaan PAC terdekat; evaluasi sikap'
    : 'Pantau berkala saat kegiatan wilayah; jangan habiskan sumber daya';
  const reason = reasons.join(' • ');
  return { score: s, tier, reason, nextStep, skill };
}

// ============ MODE & TAHAP ============
export const VISIT_MODES = [
  ['door_to_door', '🚪 Door-to-door (rumah ke rumah)'], ['community', '🏘️ Forum warga / RT-RW'], ['pengajian', '🕌 Pengajian / pesantren'],
  ['warung', '☕ Warung kopi / angkringan'], ['pasar', '🛒 Pasar / toko'], ['musyawarah', '🤝 Musyawarah desa'], ['telepon', '📞 Telepon / WA call'], ['lainnya', '✏️ Lainnya'],
];
export const STAGES = [['baru', 'Baru'], ['followup1', 'Follow-up 1'], ['followup2', 'Follow-up 2'], ['rekrut', 'JADI RELAWAN'], ['simpatisan', 'Simpatisan'], ['tidak', 'Tidak prospektif'], ['arsip', 'Arsip']];
export const stageLabel = (s) => (STAGES.find(([k]) => k === s) || [s, s])[1];
export const AUD_TYPES = [['calon_relawan', 'Calon relawan'], ['simpatisan', 'Simpatisan'], ['tokoh_agama', 'Tokoh agama'], ['tokoh_adat', 'Tokoh adat'], ['perangkat', 'Perangkat desa'], ['komunitas', 'Komunitas'], ['pemilih', 'Pemilih biasa']];
export const SKILLS = ['komunikasi', 'jaringan tokoh', 'agama', 'adat', 'ekonomi', 'teknis pemilu', 'logistik', 'dokumentasi', 'medsos', 'bahasa Madura', 'bahasa Jawa', 'kaderisasi'];

// ============ DATASET DEMO (fiktif, diberi tanda "contoh") ============
const now = () => Date.now();
const seedProspects = () => ([
  { id: 'p1', full_name: 'H. Sulaiman (contoh)', phone: '081212340001', dusun: 'Blega Barat', rt: '02', rw: '03', regencyId: 3526, kecamatan: 'Blega', audience_type: 'tokoh_agama', isu: 'harga sembako & pesantren', stance: 'pro', influence: 5, consent: true, status: 'followup1', created_at: new Date(now() - 6 * 864e5).toISOString(), aiScore: 88, aiTier: 'P1', aiReason: 'Tokoh agama berpengaruh; isu harga & pesantren; pro', aiNextStep: 'Follow-up ≤7 hari — ajak jadi kader pembina PAC Blega', aiSkill: 'agama', assigned_name: 'R. Wahyudi (contoh)', created_by_name: 'Lukman (contoh)' },
  { id: 'p2', full_name: 'Siti Aminah (contoh)', phone: '081312340002', dusun: 'Blega Timur', rt: '01', rw: '02', regencyId: 3526, kecamatan: 'Blega', audience_type: 'calon_relawan', isu: 'lapangan kerja & umkm', stance: 'pro', influence: 3, consent: true, status: 'followup2', created_at: new Date(now() - 13 * 864e5).toISOString(), aiScore: 82, aiTier: 'P1', aiReason: 'Calon relawan; isu ekonomi; pro; pengaruh 3/5', aiNextStep: 'Follow-up lanjutan; verifikasi dokumen & komitmen waktu', aiSkill: 'ekonomi', assigned_name: 'N. Fadilah (contoh)', created_by_name: 'Lukman (contoh)' },
  { id: 'p3', full_name: 'Bpk. Kades Rino (contoh)', phone: '081300000003', dusun: 'Blega Barat', rt: '04', rw: '03', regencyId: 3526, kecamatan: 'Blega', audience_type: 'perangkat', isu: 'jalan desa rusak', stance: 'netral', influence: 4, consent: false, status: 'baru', created_at: new Date(now() - 2 * 864e5).toISOString(), aiScore: 51, aiTier: 'P2', aiReason: 'Perangkat desa; isu infrastruktur; netral', aiNextStep: 'Follow-up ≤14 hari; bangun trust, jangan bicara politik dulu', aiSkill: 'komunikasi', assigned_name: null, created_by_name: 'Lukman (contoh)' },
  { id: 'p4', full_name: 'Mbak Yuni (contoh)', phone: '081345670004', dusun: 'Blega Selatan', rt: '03', rw: '01', regencyId: 3526, kecamatan: 'Blega', audience_type: 'simpatisan', isu: 'bantuan UMKM & modal', stance: 'pro', influence: 2, consent: true, status: 'baru', created_at: new Date(now() - 1 * 864e5).toISOString(), aiScore: 64, aiTier: 'P2', aiReason: 'Simpatisan; isu modal UMKM; pro; pengaruh 2/5', aiNextStep: 'Follow-up ≤14 hari; undang sosialisasi UMKM PAC', aiSkill: 'ekonomi', assigned_name: null, created_by_name: 'Lukman (contoh)' },
  { id: 'p5', full_name: 'Kyai Idris (contoh)', phone: '081234560005', dusun: 'Klompangan', rt: '01', rw: '01', regencyId: 3527, kecamatan: 'Modung', audience_type: 'tokoh_agama', isu: 'pesantren & beasiswa santri', stance: 'pro', influence: 5, consent: true, status: 'rekrut', created_at: new Date(now() - 30 * 864e5).toISOString(), aiScore: 94, aiTier: 'P1', aiReason: 'Kyai sepuh; pro; pengaruh sangat tinggi; isu beasiswa santri', aiNextStep: 'SUDAH REKRUT — jadi penasihat pembinaan PAC Modung', aiSkill: 'agama', assigned_name: 'Tim PAC Modung', created_by_name: 'PAC Modung' },
  { id: 'p6', full_name: 'Pak Dusun Giman (contoh)', phone: '081999990006', dusun: 'Klompangan', rt: '02', rw: '01', regencyId: 3527, kecamatan: 'Modung', audience_type: 'perangkat', isu: 'irigasi sawah', stance: 'kontra', influence: 4, consent: false, status: 'tidak', created_at: new Date(now() - 21 * 864e5).toISOString(), aiScore: 18, aiTier: 'P3', aiReason: 'Kontra; isu irigasi; belum siap diajak', aiNextStep: 'Tidak prospektif untuk saat ini; pantau berkala', aiSkill: 'komunikasi', assigned_name: null, created_by_name: 'PAC Modung' },
  { id: 'p7', full_name: 'Bu Tina Toko (contoh)', phone: '081777770007', dusun: 'Paciran Kota', rt: '05', rw: '02', regencyId: 3521, kecamatan: 'Paciran', audience_type: 'komunitas', isu: 'pasar & toko kelontong, harga barang', stance: 'pro', influence: 4, consent: true, status: 'followup1', created_at: new Date(now() - 9 * 864e5).toISOString(), aiScore: 79, aiTier: 'P1', aiReason: 'Komunitas pasar; pro; pengaruh tinggi; isu harga', aiNextStep: 'Follow-up ≤7 hari; ajak jadi penggerak sektor UMKM PAC', aiSkill: 'ekonomi', assigned_name: null, created_by_name: 'PAC Paciran' },
  { id: 'p8', full_name: 'Mas Andre (contoh)', phone: '081666660008', dusun: 'Paciran Kota', rt: '06', rw: '02', regencyId: 3521, kecamatan: 'Paciran', audience_type: 'calon_relawan', isu: 'medsos & konten digital', stance: 'pro', influence: 3, consent: true, status: 'followup1', created_at: new Date(now() - 4 * 864e5).toISOString(), aiScore: 74, aiTier: 'P1', aiReason: 'Calon relawan digital; pro; isu konten', aiNextStep: 'Follow-up ≤7 hari; uji skill medsos; onboarding relawan digital', aiSkill: 'medsos', assigned_name: null, created_by_name: 'PAC Paciran' },
]);
const seedVisits = () => ([
  { id: 'v1', prospect_id: 'p1', visited_at: new Date(now() - 6 * 864e5).toISOString(), mode: 'pengajian', summary: 'Ketemu setelah pengajian akbar; antusias soal sembako & pesantren.', objections: 'Belum yakin PPP bisa menang', gps: { lat: -7.0482, lng: 113.0085, acc: 12 }, audio: true, photo: null, created_by_name: 'Lukman (contoh)', cost_id: 'c1' },
  { id: 'v2', prospect_id: 'p2', visited_at: new Date(now() - 8 * 864e5).toISOString(), mode: 'door_to_door', summary: 'Kunjungan rumah; diskusi umkm & pelatihan.', objections: 'Waktu luang terbatas', gps: { lat: -7.0512, lng: 113.0102, acc: 9 }, audio: false, photo: null, created_by_name: 'Lukman (contoh)', cost_id: 'c2' },
  { id: 'v3', prospect_id: 'p7', visited_at: new Date(now() - 9 * 864e5).toISOString(), mode: 'pasar', summary: 'Keliling pasar pagi; banyak pedagang pro dengan isu harga.', objections: 'Takut dikait-kaitkan politik praktis', gps: { lat: -6.8819, lng: 112.1078, acc: 15 }, audio: false, photo: null, created_by_name: 'PAC Paciran', cost_id: 'c3' },
]);
const seedCosts = () => ([
  { id: 'c1', visit_id: 'v1', prospect_id: 'p1', regencyId: 3526, kecamatan: 'Blega', category: 'konsumsi', amount: 85000, receipt: true, receipt_hash: 'fpdemo01', status: 'approved', verified_by: 'PAC Blega (contoh)', verified_at: new Date(now() - 5 * 864e5).toISOString(), verify_note: 'Nota konsumsi pengajian — wajar', created_by_name: 'Lukman (contoh)', created_at: new Date(now() - 6 * 864e5).toISOString() },
  { id: 'c2', visit_id: 'v2', prospect_id: 'p2', regencyId: 3526, kecamatan: 'Blega', category: 'transport', amount: 40000, receipt: true, receipt_hash: 'fpdemo02', status: 'approved', verified_by: 'PAC Blega (contoh)', verified_at: new Date(now() - 7 * 864e5).toISOString(), verify_note: 'Bensin motor — wajar', created_by_name: 'Lukman (contoh)', created_at: new Date(now() - 8 * 864e5).toISOString() },
  { id: 'c3', visit_id: 'v3', prospect_id: 'p7', regencyId: 3521, kecamatan: 'Paciran', category: 'konsumsi', amount: 120000, receipt: true, receipt_hash: 'fpdemo03', status: 'pending', verified_by: null, verified_at: null, verify_note: '', created_by_name: 'PAC Paciran', created_at: new Date(now() - 9 * 864e5).toISOString() },
  { id: 'c4', visit_id: null, prospect_id: 'p8', regencyId: 3521, kecamatan: 'Paciran', category: 'konsumsi', amount: 60000, receipt: true, receipt_hash: 'fpdemo04', status: 'pending', verified_by: null, verified_at: null, verify_note: '', created_by_name: 'PAC Paciran', created_at: new Date(now() - 2 * 864e5).toISOString() },
]);
const seedRoster = () => ([
  { id: 'r1', name: 'R. Wahyudi (contoh)', regencyId: 3526, kecamatan: 'Blega', skills: [['agama', 5], ['komunikasi', 4], ['bahasa Madura', 5]] },
  { id: 'r2', name: 'N. Fadilah (contoh)', regencyId: 3526, kecamatan: 'Blega', skills: [['ekonomi', 5], ['medsos', 4], ['komunikasi', 4]] },
  { id: 'r3', name: 'A. Zainuri (contoh)', regencyId: 3526, kecamatan: 'Kwanyar', skills: [['teknis pemilu', 5], ['dokumentasi', 4]] },
  { id: 'r4', name: 'L. Hasanah (contoh)', regencyId: 3527, kecamatan: 'Modung', skills: [['agama', 5], ['kaderisasi', 5], ['bahasa Madura', 4]] },
  { id: 'r5', name: 'D. Saputra (contoh)', regencyId: 3521, kecamatan: 'Paciran', skills: [['medsos', 5], ['dokumentasi', 4], ['komunikasi', 3]] },
  { id: 'r6', name: 'F. Rahma (contoh)', regencyId: 3521, kecamatan: 'Paciran', skills: [['ekonomi', 4], ['jaringan tokoh', 4], ['medsos', 3]] },
  { id: 'r7', name: 'M. Toha (contoh)', regencyId: 3526, kecamatan: 'Bangkalan Kota', skills: [['adat', 5], ['agama', 3], ['komunikasi', 4]] },
  { id: 'r8', name: 'S. Lestari (contoh)', regencyId: 3516, kecamatan: 'Gedeg', skills: [['logistik', 5], ['teknis pemilu', 4], ['ekonomi', 3]] },
]);

export function ensureDemoSeed() {
  if (!demoMode) return;
  if (!loadJ(LS.p, null)) saveJ(LS.p, seedProspects());
  if (!loadJ(LS.v, null)) saveJ(LS.v, seedVisits());
  if (!loadJ(LS.c, null)) saveJ(LS.c, seedCosts());
  if (!loadJ(LS.r, null)) saveJ(LS.r, seedRoster());
}

// ============ CRUD ============
const rid = () => (crypto?.randomUUID ? crypto.randomUUID() : `id${Date.now()}${Math.floor(Math.random() * 1e6)}`);
export const getProspects = (filter = {}) => {
  ensureDemoSeed();
  let rows = loadJ(LS.p, []);
  if (filter.regencyId) rows = rows.filter((r) => Number(r.regencyId) === Number(filter.regencyId));
  if (filter.kecamatan) rows = rows.filter((r) => !r.kecamatan || r.kecamatan === filter.kecamatan);
  return rows.slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
};
export const getVisits = () => { ensureDemoSeed(); return loadJ(LS.v, []); };
export const getCosts = (filter = {}) => {
  ensureDemoSeed();
  let rows = loadJ(LS.c, []);
  if (filter.regencyId) rows = rows.filter((r) => Number(r.regencyId) === Number(filter.regencyId));
  return rows.slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
};
export const getCostsByVisit = (visitId) => getCosts().filter((c) => c.visit_id === visitId);
export const getRoster = () => { ensureDemoSeed(); return loadJ(LS.r, []); };
export const getEvents = () => loadJ(LS.e, []);
const logEvent = (prospect_id, type, detail, by) => { const ev = [{ id: rid(), prospect_id, type, detail, by: by || 'sistem', at: new Date().toISOString() }, ...loadJ(LS.e, [])]; saveJ(LS.e, ev); };
export const getDuplicateCount = () => Number(loadJ(LS.dup, 0));
export const getMySkills = () => loadJ(LS.my, []);
export const saveMySkills = (skills) => saveJ(LS.my, skills);

export function findDuplicate(draft) {
  const rows = getProspects({});
  const ph = normPhone(draft.phone);
  if (ph && ph.length >= 6) {
    const hit = rows.find((r) => normPhone(r.phone) === ph && Number(r.regencyId) === Number(draft.regencyId));
    if (hit) return hit;
  }
  const nm = String(draft.full_name || '').trim().toLowerCase();
  const hit = rows.find((r) => String(r.full_name || '').trim().toLowerCase() === nm && String(r.dusun || '').trim().toLowerCase() === String(draft.dusun || '').trim().toLowerCase() && Number(r.regencyId) === Number(draft.regencyId));
  return hit || null;
}

export function addProspect(draft) {
  const caps = getCaps(); void caps;
  const ai = scoreProspect(draft);
  const p = {
    id: rid(), full_name: String(draft.full_name || '').trim(), phone: String(draft.phone || '').trim(),
    dusun: draft.dusun || '', rt: draft.rt || '', rw: draft.rw || '',
    regencyId: Number(draft.regencyId) || null, kecamatan: draft.kecamatan || '',
    audience_type: draft.audience_type || 'simpatisan', isu: draft.isu || '', stance: draft.stance || 'netral',
    influence: Number(draft.influence) || 1, consent: !!draft.consent, status: draft.status || 'baru',
    created_at: new Date().toISOString(), aiScore: ai.score, aiTier: ai.tier, aiReason: ai.reason, aiNextStep: ai.nextstep || ai.nextStep, aiSkill: ai.skill,
    assigned_name: draft.assigned_name || null, created_by_name: draft.created_by_name || 'Relawan',
  };
  const rows = loadJ(LS.p, []); saveJ(LS.p, [p, ...rows]); logEvent(p.id, 'buat', 'Kartu prospek dibuat', p.created_by_name);
  // LIVE: tulis ke Supabase (best-effort)
  if (!demoMode) {
    schemaTable('field', 'prospect').insert({ full_name: p.full_name, phone: p.phone || null, dusun: p.dusun || null, rt: p.rt || null, rw: p.rw || null, regency_id: p.regencyId, isu: p.isu || null, stance: p.stance, influence: p.influence, ai_score: p.aiScore, ai_tier: p.aiTier, ai_reason: p.aiReason, ai_next_step: p.aiNextStep, ai_skill: p.aiSkill, consent: p.consent, consent_at: p.consent ? new Date().toISOString() : null, status: 'baru' }).then(() => {}).catch(() => {});
  }
  return p;
}

export function addVisit({ prospect_id, mode, summary, objections, gps, audio, photo, cost, created_by_name, regencyId, kecamatan }) {
  const ai = getProspects({}).find((p) => p.id === prospect_id);
  const scoring = ai ? { aiScore: ai.aiScore, aiTier: ai.aiTier, aiReason: ai.aiReason, aiNextStep: ai.aiNextStep } : {};
  const v = { id: rid(), prospect_id, visited_at: new Date().toISOString(), mode: mode || 'door_to_door', summary: summary || '', objections: objections || '', gps: gps || null, audio: !!audio, photo: photo || null, created_by_name: created_by_name || 'Relawan', ...scoring };
  const rows = loadJ(LS.v, []); saveJ(LS.v, [v, ...rows]); logEvent(prospect_id, 'kunjungan', `Kunjungan (${v.mode}) — ${String(summary || '').slice(0, 120)}`, v.created_by_name);
  let createdCost = null;
  if (cost && Number(cost.amount) > 0) {
    createdCost = { id: rid(), visit_id: v.id, prospect_id, regencyId: Number(regencyId) || null, kecamatan: kecamatan || '', category: cost.category || 'konsumsi', amount: Number(cost.amount), receipt: !!cost.receipt, receipt_hash: cost.receipt_hash || null, status: 'pending', verified_by: null, verified_at: null, verify_note: '', created_by_name: created_by_name || 'Relawan', created_at: new Date().toISOString() };
    const costs = loadJ(LS.c, []); saveJ(LS.c, [createdCost, ...costs]);
    if (!demoMode) schemaTable('field', 'visit_cost').insert({ category: createdCost.category, amount: createdCost.amount, receipt_hash: createdCost.receipt_hash, status: 'pending' }).then(() => {}).catch(() => {});
  }
  if (!demoMode) schemaTable('field', 'prospect_visit').insert({ visited_at: v.visited_at, mode: v.mode, summary: v.summary, objections: v.objections, ai_score: v.aiScore ?? null, ai_tier: v.aiTier ?? null, ai_reason: v.aiReason ?? null, ai_next_step: v.aiNextStep ?? null, gps_lat: gps?.lat ?? null, gps_lng: gps?.lng ?? null, gps_accuracy_m: gps?.acc ?? null }).then(() => {}).catch(() => {});
  return { visit: v, cost: createdCost };
}

export function updateCostStatus(id, status, by, note) {
  const rows = loadJ(LS.c, []);
  const next = rows.map((c) => (c.id === id ? { ...c, status, verified_by: by, verified_at: new Date().toISOString(), verify_note: note || '' } : c));
  saveJ(LS.c, next);
  const c = next.find((x) => x.id === id);
  if (c) logEvent(c.prospect_id, status === 'approved' ? 'biaya_disetujui' : 'biaya_ditolak', `${rp(c.amount)} (${c.category}) — ${note || (status === 'approved' ? 'disetujui' : 'ditolak')}`, by);
  if (!demoMode) schemaTable('field', 'visit_cost').update({ status, verify_note: note || null, verified_at: new Date().toISOString() }).eq('id', Number.isFinite(Number(id)) ? Number(id) : -1).then(() => {}).catch(() => {});
  return c;
}
export function advanceStage(prospectId, stage, by) {
  const rows = loadJ(LS.p, []);
  const next = rows.map((p) => (p.id === prospectId ? { ...p, status: stage } : p));
  saveJ(LS.p, next); logEvent(prospectId, 'tahap', `Tahap → ${stageLabel(stage)}`, by || 'PAC');
}
export function assignFollowUp(prospectId, { assigned_name, skill }, by) {
  const rows = loadJ(LS.p, []);
  const next = rows.map((p) => (p.id === prospectId ? { ...p, assigned_name, aiSkill: skill || p.aiSkill, status: p.status === 'baru' ? 'followup1' : p.status } : p));
  saveJ(LS.p, next); logEvent(prospectId, 'tugas', `Follow-up ditugaskan ke ${assigned_name} (skill: ${skill || 'umum'})`, by || 'PAC');
}
export const skillMatch = (skill, regencyId) => {
  const rows = getRoster();
  const norm = String(skill || '').toLowerCase();
  const inRegion = (r) => !regencyId || Number(r.regencyId) === Number(regencyId);
  const scored = rows.map((r) => ({ r, lvl: (r.skills.find(([s]) => s.toLowerCase() === norm) || [, 0])[1] })).filter((x) => x.lvl > 0);
  const local = scored.filter((x) => inRegion(x.r)).sort((a, b) => b.lvl - a.lvl);
  const other = scored.filter((x) => !inRegion(x.r)).sort((a, b) => b.lvl - a.lvl);
  return [...local, ...other];
};
export function viStats(filter = {}) {
  const prospects = getProspects(filter); const costs = getCosts(filter); const visits = getVisits().filter((v) => prospects.some((p) => p.id === v.prospect_id));
  const p1 = prospects.filter((p) => p.aiTier === 'P1').length;
  const rekrut = prospects.filter((p) => p.status === 'rekrut').length;
  const biayaPending = costs.filter((c) => c.status === 'pending');
  const biayaDisetujui = costs.filter((c) => c.status === 'approved');
  const sum = (a) => a.reduce((t, c) => t + Number(c.amount || 0), 0);
  return { total: prospects.length, p1, rekrut, visits: visits.length, biayaPendingCount: biayaPending.length, biayaPending: sum(biayaPending), biayaDisetujui: sum(biayaDisetujui), biayaTotal: sum(costs), dupRejected: getDuplicateCount() };
}
export const regencyName = (id) => (KABKOTA.find((k) => Number(k.id) === Number(id)) || {}).name || `Kab/Kota ${id}`;
