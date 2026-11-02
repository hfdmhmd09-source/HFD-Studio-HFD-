/**
 * «موسيقاي»: ملف موسيقى من جهاز المستخدم كخلفية. يُحفظ في IndexedDB (يبقى بعد إعادة التحميل)
 * ويُحوَّل عند التوليد إلى مخزن بمدة الصوت (تكرار سلس + دخول/خروج تدريجي + تطبيع). بلا أي طلب API.
 */
const DB = 'HFD_CustomMusic';
const ST = 'files';
const KEY = 'main';
const MAX_BYTES = 20 * 1024 * 1024;
const MAX_SECONDS = 15 * 60;

export interface CustomMusicInfo { name: string; size: number; savedAt: number }
interface Stored extends CustomMusicInfo { blob: Blob }

const openDb = (): Promise<IDBDatabase> => new Promise((res, rej) => {
  try {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(ST)) r.result.createObjectStore(ST); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  } catch (e) { rej(e); }
});
const get = async (): Promise<Stored | null> => {
  const db = await openDb();
  return new Promise((res) => {
    const q = db.transaction(ST, 'readonly').objectStore(ST).get(KEY);
    q.onsuccess = () => { db.close(); res((q.result as Stored) || null); };
    q.onerror = () => { db.close(); res(null); };
  });
};
const put = async (v: Stored | null): Promise<void> => {
  const db = await openDb();
  return new Promise((res, rej) => {
    const tx = db.transaction(ST, 'readwrite');
    if (v) tx.objectStore(ST).put(v, KEY); else tx.objectStore(ST).delete(KEY);
    tx.oncomplete = () => { db.close(); res(); };
    tx.onerror = () => { db.close(); rej(tx.error); };
  });
};

let decoded: { at: number; chans: Float32Array[]; sr: number } | null = null;

export async function getCustomMusicInfo(): Promise<CustomMusicInfo | null> {
  try { const s = await get(); return s ? { name: s.name, size: s.size, savedAt: s.savedAt } : null; } catch { return null; }
}
export async function clearCustomMusic(): Promise<void> { decoded = null; try { await put(null); } catch { /* ignore */ } }

const ctxOf = (): AudioContext => new ((window as any).AudioContext || (window as any).webkitAudioContext)();

async function decode(s: Stored) {
  if (decoded && decoded.at === s.savedAt) return decoded;
  const ctx = ctxOf();
  try {
    const ab = await ctx.decodeAudioData(await s.blob.arrayBuffer());
    if (ab.duration > MAX_SECONDS) throw new Error('الملف طويل جداً (الحد 15 دقيقة)');
    const chans: Float32Array[] = [];
    for (let c = 0; c < Math.min(2, ab.numberOfChannels); c++) chans.push(new Float32Array(ab.getChannelData(c)));
    decoded = { at: s.savedAt, chans, sr: ab.sampleRate };
    return decoded;
  } finally { try { ctx.close(); } catch { /* ignore */ } }
}

/** يحفظ الملف بعد التحقق من أنه صوت قابل للقراءة؛ يرمي خطأً بالعربية عند الفشل */
export async function saveCustomMusic(file: File): Promise<CustomMusicInfo> {
  if (!/^audio\//.test(file.type) && !/\.(mp3|wav|m4a|aac|ogg|opus|flac|webm)$/i.test(file.name)) throw new Error('الملف ليس صوتياً');
  if (file.size > MAX_BYTES) throw new Error('الملف كبير (الحد 20MB)');
  const rec: Stored = { blob: file, name: file.name, size: file.size, savedAt: Date.now() };
  try { await decode(rec); } catch (e: any) { decoded = null; throw new Error(e?.message?.includes('طويل') ? e.message : 'تعذّرت قراءة الملف (صيغة غير مدعومة)'); }
  await put(rec);
  return { name: rec.name, size: rec.size, savedAt: rec.savedAt };
}

/** مخزن خلفية بمدة محددة: تكرار بتداخل سلس عند الحدود، دخول/خروج تدريجي، تطبيع 0.5 */
export async function buildCustomBuffer(duration: number, sr: number): Promise<AudioBuffer> {
  const s = await get();
  if (!s) throw new Error('لا يوجد ملف موسيقى محفوظ');
  const d = await decode(s);
  const ctx = ctxOf();
  const n = Math.max(1, Math.floor(sr * duration));
  const buf = ctx.createBuffer(2, n, sr);
  const out = [buf.getChannelData(0), buf.getChannelData(1)];
  const len = d.chans[0].length;
  const ratio = d.sr / sr;
  const X = Math.min(Math.floor(d.sr * 1.5), Math.floor(len * 0.2)); // طول التداخل
  const L = Math.max(1, len - X); // طول الدورة الفعلي
  for (let c = 0; c < 2; c++) {
    const src = d.chans[Math.min(c, d.chans.length - 1)];
    const o = out[c];
    for (let i = 0; i < n; i++) {
      const pos = i * ratio;
      const cyc = Math.floor(pos / L);
      const p = pos - cyc * L;
      const k = Math.floor(p);
      const f = p - k;
      const at = (idx: number) => src[Math.min(len - 1, idx)] || 0;
      let v = at(k) * (1 - f) + at(k + 1) * f;
      if (cyc > 0 && p < X) { // بداية دورة جديدة تمتزج بذيل السابقة
        const w = p / X;
        const tail = at(L + k) * (1 - f) + at(L + k + 1) * f;
        v = v * w + tail * (1 - w);
      }
      o[i] = v;
    }
  }
  let pk = 0;
  for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) { const t = i / sr; const g = Math.min(1, t / 1.5) * Math.min(1, (duration - t) / 2); out[c][i] *= g; const a = Math.abs(out[c][i]); if (a > pk) pk = a; }
  if (pk > 1e-4) { const sc = 0.5 / pk; for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) out[c][i] *= sc; }
  try { ctx.close(); } catch { /* ignore */ }
  return buf;
}
