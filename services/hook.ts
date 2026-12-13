/* هوك الفيديو: اقتباس قصير كبير فوق أول مشهد في أول ثوانٍ (3/5/7) يظهر كلمةً كلمة. الرسم والاقتباس المحلي بلا API */
import { cachedTr, type SubLang } from './subLangs';
import { hookImageNow } from './hookImage';
export const HOOK_SECS = [2, 3, 4, 5, 6, 7, 8, 10];
export const HOOK_PRE = [2, 3, 5];
export type HookPlace = 'in' | 'pre';
export const HOOK_SEC = 5;
export type HookMode = 'quote' | 'teaser';
export interface HookPref { on: boolean; title: string; sec: number; mode: HookMode; anim: string; look: string; cold: boolean; img: string; place: HookPlace; pre: number; voice: boolean; eng: 'auto' | 'free' | 'gemini' }

/* سجل أنماط الظهور: كل نمط = وحدة التحريك (all/line/word/wipe) + المدة الكلية + مدة كل وحدة + دالة تحويل (a=شفافية، dy=إزاحة رأسية، s=مقياس).
   كلها تكتمل خلال ≤1.1 ث مهما كانت مدة الهوك ثم يثبت النص */
const eo = (u: number) => 1 - Math.pow(1 - u, 3);
const eb = (u: number) => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
export interface HookAnim { id: string; label: string; unit: 'all' | 'line' | 'word' | 'wipe'; total: number; per: number; fx: (u: number, el: number) => { a: number; dy: number; s: number } }
export const HOOK_ANIMS: HookAnim[] = [
  { id: 'words', label: '🔤 كلمات', unit: 'word', total: 1.0, per: 0.2, fx: (u) => ({ a: u, dy: 0, s: 0.85 + 0.15 * eo(u) }) },
  { id: 'bounce', label: '🎯 قفزة', unit: 'word', total: 1.1, per: 0.3, fx: (u) => ({ a: Math.min(1, u * 2.5), dy: (1 - eo(u)) * 22, s: 0.3 + 0.7 * eb(u) }) },
  { id: 'fade', label: '⚡ فوري', unit: 'all', total: 0.3, per: 0.3, fx: (u) => ({ a: u, dy: 0, s: 1 }) },
  { id: 'type', label: '✍ كتابة', unit: 'wipe', total: 1.0, per: 1.0, fx: (u) => ({ a: 1, dy: 0, s: 1 }) },
  { id: 'slide', label: '⬆ انزلاق', unit: 'all', total: 0.45, per: 0.45, fx: (u) => ({ a: u, dy: (1 - eo(u)) * 70, s: 1 }) },
  { id: 'zoom', label: '🔍 تكبير', unit: 'all', total: 0.45, per: 0.45, fx: (u) => ({ a: u, dy: 0, s: 1.4 - 0.4 * eo(u) }) },
  { id: 'lines', label: '📜 أسطر', unit: 'line', total: 1.0, per: 0.32, fx: (u) => ({ a: u, dy: (1 - eo(u)) * 34, s: 1 }) },
  { id: 'pulse', label: '💓 نبض', unit: 'all', total: 0.3, per: 0.3, fx: (u, el) => ({ a: u, dy: 0, s: 1 + (u >= 1 ? 0.035 * Math.sin(((el - 0.3) / 0.9) * Math.PI * 2) : 0) }) },
];
/* سجل أشكال الخلفية */
export const HOOK_LOOKS: { id: string; label: string }[] = [
  { id: 'band', label: 'شريط ناعم' },
  { id: 'card', label: 'بطاقة' },
  { id: 'bar', label: 'شريط ذهبي' },
  { id: 'none', label: 'بلا خلفية' },
];
export const findAnim = (id?: string) => HOOK_ANIMS.find((a) => a.id === id) || HOOK_ANIMS[0];
const KEY = 'hfd_hook';
let cached: HookPref | null = null;

export const loadHook = (): HookPref => {
  if (cached) return cached;
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    cached = {
      on: o?.on === true,
      title: typeof o?.title === 'string' ? o.title.slice(0, 120) : '',
      sec: HOOK_SECS.includes(o?.sec) ? o.sec : HOOK_SEC,
      mode: o?.mode === 'teaser' ? 'teaser' : 'quote',
      anim: findAnim(o?.anim).id,
      look: HOOK_LOOKS.some((l) => l.id === o?.look) ? o.look : 'band',
      cold: o?.cold === true,
      img: typeof o?.img === 'string' ? o.img.slice(0, 60) : '',
      place: o?.place === 'pre' ? 'pre' : 'in',
      pre: HOOK_PRE.includes(o?.pre) ? o.pre : 3,
      voice: o?.voice === true,
      eng: o?.eng === 'free' || o?.eng === 'gemini' ? o.eng : 'auto',
    };
  } catch { cached = { on: false, title: '', sec: HOOK_SEC, mode: 'quote', anim: 'words', look: 'band', cold: false, img: '', place: 'in', pre: 3, voice: false, eng: 'auto' }; }
  return cached;
};
export const saveHook = (p: HookPref) => { cached = p; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} };

/** نص الهوك للمعاينة (متزامن): العربية + ما هو محفوظ من ترجمات اللغات المفعّلة. فارغ إن كان الهوك معطلاً */
export const hookPreviewText = (langs: SubLang[]): string => {
  const h = loadHook();
  const t = h.title.trim();
  if (!h.on || !t) return '';
  const out: string[] = [];
  for (const l of langs) {
    if (l === 'ar') out.push(t);
    else { const x = cachedTr(t, l); if (x) out.push(x); }
  }
  return out.length ? out.join('\n') : t; // إن لم تتوفر ترجمة بعد يظهر النص الأصلي بدل أن يختفي الهوك
};

/* ---------- اقتباس محلي (0 طلب): أقوى الجمل من النص نفسه بحرفها ---------- */
// سجل عام لإشارات الجذب (لا شرط لكل حالة): وزن + نمط
const CUES: [RegExp, number][] = [
  [/[؟?]/, 3],
  [/[0-9٠-٩]/, 2],
  [/(?:^|\s)(?:لماذا|كيف|ماذا|هل|سر|أسرار|حقيقة|أخطر|أهم|أعظم|لا تفعل|احذر|انتبه|قصة|pourquoi|comment|secret|vérité|why|how|never|truth)(?:\s|$)/i, 2],
  [/[!]/, 1],
];
export const localQuotes = (text: string, n = 3, maxWords = 14, skipFirst = false): string[] => {
  const sents = (text || '').replace(/\[[^\]]*\]/g, ' ').replace(/([.!؟?])\s+/g, '$1\n').split(/\n+/).map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => s.split(' ').length >= 3);
  const scored = sents.map((s, i) => {
    const wc = s.split(' ').length;
    let sc = 1.5 / (1 + i * 0.3) + (wc >= 5 && wc <= maxWords ? 1 : 0);
    for (const [re, w] of CUES) if (re.test(s)) sc += w;
    return { s, sc };
  }).filter((_, i) => !(skipFirst && i === 0 && sents.length > 1)).sort((a, b) => b.sc - a.sc); // skipFirst: صوت الهوك قبل الصوت الرئيسي فلا نكرر أول جملة
  const out: string[] = [];
  for (const { s } of scored) {
    let w = s.split(' ');
    if (w.length > maxWords) { // قطع عند آخر فاصلة داخل الحد (إن وُجدت) وإلا عند الحد، بلا نقاط
      w = w.slice(0, maxWords);
      let cut = -1;
      w.forEach((x, i) => { if (i >= 4 && /[,،;؛:]$/.test(x)) cut = i; });
      if (cut >= 0) w = w.slice(0, cut + 1);
    }
    const q = w.join(' ').replace(/[\s.,،;؛:!]+$/, (m) => (/[!]/.test(m) ? '!' : ''));
    if (q && !out.includes(q)) out.push(q);
    if (out.length >= n) break;
  }
  return out;
};

/* ---------- مقدمة صوتية: موضع الاقتباس في الجمل الموقّتة (بلا API) ---------- */
const nrm = (s: string) => (s || '').toLowerCase().split(String.fromCharCode(0x640)).join('').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** يعيد {s,e} بالثواني لمقطع الجمل التي تحوي الاقتباس حرفياً (الجملة كاملة حتى لا يُقطع الكلام)، أو null إن لم يوجد أو خرج عن 1..maxLen ث */
export function findQuoteRange(subs: { text: string; start: number; end: number }[], quote: string, maxLen = 7): { s: number; e: number } | null {
  const q = nrm(quote);
  if (q.length < 6 || !subs.length) return null;
  const parts = subs.map((x) => nrm(x.text));
  for (let i = 0; i < parts.length; i++) {
    let acc = '';
    for (let j = i; j < parts.length; j++) {
      acc += (acc ? ' ' : '') + parts[j];
      if (acc.includes(q)) {
        const rest = parts.slice(i + 1, j + 1).join(' ');
        if (rest.includes(q)) break; // الاقتباس يقع كله بعد الجملة i: ابدأ من الجملة التالية
        const s = Math.max(0, subs[i].start - 0.05), e = subs[j].end + 0.1;
        return e - s >= 1 && e - s <= maxLen ? { s, e } : null;
      }
      if (acc.length > q.length + 600) break;
    }
  }
  return null;
}

/** يرسم الهوك فوق الإطار الحالي؛ el = زمن الصوت الحالي بالثواني؛ sec = مدة الهوك. الأسطر المفصولة بـ\n = لغات. النمط والشكل من التفضيلات */
import { canvasApos, canvasDir } from './canvasText';
const coverImg = (ctx: CanvasRenderingContext2D, im: any, w: number, h: number, alpha: number, zoom = 1) => {
  const sw = im.naturalWidth || im.videoWidth || 0, sh = im.naturalHeight || im.videoHeight || 0;
  if (!sw || !sh) return;
  const sc = Math.max(w / sw, h / sh) * zoom;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(im, (w - sw * sc) / 2, (h - sh * sc) / 2, sw * sc, sh * sc);
  ctx.restore();
};
/** وضع «داخل زمن الهوك»: صورة الهوك تغطي المشهد طوال الهوك بدخول وخروج ناعمين (قبل رسم النص) */
export function drawHookBg(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, sec: number): void {
  const im = hookImageNow();
  if (!im || loadHook().place !== 'in' || t < 0 || t >= sec) return;
  const a = Math.max(0, Math.min(1, t / 0.2, (sec - t) / 0.4));
  coverImg(ctx, im, w, h, a);
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(0, 0, w, h); ctx.restore();
}
/** وضع «مشهد 0 قبل الصوت»: صورة الهوك (أو صورة أول مشهد إن لم تُحدَّد) مع نص الهوك؛ el من بداية المشهد */
export function drawHookHero(ctx: CanvasRenderingContext2D, w: number, h: number, fallback: any, text: string, el: number, sec: number): void {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  const im = hookImageNow() || fallback;
  if (im) coverImg(ctx, im, w, h, 1, 1 + 0.04 * Math.min(1, el / Math.max(0.1, sec)));
  const ov = ctx.createLinearGradient(0, 0, 0, h);
  ov.addColorStop(0, 'rgba(0,0,0,0.35)'); ov.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = ov; ctx.fillRect(0, 0, w, h);
  drawHook(ctx, w, h, text, el, sec);
}
export function drawHook(ctx: CanvasRenderingContext2D, width: number, height: number, text: string, el: number, sec: number = HOOK_SEC): void {
  if (!text || el < 0 || el >= sec) return;
  text = canvasApos(text);
  const pref = loadHook();
  const an = findAnim(pref.anim);
  const look = pref.look;
  const aG = Math.max(0, Math.min(1, el / 0.25, (sec - el) / 0.4)); // شفافية عامة (دخول/خروج)
  ctx.save();
  ctx.direction = canvasDir(text);
  const maxW = Math.min(width - 110, 900);
  const multi = text.includes('\n');
  let fontPx = 60;
  let lines: string[] = [];
  let blkOf: number[] = [];
  for (;;) {
    ctx.font = `900 ${fontPx}px "Cairo", "Tajawal", sans-serif`;
    lines = []; blkOf = [];
    text.split('\n').forEach((blk, bi) => {
      let cur = '';
      for (const w of blk.split(' ')) {
        const t = cur ? cur + ' ' + w : w;
        if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); blkOf.push(bi); cur = w; } else { cur = t; }
      }
      if (cur) { lines.push(cur); blkOf.push(bi); }
    });
    if (lines.length <= (multi ? 6 : 4) || fontPx <= 30) break;
    fontPx -= 4;
  }
  lines = lines.slice(0, 7);
  const lh = Math.round(fontPx * 1.35);
  const bh = lines.length * lh + 60;
  const y0 = height * (width > height ? 0.3 : 0.2);
  const widths = lines.map((l) => ctx.measureText(l).width);
  const sp = ctx.measureText(' ').width;
  const topY = y0 - lh * 1.6;
  // ---- الخلفية (سجل الأشكال) ----
  ctx.globalAlpha = aG;
  if (look === 'band') {
    const g = ctx.createLinearGradient(0, topY, 0, topY + bh + lh);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, 'rgba(0,0,0,0.86)'); g.addColorStop(0.75, 'rgba(0,0,0,0.86)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, topY, width, bh + lh);
  } else if (look === 'card') {
    const cw = Math.min(width - 40, Math.max(...widths) + 70), ch = lines.length * lh + 36, cx = (width - cw) / 2, cy = y0 - lh * 0.95;
    ctx.fillStyle = 'rgba(8,10,20,0.9)'; ctx.strokeStyle = 'rgba(251,191,36,0.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); if ((ctx as any).roundRect) (ctx as any).roundRect(cx, cy, cw, ch, 28); else ctx.rect(cx, cy, cw, ch);
    ctx.fill(); ctx.stroke();
  } else if (look === 'bar') {
    const by = y0 - lh * 1.05, bhh = lines.length * lh + 40;
    ctx.fillStyle = 'rgba(0,0,0,0.9)'; ctx.fillRect(0, by, width, bhh);
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(0, by, width, 4); ctx.fillRect(0, by + bhh - 4, width, 4);
  }
  // ---- النص (سجل الأنماط) ----
  const nWords = lines.reduce((a, l) => a + l.split(' ').length, 0);
  const wStep = nWords > 1 ? Math.max(0, (an.total - an.per) / (nWords - 1)) : 0;
  const lStep = lines.length > 1 ? Math.max(0, (an.total - an.per) / (lines.length - 1)) : 0;
  const U = (start: number, per: number) => Math.max(0, Math.min(1, (el - start) / per));
  const blockCy = y0 + ((lines.length - 1) * lh) / 2 - fontPx * 0.3;
  const all = an.unit === 'all' ? an.fx(U(0, an.per), el) : { a: 1, dy: 0, s: 1 };
  ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  const strokeW = look === 'none' ? 11 : 8;
  let wi = 0;
  const paint = (t: string, x: number, y: number, col: string, fx: { a: number; dy: number; s: number }, cxm: number) => {
    if (fx.a <= 0) return;
    ctx.save();
    ctx.globalAlpha = aG * Math.min(1, fx.a);
    ctx.translate(cxm, y + fx.dy); ctx.scale(fx.s, fx.s); ctx.translate(-cxm, -y);
    ctx.lineWidth = strokeW; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(t, x, y);
    ctx.fillStyle = col; ctx.fillText(t, x, y);
    ctx.restore();
  };
  ctx.save();
  if (an.unit === 'all') { ctx.translate(width / 2, blockCy + all.dy); ctx.scale(all.s, all.s); ctx.translate(-width / 2, -blockCy); }
  lines.forEach((l, i) => {
    const y = y0 + i * lh;
    const lw = widths[i];
    const rtl = /[\u0600-\u06FF]/.test(l);
    const col = blkOf[i] === 0 ? '#fbbf24' : '#ffffff';
    const baseA = an.unit === 'all' ? all.a : 1;
    if (an.unit === 'wipe') {
      const share = an.total / lines.length;
      const p = eo(U(i * share, share));
      const cw = lw * p, x0 = rtl ? width / 2 + lw / 2 - cw : width / 2 - lw / 2;
      ctx.save(); ctx.beginPath(); ctx.rect(x0 - 3, y - lh, cw + 6, lh * 1.5); ctx.clip();
      paint(l, width / 2 - lw / 2, y, col, { a: 1, dy: 0, s: 1 }, width / 2);
      ctx.restore();
    } else if (an.unit === 'word') {
      const ws = l.split(' ');
      let x = rtl ? width / 2 + lw / 2 : width / 2 - lw / 2;
      for (const w of ws) {
        const ww = ctx.measureText(w).width;
        const left = rtl ? x - ww : x;
        paint(w, left, y, col, an.fx(U(wi * wStep, an.per), el), left + ww / 2);
        x += rtl ? -(ww + sp) : ww + sp;
        wi++;
      }
    } else {
      const fx = an.unit === 'line' ? an.fx(U(i * lStep, an.per), el) : { a: baseA, dy: 0, s: 1 };
      paint(l, width / 2 - lw / 2, y, col, fx, width / 2);
    }
  });
  ctx.restore();
  ctx.restore();
}
