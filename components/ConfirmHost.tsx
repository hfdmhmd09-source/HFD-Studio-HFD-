import React, { useEffect, useState } from 'react';
import { setConfirmListener, type ConfirmReq } from '../services/confirmDialog';

// نافذة التأكيد العامة: تُركَّب مرة واحدة في App وتخدم كل askConfirm
export const ConfirmHost: React.FC<{ lang?: string }> = ({ lang = 'ar' }) => {
  const [queue, setQueue] = useState<ConfirmReq[]>([]);
  useEffect(() => setConfirmListener((r) => setQueue((q) => [...q, r])), []);
  const cur = queue[0];
  if (!cur) return null;
  const done = (v: boolean) => { cur.resolve(v); setQueue((q) => q.slice(1)); };
  const ar = lang === 'ar';
  return (
    <div className="fixed inset-0 z-[3000] bg-black/70 flex items-center justify-center p-4" onClick={() => done(false)}>
      <div
        dir={ar ? 'rtl' : 'ltr'}
        className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-5 text-slate-100 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-sm font-bold leading-relaxed whitespace-pre-line">{cur.msg}</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => done(true)} className="min-h-[44px] rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-bold active:scale-95">
            {cur.ok || (ar ? 'متابعة' : lang === 'fr' ? 'Continuer' : 'Continue')}
          </button>
          <button type="button" onClick={() => done(false)} className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-sm font-bold active:scale-95">
            {cur.cancel || (ar ? 'إلغاء' : 'Annuler')}
          </button>
        </div>
      </div>
    </div>
  );
};
