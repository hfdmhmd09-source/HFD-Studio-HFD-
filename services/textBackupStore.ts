/**
 * مكتبة النصوص والنسخ الاحتياطية (IndexedDB).
 * - manual: نسخة يحفظها المستخدم (بلا حد).
 * - auto: نسخة تلقائية قبل أي عملية قد تُضيّع النص (آخر 10 فقط).
 */

export type SavedText = {
  id: string;
  title: string;
  text: string;
  kind: 'manual' | 'auto';
  createdAt: number;
  chars: number;
  words: number;
  /** للحوارات المولَّدة: الفكرة واللغة والمصدر لإعادة التوليد بالإعدادات نفسها */
  meta?: { idea: string; dialect: string; src?: string };
};

const DB_NAME = 'hfd-text-backups';
const STORE = 'texts';
const MAX_AUTO = 10;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    } catch (e) {
      reject(e);
    }
  });
}

function reqToPromise<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

const pad = (n: number) => String(n).padStart(2, '0');

export function stamp(d = new Date()): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

export function defaultTitle(text: string, kind: 'manual' | 'auto'): string {
  const head = text.trim().replace(/\s+/g, ' ').slice(0, 25);
  const d = new Date();
  const when = `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return `${kind === 'auto' ? '[auto] ' : ''}${head} · ${when}`;
}

export async function listTexts(): Promise<SavedText[]> {
  try {
    const db = await openDb();
    const all = (await reqToPromise(db.transaction(STORE, 'readonly').objectStore(STORE).getAll())) as SavedText[];
    db.close();
    return all.sort((a, b) => b.createdAt - a.createdAt);
  } catch (e) {
    return [];
  }
}

export async function saveText(text: string, kind: 'manual' | 'auto', title?: string, meta?: SavedText['meta']): Promise<SavedText | null> {
  const clean = text || '';
  if (!clean.trim()) return null;
  try {
    const existing = await listTexts();
    // لا نكرر نفس النص مرتين متتاليتين
    if (existing.length && existing[0].text === clean && (existing[0].kind === kind || kind === 'auto')) return existing[0];
    const item: SavedText = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: (title && title.trim()) || defaultTitle(clean, kind),
      text: clean,
      kind,
      createdAt: Date.now(),
      chars: clean.length,
      words: clean.trim().split(/\s+/).length,
      ...(meta ? { meta } : {}),
    };
    const db = await openDb();
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(item);
    // الاحتفاظ بآخر 10 نسخ تلقائية فقط
    if (kind === 'auto') {
      const autos = existing.filter((x) => x.kind === 'auto');
      autos.slice(MAX_AUTO - 1).forEach((x) => tx.objectStore(STORE).delete(x.id));
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    db.close();
    return item;
  } catch (e) {
    console.warn('textBackupStore.saveText failed', e);
    return null;
  }
}

export async function deleteText(id: string): Promise<void> {
  try {
    const db = await openDb();
    await reqToPromise(db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id));
    db.close();
  } catch (e) {
    console.warn('textBackupStore.deleteText failed', e);
  }
}

/** تعديل عنوان/نص عنصر محفوظ (إعادة تسمية أو حفظ تعديل يدوي) */
export async function updateText(id: string, patch: { title?: string; text?: string }): Promise<void> {
  try {
    const db = await openDb();
    const store = db.transaction(STORE, 'readwrite').objectStore(STORE);
    const cur = (await reqToPromise(store.get(id))) as SavedText | undefined;
    if (cur) {
      const text = typeof patch.text === 'string' ? patch.text : cur.text;
      await reqToPromise(store.put({
        ...cur,
        title: typeof patch.title === 'string' && patch.title.trim() ? patch.title.trim() : cur.title,
        text,
        chars: text.length,
        words: text.trim() ? text.trim().split(/\s+/).length : 0,
      }));
    }
    db.close();
  } catch (e) {
    console.warn('textBackupStore.updateText failed', e);
  }
}

// هل التغيّر من prev إلى next يُعدّ «إتلافاً» محتملاً للنص فنحفظ prev احتياطاً؟
export function isDestructiveChange(prev: string, next: string): boolean {
  if (prev.trim().length < 200) return false;
  if (next.length < prev.length * 0.7) return true;
  const head = prev.slice(0, 60);
  return !next.includes(head);
}
