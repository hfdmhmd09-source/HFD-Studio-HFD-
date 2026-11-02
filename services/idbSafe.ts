// services/idbSafe.ts — يغلق أي اتصال IndexedDB عند ترقية القاعدة من تبويب آخر (لئلا يتعلّق الحفظ)
export function installIdbSafe(): void {
  try {
    if (typeof indexedDB === 'undefined' || (indexedDB as any).__hfdSafe) return;
    const proto: any = Object.getPrototypeOf(indexedDB);
    const orig = proto.open;
    proto.open = function (...a: any[]) {
      const req: IDBOpenDBRequest = orig.apply(this, a);
      req.addEventListener('success', () => {
        try { const db: IDBDatabase = req.result; db.addEventListener('versionchange', () => { try { db.close(); } catch {} }); } catch {}
      });
      return req;
    };
    try { (indexedDB as any).__hfdSafe = true; } catch {}
  } catch {}
}
