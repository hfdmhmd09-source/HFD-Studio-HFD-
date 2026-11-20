import { translateSegments } from './transcriptTranslateService';
import { detectLang } from './langDetect';
import { canvasApos } from './canvasText';

/* لغات سطور الترجمة المطبوعة على الفيديو: أصلي (ar) + فرنسي + إنجليزي بأي دمج؛ الترجمة مجانية أولاً وتُحفظ لكل سطر */
// ar = «الأصل» (لغة نص الفيديو أياً كانت)، ta = ترجمة إلى العربية (لفيديو أصله فرنسي/إنجليزي مثلاً)
export type SubLang = 'ar' | 'fr' | 'en' | 'ta';
export const SUB_LANG_ORDER: SubLang[] = ['ar', 'fr', 'en', 'ta'];
const target = (l: SubLang): 'ar' | 'fr' | 'en' => (l === 'ta' ? 'ar' : l);
const KEY = 'hfd_sub_langs';
const CK = 'hfd_sub_tr_v2'; // v2: تُهمل ترجمات قديمة أعادت كتابة أسطر قصيرة بلغتها (Amîn ← Amen)

export const loadSubLangs = (): SubLang[] => {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || '[]');
    const r = SUB_LANG_ORDER.filter((l) => Array.isArray(a) && a.includes(l));
    return r.length ? r : ['ar'];
  } catch { return ['ar']; }
};
export const saveSubLangs = (l: SubLang[]) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {} };

let cache: Record<string, string> | null = null;
const getCache = (): Record<string, string> => {
  if (!cache) { try { cache = JSON.parse(localStorage.getItem(CK) || '{}') || {}; } catch { cache = {}; } }
  return cache as Record<string, string>;
};
const persist = () => {
  try {
    const c = getCache();
    const k = Object.keys(c);
    if (k.length > 600) k.slice(0, k.length - 600).forEach((x) => { delete c[x]; });
    localStorage.setItem(CK, JSON.stringify(c));
  } catch {}
};
const ck = (l: string, t: string) => l + '|' + t;
export const cachedTr = (t: string, l: string): string => getCache()[ck(l, t.trim())] || '';

/** يترجم الأسطر غير المحفوظة فقط (محركات نافذة الترجمة الحالية). يعيد عدد ما تعذّر */
// أسطر تعذّرت ترجمتها تلقائياً: لا تُعاد المحاولة قبل 10 دقائق (فلا يتكرر الطلب مع كل فتح معاينة أو تصدير)
const failedAt = new Map<string, number>();
const FAIL_TTL = 10 * 60 * 1000;
/** allowAi=false (الافتراضي، للاستدعاء التلقائي): خوادم مجانية فقط؛ true من زر صريح فيُسمح بـGemini احتياطاً */
export async function ensureSubTranslations(texts: string[], langs: SubLang[], allowAi = false): Promise<{ failed: number }> {
  let failed = 0;
  // سطر بكتابة غير الغالبة (آية عربية داخل نص فرنسي مثلاً) يبقى أصلياً بلا ترجمة؛ تُحسب فقط حين تتعدد الأسطر
  const arShare = (t: string) => { const a = (t.match(/\p{Script=Arabic}/gu) || []).length; const n = (t.match(/\p{L}/gu) || []).length; return n ? a / n : 0; };
  const domAr = texts.reduce((s, t) => s + arShare(t) * t.length, 0) / (texts.reduce((s, t) => s + t.length, 0) || 1) > 0.5;
  const keep = (t: string) => texts.length > 1 && (arShare(t) > 0.3) !== domAr;
  for (const l of langs) {
    if (l === 'ar') continue;
    // نص بلغة الهدف أصلاً: لا ترجمة ولا طلب (يُخزَّن كما هو)
    // السطر القصير (كلمة أو كلمتان) لا يكشف كاشف اللغة لغته: يأخذ لغة الفيديو الغالبة فلا يُرسَل للترجمة فيُعاد كتابته (Amîn ← Amen)
    const dom = texts.length > 1 ? detectLang(texts.join(' ')) : null;
    for (const t0 of texts) { const t = t0.trim(); if (t.length >= 2 && !cachedTr(t, l) && (detectLang(t) ?? dom) === target(l)) getCache()[ck(l, t)] = t; }
    const need = Array.from(new Set(texts.map((t) => t.trim()).filter((t) => t.length >= 2 && !cachedTr(t, l) && !keep(t) && (allowAi || Date.now() - (failedAt.get(ck(l, t)) || 0) > FAIL_TTL))));
    if (!need.length) continue;
    try {
      const r = await translateSegments(need, target(l), undefined, undefined, { noAi: !allowAi });
      need.forEach((t, i) => {
        const o = r.segments[i];
        if (o && (o !== t || !r.skipped)) getCache()[ck(l, t)] = o; else { failed++; failedAt.set(ck(l, t), Date.now()); } // ترجمة مطابقة للأصل تُحفظ فقط إن لم يتعذّر شيء في الدفعة
      });
      persist();
    } catch { failed += need.length; need.forEach((t) => failedAt.set(ck(l, t), Date.now())); }
  }
  return { failed };
}

/** سطور العرض للجملة الحالية بترتيب (أصلي، فرنسي، إنجليزي)؛ ما لم تُترجم بعد يُهمل */
export const subTracks = (text: string, langs: SubLang[]): string[] => {
  const out: string[] = [];
  for (const l of langs) {
    if (l === 'ar') out.push(text);
    else { const x = cachedTr(text, l); if (x && !out.includes(x)) out.push(x); }
  }
  return (out.length ? out : [text]).map(canvasApos);
};

/** صفحات من سطرين كحد أقصى لكل لغة بخط ثابت (لا يصغر): تُقسَّم كل لغة إلى P جزءاً بالكلمات تتتابع داخل زمن الجملة، وتُختار الصفحة بنسبة التقدم frac (0..1) موزونة بعدد الحروف */
export function fitPaged(ctx: CanvasRenderingContext2D, tracks: string[], maxW: number, fontPx: number, frac: number, perTrack = 2): { fontPx: number; lines: string[]; tIdx: number[]; wordOffset: number; pages: number } {
  ctx.font = `bold ${fontPx}px "Cairo", "Tajawal", sans-serif`;
  const wrap = (txt: string): string[] => {
    const out: string[] = []; let cur = '';
    for (const w of txt.split(' ')) {
      const test = cur ? cur + ' ' + w : w;
      if (cur && ctx.measureText(test).width > maxW && !/^[?!:;»]+$/.test(w)) { out.push(cur); cur = w; } else { cur = test; }
    }
    if (cur) out.push(cur);
    return out;
  };
  const words = tracks.map((t) => t.split(' '));
  const part = (ti: number, k: number, P: number): string => {
    const n = words[ti].length;
    return words[ti].slice(Math.round((k * n) / P), Math.round(((k + 1) * n) / P)).join(' ');
  };
  let P = Math.max(1, ...tracks.map((t) => Math.ceil(wrap(t).length / perTrack)));
  for (; P < 8; P++) {
    let ok = true;
    for (let k = 0; k < P && ok; k++) for (let ti = 0; ti < tracks.length; ti++) { if (wrap(part(ti, k, P)).length > perTrack) { ok = false; break; } }
    if (ok) break;
  }
  const wts: number[] = [];
  for (let k = 0; k < P; k++) wts.push(Math.max(1, tracks.reduce((a, _t, ti) => a + part(ti, k, P).length, 0)));
  const tot = wts.reduce((a, b) => a + b, 0);
  let acc = 0, page = P - 1;
  const f = Math.max(0, Math.min(0.9999, frac));
  for (let k = 0; k < P; k++) { acc += wts[k] / tot; if (f < acc) { page = k; break; } }
  const lines: string[] = []; const tIdx: number[] = [];
  tracks.forEach((_t, ti) => { wrap(part(ti, page, P)).forEach((l) => { lines.push(l); tIdx.push(ti); }); });
  return { fontPx, lines, tIdx, wordOffset: Math.round((page * words[0].length) / P), pages: P };
}

/** وضع الكلمات: مجموعة 1–3 كلمات بخط كبير (سطران كحد أقصى)، تحتها ترجمة الجملة كاملة بخط صغير (تتتابع صفحاتها إن طالت) */
export function fitChunk(ctx: CanvasRenderingContext2D, subText: string, langs: SubLang[], chunk: string, maxW: number, baseSize: number, frac: number): { fontPx: number; lines: string[]; tIdx: number[]; wordOffset: number; pages: number; fonts: number[] } {
  const orig = canvasApos(subText);
  const others = subTracks(subText, langs).filter((x) => x !== orig);
  const a = fitTracks(ctx, [canvasApos(chunk)], maxW, baseSize * 1.35, Math.max(12, baseSize * 0.5), Math.max(1, baseSize * 0.1));
  const b = others.length ? fitPaged(ctx, others, maxW, Math.max(12, baseSize * 0.62), frac) : null;
  return {
    fontPx: a.fontPx, wordOffset: 0, pages: 1,
    lines: a.lines.concat(b ? b.lines : []),
    tIdx: a.tIdx.concat(b ? b.tIdx.map((x) => x + 1) : []),
    fonts: a.lines.map(() => a.fontPx).concat(b ? b.lines.map(() => b.fontPx) : []),
  };
}

/** تقسيم السطور وضبط حجم الخط معاً؛ مع مسار واحد يطابق السلوك القديم تماماً */
export function fitTracks(ctx: CanvasRenderingContext2D, tracks: string[], maxW: number, baseSize: number, minSize: number, step: number): { fontPx: number; lines: string[]; tIdx: number[] } {
  let fontPx = baseSize;
  let lines: string[] = [];
  let tIdx: number[] = [];
  const limit = tracks.length > 1 ? 5 : 3;
  for (;;) {
    ctx.font = `bold ${fontPx}px "Cairo", "Tajawal", sans-serif`;
    lines = []; tIdx = [];
    tracks.forEach((tr, ti) => {
      let cur = '';
      for (const w of tr.split(' ')) {
        const test = cur ? cur + ' ' + w : w;
        if (cur && ctx.measureText(test).width > maxW && !/^[?!:;»]+$/.test(w)) { lines.push(cur); tIdx.push(ti); cur = w; } else { cur = test; }
      }
      if (cur) { lines.push(cur); tIdx.push(ti); }
    });
    if (lines.length <= limit || fontPx <= minSize) break;
    fontPx -= step;
  }
  return { fontPx, lines, tIdx };
}
