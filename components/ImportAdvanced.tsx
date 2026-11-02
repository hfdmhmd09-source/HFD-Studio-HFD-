import React, { useState } from 'react';
import { ExportKind, ExportOpts, loadExportOpts, saveExportOpts } from '../services/srtService';
import { loadEngine, saveEngine, requestCancelTranslation } from '../services/transcriptTranslateService';
import { TrEngineChips } from './TrEngineChips';

const LN: Record<string, string> = { orig: 'الأصل', ar: 'العربية', fr: 'Français', en: 'English' };
const MORE = ['ar', 'fr', 'en'];
const FOLD_KEY = 'hfd_imp_adv';

/* خيارات متقدمة اختيارية (مطويّة افتراضياً): تنزيل بصيغ متعددة، ترجمة لغة ثانية دون إعادة الاستخراج، إعدادات الملف */
export const ImportAdvanced = ({ langs, onExport, onTranslateMore, moreStatus, isDarkMode, ar }: {
  langs: string[] | null; onExport: (kind: ExportKind, lang: string) => void; onTranslateMore: (lang: string) => void;
  moreStatus: string; isDarkMode: boolean; ar: boolean;
}) => {
  const [open, setOpen] = useState<boolean>(() => { try { return localStorage.getItem(FOLD_KEY) === '1'; } catch { return false; } });
  const [opts, setOpts] = useState<ExportOpts>(() => loadExportOpts());
  const [pick, setPick] = useState<string>('');
  const [engine, setEngine] = useState<'free' | 'ai'>(() => loadEngine());
  const upd = (p: Partial<ExportOpts>) => { const n = { ...opts, ...p }; setOpts(n); saveExportOpts(n); };
  const toggle = () => setOpen((o) => { const n = !o; try { localStorage.setItem(FOLD_KEY, n ? '1' : '0'); } catch {} return n; });
  const have = langs || [];
  const sel = have.includes(pick) ? pick : (have.find((l) => l !== 'orig') || 'orig');
  const busy = !!moreStatus;
  const chip = (on: boolean) => `min-h-[38px] px-3 rounded-full border text-xs font-bold transition-all active:scale-95 disabled:opacity-50 ${on ? 'bg-blue-600 border-blue-400 text-white' : isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`;
  const act = `min-h-[40px] px-3 rounded-xl border text-xs font-bold active:scale-95 disabled:opacity-40 ${isDarkMode ? 'bg-slate-900 border-blue-700 text-blue-300' : 'bg-white border-blue-300 text-blue-700'}`;
  const lbl = `text-[11px] font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`;
  return (
    <div className="space-y-3 select-none">
      <button type="button" onClick={toggle} aria-expanded={open}
        className={`w-full min-h-[44px] rounded-xl border border-dashed px-3 flex items-center justify-between gap-2 text-xs font-bold ${isDarkMode ? 'border-slate-600 text-slate-300' : 'border-slate-300 text-slate-700'}`}>
        <span>⚙️ {ar ? 'خيارات متقدمة (اختيارية)' : 'Advanced options (optional)'}</span>
        <span aria-hidden>{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className={`rounded-2xl border p-3 space-y-3 ${isDarkMode ? 'border-slate-800 bg-slate-950/40' : 'border-slate-200 bg-slate-50/60'}`}>
          <div className="space-y-1.5">
            <div className={lbl}>{ar ? 'إعدادات ملفات الترجمة:' : 'Subtitle file settings:'}</div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className={chip(opts.format === 'srt')} onClick={() => upd({ format: 'srt' })}>SRT</button>
              <button type="button" className={chip(opts.format === 'vtt')} onClick={() => upd({ format: 'vtt' })}>VTT</button>
              <button type="button" className={chip(opts.maxLine === 42)} onClick={() => upd({ maxLine: 42 })}>{ar ? 'سطر 42' : '42/line'}</button>
              <button type="button" className={chip(opts.maxLine === 32)} onClick={() => upd({ maxLine: 32 })}>{ar ? 'سطر 32 (جوال)' : '32/line'}</button>
              <button type="button" className={chip(opts.bom)} onClick={() => upd({ bom: !opts.bom })}>{opts.bom ? '✓ ' : ''}BOM</button>
            </div>
            <div className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>{ar ? 'تنطبق على التنزيل التلقائي وعلى الأزرار أدناه. BOM لمشغّلات قديمة تُشوّه العربية.' : 'Applies to auto download and the buttons below.'}</div>
          </div>

          <div className="space-y-1.5">
            <div className={lbl}>{ar ? 'محرّك الترجمة:' : 'Translation engine:'}</div>
            <TrEngineChips ar={ar} isDarkMode={isDarkMode} />
            <div className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>{ar ? 'Gemini يستهلك حصة المفتاح؛ المجاني بلا حصة وقد يكون أضعف في الأساليب الخطابية.' : 'Gemini uses your key quota; the free engine uses none but may be weaker on rhetorical styles.'}</div>
          </div>

          {langs && langs.length > 0 ? (
            <>
              <div className="space-y-1.5">
                <div className={lbl}>{ar ? 'تنزيل آخر استيراد بلغة:' : 'Download last import in:'}</div>
                <div className="flex flex-wrap gap-1.5">
                  {have.map((l) => <button key={l} type="button" className={chip(sel === l)} onClick={() => setPick(l)}>{LN[l] || l}</button>)}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className={act} onClick={() => onExport('srt', sel)}>⬇ SRT</button>
                  <button type="button" className={act} onClick={() => onExport('vtt', sel)}>⬇ VTT</button>
                  <button type="button" className={act} disabled={sel === 'orig'} onClick={() => onExport('bi', sel)}>⬇ {ar ? 'ثنائي اللغة' : 'Bilingual'}</button>
                  <button type="button" className={act} onClick={() => onExport('txt', sel)}>⬇ TXT</button>
                  <button type="button" className={act} onClick={() => onExport('txtt', sel)}>⬇ {ar ? 'نص بأزمنة' : 'Timed TXT'}</button>
                </div>
                <div className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>{ar ? 'الثنائي: الأصل فوق الترجمة؛ المحاذاة داخل كل 30 ثانية تقريبية.' : 'Bilingual: original above translation; alignment inside each 30s block is approximate.'}</div>
              </div>
              <div className="space-y-1.5">
                <div className={lbl}>{ar ? 'ترجم أيضاً إلى (دون إعادة الاستخراج):' : 'Also translate to (no re-extract):'}</div>
                <div className="flex flex-wrap gap-1.5">
                  {MORE.filter((l) => !have.includes(l)).map((l) => <button key={l} type="button" disabled={busy} className={chip(false)} onClick={() => onTranslateMore(l)}>＋ {LN[l]}</button>)}
                  {MORE.every((l) => have.includes(l)) && <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>{ar ? 'كل اللغات متاحة.' : 'All languages ready.'}</span>}
                </div>
                {busy && (
                  <div className="flex items-center gap-2">
                    <div className="text-[11px] font-bold text-blue-500 animate-pulse flex-1">{moreStatus}</div>
                    <button type="button" onClick={requestCancelTranslation} className="shrink-0 min-h-[36px] px-3 rounded-lg bg-rose-600 text-white text-xs font-bold active:scale-95">{ar ? '⏹ إيقاف' : '⏹ Stop'}</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>{ar ? 'بعد أول استيراد ناجح تظهر هنا خيارات التنزيل والترجمة الإضافية.' : 'After the first successful import, download and extra-translation options appear here.'}</div>
          )}
        </div>
      )}
    </div>
  );
};
