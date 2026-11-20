import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { CommitSlider } from './CommitSlider';

/* ============ قفل اللوحة (مخزن خارجي صغير، لا يلمس حالة التطبيق) ============ */
let locked = false;
const subs = new Set<() => void>();
const setLocked = (v: boolean) => { locked = v; subs.forEach((f) => f()); };
const useLocked = () =>
  useSyncExternalStore(
    (f) => { subs.add(f); return () => { subs.delete(f); }; },
    () => locked
  );

/* ============ ضغط مطوّل لتكرار الخطوة ============ */
let holdT: number | undefined;
let holdI: number | undefined;
const stopHold = () => { window.clearTimeout(holdT); window.clearInterval(holdI); };
if (typeof window !== 'undefined') {
  window.addEventListener('pointerup', stopHold);
  window.addEventListener('pointercancel', stopHold);
}
const buzz = () => { try { navigator.vibrate?.(8); } catch {} };

type Color = 'blue' | 'indigo' | 'cyan';
const THEME: Record<Color, { dark: string; light: string; on: string }> = {
  blue: { dark: 'bg-slate-900 hover:bg-slate-800 text-blue-400 border-slate-700', light: 'bg-white hover:bg-blue-50 text-blue-600 border-slate-200', on: 'bg-blue-600 border-blue-400 text-white' },
  indigo: { dark: 'bg-slate-900 hover:bg-slate-800 text-indigo-400 border-slate-700', light: 'bg-white hover:bg-indigo-50 text-indigo-600 border-slate-200', on: 'bg-indigo-600 border-indigo-400 text-white' },
  cyan: { dark: 'bg-slate-900 hover:bg-slate-800 text-cyan-400 border-slate-700', light: 'bg-white hover:bg-cyan-50 text-cyan-600 border-slate-200', on: 'bg-cyan-600 border-cyan-400 text-white' }
};
const chipOff = (dark: boolean) =>
  dark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700';

/* ============ زر خطوة (+/−) 44px مع تكرار عند الإمساك واهتزاز خفيف ============ */
const StepBtn = ({ plus, onStep, disabled, cls, label }: { plus: boolean; onStep: () => void; disabled: boolean; cls: string; label: string }) => {
  const fire = () => { onStep(); buzz(); };
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={label}
      title={label}
      style={{ touchAction: 'manipulation' }}
      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-all active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed select-none text-2xl font-bold leading-none ${cls}`}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        stopHold();
        fire();
        holdT = window.setTimeout(() => {
          let n = 0;
          holdI = window.setInterval(() => { if (++n > 60) stopHold(); else fire(); }, 90);
        }, 450);
      }}
      onPointerLeave={stopHold}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => { if (e.detail === 0) fire(); }}
    >
      {plus ? '+' : '−'}
    </button>
  );
};

/* ============ صف منزلق كامل: − [مسار] + ثم قيم جاهزة و↺ ============ */
interface RowProps {
  value: number; min: number; max: number; sliderStep: number; btnStep: number;
  onSet: React.Dispatch<React.SetStateAction<number>>;
  chips: number[]; defaultValue: number; color: Color; fill: string;
  isDarkMode: boolean; ar: boolean; name: string; fmt: (v: number) => string;
}
export const VoiceSliderRow = (p: RowProps) => {
  const lk = useLocked();
  const [open, setOpen] = useState(false);
  const th = THEME[p.color];
  const clamp = (v: number) => Number(Math.min(p.max, Math.max(p.min, v)).toFixed(2));
  const cls = p.isDarkMode ? th.dark : th.light;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 w-full">
        <StepBtn plus={false} cls={cls} disabled={lk || p.value <= p.min} label={`${p.ar ? 'تقليل' : 'Decrease'} ${p.name}`} onStep={() => p.onSet((v) => clamp(v - p.btnStep))} />
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}
          className={`flex-1 min-w-0 min-h-[44px] rounded-xl border text-sm font-black tabular-nums active:scale-95 ${open ? th.on : chipOff(p.isDarkMode)}`}>
          {p.fmt(p.value)} <span className="text-[10px] font-bold opacity-70">{open ? '▲' : (p.ar ? 'ضبط دقيق ▼' : 'Fine ▼')}</span>
        </button>
        <StepBtn plus cls={cls} disabled={lk || p.value >= p.max} label={`${p.ar ? 'زيادة' : 'Increase'} ${p.name}`} onStep={() => p.onSet((v) => clamp(v + p.btnStep))} />
      </div>
      {open && (
        <div className={`px-1 ${lk ? 'opacity-50 pointer-events-none' : ''}`}>
          <CommitSlider min={p.min} max={p.max} step={p.sliderStep} value={p.value} onCommit={p.onSet} fill={p.fill} track={p.isDarkMode ? '#334155' : '#e2e8f0'} className="w-full" />
        </div>
      )}
      <div className={`flex flex-nowrap items-center gap-1 ${open ? '' : 'hidden'}`}>
        {p.chips.map((c) => {
          const on = Math.abs(p.value - c) < 1e-6;
          return (
            <button key={c} type="button" disabled={lk} onClick={() => { p.onSet(c); buzz(); }}
              className={`flex-1 min-w-0 min-h-[36px] px-1 rounded-full border text-xs font-bold tabular-nums transition-all active:scale-95 disabled:opacity-40 ${on ? th.on : chipOff(p.isDarkMode)}`}>
              {p.fmt(c)}
            </button>
          );
        })}
        <button type="button" disabled={lk || Math.abs(p.value - p.defaultValue) < 1e-6} onClick={() => p.onSet(p.defaultValue)}
          aria-label={p.ar ? 'افتراضي' : 'Default'} title={p.ar ? 'افتراضي' : 'Default'}
          className={`shrink-0 min-h-[36px] px-1 text-xs font-bold disabled:opacity-30 ${p.isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
          ↺
        </button>
      </div>
    </div>
  );
};

/* ============ أسماء الشخصيات تحت الأيقونات ============ */
export const PersonaLabels = ({ selected, cloned, ar, isDarkMode }: { selected: string; cloned: boolean; ar: boolean; isDarkMode: boolean }) => {
  const items: [string, string, string][] = [['auto', 'آلي', 'Auto'], ['man', 'رجل', 'Man'], ['woman', 'امرأة', 'Woman'], ['child', 'طفل', 'Child'], ['cartoon', 'كرتون', 'Cartoon'], ['clone', 'استنساخ', 'Clone']];
  const cur = cloned ? 'clone' : selected;
  return (
    <div className="grid grid-cols-6 gap-1.5 sm:gap-2 select-none">
      {items.map(([id, a, e]) => (
        <span key={id} className={`text-center text-[11px] leading-tight font-bold whitespace-nowrap ${id === cur ? (isDarkMode ? 'text-blue-300' : 'text-blue-700') : (isDarkMode ? 'text-slate-400' : 'text-slate-600')}`}>
          {ar ? a : e}
        </span>
      ))}
    </div>
  );
};

/* ============ قوالب سريعة + اقتراح من النص + قفل + إعادة الكل ============ */
const BUILTIN = [
  { id: 'doc', ar: '🎬 وثائقي', en: '🎬 Documentary', s: 0.95, e: 40, d: 70 },
  { id: 'ads', ar: '📢 إعلان', en: '📢 Ad', s: 1.25, e: 80, d: 40 },
  { id: 'kids', ar: '🌸 أطفال', en: '🌸 Kids', s: 1.05, e: 85, d: 20 },
  { id: 'drama', ar: '🎭 درامي', en: '🎭 Drama', s: 0.9, e: 70, d: 65 },
  { id: 'book', ar: '📖 كتاب صوتي', en: '📖 Audiobook', s: 0.9, e: 35, d: 55 },
  { id: 'news', ar: '📰 نشرة أخبار', en: '📰 News anchor', s: 1.1, e: 55, d: 55 },
  { id: 'sport', ar: '⚽ معلّق رياضي', en: '⚽ Sports caster', s: 1.3, e: 95, d: 60 },
  { id: 'speech', ar: '🎤 خطيب ملهم', en: '🎤 Orator', s: 1, e: 85, d: 75 },
  { id: 'sermon', ar: '🕌 واعظ هادئ', en: '🕌 Calm preacher', s: 0.85, e: 30, d: 65 },
  { id: 'elder', ar: '👴 حكيم', en: '👴 Wise elder', s: 0.8, e: 35, d: 80 },
  { id: 'story', ar: '📚 حكواتي', en: '📚 Storyteller', s: 0.9, e: 65, d: 45 },
  { id: 'coach', ar: '🚀 تحفيزي', en: '🚀 Motivator', s: 1.15, e: 90, d: 55 },
  { id: 'teach', ar: '📝 معلّم', en: '📝 Teacher', s: 0.95, e: 55, d: 50 },
  { id: 'calm', ar: '🌙 تأمل', en: '🌙 Meditation', s: 0.8, e: 20, d: 50 },
  { id: 'mystery', ar: '🕵️ غموض', en: '🕵️ Mystery', s: 0.85, e: 65, d: 75 }
];
const CUSTOM_KEY = 'hfd_voice_custom_preset';
type Trip = { s: number; e: number; d: number };

// اقتراح محلي من علامات الترقيم وطول الجمل (لا طلب شبكة ولا استهلاك حصة)
const suggest = (txt: string): Trip | null => {
  const t = txt.replace(/\[[^\]]*\]/g, ' ').trim();
  if (t.length < 20) return null;
  const sents = t.split(/[.!?؟…\n]+/).map((x) => x.trim()).filter(Boolean);
  const n = Math.max(1, sents.length);
  const avg = t.split(/\s+/).length / n;
  const ex = (t.match(/[!！]/g) || []).length / n;
  const q = (t.match(/[؟?]/g) || []).length / n;
  let s = 1, e = 50;
  if (avg >= 20) s = 0.95; else if (avg <= 8) s = 1.1;
  if (ex > 0.3) { e = 75; s = Math.max(s, 1.1); } else if (ex > 0.1) e = 62; else if (q > 0.3) e = 58; else if (avg >= 20) e = 40;
  return { s: Number(s.toFixed(2)), e, d: 50 };
};

interface PresetProps {
  speed: number; enthusiasm: number; depth: number;
  setSpeed: (v: number) => void; setEnthusiasm: (v: number) => void; setDepth: (v: number) => void;
  inputText: string; ar: boolean; isDarkMode: boolean;
}
export const VoiceQuickPresets = (p: PresetProps) => {
  const lk = useLocked();
  const [custom, setCustom] = useState<Trip | null>(() => {
    try { const r = localStorage.getItem(CUSTOM_KEY); return r ? JSON.parse(r) : null; } catch { return null; }
  });
  const sug = useMemo(() => suggest(p.inputText.slice(0, 4000)), [p.inputText]);
  const apply = (t: Trip) => { p.setSpeed(t.s); p.setEnthusiasm(t.e); p.setDepth(t.d); buzz(); };
  const same = (t: Trip) => Math.abs(p.speed - t.s) < 1e-6 && p.enthusiasm === t.e && p.depth === t.d;
  const showSug = sug && !same(sug);
  const base = `shrink-0 min-h-[40px] px-3 rounded-full border text-xs font-bold transition-all active:scale-95 disabled:opacity-40`;
  const off = chipOff(p.isDarkMode);
  const on = 'bg-blue-600 border-blue-400 text-white';
  return (
    <div className="space-y-2">
      <div className="text-[11px] font-black opacity-80 px-0.5">{p.ar ? '🎭 قوالب الأداء السريعة' : '🎭 Performance Presets'}</div>
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
        <button type="button" onClick={() => setLocked(!lk)} aria-pressed={lk}
          className={`${base} ${lk ? 'bg-amber-600 border-amber-400 text-white' : off}`}>
          {lk ? '🔒' : '🔓'} {p.ar ? (lk ? 'مقفلة' : 'قفل') : (lk ? 'Locked' : 'Lock')}
        </button>
        {BUILTIN.map((b) => {
          const t = { s: b.s, e: b.e, d: b.d };
          return <button key={b.id} type="button" disabled={lk} onClick={() => apply(t)} className={`${base} ${same(t) ? on : off}`}>{p.ar ? b.ar : b.en}</button>;
        })}
        {custom && <button type="button" disabled={lk} onClick={() => apply(custom)} className={`${base} ${same(custom) ? on : off}`}>⭐ {p.ar ? 'قالبي' : 'Mine'}</button>}
        <button type="button" disabled={lk} onClick={() => { const t = { s: p.speed, e: p.enthusiasm, d: p.depth }; setCustom(t); try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(t)); } catch {} buzz(); }} className={`${base} ${off}`}>
          ＋ {p.ar ? 'احفظ الحالي' : 'Save current'}
        </button>
        <button type="button" disabled={lk} onClick={() => apply({ s: 1, e: 50, d: 50 })} className={`${base} ${off}`}>↺ {p.ar ? 'الكل' : 'All'}</button>
      </div>
      {showSug && sug && (
        <div className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${p.isDarkMode ? 'bg-indigo-950/50 border-indigo-800/50 text-indigo-200' : 'bg-indigo-50 border-indigo-200 text-indigo-800'}`}>
          <span className="tabular-nums">💡 {p.ar ? 'اقتراح من النص' : 'Suggested'}: {sug.s}x · {sug.e}% · {sug.d}%</span>
          <button type="button" disabled={lk} onClick={() => apply(sug)} className="shrink-0 min-h-[36px] px-3 rounded-lg bg-indigo-600 text-white disabled:opacity-40 active:scale-95">{p.ar ? 'طبّق' : 'Apply'}</button>
        </div>
      )}
    </div>
  );
};

/* ============ خيارات متقدمة قابلة للطي (الحالة محفوظة في المتصفح) ============ */
const ADV_KEY = 'hfd_voice_adv_open';
export const AdvancedFold = ({ summary, ar, isDarkMode, children }: { summary: string; ar: boolean; isDarkMode: boolean; children: React.ReactNode }) => {
  const [open, setOpen] = useState<boolean>(() => { try { return localStorage.getItem(ADV_KEY) === '1'; } catch { return false; } });
  const toggle = () => setOpen((o) => { const n = !o; try { localStorage.setItem(ADV_KEY, n ? '1' : '0'); } catch {} return n; });
  return (
    <div className="space-y-4">
      <button type="button" onClick={toggle} aria-expanded={open}
        className={`w-full min-h-[44px] rounded-xl border border-dashed px-3 flex items-center justify-between gap-2 text-xs font-bold ${isDarkMode ? 'border-slate-600 text-slate-300' : 'border-slate-300 text-slate-700'}`}>
        <span className="truncate">⚙️ {ar ? 'خيارات متقدمة' : 'Advanced options'} <span className="font-medium opacity-80 tabular-nums">· {summary}</span></span>
        <span aria-hidden>{open ? '▴' : '▾'}</span>
      </button>
      {open && <div className="space-y-4">{children}</div>}
    </div>
  );
};

/* ============ زر «استمع إلى عيّنة» (طلب TTS واحد، يُحفظ بحسب الإعدادات) ============ */
export const VoiceSampleButton = ({ onSample, cacheKey, ar, isDarkMode }: { onSample: () => Promise<string>; cacheKey: string; ar: boolean; isDarkMode: boolean }) => {
  const [st, setSt] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle');
  const [err, setErr] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cache = useRef<{ key: string; url: string } | null>(null);
  useEffect(() => () => { audioRef.current?.pause(); }, []);
  const stop = () => { audioRef.current?.pause(); audioRef.current = null; setSt('idle'); };
  const run = async () => {
    if (st === 'playing') return stop();
    if (st === 'loading') return;
    setErr('');
    try {
      let url: string;
      if (cache.current && cache.current.key === cacheKey) url = cache.current.url;
      else { setSt('loading'); url = await onSample(); cache.current = { key: cacheKey, url }; }
      const a = new Audio(url);
      audioRef.current = a;
      a.onended = () => setSt('idle');
      await a.play();
      setSt('playing');
    } catch (e: any) {
      setErr(String(e?.message || e).slice(0, 120));
      setSt('error');
    }
  };
  return (
    <div className="space-y-1">
      <button type="button" onClick={run} disabled={st === 'loading'}
        className="w-full min-h-[46px] rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-extrabold active:scale-95 transition-all disabled:opacity-60">
        {st === 'loading' ? (ar ? '⏳ جارٍ تجهيز العيّنة…' : '⏳ Preparing sample…') : st === 'playing' ? (ar ? '⏹ إيقاف العيّنة' : '⏹ Stop sample') : (ar ? '🔊 استمع إلى عيّنة (أول جملة)' : '🔊 Hear a sample (first sentence)')}
      </button>
      <div className={`text-[11px] text-center ${st === 'error' ? 'text-rose-400' : (isDarkMode ? 'text-slate-400' : 'text-slate-600')}`}>
        {st === 'error' ? `⚠️ ${err}` : (ar ? 'تستهلك طلب توليد واحداً، وتُعاد من الذاكرة ما دامت الإعدادات كما هي.' : 'Uses one TTS request; replayed from cache while settings stay the same.')}
      </div>
    </div>
  );
};

/* ============ شريط «تراجع» بعد أي تغيير في القيم الثلاث ============ */
interface UndoProps {
  speed: number; enthusiasm: number; depth: number;
  setSpeed: (v: number) => void; setEnthusiasm: (v: number) => void; setDepth: (v: number) => void; ar: boolean;
}
export const VoiceUndoBar = (p: UndoProps) => {
  const base = useRef<Trip>({ s: p.speed, e: p.enthusiasm, d: p.depth });
  const skip = useRef(false);
  const [info, setInfo] = useState<{ txt: string; prev: Trip } | null>(null);
  useEffect(() => {
    const cur: Trip = { s: p.speed, e: p.enthusiasm, d: p.depth };
    const id = window.setTimeout(() => {
      const b = base.current;
      if (b.s === cur.s && b.e === cur.e && b.d === cur.d) return;
      base.current = cur;
      if (skip.current) { skip.current = false; return; }
      const arrow = p.ar ? '←' : '→';
      const parts: string[] = [];
      if (b.s !== cur.s) parts.push(`${p.ar ? 'السرعة' : 'Speed'} ${b.s}x ${arrow} ${cur.s}x`);
      if (b.e !== cur.e) parts.push(`${p.ar ? 'الحماس' : 'Energy'} ${b.e}% ${arrow} ${cur.e}%`);
      if (b.d !== cur.d) parts.push(`${p.ar ? 'العمق' : 'Depth'} ${b.d}% ${arrow} ${cur.d}%`);
      setInfo({ txt: parts.join(' · '), prev: b });
    }, 600);
    return () => window.clearTimeout(id);
  }, [p.speed, p.enthusiasm, p.depth]);
  useEffect(() => {
    if (!info) return;
    const id = window.setTimeout(() => setInfo(null), 6000);
    return () => window.clearTimeout(id);
  }, [info]);
  if (!info) return null;
  return (
    <div className="fixed inset-x-3 bottom-1 z-[60] mx-auto max-w-xs rounded-lg border border-blue-700 bg-blue-950/90 text-blue-50 px-2 py-1 text-[11px] font-bold shadow-md flex items-center justify-between gap-2 tabular-nums">
      <span className="truncate">{info.txt}</span>
      <button type="button" className="shrink-0 min-h-[28px] px-2 rounded-md bg-blue-600 text-white active:scale-95"
        onClick={() => { skip.current = true; p.setSpeed(info.prev.s); p.setEnthusiasm(info.prev.e); p.setDepth(info.prev.d); setInfo(null); }}>
        {p.ar ? 'تراجع' : 'Undo'}
      </button>
    </div>
  );
};
