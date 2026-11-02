// HFD Studio - تأليف الحوار: المجاني أولاً (Pollinations) ثم Gemini احتياطاً، مع سبب فشل مقروء
import type { Express, Request, Response } from 'express';
import { askJsonFreeFirst } from './freeLlm';

export function registerDialogueRoutes(app: Express) {
  // POST { prompt (≤8000) } → { text, source } | { error }
  // يردّ دائماً بحالة 200 لأن وسيط AI Studio يحوّل أخطاء 5xx إلى صفحة HTML
  app.post('/api/dialogue-compose', async (req: Request, res: Response) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      if (prompt.length < 20 || prompt.length > 8000) return res.json({ error: 'طلب غير صالح' });
      const wrapped = prompt + '\n\nأعد الناتج ككائن JSON واحد فقط بهذا الشكل ولا تكتب أي شيء خارجه: {"text":"النص الكامل الجاهز للإلقاء"} (استعمل \\n لفصل الأسطر).';
      const got = await askJsonFreeFirst(
        wrapped,
        (o: any) => typeof o?.text === 'string' && o.text.trim().length >= 20,
        { tag: 'dialogue', pollMs: 40000, geminiMs: 35000, geminiModels: 2 }
      );
      if (!got.data) return res.json({ error: 'تعذّر التأليف: ' + got.reason });
      return res.json({ text: String(got.data.text).trim(), source: got.source });
    } catch (e: any) {
      return res.json({ error: 'تعذّر التأليف: ' + String(e?.message || e).slice(0, 120) });
    }
  });
}
