/* بطاقة ختام اختيارية بعد انتهاء الصوت في تصدير الفيديو (اشترك/تابعنا)؛ تعيد استعمال رسم بطاقة المقدمة على آخر مشهد */
import { drawIntroCard } from './introCard';
import { ensureSubTranslations, cachedTr, type SubLang } from './subLangs';
export const OUTRO_SEC = 3;
export interface OutroPref { on: boolean; title: string }
const KEY = 'hfd_outro';
export const OUTRO_DEFAULT = 'تابعنا ليصلك الجديد';

export const loadOutro = (): OutroPref => {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { on: o?.on === true, title: typeof o?.title === 'string' ? o.title.slice(0, 60) : '' };
  } catch { return { on: false, title: '' }; }
};
export const saveOutro = (p: OutroPref) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} };

export function drawOutroCard(ctx: CanvasRenderingContext2D, width: number, height: number, img: any, title: string, el: number, total: number): void {
  drawIntroCard(ctx, width, height, img, title || OUTRO_DEFAULT, el, total);
}

/** نص بطاقة المقدمة/الختام بكل لغات الترجمة المفعّلة (سطر لكل لغة). الافتراضي من جدول محلي، وغيره يُترجم مجاناً بطلب واحد ويُحفظ */
export const OUTRO_LOCAL: Record<string, string> = { fr: 'Abonnez-vous pour plus de contenu', en: 'Follow for more', ta: 'تابعنا للمزيد' };
export async function multiLangTitle(title: string, langs: SubLang[], local?: Record<string, string>): Promise<string> {
  const t = title.trim();
  if (!t) return '';
  const rest = langs.filter((l) => l !== 'ar');
  if (!rest.length) return t;
  const useLocal = !!local && t === OUTRO_DEFAULT;
  if (!useLocal) { try { await ensureSubTranslations([t], rest); } catch {} }
  const out: string[] = [];
  for (const l of langs) {
    if (l === 'ar') out.push(t);
    else { const x = useLocal ? local![l] : cachedTr(t, l); if (x) out.push(x); }
  }
  return out.length ? out.join('\n') : t; // فشل الترجمة: النص الأصلي بدل اختفاء العنوان
}
