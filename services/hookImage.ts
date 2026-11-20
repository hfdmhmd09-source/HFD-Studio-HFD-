/* صور الهوك: آخر 10 صور تُحفظ في IndexedDB (JPEG ≤1280px) وتبقى بعد تحديث الصفحة. بلا أي طلب API */
const DB = 'HFD_HookImg';
const ST = 'img';
const MAX = 10;
export interface HookImg { id: string; url: string; ts: number }

const open = () => new Promise<IDBDatabase>((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore(ST, { keyPath: 'id' }); };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((res, rej) => {
      const r = fn(db.transaction(ST, mode).objectStore(ST));
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  } finally { db.close(); }
}
const hashOf = (s: string) => {
  let h = 2166136261;
  const n = s.length;
  const step = Math.max(1, Math.floor(n / 4000));
  for (let i = 0; i < n; i += step) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `${n.toString(36)}_${(h >>> 0).toString(36)}`;
};
const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const im = new Image();
  if (/^https?:/i.test(src)) im.crossOrigin = 'anonymous';
  im.onload = () => res(im);
  im.onerror = () => rej(new Error('img'));
  im.src = src;
});

export async function listHookImgs(): Promise<HookImg[]> {
  const all = await run<HookImg[]>('readonly', (s) => s.getAll());
  return (all || []).sort((a, b) => b.ts - a.ts);
}
export async function removeHookImg(id: string): Promise<void> { await run('readwrite', (s) => s.delete(id)); }

/** يضيف صورة (رابط أو ملف) مصغّرة إلى القائمة ويعيد معرّفها؛ يرمي خطأ إن تعذّر قراءتها (مثل موقع خارجي بلا CORS) */
export async function addHookImg(src: string | Blob): Promise<string> {
  const blobUrl = typeof src === 'string' ? '' : URL.createObjectURL(src);
  try {
    const im = await loadImg(blobUrl || (src as string));
    const w0 = im.naturalWidth, h0 = im.naturalHeight;
    if (!w0 || !h0) throw new Error('empty');
    const k = Math.min(1, 1280 / Math.max(w0, h0));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w0 * k)); cv.height = Math.max(1, Math.round(h0 * k));
    cv.getContext('2d')!.drawImage(im, 0, 0, cv.width, cv.height);
    const url = cv.toDataURL('image/jpeg', 0.86);
    const id = hashOf(url);
    await run('readwrite', (s) => s.put({ id, url, ts: Date.now() } as HookImg));
    const all = await listHookImgs();
    for (const old of all.slice(MAX)) await removeHookImg(old.id);
    return id;
  } finally { if (blobUrl) URL.revokeObjectURL(blobUrl); }
}

// الصورة الحالية جاهزة للرسم المتزامن
let curId = '';
let curImg: HTMLImageElement | null = null;
let want = '';
export const hookImageNow = (): HTMLImageElement | null => curImg;
export async function ensureHookImage(id: string): Promise<HTMLImageElement | null> {
  want = id;
  if (!id) { curId = ''; curImg = null; return null; }
  if (id === curId && curImg) return curImg;
  const rec = await run<HookImg | undefined>('readonly', (s) => s.get(id));
  if (!rec?.url) { if (want === id) { curId = ''; curImg = null; } return null; }
  const im = await loadImg(rec.url);
  if (want === id) { curId = id; curImg = im; }
  return im;
}
