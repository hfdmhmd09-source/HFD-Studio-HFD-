import React, { useEffect, useRef, useState } from 'react';
import { warmFonts } from '../services/textStyle';

/* عناصر تحكم مشتركة لتنسيق نص فوق الفيديو: شرائح اختيار، عيّنات ألوان، ومعاينة حيّة بالرسم نفسه المستعمل في الفيديو */
export const ChipGrid = ({ items, value, onPick, dark, fontOf }: { items: [string, string][]; value: string; onPick: (id: string) => void; dark: boolean; fontOf?: (id: string) => string }) => (
  <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
    {items.map(([id, label]) => (
      <button key={id} type="button" onClick={() => onPick(id)} style={fontOf ? { fontFamily: fontOf(id) } : undefined}
        className={`min-h-[32px] rounded-lg border px-0.5 text-[11px] font-bold truncate active:scale-95 ${value === id ? 'bg-amber-500/20 border-amber-400/70 text-amber-500' : dark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-300 text-slate-700'}`}>
        {label}
      </button>
    ))}
  </div>
);

export const Swatches = ({ items, value, onPick, dark }: { items: [string, string, string][]; value: string; onPick: (id: string) => void; dark: boolean }) => (
  <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
    {items.map(([id, color, label]) => (
      <button key={id} type="button" aria-label={label} onClick={() => onPick(id)}
        className={`min-h-[32px] rounded-lg border-2 flex items-center justify-center active:scale-95 ${value === id ? 'border-amber-400' : dark ? 'border-slate-700' : 'border-slate-300'}`}>
        <span className="w-5 h-5 rounded-full border border-black/30" style={{ background: color }} />
      </button>
    ))}
  </div>
);

/** معاينة حيّة: تُرسم لقطة افتراضية 720×1280 (يُعرض شريط منها ارتفاعه 420 من y0) بدالة الرسم نفسها؛ زر ▶ يعيد الحركة */
export const StyleSample = ({ paint, y0, dur, rest, deps, ar, dark }: { paint: (ctx: CanvasRenderingContext2D, w: number, h: number, el: number) => void; y0: number; dur: number; rest: number; deps: unknown[]; ar: boolean; dark: boolean }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const raf = useRef(0);
  const [playing, setPlaying] = useState(false);
  const draw = (el: number) => {
    const c = ref.current; const ctx = c ? c.getContext('2d') : null;
    if (!c || !ctx) return;
    const g = ctx.createLinearGradient(0, 0, 0, 420);
    g.addColorStop(0, '#5b4326'); g.addColorStop(1, '#1b1510');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 420);
    ctx.save(); ctx.translate(0, -y0); paint(ctx, 720, 1280, el); ctx.restore();
  };
  useEffect(() => { warmFonts(); try { (document as any).fonts?.ready?.then(() => { if (!playing) draw(rest); }); } catch { /* تجاهل */ } }, []);
  useEffect(() => { if (!playing) draw(rest); }, [playing, ...deps]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const play = () => {
    cancelAnimationFrame(raf.current); setPlaying(true);
    const t0 = performance.now();
    const step = (n: number) => { const el = (n - t0) / 1000; if (el >= dur) { setPlaying(false); return; } draw(el); raf.current = requestAnimationFrame(step); };
    raf.current = requestAnimationFrame(step);
  };
  return (
    <div className="relative">
      <canvas ref={ref} width={720} height={420} className="w-full rounded-xl border border-black/30" />
      <button type="button" disabled={playing} onClick={play} aria-label={ar ? 'عرض الحركة' : 'Play'}
        className={`absolute bottom-1.5 left-1.5 min-h-[28px] px-2 rounded-lg border text-[11px] font-black active:scale-95 disabled:opacity-40 ${dark ? 'bg-slate-900/90 border-slate-600 text-slate-100' : 'bg-white/90 border-slate-300 text-slate-800'}`}>
        ▶ {ar ? 'الحركة' : 'Motion'}
      </button>
    </div>
  );
};
