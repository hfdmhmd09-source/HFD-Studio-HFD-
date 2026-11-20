/* آخر فيديو منتَج في «إنتاج وإرسال»: يُحفظ في IndexedDB ليبقى بعد تحديث الصفحة، ويُستبدل عند إنشاء فيديو جديد */
export interface LastVideo { blob: Blob; caption: string; ts: number }
const DB = 'hfd_last_video', ST = 'v', KEY = 'last';
const open = (): Promise<IDBDatabase> => new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore(ST); };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const tx = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const db = await open();
  try {
    return await new Promise<T>((res, rej) => {
      const t = db.transaction(ST, mode);
      const rq = f(t.objectStore(ST));
      t.oncomplete = () => res(rq.result);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('abort'));
    });
  } finally { try { db.close(); } catch {} }
};

/** 'ok' | 'nospace' | 'err' — يفحص المساحة المتاحة قبل الحفظ */
export async function saveLastVideo(blob: Blob, caption: string): Promise<'ok' | 'nospace' | 'err'> {
  try {
    const est = await (navigator as any).storage?.estimate?.();
    if (est && est.quota && est.quota - (est.usage || 0) < blob.size * 1.3) return 'nospace';
    await tx('readwrite', (s) => s.put({ blob, caption, ts: Date.now() }, KEY));
    return 'ok';
  } catch (e: any) { return e?.name === 'QuotaExceededError' ? 'nospace' : 'err'; }
}
export async function loadLastVideo(): Promise<LastVideo | null> {
  try { const r: any = await tx('readonly', (s) => s.get(KEY)); return r && r.blob instanceof Blob ? r : null; } catch { return null; }
}
export async function clearLastVideo(): Promise<void> {
  try { await tx('readwrite', (s) => s.delete(KEY)); } catch {}
}
