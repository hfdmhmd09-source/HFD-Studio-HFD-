// services/aiVideoService.ts — واجهة توليد الفيديو بالذكاء (الخادم: /api/ai-video). كل استدعاء = طلب واحد.
export async function aiVideoHasKey(): Promise<boolean> {
  try {
    const r = await fetch('/api/ai-video/info');
    const d = await r.json().catch(() => ({}));
    return !!d?.hasKey;
  } catch { return false; }
}

export async function generateAiVideo(p: { prompt: string; duration: number; model: string; aspect: string }): Promise<{ url: string; id: string }> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 200000);
  try {
    const res = await fetch('/api/ai-video', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p), signal: ctl.signal });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d?.url) throw new Error(d?.error || `HTTP ${res.status}`);
    return { url: String(d.url), id: String(d.id) };
  } finally { clearTimeout(timer); }
}
