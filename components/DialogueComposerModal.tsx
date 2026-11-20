import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, X, Wand2, Zap, Square } from 'lucide-react';
import { androidVoiceEngine } from '../services/androidVoiceEngine';
import { translations, Language } from '../services/translations';
import { DIALOGUE_LANGS } from '../services/dialogueLangs';
import { DIALOGUE_PRESETS } from '../services/dialoguePresets';
import { saveText, updateText } from '../services/textBackupStore';
import { ToolbarRow, WalletPanel, ResultPanel, readDraft, saveDraft, DLG_ENGINES, DLG_LENS, readDlgEngine, saveDlgEngine, readDlgLen, saveDlgLen, DlgEngine, DlgResult } from './DialogueExtras';
import { useAwake } from '../services/keepAwake';

interface DialogueComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertScript: (script: string) => void;
  defaultDialect?: string;
  isDarkMode?: boolean;
  lang?: Language;
}

export const DialogueComposerModal: React.FC<DialogueComposerModalProps> = ({
  isOpen,
  onClose,
  onInsertScript,
  defaultDialect = 'ar_standard',
  isDarkMode = false,
  lang = 'ar'
}) => {
  const [idea, setIdea] = useState<string>(() => readDraft().idea);
  const [dialect, setDialect] = useState<string>(() => {
    const d = readDraft().dialect;
    return d && DIALOGUE_LANGS.some((l) => l.id === d) ? d : defaultDialect;
  });
  const [showAllPresets, setShowAllPresets] = useState<boolean>(false);
  const [view, setView] = useState<'main' | 'wallet'>('main');
  const [rev, setRev] = useState<string>('0');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [engine, setEngine] = useState<DlgEngine>(readDlgEngine);
  const [secs, setSecs] = useState<number>(readDlgLen);
  const [result, setResult] = useState<DlgResult | null>(null);
  const [flash, setFlash] = useState<boolean>(false);
  const [elapsed, setElapsed] = useState<number>(0);
  const abortRef = useRef<AbortController | null>(null);

  // عدّاد الثواني أثناء التأليف
  useEffect(() => {
    if (!isGenerating) { setElapsed(0); return; }
    const t0 = Date.now();
    const iv = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(iv);
  }, [isGenerating]);

  // إيقاف أي طلب جارٍ إذا أُزيل المكوّن
  useEffect(() => () => { abortRef.current?.abort(); }, []);

  // حفظ تلقائي للمسودة (الفكرة + اللغة) لتعود عند إعادة فتح النافذة
  useEffect(() => {
    const tm = setTimeout(() => saveDraft(idea, dialect), 400);
    return () => clearTimeout(tm);
  }, [idea, dialect]);

  useAwake(isGenerating);
  if (!isOpen) return null;

  const t = translations[lang] || translations.ar;

  // Rich Ready-Made Presets with 3D Icons & Specific Prompts
  const quickSuggestions = DIALOGUE_PRESETS.map(p => {
    const L = lang === 'ar' ? p.ar : p.en;
    return { id: p.id, title: p.emoji + ' ' + L.title, badge: L.badge, text: L.text };
  });

  const handleGenerate = async (mode: 'new' | 'again' | 'shorter' | 'longer' = 'new') => {
    if (!idea.trim()) {
      setError(lang === 'ar' ? 'يرجى كتابة فكرة أو اختيار أحد النماذج الجاهزة.' : 'Please write a topic or pick a preset idea.');
      return;
    }
    const base = mode !== 'new' && result?.text.trim() ? result.text : '';
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setIsGenerating(true);
    setError(null);
    let meta: { source: string; ms: number } = { source: '', ms: 0 };
    try {
      const generated = await androidVoiceEngine.generateDialogueFromIdea(idea, dialect as any, {
        engine,
        signal: ctrl.signal,
        seconds: secs,
        refine: base ? { text: base, mode: mode as 'again' | 'shorter' | 'longer' } : undefined,
        onMeta: (m) => { meta = m; }
      });
      if (ctrl.signal.aborted) return;
      const item = await saveText(generated, 'manual', 'حوار: ' + idea.trim().slice(0, 60), { idea: idea.trim(), dialect, src: meta.source }).catch(() => null);
      setResult({ text: generated, source: meta.source, ms: meta.ms, savedId: item?.id || '', dirty: false });
      setRev(String(Date.now()));
    } catch (err: any) {
      if (ctrl.signal.aborted) return;
      setError(err?.message || (lang === 'ar' ? 'حدث خطأ أثناء تأليف الحوار، يرجى المحاولة ثانية.' : 'Error composing dialogue.'));
    } finally {
      if (abortRef.current === ctrl) { abortRef.current = null; setIsGenerating(false); }
    }
  };

  const stopGenerate = () => { abortRef.current?.abort(); abortRef.current = null; setIsGenerating(false); };
  const flushEdits = () => { if (result?.dirty && result.savedId) updateText(result.savedId, { text: result.text }).catch(() => {}); };
  const handleClose = () => { stopGenerate(); flushEdits(); setResult(null); onClose(); };
  const insertResult = () => {
    if (!result?.text.trim()) return;
    flushEdits();
    onInsertScript(result.text);
    setResult(null);
    onClose();
  };
  const saveResult = async () => {
    if (!result) return;
    if (result.savedId) await updateText(result.savedId, { text: result.text });
    else {
      const item = await saveText(result.text, 'manual', 'حوار: ' + idea.trim().slice(0, 60), { idea: idea.trim(), dialect, src: result.source }).catch(() => null);
      if (item) setResult({ ...result, savedId: item.id, dirty: false });
    }
    setResult((r) => (r ? { ...r, dirty: false } : r));
    setRev(String(Date.now()));
    setFlash(true);
    setTimeout(() => setFlash(false), 1400);
  };
  const pickEngine = (e: DlgEngine) => { setEngine(e); saveDlgEngine(e); };
  const pickLen = (n: number) => { setSecs(n); saveDlgLen(n); };

  const ar = lang === 'ar';
  const isWallet = view === 'wallet';
  const card = isDarkMode ? 'bg-slate-800/40 border-slate-700/60' : 'bg-slate-50/80 border-slate-200/90';
  const mute = isDarkMode ? 'text-slate-400' : 'text-slate-500';

  const pickPreset = (text: string) => {
    setIdea(text);
    if (error) setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className={`w-full max-w-xl max-h-[92vh] flex flex-col rounded-3xl shadow-2xl border transition-all overflow-hidden ${
        isDarkMode
          ? 'bg-slate-900/95 border-slate-700/80 text-slate-100 shadow-indigo-950/50'
          : 'bg-white/95 border-slate-200/90 text-slate-900 shadow-slate-300/50'
      }`}>

        {/* Header */}
        <div className={`flex items-center justify-between px-4 py-2 border-b shrink-0 ${
          isDarkMode ? 'border-slate-800 bg-slate-900/90' : 'border-slate-100 bg-slate-50/90'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shrink-0 shadow-md shadow-blue-500/30">
              <Sparkles className="w-4 h-4 text-cyan-200" />
            </div>
            <div className="min-w-0">
              <h3 className={`font-extrabold text-sm leading-tight truncate whitespace-nowrap ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                {isWallet
                  ? (ar ? 'محفظتي' : 'My wallet')
                  : (ar ? 'تأليف حوار وسيناريو' : 'Dialogue composer')}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-4 sm:p-5 space-y-4 flex-1 custom-scrollbar">
          {isWallet ? (
            <WalletPanel
              ar={ar}
              isDarkMode={isDarkMode}
              onBack={() => { setView('main'); setRev(String(Date.now())); }}
              onInsert={onInsertScript}
              onClose={onClose}
              onPickIdea={(text, d) => {
                setIdea(text);
                if (DIALOGUE_LANGS.some((l) => l.id === d)) setDialect(d);
                setView('main');
                setRev(String(Date.now()));
              }}
            />
          ) : result ? (
            <ResultPanel
              ar={ar}
              isDarkMode={isDarkMode}
              res={result}
              busy={isGenerating}
              elapsed={elapsed}
              error={error}
              flash={flash}
              onText={(v) => setResult((r) => (r ? { ...r, text: v, dirty: true } : r))}
              onInsert={insertResult}
              onSave={saveResult}
              onRegen={(m) => handleGenerate(m)}
              onStop={stopGenerate}
              onBack={() => { flushEdits(); setResult(null); setError(null); }}
            />
          ) : (
            <>
              {/* 1) الفكرة + أدوات الحفظ */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className={`text-xs font-bold leading-snug min-w-0 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    {ar ? 'الفكرة أو تفاصيل السيناريو:' : 'Topic idea or prompt:'}
                  </label>
                  <ToolbarRow
                    idea={idea}
                    dialect={dialect}
                    rev={rev}
                    ar={ar}
                    isDarkMode={isDarkMode}
                    onClear={() => { setIdea(''); if (error) setError(null); }}
                    onOpenWallet={() => setView('wallet')}
                  />
                </div>
                <div className="relative">
                  <textarea
                    value={idea}
                    onChange={(e) => {
                      setIdea(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={t.modalTopicPlaceholder}
                    className={`w-full h-32 p-3 pb-7 rounded-2xl border text-xs sm:text-sm leading-relaxed outline-none resize-none transition-all ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20'
                        : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                    }`}
                  />
                  <div className={`absolute bottom-2 start-3 flex items-center gap-1.5 text-[10px] font-bold pointer-events-none ${mute}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>{idea.length}</span>
                    <span className="opacity-70">· {ar ? 'محفوظ تلقائياً' : 'autosaved'}</span>
                  </div>
                </div>
              </div>

              {/* 2) اللغة / اللهجة */}
              <div className={`rounded-2xl border p-3 space-y-2.5 ${card}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-extrabold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    {ar ? 'اللغة / اللهجة' : 'Language / dialect'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-blue-600 text-white text-[10px] font-black">
                    {DIALOGUE_LANGS.find((x) => x.id === dialect)?.name || ''}
                  </span>
                </div>
                <div className="grid grid-cols-8 gap-1.5 select-none">
                  {DIALOGUE_LANGS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      title={item.name}
                      aria-label={item.name}
                      onClick={() => setDialect(item.id)}
                      className={`h-9 rounded-xl text-lg border transition-all flex items-center justify-center active:scale-95 ${
                        dialect === item.id
                          ? 'bg-blue-600 border-blue-400 ring-2 ring-blue-400/50 shadow-sm'
                          : isDarkMode
                          ? 'bg-slate-800/90 border-slate-700 hover:bg-slate-700'
                          : 'bg-slate-100/90 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {item.flag}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3) النماذج الجاهزة: شريط أفقي، والكل بطاقات عند الطلب */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-extrabold flex items-center gap-1.5 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <span>{ar ? 'نماذج وأفكار جاهزة' : 'Ready-made presets'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAllPresets((v) => !v)}
                    className="text-[11px] font-black text-blue-500 active:scale-95"
                  >
                    {showAllPresets ? (ar ? 'عرض أقل ▲' : 'Show less ▲') : (ar ? `عرض الكل (${quickSuggestions.length}) ▼` : `Show all (${quickSuggestions.length}) ▼`)}
                  </button>
                </div>

                {!showAllPresets ? (
                  <div className="flex gap-1.5 overflow-x-auto pb-1 select-none" style={{ scrollbarWidth: 'thin' }}>
                    {quickSuggestions.map((sug) => {
                      const on = idea === sug.text;
                      return (
                        <button
                          key={sug.id}
                          type="button"
                          onClick={() => pickPreset(sug.text)}
                          className={`shrink-0 px-3 py-2 rounded-xl border text-[11px] font-black whitespace-nowrap active:scale-95 transition-all ${
                            on
                              ? 'bg-blue-600 border-blue-400 text-white ring-2 ring-blue-400/40'
                              : isDarkMode
                              ? 'bg-slate-800/60 border-slate-700 text-slate-200'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          {sug.title}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 select-none">
                    {quickSuggestions.map((sug) => {
                      const on = idea === sug.text;
                      return (
                        <button
                          key={sug.id}
                          type="button"
                          onClick={() => pickPreset(sug.text)}
                          className={`p-3 rounded-2xl border text-start transition-all flex flex-col gap-1.5 active:scale-[0.98] ${
                            on
                              ? isDarkMode
                                ? 'bg-gradient-to-br from-blue-900/60 to-indigo-950/80 border-blue-400 ring-2 ring-blue-500/50 text-white'
                                : 'bg-gradient-to-br from-blue-100/90 to-indigo-50 border-blue-400 ring-2 ring-blue-400 text-blue-950'
                              : isDarkMode
                              ? 'bg-slate-800/40 border-slate-700/60 hover:border-slate-500 text-slate-200'
                              : 'bg-white/70 border-slate-200/90 hover:border-slate-300 text-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 w-full">
                            <span className="text-xs font-black leading-tight">{sug.title}</span>
                            <span className={`shrink-0 text-[9px] font-extrabold px-2 py-0.5 rounded-lg border ${
                              on
                                ? 'bg-blue-600 text-white border-blue-400'
                                : isDarkMode
                                ? 'bg-slate-800/90 text-slate-300 border-slate-700'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}>
                              {sug.badge}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed font-medium">{sug.text}</p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 4) المحرّك والطول */}
              <div className={`rounded-2xl border p-3 space-y-2.5 ${card}`}>
                <div className="space-y-1.5">
                  <span className={`text-[11px] font-extrabold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>{ar ? 'المحرّك' : 'Engine'}</span>
                  <div role="group" aria-label={ar ? 'محرّك التأليف' : 'Engine'} className="grid grid-cols-2 gap-1">
                    {DLG_ENGINES.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        disabled={isGenerating}
                        title={ar ? e.hint : e.hintEn}
                        onClick={() => pickEngine(e.id)}
                        className={`h-8 px-1 rounded-lg border text-[10px] font-black truncate transition-all active:scale-95 disabled:opacity-60 ${
                          engine === e.id ? 'bg-blue-600 border-blue-400 text-white' : (isDarkMode ? 'bg-slate-800/90 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600')
                        }`}
                      >
                        {ar ? e.ar : e.en}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <span className={`text-[11px] font-extrabold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>{ar ? 'الطول المطلوب (ثوانٍ)' : 'Target length (s)'}</span>
                  <div role="group" aria-label={ar ? 'الطول المطلوب' : 'Length'} className="grid grid-cols-5 gap-1">
                    {DLG_LENS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        disabled={isGenerating}
                        onClick={() => pickLen(n)}
                        className={`h-8 px-1 rounded-lg border text-[10px] font-black transition-all active:scale-95 disabled:opacity-60 ${
                          secs === n ? 'bg-blue-600 border-blue-400 text-white' : (isDarkMode ? 'bg-slate-800/90 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600')
                        }`}
                      >
                        {n === 0 ? (ar ? 'حر' : 'Free') : n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className={`p-3 rounded-xl text-xs font-bold border ${
                  isDarkMode ? 'bg-rose-950/60 border-rose-800 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}>
                  {error}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className={`flex items-center justify-between gap-2 px-4 py-2 border-t shrink-0 ${
          isDarkMode ? 'border-slate-800 bg-slate-900/90' : 'border-slate-100 bg-slate-50/90'
        } ${isWallet || result ? 'hidden' : ''}`}>
          <div className="flex items-center gap-2 w-full">
            {!isWallet && (
              <button
                type="button"
                onClick={isGenerating ? stopGenerate : () => handleGenerate('new')}
                disabled={!isGenerating && !idea.trim()}
                className={`flex-1 justify-center px-4 py-2 rounded-xl bg-gradient-to-r text-white text-xs font-black flex items-center gap-2 shadow-lg active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                  isGenerating
                    ? 'from-rose-600 to-red-600 shadow-rose-600/30'
                    : 'from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-600 shadow-blue-600/30'
                }`}
              >
                {isGenerating ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>{ar ? `إيقاف · ${elapsed}ث` : `Stop · ${elapsed}s`}</span>
                    <Square className="w-3 h-3" fill="currentColor" />
                  </>
                ) : (
                  <>
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>{t.modalGenerateBtn}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
