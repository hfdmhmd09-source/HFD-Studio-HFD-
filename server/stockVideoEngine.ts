import { getKey } from './userKeys';
// server/stockVideoEngine.ts — خلفيات متحركة من Pixabay (فيديو قصير يُحمَّل على الخادم ويُقدَّم من نفس النطاق)
import type { Express, Request, Response } from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';

const DIR = path.join(os.tmpdir(), 'hfd_stock_videos');
const MAX_BYTES = 12 * 1024 * 1024;

async function download(url: string, file: string): Promise<boolean> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) return false;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 10000 || buf.length > MAX_BYTES) return false;
    fs.writeFileSync(file, buf);
    return true;
  } catch {
    return false;
  }
}

// يعيد تنزيل فيديو مفقود (tmpdir يُمحى عند إعادة التشغيل) بمعرّفه من Pixabay: طلب واحد مجاني
async function refetchById(id: string, file: string): Promise<boolean> {
  try {
    const key = getKey('pixabay') || '';
    if (!key.trim() || !/^\d+$/.test(id)) return false;
    const r = await fetch(`https://pixabay.com/api/videos/?key=${encodeURIComponent(key)}&id=${id}`, { signal: AbortSignal.timeout(9000) });
    if (!r.ok) return false;
    const data: any = await r.json();
    const v = data?.hits?.[0]?.videos || {};
    const order = [v.small, v.tiny, v.medium].filter((x: any) => x?.url && (!x.size || x.size <= MAX_BYTES));
    for (const variant of order) { if (await download(variant.url, file)) return true; }
    return false;
  } catch { return false; }
}

export function registerStockVideoRoutes(app: Express) {
  try { fs.mkdirSync(DIR, { recursive: true }); } catch {}

  app.post('/api/stock-video', async (req: Request, res: Response) => {
    try {
      const key = getKey('pixabay') || '';
      if (!key.trim()) return res.status(503).json({ error: 'مفتاح PIXABAY_API_KEY غير مضبوط في الإعدادات' });
      const { query, excludeIds } = req.body || {};
      const q = typeof query === 'string' && query.trim() ? query.trim().slice(0, 100) : 'nature';
      const ex: string[] = Array.isArray(excludeIds) ? excludeIds.map(String) : [];

      const r = await fetch(
        `https://pixabay.com/api/videos/?key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}&safesearch=true&per_page=20`,
        { signal: AbortSignal.timeout(9000) }
      );
      if (!r.ok) return res.status(502).json({ error: 'تعذر البحث عن فيديو' });
      const data: any = await r.json();
      const hits: any[] = Array.isArray(data?.hits) ? data.hits : [];
      if (hits.length === 0) return res.status(404).json({ error: 'لا توجد نتائج' });

      const fresh = hits.filter((h) => !ex.includes(String(h.id)));
      const pool = (fresh.length ? fresh : hits).slice(0, 10).sort(() => Math.random() - 0.5);

      for (const h of pool.slice(0, 3)) {
        const id = String(h.id);
        if (!/^\d+$/.test(id)) continue;
        const file = path.join(DIR, `${id}.mp4`);
        let ok = fs.existsSync(file);
        if (!ok) {
          const v = h.videos || {};
          const order = [v.small, v.tiny, v.medium].filter((x: any) => x?.url && (!x.size || x.size <= MAX_BYTES));
          for (const variant of order) {
            ok = await download(variant.url, file);
            if (ok) break;
          }
        }
        if (ok) {
          const user = h.user ? String(h.user) : '';
          return res.json({
            id,
            url: `/api/stock-video/file/${id}.mp4`,
            credit: user ? `Video by ${user} on Pixabay` : 'Pixabay'
          });
        }
      }
      return res.status(502).json({ error: 'تعذر تحميل الفيديو' });
    } catch {
      return res.status(502).json({ error: 'تعذر جلب الفيديو' });
    }
  });

  app.get('/api/stock-video/file/:name', async (req: Request, res: Response) => {
    const name = String(req.params.name || '');
    if (!/^\d+\.mp4$/.test(name)) return res.status(400).end();
    if (!fs.existsSync(path.join(DIR, name))) await refetchById(name.replace('.mp4', ''), path.join(DIR, name));
    res.sendFile(path.join(DIR, name), { headers: { 'Content-Type': 'video/mp4', 'Cache-Control': 'public, max-age=86400' } }, (err) => {
      if (err && !res.headersSent) res.status(404).end();
    });
  });

  // v92: وسيط صور خارجية (Picsum / Pollinations) لتفادي حجب CORS عند التصدير
  app.get('/api/img-proxy', async (req: Request, res: Response) => {
    try {
      const u = new URL(String(req.query.u || ''));
      const okHost = ['picsum.photos', 'fastly.picsum.photos', 'image.pollinations.ai'];
      if (u.protocol !== 'https:' || !okHost.includes(u.hostname)) return res.status(400).end();
      const r = await fetch(u.toString(), { signal: AbortSignal.timeout(25000) });
      const type = r.headers.get('content-type') || '';
      if (!r.ok || !type.startsWith('image/')) return res.status(502).end();
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > 8 * 1024 * 1024) return res.status(502).end();
      res.setHeader('Content-Type', type);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.send(buf);
    } catch {
      return res.status(502).end();
    }
  });
}
