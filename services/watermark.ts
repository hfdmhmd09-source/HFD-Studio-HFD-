/* علامة مائية نصية اختيارية تُرسم في المعاينة والتصدير (hfd_wm). 0 API */
import { FONTS, SIZE_K, fontCss, fontW, warmFonts, easeOut } from './textStyle';
export type WmPos = 'tl' | 'tr' | 'bl' | 'br';
export interface WmPref { on: boolean; text: string; pos: WmPos; alpha: number; font: string; color: string; size: string; motion: string; pill: boolean; fx: string; from: string; cut: number }
export const WM_FX: Record<string, string> = { shadow: 'ظل ناعم', outline: 'حد رفيع', glow: 'توهج' };
const KEY = 'hfd_wm';
export const WM_MAX = 60;
export const WM_COLORS: Record<string, { ar: string; fill: string; stroke: string }> = {
  white: { ar: 'أبيض', fill: '#ffffff', stroke: 'rgba(0,0,0,0.75)' },
  gold: { ar: 'ذهبي', fill: '#fde047', stroke: 'rgba(0,0,0,0.8)' },
  black: { ar: 'أسود', fill: '#111827', stroke: 'rgba(255,255,255,0.85)' },
  red: { ar: 'أحمر', fill: '#f87171', stroke: 'rgba(0,0,0,0.8)' },
  sky: { ar: 'سماوي', fill: '#7dd3fc', stroke: 'rgba(0,0,0,0.8)' }
};
/** حركات العلامة: تعيد معامل الشفافية والإزاحة الأفقية (نسبة من العرض، موجبة نحو الداخل) عند الزمن t */
export const WM_MOTIONS: Record<string, { ar: string; fx: (t: number) => { a: number; dx: number } }> = {
  none: { ar: 'ثابتة', fx: () => ({ a: 1, dx: 0 }) },
  breathe: { ar: 'نبض', fx: (t) => ({ a: 0.75 + 0.25 * Math.sin((2 * Math.PI * t) / 3), dx: 0 }) },
  slide: { ar: 'انزلاق', fx: (t) => ({ a: easeOut(t / 0.8), dx: -(1 - easeOut(t / 0.8)) * 0.12 }) },
  cycle: { ar: 'تناوب', fx: (t) => { const p = ((t % 10) + 10) % 10; return { a: p < 0.4 ? p / 0.4 : p < 6 ? 1 : p < 6.4 ? 1 - (p - 6) / 0.4 : 0, dx: 0 }; } }
};
/** بداية ظهور العلامة: من أول الفيديو، أو بعد الهوك، أو بعد ثوانٍ ثابتة */
export const WM_FROM: [string, string][] = [['start', 'البداية'], ['hook', 'بعد الهوك'], ['s5', '5ث'], ['s10', '10ث'], ['s15', '15ث']];
/** نهاية الظهور: ثوانٍ تُخفى قبل نهاية الصوت (0 = حتى النهاية) */
export const WM_CUT: number[] = [0, 3, 6];
const DEF: WmPref = { on: false, text: '', pos: 'tr', alpha: 0.6, font: 'cairo', color: 'white', size: 'm', motion: 'none', pill: false, fx: 'shadow', from: 'hook', cut: 0 };
const fromSec = (f: string, hookSec: number) => (f === 'start' ? 0 : f === 'hook' ? hookSec : Number(f.slice(1)) || 0);
let cur: WmPref | null = null;

export const loadWm = (): WmPref => {
  if (cur) return cur;
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    cur = {
      on: o?.on === true,
      text: typeof o?.text === 'string' ? o.text.slice(0, WM_MAX) : '',
      pos: ['tl', 'tr', 'bl', 'br'].includes(o?.pos) ? o.pos : DEF.pos,
      alpha: typeof o?.alpha === 'number' && o.alpha >= 0.1 && o.alpha <= 1 ? o.alpha : DEF.alpha,
      font: o?.font in FONTS ? o.font : DEF.font, color: o?.color in WM_COLORS ? o.color : DEF.color,
      size: o?.size in SIZE_K ? o.size : DEF.size, motion: o?.motion in WM_MOTIONS ? o.motion : DEF.motion, pill: o?.pill === true, fx: o?.fx in WM_FX ? o.fx : DEF.fx,
      from: WM_FROM.some((x) => x[0] === o?.from) ? o.from : DEF.from, cut: WM_CUT.includes(o?.cut) ? o.cut : 0
    };
  } catch { cur = { ...DEF }; }
  return cur as WmPref;
};
export const saveWm = (p: WmPref) => { cur = { ...p, text: p.text.slice(0, WM_MAX) }; try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch { /* ignore */ } };

/** يرسم العلامة فوق الإطار عند الزمن t؛ لا شيء إن كانت معطّلة أو بلا نص (force لعيّنة الإعدادات) */
export function drawWatermark(ctx: CanvasRenderingContext2D, width: number, height: number, p: WmPref = loadWm(), t = 0, force = false, ctl?: { hookSec: number; total: number; pre?: boolean }): void {
  const text = (p.text || '').trim();
  if ((!p.on && !force) || !text) return;
  if (ctl) {
    if (ctl.pre) { if (p.from !== 'start') return; }
    else if (t < fromSec(p.from, ctl.hookSec) || (p.cut > 0 && ctl.total > 0 && t > ctl.total - p.cut)) return;
  }
  warmFonts();
  const mo = WM_MOTIONS[p.motion] || WM_MOTIONS.none;
  const fx = mo.fx(t);
  if (fx.a <= 0.002) return;
  const col = WM_COLORS[p.color] || WM_COLORS.white;
  let px = Math.max(14, Math.round(width * 0.034 * (SIZE_K[p.size] || 1)));
  ctx.save();
  ctx.font = `${fontW(p.font)} ${px}px ${fontCss(p.font)}`;
  const maxW = width * 0.8, tw0 = ctx.measureText(text).width;
  if (tw0 > maxW) { px = Math.max(10, Math.floor((px * maxW) / tw0)); ctx.font = `${fontW(p.font)} ${px}px ${fontCss(p.font)}`; }
  const left = p.pos === 'tl' || p.pos === 'bl';
  const m = Math.round(width * 0.04);
  const x = (left ? m : width - m) + (left ? 1 : -1) * fx.dx * width;
  const y = p.pos === 'tl' || p.pos === 'tr' ? Math.round(height * 0.06) : Math.round(height * 0.955);
  ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * fx.a));
  ctx.textBaseline = 'middle';
  ctx.textAlign = left ? 'left' : 'right';
  ctx.lineJoin = 'round';
  if (p.pill) {
    const tw = ctx.measureText(text).width, ph = px * 1.7, pw = tw + px * 1.2;
    const bx = left ? x - px * 0.6 : x - tw - px * 0.6;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    if ((ctx as any).roundRect) (ctx as any).roundRect(bx, y - ph / 2, pw, ph, ph / 2); else ctx.rect(bx, y - ph / 2, pw, ph);
    ctx.fill();
    ctx.fillStyle = col.fill === '#111827' ? '#ffffff' : col.fill;
    ctx.fillText(text, x, y);
  } else {
    if (p.fx === 'outline') {
      ctx.lineWidth = Math.max(1.5, px / 10);
      ctx.strokeStyle = col.stroke;
      ctx.strokeText(text, x, y);
    } else if (p.fx === 'glow') {
      ctx.shadowColor = col.fill; ctx.shadowBlur = px * 0.7;
    } else {
      ctx.shadowColor = col.stroke; ctx.shadowBlur = px * 0.35; ctx.shadowOffsetY = px * 0.06;
    }
    ctx.fillStyle = col.fill;
    ctx.fillText(text, x, y);
    if (p.fx === 'glow') ctx.fillText(text, x, y);
  }
  ctx.restore();
}
