import React from 'react';

const KEY = 'hfd_import_lang';
export const loadImportLang = (): string => {
  try { const v = localStorage.getItem(KEY); return v === 'ar' || v === 'fr' || v === 'en' ? v : 'auto'; } catch { return 'auto'; }
};
export const saveImportLang = (v: string) => { try { localStorage.setItem(KEY, v); } catch {} };

const OPTS: { id: string; flag: string; label: string; labelEn: string }[] = [
  { id: 'auto', flag: '⚡', label: 'الأصل', labelEn: 'Original' },
  { id: 'ar', flag: '🇸🇦', label: 'العربية', labelEn: 'العربية' },
  { id: 'fr', flag: '🇫🇷', label: 'Français', labelEn: 'Français' },
  { id: 'en', flag: '🇬🇧', label: 'English', labelEn: 'English' }
];

/* اختيار لغة النص المستخرج؛ غير «الأصل» يعني استخراج ثم ترجمة تلقائية (مجانية أولاً) */
export const ImportLangPicker = ({ value, onChange, disabled, isDarkMode, ar }: { value: string; onChange: (v: string) => void; disabled?: boolean; isDarkMode: boolean; ar: boolean }) => (
  <div className="space-y-1.5 select-none">
    <div className={`text-[11px] font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>{ar ? 'لغة النص المستخرج:' : 'Output language:'}</div>
    <div className="grid grid-cols-4 gap-1.5">
      {OPTS.map((o) => (
        <button key={o.id} type="button" disabled={disabled} aria-pressed={value === o.id} onClick={() => onChange(o.id)}
          className={`min-h-[52px] px-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-all active:scale-95 disabled:opacity-50 ${value === o.id ? 'bg-blue-600 border-blue-400 text-white' : isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
          <span className="text-base leading-none">{o.flag}</span>
          <span className="leading-tight">{ar ? o.label : o.labelEn}</span>
        </button>
      ))}
    </div>
    {value !== 'auto' && (
      <div className={`text-[11px] leading-snug font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
        {ar ? 'يُستخرج النص ثم يُترجم عبر خادم مجاني أولاً (بلا حصة)، ويُستعان بـ Gemini فقط عند تعذّره. يُحفظ الأصل في النسخ الاحتياطية.' : 'Text is extracted, then translated via a free server first (no quota); Gemini is used only if it fails. The original is saved to backups.'}
      </div>
    )}
  </div>
);

const SRT_KEY = 'hfd_import_srt';
export const loadAutoSrt = (): boolean => { try { return localStorage.getItem(SRT_KEY) === '1'; } catch { return false; } };
export const saveAutoSrt = (v: boolean) => { try { localStorage.setItem(SRT_KEY, v ? '1' : '0'); } catch {} };

/* ملف SRT: تنزيل تلقائي بعد الانتهاء + زر لآخر استيراد */
export const SrtControls = ({ auto, onAuto, srtReady, onDownload, disabled, isDarkMode, ar }: { auto: boolean; onAuto: (v: boolean) => void; srtReady: boolean; onDownload: () => void; disabled?: boolean; isDarkMode: boolean; ar: boolean }) => (
  <div className="space-y-1.5 select-none">
    <div className="flex flex-wrap gap-1.5">
      <button type="button" role="switch" aria-checked={auto} disabled={disabled} onClick={() => onAuto(!auto)}
        className={`min-h-[40px] px-3 rounded-full border text-xs font-bold transition-all active:scale-95 disabled:opacity-50 ${auto ? 'bg-emerald-600 border-emerald-400 text-white' : isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
        🎬 {ar ? (auto ? 'SRT تلقائي: مفعّل' : 'SRT تلقائي: متوقف') : (auto ? 'Auto SRT: on' : 'Auto SRT: off')}
      </button>
      {srtReady && (
        <button type="button" onClick={onDownload}
          className={`min-h-[40px] px-3 rounded-full border text-xs font-bold active:scale-95 ${isDarkMode ? 'bg-slate-900 border-blue-700 text-blue-300' : 'bg-white border-blue-300 text-blue-700'}`}>
          ⬇ {ar ? 'تنزيل SRT لآخر استيراد' : 'Download last SRT'}
        </button>
      )}
    </div>
    {auto && (
      <div className={`text-[11px] leading-snug font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
        {ar ? 'يُنزَّل ملف ترجمة .srt بنفس لغة النص بعد الانتهاء. الأزمنة دقيقة عند حدود كل 30 ثانية وتقريبية بينها.' : 'An .srt file in the output language is saved when done. Timing is exact at each 30s boundary and approximate within.'}
      </div>
    )}
  </div>
);

