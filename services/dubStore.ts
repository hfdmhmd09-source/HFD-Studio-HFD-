// HFD Studio - حفظ مشاريع الدبلجة في IndexedDB (آخر 5 مشاريع)
import type { Cache } from './dubAssemble';

export type DubProject = {
  id: string; title: string; url: string; target: string; voice: string; updated: number;
  segs: { start: number; end: number; src: string; tr: string; words: number; max: number; ok: boolean }[];
};
export type DubAudio = { seg: Cache; chunk: Cache };
const DB = 'hfd-dub', MAX = 5;

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('p', { keyPath: 'id' }); r.result.createObjectStore('a'); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const req = <T,>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const fin = (t: IDBTransaction) => new Promise<void>((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });

export async function listProjects(): Promise<DubProject[]> {
  try {
    const db = await open();
    const all = await req(db.transaction('p').objectStore('p').getAll() as IDBRequest<DubProject[]>);
    db.close();
    return all.sort((a, b) => b.updated - a.updated);
  } catch { return []; }
}

export async function saveProject(p: DubProject): Promise<void> {
  try {
    const db = await open();
    const t = db.transaction(['p', 'a'], 'readwrite');
    t.objectStore('p').put({ ...p, updated: Date.now() });
    const all = await req(t.objectStore('p').getAll() as IDBRequest<DubProject[]>);
    all.sort((a, b) => b.updated - a.updated).slice(MAX).forEach((o) => { t.objectStore('p').delete(o.id); t.objectStore('a').delete(o.id); });
    await fin(t);
    db.close();
  } catch {}
}

export async function saveAudio(id: string, a: DubAudio): Promise<void> {
  try {
    const db = await open();
    const t = db.transaction('a', 'readwrite');
    t.objectStore('a').put(a, id);
    await fin(t);
    db.close();
  } catch {}
}

export async function loadAudio(id: string): Promise<DubAudio | null> {
  try {
    const db = await open();
    const a = await req(db.transaction('a').objectStore('a').get(id) as IDBRequest<DubAudio | undefined>);
    db.close();
    return a || null;
  } catch { return null; }
}

export async function deleteProject(id: string): Promise<void> {
  try {
    const db = await open();
    const t = db.transaction(['p', 'a'], 'readwrite');
    t.objectStore('p').delete(id); t.objectStore('a').delete(id);
    await fin(t);
    db.close();
  } catch {}
}
