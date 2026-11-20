import { loadImageCors } from './imageUtils';

/* نص مكتوب على صورة المشهد: نص واحد لكل مشهد؛ يُرسم بدالة واحدة في المعاينة والتصدير وتحميل الصورة */
export type ImgTextPos = 'top' | 'mid' | 'bottom';
export type ImgTextSize = 'S' | 'M' | 'L';
export interface ImageText { text: string; pos: ImgTextPos; size: ImgTextSize; color: string; band: boolean }
export const IMG_TEXT_DEFAULT: ImageText = { text: '', pos: 'bottom', size: 'M', color: '#ffffff', band: true };
export const IMG_TEXT_COLORS = ['#ffffff', '#fde68a', '#fca5a5', '#86efac', '#93c5fd'];
export const IMG_TEXT_Y: Record<ImgTextPos, number> = { top: 0.17, mid: 0.45, bottom: 0.58 };
const SIZE_K: Record<ImgTextSize, number> = { S: 0.04, M: 0.056, L: 0.076 };

import { canvasApos, canvasDir } from './canvasText';
export function drawImageText(ctx: CanvasRenderingContext2D, width: number, height: number, ov?: ImageText | null): void {
  const text = canvasApos((ov?.text || '').trim());
  if (!ov || !text) return;
  ctx.save();
  ctx.direction = canvasDir(text);
  let fontPx = Math.round(width * SIZE_K[ov.size] || width * SIZE_K.M);
  const minPx = Math.round(width * 0.03);
  const maxW = width * 0.84;
  let lines: string[] = [];
  for (;;) {
    ctx.font = `bold ${fontPx}px "Cairo", "Tajawal", sans-serif`;
    lines = [];
    text.split('\n').forEach((para) => {
      let cur = '';
      for (const w of para.split(' ')) {
        const test = cur ? cur + ' ' + w : w;
        if (cur && ctx.measureText(test).width > maxW) { lines.push(cur); cur = w; } else { cur = test; }
      }
      if (cur) lines.push(cur);
    });
    if (lines.length <= 4 || fontPx <= minPx) break;
    fontPx -= 3;
  }
  lines = lines.slice(0, 5);
  const lh = Math.round(fontPx * 1.35);
  const blockH = lines.length * lh;
  const cy = height * (IMG_TEXT_Y[ov.pos] ?? IMG_TEXT_Y.bottom);
  const y0 = cy - blockH / 2 + lh * 0.75;
  if (ov.band) {
    const bw = Math.min(width * 0.92, Math.max(...lines.map((l) => ctx.measureText(l).width)) + fontPx * 1.6);
    const bx = (width - bw) / 2, by = cy - blockH / 2 - fontPx * 0.35, bh = blockH + fontPx * 0.7;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
    if ((ctx as any).roundRect) { ctx.beginPath(); (ctx as any).roundRect(bx, by, bw, bh, fontPx * 0.35); ctx.fill(); } else { ctx.fillRect(bx, by, bw, bh); }
  }
  ctx.textAlign = 'center';
  ctx.lineWidth = Math.max(3, fontPx * 0.12);
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.fillStyle = ov.color || '#ffffff';
  lines.forEach((l, i) => { ctx.strokeText(l, width / 2, y0 + i * lh); ctx.fillText(l, width / 2, y0 + i * lh); });
  ctx.restore();
}

/** صورة المشهد مع النص مدموجاً (JPEG) لتحميلها؛ null عند الفشل */
export async function composeSceneImage(url: string, ov: ImageText): Promise<Blob | null> {
  const img = await loadImageCors(url);
  if (!img || !img.naturalWidth) return null;
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0);
  drawImageText(ctx, c.width, c.height, ov);
  return new Promise<Blob | null>((res) => { try { c.toBlob((b) => res(b), 'image/jpeg', 0.92); } catch { res(null); } });
}
