import React, { useEffect, useMemo, useState } from 'react';
import { Fold } from './Fold';
import { askConfirm } from '../services/confirmDialog';
import { QUICK_DURS, MAX_SCENES, evenDurations, fixedDurations, setDuration, splitAt, removeAt, addEnd, durationsOf } from '../services/sceneLayout';
import type { SceneItem } from '../services/sceneImageService';

/* تخطيط المشاهد يدوياً: المستخدم يحدد عدد المشاهد ومدة كل واحد، ومجموعها دائماً = مدة الصوت. */
interface Props {
  lang: string;
  isDarkMode: boolean;
  scenes: SceneItem[];
  total: number;        // مدة الصوت (ثوانٍ)
  estimated: boolean;   // المدة تقديرية (لا صوت بعد)
  locked: boolean;      // التخطيط اليدوي مفعّل (التوزيع التلقائي متوقف)
  onApply: (durs: number[]) => void;
  onUnlock: () => void;
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export const SceneLayoutPanel = ({ lang, isDarkMode, scenes, total, estimated, locked, onApply, onUnlock }: Props) => {
  const ar = lang === 'ar';
  const T = Math.max(1, Math.round(total || 0));
  const sig = scenes.map((s) => `${s.startSec}-${s.endSec}`).join(',') + '|' + T;
  const initial = () => (scenes.length ? durationsOf(scenes, T) : evenDurations(T, Math.max(1, Math.round(T / 5))));
  const [durs, setDurs] = useState<number[]>(initial);
  const [dirty, setDirty] = useState(false);
  const [sel, setSel] = useState(0);
  const [evenN, setEvenN] = useState(() => Math.max(1, scenes.length || Math.round(T / 5)));
  const [fixedD, setFixedD] = useState(5);

  // يتبع المشاهد الفعلية ما دام المستخدم لم يبدأ التعديل
  useEffect(() => { if (!dirty) setDurs(initial()); /* eslint-disable-next-line */ }, [sig, dirty]);
  useEffect(() => { if (sel >= durs.length) setSel(Math.max(0, durs.length - 1)); }, [durs.length, sel]);

  const edit = (next: number[]) => { setDurs(next); setDirty(true); };
  const starts = useMemo(() => { let t = 0; return durs.map((d) => { const s = t; t += d; return s; }); }, [durs]);
  const dropped = Math.max(0, scenes.slice(durs.length).filter((s) => !!s.imageUrl).length);

  const apply = async () => {
    if (dropped > 0) {
      const ok = await askConfirm(ar ? `سيُحذف ${dropped} مشهد فيها صور لأن العدد الجديد أقل. متابعة؟` : `${dropped} scene(s) with images will be removed. Continue?`);
      if (!ok) return;
    }
    onApply(durs);
    setDirty(false);
  };

  const dk = isDarkMode;
  const box = dk ? 'bg-slate-950/60 border-slate-700' : 'bg-white border-slate-200';
  const btn = `h-8 min-w-[32px] px-1 rounded-lg border text-sm font-black active:scale-95 ${dk ? 'bg-slate-800 border-slate-600 text-slate-100' : 'bg-slate-100 border-slate-300 text-slate-800'}`;
  const chip = (on: boolean) => `h-8 px-2.5 rounded-lg border text-xs font-extrabold active:scale-95 ${on ? 'bg-purple-600 border-purple-600 text-white' : (dk ? 'bg-slate-800 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-700')}`;
  const colors = ['bg-purple-500', 'bg-sky-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-indigo-500'];
  const summary = `${scenes.length || durs.length} · ${T}s${locked ? ' 🔒' : ''}`;

  return (
    <Fold icon="🎞" isDarkMode={isDarkMode} title={ar ? 'تخطيط يدوي' : 'Manual layout'} summary={summary}>
      <div className="space-y-2 text-xs">
        <div className={`rounded-xl border p-2 ${box}`}>
          <div className="font-bold leading-snug">
            {ar ? 'مدة الصوت' : 'Audio length'}: {mmss(T)} ({T} {ar ? 'ث' : 's'}){estimated ? (ar ? ' · تقديرية' : ' · estimated') : ''}
          </div>
          <div className="opacity-70 leading-snug mt-0.5">
            {locked
              ? (ar ? '🔒 التخطيط اليدوي مفعّل: لا يعيد التطبيق توزيع المشاهد تلقائياً.' : '🔒 Manual layout is on: no automatic re-split.')
              : (ar ? 'التطبيق يوزّع المشاهد تلقائياً. عند «تطبيق» ينتقل لتخطيطك.' : 'Scenes are split automatically. “Apply” switches to your layout.')}
          </div>
        </div>

        <div className={`rounded-xl border p-2 space-y-2 ${box}`}>
          <div className="font-extrabold">{ar ? 'توزيع سريع' : 'Quick split'}</div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold shrink-0">{ar ? 'عدد متساوٍ' : 'Equal count'}</span>
            <button type="button" className={btn} onClick={() => setEvenN((n) => Math.max(1, n - 1))}>−</button>
            <span className="w-7 text-center font-black">{evenN}</span>
            <button type="button" className={btn} onClick={() => setEvenN((n) => Math.min(Math.min(MAX_SCENES, T), n + 1))}>+</button>
            <button type="button" className={chip(false)} onClick={() => edit(evenDurations(T, evenN))}>{ar ? 'وزّع' : 'Split'}</button>
          </div>
          <div className="font-bold">{ar ? 'مدة ثابتة' : 'Fixed length'}</div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {QUICK_DURS.map((q) => (
              <button key={q} type="button" className={chip(fixedD === q)} onClick={() => setFixedD(q)}>{q}{ar ? 'ث' : 's'}</button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button type="button" className={btn} onClick={() => setFixedD((n) => Math.max(1, n - 1))}>−</button>
            <span className="w-9 text-center font-black">{fixedD}{ar ? 'ث' : 's'}</span>
            <button type="button" className={btn} onClick={() => setFixedD((n) => Math.min(T, n + 1))}>+</button>
            <button type="button" className={chip(false)} onClick={() => edit(fixedDurations(T, fixedD))}>{ar ? 'وزّع' : 'Split'}</button>
            <span className="opacity-70">≈ {fixedDurations(T, fixedD).length} {ar ? 'مشهد' : 'scenes'}</span>
          </div>
        </div>

        <div className={`rounded-xl border p-2 space-y-2 ${box}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold">{ar ? 'تحرير يدوي' : 'Manual edit'} ({durs.length})</span>
            <button type="button" className={chip(false)} onClick={() => { const n = addEnd(durs); if (n !== durs) { edit(n); setSel(n.length - 1); } }}>{ar ? '+ مشهد' : '+ Scene'}</button>
          </div>
          <div dir="ltr" className="flex h-3 w-full overflow-hidden rounded-full">
            {durs.map((d, i) => (
              <div key={i} style={{ flex: d }} className={`${colors[i % colors.length]} ${i === sel ? 'opacity-100' : 'opacity-50'}`} />
            ))}
          </div>
          <div className="space-y-1.5">
            {durs.map((d, i) => (
              <div key={i} className={`rounded-lg border px-1.5 py-1 ${i === sel ? 'border-purple-500' : (dk ? 'border-slate-700' : 'border-slate-200')}`}>
                <div className="flex items-center gap-1 min-w-0">
                  <button type="button" onClick={() => setSel(i)} className="flex flex-col justify-center items-start min-w-[30px] flex-1 text-start h-9 leading-tight">
                    <span className="font-black">{i + 1}</span>
                    <span dir="ltr" className="text-[10px] opacity-70">{mmss(starts[i])}</span>
                  </button>
                  <button type="button" className={btn} aria-label="−" onClick={() => edit(setDuration(durs, i, d - 1, T))}>−</button>
                  <span className="w-8 text-center font-black shrink-0">{d}{ar ? 'ث' : 's'}</span>
                  <button type="button" className={btn} aria-label="+" onClick={() => edit(setDuration(durs, i, d + 1, T))}>+</button>
                  <button type="button" className={btn} aria-label={ar ? 'تقسيم' : 'Split'} disabled={d < 2} onClick={() => edit(splitAt(durs, i))}>✂</button>
                  <button type="button" className={btn} aria-label={ar ? 'حذف' : 'Delete'} disabled={durs.length < 2} onClick={() => edit(removeAt(durs, i))}>🗑</button>
                </div>
                {i === sel && (
                  <div className="flex items-center gap-1 pt-1 flex-wrap">
                    {QUICK_DURS.map((q) => (
                      <button key={q} type="button" className={chip(d === q)} onClick={() => edit(setDuration(durs, i, q, T))}>{q}{ar ? 'ث' : 's'}</button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="opacity-70 leading-snug">{ar ? `المجموع ${durs.reduce((a, b) => a + b, 0)} من ${T} ث ✓ (الفرق يُوزَّع على المشاهد المجاورة)` : `Total ${durs.reduce((a, b) => a + b, 0)} of ${T}s ✓`}</div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" onClick={apply} className="flex-1 min-w-[120px] h-10 rounded-xl bg-emerald-600 text-white text-xs font-extrabold active:scale-95">
            {ar ? '✅ تطبيق التخطيط' : '✅ Apply layout'}{dirty ? ' •' : ''}
          </button>
          {locked && (
            <button type="button" onClick={onUnlock} className={`h-10 px-3 rounded-xl border text-xs font-extrabold active:scale-95 ${dk ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'}`}>
              {ar ? '↩ تلقائي' : '↩ Auto'}
            </button>
          )}
        </div>
      </div>
    </Fold>
  );
};
