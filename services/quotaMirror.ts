// HFD Studio - نسخة احتياطية في المتصفح لعدّاد Cloudflare اليومي: إن صفّر الخادم عدّاده (إعادة تشغيل) نعيد القيم له لنفس يوم UTC
const KEY = 'hfd_quota_mirror';
type Mirror = { id: string; day: string; images: number; voiceSec: number; failed: number };
let started = false;

const read = (): Mirror | null => { try { const m = JSON.parse(localStorage.getItem(KEY) || 'null'); return m && typeof m.day === 'string' ? m : null; } catch { return null; } };
const write = (m: Mirror) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* ignore */ } };

export async function syncQuotaMirror(): Promise<void> {
  try {
    const r = await fetch('/api/quota-usage');
    const u = await r.json();
    const cf = u?.cf;
    if (!cf || !cf.hasKey || !cf.day || !cf.id) return;
    const m = read();
    let next: Mirror = { id: cf.id, day: cf.day, images: cf.images, voiceSec: cf.voiceSec, failed: cf.failed };
    if (m && m.id === cf.id && m.day === cf.day && (m.images > cf.images || m.voiceSec > cf.voiceSec + 1 || (m.failed || 0) > cf.failed)) {
      next = { id: cf.id, day: cf.day, images: Math.max(m.images, cf.images), voiceSec: Math.max(m.voiceSec, cf.voiceSec), failed: Math.max(m.failed || 0, cf.failed) };
      await fetch('/api/quota-restore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) }).catch(() => {});
    }
    write(next);
  } catch { /* بلا شبكة: نكمل */ }
}

export function startQuotaMirror(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  setTimeout(syncQuotaMirror, 3000);
  setInterval(syncQuotaMirror, 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') syncQuotaMirror(); });
}
