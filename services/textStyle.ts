/* أدوات مشتركة لتنسيق النصوص المرسومة فوق الفيديو (بطاقة الاشتراك والعلامة المائية): خطوط، أحجام، إيموجي. محلي بلا طلبات */
export const FONTS: Record<string, { ar: string; css: string; w: string }> = {
  cairo: { ar: 'عصري', css: '"Cairo", "Tajawal", sans-serif', w: '800' },
  amiri: { ar: 'نسخ', css: '"Amiri", "Cairo", serif', w: '700' },
  kufi: { ar: 'كوفي', css: '"Reem Kufi", "Cairo", sans-serif', w: '700' }
};
export const fontCss = (id: string): string => (FONTS[id] || FONTS.cairo).css;
export const fontW = (id: string): string => (FONTS[id] || FONTS.cairo).w;
export const SIZE_K: Record<string, number> = { s: 0.8, m: 1, l: 1.25 };
export const SIZE_LABEL: Record<string, string> = { s: 'صغير', m: 'وسط', l: 'كبير' };
export const EMOJIS = ['🔔', '▶️', '❤️', '⭐', '🔥', '✨', '👍', '📌'];

let warmed = false;
/** تحميل الخطوط مبكراً كي لا ترسم اللوحة بخط بديل عند أول ظهور */
export const warmFonts = (): void => {
  if (warmed || typeof document === 'undefined' || !(document as any).fonts) return;
  warmed = true;
  ['800 40px "Cairo"', '700 40px "Amiri"', '700 40px "Reem Kufi"'].forEach((f) => { try { (document as any).fonts.load(f); } catch { /* تجاهل */ } });
};
/** أول رمزين (إيموجي أو حرف) من النص */
export const clipGlyph = (s: string): string => {
  const t = (s || '').trim();
  try {
    const Seg = (Intl as any).Segmenter;
    if (Seg) return Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(t) as Iterable<{ segment: string }>).slice(0, 2).map((x) => x.segment).join('');
  } catch { /* تجاهل */ }
  return Array.from(t).slice(0, 2).join('');
};
export const easeOut = (p: number): number => 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3);
export const backOut = (p: number): number => { const c = 1.70158, q = Math.max(0, Math.min(1, p)) - 1; return 1 + (c + 1) * q * q * q + c * q * q; };
export const bounceOut = (p0: number): number => {
  let p = Math.max(0, Math.min(1, p0)); const n = 7.5625, d = 2.75;
  if (p < 1 / d) return n * p * p;
  if (p < 2 / d) { p -= 1.5 / d; return n * p * p + 0.75; }
  if (p < 2.5 / d) { p -= 2.25 / d; return n * p * p + 0.9375; }
  p -= 2.625 / d; return n * p * p + 0.984375;
};
