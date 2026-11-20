import React, { useState } from 'react';

/* سطر مطوي مستقل (لا يطوي غيره): المحتوى يبقى مركّباً فلا يتوقف الصوت عند الطي */
interface Props { icon: string; title: string; summary?: string; isDarkMode: boolean; children?: React.ReactNode }

export const Fold = ({ icon, title, summary, isDarkMode, children }: Props) => {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className={`w-full min-h-[34px] rounded-xl border px-2 flex items-center gap-2 active:scale-[0.99] ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800'}`}>
        <span className="text-sm shrink-0">{icon}</span>
        <span className="text-xs font-extrabold whitespace-nowrap">{title}</span>
        <span dir="ltr" className="flex-1 min-w-0 truncate text-[10px] opacity-70 text-start">{summary || ''}</span>
        <span className="text-[11px] shrink-0 opacity-80">{open ? '▲' : '▼'}</span>
      </button>
      <div className={open ? 'pt-2' : 'hidden'}>{children}</div>
    </div>
  );
};
