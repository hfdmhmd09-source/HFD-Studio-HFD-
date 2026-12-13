// HFD Studio - حفظ فيديو الهاتف المرفوع للمشاهد على الجهاز (IndexedDB) ليبقى بعد تغيير التطبيق أو إعادة التحميل.
// كل الدوال آمنة: أي فشل = «لا نسخة محفوظة» فقط، ويعود السلوك القديم (الصورة) دون إيقاف التطبيق.
import { makeUrl } from './blobUrls';

const DB = 'HFD_LocalVideo', MAX = 20, BUDGET = 300 * 1024 * 1024;
export const lvState = { ready: false }; // true بعد انتهاء الاستعادة (أو بعد أول رفع) فيجوز تنظيف المفاتيح اليتيمة

function open(): Promise<IDBDatabase | null> {
  return new Promise((res) => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('v', { keyPath: 'k' }); d.createObjectStore('m', { keyPath: 'k' }); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
      r.onblocked = () => res(null);
    } catch { res(null); }
  });
}
const done = (tx: IDBTransaction) => new Promise<boolean>((res) => { tx.oncomplete = () => res(true); tx.onerror = () => res(false); tx.onabort = () => res(false); });
const rd = (rq: IDBRequest) => new Promise<any>((res) => { rq.onsuccess = () => res(rq.result); rq.onerror = () => res(undefined); });

/** الأحدث يبقى؛ يُحذف الأقدم عند تجاوز العدد أو المساحة */
async function trim(db: IDBDatabase, keep: string) {
  const metas: { k: string; t: number; n: number }[] = (await rd(db.transaction('m', 'readonly').objectStore('m').getAll())) || [];
  metas.sort((a, b) => b.t - a.t);
  let sum = 0;
  const drop: string[] = [];
  metas.forEach((m, i) => { sum += m.n; if (m.k !== keep && (i >= MAX || sum > BUDGET)) drop.push(m.k); });
  if (!drop.length) return;
  const tx = db.transaction(['v', 'm'], 'readwrite');
  drop.forEach((k) => { tx.objectStore('v').delete(k); tx.objectStore('m').delete(k); });
  await done(tx);
}

export async function putLocalVideo(blob: Blob): Promise<string | null> {
  const db = await open();
  if (!db) return null;
  try {
    const k = 'lv_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const tx = db.transaction(['v', 'm'], 'readwrite');
    tx.objectStore('v').put({ k, b: blob });
    tx.objectStore('m').put({ k, t: Date.now(), n: blob.size });
    if (!(await done(tx))) return null;
    await trim(db, k);
    return k;
  } catch { return null; } finally { try { db.close(); } catch {} }
}

export async function getLocalVideo(k: string): Promise<Blob | null> {
  const db = await open();
  if (!db) return null;
  try {
    const rec = await rd(db.transaction('v', 'readonly').objectStore('v').get(k));
    return rec && rec.b instanceof Blob ? rec.b : null;
  } catch { return null; } finally { try { db.close(); } catch {} }
}

export async function deleteLocalVideo(k: string): Promise<void> {
  const db = await open();
  if (!db) return;
  try {
    const tx = db.transaction(['v', 'm'], 'readwrite');
    tx.objectStore('v').delete(k);
    tx.objectStore('m').delete(k);
    await done(tx);
  } catch {} finally { try { db.close(); } catch {} }
}

/** يعيد فيديوهات الهاتف المحفوظة لمشاهد لها localVideoKey بلا videoUrl. يعيد عدد ما استُعيد. */
export async function restoreLocalVideos(items: any[], set: (f: (p: any[]) => any[]) => void): Promise<number> {
  const keys = Array.from(new Set((items || []).filter((s) => s && s.localVideoKey && s.genSource === 'video' && !s.stockId && !s.videoUrl).map((s) => s.localVideoKey as string)));
  const urls: Record<string, string> = {};
  for (const k of keys) { const b = await getLocalVideo(k); if (b) urls[k] = makeUrl(b); }
  lvState.ready = true;
  const n = Object.keys(urls).length;
  if (n) set((p) => p.map((s) => (s && s.localVideoKey && !s.videoUrl && urls[s.localVideoKey] ? { ...s, videoUrl: urls[s.localVideoKey] } : s)));
  return n;
}
