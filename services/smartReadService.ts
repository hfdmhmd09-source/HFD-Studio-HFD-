import { createProxyAI } from './geminiProxy';
import { TEXT_MODEL_CHAIN } from './models';

/**
 * القراءة الذكية: تشكيل داخلي مؤقت للمقطع قبل إرساله لصوت المتصفح (لا يُكتب في مربع النص).
 * 1) قاموس محلي فوري للكلمات الحساسة  2) Gemini (إن توفّر) مع تحقق صارم من عدم تغيّر الحروف
 * 3) تخزين مؤقت  4) عند أي فشل تُستعمل نتيجة القاموس فقط.
 * ملاحظة: لا نستعمل تعابير نمطية بمحارف خاصة؛ كل الفحص بأرقام المحارف (code points).
 */

export const isArabicLetter = (c: number) => (c >= 0x0621 && c <= 0x064a) || c === 0x0671;
export const isDiacritic = (c: number) => (c >= 0x064b && c <= 0x0652) || c === 0x0670 || c === 0x0640;
const isArabicChar = (c: number) => isArabicLetter(c) || isDiacritic(c);

export function stripDiacritics(s: string): string {
  let out = '';
  for (const ch of s) {
    if (!isDiacritic(ch.codePointAt(0) as number)) out += ch;
  }
  return out;
}

const norm = (s: string) => stripDiacritics(s).replace(/\s+/g, ' ').trim();

// قاموس الكلمات الحساسة: [الكلمة كما تُكتب غالباً بدون تشكيل, نطقها المشكّل]
const DICT_PAIRS: [string, string][] = [
  ['الله', 'اللَّهِ'],
  ['لله', 'لِلَّهِ'],
  ['ورحمة', 'وَرَحْمَةُ'],
  ['ورحمه', 'وَرَحْمَةُ'],
  ['رحمة', 'رَحْمَةُ'],
  ['رحمه', 'رَحْمَةُ'],
  ['وبركاته', 'وَبَرَكَاتُهُ'],
  ['عليكم', 'عَلَيْكُمْ'],
  ['السلام', 'السَّلَامُ'],
  ['والسلام', 'وَالسَّلَامُ'],
  ['الصلاة', 'الصَّلَاةُ'],
  ['الصلاه', 'الصَّلَاةُ'],
  ['والصلاة', 'وَالصَّلَاةُ'],
  ['والصلاه', 'وَالصَّلَاةُ'],
  ['الزكاة', 'الزَّكَاةُ'],
  ['الزكاه', 'الزَّكَاةُ'],
  ['الحياة', 'الْحَيَاةُ'],
  ['الحياه', 'الْحَيَاةُ'],
  ['الرحمن', 'الرَّحْمَنِ'],
  ['الرحيم', 'الرَّحِيمِ'],
  ['الحمد', 'الْحَمْدُ'],
  ['العالمين', 'الْعَالَمِينَ'],
  ['رسول', 'رَسُولِ'],
  ['الامين', 'الْأَمِينِ'],
  ['لكن', 'لَكِنْ'],
  ['هذا', 'هَذَا'],
  ['هذه', 'هَذِهِ'],
  ['ذلك', 'ذَلِكَ'],
  ['أولئك', 'أُولَئِكَ'],
  ['هؤلاء', 'هَؤُلَاءِ'],
  ['طه', 'طَهَ'],
  ['ثم', 'ثُمَّ'],
  ['اما', 'أَمَّا'],
  ['أما', 'أَمَّا'],
  ['بعد', 'بَعْدُ'],
  ['الى', 'إِلَى'],
  ['الدين', 'الدِّينِ'],
  ['باحسان', 'بِإِحْسَانٍ'],
  ['واصحابه', 'وَأَصْحَابِهِ'],
  ['وأصحابه', 'وَأَصْحَابِهِ'],
];
const DICT = new Map<string, string>(DICT_PAIRS);

// تقسيم النص إلى رموز: كلمات عربية / غير ذلك (بدون تعابير نمطية)
function tokenize(text: string): { t: string; ar: boolean }[] {
  const tokens: { t: string; ar: boolean }[] = [];
  let cur = '';
  let curAr = false;
  for (const ch of text) {
    const ar = isArabicChar(ch.codePointAt(0) as number);
    if (cur && ar !== curAr) {
      tokens.push({ t: cur, ar: curAr });
      cur = '';
    }
    cur += ch;
    curAr = ar;
  }
  if (cur) tokens.push({ t: cur, ar: curAr });
  return tokens;
}

export function applyDictionary(text: string): string {
  const tokens = tokenize(text);
  const outTokens = tokens.map((tk) => {
    if (!tk.ar) return tk.t;
    if (stripDiacritics(tk.t) !== tk.t) return tk.t; // مشكّلة أصلاً: لا نلمسها
    return DICT.get(tk.t) || tk.t;
  });
  // قاعدة سياق: «على اله» تعني «على آله» وليس «الله»
  const out = outTokens.join('');
  return out.split('على اله ').join('عَلَى آلِهِ ');
}

// ---------- Gemini + تخزين مؤقت ----------
const cache = new Map<string, string>();
const CACHE_MAX = 300;
// بعد فشل جميع النماذج نتوقف مؤقتاً: 15 د إن كان السبب الحصة (429)، و2 د لفشل عابر (مهلة/شبكة)
let geminiDownUntil = 0;

export function resetSmartRead(): void {
  geminiDownUntil = 0;
}

export function isGeminiDown(): boolean {
  return Date.now() < geminiDownUntil;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = window.setTimeout(() => reject(new Error('timeout')), ms);
    p.then(
      (v) => { window.clearTimeout(id); resolve(v); },
      (e) => { window.clearTimeout(id); reject(e); }
    );
  });
}

function stripWrappers(s: string): string {
  let out = s.trim();
  out = out.replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/i, '');
  out = out.replace(/^"""\n?/, '').replace(/\n?"""$/, '');
  return out.trim();
}

export type SmartResult = { text: string; source: 'dict' | 'gemini' | 'cache' };

export async function smartDiacritize(chunk: string): Promise<SmartResult> {
  const base = applyDictionary(chunk);
  if (!chunk.trim()) return { text: chunk, source: 'dict' };
  const hit = cache.get(chunk);
  if (hit) return { text: hit, source: 'cache' };
  if (Date.now() < geminiDownUntil) return { text: base, source: 'dict' };

  const ai = createProxyAI() as any;
  const prompt = `شكّل النص العربي التالي تشكيلاً كاملاً وصحيحاً (فتحة وضمة وكسرة وسكون وشدة وتنوين).
شروط صارمة: لا تغيّر أي حرف أو كلمة، ولا تغيّر ترتيب الكلمات، ولا تضف أو تحذف أي شيء، أضف التشكيل فقط. أعد النص المشكّل فقط بدون شرح أو علامات اقتباس.

"""
${chunk}
"""`;
  const models = [TEXT_MODEL_CHAIN[3], TEXT_MODEL_CHAIN[4], TEXT_MODEL_CHAIN[5]].filter(Boolean);
  let sawQuota = false;
  for (const model of models) {
    try {
      const resp: any = await withTimeout<any>(
        ai.models.generateContent({ model, contents: [{ parts: [{ text: prompt }] }] }),
        20000
      );
      const out = stripWrappers(resp?.text || '');
      // تحقق: الحروف بعد حذف التشكيل يجب أن تطابق الأصل تماماً
      if (out && norm(out) === norm(chunk)) {
        if (cache.size >= CACHE_MAX) {
          const first = cache.keys().next().value;
          if (first !== undefined) cache.delete(first);
        }
        cache.set(chunk, out);
        return { text: out, source: 'gemini' };
      }
      return { text: base, source: 'dict' }; // الناتج غيّر الحروف: نتجاهله
    } catch (e: any) {
      const st = e?.status;
      if (st === 429) sawQuota = true;
      if (st === 429 || st === 503 || st === 500 || st === 404) continue; // جرّب النموذج التالي
      break;
    }
  }
  geminiDownUntil = Date.now() + (sawQuota ? 15 * 60 * 1000 : 2 * 60 * 1000);
  return { text: base, source: 'dict' };
}
