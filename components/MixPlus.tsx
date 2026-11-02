import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getCustomMusicInfo, saveCustomMusic, clearCustomMusic, CustomMusicInfo } from '../services/customMusic';
import { VoiceSliderRow } from './VoicePanelPlus';
import { MUSIC_RECIPES, MUSIC_SHORT } from '../services/musicRecipes';
import { NATURE_SOUNDS, isNatureId } from '../services/natureSounds';

const TONE = {
  emerald: { on: 'bg-emerald-500/20 border-emerald-400 ring-1 ring-emerald-400/60', dk: 'text-emerald-200', lt: 'text-emerald-800' },
  cyan: { on: 'bg-cyan-500/20 border-cyan-400 ring-1 ring-cyan-400/60', dk: 'text-cyan-200', lt: 'text-cyan-800' },
  indigo: { on: 'bg-indigo-500/20 border-indigo-400 ring-1 ring-indigo-400/60', dk: 'text-indigo-200', lt: 'text-indigo-800' },
  purple: { on: 'bg-purple-500/20 border-purple-400 ring-1 ring-purple-400/60', dk: 'text-purple-200', lt: 'text-purple-800' }
};

export interface PackItem {
  id: string; on: boolean; set: (v: boolean) => void; icon: string; label: string;
  sub?: string; tone: keyof typeof TONE; ai?: boolean; title?: string;
}

/* شرائح 2×2 مدمجة بدل البطاقات الكبيرة؛ الحالة باللون ونقطة بدل كلمة «مفعّل» */
export const EffectsPackGrid = ({ items, isDarkMode }: { items: PackItem[]; isDarkMode: boolean }) => (
  <div className="grid grid-cols-2 gap-2 pt-1 select-none">
    {items.map((it) => {
      const tn = TONE[it.tone];
      return (
        <button
          key={it.id}
          type="button"
          role="switch"
          aria-checked={it.on}
          title={it.title}
          onClick={() => it.set(!it.on)}
          className={`relative min-h-[56px] px-2.5 py-2 rounded-xl border text-start flex items-center gap-1.5 transition-all active:scale-95 ${
            it.on ? `${tn.on} ${isDarkMode ? tn.dk : tn.lt}` : isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          <span className="text-lg shrink-0">{it.icon}</span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1 text-[13px] font-extrabold leading-tight">
              {it.label}
              {it.ai && <span className="text-[9px] font-black px-1 rounded bg-purple-500/30 border border-purple-400/40">AI</span>}
            </span>
            {it.sub && (
              <span className={`block text-[11px] leading-tight font-medium ${it.on ? 'opacity-90' : isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>{it.sub}</span>
            )}
          </span>
        </button>
      );
    })}
  </div>
);

/* مفتاح رئيسي للحزمة: يطفئ الكل ويعيد آخر اختيار عند التشغيل */
export const PackMasterSwitch = ({ flags, isDarkMode, ar }: { flags: { on: boolean; set: (v: boolean) => void }[]; isDarkMode: boolean; ar: boolean }) => {
  const saved = useRef<boolean[] | null>(null);
  const n = flags.filter((f) => f.on).length;
  const toggle = () => {
    if (n > 0) {
      saved.current = flags.map((f) => f.on);
      flags.forEach((f) => f.set(false));
    } else {
      const s = saved.current && saved.current.some(Boolean) ? saved.current : null;
      flags.forEach((f, i) => f.set(s ? s[i] : true));
    }
  };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={n > 0}
      onClick={toggle}
      title={ar ? 'تشغيل/إيقاف الحزمة كاملة' : 'Toggle the whole pack'}
      className="shrink-0 flex items-center gap-2 min-h-[40px] px-1 select-none"
    >
      <span className={`text-[11px] font-bold tabular-nums ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>{n}/{flags.length}</span>
      <span className={`relative w-11 h-6 rounded-full transition-colors ${n > 0 ? 'bg-indigo-600' : isDarkMode ? 'bg-slate-700' : 'bg-slate-300'}`}>
        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${n > 0 ? 'end-0.5' : 'start-0.5'}`} />
      </span>
    </button>
  );
};

/* ===== طيّ محتوى القسم مع سطر ملخص (الحالة محفوظة في المتصفح) ===== */
export const MixFold = ({ id, summary, ar, isDarkMode, hidden, children }: { id: string; summary: string; ar: boolean; isDarkMode: boolean; hidden?: boolean; children: React.ReactNode }) => {
  const key = `hfd_mix_fold_${id}`;
  const [open, setOpen] = useState<boolean>(() => { try { return localStorage.getItem(key) === '1'; } catch { return false; } });
  if (hidden) return null;
  const toggle = () => setOpen((o) => { const n = !o; try { localStorage.setItem(key, n ? '1' : '0'); } catch {} return n; });
  return (
    <div className="space-y-3">
      <button type="button" onClick={toggle} aria-expanded={open}
        className={`w-full min-h-[44px] rounded-xl border border-dashed px-3 flex items-center justify-between gap-2 text-xs font-bold ${isDarkMode ? 'border-slate-600 text-slate-300' : 'border-slate-300 text-slate-700'}`}>
        <span className="truncate">{summary}</span>
        <span className="shrink-0">{open ? (ar ? 'إخفاء ▴' : 'Hide ▴') : (ar ? 'خيارات ▾' : 'Options ▾')}</span>
      </button>
      {open && <div className="space-y-3">{children}</div>}
    </div>
  );
};

/* ===== قوالب مزج: تضبط الموسيقى والمؤثرات والحزمة معاً (قيم أولية قابلة للتعديل) ===== */
const MIX = [
  { id: 'doc', ar: '🎬 وثائقي هادئ', en: '🎬 Documentary', music: 'documentary', sfx: 0.4, pack: [1, 0, 1, 0] },
  { id: 'ads', ar: '📢 إعلان', en: '📢 Ad', music: 'promo', sfx: 0.8, pack: [1, 1, 0, 0] },
  { id: 'epic', ar: '🎭 ملحمي', en: '🎭 Epic', music: 'story', sfx: 0.65, pack: [0, 1, 1, 0] },
  { id: 'sacred', ar: '🕌 روحاني', en: '🕌 Spiritual', music: 'sacred', sfx: 0, pack: [0, 0, 1, 0] },
  { id: 'clean', ar: '⚪ نقي', en: '⚪ Clean', music: 'none', sfx: 0, pack: [1, 0, 0, 1] }
];
interface MixBarProps {
  music: string; musicOn: boolean; setMusicOn: (v: boolean) => void; setMusic: (v: any) => void;
  sfxOn: boolean; setSfxOn: (v: boolean) => void; sfxVol: number; setSfxVol: (v: number) => void;
  pack: { on: boolean; set: (v: boolean) => void }[]; ar: boolean; isDarkMode: boolean;
}
export const MixPresetsBar = (p: MixBarProps) => {
  const same = (m: (typeof MIX)[number]) =>
    (m.music === 'none' ? !p.musicOn : p.musicOn && p.music === m.music) &&
    (m.sfx === 0 ? !p.sfxOn : p.sfxOn && Math.abs(p.sfxVol - m.sfx) < 0.005) &&
    m.pack.every((v, i) => p.pack[i].on === !!v);
  const apply = (m: (typeof MIX)[number]) => {
    p.setMusicOn(m.music !== 'none');
    if (m.music !== 'none') p.setMusic(m.music);
    p.setSfxOn(m.sfx > 0);
    if (m.sfx > 0) p.setSfxVol(m.sfx);
    m.pack.forEach((v, i) => p.pack[i].set(!!v));
    try { navigator.vibrate?.(8); } catch {}
  };
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 select-none" style={{ scrollbarWidth: 'none' }}>
      {MIX.map((m) => (
        <button key={m.id} type="button" onClick={() => apply(m)}
          className={`shrink-0 min-h-[40px] px-3 rounded-full border text-xs font-bold transition-all active:scale-95 ${same(m) ? 'bg-blue-600 border-blue-400 text-white' : p.isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
          {p.ar ? m.ar : m.en}
        </button>
      ))}
    </div>
  );
};

/* ===== اختيار أسلوب الموسيقى: شرائح + بطاقة تفصيل بمعاينة واحدة ===== */
const MUSIC_STYLES = [
  { id: 'auto', icon: '✨', short: 'ذكية', title: 'موسيقى ذكية تتكيف تلقائياً مع طابع النص' },
  { id: 'story', icon: '🎬', short: 'سينمائية', title: 'موسيقى سينمائية ودرامية ملحمية' },
  { id: 'promo', icon: '⚡', short: 'إعلانية', title: 'موسيقى إعلانية وتحفيزية حماسية' },
  { id: 'documentary', icon: '🌿', short: 'وثائقية', title: 'موسيقى وثائقية وتأملية هادئة' },
  { id: 'sacred', icon: '🕌', short: 'روحانية', title: 'موسيقى روحانية هادئة (بلا إيقاع)' },
  ...MUSIC_RECIPES.map((r) => ({ id: r.id, icon: r.icon, short: r.short, title: r.title })),
  ...NATURE_SOUNDS.map((n) => ({ id: n.id, icon: n.icon, short: n.short, title: n.title })),
  { id: 'custom', icon: '📁', short: 'موسيقاي', title: 'ملف موسيقى من جهازك يُستعمل كخلفية (يُكرَّر تلقائياً بمدة الصوت)' }
];
export const MusicStylePicker = (p: {
  selected: string; onSelect: (id: string) => void; previewing: string | null; loading: string | null;
  detectedAuto: string | null; onPreview: (id: string, e: React.MouseEvent<HTMLButtonElement>) => void; ar: boolean; isDarkMode: boolean;
}) => {
  const [cm, setCm] = useState<CustomMusicInfo | null>(null);
  const [cmErr, setCmErr] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => { let on = true; getCustomMusicInfo().then((i) => { if (on) setCm(i); }); return () => { on = false; }; }, []);
  const pickFile = async (f?: File | null) => {
    if (!f) return;
    setCmErr('');
    try { setCm(await saveCustomMusic(f)); p.onSelect('custom'); } catch (e: any) { setCmErr(e?.message || 'تعذّر حفظ الملف'); }
  };
  const cur = MUSIC_STYLES.find((s) => s.id === p.selected) || MUSIC_STYLES[0];
  const playOf = (id: string) => (id === 'auto' ? p.previewing !== null && p.previewing === p.detectedAuto : p.previewing === id);
  const playingCur = playOf(cur.id);
  const loadingCur = p.loading === cur.id;
  const autoName = MUSIC_STYLES.find((s) => s.id === p.detectedAuto)?.short;
  return (
    <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/80 space-y-2 select-none">
      {(() => {
        const chip = (s: (typeof MUSIC_STYLES)[number]) => {
          const on = s.id === p.selected;
          return (
            <button key={s.id} type="button" aria-pressed={on} onClick={() => p.onSelect(s.id)}
              className={`min-h-[32px] px-1 rounded-full border text-[10.5px] font-bold flex items-center justify-center gap-0.5 min-w-0 transition-all active:scale-95 ${on ? 'bg-blue-600 border-blue-400 text-white' : p.isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
              <span>{s.icon}</span><span className="truncate">{s.short}</span>
              {playOf(s.id) && <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />}
            </button>
          );
        };
        return (
          <>
            <div className="grid grid-cols-3 gap-1">{MUSIC_STYLES.filter((s) => !isNatureId(s.id)).map(chip)}</div>
            <details open={isNatureId(p.selected)}>
              <summary className="cursor-pointer text-[11px] font-black opacity-80 py-1">{p.ar ? '🌿 أصوات طبيعية (كخلفية بدل الموسيقى)' : '🌿 Nature sounds (as background)'}</summary>
              <div className="grid grid-cols-3 gap-1">{MUSIC_STYLES.filter((s) => isNatureId(s.id)).map(chip)}</div>
            </details>
          </>
        );
      })()}
      <div className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${p.isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
        <div className="min-w-0">
          <div className="text-xs font-bold leading-tight">{cur.title}</div>
          {cur.id === 'custom' && (
            <div className="mt-1 flex items-center gap-1.5 flex-wrap">
              <button type="button" onClick={() => fileRef.current?.click()} className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-bold active:scale-95 ${p.isDarkMode ? 'bg-slate-800 border-slate-700 text-blue-300' : 'bg-white border-slate-200 text-blue-700'}`}>{cm ? '🔄 تغيير' : '📂 اختر ملفاً'}</button>
              {cm && <span className={`text-[11px] font-medium truncate max-w-[150px] ${p.isDarkMode ? 'text-slate-400' : 'text-slate-600'}`} dir="ltr">{cm.name} · {(cm.size / 1048576).toFixed(1)}MB</span>}
              {cm && <button type="button" aria-label="حذف الملف" onClick={async () => { await clearCustomMusic(); setCm(null); }} className="min-h-[32px] w-8 rounded-lg border border-rose-400/50 text-[12px] active:scale-95">🗑</button>}
              <input ref={fileRef} type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac" className="hidden" onChange={(e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ''; pickFile(f); }} />
              {cmErr && <div className="w-full text-[11px] font-bold text-rose-500">{cmErr}</div>}
            </div>
          )}
          {cur.id === 'auto' && autoName && (
            <div className={`text-[11px] font-medium ${p.isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>{p.ar ? `الأسلوب المقترح لنصك: ${autoName}` : autoName}</div>
          )}
        </div>
        <button type="button" disabled={loadingCur || (cur.id === 'custom' && !cm)} onClick={(e) => p.onPreview(cur.id, e)}
          className={`shrink-0 min-h-[44px] px-3 rounded-xl border text-xs font-bold active:scale-95 disabled:opacity-60 ${playingCur ? 'bg-rose-600 border-rose-500 text-white' : p.isDarkMode ? 'bg-slate-800 border-slate-700 text-blue-300' : 'bg-white border-slate-200 text-blue-700'}`}>
          {loadingCur ? '⏳' : playingCur ? (p.ar ? '■ إيقاف' : '■ Stop') : (p.ar ? '▶ عيّنة 15ث' : '▶ 15s')}
        </button>
      </div>
    </div>
  );
};

/* ===== مستوى المؤثرات بنمط لوحة الصوت (قيم جاهزة + ↺ + تكرار عند الإمساك) ===== */
export const SfxVolumeRow = ({ value, commit, isDarkMode, ar }: { value: number; commit: (v: number) => void; isDarkMode: boolean; ar: boolean }) => {
  const ref = useRef(value);
  ref.current = value;
  const onSet = useCallback<React.Dispatch<React.SetStateAction<number>>>(
    (a) => {
      const n = typeof a === 'function' ? (a as (p: number) => number)(ref.current) : a;
      ref.current = n;
      commit(n);
    },
    [commit]
  );
  return (
    <VoiceSliderRow value={value} onSet={onSet} min={0.25} max={1.5} sliderStep={0.05} btnStep={0.05}
      chips={[0.25, 0.5, 0.65, 1, 1.5]} defaultValue={1} color="indigo" fill="#a855f7"
      isDarkMode={isDarkMode} ar={ar} name={ar ? 'مستوى المؤثرات' : 'SFX level'} fmt={(v) => `${Math.round(v * 100)}%`} />
  );
};

/* ===== فئات المؤثرات: شريحة مقسومة (تفعيل | معاينة) + الكل/لا شيء ===== */
export interface MoodItem { key: string; emoji: string; title: string; active: boolean }
export const SfxMoodChips = (p: {
  moods: MoodItem[]; onToggle: (k: string) => void; onPreview: (k: string, e: React.MouseEvent<HTMLButtonElement>) => void;
  onSetAll: (on: boolean) => void; ar: boolean; isDarkMode: boolean;
}) => {
  const on = p.moods.filter((m) => m.active).length;
  const muted = p.isDarkMode ? 'text-slate-300' : 'text-slate-700';
  const mini = `min-h-[32px] px-2 text-[11px] font-bold ${p.isDarkMode ? 'text-purple-300' : 'text-purple-700'}`;
  return (
    <div className="space-y-2 select-none">
      <div className="flex items-center justify-between gap-2">
        <span className={`text-[11px] font-extrabold ${muted}`}>{p.ar ? `فئات المؤثرات: ${on}/${p.moods.length} مفعّلة` : `Categories: ${on}/${p.moods.length} on`}</span>
        <span className="flex items-center">
          <button type="button" className={mini} onClick={() => p.onSetAll(true)}>{p.ar ? 'الكل' : 'All'}</button>
          <button type="button" className={mini} onClick={() => p.onSetAll(false)}>{p.ar ? 'لا شيء' : 'None'}</button>
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1">
        {p.moods.map((m) => (
          <span key={m.key}
            className={`flex items-stretch rounded-xl border overflow-hidden min-w-0 ${m.active ? (p.isDarkMode ? 'bg-purple-950/70 border-purple-600 text-purple-100' : 'bg-purple-100 border-purple-300 text-purple-900') : (p.isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-400' : 'bg-white border-slate-300 text-slate-600')}`}>
            <button type="button" role="switch" aria-checked={m.active} onClick={() => p.onToggle(m.key)}
              className="min-h-[36px] px-1.5 text-[10.5px] leading-tight font-bold flex items-center gap-1 active:scale-95 flex-1 min-w-0 text-start">
              <span className="shrink-0">{m.emoji}</span><span className="min-w-0">{m.title}</span>{!m.active && <span className="text-[10px]">✕</span>}
            </button>
            <button type="button" aria-label={p.ar ? `معاينة ${m.title}` : `Preview ${m.title}`} onClick={(e) => p.onPreview(m.key, e)}
              className="w-8 shrink-0 flex items-center justify-center text-[11px] border-s border-current/30 active:scale-90">▶</button>
          </span>
        ))}
      </div>
    </div>
  );
};

/* عدّاد عربي صحيح للمؤثرات النشطة */
export const sfxCountAr = (n: number) => (n === 1 ? 'مؤثر واحد نشط' : n === 2 ? 'مؤثران نشطان' : n <= 10 ? `${n} مؤثرات نشطة` : `${n} مؤثراً نشطاً`);

/* ===== سطر ملخص الإعدادات قبل زر التوليد ===== */
export const MixSummary = (p: { persona: string; speed: number; musicOn: boolean; music: string; sfxOn: boolean; sfxVol: number; pack: number; ar: boolean; isDarkMode: boolean }) => {
  const P: Record<string, string> = { auto: 'آلي', man: 'رجل', woman: 'امرأة', child: 'طفل', cartoon: 'كرتون', clone: 'استنساخ' };
  const MU: Record<string, string> = { auto: 'ذكية', story: 'سينمائية', promo: 'إعلانية', documentary: 'وثائقية', sacred: 'روحانية', ...MUSIC_SHORT };
  const none = p.ar ? 'بلا' : 'None';
  const parts = [
    `🎙 ${p.ar ? (P[p.persona] ?? p.persona) : p.persona} · ${p.speed}x`,
    `🎵 ${p.musicOn ? (p.ar ? (MU[p.music] ?? p.music) : p.music) : none}`,
    `🔔 ${p.sfxOn ? `${Math.round(p.sfxVol * 100)}%` : none}`,
    `✨ ${p.pack}/4`
  ];
  return (
    <div className={`flex flex-wrap justify-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2 text-[12px] font-bold tabular-nums select-none ${p.isDarkMode ? 'bg-slate-900/70 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
      {parts.map((x, i) => <span key={i} className="whitespace-nowrap">{x}</span>)}
    </div>
  );
};


