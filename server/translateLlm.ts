// HFD Studio - ترجمة مجانية عبر نموذج Pollinations (يدعم اللهجات)، بحراس جودة صارمة. لا Gemini هنا أبداً (الحصة تبقى بيد المستخدم)
import type { Express, Request, Response } from 'express';
import { askJsonFreeFirst } from './freeLlm';

// وصف لغة/لهجة الهدف (معرّفات التطبيق)
const TARGETS: Record<string, string> = {
  ar: 'clear Modern Standard Arabic (فصحى)',
  ar_standard: 'clear Modern Standard Arabic (فصحى)',
  ar_morocco: 'authentic Moroccan Arabic (Darija) written in Arabic script',
  ar_egypt: 'natural Egyptian colloquial Arabic written in Arabic script',
  ar_saudi: 'refined Saudi/Gulf Arabic dialect written in Arabic script',
  fr: 'fluent, faithful French',
  en: 'fluent, faithful English',
  nl_be: 'Belgian Dutch (Flemish)'
};

const RULES = 'Be faithful and complete: never summarize, omit, add, explain or merge anything. Keep names, numbers and dates. Translate the meaning of Quran verses and hadith faithfully without transliteration. If a part is already in the target language, keep it as is.';

export function registerTranslateLlmRoutes(app: Express) {
  // POST { mode:'text', text(≤4000), target } → { success, data:{text} }
  // POST { mode:'lines', lines[≤60], target } → { success, data:{lines} }   (يردّ دائماً 200 + {success:false,error})
  app.post('/api/translate-llm', async (req: Request, res: Response) => {
    try {
      const b = req.body || {};
      const desc = TARGETS[String(b.target)];
      if (!desc) return res.json({ success: false, error: 'لغة غير مدعومة' });
      if (b.mode === 'lines') {
        const lines: string[] = Array.isArray(b.lines) ? b.lines.map((x: any) => String(x ?? '')) : [];
        const n = lines.length;
        if (!n || n > 60 || lines.join('\n').length > 4000) return res.json({ success: false, error: 'طلب غير صالح' });
        const prompt = `You are a professional translator. Translate EACH numbered line below into ${desc}. ${RULES}\nReturn ONLY a JSON object {"lines":[...]} containing exactly ${n} strings, in the same order, one per input line (no numbering inside the strings).\n\n` + lines.map((l, i) => `[${i + 1}] ${l}`).join('\n');
        const ok = (o: any) => Array.isArray(o?.lines) && o.lines.length === n && o.lines.every((x: any, i: number) => typeof x === 'string' && (lines[i].trim().length < 3 || (x.trim().length > 0 && x.length >= lines[i].length * 0.25 && x.length <= lines[i].length * 4 + 20)));
        const got = await askJsonFreeFirst(prompt, ok, { geminiModels: 0, pollMs: 45000, tag: 'translate-llm' });
        if (!got.data) return res.json({ success: false, error: got.reason });
        return res.json({ success: true, data: { lines: got.data.lines.map((x: string) => x.trim()) } });
      }
      const text = typeof b.text === 'string' ? b.text.trim() : '';
      if (!text || text.length > 4000) return res.json({ success: false, error: 'طلب غير صالح' });
      const prompt = `You are a professional translator. Translate the text below into ${desc}. ${RULES} Preserve paragraph breaks (use \\n inside the JSON string).\nReturn ONLY a JSON object {"text":"..."} with the full translation.\n\nTEXT:\n"""\n${text}\n"""`;
      const ok = (o: any) => typeof o?.text === 'string' && o.text.trim().length > 0 && (text.length < 80 || (o.text.length >= text.length * 0.45 && o.text.length <= text.length * 4));
      const got = await askJsonFreeFirst(prompt, ok, { geminiModels: 0, pollMs: 45000, tag: 'translate-llm' });
      if (!got.data) return res.json({ success: false, error: got.reason });
      return res.json({ success: true, data: { text: String(got.data.text).trim() } });
    } catch (e: any) {
      return res.json({ success: false, error: String(e?.message || e).slice(0, 120) });
    }
  });
}
