/* إبقاء الشاشة مضيئة أثناء أي عملية طويلة. عدّاد مراجع: acquireAwake() ثم تُستدعى الدالة المعادة لإنهاء الطلب.
   تلقائي: أي طلب شبكة يبقى معلّقاً أكثر من 1.5 ث (توليد صوت/صور/ترجمة/تفريغ/تحليل ...) يُبقي الشاشة مضيئة حتى 45 ث بعد آخر طلب
   (تغطي المعالجة المحلية بين الطلبات). وهوك useAwake(active) للعمليات المعروفة حين يكون fetch للقراءة فقط. Wake Lock API أولاً، وعند رفضه (مثلاً داخل iframe) فيديو صامت صغير كبديل. */
import { useEffect } from 'react';
type Info = { api: 'none' | 'ok' | 'denied' | 'unsupported'; fallback: boolean; active: boolean; err: string };
const info: Info = { api: 'none', fallback: false, active: false, err: '' };
let count = 0;
let sentinel: any = null;
let fbVideo: HTMLVideoElement | null = null;
let fbTimer: any = 0;
let busyEngage = false;

export const getAwakeInfo = (): Info => ({ ...info });

const stopFallback = () => {
  try { if (fbTimer) clearInterval(fbTimer); } catch {}
  fbTimer = 0;
  try { fbVideo?.pause(); fbVideo?.remove(); } catch {}
  fbVideo = null; info.fallback = false;
};
const startFallback = () => {
  if (fbVideo || typeof document === 'undefined') return;
  try {
    const c = document.createElement('canvas'); c.width = 16; c.height = 16;
    const x = c.getContext('2d'); let t = 0;
    fbTimer = setInterval(() => { if (x) { x.fillStyle = (t++ % 2) ? '#000000' : '#020202'; x.fillRect(0, 0, 16, 16); } }, 500);
    const v = document.createElement('video');
    v.muted = true; v.setAttribute('playsinline', ''); v.loop = true;
    v.style.cssText = 'position:fixed;right:0;bottom:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1';
    v.srcObject = (c as any).captureStream ? (c as any).captureStream(2) : null;
    document.body.appendChild(v);
    fbVideo = v; info.fallback = true;
    v.play().catch(() => { info.fallback = false; });
  } catch { info.fallback = false; }
};

async function engage() {
  if (busyEngage || count <= 0 || typeof document === 'undefined' || document.visibilityState !== 'visible') return;
  if (sentinel) return;
  busyEngage = true;
  try {
    const wl = (navigator as any).wakeLock;
    if (!wl || !wl.request) { info.api = 'unsupported'; startFallback(); }
    else {
      sentinel = await wl.request('screen');
      info.api = 'ok'; info.active = true; info.err = '';
      stopFallback();
      sentinel.addEventListener?.('release', () => { sentinel = null; info.active = false; if (count > 0) void engage(); });
    }
  } catch (e: any) {
    sentinel = null; info.api = 'denied'; info.active = false; info.err = String(e?.name || e).slice(0, 40);
    startFallback();
  }
  busyEngage = false;
}
function disengage() {
  try { sentinel?.release?.(); } catch {}
  sentinel = null; info.active = false; stopFallback();
}

export function acquireAwake(): () => void {
  count++;
  void engage();
  let done = false;
  return () => { if (done) return; done = true; count = Math.max(0, count - 1); if (count === 0) disengage(); };
}

/** هوك: يُبقي الشاشة مضيئة ما دام active صحيحاً (يوضع قبل أي return مبكر) */
export function useAwake(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const r = acquireAwake();
    return () => { r(); };
  }, [active]);
}

// تلقائي لكل طلبات الشبكة الطويلة. في بعض البيئات (مثل AI Studio) fetch للقراءة فقط: لا نكسر التطبيق أبداً
let installed = false;
export function installAutoAwake() {
  try {
    if (installed || typeof window === 'undefined' || typeof window.fetch !== 'function') return;
    installed = true;
    const orig = window.fetch.bind(window);
    let inflight = 0; let arm: any = 0; let rel: any = 0; let hold: (() => void) | null = null;
    const wrapped = ((...a: Parameters<typeof fetch>) => {
      inflight++;
      if (rel) { clearTimeout(rel); rel = 0; }
      if (!arm && !hold) arm = setTimeout(() => { arm = 0; if (inflight > 0 && !hold) hold = acquireAwake(); }, 1500);
      return orig(...a).finally(() => {
        inflight = Math.max(0, inflight - 1);
        if (inflight === 0) {
          if (arm) { clearTimeout(arm); arm = 0; }
          if (hold) { if (rel) clearTimeout(rel); rel = setTimeout(() => { rel = 0; if (inflight === 0 && hold) { hold(); hold = null; } }, 45000); }
        }
      });
    }) as typeof fetch;
    try { Object.defineProperty(window, 'fetch', { configurable: true, writable: true, value: wrapped }); } catch { /* للقراءة فقط: نعتمد على useAwake */ }
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void engage(); });
  } catch { /* لا نكسر التطبيق */ }
}
try { installAutoAwake(); } catch { /* ignore */ }
