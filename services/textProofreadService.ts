import { createProxyAI } from './geminiProxy';
import { generateWithFallback } from './models';
import { timeoutSignal } from './safeSignal';

export type ProofResult = { text: string; changed: number; total: number; skipped: number };

type Piece = { t: string; sep: string };

// تقسيم النص إلى أجزاء (~1800 حرف) عند حدود الأسطر والجمل مع حفظ الفواصل الأصلية
export function splitForProofread(text: string, max = 1800): Piece[] {
  const units: Piece[] = [];
  const lines = text.split('\n');
  lines.forEach((line, li) => {
    const lineSep = li < lines.length - 1 ? '\n' : '';
    if (line.length <= max) {
      units.push({ t: line, sep: lineSep });
      return;
    }
    const sents = line.match(/[^.!?؟]+[.!?؟]*\s*/g) || [line];
    const pieces: string[] = [];
    for (const s of sents) {
      if (s.length <= max) pieces.push(s);
      else {
        // قصّ عند آخر مسافة قبل الحد بدل منتصف الكلمة
        let i = 0;
        while (i < s.length) {
          let j = Math.min(s.length, i + max);
          if (j < s.length) { const k = s.lastIndexOf(' ', j); if (k > i + max * 0.5) j = k + 1; }
          pieces.push(s.slice(i, j));
          i = j;
        }
      }
    }
    pieces.forEach((p, pi) => units.push({ t: p, sep: pi < pieces.length - 1 ? '' : lineSep }));
  });
  const chunks: Piece[] = [];
  let cur = '';
  let curSep = '';
  for (const u of units) {
    if (cur && cur.length + curSep.length + u.t.length > max) {
      chunks.push({ t: cur, sep: curSep });
      cur = '';
      curSep = '';
    }
    cur = cur ? cur + curSep + u.t : u.t;
    curSep = u.sep;
  }
  if (cur || curSep) chunks.push({ t: cur, sep: curSep });
  return chunks;
}

const PROMPT = (chunk: string) => `أنت مدقق لغوي محترف. صحّح فقط الأخطاء الإملائية والنحوية وعلامات الترقيم الواضحة في النص التالي، بنفس لغته ولهجته.

شروط صارمة:
1. لا تلخّص ولا تحذف أي جملة ولا تضف أي جملة ولا تغيّر المعنى ولا الأسلوب.
2. إذا كان النص بلهجة عامية (دارجة) فأبقِ اللهجة كما هي ولا تحوّلها إلى فصحى، وصحّح فقط الأخطاء الإملائية الواضحة.
3. حافظ تماماً على الأسطر والفقرات كما هي، وعلى أي نص بين [ ] أو ( ) دون تغيير.
4. أخرج النص المصحَّح فقط، بدون مقدمة أو شرح أو علامات اقتباس أو كتل كود.

النص:
"""
${chunk}
"""`;

function stripWrappers(s: string): string {
  let out = s.trim();
  out = out.replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/i, '');
  out = out.replace(/^"""\n?/, '').replace(/\n?"""$/, '');
  return out.trim();
}

export async function proofreadText(
  text: string,
  onProgress?: (done: number, total: number) => void,
  shouldCancel?: () => boolean
): Promise<ProofResult> {
  const ai = createProxyAI() as any;
  const chunks = splitForProofread(text);
  const total = chunks.length;
  let changed = 0;
  let skipped = 0;
  let consecutiveFails = 0;
  let lastErr: any = null;
  let out = '';

  for (let i = 0; i < chunks.length; i++) {
    if (shouldCancel && shouldCancel()) break;
    const c = chunks[i];
    let result = c.t;
    if (c.t.trim()) {
      try {
        const resp = await generateWithFallback(ai, { contents: [{ parts: [{ text: PROMPT(c.t) }] }], config: { abortSignal: timeoutSignal(60000) } });
        const fixed = stripWrappers(resp?.text || '');
        const ratio = fixed.length / Math.max(1, c.t.length);
        if (fixed && ratio >= 0.8 && ratio <= 1.25) {
          result = fixed;
          if (fixed.trim() !== c.t.trim()) changed++;
        } else {
          skipped++; // الناتج مشبوه (اختصار أو إضافة) فنُبقي الأصل
        }
        consecutiveFails = 0;
      } catch (e) {
        skipped++;
        lastErr = e;
        consecutiveFails++;
        if (consecutiveFails >= 3) throw e;
      }
    }
    out += result + c.sep;
    onProgress && onProgress(i + 1, total);
  }
  // فشل الطلب ولم يُصحَّح شيء: خطأ، لا «النص سليم»
  if (!changed && lastErr && !shouldCancel?.()) throw lastErr;
  return { text: out, changed, total, skipped };
}

export async function diacritizeText(text: string): Promise<string> {
  if (!text.trim()) return text;
  const ai = createProxyAI() as any;
  const chunks = splitForProofread(text, 1200);
  let out = '';
  for (const c of chunks) {
    let res = c.t;
    if (c.t.trim()) {
      try {
        const prompt = `أضف التشكيل (الحركات الإعرابية والضبط الصحيح) باللغة العربية للنص التالي، بدقة تامة، وبدون تغيير أي حرف أو كلمة أو إضافة أو حذف، وبدون مقدمات أو شرح، أخرج النص المشكّل فقط:\n\n"""\n${c.t}\n"""`;
        const resp = await generateWithFallback(ai, { contents: [{ parts: [{ text: prompt }] }] });
        const fixed = stripWrappers(resp?.text || '');
        if (fixed && fixed.length >= c.t.length * 0.8 && fixed.length <= c.t.length * 1.3) {
          res = fixed;
        }
      } catch (e) {
        // fallback
      }
    }
    out += res + c.sep;
  }
  return out;
}
