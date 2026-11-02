// services/arabicMatch.ts — مطابقة الكلمات العربية بدقة (بدل البحث الجزئي داخل الكلمات)
let lastText = '';
let lastWords: Set<string> = new Set();

function wordsOf(clean: string): Set<string> {
  if (clean === lastText) return lastWords;
  const out = new Set<string>();
  for (const w of clean.split(/[^ء-ي]+/).filter(Boolean)) {
    out.add(w);
    const st = w.replace(/^[وفبلك]{0,2}(?:ال)?/, '');
    if (st.length >= 2) out.add(st);
  }
  lastText = clean;
  lastWords = out;
  return out;
}

/**
 * يستبدل clean.includes(x):
 * - العبارة (فيها مسافة): بحث نصي عادي.
 * - الكلمة القصيرة (أقل من 4 أحرف): تطابق كلمة كاملة فقط (فلا تُحسب «ماء» داخل «السماء»).
 * - الكلمة الأطول: تقبل لاحقة حتى حرفين.
 */
export function matchStem(clean: string, stem: string): boolean {
  if (!clean || !stem) return false;
  if (stem.indexOf(' ') >= 0) return clean.includes(stem);
  for (const w of wordsOf(clean)) {
    if (w === stem) return true;
    if (stem.length >= 4 && w.startsWith(stem) && w.length - stem.length <= 2) return true;
  }
  return false;
}

/** تطبيع عربي خفيف (للنصوص الخام) */
export function normalizeArabicLite(text: string): string {
  return (text || '')
    .replace(/[ً-ٰٟۖ-ۜ۟-۪ۨ-ۭ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ئ/g, 'ي')
    .replace(/ؤ/g, 'و')
    .toLowerCase();
}
