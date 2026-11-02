import { createProxyAI } from './geminiProxy';
import { generateWithFallback } from './models';
import { splitForProofread } from './textProofreadService';

export type SummarizeLevel = 'light' | 'medium' | 'strong';

export const LEVEL_RATIO: Record<SummarizeLevel, number> = {
  light: 0.75, // يُبقي حوالي 75%
  medium: 0.5, // حوالي 50%
  strong: 0.25, // حوالي 25%
};

export type SummarizeResult = {
  text: string;
  before: number;
  after: number;
  total: number;
  skipped: number;
};

function stripWrappers(s: string): string {
  let out = s.trim();
  out = out.replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/i, '');
  out = out.replace(/^"""\n?/, '').replace(/\n?"""$/, '');
  return out.trim();
}

const PROMPT = (chunk: string, target: number, pct: number, keepSacred: boolean) => `اختصر النص التالي إلى حوالي ${target} حرفاً (أي حوالي ${pct}% من طوله الأصلي).

شروط صارمة:
1. حافظ على ترتيب الأفكار وتسلسلها وعلى المعنى والأفكار الرئيسية، واحذف التكرار والحشو والاستطراد غير الضروري فقط.
2. استعمل نفس لغة النص ونفس لهجته وأسلوبه وضمير المتكلم، ولا تحوّل العامية إلى فصحى.
3. لا تضف أي معلومة أو رأي أو تعليق أو عنوان من عندك.
${keepSacred ? '4. أبقِ الآيات القرآنية والأحاديث النبوية والأرقام والتواريخ وأسماء الأعلام كما هي حرفياً دون تغيير أو اختصار.\n5.' : '4.'} أخرج النص المختصر فقط، بدون مقدمة أو شرح أو علامات اقتباس، ومع الحفاظ على تقسيم الفقرات.

النص:
"""
${chunk}
"""`;

export async function summarizeText(
  text: string,
  level: SummarizeLevel,
  keepSacred: boolean,
  onProgress?: (done: number, total: number) => void,
  shouldCancel?: () => boolean
): Promise<SummarizeResult> {
  const ai = createProxyAI() as any;
  const ratio = LEVEL_RATIO[level];
  const pct = Math.round(ratio * 100);
  const chunks = splitForProofread(text, 3000);
  const total = chunks.length;
  let skipped = 0;
  let consecutiveFails = 0;
  let out = '';

  for (let i = 0; i < chunks.length; i++) {
    if (shouldCancel && shouldCancel()) break;
    const c = chunks[i];
    let result = c.t;
    if (c.t.trim().length >= 150) {
      const target = Math.max(60, Math.round(c.t.length * ratio));
      try {
        const resp = await generateWithFallback(ai, {
          contents: [{ parts: [{ text: PROMPT(c.t, target, pct, keepSacred) }] }],
        });
        const fixed = stripWrappers(resp?.text || '');
        // نقبل الناتج فقط إذا كان أقصر فعلاً من الأصل وليس مبالغاً في الحذف
        if (fixed && fixed.length < c.t.length * 0.95 && fixed.length > target * 0.4) {
          result = fixed;
        } else {
          skipped++;
        }
        consecutiveFails = 0;
      } catch (e) {
        skipped++;
        consecutiveFails++;
        if (consecutiveFails >= 3) throw e;
      }
    }
    out += result + c.sep;
    onProgress && onProgress(i + 1, total);
  }
  return { text: out, before: text.length, after: out.length, total, skipped };
}
