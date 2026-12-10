// Helper bersama portal DPC / PAC — satu sumber kebenaran untuk istilah wilayah & filter data demo/live.
import { PROGRAMS, TIM_SUKSES, ASPIRASI, INCIDENTS, PROPOSALS, TPS_RESULTS } from './demoData.js';
import { dapilToRegency } from './portal.js';

export const kabToken = (kab) => (kab ? String(kab.name).replace(/^(Kabupaten|Kota)\s+/i, '') : '');

// Program relevan untuk satu kab/kota: program lead berisi nama kab ATAU program DPW-wide.
export const progForWilayah = (kab) => {
  if (!kab) return PROGRAMS;
  const t = kabToken(kab).toLowerCase();
  return PROGRAMS.filter((p) => {
    const lead = String(p.lead || '').toLowerCase();
    return lead === 'dpw' || lead.startsWith('dpw') || lead.includes(t);
  });
};

export const timForWilayah = (kab) => {
  if (!kab) return TIM_SUKSES;
  const t = kabToken(kab).toLowerCase();
  const hit = TIM_SUKSES.filter((r) => String(r.wilayah || '').toLowerCase().includes(t));
  return hit; // boleh kosong — wilayah belum punya data tim sukses (belum berarti 0 orang; butuh input)
};

export const aspirasiForWilayah = (kab) => (kab ? ASPIRASI.filter((a) => dapilToRegency(a.dapil) === kab.id) : ASPIRASI);
// insidenForWilayah/tpsForWilayah: panggil dgn (rows, kab) untuk filter hasil useTable live,
// atau dgn (kab) untuk fallback ke seed lokal.
export const insidenForWilayah = (rowsOrKab, maybeKab) => {
  const rows = Array.isArray(rowsOrKab) ? rowsOrKab : INCIDENTS;
  const kab = Array.isArray(rowsOrKab) ? maybeKab : rowsOrKab;
  return kab ? rows.filter((i) => Number(i.regency_id) === kab.id) : rows;
};
export const usulanForWilayah = (kab) => (kab ? PROPOSALS.filter((p) => Number(p.regency_id) === kab.id) : PROPOSALS);
export const tpsForWilayah = (rowsOrKab, maybeKab) => {
  const rows = Array.isArray(rowsOrKab) ? rowsOrKab : TPS_RESULTS;
  const kab = Array.isArray(rowsOrKab) ? maybeKab : rowsOrKab;
  return kab ? rows.filter((r) => Number(r.regency_id) === kab.id) : rows;
};

// Target 2029 per dapil dari kabkotaTargets (Sainte-Laguë; 6 wilayah tervalidasi) — filter ke satu kab.
export const targetsForWilayah = (kabkotaTargets, kab) => {
  if (!kab) return [];
  const t = kabToken(kab).toLowerCase();
  return (kabkotaTargets?.dapil || []).filter((r) => String(r.regency || '').toLowerCase().includes(t));
};


// Contoh daftar kecamatan (demo; live mengambil dari ref.subdistrict)
export const CONTOH_KECAMATAN = {
  3526: ['Bangkalan', 'Arosbaya', 'Blega', 'Burneh', 'Kamal', 'Kwanyar', 'Labang', 'Modung', 'Sepulu', 'Socah', 'Tanah Merah', 'Tanjung Bumi', 'Klampis', 'Menganti', 'Sooko', 'Sreseh', 'Kwanyar Barat', 'Tragah'],
  3527: ['Sampang', 'Camplong', 'Pangarengan', 'Sreseh', 'Torjun', 'Torjun Timur', 'Robatal', 'Jrengik', 'Tambelangan', 'Ketapang', 'Banyuates', 'Omben', 'Kedundung', 'Sokobanah'],
  3528: ['Pamekasan', 'Pasean', 'Galis', 'Waru', 'Proppo', 'Pegantenan', 'Kadur', 'Pakong', 'Palengaan', 'Tlanakan', 'Larangan', 'Pademawu', 'Batumarmar'],
  3529: ['Sumenep', 'Dungkek', 'Lenteng', 'Gapura', 'Saronggi', 'Bluto', 'Dasuk', 'Abuyan', 'Kalianget', 'Ganding', 'Guluk-Guluk', 'Batuan', 'Manding', 'Pragaan', 'Nonggunong', 'Gayam', 'Raas', 'Masalembu', 'Kangayan', 'Sapeken', 'Kangean'],
  3516: ['Mojosari', 'Mojoanyar', 'Jetis', 'Trowulan', 'Pacet', 'Trawas', 'Kutorejo', 'Pungging', 'Bangsal', 'Puri', 'Gedeg', 'Kemlagi', 'Dlanggu', 'Gondang', 'Sooko'],
  3509: ['Kaliwates', 'Patrang', 'Ajung', 'Arjasa', 'Sumbersari', 'Sumberbaru', 'Rambipuji', 'Bangsalsari', 'Panti', 'Pakusari', 'Balung', 'Puger', 'Ambulu', 'Wuluhan', 'Silo', 'Ledokombo', 'Jelbuk', 'Sukorambi', 'Mayang', 'Mumbulsari', 'Tempurejo', 'Tanggul', 'Kencong', 'Gumukmas'],
  3576: ['Prajuritkulon', 'Magersari', 'Kranggan'],
};

export const fmtVote = (n) => (n == null ? '—' : Number(n).toLocaleString('id-ID'));
