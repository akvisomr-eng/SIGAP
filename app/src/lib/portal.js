// Helper bersama untuk Portal DPC / PAC / Relawan — satu sumber data, tiga lensa peran.
// Prefix dapil demo → kode kab/kota (dipakai untuk memfilter aspirasi ke wilayah DPC).
export const DAPIL_PREFIX_REGENCY = { BK: 3526, SG: 3527, PM: 3528, SM: 3529, JE: 3509, KR: 3516, MJ: 3516, PRB: 3513, JB: 3517, GD: 3525, SDR: 3515, BT: 3579, ML: 3507, BWI: 3510, NG: 3518, PB: 3522, TB: 3523, LMG: 3524, WTG: 3519, MGT: 3520, NGW: 3521, TRG: 3503, TLG: 3504, BLT: 3505, KDR: 3506, LMJ: 3508, BNW: 3511, SBD: 3512, KDRK: 3571, BLTK: 3572, MLK: 3573, PBK: 3574, PSK: 3575, MJK: 3576, MND: 3577, SBY: 3578 };
export const dapilToRegency = (dapil) => {
  if (!dapil) return null;
  const up = String(dapil).toUpperCase();
  for (const [pref, code] of Object.entries(DAPIL_PREFIX_REGENCY)) if (up.startsWith(pref)) return code;
  return null;
};

export const loadScope = (key, fallback) => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; } };
export const saveScope = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

// Estimasi kasar jumlah TPS satu wilayah dari est. DPT (±270 pemilih/TPS — untuk perencanaan internal, bukan angka KPU)
export const estTpsFromDpt = (dpt) => Math.max(1, Math.round(Number(dpt || 0) / 270));

export const PEMILU_DATE = new Date('2029-04-17T07:00:00+07:00'); // target hari-H internal — sesuaikan bila PKPU jadwal terbit
export const countdown = (now = new Date()) => {
  const ms = PEMILU_DATE.getTime() - now.getTime();
  if (ms <= 0) return { past: true, text: 'HARI-H / PASCA-PEMILU' };
  const d = Math.floor(ms / 86400000); const h = Math.floor((ms % 86400000) / 3600000); const m = Math.floor((ms % 3600000) / 60000);
  return { past: false, days: d, hours: h, minutes: m, text: `${d} hari ${h} jam ${m} mnt` };
};

// Ambil foto dari input kamera/galeri dan kembalikan dataURL yang diperkecil (maks ~800px, JPEG q0.7)
export const fileToScaledDataUrl = (file, maxSide = 800, quality = 0.7) => new Promise((resolve, reject) => {
  const img = new Image();
  const reader = new FileReader();
  reader.onload = () => {
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = reject;
    img.src = reader.result;
  };
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

export const getGps = () => new Promise((resolve) => {
  if (!('geolocation' in navigator)) return resolve(null);
  navigator.geolocation.getCurrentPosition(
    (pos) => resolve({ lat: +pos.coords.latitude.toFixed(6), lng: +pos.coords.longitude.toFixed(6), acc: Math.round(pos.coords.accuracy) }),
    () => resolve(null),
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
  );
});
