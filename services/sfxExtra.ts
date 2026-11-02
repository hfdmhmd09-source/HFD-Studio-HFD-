/**
 * مؤثرات صوتية إضافية مولَّدة حسابياً (بلا ملفات ولا API): 15 مؤثراً في 5 فئات.
 * بيانات عامة: كل مؤثر = دالة (t,i,sr) ← عينة، ومعها المدة. تُدمج في SfxContextEngine بلا شروط لكل نوع.
 */
export type ExtraMood = 'nature_fx' | 'time_fx' | 'action_fx' | 'media_fx' | 'alert_fx';
export type ExtraSfxType =
  | 'thunder' | 'wind_gust' | 'water_drop'
  | 'clock_tick' | 'gong' | 'timer_beep'
  | 'door_knock' | 'drum_roll' | 'footsteps'
  | 'camera_click' | 'page_turn' | 'typing'
  | 'error_buzz' | 'success_ding' | 'notify_pop';

const TAU = Math.PI * 2;
const mkRnd = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };
const pos = (x: number) => (x > 0 ? x : 0);
/** نقرة قصيرة: ضجيج مرشَّح برنين */
const click = (t: number, at: number, rnd: () => number, f: number, decay: number, g: number) => {
  const d = t - at; if (d < 0) return 0;
  return (rnd() * 0.6 + Math.sin(TAU * f * d)) * Math.exp(-d * decay) * g;
};
const thump = (t: number, at: number, f: number, decay: number, g: number) => {
  const d = t - at; if (d < 0) return 0;
  return Math.sin(TAU * (f + 60 * Math.exp(-d * 40)) * d) * Math.exp(-d * decay) * g;
};
const tone = (t: number, at: number, f: number, decay: number, g: number) => {
  const d = t - at; if (d < 0) return 0;
  return (Math.sin(TAU * f * d) + 0.35 * Math.sin(TAU * f * 2.01 * d)) * Math.exp(-d * decay) * g;
};

interface Fx { dur: number; make: (sr: number) => (t: number, i: number, ch: number) => number }

const FX: Record<ExtraSfxType, Fx> = {
  thunder: { dur: 2.4, make: () => { const r = mkRnd(7); let b = 0, l = 0; return (t) => {
    b = (b + r() * 0.04) * 0.985; l += 0.02 * ((r() + b * 12) - l);
    const crack = t < 0.06 ? r() * (1 - t / 0.06) * 0.8 : 0;
    return (crack + l * 6) * Math.exp(-t * 1.2) * (0.7 + 0.3 * Math.sin(TAU * 7 * t)); }; } },
  wind_gust: { dur: 2.2, make: () => { const r = mkRnd(11); let y = 0; return (t) => {
    const k = 0.03 + 0.12 * Math.sin(Math.PI * Math.min(1, t / 2.2)); y += k * (r() - y);
    return y * 2.2 * Math.sin(Math.PI * Math.min(1, t / 2.2)); }; } },
  water_drop: { dur: 0.9, make: () => (t) => {
    const a = Math.sin(TAU * (500 + 1100 * Math.exp(-t * 22)) * t) * Math.exp(-t * 14) * 0.7;
    const d = t - 0.38; const b = d > 0 ? Math.sin(TAU * (420 + 800 * Math.exp(-d * 24)) * d) * Math.exp(-d * 16) * 0.4 : 0;
    return a + b; } },
  clock_tick: { dur: 1.6, make: () => { const r = mkRnd(3); return (t) => {
    let v = 0; for (let k = 0; k < 4; k++) v += click(t, k * 0.4, r, k % 2 ? 1800 : 2400, 90, 0.6); return v; }; } },
  gong: { dur: 2.4, make: () => { const r = mkRnd(5); return (t) => {
    const s = [150, 237, 310, 402, 563].reduce((a, f, k) => a + Math.sin(TAU * f * t + k) * Math.exp(-t * (1.1 + k * 0.5)) / (k + 1), 0);
    return s * 0.7 + (t < 0.04 ? r() * 0.4 : 0); }; } },
  timer_beep: { dur: 1.0, make: () => (t) => {
    let v = 0; for (let k = 0; k < 3; k++) { const d = t - k * 0.25; if (d >= 0 && d < 0.12) v += Math.sin(TAU * 1760 * d) * Math.min(1, d * 400) * Math.min(1, (0.12 - d) * 400); } return v * 0.6; } },
  door_knock: { dur: 1.1, make: () => { const r = mkRnd(9); return (t) => {
    let v = 0; [0, 0.2, 0.42].forEach((at) => { v += thump(t, at, 150, 28, 0.8) + click(t, at, r, 900, 120, 0.25); }); return v; }; } },
  drum_roll: { dur: 2.0, make: () => { const r = mkRnd(13); return (t) => {
    let v = 0; const hits = Math.floor(t * 24);
    const d = t - hits / 24; if (t < 1.6) v += (r() * 0.7 + Math.sin(TAU * 190 * d)) * Math.exp(-d * 55) * (0.25 + t * 0.3);
    v += thump(t, 1.7, 110, 6, 0.9) + click(t, 1.7, r, 500, 20, 0.3); return v; }; } },
  footsteps: { dur: 2.4, make: () => { const r = mkRnd(17); return (t, i, ch) => {
    let v = 0; for (let k = 0; k < 5; k++) { const side = k % 2; const g = ch === side ? 1 : 0.55;
      v += (thump(t, k * 0.46, 85, 30, 0.8) + click(t, k * 0.46, r, 400, 60, 0.35)) * g; } return v; }; } },
  camera_click: { dur: 0.5, make: () => { const r = mkRnd(19); return (t) =>
    click(t, 0, r, 3200, 160, 0.8) + click(t, 0.09, r, 2400, 140, 0.7) + tone(t, 0.09, 300, 40, 0.15); } },
  page_turn: { dur: 0.9, make: () => { const r = mkRnd(23); let y = 0; return (t) => {
    y += 0.5 * (r() - y); const e = Math.sin(Math.PI * Math.min(1, t / 0.7)) * Math.exp(-t * 2);
    const crackle = r() > 0.992 ? r() : 0; return y * e * 0.9 + crackle * e * 0.5; }; } },
  typing: { dur: 1.6, make: () => { const r = mkRnd(29); const ats: number[] = []; let a = 0.02;
    while (a < 1.5) { ats.push(a); a += 0.07 + (r() + 1) * 0.06; }
    return (t) => { let v = 0; for (const at of ats) { if (t >= at && t - at < 0.04) v += click(t, at, r, 2600, 110, 0.5); } return v; }; } },
  error_buzz: { dur: 0.7, make: () => (t) => {
    let v = 0; [0, 0.3].forEach((at) => { const d = t - at; if (d >= 0 && d < 0.22) {
      v += (Math.sin(TAU * 140 * d) + 0.6 * Math.sin(TAU * 280 * d) + 0.4 * Math.sin(TAU * 420 * d)) * Math.min(1, d * 200) * Math.min(1, (0.22 - d) * 200); } });
    return v * 0.5; } },
  success_ding: { dur: 1.2, make: () => (t) => tone(t, 0, 1046.5, 5, 0.6) + tone(t, 0.14, 1568, 4, 0.6) },
  notify_pop: { dur: 0.5, make: () => (t) => Math.sin(TAU * (600 + 500 * Math.min(1, t * 18)) * t) * Math.exp(-t * 14) * 0.8 + pos(0) }
};

export const EXTRA_SFX_TYPES = Object.keys(FX) as ExtraSfxType[];
export const isExtraSfx = (t: string): t is ExtraSfxType => Object.prototype.hasOwnProperty.call(FX, t);

/** يولّد مخزن صوت للمؤثر؛ يعيد null إن لم يكن النوع من الإضافية */
export function generateExtraSfx(type: string, ctx: { createBuffer: (c: number, n: number, sr: number) => AudioBuffer }, sr: number): AudioBuffer | null {
  if (!isExtraSfx(type)) return null;
  const fx = FX[type];
  const n = Math.floor(sr * fx.dur);
  const buf = ctx.createBuffer(2, n, sr);
  const ch = [buf.getChannelData(0), buf.getChannelData(1)];
  let pk = 0;
  for (let c = 0; c < 2; c++) {
    const f = fx.make(sr);
    const out = ch[c];
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const fade = Math.min(1, (fx.dur - t) / 0.03);
      const v = f(t, i, c) * fade;
      out[i] = v; const a = Math.abs(v); if (a > pk) pk = a;
    }
  }
  const s = pk > 1e-4 ? 0.5 / pk : 0;
  for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) ch[c][i] *= s;
  return buf;
}

export const EXTRA_MOOD_LIBRARY: Record<ExtraMood, { titleAr: string; emoji: string; soundTypes: ExtraSfxType[]; descriptions: string[] }> = {
  nature_fx: { titleAr: 'طقس وطبيعة', emoji: '⛈️', soundTypes: ['thunder', 'wind_gust', 'water_drop'], descriptions: ['رعد بعيد', 'هبّة ريح', 'قطرة ماء'] },
  time_fx: { titleAr: 'زمن وانتظار', emoji: '⏱️', soundTypes: ['clock_tick', 'gong', 'timer_beep'], descriptions: ['دقات ساعة', 'قرع غونغ', 'صفير مؤقت'] },
  action_fx: { titleAr: 'حركة وطرق', emoji: '🥁', soundTypes: ['door_knock', 'drum_roll', 'footsteps'], descriptions: ['طرق على باب', 'قرع طبل متصاعد', 'خطوات'] },
  media_fx: { titleAr: 'كتابة وتصوير', emoji: '📷', soundTypes: ['page_turn', 'camera_click', 'typing'], descriptions: ['تقليب ورقة', 'لقطة كاميرا', 'نقر لوحة مفاتيح'] },
  alert_fx: { titleAr: 'تنبيه ونتيجة', emoji: '⚠️', soundTypes: ['error_buzz', 'success_ding', 'notify_pop'], descriptions: ['تنبيه خطأ', 'رنة نجاح', 'إشعار'] }
};

/** كلمات مفتاحية خاصة (محدَّدة لتجنب الإكثار): كل نمط يطلق مؤثره المحدد */
export const EXTRA_PATTERNS: { mood: ExtraMood; type: ExtraSfxType; title: string; emoji: string; keywords: string[] }[] = [
  { mood: 'nature_fx', type: 'thunder', title: 'رعد', emoji: '⛈️', keywords: ['رعد', 'برق', 'صاعقة', 'غيوم', 'غيمة'] },
  { mood: 'nature_fx', type: 'water_drop', title: 'قطرة ماء', emoji: '💧', keywords: ['قطرة', 'ينبوع', 'شلال', 'يقطر', 'تقطر'] },
  { mood: 'time_fx', type: 'clock_tick', title: 'دقات ساعة', emoji: '⏱️', keywords: ['ساعة', 'عقارب', 'ثانية', 'دقيقة', 'العد', 'تنازلي', 'مؤقت'] },
  { mood: 'time_fx', type: 'gong', title: 'قرع غونغ', emoji: '🔔', keywords: ['بداية', 'افتتاح', 'انطلاق', 'ختام'] },
  { mood: 'action_fx', type: 'door_knock', title: 'طرق باب', emoji: '🚪', keywords: ['طرق', 'الباب', 'باب', 'طرقات'] },
  { mood: 'action_fx', type: 'drum_roll', title: 'قرع طبل', emoji: '🥁', keywords: ['طبل', 'طبول', 'قرع', 'الإعلان', 'أخيراً', 'والفائز'] },
  { mood: 'action_fx', type: 'footsteps', title: 'خطوات', emoji: '👣', keywords: ['خطوات', 'يمشي', 'مشى', 'يركض', 'ركض', 'يسير', 'اقترب'] },
  { mood: 'media_fx', type: 'camera_click', title: 'لقطة كاميرا', emoji: '📷', keywords: ['صورة', 'تصوير', 'كاميرا', 'لقطة', 'صورنا'] },
  { mood: 'media_fx', type: 'page_turn', title: 'تقليب ورقة', emoji: '📖', keywords: ['كتاب', 'صفحة', 'ورقة', 'دفتر', 'مخطوطة', 'سجل'] },
  { mood: 'media_fx', type: 'typing', title: 'نقر كتابة', emoji: '⌨️', keywords: ['يكتب', 'كتابة', 'رسالة', 'بريد', 'مقال', 'تدوين'] },
  { mood: 'alert_fx', type: 'error_buzz', title: 'تنبيه خطأ', emoji: '⚠️', keywords: ['خطأ', 'تحذير', 'احذر', 'إنذار', 'ممنوع', 'فشل', 'عطل'] },
  { mood: 'alert_fx', type: 'notify_pop', title: 'إشعار', emoji: '🔔', keywords: ['إشعار', 'إشعارات', 'تذكير', 'وصلتك'] }
];
