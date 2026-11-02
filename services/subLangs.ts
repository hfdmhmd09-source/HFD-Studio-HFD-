import { translateSegments } from './transcriptTranslateService';

/* لغات سطور الترجمة المطبوعة على الفيديو: أصلي (ar) + فرنسي + إنجليزي بأي دمج؛ الترجمة مجانية أولاً وتُحفظ لكل سطر */
export type SubLang = 'ar' | 'fr' | 'en';
export const SUB_LANG_ORDER: SubLang[] = ['ar', 'fr', 'en'];
const KEY = 'hfd_sub_langs';
const CK = 'hfd_sub_tr_v1';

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
export async function ensureSubTranslations(texts: string[], langs: SubLang[]): Promise<{ failed: number }> {
  let failed = 0;
  for (const l of langs) {
    if (l === 'ar') continue;
    const need = Array.from(new Set(texts.map((t) => t.trim()).filter((t) => t.length >= 2 && !cachedTr(t, l))));
    if (!need.length) continue;
    try {
      const r = await translateSegments(need, l);
      need.forEach((t, i) => {
        const o = r.segments[i];
        if (o && o !== t) getCache()[ck(l, t)] = o; else failed++;
      });
      persist();
    } catch { failed += need.length; }
  }
  return { failed };
}

/** سطور العرض للجملة الحالية بترتيب (أصلي، فرنسي، إنجليزي)؛ ما لم تُترجم بعد يُهمل */
export const subTracks = (text: string, langs: SubLang[]): string[] => {
  const out: string[] = [];
  for (const l of langs) {
    if (l === 'ar') out.push(text);
    else { const x = cachedTr(text, l); if (x) out.push(x); }
  }
  return out.length ? out : [text];
};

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
        if (cur && ctx.measureText(test).width > maxW) { lines.push(cur); tIdx.push(ti); cur = w; } else { cur = test; }
      }
      if (cur) { lines.push(cur); tIdx.push(ti); }
    });
    if (lines.length <= limit || fontPx <= minSize) break;
    fontPx -= step;
  }
  return { fontPx, lines, tIdx };
}
