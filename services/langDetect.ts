// كشف لغة نص (عربي/فرنسي/إنجليزي) بسجل بسيط: نسبة الحروف حسب الكتابة + كلمات شائعة. يعيد null عند الشك (لا قرار خاطئ)
export type DetLang = 'ar' | 'fr' | 'en';
const W = (s: string) => new Set(s.split(' '));
const STOP: Record<'fr' | 'en', Set<string>> = {
  fr: W('le la les un une des du de et est sont que qui dans pour par sur avec ne pas plus ce cette ces il elle ils nous vous je tu au aux en son sa ses leur mais ou donc car comme être avoir fait tout très'),
  en: W('the and is are of to in that it for with as was on be by this not you he she they we have has will from or an at but your his her their what which'),
};
export function detectLang(text: string): DetLang | null {
  const s = (text || '').slice(0, 400);
  const ar = (s.match(/\p{Script=Arabic}/gu) || []).length; // كل الحروف العربية (بلا أحرف تحكم مخفية)
  const lat = (s.match(/[A-Za-zÀ-ſ]/g) || []).length;
  if (ar + lat < 8) return null;
  if (ar > lat * 1.5) return 'ar';
  if (lat <= ar * 1.5) return null; // مختلط
  const words = s.toLowerCase().split(/[^a-zÀ-ſ']+/).filter(Boolean);
  let fr = (s.match(/[éèêàçùûôîâœ]/gi) || []).length * 0.5, en = 0;
  for (const w of words) { const b = w.replace(/^[a-z]'/, ''); if (STOP.fr.has(b)) fr++; if (STOP.en.has(b)) en++; }
  if (Math.max(fr, en) < 2) return null;
  if (fr >= en * 1.5) return 'fr';
  if (en >= fr * 1.5) return 'en';
  return null;
}
