import { getKey as userKey, reqAspect } from './userKeys';
import { cfReady, cfCreds, cfGenerate, CF_GAP_MS } from './cfImage';
// HFD Studio - توليد صور Flux (Pollinations) بتحكم في الطابور + وصف مشاهد بالمعنى (Gemini نصي)
import type { Express, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { TEXT_MODEL_CHAIN } from '../services/models';
import { faithGuard } from '../services/faithGuard';
import { askJsonFreeFirst } from './freeLlm';

const GAP_FREE_MS = 4000; // فاصل أدنى فقط؛ إن رفضت الخدمة الصورة (حد 45ث) نعيد المحاولة كل 8ث وننتقل فور ظهور الصورة
const RETRY_FREE_MS = 8000;
const GAP_KEY_MS = 1500;
const MIN_BYTES = 15 * 1024;
let lastStart = 0;

const getKey = () => userKey('pollinations');

async function pull(url: string): Promise<{ status: number; type: string; buf: Buffer; retryAfter: number }> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 90000);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    const buf = Buffer.from(await r.arrayBuffer());
    return {
      status: r.status,
      type: String(r.headers.get('content-type') || '').toLowerCase(),
      buf,
      retryAfter: (parseInt(String(r.headers.get('retry-after') || ''), 10) || 0) * 1000
    };
  } finally {
    clearTimeout(timer);
  }
}

async function askGemini(prompt: string): Promise<string | null> {
  const apiKey = userKey('gemini');
  if (!apiKey) return null;
  const ai = new GoogleGenAI({ apiKey });
  for (const model of TEXT_MODEL_CHAIN.slice(0, 3)) {
    try {
      const r = await ai.models.generateContent({ model, contents: prompt, config: { responseMimeType: 'application/json' } });
      const t = String(r.text || '').trim();
      if (t) return t;
    } catch {
      /* جرّب النموذج التالي */
    }
  }
  return null;
}

const fluxLogs: string[] = [];
function logFlux(msg: string) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  fluxLogs.push(line);
  if (fluxLogs.length > 100) fluxLogs.shift();
}

export function registerFluxRoutes(app: Express) {
  app.get('/api/flux-info', (req: Request, res: Response) => {
    const cf = String(req.query?.engine || '') !== 'pol' && cfReady();
    res.json({ hasKey: cf || !!getKey(), gapMs: cf ? CF_GAP_MS : getKey() ? GAP_KEY_MS : GAP_FREE_MS, cf });
  });

  app.get('/api/flux-logs', (_req: Request, res: Response) => {
    res.json({ logs: fluxLogs.slice(-20) });
  });

  // POST { prompt, seed } → { dataUrl, gapMs } أو 429 { limited, retryAfterMs }
  app.post('/api/flux-image', async (req: Request, res: Response) => {
    try {
      const prompt = faithGuard(String(req.body?.prompt || '').trim().slice(0, 1000), req.body?.islamic === true);
      const seed = Math.abs(parseInt(req.body?.seed, 10)) || Math.floor(Math.random() * 900000);
      if (!prompt) return res.status(400).json({ error: 'prompt مطلوب' });

      // محرك الصور: auto = Cloudflare أولاً ثم Pollinations عند الفشل | cf = Cloudflare فقط | pol = Pollinations فقط
      const engine = ['cf', 'pol'].includes(String(req.body?.engine)) ? String(req.body.engine) : 'auto';
      if (engine !== 'pol') {
        if (cfReady()) {
          const r = await cfGenerate(prompt, seed, logFlux);
          if (r.ok) return res.json({ dataUrl: `data:${r.type};base64,${r.buf.toString('base64')}`, gapMs: CF_GAP_MS, engine: 'cloudflare' });
          logFlux(`[cf] فشل: ${r.why}`);
          if (engine === 'cf') return res.json({ error: `Cloudflare: ${r.why}. غيّر المحرك إلى «تلقائي» أو Pollinations.`, cfFailed: true });
        } else if (engine === 'cf') {
          return res.json({ error: cfCreds() ? 'حصة Cloudflare اليومية منتهية (تتجدد 00:00 UTC). غيّر المحرك إلى «تلقائي».' : 'أضف مفاتيح Cloudflare من 🔑 مفاتيحي.', cfFailed: true });
        }
      }

      const key = getKey();
      const gap = key ? GAP_KEY_MS : GAP_FREE_MS;
      const wait = lastStart + gap - Date.now();
      if (wait > 0) return res.status(429).json({ limited: true, retryAfterMs: wait + 500 });
      lastStart = Date.now();

      const A = reqAspect();
      const q = `width=${A.w}&height=${A.h}&model=flux&seed=${seed}&nologo=true`;
      const enc = encodeURIComponent(prompt);
      const isGood = (o: { status: number; type: string; buf: Buffer }, withKey: boolean) =>
        o.status === 200 && /^image\/(jpeg|jpg|webp|png)/.test(o.type) && o.buf.length >= MIN_BYTES && !(!withKey && o.type.startsWith('image/png'));
      const freeUrl = `https://image.pollinations.ai/prompt/${enc}?${q}`;
      let out = key ? await pull(`https://gen.pollinations.ai/image/${enc}?${q}&key=${encodeURIComponent(key)}`) : await pull(freeUrl);
      const keyStatus = out.status;
      let usedKey = !!key;
      if (key && !isGood(out, true)) { out = await pull(freeUrl); usedKey = false; } // المفتاح فشل لأي سبب: جرّب المجاني
      logFlux(`[flux] key=${key ? 'yes' : 'no'} keyStatus=${key ? keyStatus : '-'} usedKey=${usedKey} status=${out.status} type=${out.type} bytes=${out.buf.length}`);

      if (!isGood(out, usedKey)) {
        const why = `${key ? 'مفتاح:' + keyStatus + ' ' : ''}مجاني:${out.status} ${out.type.slice(0, 16)} ${out.buf.length}B`;
        return res.status(429).json({ limited: true, retryAfterMs: out.retryAfter || RETRY_FREE_MS, why });
      }
      return res.json({ dataUrl: `data:${out.type.split(';')[0]};base64,${out.buf.toString('base64')}`, gapMs: usedKey ? GAP_KEY_MS : GAP_FREE_MS, engine: 'pollinations' });
    } catch {
      return res.status(502).json({ error: 'تعذر الاتصال بخدمة Flux' });
    }
  });

  // POST { scenes: string[], style: 'islamic' | 'cinematic' } → { prompts: string[] }  (أي لغة للنص)
  app.post('/api/scene-prompts', async (req: Request, res: Response) => {
    try {
      const scenes: string[] = (Array.isArray(req.body?.scenes) ? req.body.scenes : [])
        .filter((s: any) => typeof s === 'string')
        .slice(0, 24)
        .map((s: string) => s.trim().slice(0, 600));
      if (scenes.length === 0) return res.status(400).json({ error: 'scenes مطلوبة' });
      const style = req.body?.style === 'islamic'
        ? 'realistic photographs related to Islam (mosques, domes, minarets, courtyards, prayer halls, desert, night sky, gardens, holy cities, a Quran on a wooden stand, prayer rugs), different in every scene'
        : 'realistic documentary photographs, different in every scene';
      const ask = `You write image prompts for ${reqAspect().id} video backgrounds.
For each numbered scene text below (it may be Arabic, French or English) write ONE English image prompt of 15-30 words: a concrete, photographic visual that expresses the meaning of that scene.
Rules: depict literally the main subject, place, object or event that the scene text talks about (translate its meaning, do not copy words), as a real photograph (if the text is abstract or about feelings or ideas, choose one concrete everyday object or place that symbolizes it, e.g. a mask on a table, a mirror, a closed door, a path): natural light, real materials and textures, 35mm lens, shallow depth of field. Never illustration, 3D render, painting or cartoon. Every prompt must differ clearly from all the others in subject, setting, composition and lighting; no people, faces, hands, text or logos.
Style: ${style}.
Return ONLY a JSON array of exactly ${scenes.length} strings.

SCENES:
${scenes.map((s, i) => `${i + 1}. ${s}`).join('\n')}`;
      const got = await askJsonFreeFirst(ask, (o: any) => Array.isArray(o) && o.length === scenes.length && o.every((x: any) => typeof x === 'string' && x.trim().length >= 8), { tag: 'scene-prompts' });
      if (!got.data) return res.status(502).json({ error: got.reason || 'تعذر تحليل المشاهد' });
      const arr: string[] = got.data;
      return res.json({ prompts: arr.map((x: string) => x.trim().slice(0, 400)) });
    } catch {
      return res.status(502).json({ error: 'تعذر تحليل المشاهد' });
    }
  });
}
