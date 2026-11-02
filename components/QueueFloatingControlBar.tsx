import React, { useState, useEffect } from 'react';
import { Pause, Play, Square, Trash2 } from 'lucide-react';

interface QueueFloatingControlBarProps {
  completedCount: number;
  totalScenes: number;
  status: 'idle' | 'running' | 'paused' | 'stopped' | 'incomplete';
  statusText?: string;
  onPauseResume: () => void;
  onStop: () => void;
  onClear: () => void;
  lang?: string;
}

export const QueueFloatingControlBar: React.FC<QueueFloatingControlBarProps> = ({
  completedCount,
  totalScenes,
  status,
  statusText,
  onPauseResume,
  onStop,
  onClear,
  lang = 'ar',
}) => {
  const [confirmClear, setConfirmClear] = useState<boolean>(false);

  useEffect(() => {
    if (confirmClear) {
      const timer = setTimeout(() => {
        setConfirmClear(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [confirmClear]);

  const handleClearClick = () => {
    if (!confirmClear) {
      setConfirmClear(true);
    } else {
      setConfirmClear(false);
      onClear();
    }
  };

  const getStatusLabel = () => {
    if (statusText) return statusText;
    switch (status) {
      case 'running':
        return lang === 'ar' ? 'جارٍ التوليد...' : 'Generating...';
      case 'paused':
        return lang === 'ar' ? 'متوقف مؤقتاً' : 'Paused';
      case 'stopped':
        return lang === 'ar' ? 'متوقف' : 'Stopped';
      case 'incomplete':
        return lang === 'ar' ? 'طابور غير مكتمل' : 'Incomplete Queue';
      default:
        return '';
    }
  };

  const isPaused = status === 'paused';

  return (
    <aside
      aria-label={lang === 'ar' ? 'شريط التحكم في طابور التوليد' : 'Queue Control Floating Bar'}
      style={{
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 8px)',
      }}
      className="fixed bottom-0 inset-x-0 z-50 pointer-events-none flex justify-center px-3"
    >
      <div
        className="pointer-events-auto w-full max-w-md rounded-2xl border p-2.5 shadow-2xl backdrop-blur-xl transition-all animate-in fade-in slide-in-from-bottom-3 space-y-1.5 border-purple-500/30 bg-slate-900/95 text-white"
        style={{
          boxShadow: '0 10px 30px -5px rgba(0, 0, 0, 0.7), 0 0 20px rgba(168, 85, 247, 0.25)',
        }}
      >
        {/* Status text header */}
        <div className="flex items-center justify-between px-1 text-[11px] leading-tight font-medium text-slate-300">
          <div className="flex items-center gap-1.5 truncate">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                status === 'running'
                  ? 'bg-purple-400 animate-ping'
                  : status === 'paused'
                  ? 'bg-amber-400'
                  : 'bg-slate-400'
              }`}
            />
            <span className="font-bold text-purple-300 font-mono">
              {lang === 'ar'
                ? `مشهد ${completedCount}/${totalScenes}`
                : `Scene ${completedCount}/${totalScenes}`}
            </span>
            <span className="text-slate-400">—</span>
            <span className="truncate text-slate-200">{getStatusLabel()}</span>
          </div>

          {status === 'paused' && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
              {lang === 'ar' ? 'مؤقت' : 'Paused'}
            </span>
          )}
          {status === 'stopped' && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-700 text-slate-300 border border-slate-600 shrink-0">
              {lang === 'ar' ? 'متوقف' : 'Stopped'}
            </span>
          )}
        </div>

        {/* 3 Buttons in a single row: [⏸ مؤقت / ▶ متابعة], [⏹ إيقاف], [🗑️ مسح] */}
        <div className="grid grid-cols-3 gap-2 select-none">
          {/* Button 1: Pause / Resume */}
          <button
            type="button"
            onClick={onPauseResume}
            className={`h-11 rounded-xl text-[13px] font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap overflow-hidden text-ellipsis shadow-sm px-1.5 ${
              isPaused || status === 'stopped' || status === 'incomplete'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-500/25 ring-1 ring-emerald-400/50'
                : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white shadow-amber-500/25 ring-1 ring-amber-400/50'
            }`}
          >
            {isPaused || status === 'stopped' || status === 'incomplete' ? (
              <>
                <Play className="w-3.5 h-3.5 fill-white shrink-0" />
                <span className="truncate">{lang === 'ar' ? 'متابعة' : 'Resume'}</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 fill-white shrink-0" />
                <span className="truncate">{lang === 'ar' ? 'مؤقت' : 'Pause'}</span>
              </>
            )}
          </button>

          {/* Button 2: Stop */}
          <button
            type="button"
            onClick={onStop}
            className="h-11 rounded-xl text-[13px] font-bold bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 hover:border-slate-600 flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap overflow-hidden text-ellipsis shadow-sm px-1.5"
          >
            <Square className="w-3.5 h-3.5 fill-current text-rose-400 shrink-0" />
            <span className="truncate">{lang === 'ar' ? 'إيقاف' : 'Stop'}</span>
          </button>

          {/* Button 3: Cancel and Clear with 2-click inline confirmation */}
          <button
            type="button"
            onClick={handleClearClick}
            className={`h-11 rounded-xl text-[13px] font-bold border flex items-center justify-center gap-1.5 transition-all active:scale-95 whitespace-nowrap overflow-hidden text-ellipsis shadow-sm px-1.5 ${
              confirmClear
                ? 'bg-rose-600 text-white border-rose-400 ring-2 ring-rose-400 animate-pulse'
                : 'bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border-rose-500/40 hover:border-rose-500'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span className="truncate">
              {confirmClear
                ? (lang === 'ar' ? 'اضغط للتأكيد' : 'Confirm')
                : (lang === 'ar' ? 'مسح' : 'Clear')}
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
};
