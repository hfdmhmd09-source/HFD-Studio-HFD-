// HFD Studio - صور المشاهد عبر الخادم (Cloudflare/Pollinations حسب اختيار المحرك) + مفتاح تشغيل صور Gemini (متوقف افتراضياً)
import { getImgEngine, setLastImgEngine } from './imageEngine';
import { fetchT } from './safeSignal';
import { errText } from './friendlyError';

const K = 'hfd_gemini_images';
export const geminiImagesOn = (): boolean => { try { return localStorage.getItem(K) === '1'; } catch { return false; } };
export const setGeminiImages = (v: boolean) => { try { localStorage.setItem(K, v ? '1' : '0'); } catch { /* ignore */ } };

const wait = async (ms: number, isCancelled: () => boolean) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (isCancelled()) throw new Error('cancelled');
    await new Promise((r) => setTimeout(r, 500));
  }
};

/** صورة واحدة عبر /api/flux-image؛ تنتظر عند الازدحام (حتى 12 محاولة) وتعيد data URL */
export async function fluxViaServer(prompt: string, seed: number, isCancelled: () => boolean = () => false): Promise<string> {
  let lastErr = '';
  for (let attempt = 0; attempt < 12; attempt++) {
    if (isCancelled()) throw new Error('cancelled');
    let res: Response;
    let data: any = {};
    try {
      res = await fetchT('/api/flux-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, seed, engine: getImgEngine() })
      }, 120000);
      data = await res.json().catch(() => ({}));
    } catch (e: any) {
      if (e?.message === 'timeout') throw e; // لا إعادة بعد المهلة: قد يكون الطلب استُهلك
      lastErr = String(e?.message || e);
      await wait(3000, isCancelled);
      continue;
    }
    if (res.ok && data?.dataUrl) { setLastImgEngine(String(data.engine || 'pollinations')); return String(data.dataUrl); }
    if (data?.cfFailed) throw new Error(String(data.error));
    if (res.status === 429 || data?.limited) {
      lastErr = String(data?.why || 'busy');
      await wait(Math.min(Number(data?.retryAfterMs) || 8000, 15000), isCancelled);
      continue;
    }
    throw Object.assign(new Error(errText(data?.error) || 'flux'), { status: res.status });
  }
  throw new Error('flux limit: ' + lastErr);
}
