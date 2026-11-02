import React, { useEffect, useRef, useState } from 'react';
import { NATURE_SOUNDS, loadNature, saveNature, NaturePref } from '../services/natureSounds';
import { cloudAudioLibrary } from '../services/cloudAudioLibraryService';

/* طبقة طبيعة اختيارية فوق الموسيقى (مطر/أمواج/...): مستوى ثابت لا يخفت تحت الكلام. محلية 100% بلا API */
export const NatureLayer = ({ ar, isDarkMode }: { ar: boolean; isDarkMode: boolean }) => {
  const [pref, setPref] = useState<NaturePref>(() => loadNature());
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);
  const runRef = useRef(0);

  const stop = () => { runRef.current++; try { srcRef.current?.stop(); srcRef.current?.disconnect(); } catch {} srcRef.current = null; setPlaying(false); setBusy(false); };
  useEffect(() => () => { runRef.current++; try { srcRef.current?.stop(); } catch {} try { ctxRef.current?.close(); } catch {} }, []);

  const commit = (n: NaturePref) => { setPref(n); saveNature(n); };
  const pick = (id: string) => { stop(); commit({ ...pref, id }); };
  const preview = async () => {
    if (playing || busy) { stop(); return; }
    if (pref.id === 'none') return;
    const id = ++runRef.current;
    setBusy(true);
    try {
      if (!ctxRef.current) { const C = (window as any).AudioContext || (window as any).webkitAudioContext; ctxRef.current = new C(); }
      const ctx = ctxRef.current!;
      if (ctx.state === 'suspended') await ctx.resume();
      const buf = await cloudAudioLibrary.fetchCloudAudioBuffer(pref.id as any, 12, 24000);
      if (runRef.current !== id) return;
      const s = ctx.createBufferSource(); s.buffer = buf;
      const g = ctx.createGain(); g.gain.value = pref.vol;
      s.connect(g); g.connect(ctx.destination);
      s.onended = () => { if (runRef.current === id) { srcRef.current = null; setPlaying(false); } };
      srcRef.current = s; s.start(); setPlaying(true);
    } catch { /* تجاهل */ }
    if (runRef.current === id) setBusy(false);
  };

  const items = [{ id: 'none', icon: '🚫', short: ar ? 'بلا' : 'None' }, ...NATURE_SOUNDS.map((n) => ({ id: n.id, icon: n.icon, short: n.short }))];
  const dark = isDarkMode;
  return (
    <div className={`rounded-xl border p-2 space-y-1.5 select-none ${dark ? 'bg-slate-900/60 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
      <div className="text-[11px] font-black opacity-80">{ar ? '🌿 طبقة طبيعة فوق الموسيقى' : '🌿 Nature layer over music'}</div>
      <div className="grid grid-cols-3 gap-1">
        {items.map((s) => {
          const on = pref.id === s.id;
          return (
            <button key={s.id} type="button" aria-pressed={on} onClick={() => pick(s.id)}
              className={`min-h-[32px] px-1 rounded-full border text-[10.5px] font-bold flex items-center justify-center gap-0.5 min-w-0 transition-all active:scale-95 ${on ? 'bg-emerald-600 border-emerald-400 text-white' : dark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
              <span>{s.icon}</span><span className="truncate">{s.short}</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-bold shrink-0">{ar ? 'المستوى' : 'Level'} {Math.round(pref.vol * 100)}%</span>
        <input type="range" min={10} max={100} step={5} value={Math.round(pref.vol * 100)} disabled={pref.id === 'none'}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => commit({ ...pref, vol: Number(e.target.value) / 100 })}
          className="flex-1 min-w-0 disabled:opacity-40" />
        <button type="button" disabled={pref.id === 'none'} onClick={preview}
          className={`shrink-0 min-h-[34px] px-2 rounded-lg border text-[11px] font-bold active:scale-95 disabled:opacity-40 ${playing ? 'bg-rose-600 border-rose-500 text-white' : dark ? 'bg-slate-800 border-slate-700 text-emerald-300' : 'bg-white border-slate-200 text-emerald-700'}`}>
          {busy ? '⏳' : playing ? '■' : '▶'}
        </button>
      </div>
    </div>
  );
};
