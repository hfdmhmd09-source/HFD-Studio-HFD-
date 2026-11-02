// services/motionPref.ts — حركة الصور الثابتة (Ken Burns): تقريب وتبعيد وتحريك جانبي، في المعاينة والتصدير، بلا أي طلب API
export type MotionMode = 'off' | 'soft' | 'normal' | 'fast';
const KEY = 'hfd_motion';
const ORDER: MotionMode[] = ['off', 'soft', 'normal', 'fast'];
// مقدار الحركة يكبر مع مدة المشهد (rate لكل ثانية) بين حد أدنى وأقصى، ليبقى الإحساس بالسرعة ثابتاً
const CFG: Record<MotionMode, { rate: number; floor: number; cap: number }> = {
  off: { rate: 0, floor: 0, cap: 0 },
  soft: { rate: 0.015, floor: 0.08, cap: 0.22 },
  normal: { rate: 0.025, floor: 0.14, cap: 0.3 },
  fast: { rate: 0.04, floor: 0.2, cap: 0.4 },
};

export const getMotion = (): MotionMode => {
  try { const v = localStorage.getItem(KEY) as MotionMode | null; return v && ORDER.includes(v) ? v : 'soft'; } catch { return 'soft'; }
};
const listeners = new Set<(m: MotionMode) => void>();
export const subscribeMotion = (fn: (m: MotionMode) => void): (() => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const setMotion = (v: MotionMode) => {
  try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
  listeners.forEach((f) => { try { f(v); } catch { /* ignore */ } });
};
export const nextMotion = (m: MotionMode): MotionMode => ORDER[(ORDER.indexOf(m) + 1) % ORDER.length];
export const motionLabel = (m: MotionMode, ar: boolean): string =>
  ({ off: ar ? 'بلا' : 'Off', soft: ar ? 'خفيفة' : 'Soft', normal: ar ? 'متوسطة' : 'Medium', fast: ar ? 'سريعة' : 'Fast' })[m];

// z: معامل التكبير (≥1) | ox, oy: إزاحة من -1 إلى 1 ضمن الهامش المتاح (لا تكشف حافة الصورة أبداً)
export interface Pose { z: number; ox: number; oy: number }
export const MOTION_STILL: Pose = { z: 1, ox: 0, oy: 0 };

// سجل الحركات: يُختار بترتيب رقم المشهد فتتنوع المشاهد المتتالية؛ لإضافة حركة تُضاف دالة هنا فقط
const FX: Array<(t: number, a: number) => Pose> = [
  (t, a) => ({ z: 1 + a * t, ox: 0, oy: 0 }),                       // تقريب
  (t, a) => ({ z: 1 + a, ox: 1 - 2 * t, oy: 0 }),                   // تحريك لليسار
  (t, a) => ({ z: 1 + a * (1 - t), ox: 0, oy: 0 }),                 // تبعيد
  (t, a) => ({ z: 1 + a, ox: 2 * t - 1, oy: 0 }),                   // تحريك لليمين
  (t, a) => ({ z: 1 + a * (0.5 + 0.5 * t), ox: 0, oy: 1 - 2 * t }), // تقريب مع صعود
  (t, a) => ({ z: 1 + a, ox: 0, oy: 2 * t - 1 }),                   // نزول
];

// idx: رقم المشهد | t: تقدم المشهد 0..1 (يُقصّ، و Infinity = نهاية المشهد) | len: مدة المشهد بالثواني
export function motionPose(idx: number, t: number, mode: MotionMode, len: number = 0): Pose {
  const c = CFG[mode] || CFG.off;
  if (!c.cap || !isFinite(idx)) return MOTION_STILL;
  const a = Math.min(c.cap, Math.max(c.floor, c.rate * (isFinite(len) ? len : 0)));
  const k = Math.max(0, Math.min(1, t));
  const e = k * k * (3 - 2 * k); // بداية ونهاية ناعمتان
  return FX[((Math.round(idx) % FX.length) + FX.length) % FX.length](e, a);
}
