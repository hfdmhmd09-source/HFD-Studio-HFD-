// HFD Studio - ذاكرة مؤقتة لأدوار الحوار (Gemini): ما وُلِّد سابقاً بنفس النص والصوت يُعاد بلا طلب جديد.
// كل الدوال آمنة: أي فشل في التخزين يعني «لا ذاكرة» فقط ولا يوقف التوليد.
const DB = 'HFD_TurnCache', ST = 'a', MAX = 40, TTL = 3 * 864e5, MAX_SAMPLES = 24000 * 360, BUDGET = 24000 * 1500; // الميزانية: مجموع العينات المخزَّنة (≈25 دقيقة صوت ≈ 144MB)
interface Rec { k: string; t: number; n: number; sr: number; pcm: Float32Array }

export function turnKey(parts: (string | number | undefined)[]): string {
  const s = parts.map((x) => String(x ?? '')).join('\u0001');
  let a = 0x811c9dc5, b = 0x1b873593;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619) >>> 0;
    b = Math.imul(b + c, 2246822519) >>> 0;
  }
  return 'tc1|' + a.toString(36) + b.toString(36) + '|' + s.length;
}

function open(): Promise<IDBDatabase | null> {
  return new Promise((res) => {
    try {
      const r = indexedDB.open(DB, 2);
      r.onupgradeneeded = () => { // الإصدار 2: فهرس [الزمن، الحجم] لحذف الأقدم بالحجم؛ الذاكرة مؤقتة فتُعاد من الصفر
        const d = r.result;
        if (d.objectStoreNames.contains(ST)) d.deleteObjectStore(ST);
        const st = d.createObjectStore(ST, { keyPath: 'k' });
        st.createIndex('tn', ['t', 'n']);
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
      r.onblocked = () => res(null);
    } catch { res(null); }
  });
}
const done = (tx: IDBTransaction) => new Promise<void>((res) => { tx.oncomplete = () => res(); tx.onerror = () => res(); tx.onabort = () => res(); });

export async function getTurn(key: string): Promise<{ pcm: Float32Array; sr: number } | null> {
  const db = await open();
  if (!db) return null;
  try {
    const rec = await new Promise<Rec | undefined>((res) => {
      const rq = db.transaction(ST, 'readonly').objectStore(ST).get(key);
      rq.onsuccess = () => res(rq.result as Rec | undefined);
      rq.onerror = () => res(undefined);
    });
    if (!rec || !rec.pcm || !rec.pcm.length) return null;
    if (Date.now() - rec.t > TTL) { db.transaction(ST, 'readwrite').objectStore(ST).delete(key); return null; }
    return { pcm: rec.pcm, sr: rec.sr || 24000 };
  } catch { return null; } finally { db.close(); }
}

export async function putTurn(key: string, pcm: Float32Array, sr: number): Promise<void> {
  if (!pcm.length || pcm.length > MAX_SAMPLES) return;
  const db = await open();
  if (!db) return;
  try {
    const tx = db.transaction(ST, 'readwrite');
    const st = tx.objectStore(ST);
    st.put({ k: key, t: Date.now(), n: pcm.length, sr, pcm } as Rec);
    // من الأحدث إلى الأقدم: نُبقي ما يتسع في العدد والحجم ونحذف الباقي (مفتاح الفهرس فقط، بلا تحميل الصوت)
    let cnt = 0, sum = 0;
    const cur = st.index('tn').openKeyCursor(null, 'prev');
    cur.onsuccess = () => {
      const c = cur.result;
      if (!c) return;
      cnt++; sum += Number((c.key as any[])[1]) || 0;
      if (cnt > MAX || sum > BUDGET) st.delete(c.primaryKey);
      c.continue();
    };
    await done(tx);
  } catch { /* ignore */ } finally { db.close(); }
}
