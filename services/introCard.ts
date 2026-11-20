/* مشهد 0: بطاقة افتتاح اختيارية قبل الصوت في تصدير الفيديو؛ العنوان يكتبه المستخدم أو يُؤخذ من أول جملة */
export const INTRO_SEC = 3;
export interface IntroPref { on: boolean; title: string }
const KEY = 'hfd_intro';

export const loadIntro = (): IntroPref => {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { on: o?.on === true, title: typeof o?.title === 'string' ? o.title.slice(0, 60) : '' };
  } catch { return { on: false, title: '' }; }
};
export const saveIntro = (p: IntroPref) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} };

/** أول جملة من النص (حتى 7 كلمات) */
export const autoIntroTitle = (text: string): string => {
  const t = (text || '').replace(/\[[^\]]*\]/g, ' ').replace(/\([^)]*\)/g, ' ');
  const s = t.split(/[.،؛!؟:\n]+/).map((x) => x.trim()).filter(Boolean)[0] || '';
  const w = s.split(/\s+/);
  return w.length > 7 ? w.slice(0, 7).join(' ') + '…' : s;
};

export function drawIntroCard(ctx: CanvasRenderingContext2D, width: number, height: number, img: any, title: string, el: number, total: number): void {
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, '#0f172a'); g.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, width, height);
  if (img && img.tagName !== 'VIDEO' && img.complete && img.naturalWidth > 0) {
    const sw = img.naturalWidth, sh = img.naturalHeight * 0.94;
    const sc = Math.max(width / sw, height / sh) * (1 + 0.04 * Math.min(1, el / total));
    const dw = sw * sc, dh = sh * sc;
    ctx.drawImage(img, 0, 0, sw, sh, (width - dw) / 2, (height - dh) / 2, dw, dh);
  }
  ctx.fillStyle = 'rgba(2, 6, 23, 0.58)'; ctx.fillRect(0, 0, width, height);
  const a = Math.max(0, Math.min(1, el / 0.5, (total - el) / 0.4));
  ctx.globalAlpha = a;
  let fontPx = 64;
  let lines: string[] = [];
  const maxW = width - 120;
  for (;;) {
    ctx.font = `bold ${fontPx}px "Cairo", "Tajawal", sans-serif`;
    lines = [];
    for (const blk of title.split('\n')) {
      let cur = '';
      for (const w of blk.split(' ')) {
        const test = cur ? cur + ' ' + w : w;
        if (cur && ctx.measureText(test).width > maxW) { lines.push(cur); cur = w; } else { cur = test; }
      }
      if (cur) lines.push(cur);
    }
    if (lines.length <= (title.includes('\n') ? 6 : 4) || fontPx <= 30) break;
    fontPx -= 4;
  }
  const lh = Math.round(fontPx * 1.4);
  const y0 = height * 0.45 - ((lines.length - 1) * lh) / 2;
  ctx.textAlign = 'center';
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.fillStyle = '#ffffff';
  lines.slice(0, 8).forEach((l, i) => { ctx.strokeText(l, width / 2, y0 + i * lh); ctx.fillText(l, width / 2, y0 + i * lh); });
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(width / 2 - 60, y0 + (Math.min(lines.length, 8) - 1) * lh + fontPx * 0.6, 120, 5);
  ctx.restore();
}
