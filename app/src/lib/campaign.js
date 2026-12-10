// Modul Kampanye & Audiens — Rp 0,- (tanpa gateway berbayar) dengan struktur siap-upgrade ke gateway.
// Jalur gratis: wa.me / sms: / mailto: / share medsos / copy-paste (user klik sendiri — legal & etis).
// Gateway berbayar (Fonnte, WhatsApp Cloud API, Twilio) disediakan sebagai provider opsional — aktif bila API key diisi di Pengaturan.

export const CAMPAIGN_CATEGORIES = ['Selamat pagi', 'Doa & Jumat', 'Motivasi & afirmasi', 'Edukasi pemilih', 'Ajakan coklit/cek DPT', 'Ucapan & perayaan', 'Terima kasih', 'Relawan & saksi'];

export const DEFAULT_TEMPLATES = [
  { id: 't1', category: 'Selamat pagi', text: 'Assalamu’alaikum {nama}. Selamat pagi dari {daerah} — semoga hari ini lancar, sehat, dan penuh berkah. Salam hangat, PPP Jawa Timur.' },
  { id: 't2', category: 'Doa & Jumat', text: 'Selamat pagi {nama}, Jumu’ah mubarak dari {daerah}. Semoga silaturahmi kita memperkuat ukhuwah dan negeri ini dipimpin yang amanah. Aamiin ya Rabbal ‘Alamin. — PPP Jatim' },
  { id: 't3', category: 'Motivasi & afirmasi', text: '{nama}, hari ini pilih menjadi yang baik: sholat tepat waktu, jujur dalam kerja, dan jaga amanat. PPP berkomitmen hadir untuk umat dan bangsa. Salam.' },
  { id: 't4', category: 'Edukasi pemilih', text: '{nama}, ingat ya — cek status anda di cekdptonline.kpu.go.id. Pastikan nama terdaftar di TPS terdekat. Butuh bantuan? Balas pesan ini. — Relawan PPP {daerah}' },
  { id: 't5', category: 'Ajakan coklit/cek DPT', text: 'Assalamualaikum {nama}, tim coklit PPP {daerah} berkeliling pekan ini. Mohon sediakan KTP-el untuk dicocokkan datanya. Terima kasih atas kerjasamanya!' },
  { id: 't6', category: 'Ucapan & perayaan', text: '{nama}, menyambut {perayaan} — PPP sekeluarga mengucapkan {ucapan}. Semoga dilimpahi kebaikan dan keselamatan. Aamiin.' },
  { id: 't7', category: 'Terima kasih', text: '{nama}, terima kasih atas dukungan dan doa-doanya untuk PPP di {daerah}. Amanah ini kami jaga dengan kerja nyata. Sampai jumpa di kegiatan berikutnya!' },
  { id: 't8', category: 'Relawan & saksi', text: '{nama}, terima kasih sudah menjadi relawan PPP di {daerah}. Ingat: {tanggal} latihan saksi di sekretariat DPC. Bawa KTP dan semangat!' },
  { id: 't9', category: 'Motivasi & afirmasi', text: 'Pagi {nama}! “Setiap suara adalah amanah.” Mari kita pastikan warga {daerah} hadir ke TPS dan memilih dengan nurani. — PPP' },
  { id: 't10', category: 'Edukasi pemilih', text: '{nama}, tahukah anda? Saksi PPP berhak mendapat C1 di TPS. Jika anda melihat pelanggaran 14 Februari 2029 (atau hari-H), lapor ke posko PPP {daerah}.' },
];

export const SEGMENTS = ['Santri & pesantren', 'Nelayan', 'Petani & peternak', 'UMKM & pedagang', 'Pemuda & mahasiswa', 'Ibu rumah tangga', 'Buruh', 'Kader & saksi', 'Umum'];

// Variabel yang bisa dipakai: {nama} {daerah} {perayaan} {ucapan} {tanggal}
export function applyTemplate(text, vars) {
  return String(text).replace(/\{(nama|daerah|perayaan|ucapan|tanggal)\}/g, (_, k) => vars[k] || `{${k}}`);
}

// ---------- Jalur gratis ----------
export const waLink = (phone, message) => `https://wa.me/${String(phone).replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;
export const smsLink = (phone, message) => `sms:${String(phone).replace(/[^+0-9]/g, '')}?&body=${encodeURIComponent(message)}`;
export const mailtoLink = (email, subject, body) => `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
export const xShareLink = (text) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
export const fbShareLink = (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;

// ---------- Provider berbayar (opsional; aktif bila kredensial diisi di Pengaturan) ----------
export const PAID_PROVIDERS = [
  { id: 'fonnte', name: 'Fonnte (WhatsApp Gateway, ID)', docs: 'fonnte.com', env: 'VITE_FONNTE_TOKEN', note: 'Populer di Indonesia; mulai dari paket gratis/terbatas. Cocok untuk broadcast terdaftar & personal.' },
  { id: 'wa_cloud', name: 'WhatsApp Cloud API (Meta resmi)', docs: 'developers.facebook.com/docs/whatsapp', env: 'VITE_WA_CLOUD_TOKEN + VITE_WA_PHONE_ID', note: 'Resmi dari Meta; perlu verifikasi bisnis & template approved; biaya per conversation.' },
  { id: 'twilio', name: 'Twilio (SMS/WhatsApp internasional)', docs: 'twilio.com', env: 'VITE_TWILIO_SID + VITE_TWILIO_TOKEN + VITE_TWILIO_FROM', note: 'Global; biaya per pesan; butuh nomor terdaftar.' },
  { id: 'onesender', name: 'OneSender / WA lokal lainnya', docs: '—', env: 'VITE_CUSTOM_GATEWAY_URL + VITE_CUSTOM_GATEWAY_TOKEN', note: 'Gateway HTTP generik: POST {to, message} — sesuaikan di Pengaturan.' },
];

export async function sendViaPaidProvider(providerId, { to, message }, creds) {
  if (!creds?.url && !creds?.token) throw new Error('Kredensial gateway belum diisi. Buka Pengaturan → Gateway Kampanye (Berbayar) untuk mengaktifkan.');
  // Contoh implementasi generic: POST JSON {to, message} ke URL yang dikonfigurasi.
  const url = creds.url || (providerId === 'fonnte' ? 'https://api.fonnte.com/send' : null);
  if (!url) throw new Error('URL gateway tidak dikonfigurasi untuk provider ini.');
  const res = await fetch(url, { method: 'POST', headers: { Authorization: creds.token || '', 'Content-Type': 'application/json' }, body: JSON.stringify({ target: to, message }) });
  if (!res.ok) throw new Error('Gateway menolak: HTTP ' + res.status);
  return res.json();
}
