import React, { useEffect, useRef, useState } from 'react';
import { setZoomListener, type ZoomReq } from '../services/imageZoom';

// عارض الصورة بملء الشاشة: قرصة/عجلة للتكبير، سحب للتحريك، نقر مزدوج، ✕ أو نقر الخلفية أو Esc للإغلاق
export const ImageZoomHost: React.FC<{ lang?: string }> = ({ lang = 'ar' }) => {
  const [req, setReq] = useState<ZoomReq | null>(null);
  const [v, setV] = useState({ s: 1, x: 0, y: 0 });
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef({ d: 0, s: 1 });
  useEffect(() => setZoomListener((r) => { pts.current.clear(); setV({ s: 1, x: 0, y: 0 }); setReq(r); }), []);
  useEffect(() => {
    if (!req) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setReq(null); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [req]);
  if (!req) return null;
  const ar = lang === 'ar';
  const clamp = (s: number) => Math.min(6, Math.max(1, s));
  const setScale = (f: (s: number) => number) => setV((p) => { const s = clamp(f(p.s)); return s <= 1 ? { s: 1, x: 0, y: 0 } : { ...p, s }; });
  const dist = () => { const a = Array.from(pts.current.values()); return a.length >= 2 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0; };
  const down = (e: React.PointerEvent) => {
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ignore */ }
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size === 2) pinch.current = { d: dist(), s: v.s };
  };
  const move = (e: React.PointerEvent) => {
    const prev = pts.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pts.current.set(e.pointerId, cur);
    if (pts.current.size >= 2) {
      const d = dist();
      if (pinch.current.d > 0 && d > 0) { const s = pinch.current.s * (d / pinch.current.d); setScale(() => s); }
    } else if (v.s > 1) {
      setV((p) => ({ ...p, x: p.x + cur.x - prev.x, y: p.y + cur.y - prev.y }));
    }
  };
  const up = (e: React.PointerEvent) => { pts.current.delete(e.pointerId); };
  const btn = 'w-11 h-11 rounded-full bg-zinc-800/90 text-white text-lg font-bold active:scale-90 border border-zinc-600';
  return (
    <div className="fixed inset-0 z-[10000] bg-black/95 flex items-center justify-center overflow-hidden" onClick={(e) => { if (e.target === e.currentTarget) setReq(null); }} onWheel={(e) => setScale((s) => s * (e.deltaY < 0 ? 1.15 : 1 / 1.15))}>
      <img
        src={req.src}
        alt={req.title || ''}
        draggable={false}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onDoubleClick={() => setScale((s) => (s > 1 ? 1 : 3))}
        style={{ transform: `translate(${v.x}px, ${v.y}px) scale(${v.s})`, touchAction: 'none', maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', cursor: v.s > 1 ? 'grab' : 'zoom-in' }}
        className="select-none"
      />
      <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none">
        <button type="button" onClick={() => setReq(null)} className={btn + ' pointer-events-auto'} aria-label={ar ? 'إغلاق' : 'Close'}>✕</button>
        <div className="flex gap-2 pointer-events-auto" dir="ltr">
          <button type="button" onClick={() => setScale((s) => s / 1.5)} className={btn} aria-label="-">−</button>
          <span className="min-w-[48px] h-11 flex items-center justify-center text-xs font-mono text-zinc-200">{Math.round(v.s * 100)}%</span>
          <button type="button" onClick={() => setScale((s) => s * 1.5)} className={btn} aria-label="+">+</button>
          <button type="button" onClick={() => setV({ s: 1, x: 0, y: 0 })} className={btn} aria-label="reset">⟲</button>
        </div>
      </div>
    </div>
  );
};
