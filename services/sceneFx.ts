// services/sceneFx.ts — مؤثرات الفيديو المشتركة بين المعاينة والتصدير: انتقالات، ألوان، حبيبات، تعتيم حواف (كلها على الكانفس، بلا API)
export type TransKind = 'fade' | 'dip' | 'slide' | 'zoom' | 'auto';
export type GradeKind = 'none' | 'warm' | 'cine' | 'cool' | 'gold';
export type SubHl = 'off' | 'gold' | 'cyan' | 'green';
export interface FxSettings { trans: TransKind; grade: GradeKind; gradeAmt: number; grain: number; vignette: number; subHl: SubHl }

const KEY = 'hfd_fx';
export const FX_DEFAULT: FxSettings = { trans: 'fade', grade: 'none', gradeAmt: 0.6, grain: 0, vignette: 0, subHl: 'off' };
export const TRANS_LIST: TransKind[] = ['fade', 'dip', 'slide', 'zoom', 'auto'];
export const GRADE_LIST: GradeKind[] = ['none', 'warm', 'cine', 'cool', 'gold'];
export const SUBHL_LIST: SubHl[] = ['off', 'gold', 'cyan', 'green'];
export const SUBHL_LABEL: Record<SubHl, [string, string]> = { off: ['بلا', 'Off'], gold: ['ذهبي', 'Gold'], cyan: ['سماوي', 'Cyan'], green: ['أخضر', 'Green'] };
const HL_COLORS: Record<Exclude<SubHl, 'off'>, string> = { gold: '#facc15', cyan: '#22d3ee', green: '#4ade80' };
export const TRANS_LABEL: Record<TransKind, [string, string]> = { fade: ['تلاشٍ', 'Fade'], dip: ['عبر الأسود', 'Dip to black'], slide: ['انزلاق', 'Slide'], zoom: ['تكبير عابر', 'Zoom'], auto: ['تناوب تلقائي', 'Auto mix'] };
export const GRADE_LABEL: Record<GradeKind, [string, string]> = { none: ['بلا', 'None'], warm: ['دافئ', 'Warm'], cine: ['سينمائي', 'Cinematic'], cool: ['بارد', 'Cool'], gold: ['ذهبي', 'Golden'] };
const clamp01 = (v: unknown, d: number): number => { const n = Number(v); return isFinite(n) ? Math.max(0, Math.min(1, n)) : d; };

export function getFx(): FxSettings {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
    return {
      trans: TRANS_LIST.includes(o.trans) ? o.trans : FX_DEFAULT.trans,
      grade: GRADE_LIST.includes(o.grade) ? o.grade : FX_DEFAULT.grade,
      gradeAmt: clamp01(o.gradeAmt, FX_DEFAULT.gradeAmt),
      grain: clamp01(o.grain, FX_DEFAULT.grain),
      vignette: clamp01(o.vignette, FX_DEFAULT.vignette),
      subHl: SUBHL_LIST.includes(o.subHl) ? o.subHl : FX_DEFAULT.subHl,
    };
  } catch { return { ...FX_DEFAULT }; }
}
const listeners = new Set<(f: FxSettings) => void>();
export const subscribeFx = (fn: (f: FxSettings) => void): (() => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export function setFx(patch: Partial<FxSettings>): FxSettings {
  const next = { ...getFx(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  listeners.forEach((f) => { try { f(next); } catch { /* ignore */ } });
  return next;
}

// ───────── الانتقالات ─────────
// كل انتقال: يرسم المشهد السابق والجديد عند التقدم p (0..1). drawPrev/drawNext ترسم الصورة بشفافية معطاة.
type Draw = (alpha: number) => void;
type TransFn = (ctx: CanvasRenderingContext2D, w: number, h: number, p: number, idx: number, drawPrev: Draw, drawNext: Draw) => void;
const TRANS: Record<Exclude<TransKind, 'auto'>, TransFn> = {
  fade: (_c, _w, _h, p, _i, a, b) => { a(1); b(p); },
  dip: (ctx, w, h, p, _i, a, b) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    if (p < 0.5) a(1 - p * 2); else b(p * 2 - 1);
  },
  slide: (ctx, w, h, p, idx, a, b) => {
    const vert = idx % 2 === 0;
    const dx = vert ? 0 : w, dy = vert ? h : 0;
    ctx.save(); ctx.translate(-dx * p, -dy * p); a(1); ctx.restore();
    ctx.save(); ctx.translate(dx * (1 - p), dy * (1 - p)); b(1); ctx.restore();
  },
  zoom: (ctx, w, h, p, _i, a, b) => {
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(1 + 0.25 * p, 1 + 0.25 * p); ctx.translate(-w / 2, -h / 2); a(1 - p); ctx.restore();
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(1.12 - 0.12 * p, 1.12 - 0.12 * p); ctx.translate(-w / 2, -h / 2); b(p); ctx.restore();
  },
};
const AUTO_ORDER: Array<Exclude<TransKind, 'auto'>> = ['fade', 'slide', 'dip', 'zoom'];
export function drawTransition(ctx: CanvasRenderingContext2D, w: number, h: number, kind: TransKind, p: number, idx: number, drawPrev: Draw, drawNext: Draw): void {
  const k = kind === 'auto' ? AUTO_ORDER[((Math.round(idx) % AUTO_ORDER.length) + AUTO_ORDER.length) % AUTO_ORDER.length] : (TRANS[kind] ? kind : 'fade');
  TRANS[k](ctx, w, h, Math.max(0, Math.min(1, p)), idx, drawPrev, drawNext);
}

// ───────── الألوان والحبيبات والتعتيم ─────────
const GRADES: Record<Exclude<GradeKind, 'none'>, Array<{ c: string; op: GlobalCompositeOperation; a: number }>> = {
  warm: [{ c: '#ff9a3c', op: 'soft-light', a: 0.6 }, { c: '#ffd9a0', op: 'overlay', a: 0.2 }],
  cine: [{ c: '#0b4a5c', op: 'soft-light', a: 0.6 }, { c: '#ff8c3a', op: 'overlay', a: 0.14 }],
  cool: [{ c: '#3a7bd5', op: 'soft-light', a: 0.6 }, { c: '#9fc4ff', op: 'overlay', a: 0.12 }],
  gold: [{ c: '#ffc247', op: 'soft-light', a: 0.7 }, { c: '#6b3e00', op: 'multiply', a: 0.14 }],
};
let noiseTile: HTMLCanvasElement | null = null;
const patterns = new WeakMap<CanvasRenderingContext2D, CanvasPattern | null>();
function grainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (patterns.has(ctx)) return patterns.get(ctx) || null;
  let pat: CanvasPattern | null = null;
  try {
    if (!noiseTile) {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d');
      if (g) {
        const d = g.createImageData(128, 128);
        for (let i = 0; i < d.data.length; i += 4) { const v = 96 + Math.floor(Math.random() * 64); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
        g.putImageData(d, 0, 0);
        noiseTile = c;
      }
    }
    if (noiseTile) pat = ctx.createPattern(noiseTile, 'repeat');
  } catch { pat = null; }
  patterns.set(ctx, pat);
  return pat;
}
// يُستدعى بعد رسم الصورة وقبل الطبقات والنصوص
export function drawLook(ctx: CanvasRenderingContext2D, w: number, h: number, fx: FxSettings, timeSec: number): void {
  if (fx.grade !== 'none' && fx.gradeAmt > 0) {
    for (const L of GRADES[fx.grade] || []) {
      ctx.save(); ctx.globalCompositeOperation = L.op; ctx.globalAlpha = Math.min(1, L.a * fx.gradeAmt * 1.6); ctx.fillStyle = L.c; ctx.fillRect(0, 0, w, h); ctx.restore();
    }
  }
  if (fx.vignette > 0) {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${(0.85 * fx.vignette).toFixed(3)})`);
    ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
  }
  if (fx.grain > 0) {
    const pat = grainPattern(ctx);
    if (pat) {
      const f = Math.floor(timeSec * 12); // حبيبات تتغير 12 مرة/ث
      const rx = (f * 37) % 128, ry = (f * 91) % 128;
      ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.55 * fx.grain; ctx.translate(-rx, -ry); ctx.fillStyle = pat; ctx.fillRect(0, 0, w + 128, h + 128); ctx.restore();
    }
  }
}

// ───────── إبراز الكلمة الجارية في الترجمة ─────────
// الكلمة الجارية: تقدير بنصيب الحروف من زمن الجملة (لا نملك توقيت الكلمات). p = تقدم الجملة 0..1. -1 إن لم يمكن.
export function activeWordIndex(text: string, p: number): number {
  const words = String(text || '').split(' ');
  if (!words.length || !isFinite(p)) return -1;
  const total = words.reduce((a, w) => a + w.length + 1, 0);
  const target = Math.max(0, Math.min(0.9999, p)) * total;
  let acc = 0;
  for (let i = 0; i < words.length; i++) { acc += words[i].length + 1; if (target < acc) return i; }
  return words.length - 1;
}
// يُستدعى بعد رسم السطر نفسه بالأبيض (بنفس الخط وtextAlign=center). local = ترتيب الكلمة داخل هذا السطر.
// يعيد رسم الكلمة وحدها بلون الإبراز فوق مكانها؛ في السطر العربي (من اليمين) تُحسب الإزاحة من الحافة اليمنى.
export function drawLineHighlight(ctx: CanvasRenderingContext2D, line: string, local: number, cx: number, y: number, hl: SubHl): void {
  if (hl === 'off') return;
  const words = line.split(' ');
  if (local < 0 || local >= words.length || !words[local]) return;
  const rtl = /[\u0600-\u06FF\u0750-\u077F]/.test(line);
  if (rtl && !/[\u0600-\u06FF\u0750-\u077F]/.test(words[local])) return; // كلمة لاتينية داخل سطر عربي: موضعها غير مضمون
  const prefix = words.slice(0, local).join(' ') + (local > 0 ? ' ' : '');
  ctx.save();
  ctx.textAlign = 'left';
  const W = ctx.measureText(line).width;
  const wW = ctx.measureText(words[local]).width;
  const pre = ctx.measureText(prefix).width;
  const x = rtl ? cx - W / 2 + W - pre - wW : cx - W / 2 + pre;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
  ctx.lineWidth = 4;
  ctx.strokeText(words[local], x, y);
  ctx.fillStyle = HL_COLORS[hl];
  ctx.fillText(words[local], x, y);
  ctx.restore();
}
