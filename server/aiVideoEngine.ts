import { getKey } from './userKeys';
// server/aiVideoEngine.ts — توليد مقطع فيديو بالذكاء عبر Pollinations (اختياري؛ لا يعمل إلا بضغطة وبمفتاح المستخدم)
import type { Express, Request, Response } from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { faithGuard } from '../services/faithGuard';
import { AI_VIDEO_MODELS } from '../services/aiVideoModels';

const DIR = path.join(os.tmpdir(), 'hfd_ai_videos');
const MAX_BYTES = 40 * 1024 * 1024;
const KEEP_MS = 3 * 24 * 3600 * 1000;
let active = 0;

function sweep() {
  try {
    const now = Date.now();
    for (const f of fs.readdirSync(DIR)) {
      const p = path.join(DIR, f);
      if (now - fs.statSync(p).mtimeMs > KEEP_MS) fs.unlinkSync(p);
    }
  } catch {}
}

export function registerAiVideoRoutes(app: Express) {
  try { fs.mkdirSync(DIR, { recursive: true }); } catch {}

  // هل يوجد مفتاح Pollinations؟ (لا يستدعي أي خدمة خارجية)
  app.get('/api/ai-video/info', (_req: Request, res: Response) => {
    res.json({ hasKey: !!getKey('pollinations') });
  });

  // POST { prompt, duration, model, aspect } → { id, url } — طلب واحد إلى Pollinations لكل ضغطة
  app.post('/api/ai-video', async (req: Request, res: Response) => {
    const key = getKey('pollinations');
    if (!key) return res.status(401).json({ error: 'أضف مفتاح Pollinations في «المفاتيح» أولاً (توليد الفيديو يحتاج مفتاحاً).' });
    const prompt = faithGuard(String(req.body?.prompt || '').trim().slice(0, 800), req.body?.islamic === true);
    if (!prompt) return res.status(400).json({ error: 'اكتب وصف المقطع أولاً' });
    const model = AI_VIDEO_MODELS.some((m) => m.id === req.body?.model) ? String(req.body.model) : AI_VIDEO_MODELS[0].id;
    const duration = Math.max(1, Math.min(10, Math.round(Number(req.body?.duration)) || 5));
    const am = String(req.body?.aspect || '').match(/^(\d{1,2}):(\d{1,2})$/);
    const aspectRatio = am && Number(am[1]) >= Number(am[2]) ? '16:9' : '9:16';
    if (active >= 2) return res.status(503).json({ error: 'يوجد توليدان جاريان. انتظر حتى ينتهيا.', busy: true });
    active++;
    try {
      const url = `https://gen.pollinations.ai/video/${encodeURIComponent(prompt)}?model=${encodeURIComponent(model)}&duration=${duration}&aspectRatio=${encodeURIComponent(aspectRatio)}`;
      const r = await fetch(url, { headers: { Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(180000) });
      if (r.status === 402) return res.status(402).json({ error: 'رصيد Pollen غير كافٍ لهذا النموذج. اشحن الرصيد أو اختر نموذجاً أخف أو مدة أقصر.' });
      if (r.status === 401 || r.status === 403) return res.status(401).json({ error: 'مفتاح Pollinations مرفوض أو بلا صلاحية للفيديو.' });
      if (r.status === 429) return res.status(429).json({ error: 'طلبات كثيرة. انتظر دقيقة ثم أعد المحاولة.' });
      if (!r.ok) return res.status(502).json({ error: `فشل توليد الفيديو (${r.status}). جرّب نموذجاً آخر.` });
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 10000 || buf.length > MAX_BYTES || buf.subarray(4, 8).toString() !== 'ftyp') {
        return res.status(502).json({ error: 'وصل ملف غير صالح كفيديو MP4. جرّب نموذجاً آخر.' });
      }
      sweep();
      const id = 'ai_' + crypto.createHash('sha1').update(prompt + model + duration + Date.now()).digest('hex').slice(0, 16);
      fs.writeFileSync(path.join(DIR, id + '.mp4'), buf);
      return res.json({ id, url: `/api/ai-video/file/${id}.mp4`, bytes: buf.length, model, duration });
    } catch (e: any) {
      const slow = e?.name === 'TimeoutError' || e?.name === 'AbortError';
      return res.status(slow ? 504 : 502).json({ error: slow ? 'استغرق التوليد وقتاً طويلاً. أعد المحاولة بمدة أقصر.' : 'تعذّر الاتصال بخدمة الفيديو.' });
    } finally {
      active--;
    }
  });

  app.get('/api/ai-video/file/:name', (req: Request, res: Response) => {
    const name = String(req.params.name || '');
    if (!/^ai_[a-f0-9]{16}\.mp4$/.test(name)) return res.status(400).end();
    res.sendFile(path.join(DIR, name), { headers: { 'Content-Type': 'video/mp4', 'Cache-Control': 'public, max-age=86400' } }, (err) => {
      if (err && !res.headersSent) res.status(404).end();
    });
  });
}
