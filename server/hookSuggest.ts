// HFD Studio - اقتراحات هوك لبداية الفيديو: مجاني أولاً (Pollinations ثم Cloudflare)، طلب واحد، بلا Gemini
// mode=quote: 3 اقتباسات حرفية من النص (تُتحقَّق بأنها جزء من النص)؛ mode=teaser: 3 صيغ تشويق مولَّدة
import type { Express, Request, Response } from 'express';
import { askJsonFreeFirst } from './freeLlm';

const norm = (s: string) => s.replace(/[ً-ٰٟـ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function registerHookRoutes(app: Express) {
  // POST { text(≤3000), mode? } → { success, data:{hooks:string[]} } (يردّ دائماً 200 + {success:false,error})
  app.post('/api/hook-suggest', async (req: Request, res: Response) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const quote = req.body?.mode !== 'teaser';
      if (text.length < 10 || text.length > 3000) return res.json({ success: false, error: 'طلب غير صالح' });
      const prompt = quote
        ? `You pick opening hooks for a short vertical video (TikTok/Shorts) from the script below. Return ONLY a JSON object {"hooks":["...","...","..."]}.
Rules: choose exactly 3 DIFFERENT excerpts copied VERBATIM (same words, same order, no changes, no additions) from the script. Each excerpt is contiguous, 5 to 14 words, ideally one complete striking sentence: the most attention-grabbing parts (a question, a surprising claim, a number, strong emotion). Do not summarize, paraphrase or translate.
Script:
"""
${text}
"""`
        : `You write opening hooks for a short vertical video (TikTok/Shorts) from the script below. Return ONLY a JSON object {"hooks":["...","...","..."]}.
Rules: exactly 3 hooks written in the SAME language as the script (Arabic stays Arabic, French stays French, English stays English; never translate), each at most 8 words and 60 characters, each with a different style (a question, a number or list, a teaser). No hashtags, no emojis, no quotes. Stay faithful to the script, never invent facts, and for religious content stay respectful and never fabricate verses or hadith.
Script:
"""
${text}
"""`;
      const ok = (o: any) => Array.isArray(o?.hooks) && o.hooks.length >= 1 && o.hooks.every((x: any) => typeof x === 'string' && x.trim().length >= 3 && x.length <= 140);
      const got = await askJsonFreeFirst(prompt, ok, { geminiModels: 0, pollMs: 45000, tag: 'hook', cf: true });
      if (!got.data) return res.json({ success: false, error: got.reason });
      let hooks = Array.from(new Set<string>(got.data.hooks.map((x: string) => x.trim())));
      if (quote) { const nt = ' ' + norm(text) + ' '; hooks = hooks.filter((h) => nt.includes(' ' + norm(h.replace(/…$/, '')) + ' ')); }
      hooks = hooks.slice(0, 3);
      if (!hooks.length) return res.json({ success: false, error: 'لا اقتباس صالح' });
      return res.json({ success: true, data: { hooks } });
    } catch (e: any) {
      return res.json({ success: false, error: String(e?.message || e).slice(0, 120) });
    }
  });
}
