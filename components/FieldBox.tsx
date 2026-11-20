import React, { useState } from 'react';

/* غلاف لأي صندوق كتابة: أزرار نسخ 📋 ومسح ✕ خارج الصندوق (فوقه).
   grid: داخل شبكة من 6 أعمدة بعد زر التفعيل مباشرة (خليتان) ثم الصندوق بصف كامل.
   بدونها: سطر فوق الصندوق فيه العنوان label ومعلومة hint (اختيارية) والأزرار الصغيرة. */
interface Props { value: string; onClear: () => void; ar: boolean; isDarkMode: boolean; grid?: boolean; inline?: boolean; multi?: boolean; label?: string; hint?: string; className?: string; children: React.ReactNode }

export const FieldBox = ({ value, onClear, ar, isDarkMode, grid, inline, label, hint, className = '', children }: Props) => {
  const [ok, setOk] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 1200); } catch { /* تجاهل */ }
  };
  const b = `rounded-md border leading-none flex items-center justify-center active:scale-90 disabled:opacity-30 ${isDarkMode ? 'bg-slate-800/90 border-slate-700 text-slate-200' : 'bg-slate-200/90 border-slate-300 text-slate-700'}`;
  const btns = (cls: string) => (
    <>
      <button type="button" disabled={!value} aria-label={ar ? 'نسخ' : 'Copy'} onClick={copy} className={`${b} ${cls}`}>{ok ? '✓' : '📋'}</button>
      <button type="button" disabled={!value} aria-label={ar ? 'مسح' : 'Clear'} onClick={onClear} className={`${b} ${cls}`}>✕</button>
    </>
  );
  if (inline) return (<div className={`flex items-stretch gap-1 min-w-0 ${className}`}><div className="flex-1 min-w-0">{children}</div>{btns('w-9 min-h-[34px] text-[12px] shrink-0')}</div>);
  if (grid) return (<>{btns('col-span-1 min-h-[34px] text-[12px]')}<div className={`col-span-6 min-w-0 ${className}`}>{children}</div></>);
  return (
    <div className={`min-w-0 ${className}`}>
      <div className="flex items-center gap-1 mb-0.5">
        <div className="flex-1 min-w-0 text-[10px] leading-tight">
          {label && <span className="font-black opacity-80">{label}</span>}
          {hint && <span className="opacity-60">{label ? ' · ' : ''}{hint}</span>}
        </div>
        {btns('w-7 h-6 text-[10px]')}
      </div>
      {children}
    </div>
  );
};
