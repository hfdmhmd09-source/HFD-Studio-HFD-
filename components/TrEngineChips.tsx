import React, { useEffect, useState } from 'react';
import { TrEngine, loadTrEngine, saveTrEngine } from '../services/transcriptTranslateService';

// اختيار محرك الترجمة (مشترك بين كل أماكن الترجمة؛ يُحفظ في المتصفح) — أربعة أعمدة متساوية تتسع للشاشة
const LIST: { id: TrEngine; ico: string; ar: string; en: string; tipAr: string; tipEn: string }[] = [
  { id: 'auto', ico: '🔁', ar: 'تلقائي', en: 'Auto', tipAr: 'Google المجاني ثم Gemini احتياطاً (اللهجات: Pollinations ثم Gemini)', tipEn: 'Free Google, then Gemini (dialects: Pollinations, then Gemini)' },
  { id: 'google', ico: '🌐', ar: 'Google', en: 'Google', tipAr: 'Google المجاني فقط (فصحى/فرنسية/إنجليزية؛ بلا لهجات)', tipEn: 'Free Google only (no dialects)' },
  { id: 'poll', ico: '🌸', ar: 'Poll', en: 'Poll', tipAr: 'Pollinations المجاني (يدعم اللهجات) بلا Gemini', tipEn: 'Free Pollinations (dialects) — no Gemini' },
  { id: 'gemini', ico: '✨', ar: 'Gemini', en: 'Gemini', tipAr: 'Gemini فقط (يستهلك الحصة)', tipEn: 'Gemini only (uses quota)' }
];

export const TrEngineChips = ({ ar, isDarkMode }: { ar: boolean; isDarkMode: boolean }) => {
  const [v, setV] = useState<TrEngine>(() => loadTrEngine());
  useEffect(() => {
    const h = () => setV(loadTrEngine());
    window.addEventListener('hfd_tr_engine', h);
    return () => window.removeEventListener('hfd_tr_engine', h);
  }, []);
  return (
    <div role="group" aria-label={ar ? 'محرك الترجمة' : 'Translation engine'} className={`grid grid-cols-4 gap-0.5 p-0.5 rounded-lg border w-full ${isDarkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}>
      {LIST.map((e) => (
        <button
          key={e.id}
          type="button"
          title={ar ? e.tipAr : e.tipEn}
          onClick={() => { setV(e.id); saveTrEngine(e.id); }}
          className={`min-w-0 px-0.5 py-1 rounded-md text-[10px] font-black text-center truncate active:scale-95 ${v === e.id ? 'bg-emerald-600 text-white' : (isDarkMode ? 'text-slate-300' : 'text-slate-600')}`}
        >
          {e.ico} {ar ? e.ar : e.en}
        </button>
      ))}
    </div>
  );
};
