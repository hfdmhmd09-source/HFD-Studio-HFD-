import React, { useEffect, useRef, useState } from 'react';
import { sfxContextEngine } from '../services/sfxContextEngine';
import { cloudAudioLibrary } from '../services/cloudAudioLibraryService';
import { MUSIC_RECIPES } from '../services/musicRecipes';
import { NATURE_SOUNDS } from '../services/natureSounds';

/* جولة تجربة: تشغّل كل موسيقى/مؤثر بالترتيب (≈3 ثوانٍ) مع اسمه؛ تقيّم 👍/👎 ثم تنسخ قائمة 👎. محلية 100% بلا API */
interface Item { id: string; kind: 'music' | 'sfx'; label: string; play: () => string; }
interface Props { ar: boolean; isDarkMode: boolean; }

const BASE_MUSIC: [string, string][] = [['story', 'سينمائية'], ['promo', 'إعلانية'], ['documentary', 'وثائقية'], ['sacred', 'روحانية']];

const buildItems = (): Item[] => {
  const out: Item[] = [];
  [...BASE_MUSIC, ...MUSIC_RECIPES.map((r) => [r.id, r.short] as [string, string]), ...NATURE_SOUNDS.map((n) => [n.id, n.short] as [string, string])].forEach(([id, name]) =>
    out.push({ id: 'm:' + id, kind: 'music', label: '🎵 ' + name, play: () => id }));
  const lib: any = sfxContextEngine.MOOD_LIBRARY;
  const seen = new Set<string>();
  Object.keys(lib).forEach((mood) => {
    (lib[mood].soundTypes || []).forEach((t: string) => {
      if (seen.has(t)) return;
      seen.add(t);
      out.push({ id: 's:' + t, kind: 'sfx', label: `${lib[mood].emoji} ${lib[mood].titleAr} · ${t}`, play: () => t });
    });
  });
  return out;
};

export const AuditionTour = ({ ar, isDarkMode }: Props) => {
  const [running, setRunning] = useState<'music' | 'sfx' | null>(null);
  const [cur, setCur] = useState<{ i: number; n: number; item: Item } | null>(null);
  const [bad, setBad] = useState<Record<string, string>>({});
  const [good, setGood] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const run = useRef(0);
  const ctxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);
  const skipRef = useRef<(() => void) | null>(null);

  const stopSrc = () => { try { srcRef.current?.stop(); srcRef.current?.disconnect(); } catch {} srcRef.current = null; };
  useEffect(() => () => { run.current++; stopSrc(); skipRef.current?.(); }, []);

  const start = async (kind: 'music' | 'sfx') => {
    const id = ++run.current;
    stopSrc(); skipRef.current?.();
    const items = buildItems().filter((x) => x.kind === kind);
    setRunning(kind); setDone(false); setBad({}); setGood({}); setCopied(false);
    try {
      if (!ctxRef.current) { const C = (window as any).AudioContext || (window as any).webkitAudioContext; ctxRef.current = new C(); }
      const ctx = ctxRef.current!;
      if (ctx.state === 'suspended') await ctx.resume();
      for (let i = 0; i < items.length; i++) {
        if (run.current !== id) return;
        const it = items[i];
        setCur({ i: i + 1, n: items.length, item: it });
        const key = it.play();
        let buf: AudioBuffer;
        try { buf = it.kind === 'music' ? await cloudAudioLibrary.fetchCloudAudioBuffer(key as any, 15, 24000) : sfxContextEngine.generateSfxAudioBuffer(key as any, ctx, 24000, 0); } catch { continue; }
        if (run.current !== id) return;
        const src = ctx.createBufferSource(); src.buffer = buf;
        const g = ctx.createGain(); const dur = Math.min(buf.duration, it.kind === 'music' ? 4 : 3.5);
        const t0 = ctx.currentTime; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.5, t0 + 0.15);
        g.gain.setValueAtTime(0.5, t0 + Math.max(0.2, dur - 0.4)); g.gain.linearRampToValueAtTime(0, t0 + dur);
        src.connect(g); g.connect(ctx.destination); src.start(0, 0, dur); srcRef.current = src;
        await new Promise<void>((res) => { const tm = window.setTimeout(res, (dur + 0.9) * 1000); skipRef.current = () => { window.clearTimeout(tm); res(); }; });
        stopSrc();
      }
    } finally {
      if (run.current === id) { setRunning(null); setCur(null); setDone(true); }
    }
  };
  const stop = () => { run.current++; stopSrc(); skipRef.current?.(); setRunning(null); setCur(null); setDone(true); };
  const mark = (v: 'good' | 'bad') => {
    if (!cur) return; const { id, label } = cur.item;
    setBad((b: Record<string, string>) => { const n = { ...b }; if (v === 'bad') n[id] = label; else delete n[id]; return n; });
    setGood((g: Record<string, boolean>) => ({ ...g, [id]: v === 'good' }));
  };
  const badList = Object.values(bad);
  const copy = async () => {
    const txt = (ar ? 'غير مناسبة:\n' : 'Rejected:\n') + badList.join('\n');
    try { await navigator.clipboard.writeText(txt); setCopied(true); } catch { setCopied(false); }
  };
  const box = isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';
  const btn = 'min-h-[36px] px-3 rounded-lg text-[11px] font-bold active:scale-95';
  return (
    <div className={`rounded-xl border p-2 space-y-2 ${box}`}>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[11px] font-extrabold flex-1 min-w-0">{ar ? '🎧 جولة تجربة الأصوات' : '🎧 Sound audition'}</span>
        {!running && <>
          <button type="button" className={`${btn} bg-indigo-600 text-white`} onClick={() => start('music')}>{ar ? 'الموسيقى' : 'Music'}</button>
          <button type="button" className={`${btn} bg-purple-600 text-white`} onClick={() => start('sfx')}>{ar ? 'المؤثرات' : 'Effects'}</button>
        </>}
        {running && <button type="button" className={`${btn} bg-red-600 text-white`} onClick={stop}>{ar ? '⏹ إيقاف' : '⏹ Stop'}</button>}
      </div>
      {cur && (
        <div className="space-y-1.5">
          <div className="text-[12px] font-bold flex items-center justify-between gap-2">
            <span className="min-w-0 leading-snug">{cur.item.label}</span>
            <span className="shrink-0 tabular-nums opacity-70">{cur.i}/{cur.n}</span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className={`${btn} flex-1 ${good[cur.item.id] ? 'bg-emerald-600 text-white' : 'bg-emerald-600/20 text-emerald-500'}`} onClick={() => mark('good')}>👍</button>
            <button type="button" className={`${btn} flex-1 ${bad[cur.item.id] ? 'bg-red-600 text-white' : 'bg-red-600/20 text-red-500'}`} onClick={() => mark('bad')}>👎</button>
            <button type="button" className={`${btn} bg-slate-600/30`} aria-label="next" onClick={() => skipRef.current?.()}>⏭</button>
          </div>
        </div>
      )}
      {!running && done && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold">{badList.length ? (ar ? `👎 ${badList.length}:` : `👎 ${badList.length}:`) : (ar ? 'لا شيء مرفوض ✓' : 'Nothing rejected ✓')}</div>
          {badList.length > 0 && <>
            <div className="text-[11px] leading-relaxed opacity-90">{badList.join(' · ')}</div>
            <button type="button" className={`${btn} bg-blue-600 text-white`} onClick={copy}>{copied ? (ar ? 'تم النسخ ✓' : 'Copied ✓') : (ar ? 'نسخ القائمة' : 'Copy list')}</button>
          </>}
        </div>
      )}
    </div>
  );
};
