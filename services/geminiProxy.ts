import { timeoutSignal } from './safeSignal';
import { errText } from './friendlyError';

/** وكيل Gemini للمتصفح: config.abortSignal (إيقاف/مهلة) يقطع الطلب فعلياً، فيلغيه الخادم ولا يستمر باستهلاك الحصة */
export function createProxyAI() {
  return {
    models: {
      async generateContent(params: any): Promise<{ candidates?: any[]; text?: string }> {
        const { abortSignal, ...cfg } = params?.config || {};
        const body = params?.config ? { ...params, config: cfg } : params;
        const r = await fetch('/api/gemini/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: abortSignal || timeoutSignal(180000),
        });
        const data = await r.json().catch((e) => { if (e?.name === 'AbortError' || e?.name === 'TimeoutError') throw e; return null; });
        if (!r.ok || !data || data.error) throw Object.assign(new Error(errText(data?.error) || (data ? 'Gemini proxy error' : 'Invalid JSON reply')), { status: r.status, exhausted: !!data?.exhausted });
        return data;
      },
    },
  };
}
