import React from 'react';
import { useStep, toggleStep } from '../services/steps';

/* بطاقة خطوة قابلة للطي: رأس بأيقونة وعنوان وسطر ملخص؛ المحتوى يبقى مركّباً (يُخفى فقط) فلا تضيع الحالة */
interface Props { id: string; icon: string; title: string; summary?: string; anchor?: string; isDarkMode: boolean; children?: React.ReactNode }

export const StepCard = ({ id, icon, title, summary, anchor, isDarkMode, children }: Props) => {
  const open = useStep() === id;
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={() => toggleStep(id)}
        className={`w-full min-h-[38px] rounded-xl border px-2 flex items-center gap-2 active:scale-[0.99] ${open
          ? (isDarkMode ? 'bg-slate-800 border-slate-600 text-slate-100' : 'bg-slate-100 border-slate-300 text-slate-900')
          : (isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800')}`}>
        <span className="text-base shrink-0">{icon}</span>
        <span id={anchor} className="text-sm font-extrabold whitespace-nowrap scroll-mt-2">{title}</span>
        <span dir="auto" className="flex-1 min-w-0 truncate text-[10px] opacity-70 text-start">{summary || ''}</span>
        <span className="text-[11px] shrink-0 opacity-80">{open ? '▲' : '▼'}</span>
      </button>
      <div className={open ? `space-y-3.5 mt-2 rounded-2xl border p-2 ${isDarkMode ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}` : 'hidden'}>{children}</div>
    </div>
  );
};
