import { createProxyAI } from './geminiProxy';
import { timeoutSignal } from './safeSignal';
import { generateWithFallback } from './models';
import { splitForProofread } from './textProofreadService';

export type ImportLang = 'auto' | 'ar' | 'fr' | 'en';
export const LANG_NAME_AR: Record<string, string> = { ar: 'العربية', fr: 'الفرنسية', en: 'الإنجليزية' };
const LANG_NAME_EN: Record<string, string> = { ar: 'Arabic', fr: 'French', en: 'English' };

// اختيار المحرّك (مجاني أولاً هو الافتراضي، أو Gemini فقط) وطلب إيقاف الترجمة الجارية
const ENGINE_KEY = 'hfd_import_engine';
export const loadEngine = (): 'free' | 'ai' => { try { return localStorage.getItem(ENGINE_KEY) === 'ai' ? 'ai' : 'free'; } catch { return 'free'; } };
export const saveEngine = (v: 'free' | 'ai') => { try { localStorage.setItem(ENGINE_KEY, v); } catch {} };

// محرك الترجمة المختار (مشترك بين كل أماكن الترجمة): تلقائي = Google المجاني ثم Gemini احتياطاً (كما كان)
export type TrEngine = 'auto' | 'google' | 'poll' | 'gemini';
const TR_KEY = 'hfd_tr_engine';
export const loadTrEngine = (): TrEngine => {
  try {
    const v = localStorage.getItem(TR_KEY);
    if (v === 'auto' || v === 'google' || v === 'poll' || v === 'gemini') return v;
    return localStorage.getItem(ENGINE_KEY) === 'ai' ? 'gemini' : 'auto';
  } catch { return 'auto'; }
};
export const saveTrEngine = (v: TrEngine) => {
  try { localStorage.setItem(TR_KEY, v); localStorage.setItem(ENGINE_KEY, v === 'gemini' ? 'ai' : 'free'); window.dispatchEvent(new Event('hfd_tr_engine')); } catch {}
};
let cancelRequested = false;
export const requestCancelTranslation = () => { cancelRequested = true; };

const FR_WORDS = [' le ', ' la ', ' les ', ' des ', ' est ', ' et ', ' que ', ' une ', ' pour ', ' dans ', ' qui '];
const EN_WORDS = [' the ', ' and ', ' of ', ' is ', ' to ', ' that ', ' with ', ' for ', ' this ', ' are '];

// هل النص بلغة الهدف أصلاً؟ (فحص سريع بلا طلب شبكة، لتوفير الحصة)
export function looksLike(text: string, lang: string): boolean {
  const s = ' ' + text.slice(0, 6000).toLowerCase().replace(/\s+/g, ' ') + ' ';
  const letters = (s.match(/\p{L}/gu) || []).length || 1;
  const arabic = (s.match(/[\u0600-\u06FF]/g) || []).length;
  if (lang === 'ar') return arabic / letters > 0.6;
  if (arabic / letters > 0.3) return false;
  const count = (arr: string[]) => arr.reduce((n, w) => n + s.split(w).length - 1, 0);
  const fr = count(FR_WORDS);
  const en = count(EN_WORDS);
  return lang === 'fr' ? fr >= 5 && fr > en * 1.5 : en >= 5 && en > fr * 1.5;
}

function strip(s: string): string {
  let out = s.trim();
  out = out.replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/i, '');
  out = out.replace(/^"""\n?/, '').replace(/\n?"""$/, '');
  return out.trim();
}

const PROMPT = (chunk: string, lang: string) => `ترجم النص التالي إلى ${LANG_NAME_AR[lang]} (${LANG_NAME_EN[lang]}) ترجمة أمينة ودقيقة جملة بجملة.

شروط صارمة:
1. لا تلخّص ولا تحذف ولا تضف أي معلومة أو شرح أو تعليق أو عنوان.
2. حافظ على الفقرات وتسلسل الجمل وعلى نبرة المتكلم وضمير المتكلم.
3. أبقِ أسماء الأعلام والأرقام والتواريخ كما هي.
4. إن وردت آيات قرآنية أو أحاديث فترجم معناها بأمانة دون تغيير أو نقحرة.
5. إن كان جزء من النص بلغة الهدف أصلاً فاتركه كما هو.
6. أخرج النص المترجم فقط، بلا مقدمة ولا علامات تنسيق.

النص:
"""
${chunk}
"""`;

// الترجمة المجانية عبر خادم التطبيق (/api/translate-free): لا تستهلك حصة Gemini
async function freeChunk(text: string, lang: string): Promise<string | null> {
  const r = await fetch('/api/translate-free', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, target: lang }),
    signal: timeoutSignal(30000)
  });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d || !d.success) {
    lastErr.google = d?.detail ? 'الخادم: ' + d.detail : 'ردّ غير صالح من الخادم (HTTP ' + r.status + ')';
    return googleDirect(text, lang); // الخادم محجوب من Google غالباً: نجرّب من المتصفح مباشرة (عنوان هاتفك لا عنوان الخادم)
  }
  const out = typeof d.text === 'string' ? d.text.trim() : '';
  if (!(out && out.length >= text.length * 0.2)) { lastErr.google = 'رد ناقص'; return null; }
  return out;
}

// ===== ترجمة عبر نموذج Pollinations المجاني (/api/translate-llm): يدعم اللهجات، مع حراس جودة (طول، لغة الناتج، عدد الأسطر) =====
// آخر سبب فشل لكل محرك مجاني (يُعرض للمستخدم بدل رسالة عامة)
const lastErr = { google: '', poll: '' };
let typedGen = 0;
export const cancelTyped = () => { typedGen++; };

// محاولة احتياطية: نداء Google من المتصفح مباشرة (قد يُمنع بسياسة CORS؛ يُسجَّل السبب)
async function googleDirect(text: string, lang: string): Promise<string | null> {
  try {
    const q = new URLSearchParams({ client: 'gtx', sl: 'auto', tl: lang, dt: 't' });
    const r = await fetch('https://translate.googleapis.com/translate_a/single?' + q.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: new URLSearchParams({ q: text }).toString(),
      signal: timeoutSignal(20000)
    });
    if (!r.ok) { lastErr.google += ' | مباشر HTTP ' + r.status; return null; }
    const data: any = await r.json();
    const out = Array.isArray(data?.[0]) ? data[0].map((s: any) => (Array.isArray(s) && typeof s[0] === 'string' ? s[0] : '')).join('').trim() : '';
    if (!out || (text.length > 400 && out.length < text.length * 0.25)) { lastErr.google += ' | مباشر: رد ناقص'; return null; }
    return out;
  } catch (e: any) {
    lastErr.google += ' | مباشر: ' + (e?.name === 'TimeoutError' ? 'مهلة' : 'محجوب من المتصفح (CORS/شبكة)');
    return null;
  }
}
let llmTail: Promise<unknown> = Promise.resolve();
const serial = <T>(fn: () => Promise<T>): Promise<T> => { const p = llmTail.then(fn, fn); llmTail = p.catch(() => undefined); return p; };

async function llmCall(body: Record<string, unknown>): Promise<any | null> {
  try {
    const r = await fetch('/api/translate-llm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: timeoutSignal(60000)
    });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || !d.success) { lastErr.poll = d?.error ? String(d.error).slice(0, 120) : `HTTP ${r.status}`; return null; }
    return d.data;
  } catch (e: any) { lastErr.poll = String(e?.name === 'TimeoutError' || e?.name === 'AbortError' ? 'انتهت المهلة' : e?.message || e).slice(0, 80); return null; }
}
const baseOf = (t: string) => (t.startsWith('ar') ? 'ar' : t);
// نسبة الحروف العربية في نص: ارتفاعها في ناتج فرنسي/إنجليزي/فلمنكي يعني أن النموذج ترك جملاً دون ترجمة
const arabicShare = (s: string) => { const l = (s.match(/\p{L}/gu) || []).length || 1; return (s.match(/[\u0600-\u06FF]/g) || []).length / l; };

export const pollChunk = (text: string, target: string): Promise<string | null> => serial(async () => {
  const d = await llmCall({ mode: 'text', text, target });
  const out = typeof d?.text === 'string' ? d.text.trim() : '';
  if (!out) return null;
  const b = baseOf(target);
  if (b !== 'ar' && arabicShare(out) > 0.08) { lastErr.poll = 'بقيت أجزاء عربية دون ترجمة'; return null; }
  if (out.length > 200 && (b === 'ar' || b === 'fr' || b === 'en') && !looksLike(out, b)) return null;
  return out;
});

export const pollLines = (lines: string[], target: string): Promise<string[] | null> => serial(async () => {
  const d = await llmCall({ mode: 'lines', lines, target });
  const arr: string[] | null = Array.isArray(d?.lines) && d.lines.length === lines.length ? d.lines.map((x: any) => String(x)) : null;
  if (arr && baseOf(target) !== 'ar' && arabicShare(arr.join(' ')) > 0.08) { lastErr.poll = 'بقيت أجزاء عربية دون ترجمة'; return null; }
  return arr;
});

// لغات يدعمها Google المجاني (بلا لهجات)
export const GOOGLE_TARGET: Record<string, string | undefined> = { ar: 'ar', ar_standard: 'ar', fr: 'fr', en: 'en' };
// المحرك المجاني الذي يستعمله «تلقائي» للنص المكتوب: Google للغات التي يدعمها وPollinations للهجات (ثم Gemini عند الفشل)
export const pickFree = (e: TrEngine, target: string): 'google' | 'poll' => (e === 'google' ? 'google' : e === 'poll' ? 'poll' : GOOGLE_TARGET[target] ? 'google' : 'poll');

// ترجمة نص مكتوب (أي طول) بمحرك مجاني محدد؛ الجزء الذي يفشل يبقى أصلياً ويُحسب في failed
export async function freeTyped(text: string, target: string, eng: 'google' | 'poll'): Promise<{ text: string; failed: number; reason: string }> {
  const parts = splitForProofread(text, 3500);
  const gen = typedGen;
  let out = '';
  let failed = 0;
  let reason = '';
  for (const p of parts) {
    let r: string | null = null;
    if (typedGen !== gen) { failed++; reason = 'أُوقفت'; out += p.t + p.sep; continue; }
    if (p.t.trim().length < 3) r = p.t;
    else {
      for (let a = 0; a < 2 && !r && typedGen === gen; a++) {
        try { r = eng === 'google' ? await freeChunk(p.t, GOOGLE_TARGET[target] || 'ar') : await pollChunk(p.t, target); } catch (e: any) { r = null; lastErr[eng] = String(e?.name === 'TimeoutError' ? 'انتهت المهلة' : e?.message || e).slice(0, 80); }
      }
    }
    if (!r) { failed++; reason = lastErr[eng] || reason; r = p.t; }
    out += r + p.sep;
  }
  return { text: out.trim(), failed, reason };
}

export type TranslateResult = {
  text: string; total: number; done: number; skipped: number; stopped: boolean; viaFree: number; viaAi: number;
};

// ترجمة على أجزاء (~3500 حرف): الخادم المجاني أولاً ثم Gemini عند الفشل. عند فشل 3 أجزاء متتالية في الاثنين يبقى الباقي بلغته الأصلية ولا يضيع شيء
export async function translateTranscript(
  text: string,
  lang: ImportLang,
  onProgress?: (done: number, total: number, partial: string) => void,
  shouldCancel?: () => boolean
): Promise<TranslateResult> {
  const chunks = splitForProofread(text, 3500);
  const total = chunks.length;
  let ai: any = null;
  let out = '';
  let done = 0, skipped = 0, fails = 0, freeFails = 0, viaFree = 0, viaAi = 0;
  const eng = loadTrEngine();
  const aiOk = eng === 'auto' || eng === 'gemini';
  const useP = eng === 'poll';
  let freeOn = eng !== 'gemini';
  cancelRequested = false;
  let stopped = false;
  const rest = (from: number) => chunks.slice(from).map((c) => c.t + c.sep).join('');
  for (let i = 0; i < chunks.length; i++) {
    if ((shouldCancel && shouldCancel()) || cancelRequested) { stopped = true; out += rest(i); break; }
    const c = chunks[i];
    let res = c.t;
    if (c.t.trim().length >= 3) {
      let got = false;
      if (freeOn) {
        try {
          const f = useP ? await pollChunk(c.t, lang) : await freeChunk(c.t, lang);
          if (f) { res = f; got = true; done++; viaFree++; freeFails = 0; } else { freeFails++; }
        } catch { freeFails++; }
        if (freeFails >= 3) freeOn = false; // الخدمة المجانية متعطلة: نكمل بـ Gemini دون إضاعة الوقت
      }
      if (!got && !aiOk) {
        skipped++;
      } else if (!got) {
        try {
          if (!ai) ai = createProxyAI() as any;
          const resp = await generateWithFallback(ai, { contents: [{ parts: [{ text: PROMPT(c.t, lang) }] }] });
          const fixed = strip(resp?.text || '');
          if (fixed) { res = fixed; done++; viaAi++; } else { skipped++; }
          fails = 0;
        } catch {
          skipped++;
          fails++;
          if (fails >= 3) { stopped = true; out += res + c.sep + rest(i + 1); break; }
        }
      }
    }
    out += res + c.sep;
    onProgress && onProgress(i + 1, total, out);
  }
  return { text: out, total, done, skipped, stopped, viaFree, viaAi };
}

// ===== ترجمة قطعة بقطعة (محاذاة مضمونة مع الأزمنة، لتوليد SRT) =====
export type SegResult = { segments: string[]; total: number; skipped: number; stopped: boolean; viaFree: number; viaAi: number };

const NUM_PROMPT = (lines: string[], lang: string) => `ترجم الأسطر المرقّمة التالية إلى ${LANG_NAME_AR[lang]} (${LANG_NAME_EN[lang]}) ترجمة أمينة جملة بجملة.

شروط صارمة:
1. أخرج نفس عدد الأسطر بنفس الترقيم [رقم] وبنفس الترتيب، سطراً مقابل كل سطر.
2. لا تدمج أسطراً ولا تقسّم سطراً ولا تحذف ولا تضف شيئاً.
3. حافظ على المعنى والنبرة، وأبقِ الأسماء والأرقام. الآيات والأحاديث تُترجم معانيها بأمانة.
4. أخرج الأسطر المترجمة فقط.

${lines.map((l, i) => `[${i + 1}] ${l}`).join('\n')}`;

function parseNumbered(out: string, n: number): string[] | null {
  const res: string[] = new Array(n).fill('');
  let cur = -1;
  for (const line of strip(out).split('\n')) {
    const m = line.match(/^\s*\[(\d+)\]\s*(.*)$/);
    if (m) { cur = parseInt(m[1], 10) - 1; if (cur >= 0 && cur < n) res[cur] = m[2].trim(); }
    else if (cur >= 0 && cur < n && line.trim()) res[cur] = (res[cur] + ' ' + line.trim()).trim();
  }
  return res.every((x) => x) ? res : null;
}

export async function translateSegments(
  segments: string[],
  lang: ImportLang,
  onProgress?: (done: number, total: number, partial: string[]) => void,
  shouldCancel?: () => boolean,
  opts?: { noAi?: boolean } // noAi: استدعاء تلقائي (معاينة/تصدير): مجاني فقط ما لم يختر المستخدم Gemini صراحةً
): Promise<SegResult> {
  const clean = segments.map((s) => s.replace(/\s*\n\s*/g, ' ').trim());
  const out = clean.slice();
  const need = clean.filter((s) => s.length >= 3).length;
  const batches: number[][] = [];
  let cur: number[] = [];
  let len = 0;
  clean.forEach((s, i) => {
    if (s.length < 3) return;
    if (cur.length && (len + s.length > 3000 || cur.length >= 40)) { batches.push(cur); cur = []; len = 0; }
    cur.push(i);
    len += s.length + 1;
  });
  if (cur.length) batches.push(cur);
  const eng = loadTrEngine();
  const aiOk = eng === 'gemini' || (eng === 'auto' && !opts?.noAi);
  const useP = eng === 'poll';
  let freeOn = eng !== 'gemini', freeFails = 0, aiFails = 0, viaFree = 0, viaAi = 0, skipped = 0, processed = 0, stopped = false;
  cancelRequested = false;
  let ai: any = null;
  for (const b of batches) {
    if ((shouldCancel && shouldCancel()) || cancelRequested) { stopped = true; break; }
    const lines = b.map((i) => clean[i]);
    const res: (string | null)[] = new Array(b.length).fill(null);
    if (freeOn) {
      try {
        if (useP) {
          const pl = await pollLines(lines, lang);
          if (pl) { pl.forEach((x, k) => { res[k] = x || null; }); freeFails = 0; } else { freeFails++; }
        }
        const f = useP ? null : await freeChunk(lines.join('\n'), lang);
        let arr: string[] | null = f ? f.split('\n').map((x) => x.trim()) : null;
        if (arr && arr.length !== lines.length) {
          const a2 = f!.split(/\n+/).map((x) => x.trim()).filter(Boolean);
          arr = a2.length === lines.length ? a2 : null;
        }
        if (arr) { arr.forEach((x, k) => { res[k] = x || null; }); freeFails = 0; }
        else if (!useP) {
          // عدد الأسطر لم يتطابق: نترجم كل سطر على حدة (مجاناً)
          for (let k = 0; k < lines.length; k++) {
            const one = await freeChunk(lines[k], lang).catch(() => null);
            if (one) { res[k] = one; freeFails = 0; } else { freeFails++; if (freeFails >= 3) break; }
          }
        }
      } catch { freeFails++; }
      if (freeFails >= 3) freeOn = false;
    }
    viaFree += res.filter(Boolean).length;
    const missing = res.map((x, k) => (x ? -1 : k)).filter((k) => k >= 0);
    if (missing.length && aiOk) {
      try {
        if (!ai) ai = createProxyAI() as any;
        const resp = await generateWithFallback(ai, { contents: [{ parts: [{ text: NUM_PROMPT(missing.map((k) => lines[k]), lang) }] }] });
        const parsed = parseNumbered(resp?.text || '', missing.length);
        if (parsed) { missing.forEach((k, j) => { res[k] = parsed[j]; viaAi++; }); aiFails = 0; } else { aiFails++; }
      } catch { aiFails++; }
      if (aiFails >= 3) stopped = true;
    }
    b.forEach((i, k) => { if (res[k]) out[i] = res[k] as string; else skipped++; });
    processed += b.length;
    onProgress && onProgress(processed, need, out);
    if (stopped) break;
  }
  return { segments: out, total: clean.length, skipped, stopped, viaFree, viaAi };
}

