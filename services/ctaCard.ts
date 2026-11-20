/* بطاقة اشتراك أنيقة تنزلق فوق الفيديو مرتين (بعد الهوك، وقبل النهاية)، وخيار شريط التطبيق العلوي (مطفأ افتراضياً). محلي بلا طلبات */
import { loadSubLangs } from './subLangs';
import { getSubStyle } from './subStyles';
import { detectLang } from './langDetect';
import { canvasDir } from './canvasText';
import { FONTS, SIZE_K, fontCss, fontW, warmFonts, clipGlyph, easeOut, backOut, bounceOut } from './textStyle';

export interface CtaPref { on: boolean; text: string; brand: boolean; font: string; theme: string; size: string; motion: string; icon: string; pos: string; dy: number; dur: number; times: number; shine: boolean; start: number }
const KEY = 'hfd_cta';
export const CTA_MAX = 120;
export const CTA_DEFAULT: Record<string, string> = { fr: 'Abonnez-vous pour la suite', en: 'Subscribe for the next part', ar: 'اشترك ليصلك الجزء التالي', ta: 'اشترك ليصلك الجزء التالي' };

/** سمات الألوان: خلفية الكبسولة، الحد، النص، دائرة الأيقونة */
export const CTA_THEMES: Record<string, { ar: string; bg: string; border: string; text: string; icon: string; iconFg: string }> = {
  gold: { ar: 'ذهبي', bg: 'rgba(10,14,28,0.9)', border: '#fbbf24', text: '#ffffff', icon: '#fbbf24', iconFg: '#111827' },
  red: { ar: 'أحمر', bg: '#dc2626', border: '#fecaca', text: '#ffffff', icon: '#ffffff', iconFg: '#dc2626' },
  white: { ar: 'أبيض', bg: 'rgba(255,255,255,0.96)', border: '#cbd5e1', text: '#0f172a', icon: '#0f172a', iconFg: '#ffffff' },
  blue: { ar: 'أزرق', bg: '#1d4ed8', border: '#bfdbfe', text: '#ffffff', icon: '#ffffff', iconFg: '#1d4ed8' },
  green: { ar: 'أخضر', bg: '#047857', border: '#a7f3d0', text: '#ffffff', icon: '#ffffff', iconFg: '#047857' }
};
/** حركات الدخول: p = تقدّم الدخول 0..1، el = الزمن المنقضي، k = مقياس الشاشة؛ تعيد إزاحة رأسية وتكبيراً */
export const CTA_MOTIONS: Record<string, { ar: string; fx: (p: number, el: number, k: number) => { dy: number; sc: number } }> = {
  slide: { ar: 'انزلاق', fx: (p, _e, k) => ({ dy: -(1 - easeOut(p)) * 40 * k, sc: 1 }) },
  pop: { ar: 'قفزة', fx: (p) => ({ dy: 0, sc: 0.6 + 0.4 * backOut(p) }) },
  fade: { ar: 'تلاشٍ', fx: () => ({ dy: 0, sc: 1 }) },
  bounce: { ar: 'ارتداد', fx: (p, _e, k) => ({ dy: -(1 - bounceOut(p)) * 70 * k, sc: 1 }) },
  pulse: { ar: 'نبض', fx: (p, el, k) => ({ dy: -(1 - easeOut(p)) * 40 * k, sc: 1 + (p >= 1 ? 0.04 * Math.sin(el * 10) : 0) }) }
};
/** المواضع الرأسية (نسبة من الارتفاع)؛ auto = الأعلى مع تجنّب نص الصورة */
export const CTA_POS: Record<string, { ar: string; y: number }> = { auto: { ar: 'تلقائي', y: -1 }, top: { ar: 'أعلى', y: 0.1 }, under: { ar: 'العنوان', y: 0.19 }, mid: { ar: 'وسط', y: 0.45 }, low: { ar: 'أسفل', y: 0.82 } };
/** مدد الظهور بالثواني */
export const CTA_DURS = [3.2, 6, 10, 20, 30];
const DEF: CtaPref = { on: true, text: '', brand: false, font: 'cairo', theme: 'gold', size: 'm', motion: 'slide', icon: '🔔', pos: 'auto', dy: 0, dur: 3.2, times: 2, shine: true, start: 0 };

let cache: CtaPref | null = null;
/* موضع البطاقة لكل قالب ترجمة: { قالب: { pos, dy } } */
const PKEY = 'hfd_cta_pos';
let posMap: Record<string, { pos: string; dy: number }> | null = null;
const readPosMap = () => {
  if (posMap) return posMap;
  try { const o = JSON.parse(localStorage.getItem(PKEY) || '{}'); posMap = o && typeof o === 'object' ? o : {}; } catch { posMap = {}; }
  return posMap!;
};
export const loadCta = (): CtaPref => {
  const b = loadCtaBase(); const m = readPosMap()[getSubStyle().id];
  if (!m || !(m.pos in CTA_POS)) return b;
  return { ...b, pos: m.pos, dy: typeof m.dy === 'number' ? Math.max(-0.3, Math.min(0.3, m.dy)) : 0 };
};
const loadCtaBase = (): CtaPref => {
  if (cache) return cache;
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    cache = {
      on: o?.on !== false, text: typeof o?.text === 'string' ? o.text.slice(0, CTA_MAX) : '', brand: o?.brand === true,
      font: o?.font in FONTS ? o.font : DEF.font, theme: o?.theme in CTA_THEMES ? o.theme : DEF.theme,
      size: o?.size in SIZE_K ? o.size : DEF.size, motion: o?.motion in CTA_MOTIONS ? o.motion : DEF.motion,
      icon: typeof o?.icon === 'string' ? clipGlyph(o.icon) : DEF.icon,
      pos: o?.pos in CTA_POS ? o.pos : DEF.pos, dy: typeof o?.dy === 'number' ? Math.max(-0.3, Math.min(0.3, o.dy)) : 0, dur: typeof o?.dur === 'number' && o.dur >= 2 && o.dur <= 60 ? o.dur : DEF.dur,
      times: o?.times === 1 ? 1 : 2, shine: o?.shine !== false, start: [10, 15, 20].includes(o?.start) ? o.start : 0
    };
  } catch { cache = { ...DEF }; }
  return cache;
};
export const saveCta = (p: CtaPref) => {
  cache = p;
  readPosMap()[getSubStyle().id] = { pos: p.pos, dy: p.dy };
  try { localStorage.setItem(KEY, JSON.stringify(p)); localStorage.setItem(PKEY, JSON.stringify(posMap)); } catch { /* تجاهل */ }
};

let lastText = ''; let lastDet = '';
/** نص البطاقة: المكتوب بيد المستخدم، وإلا الافتراضي بلغة أول ترجمة مطبوعة (غير الأصلية) أو بلغة النص */
export const ctaLine = (text: string): string => {
  const p = loadCta();
  if (p.text.trim()) return p.text.trim();
  const l = loadSubLangs().find((x) => x !== 'ar');
  if (l && CTA_DEFAULT[l]) return CTA_DEFAULT[l];
  if (text !== lastText) { lastText = text; lastDet = detectLang(text) || ''; }
  return CTA_DEFAULT[lastDet] || CTA_DEFAULT.en;
};

/** نوافذ الظهور: الأولى بعد الهوك، والثانية قبل النهاية بـ(مدة+2) ث؛ المدة تُقصّر لتناسب قصر الفيديو */
const windows = (total: number, hookSec: number, D: number, times: number, start = 0): { s: number; d: number }[] => {
  const s1 = Math.max(start || 6, hookSec + 1.5); const w: { s: number; d: number }[] = [];
  const ok = total >= s1 + 8;
  const d1 = Math.max(2, Math.min(D, total - s1 - 2));
  if (ok) w.push({ s: s1, d: d1 });
  const s2 = total - D - 2;
  if (times > 1 && total >= 24 && s2 >= s1 + d1 + 4) w.push({ s: s2, d: D });
  return w;
};

const wrapLines = (ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] => {
  const out: string[] = []; let cur = '';
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const t = cur ? cur + ' ' + w : w;
    if (cur && ctx.measureText(t).width > maxW) { out.push(cur); cur = w; } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
};

/** يرسم البطاقة عند الزمن el من ظهورها (مدة ظهورها dur) في الموضع الرأسي yFrac؛ نص طويل ⇒ سطران ثم تصغير */
export function paintCta(ctx: CanvasRenderingContext2D, w: number, h: number, text: string, el: number, dur: number, pref: CtaPref, yFrac: number): void {
  if (!text) return;
  const th = CTA_THEMES[pref.theme] || CTA_THEMES.gold;
  const mo = CTA_MOTIONS[pref.motion] || CTA_MOTIONS.slide;
  const k = Math.min(w, h) / 1080, z = SIZE_K[pref.size] || 1;
  const pin = Math.max(0, Math.min(1, el / 0.35)), pout = Math.max(0, Math.min(1, (dur - el) / 0.3));
  const { dy, sc } = mo.fx(pin, el, k);
  const icon = clipGlyph(pref.icon);
  const ic = icon ? 64 * k * z : 0, pad = 34 * k * z;
  const maxText = w * 0.9 - ic - pad * (icon ? 2.5 : 2);
  let fs = Math.round(40 * k * z);
  const setF = () => { ctx.font = `${fontW(pref.font)} ${fs}px ${fontCss(pref.font)}`; };
  ctx.save();
  ctx.direction = canvasDir(text);
  ctx.globalAlpha = easeOut(Math.min(pin, pout));
  setF();
  let lines = wrapLines(ctx, text, maxText);
  for (let i = 0; i < 5 && lines.length > 2; i++) { fs = Math.round(fs * 0.9); setF(); lines = wrapLines(ctx, text, maxText); }
  if (lines.length > 2) lines = [lines[0], lines.slice(1).join(' ')];
  const lw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const lh = fs * 1.22;
  const ph = Math.max(100 * k * z, lines.length * lh + 44 * k * z);
  const pw = Math.min(w * 0.9, lw + ic + pad * (icon ? 2.5 : 2));
  const x = (w - pw) / 2, y = h * yFrac - ph / 2 + dy;
  const rtl = /\p{Script=Arabic}/u.test(text);
  ctx.translate(w / 2, y + ph / 2); ctx.scale(sc, sc); ctx.translate(-w / 2, -(y + ph / 2));
  const r = Math.min(ph / 2, 52 * k * z);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + pw, y, x + pw, y + ph, r); ctx.arcTo(x + pw, y + ph, x, y + ph, r); ctx.arcTo(x, y + ph, x, y, r); ctx.arcTo(x, y, x + pw, y, r); ctx.closePath();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 26 * k; ctx.shadowOffsetY = 8 * k;
  ctx.fillStyle = th.bg; ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = th.border; ctx.lineWidth = 3 * k; ctx.stroke();
  if (pref.shine) { // لمعة تمرّ كل 5 ثوانٍ لمدة 1.1 ث
    const ph5 = el % 5;
    if (ph5 < 1.1) {
      ctx.save(); ctx.clip();
      const gx = x - pw * 0.3 + (pw * 1.6) * (ph5 / 1.1), gw = pw * 0.18;
      const g = ctx.createLinearGradient(gx - gw, 0, gx + gw, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, pw, ph); ctx.restore();
    }
  }
  let x0 = x + pad, x1 = x + pw - pad;
  if (icon) {
    const cx = rtl ? x + pw - pad - ic / 2 : x + pad + ic / 2;
    ctx.beginPath(); ctx.arc(cx, y + ph / 2, ic / 2, 0, Math.PI * 2); ctx.fillStyle = th.icon; ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = th.iconFg; ctx.font = `${Math.round(34 * k * z)}px sans-serif`;
    ctx.fillText(icon, cx, y + ph / 2 + 12 * k * z);
    if (rtl) x1 = x + pw - pad - ic - pad / 2; else x0 = x + pad + ic + pad / 2;
  }
  setF(); ctx.textAlign = 'center'; ctx.fillStyle = th.text;
  lines.forEach((l, i) => ctx.fillText(l, (x0 + x1) / 2, y + ph / 2 + (i - (lines.length - 1) / 2) * lh + fs * 0.34, Math.max(10, x1 - x0)));
  ctx.restore();
}

/** ارتفاع البطاقة (نسبة من الإطار) = الموضع المختار + الإزاحة اليدوية dy؛ 0.19 عند «تلقائي» للمعاينة */
export function ctaY(p: CtaPref): number {
  const f = (CTA_POS[p.pos] || CTA_POS.auto).y;
  return f >= 0 ? Math.max(0.05, Math.min(0.92, f + (p.dy || 0))) : 0.19;
}
/** مواضع «تلقائي»: تُختار أبعدها عن نص الصورة (avoidY) */
const CTA_SLOTS = [0.19, 0.31];
export function drawCta(ctx: CanvasRenderingContext2D, w: number, h: number, text: string, t: number, total: number, hookSec: number, avoidY?: number): void {
  if (!text) return;
  warmFonts();
  const pref = loadCta();
  const win = windows(total, hookSec, pref.dur, pref.times, pref.start).find((a) => t >= a.s && t < a.s + a.d);
  if (!win) return;
  const fixed = (CTA_POS[pref.pos] || CTA_POS.auto).y;
  const yFrac = fixed >= 0 ? ctaY(pref) : avoidY === undefined ? CTA_SLOTS[0] : CTA_SLOTS.find((q) => Math.abs(q - avoidY) > 0.12) ?? CTA_SLOTS[0];
  paintCta(ctx, w, h, text, t - win.s, win.d, pref, yFrac);
}
