// services/safeSignal.ts — AbortSignal.timeout غير موجود في متصفحات قديمة (iOS 15 وWebView قديم)
export function timeoutSignal(ms: number): AbortSignal {
  const A: any = AbortSignal;
  if (typeof A.timeout === 'function') return A.timeout(ms);
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
}
