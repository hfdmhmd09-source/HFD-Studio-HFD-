// HFD Studio - عنوان ووصف وهاشتاغات للنشر (تيك توك وغيره): Pollinations المجاني فقط، طلب واحد، بلا Gemini
import type { Express, Request, Response } from 'express';
import { askJsonFreeFirst } from './freeLlm';

const LANGS: Record<string, string> = { ar: 'Arabic', fr: 'French', en: 'English' };

export function registerSocialMetaRoutes(app: Express) {
  // POST { text(≤3000), lang:'ar'|'fr'|'en' } → { success, data:{title,description,hashtags[]} } (يردّ دائماً 200 + {success:false,error})
  app.post('/api/social-meta', async (req: Request, res: Response) => {
    try {
      const b = req.body || {};
      const lang = LANGS[String(b.lang)];
      const text = typeof b.text === 'string' ? b.text.trim() : '';
      if (!lang || text.length < 10 || text.length > 3000) return res.json({ success: false, error: 'طلب غير صالح' });
      const prompt = `You write short-video post metadata (TikTok/Shorts) from the script below. Write in ${lang}. Return ONLY a JSON object {"title":"...","description":"...","hashtags":["..."]}.
Rules: title = a strong hook, max 60 characters, no hashtags, no quotes. description = 1-2 short sentences, max 180 characters, ending with a question or call to action, no hashtags. hashtags = exactly 7 items without "#" and without spaces (2 broad, 3 topical, 2 niche). Stay faithful to the script, never invent facts, and for religious content stay respectful and never fabricate verses or hadith.
Script:
"""
${text}
"""`;
      const ok = (o: any) => typeof o?.title === 'string' && o.title.trim().length >= 3 && o.title.length <= 120
        && typeof o?.description === 'string' && o.description.trim().length >= 5
        && Array.isArray(o?.hashtags) && o.hashtags.length >= 3 && o.hashtags.every((x: any) => typeof x === 'string');
      const got = await askJsonFreeFirst(prompt, ok, { geminiModels: 0, pollMs: 45000, tag: 'social-meta' });
      if (!got.data) return res.json({ success: false, error: got.reason });
      const tags = Array.from(new Set<string>(got.data.hashtags.map((x: string) => x.trim().replace(/^#+/, '').replace(/\s+/g, '')).filter(Boolean))).slice(0, 10);
      return res.json({ success: true, data: { title: got.data.title.trim(), description: got.data.description.trim(), hashtags: tags } });
    } catch (e: any) {
      return res.json({ success: false, error: String(e?.message || e).slice(0, 120) });
    }
  });
}
