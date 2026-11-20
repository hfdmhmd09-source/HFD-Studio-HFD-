// HFD Studio - شريط حالة وتحكم موحّد لألبوم المشاهد (بديل البطاقات والأزرار المكررة والشريط العائم)
import React, { useEffect, useState } from 'react';

export interface AlbumStatusBarProps {
  completed: number;
  total: number;
  running: boolean;
  paused: boolean;
  statusText?: string;
  durationText: string;
  perScene: number;
  source: 'audio' | 'text_estimate' | 'srt' | string;
  onPauseResume: () => void;
  onStop: () => void;
  onGenerateMissing: () => void;
  onClear: () => void;
  onSave: () => void;
  onRestore: () => void;
  onDiag: () => void;
  lang?: string;
}

export const AlbumStatusBar: React.FC<AlbumStatusBarProps> = ({
  completed, total, running, paused, statusText, durationText, perScene, source,
  onPauseResume, onStop, onGenerateMissing, onClear, onSave, onRestore, onDiag, lang = 'ar'
}) => {
  const ar = lang === 'ar';
  const [menu, setMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!confirm) return;
    const t = setTimeout(() => setConfirm(false), 4000);
    return () => clearTimeout(t);
  }, [confirm]);

  const missing = total > 0 && completed < total;
  const idleIncomplete = missing && !running && !paused;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const label = statusText || (running ? (ar ? 'جارٍ التوليد…' : 'Generating…') : paused ? (ar ? 'متوقف مؤقتاً' : 'Paused') : idleIncomplete ? (ar ? 'توجد مشاهد ناقصة' : 'Some scenes are missing') : (ar ? 'اكتمل' : 'Done'));
  const badge = source === 'audio' ? (ar ? '✓ صوت فعلي' : '✓ Real audio') : source === 'text_estimate' ? (ar ? 'مدة تقديرية' : 'Estimated') : (ar ? '✓ SRT' : '✓ SRT');
  const badgeCls = source === 'text_estimate' ? 'bg-amber-500/15 text-amber-500 border-amber-500/30' : 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30';

  const close = () => setMenu(false);
  const item = 'w-full text-start px-3 py-2.5 text-xs font-bold flex items-center gap-2 active:bg-slate-200 dark:active:bg-slate-800';

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 p-2.5 space-y-2" dir={ar ? 'rtl' : 'ltr'}>
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
        <span className="font-mono text-purple-600 dark:text-purple-400 shrink-0">⏱ {durationText}</span>
        <span className="truncate text-slate-600 dark:text-slate-300">{ar ? `🖼 المشاهد: ${total} · كل ~${perScene} ث` : `🖼 ${total} scenes · ~${perScene}s each`}</span>
        <span className={`shrink-0 px-2 py-0.5 rounded-full border text-[10px] ${badgeCls}`}>{badge}</span>
      </div>

      {(missing || running) && (
        <div className="space-y-1">
          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div className="h-full rounded-full bg-purple-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-mono font-bold text-purple-600 dark:text-purple-300 shrink-0" dir="ltr">{completed}/{total}</span>
            <span className="truncate text-slate-500 dark:text-slate-400">{label}</span>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        {(running || paused || idleIncomplete) && (
          <button
            type="button"
            onClick={idleIncomplete ? onGenerateMissing : onPauseResume}
            className={`flex-1 min-w-0 h-10 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-1.5 active:scale-95 transition-all ${
              running ? 'bg-amber-500 hover:bg-amber-600' : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            <span>{running ? '⏸' : '▶'}</span>
            <span className="truncate">
              {running ? (ar ? 'مؤقت' : 'Pause') : paused ? (ar ? 'متابعة' : 'Resume') : (ar ? 'توليد المفقود' : 'Generate missing')}
            </span>
          </button>
        )}
        {(running || paused) && (
          <button type="button" onClick={onStop} aria-label={ar ? 'إيقاف' : 'Stop'} title={ar ? 'إيقاف' : 'Stop'}
            className="shrink-0 w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 text-rose-500 text-base active:scale-95">■</button>
        )}
        <div className="relative shrink-0 ms-auto">
          <button type="button" onClick={() => setMenu((v) => !v)} aria-label={ar ? 'المزيد' : 'More'}
            className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-lg font-black active:scale-95">⋯</button>
          {menu && (
            <>
              <div className="fixed inset-0 z-30" onClick={close} />
              <div className="absolute end-0 top-full mt-1 z-40 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden text-slate-800 dark:text-slate-100">
                <button type="button" className={item} onClick={() => { close(); onSave(); }}>💾 {ar ? 'حفظ نسخة' : 'Save snapshot'}</button>
                <button type="button" className={item} onClick={() => { close(); onRestore(); }}>↩ {ar ? 'استرجاع نسخة' : 'Restore'}</button>
                <button type="button" className={item} onClick={() => { close(); onDiag(); }}>📋 {ar ? 'سجل التشخيص' : 'Diagnostics'}</button>
                <button
                  type="button"
                  className={`${item} ${confirm ? 'bg-rose-600 text-white' : 'text-rose-500'}`}
                  onClick={() => { if (!confirm) setConfirm(true); else { setConfirm(false); close(); onClear(); } }}
                >
                  🗑 {confirm ? (ar ? 'اضغط للتأكيد' : 'Tap to confirm') : (ar ? 'مسح الألبوم' : 'Clear album')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
