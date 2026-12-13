// services/safeSignal.ts — AbortSignal.timeout غير موجود في متصفحات قديمة (iOS 15 وWebView قديم)
/** fetch بمهلة تشمل قراءة الرد؛ يحترم signal الإيقاف، وعند انتهاء المهلة يرمي Error('timeout') */
export async function fetchT(url: string, init: RequestInit = {}, ms = 90000): Promise<Response> {
  const c = new AbortController();
  const ext = init.signal;
  const stop = () => c.abort();
  if (ext?.aborted) stop(); else ext?.addEventListener('abort', stop, { once: true });
  let late = false;
  const timer = setTimeout(() => { late = true; c.abort(); }, ms);
  try {
    const r = await fetch(url, { ...init, signal: c.signal });
    const body = await r.blob();
    return new Response([204, 205, 304].includes(r.status) ? null : body, { status: r.status, statusText: r.statusText, headers: r.headers });
  } catch (e) {
    if (late) throw new Error('timeout');
    throw e;
  } finally {
    clearTimeout(timer);
    ext?.removeEventListener('abort', stop);
  }
}
/** إشارة تُقطع بأي من الإشارتين (إيقاف المستخدم أو المهلة)؛ بلا AbortSignal.any لأنه غير موجود في متصفحات قديمة */
export function anySignal(a?: AbortSignal, b?: AbortSignal): AbortSignal | undefined {
  if (!a) return b;
  if (!b) return a;
  const c = new AbortController();
  const stop = () => c.abort();
  if (a.aborted || b.aborted) c.abort();
  else { a.addEventListener('abort', stop, { once: true }); b.addEventListener('abort', stop, { once: true }); }
  return c.signal;
}
export function timeoutSignal(ms: number): AbortSignal {
  const A: any = AbortSignal;
  if (typeof A.timeout === 'function') return A.timeout(ms);
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
}
