/* قوالب شكل الترجمة المطبوعة (صندوق/لون/حدّ/موضع/حجم): سجل بيانات عام يقرؤه التصدير والمعاينة معاً؛ إضافة قالب = سطر واحد */
export interface SubStyle {
  id: string; label: string;
  fill: string | null;      // لون الصندوق (null = بلا صندوق)
  radius: number;           // استدارة الصندوق (بمقياس 1080)
  border: string | null;
  full?: boolean;           // صندوق بعرض الإطار كاملاً
  color: string; color2: string; // لون النص ولون اللغة الثانية
  stroke: string; strokeW: number; // حدّ النص (بمقياس 1080)
  y: number;                // موضع الصندوق من ارتفاع الإطار
  scale: number;            // مضروب في حجم الترجمة المختار
  glow?: string;
}
export const SUB_STYLES: SubStyle[] = [
  { id: 'classic', label: 'كلاسيكي', fill: 'rgba(2, 6, 23, 0.88)', radius: 22, border: 'rgba(255, 255, 255, 0.18)', color: '#ffffff', color2: '#fde68a', stroke: 'rgba(0, 0, 0, 0.9)', strokeW: 4, y: 0.74, scale: 1 },
  { id: 'tiktok', label: 'تيك توك', fill: null, radius: 0, border: null, color: '#ffffff', color2: '#fde68a', stroke: 'rgba(0, 0, 0, 0.95)', strokeW: 9, y: 0.66, scale: 1.12 },
  { id: 'yellow', label: 'أصفر', fill: null, radius: 0, border: null, color: '#ffe600', color2: '#ffffff', stroke: 'rgba(0, 0, 0, 0.95)', strokeW: 9, y: 0.66, scale: 1.12 },
  { id: 'white', label: 'صندوق أبيض', fill: 'rgba(255, 255, 255, 0.93)', radius: 26, border: null, color: '#0f172a', color2: '#be123c', stroke: 'rgba(255, 255, 255, 0)', strokeW: 0, y: 0.72, scale: 1 },
  { id: 'glass', label: 'زجاجي', fill: 'rgba(0, 0, 0, 0.42)', radius: 34, border: 'rgba(255, 255, 255, 0.35)', color: '#ffffff', color2: '#fde68a', stroke: 'rgba(0, 0, 0, 0.6)', strokeW: 3, y: 0.72, scale: 1 },
  { id: 'neon', label: 'نيون', fill: null, radius: 0, border: null, color: '#67e8f9', color2: '#f0abfc', stroke: 'rgba(2, 6, 23, 0.9)', strokeW: 6, y: 0.68, scale: 1.08, glow: '#22d3ee' },
  { id: 'bar', label: 'شريط', fill: 'rgba(0, 0, 0, 0.72)', radius: 0, border: null, full: true, color: '#ffffff', color2: '#fde68a', stroke: 'rgba(0, 0, 0, 0.7)', strokeW: 2, y: 0.76, scale: 1 },
];
const KEY = 'hfd_sub_style';
let cached: SubStyle | null = null;
export const getSubStyle = (): SubStyle => {
  if (cached) return cached;
  let id = 'classic';
  try { id = localStorage.getItem(KEY) || 'classic'; } catch {}
  cached = SUB_STYLES.find((s) => s.id === id) || SUB_STYLES[0];
  return cached;
};
export const setSubStyle = (id: string) => {
  cached = SUB_STYLES.find((s) => s.id === id) || SUB_STYLES[0];
  try { localStorage.setItem(KEY, cached.id); } catch {}
  try { window.dispatchEvent(new Event('hfd-substyle')); } catch {}
};
