// offlineQueue.js — antrean laporan relawan OFFLINE, terenkripsi penuh.
//
// • Setiap laporan (C1/insiden) — termasuk foto bukti — dibungkus envelope
//   AES-256-GCM (cryptoVault) SEBELUM ditulis ke penyimpanan perangkat.
// • Utama: IndexedDB (`sigap-offline`, store `reports`). Bila IndexedDB tidak
//   tersedia, fallback ke localStorage tetapi TETAP TERENKRIPSI (`sigap_relawan_queue_enc`) — tidak pernah plaintext.
// • Migrasi otomatis: antrean plaintext lama (`sigap_relawan_queue`) dienkripsi
//   ke brankas lalu key localStorage lama dihapus.
// • Resi sinkron (`sigap_relawan_receipts`) hanya berisi id/kind/waktu — tanpa konten.

import { encryptJson, decryptJson, isEnvelope } from './cryptoVault.js';

const DB_NAME = 'sigap-offline';
const DB_VERSION = 1;
const STORE = 'reports';
const LS_FALLBACK = 'sigap_relawan_queue_enc';
const LS_RECEIPTS = 'sigap_relawan_receipts';
const LS_LEGACY = 'sigap_relawan_queue';

// ---------- IndexedDB helpers (graceful) ----------
function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no-idb'));
    const rq = indexedDB.open(DB_NAME, DB_VERSION);
    rq.onupgradeneeded = () => {
      const db = rq.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    rq.onsuccess = () => resolve(rq.result);
    rq.onerror = () => reject(rq.error || new Error('Gagal membuka penyimpanan offline'));
  });
}

const withDb = async (fn) => {
  const db = await openDb();
  try { return await fn(db); } finally { db.close(); }
};

const idbAll = () => withDb((db) => new Promise((resolve, reject) => {
  const rq = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
  rq.onsuccess = () => resolve(rq.result || []);
  rq.onerror = () => reject(rq.error || new Error('Gagal membaca antrean'));
}));

const idbPut = (rec) => withDb((db) => new Promise((resolve, reject) => {
  const tx = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).put(rec);
  tx.oncomplete = resolve;
  tx.onerror = () => reject(tx.error || new Error('Gagal menyimpan antrean'));
}));

const idbDelete = (id) => withDb((db) => new Promise((resolve, reject) => {
  const tx = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).delete(id);
  tx.oncomplete = resolve;
  tx.onerror = () => reject(tx.error || new Error('Gagal menghapus antrean'));
}));

// ---------- localStorage fallback (tetap terenkripsi) ----------
const lsLoad = () => { try { const raw = localStorage.getItem(LS_FALLBACK); const arr = raw ? JSON.parse(raw) : []; return Array.isArray(arr) ? arr : []; } catch { return []; } };
const lsSave = (arr) => { try { localStorage.setItem(LS_FALLBACK, JSON.stringify(arr)); return true; } catch { return false; } };

async function readEnvelopes() {
  try { return await idbAll(); } catch { return lsLoad(); }
}

async function writeEnvelope(rec) {
  try { await idbPut(rec); return true; } catch {
    const arr = lsLoad().filter((x) => x.id !== rec.id);
    return lsSave([...arr, rec]);
  }
}

async function deleteEnvelope(id) {
  try { await idbDelete(id); } catch { /* fallback di bawah */ }
  const arr = lsLoad();
  if (arr.some((x) => x.id === id)) lsSave(arr.filter((x) => x.id !== id));
}

const newId = () => (window.crypto?.randomUUID ? window.crypto.randomUUID() : `r-${Date.now()}-${Math.floor(Math.random() * 1e9)}`);

// ---------- API publik ----------
/** Pindahkan rapor plaintext lama (bila ada) ke brankas terenkripsi, lalu hapus plaintext. */
async function migrateLegacyQueue() {
  let legacy = null;
  try { legacy = JSON.parse(localStorage.getItem(LS_LEGACY) || 'null'); } catch { legacy = null; }
  if (!Array.isArray(legacy) || legacy.length === 0) { try { localStorage.removeItem(LS_LEGACY); } catch {} return; }
  for (const item of legacy) {
    try {
      if (item?.synced) addReceipt(item); // sudah terkirim dulu — cukup resi, jangan simpan konten
      else await enqueueReport({ ...item, synced: false });
    } catch { /* item rusak dilewati, JANGAN dipertahankan plaintext */ }
  }
  try { localStorage.removeItem(LS_LEGACY); } catch {}
}

/** Enkripsi + simpan satu laporan. Mengembalikan record antrean (plaintext utk state React, id stabil). */
export async function enqueueReport(plainItem) {
  const id = plainItem.id != null && typeof plainItem.id === 'string' ? plainItem.id : newId();
  const created_at = plainItem.created_at || new Date().toISOString();
  const envelope = await encryptJson({ ...plainItem, id, created_at });
  const rec = { id, kind: plainItem.kind || 'lainnya', created_at, envelope };
  const stored = await writeEnvelope(rec);
  if (!stored) throw new Error('Penyimpanan perangkat penuh — kosongkan ruang lalu coba lagi');
  return { ...plainItem, id, created_at, synced: !!plainItem.synced };
}

/** Muat semua laporan dari brankas, dekripsi di memori. Migrasi legacy bila perlu. */
export async function loadReports() {
  await migrateLegacyQueue();
  const envelopes = await readEnvelopes();
  const out = [];
  for (const rec of envelopes) {
    try {
      const plain = isEnvelope(rec.envelope) ? await decryptJson(rec.envelope) : rec; // toleransi format lawas
      out.push({ ...plain, id: rec.id || plain.id, created_at: rec.created_at || plain.created_at });
    } catch {
      // envelope rusak/kunci perangkat berbeda — tandai, jangan bocorkan isi
      out.push({ id: rec.id, kind: rec.kind || 'lainnya', created_at: rec.created_at, corrupt: true, synced: false });
    }
  }
  out.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  return out;
}

/** Hapus satu laporan dari brankas (setelah terkirim / atas permintaan pengguna). */
export async function removeReport(id) { await deleteEnvelope(id); }

/** Hapus banyak laporan sekaligus. */
export async function removeReports(ids) { for (const id of ids) await deleteEnvelope(id); }

// ---------- Resi (bebas konten) ----------
export function addReceipt(item) {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_RECEIPTS) || '[]');
    const arr = Array.isArray(raw) ? raw : [];
    arr.push({ id: item.id, kind: item.kind, created_at: item.created_at, synced_at: new Date().toISOString() });
    localStorage.setItem(LS_RECEIPTS, JSON.stringify(arr.slice(-50)));
  } catch { /* abaikan */ }
}

export function listReceipts() {
  try {
    const arr = JSON.parse(localStorage.getItem(LS_RECEIPTS) || '[]');
    return Array.isArray(arr) ? arr.slice().reverse() : [];
  } catch { return []; }
}

/** Status brankas untuk ditampilkan di UI. */
export async function vaultStatus() {
  const ok = typeof window !== 'undefined' && !!window.crypto?.subtle;
  let count = 0;
  try { count = (await readEnvelopes()).length; } catch { count = -1; }
  return { crypto: ok, indexedDB: typeof indexedDB !== 'undefined', stored: count };
}
