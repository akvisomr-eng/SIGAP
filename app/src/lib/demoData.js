// Demo seed SIGAP 2029 (dipakai MODE DEMO — data contoh; live mode membaca Supabase)
import kabkotaTargets from '../../../data/targets_kabkota_2029.json';

export { kabkotaTargets };

export const fmt = (n) => (n == null ? '—' : Number(n).toLocaleString('id-ID'));
export const miliar = (n) => (n == null ? '—' : `Rp ${(Number(n) / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`);
export const miliarShort = (n) => (n == null ? '—' : `${(Number(n) / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`);

// 38 kab/kota Jatim (master; kode = BPS; dpc = status DPC; pac = jumlah PAC terdaftar; dpt = est. DPT 2024 backbone, menunggu DPT KPU 2029)
export const KABKOTA = [
  { id: 3501, code: '3501', name: 'Kabupaten Pacitan', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 435000, kursi: null },
  { id: 3502, code: '3502', name: 'Kabupaten Ponorogo', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 766000, kursi: null },
  { id: 3503, code: '3503', name: 'Kabupaten Trenggalek', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 589000, kursi: null },
  { id: 3504, code: '3504', name: 'Kabupaten Tulungagung', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 888000, kursi: null },
  { id: 3505, code: '3505', name: 'Kabupaten Blitar', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 976000, kursi: null },
  { id: 3506, code: '3506', name: 'Kabupaten Kediri', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 1217000, kursi: null },
  { id: 3507, code: '3507', name: 'Kabupaten Malang', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 2175000, kursi: null },
  { id: 3508, code: '3508', name: 'Kabupaten Lumajang', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 872000, kursi: null },
  { id: 3509, code: '3509', name: 'Kabupaten Jember', kind: 'kabupaten', dpc: 'Terverifikasi', pac: 31, dpt: 1962000, kursi: 5 },
  { id: 3510, code: '3510', name: 'Kabupaten Banyuwangi', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 1405000, kursi: null },
  { id: 3511, code: '3511', name: 'Kabupaten Bondowoso', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 658000, kursi: null },
  { id: 3512, code: '3512', name: 'Kabupaten Situbondo', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 582000, kursi: null },
  { id: 3513, code: '3513', name: 'Kabupaten Probolinggo', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 926000, kursi: null },
  { id: 3514, code: '3514', name: 'Kabupaten Pasuruan', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 1331000, kursi: null },
  { id: 3515, code: '3515', name: 'Kabupaten Sidoarjo', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 1659000, kursi: null },
  { id: 3516, code: '3516', name: 'Kabupaten Mojokerto', kind: 'kabupaten', dpc: 'Terverifikasi', pac: 18, dpt: 1112000, kursi: 4 },
  { id: 3517, code: '3517', name: 'Kabupaten Jombang', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 1053000, kursi: null },
  { id: 3518, code: '3518', name: 'Kabupaten Nganjuk', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 928000, kursi: null },
  { id: 3519, code: '3519', name: 'Kabupaten Madiun', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 588000, kursi: null },
  { id: 3520, code: '3520', name: 'Kabupaten Magetan', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 551000, kursi: null },
  { id: 3521, code: '3521', name: 'Kabupaten Ngawi', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 711000, kursi: null },
  { id: 3522, code: '3522', name: 'Kabupaten Bojonegoro', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 1086000, kursi: null },
  { id: 3523, code: '3523', name: 'Kabupaten Tuban', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 976000, kursi: null },
  { id: 3524, code: '3524', name: 'Kabupaten Lamongan', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 1099000, kursi: null },
  { id: 3525, code: '3525', name: 'Kabupaten Gresik', kind: 'kabupaten', dpc: 'Belum', pac: 0, dpt: 1055000, kursi: null },
  { id: 3526, code: '3526', name: 'Kabupaten Bangkalan', kind: 'kabupaten', dpc: 'Terverifikasi', pac: 18, dpt: 825000, kursi: 5 },
  { id: 3527, code: '3527', name: 'Kabupaten Sampang', kind: 'kabupaten', dpc: 'Terverifikasi', pac: 14, dpt: 804000, kursi: 6 },
  { id: 3528, code: '3528', name: 'Kabupaten Pamekasan', kind: 'kabupaten', dpc: 'Terverifikasi', pac: 13, dpt: 691000, kursi: 7 },
  { id: 3529, code: '3529', name: 'Kabupaten Sumenep', kind: 'kabupaten', dpc: 'Terverifikasi', pac: 27, dpt: 850000, kursi: 6 },
  { id: 3571, code: '3571', name: 'Kota Kediri', kind: 'kota', dpc: 'Belum', pac: 0, dpt: 208000, kursi: null },
  { id: 3572, code: '3572', name: 'Kota Blitar', kind: 'kota', dpc: 'Belum', pac: 0, dpt: 111000, kursi: null },
  { id: 3573, code: '3573', name: 'Kota Malang', kind: 'kota', dpc: 'Belum', pac: 0, dpt: 621000, kursi: null },
  { id: 3574, code: '3574', name: 'Kota Probolinggo', kind: 'kota', dpc: 'Belum', pac: 0, dpt: 175000, kursi: null },
  { id: 3575, code: '3575', name: 'Kota Pasuruan', kind: 'kota', dpc: 'Belum', pac: 0, dpt: 150000, kursi: null },
  { id: 3576, code: '3576', name: 'Kota Mojokerto', kind: 'kota', dpc: 'Terverifikasi', pac: 3, dpt: 104000, kursi: 1 },
  { id: 3577, code: '3577', name: 'Kota Madiun', kind: 'kota', dpc: 'Belum', pac: 0, dpt: 138000, kursi: null },
  { id: 3578, code: '3578', name: 'Kota Surabaya', kind: 'kota', dpc: 'Belum', pac: 0, dpt: 1965000, kursi: null },
  { id: 3579, code: '3579', name: 'Kota Batu', kind: 'kota', dpc: 'Belum', pac: 0, dpt: 151000, kursi: null },
];
export const DPT_TOTAL = KABKOTA.reduce((a, r) => a + r.dpt, 0);

// Program (skema service.program) + anggaran (money.budget_line + money.expense)
export const PROGRAMS = [
  { id: 1, code: 'PRG-001', name: 'Safari Madura 4/4: sosialisasi 9.000 TPS', status: 'berjalan', lead: 'DPC Bangkalan', starts_on: '2026-09-01', ends_on: '2027-03-31', planned: 2400000000, spent: 860000000, category: 'Infrastruktur', progress: 58, target: 'Madura: 9.000 TPS disosialisasikan sebelum 2029' },
  { id: 2, code: 'PRG-002', name: 'Koperasi & UMKM pesantren (Pamekasan–Sumenep)', status: 'berjalan', lead: 'DPC Pamekasan', starts_on: '2026-06-01', ends_on: '2027-12-31', planned: 5000000000, spent: 1450000000, category: 'Ekonomi', progress: 31, target: '800 UMKM pesantren Naik kelas di Pamekasan & Sumenep' },
  { id: 3, code: 'PRG-003', name: 'Coklit pantarlih kader (38 kab/kota)', status: 'berjalan', lead: 'DPW', starts_on: '2026-11-15', ends_on: '2027-02-28', planned: 1800000000, spent: 320000000, category: 'Organisasi', progress: 42, target: '38 kab/kota ter-coklit sebelum penetapan DPT' },
  { id: 4, code: 'PRG-004', name: 'Gerakan kader TPS prioritas (212 TPS)', status: 'berjalan', lead: 'DPC Jember', starts_on: '2026-08-01', ends_on: '2028-06-30', planned: 12500000000, spent: 3100000000, category: 'Organisasi', progress: 25, target: '212 TPS prioritas menang mutlak PPP' },
  { id: 5, code: 'PRG-005', name: 'Bantuan hukum & Sengketa Pemilu (Saksi ahli)', status: 'berjalan', lead: 'DPW + DPC', starts_on: '2026-01-01', ends_on: '2029-12-31', planned: 3000000000, spent: 400000000, category: 'Hukum', progress: 13, target: '0 putusan merugikan di 2029 (PHPU/Bawaslu)' },
  { id: 6, code: 'PRG-006', name: 'Pelatihan saksi C1 (600 orang)', status: 'berjalan', lead: 'DPW', starts_on: '2026-10-01', ends_on: '2027-08-31', planned: 900000000, spent: 110000000, category: 'Pendidikan', progress: 12, target: '600 saksi C1 kompeten & tersertifikasi' },
  { id: 7, code: 'PRG-007', name: 'Beasiswa santri berprestasi (Madura)', status: 'berjalan', lead: 'DPC Sumenep', starts_on: '2026-07-01', ends_on: '2030-06-30', planned: 6000000000, spent: 750000000, category: 'Sosial', progress: 18, target: '400 santri beasiswa • penguatan basis' },
  { id: 8, code: 'PRG-008', name: 'Digitalisasi rekap C1 & DPC/PAC OPS CENTER', status: 'berjalan', lead: 'DPW', starts_on: '2026-05-01', ends_on: '2027-04-30', planned: 1500000000, spent: 980000000, category: 'Teknologi', progress: 65, target: 'Rekap C1 digital di 6 wilayah terdata' },
];
export const TOTAL_BUDGET = PROGRAMS.reduce((a, p) => a + p.planned, 0);
export const TOTAL_SPENT = PROGRAMS.reduce((a, p) => a + p.spent, 0);

// Aspirasi masyarakat (skema field.ticket)
export const ASPIRASI = [
  { id: 1, ticket_no: 'SP-2026-0001', category: 'infrastruktur', electoral_area_id: null, dapil: 'BK4', subject: 'Jalan rusak Blega–Galis 4,2 km', status: 'diproses', priority: 2, opened_at: '2026-09-14T08:00:00Z' },
  { id: 2, ticket_no: 'SP-2026-0002', category: 'kesehatan', dapil: 'PM3', subject: 'Puskesmas Pasean kurang nakes', status: 'baru', priority: 2, opened_at: '2026-11-02T09:30:00Z' },
  { id: 3, ticket_no: 'SP-2026-0003', category: 'ekonomi', dapil: 'SG2', subject: 'Pasar Klampis revitalisasi lapak', status: 'diproses', priority: 3, opened_at: '2026-08-22T07:10:00Z' },
  { id: 4, ticket_no: 'SP-2026-0004', category: 'pendidikan', dapil: 'SM6', subject: 'Ruang kelas SDN Gapura roboh', status: 'baru', priority: 1, opened_at: '2026-12-01T10:15:00Z' },
  { id: 5, ticket_no: 'SP-2026-0005', category: 'lingkungan', dapil: 'JE1', subject: 'Drainase Ajung banjir tahunan', status: 'selesai', priority: 2, opened_at: '2026-05-11T13:00:00Z' },
  { id: 6, ticket_no: 'SP-2026-0006', category: 'keagamaan', dapil: 'PM4', subject: 'Rehab musala Kadur', status: 'diproses', priority: 3, opened_at: '2026-10-05T06:40:00Z' },
  { id: 7, ticket_no: 'SP-2026-0007', category: 'infrastruktur', dapil: 'KR5', subject: 'Jembatan Mojoanyar–Mojosari', status: 'baru', priority: 2, opened_at: '2026-11-28T08:20:00Z' },
  { id: 8, ticket_no: 'SP-2026-0008', category: 'ekonomi', dapil: 'SM5', subject: 'Akses modal UMKM nelayan Batu Putih', status: 'diproses', priority: 2, opened_at: '2026-09-30T15:00:00Z' },
];

// Usulan program (skema service.program_proposal)
export const PROPOSALS = [
  { id: 1, code: 'UP-2026-001', title: 'Ambulans desa gratis Bangkalan timur', regency_id: 3526, category: 'kesehatan', beneficiary_est: 45000, budget_proposed: 900000000, proposed_by_name: 'PAC Blega', proposed_by_unit: 'DPC Bangkalan', status: 'dipertimbangkan', created_at: '2026-11-20T02:00:00Z' },
  { id: 2, code: 'UP-2026-002', title: 'Pasar nelayan Dungkek (hilang pendapatan)', regency_id: 3529, category: 'ekonomi', beneficiary_est: 12000, budget_proposed: 1800000000, proposed_by_name: 'PAC Dungkek', proposed_by_unit: 'DPC Sumenep', status: 'diajukan', created_at: '2026-12-03T04:30:00Z' },
  { id: 3, code: 'UP-2026-003', title: 'Bimtek UMKM digital 2029', regency_id: 3516, category: 'ekonomi', beneficiary_est: 8000, budget_proposed: 350000000, proposed_by_name: 'PAC Mojosari', proposed_by_unit: 'DPC Mojokerto', status: 'disetujui', created_at: '2026-10-12T08:10:00Z' },
  { id: 4, code: 'UP-2026-004', title: 'Program air bersih pesisir Sepulu', regency_id: 3526, category: 'infrastruktur', beneficiary_est: 28000, budget_proposed: 2500000000, proposed_by_name: 'PAC Sepulu', proposed_by_unit: 'DPC Bangkalan', status: 'diajukan', created_at: '2026-12-06T02:30:00Z' },
  { id: 5, code: 'UP-2026-005', title: 'Khitan massal pra-pemilu Madura', regency_id: 3527, category: 'kesehatan', beneficiary_est: 1500, budget_proposed: 150000000, proposed_by_name: 'DPC Sampang', proposed_by_unit: 'DPC Sampang', status: 'ditolak', created_at: '2026-09-01T05:00:00Z' },
];

// TPS & hasil real-time (skema ref.tps + field.tps_result)
export const TPS_MASTER = [
  { id: 1001, code: 'TPS-001', name: 'TPS 014 Blega 1', regency: '3526', desa: 'Blega', dpt_count: 312 },
  { id: 1002, code: 'TPS-002', name: 'TPS 007 Pasean 2', regency: '3528', desa: 'Pasean', dpt_count: 287 },
  { id: 1003, code: 'TPS-003', name: 'TPS 003 Dungkek 1', regency: '3529', desa: 'Dungkek', dpt_count: 340 },
  { id: 1004, code: 'TPS-004', name: 'TPS 011 Mojosari 4', regency: '3516', desa: 'Mojosari', dpt_count: 298 },
  { id: 1005, code: 'TPS-005', name: 'TPS 021 Kaliwates 2', regency: '3509', desa: 'Kaliwates', dpt_count: 325 },
];
export const TPS_RESULTS = [
  { id: 1, tps_id: 1001, tps: 'TPS-001', regency_id: 3526, party: 'PPP', votes: 96, source: 'saksi_app', status: 'verified', entered_at: '2029-04-17T14:22:00Z' },
  { id: 2, tps_id: 1002, tps: 'TPS-002', regency_id: 3528, party: 'PPP', votes: 121, source: 'saksi_app', status: 'verified', entered_at: '2029-04-17T14:05:00Z' },
  { id: 3, tps_id: 1003, tps: 'TPS-003', regency_id: 3529, party: 'PPP', votes: 44, source: 'saksi_app', status: 'pending', entered_at: '2029-04-17T13:58:00Z' },
  { id: 4, tps_id: 1004, tps: 'TPS-004', regency_id: 3516, party: 'PPP', votes: 78, source: 'import_excel', status: 'verified', entered_at: '2029-04-17T13:40:00Z' },
  { id: 5, tps_id: 1005, tps: 'TPS-005', regency_id: 3509, party: 'PPP', votes: 55, source: 'saksi_app', status: 'pending', entered_at: '2029-04-17T13:31:00Z' },
];

// Tim sukses (skema field.page_worker disederhanakan)
export const TIM_SUKSES = [
  { id: 1, nama: 'H. Subaidi', peran: 'Koordinator Saksi', wilayah: 'Bangkalan', tps_count: 2134, status: 'Aktif' },
  { id: 2, nama: 'Ny. Robiah', peran: 'Kader Coklit', wilayah: 'Pamekasan', tps_count: 1051, status: 'Aktif' },
  { id: 3, nama: 'Moh. Hosen', peran: 'Relawan Digital', wilayah: 'Sampang', tps_count: 980, status: 'Aktif' },
  { id: 4, nama: 'Siti Aminah', peran: 'Penggerak PAC', wilayah: 'Sumenep', tps_count: 1290, status: 'Aktif' },
  { id: 5, nama: 'A. Wafa', peran: 'Koordinator Ranting', wilayah: 'Mojokerto', tps_count: 640, status: 'Aktif' },
  { id: 6, nama: 'Lukman Hakim', peran: 'Saksi C1', wilayah: 'Jember', tps_count: 1521, status: 'Aktif' },
];
