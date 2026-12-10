// cryptoVault.js — kotak brankas kriptografi pada perangkat relawan.
//
// DESAIN KEAMANAN (mode OFFLINE & cadangan mode ONLINE):
//  • AES-256-GCM (authenticated encryption) untuk SEMUA data tersimpan di perangkat
//    (laporan C1, insiden, foto bukti, kunjungan warga).
//  • Kunci 256-bit dibangkitkan sekali per perangkat via crypto.subtle, disimpan
//    NON-EKSTRACTABLE di IndexedDB (`sigap-vault`) — tidak pernah diekspor, tidak
//    bisa dibaca JS sebagai teks, dan tidak ikut ter-backup sebagai teks.
//  • IV acak 12 byte per enkripsi; tag GCM menjamin integritas (anti-tamper).
//  • Tidak ada fallback plaintext: bila WebCrypto/IndexedDB tidak tersedia,
//    penyimpanan LOKAL DITOLAK dan pemanggil menampilkan error yang jelas.
//  • Saat sinkron online, envelope didekripsi HANYA di memori; data terkirim lewat
//    HTTPS/TLS ke Supabase (REST + Storage) dan diamankan RLS. Setelah berhasil,
//    salinan lokal dihapus permanen (hanya resi bebas-konten yang disimpan).
//
// Kunci perangkat bersifat lokal: laporan yang terenkripsi di HP A tidak bisa
// dibuka di HP B — sesuai prinsip data minimization.

const IDB_NAME = 'sigap-vault';
const IDB_STORE = 'keys';
const KEY_ID = 'device-aes-256-gcm-v1';
const ENVELOPE_VERSION = 1;

export const vaultSupported = () =>
  typeof window !== 'undefined' && !!(window.crypto && window.crypto.subtle) && 'indexedDB' in window;

// ---------- Base64 (chunked, aman untuk payload besar) ----------
const toB64 = (bytes) => {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < u8.length; i += CHUNK) bin += String.fromCharCode(...u8.subarray(i, i + CHUNK));
  return btoa(bin);
};
const fromB64 = (s) => {
  const bin = atob(s);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) u8[i] = bin.charCodeAt(i);
  return u8;
};

// ---------- IndexedDB key store ----------
function openKeyDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('IndexedDB tidak tersedia di perangkat ini'));
    const rq = indexedDB.open(IDB_NAME, 1);
    rq.onupgradeneeded = () => {
      const db = rq.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE, { keyPath: 'id' });
    };
    rq.onsuccess = () => resolve(rq.result);
    rq.onerror = () => reject(rq.error || new Error('Gagal membuka brankas kunci'));
  });
}

let keyPromise = null;

async function generateDeviceKey() {
  return window.crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/** Ambil (atau bangkitkan sekali) kunci perangkat non-extractable. */
export function getDeviceKey() {
  if (!keyPromise) {
    keyPromise = (async () => {
      if (!window.crypto?.subtle) throw new Error('WebCrypto tidak tersedia — gunakan koneksi HTTPS/perangkat modern');
      const db = await openKeyDb();
      try {
        const existing = await new Promise((resolve, reject) => {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const rq = tx.objectStore(IDB_STORE).get(KEY_ID);
          rq.onsuccess = () => resolve(rq.result || null);
          rq.onerror = () => reject(rq.error || new Error('Gagal membaca kunci brankas'));
        });
        if (existing?.key) return existing.key;
        const key = await generateDeviceKey();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put({ id: KEY_ID, key, created_at: new Date().toISOString() });
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error || new Error('Gagal menyimpan kunci brankas'));
        });
        return key;
      } finally {
        db.close();
      }
    })().catch((err) => { keyPromise = null; throw err; });
  }
  return keyPromise;
}

// ---------- Envelope: { v, alg, iv, ct } ----------
/** Enkripsi objek apa pun (termasuk dataUrl foto) menjadi envelope JSON. */
export async function encryptJson(payload) {
  const key = await getDeviceKey();
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(payload));
  const ct = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
  return { v: ENVELOPE_VERSION, alg: 'AES-256-GCM', iv: toB64(iv), ct: toB64(ct) };
}

/** Dekripsi envelope kembali ke objek. Melempar error bila data rusak/diubah. */
export async function decryptJson(envelope) {
  if (!envelope || envelope.v !== ENVELOPE_VERSION || !envelope.iv || !envelope.ct) {
    throw new Error('Format envelope tidak dikenal');
  }
  const key = await getDeviceKey();
  const iv = fromB64(envelope.iv);
  const ct = fromB64(envelope.ct);
  const plainBuf = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return JSON.parse(new TextDecoder().decode(plainBuf));
}

/** True bila sebuah nilai sudah berupa envelope (bukan plaintext). */
export const isEnvelope = (x) => !!x && typeof x === 'object' && x.alg === 'AES-256-GCM' && typeof x.ct === 'string';
