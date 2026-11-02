// ============================================================================
// HFD Studio - Persistent IndexedDB Cache for Storyboard Scenes
// Stores successfully generated scene images keyed by sceneIndex + textHash
// ============================================================================

const DB_NAME = 'HFD_Storyboard_DB_v2';
const DB_VERSION = 1;
const STORE_NAME = 'scenes';
try { if (typeof indexedDB !== 'undefined') indexedDB.deleteDatabase('HFD_Storyboard_DB'); } catch {}

export interface CachedSceneRecord {
  key: string; // `${sceneIndex}_${hash}`
  sceneIndex: number;
  textHash: string;
  imageUrl: string;
  cinematicPrompt?: string;
  timeRange?: string;
  createdAt: number;
}

export function computeSimpleTextHash(text: string): string {
  let hash = 0;
  const clean = text.trim().toLowerCase();
  for (let i = 0; i < clean.length; i++) {
    const char = clean.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
}

let dbPromise: Promise<IDBDatabase> | null = null;
function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise; // اتصال واحد يُعاد استعماله
  dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      dbPromise = null;
      return reject(new Error('IndexedDB not supported'));
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => {
      request.result.onversionchange = () => { try { request.result.close(); } catch {} dbPromise = null; };
      resolve(request.result);
    };
    request.onerror = () => { dbPromise = null; reject(request.error || new Error('Failed to open IndexedDB')); };
  });
  return dbPromise;
}

// يبقي أحدث سجلات فقط (تعديل النص ينشئ سجلاً جديداً كاملاً فيتضخم التخزين)
async function pruneCache(db: IDBDatabase, keep = 200): Promise<void> {
  try {
    const rows: { key: string; t: number }[] = await new Promise((resolve) => {
      const out: { key: string; t: number }[] = [];
      const req = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).openCursor();
      req.onsuccess = () => {
        const c = req.result;
        if (c) { out.push({ key: String(c.key), t: (c.value as CachedSceneRecord).createdAt || 0 }); c.continue(); }
        else resolve(out);
      };
      req.onerror = () => resolve(out);
    });
    if (rows.length <= keep) return;
    rows.sort((a, b) => a.t - b.t);
    const tx = db.transaction(STORE_NAME, 'readwrite');
    rows.slice(0, rows.length - keep).forEach((r) => tx.objectStore(STORE_NAME).delete(r.key));
  } catch { /* لا يؤثر على الحفظ */ }
}


export async function getCachedSceneImage(sceneIndex: number, sentenceText: string): Promise<string | null> {
  return (await getCachedSceneRecord(sceneIndex, sentenceText))?.imageUrl || null;
}

export async function getCachedSceneRecord(sceneIndex: number, sentenceText: string): Promise<CachedSceneRecord | null> {
  try {
    const db = await openDB();
    const hash = computeSimpleTextHash(sentenceText);
    const key = `${sceneIndex}_${hash}`;

    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);

      req.onsuccess = () => {
        const record = req.result as CachedSceneRecord | undefined;
        if (record && record.imageUrl) {
          resolve(record);
        } else {
          resolve(null);
        }
      };

      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveCachedSceneImage(
  sceneIndex: number,
  sentenceText: string,
  imageUrl: string,
  cinematicPrompt?: string,
  timeRange?: string
): Promise<void> {
  try {
    const db = await openDB();
    const hash = computeSimpleTextHash(sentenceText);
    const key = `${sceneIndex}_${hash}`;

    const record: CachedSceneRecord = {
      key,
      sceneIndex,
      textHash: hash,
      imageUrl,
      cinematicPrompt,
      timeRange,
      createdAt: Date.now()
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve(); // بعد اكتمال المعاملة لا قبلها
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    pruneCache(db);
  } catch (e) {
    console.warn('[IndexedDB Cache Save Warning]:', e);
  }
}

export async function clearAllCachedSceneImages(): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.warn('[IndexedDB Cache Clear Warning]:', e);
  }
}
