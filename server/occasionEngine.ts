import { getKey } from './userKeys';
// HFD Studio - محرك اقتراح الصور حسب كلمات بحث وكلمات إلزامية (عام وغير مخصص لمناسبة)
import type { Express, Request, Response } from 'express';

const BANNED = /halloween|pumpkin|witch|christmas|santa|baby|infant|woman|women|girl|\bman\b|\bmen\b|boy|child|kid|people|person|crowd|couple|family|portrait|model|bikini|nude/i;
const IMG_HOSTS = ['cdn.pixabay.com', 'pixabay.com', 'images.pexels.com'];
const MAX_BYTES = 6 * 1024 * 1024;

interface Item { id: string; thumb: string; full: string; credit: string; }

const strList = (v: any, max: number, len: number): string[] =>
  Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().slice(0, len)).slice(0, max) : [];

const shuffle = <T,>(a: T[]): T[] => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

async function getJson(url: string, headers: Record<string, string> = {}): Promise<any | null> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function searchPixabay(q: string, page: number, must: string[]): Promise<Item[]> {
  const key = (getKey('pixabay') || '').trim();
  if (!key) return [];
  const data = await getJson(`https://pixabay.com/api/?key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}&image_type=photo&orientation=vertical&min_width=720&safesearch=true&per_page=40&page=${page}`);
  const hits: any[] = Array.isArray(data?.hits) ? data.hits : [];
  return hits
    .filter((h) => {
      const tags = String(h.tags || '').toLowerCase();
      if (BANNED.test(tags)) return false;
      return must.length === 0 || must.some((m) => tags.includes(m.toLowerCase()));
    })
    .map((h) => ({
      id: 'pb' + h.id,
      thumb: String(h.webformatURL || h.previewURL || ''),
      full: String(h.largeImageURL || h.webformatURL || ''),
      credit: h.user ? `Photo by ${h.user} on Pixabay` : 'Pixabay'
    }))
    .filter((x) => x.thumb && x.full);
}

async function searchPexels(q: string, page: number, must: string[]): Promise<Item[]> {
  const key = (getKey('pexels') || '').trim();
  if (!key) return [];
  const data = await getJson(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&orientation=portrait&per_page=30&page=${page}`, { Authorization: key });
  const photos: any[] = Array.isArray(data?.photos) ? data.photos : [];
  return photos
    .filter((p) => {
      const alt = String(p.alt || '').toLowerCase();
      if (BANNED.test(alt)) return false;
      return must.length === 0 || must.some((m) => alt.includes(m.toLowerCase()));
    })
    .map((p) => ({
      id: 'px' + p.id,
      thumb: String(p.src?.medium || ''),
      full: String(p.src?.large2x || p.src?.large || ''),
      credit: p.photographer ? `Photo by ${p.photographer} on Pexels` : 'Pexels'
    }))
    .filter((x) => x.thumb && x.full);
}

export function registerOccasionRoutes(app: Express) {
  // POST { queries: string[], must?: string[], excludeIds?: string[], page?: number, count?: number }
  app.post('/api/occasion-images', async (req: Request, res: Response) => {
    try {
      const b = req.body || {};
      const queries = strList(b.queries, 4, 80);
      const must = strList(b.must, 12, 30);
      const exclude = new Set(strList(b.excludeIds, 200, 40));
      const page = Math.min(Math.max(parseInt(b.page, 10) || 1, 1), 5);
      const count = Math.min(Math.max(parseInt(b.count, 10) || 8, 1), 12);
      if (queries.length === 0) return res.status(400).json({ error: 'queries مطلوبة' });
      if (!(getKey('pixabay') || '').trim() && !(getKey('pexels') || '').trim()) {
        return res.status(503).json({ error: 'لا يوجد مفتاح PIXABAY_API_KEY أو PEXELS_API_KEY' });
      }

      const lists = await Promise.all(
        queries.map(async (q) => shuffle([...(await searchPixabay(q, page, must)), ...(await searchPexels(q, page, must))]))
      );

      // دمج بالتناوب بين الاستعلامات لتنويع النتائج، بلا تكرار أو ما سبق عرضه
      const seen = new Set<string>();
      const out: Item[] = [];
      for (let i = 0; out.length < count; i++) {
        let any = false;
        for (const l of lists) {
          if (i < l.length) {
            any = true;
            const it = l[i];
            if (!seen.has(it.id) && !exclude.has(it.id) && out.length < count) {
              seen.add(it.id);
              out.push(it);
            }
          }
        }
        if (!any) break;
      }
      return res.json({ items: out });
    } catch {
      return res.status(502).json({ error: 'تعذر جلب الصور المقترحة' });
    }
  });

  // POST { url } → { dataUrl }  (مضيفون موثوقون فقط)
  app.post('/api/occasion-pick', async (req: Request, res: Response) => {
    try {
      const u = new URL(String(req.body?.url || ''));
      if (u.protocol !== 'https:' || !IMG_HOSTS.includes(u.hostname)) {
        return res.status(400).json({ error: 'رابط غير مسموح' });
      }
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 12000);
      let r: Response | any;
      try {
        r = await fetch(u.toString(), { signal: ctl.signal });
      } finally {
        clearTimeout(t);
      }
      if (!r.ok) return res.status(502).json({ error: 'تعذر تحميل الصورة' });
      const type = String(r.headers.get('content-type') || 'image/jpeg').toLowerCase();
      if (!type.startsWith('image/')) return res.status(502).json({ error: 'ليست صورة' });
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 1000 || buf.length > MAX_BYTES) return res.status(502).json({ error: 'حجم غير مناسب' });
      return res.json({ dataUrl: `data:${type};base64,${buf.toString('base64')}` });
    } catch {
      return res.status(400).json({ error: 'طلب غير صالح' });
    }
  });
}
