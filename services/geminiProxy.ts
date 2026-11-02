export function createProxyAI() {
  return {
    models: {
      async generateContent(params: any): Promise<{ candidates?: any[]; text?: string }> {
        const r = await fetch('/api/gemini/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw Object.assign(new Error(data.error || 'Gemini proxy error'), { status: r.status, exhausted: !!data.exhausted });
        return data;
      },
    },
  };
}
