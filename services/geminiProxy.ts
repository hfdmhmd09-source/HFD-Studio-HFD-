import { timeoutSignal } from './safeSignal';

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
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw Object.assign(new Error(data.error || 'Gemini proxy error'), { status: r.status, exhausted: !!data.exhausted });
        return data;
      },
    },
  };
}
