import React, { useState, useEffect, useRef } from 'react';
import { Link, Sparkles, X, AlertCircle, CheckCircle2, ShieldCheck, Trash2, ClipboardPaste, Check } from 'lucide-react';
import { TranslationDictionary, Language } from '../services/translations';
import { multiPlatformAudioService, SupportedPlatform } from '../services/multiPlatformAudioService';
import { LinkExtras } from './LinkExtras';
import { saveLink } from '../services/savedLinksStore';
import { ImportLangPicker, loadImportLang, saveImportLang, SrtControls, loadAutoSrt, saveAutoSrt } from './ImportLangPicker';
import { ImportAdvanced } from './ImportAdvanced';
import type { ExportKind } from '../services/srtService';
import { requestCancelTranslation } from '../services/transcriptTranslateService';

interface MultiPlatformImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTranscribe: (url: string, targetLang?: string, autoSrt?: boolean) => Promise<void>;
  srtReady?: boolean;
  onDownloadSrt?: () => void;
  exportLangs?: string[] | null;
  onExport?: (kind: ExportKind, lang: string) => void;
  onTranslateMore?: (lang: string) => void;
  moreStatus?: string;
  isTranscribing: boolean;
  statusMessage: string;
  isDarkMode: boolean;
  lang: Language;
  t: TranslationDictionary;
  showToast?: (message: string) => void;
}

export const MultiPlatformImportModal: React.FC<MultiPlatformImportModalProps> = ({
  isOpen,
  onClose,
  onTranscribe,
  srtReady,
  onDownloadSrt,
  exportLangs,
  onExport,
  onTranslateMore,
  moreStatus,
  isTranscribing,
  statusMessage,
  isDarkMode,
  lang,
  t,
  showToast
}) => {
  const [url, setUrl] = useState<string>('');
  const [targetLang, setTargetLang] = useState<string>(() => loadImportLang());
  const [autoSrt, setAutoSrt] = useState<boolean>(() => loadAutoSrt());
  const [pasteHint, setPasteHint] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [detectedPlatform, setDetectedPlatform] = useState<SupportedPlatform>('unknown');
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [modalToast, setModalToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const urlInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (url.trim()) {
      setDetectedPlatform(multiPlatformAudioService.detectPlatform(url));
    } else {
      setDetectedPlatform('unknown');
    }
  }, [url]);

  // Focus input automatically when modal opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        urlInputRef.current?.focus();
      }, 150);
    } else {
      setUrl('');
      setError(null);
      setIsCopied(false);
      setModalToast(null);
    }
  }, [isOpen]);

  // لصق تلقائي صامت عند فتح النافذة (أو العودة إليها) إن كان في الحافظة رابط مدعوم والحقل فارغ؛ إن لم يُسمح بالقراءة لا يحدث شيء
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const tryAuto = async () => {
      try {
        if (!navigator.clipboard || !navigator.clipboard.readText) return;
        const txt = (await navigator.clipboard.readText()).trim();
        if (cancelled || !txt || !/^https?:\/\//i.test(txt)) return;
        if (multiPlatformAudioService.detectPlatform(txt) === 'unknown') return;
        setUrl((cur) => (cur.trim() ? cur : txt));
      } catch {}
    };
    const tm = setTimeout(tryAuto, 300);
    const onVis = () => { if (document.visibilityState === 'visible') tryAuto(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { cancelled = true; clearTimeout(tm); document.removeEventListener('visibilitychange', onVis); };
  }, [isOpen]);

  if (!isOpen) return null;

  const triggerToast = (msg: string, type: 'success' | 'info' | 'error' = 'success') => {
    setModalToast({ message: msg, type });
    setTimeout(() => {
      setModalToast(null);
    }, 3200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setError(lang === 'ar' ? 'يرجى إدخال رابط فيديو أو مقطع صوتي صالح.' : 'Please enter a valid media URL.');
      urlInputRef.current?.focus();
      return;
    }
    setError(null);
    saveLink(url.trim(), detectedPlatform);
    try {
      await onTranscribe(url.trim(), targetLang, autoSrt);
      setUrl('');
      onClose();
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء معالجة الرابط.');
    }
  };

  /**
   * 1. One-Touch Direct Clipboard Paste Handler
   * Directly reads from navigator.clipboard.readText() on click to immediately inject text,
   * without needing long-press or extra taps.
   */
  const handlePasteClipboard = async () => {
    setError(null);

    // 1. Direct one-touch readText from clipboard
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const clipboardText = await navigator.clipboard.readText();
        if (clipboardText && clipboardText.trim()) {
          const cleanPasted = clipboardText.trim();
          setUrl(cleanPasted);
          triggerToast(
            lang === 'ar' ? 'تم لصق الرابط من الحافظة بنجاح 📋' : 'Link pasted from clipboard',
            'success'
          );

          if (urlInputRef.current) {
            urlInputRef.current.focus();
            setTimeout(() => {
              urlInputRef.current?.setSelectionRange(cleanPasted.length, cleanPasted.length);
            }, 60);
          }
          return;
        }
      }
    } catch (clipErr) {
      console.warn('Clipboard readText notice:', clipErr);
    }

    // 2. Flexible fallback: focus input and attempt native paste
    if (urlInputRef.current) {
      urlInputRef.current.focus();
      try {
        const success = document.execCommand('paste');
        if (success) {
          triggerToast(lang === 'ar' ? 'تم لصق الرابط من الحافظة بنجاح 📋' : 'Link pasted from clipboard', 'success');
          return;
        }
      } catch {}

      let inFrame = false;
      try { inFrame = window.self !== window.top; } catch { inFrame = true; }
      setPasteHint(
        lang === 'ar'
          ? (inFrame
              ? 'أنت داخل إطار المعاينة: المتصفح يمنع قراءة الحافظة هنا (سيعمل الزر بلمسة واحدة في التطبيق المنشور). الآن اضغط الرابط المقترح فوق لوحة المفاتيح، أو أيقونة الحافظة 📋.'
              : 'المتصفح منع قراءة الحافظة: اضغط الرابط المقترح فوق لوحة المفاتيح، أو أيقونة الحافظة 📋، أو مطولاً في الحقل ثم «لصق».')
          : 'Clipboard read is blocked here: tap the suggested link above the keyboard, or long-press the field and Paste.'
      );
    }
  };

  /**
   * 2. Clear Field Handler (تفريغ الخانة فوراً بضغطة واحدة)
   */
  const handleClearUrl = () => {
    setUrl('');
    setError(null);
    if (urlInputRef.current) {
      urlInputRef.current.focus();
    }
    triggerToast(lang === 'ar' ? 'تم مسح خانة الرابط' : 'Field cleared', 'info');
  };

  const brandLogos: Record<SupportedPlatform, React.ReactNode> = {
    youtube: (
      <svg style={{ width: '26px', height: '26px' }} className="shrink-0 drop-shadow-xs" viewBox="0 0 24 24" fill="none">
        <path
          d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"
          fill="#FF0000"
        />
        <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill="#FFFFFF" />
      </svg>
    ),
    tiktok: (
      <svg style={{ width: '26px', height: '26px' }} className="shrink-0 drop-shadow-xs" viewBox="0 0 24 24" fill="none">
        <rect width="24" height="24" rx="6" fill="#010101" />
        <path
          d="M16.6 8.2c-.8-.5-1.4-1.2-1.7-2.1-.2-.6-.3-1.3-.3-2.1h-2.8v11.8c0 1.2-1 2.2-2.2 2.2-1.2 0-2.2-1-2.2-2.2s1-2.2 2.2-2.2c.2 0 .5 0 .7.1V10.7c-.2 0-.5-.1-.7-.1-2.8 0-5 2.2-5 5s2.2 5 5 5 5-2.2 5-5V9.4c1.1.8 2.5 1.3 4 1.3V8c-.7 0-1.4-.2-1.9-.6z"
          fill="#00F2FE"
        />
        <path
          d="M16.9 8.5c-.8-.5-1.4-1.2-1.7-2.1-.2-.6-.3-1.3-.3-2.1h-2.5v11.8c0 1.2-1 2.2-2.2 2.2-1.2 0-2.2-1-2.2-2.2s1-2.2 2.2-2.2c.2 0 .5 0 .7.1V11c-.2 0-.5-.1-.7-.1-2.8 0-5 2.2-5 5s2.2 5 5 5 5-2.2 5-5V9.7c1.1.8 2.5 1.3 4 1.3V8.3c-.7 0-1.4-.2-1.9-.6z"
          fill="#FE2C55"
        />
        <path
          d="M16.7 8.3c-.8-.5-1.4-1.2-1.7-2.1-.2-.6-.3-1.3-.3-2.1h-2.6v11.8c0 1.2-1 2.2-2.2 2.2-1.2 0-2.2-1-2.2-2.2s1-2.2 2.2-2.2c.2 0 .5 0 .7.1V10.8c-.2 0-.5-.1-.7-.1-2.8 0-5 2.2-5 5s2.2 5 5 5 5-2.2 5-5V9.5c1.1.8 2.5 1.3 4 1.3V8.1c-.7 0-1.4-.2-1.9-.6z"
          fill="#FFFFFF"
        />
      </svg>
    ),
    instagram: (
      <svg style={{ width: '26px', height: '26px' }} className="shrink-0 drop-shadow-xs" viewBox="0 0 24 24" fill="none">
        <defs>
          <radialGradient id="modal-ig-grad" r="150%" cx="30%" cy="107%">
            <stop offset="0%" stopColor="#fdf497" />
            <stop offset="5%" stopColor="#fdf497" />
            <stop offset="45%" stopColor="#fd5949" />
            <stop offset="60%" stopColor="#d6249f" />
            <stop offset="90%" stopColor="#285AEB" />
          </radialGradient>
        </defs>
        <rect width="24" height="24" rx="6.5" fill="url(#modal-ig-grad)" />
        <rect x="4.5" y="4.5" width="15" height="15" rx="4.5" stroke="#FFFFFF" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="3.7" stroke="#FFFFFF" strokeWidth="1.8" />
        <circle cx="16.5" cy="7.5" r="1" fill="#FFFFFF" />
      </svg>
    ),
    facebook: (
      <svg style={{ width: '26px', height: '26px' }} className="shrink-0 drop-shadow-xs" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="12" fill="#1877F2" />
        <path
          d="M14.5 12.3h-2v7.2h-3v-7.2h-1.5v-2.6H9.5V8.1c0-1.7 1-2.6 2.6-2.6.8 0 1.6.1 1.6.1v1.8h-.9c-.9 0-1.1.5-1.1 1.1v1.2h2l-.2 2.6z"
          fill="#FFFFFF"
        />
      </svg>
    ),
    spotify: (
      <svg style={{ width: '26px', height: '26px' }} className="shrink-0 drop-shadow-xs" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="12" fill="#1DB954" />
        <path
          d="M17.5 15.6c-.2.3-.6.4-.9.2-2.5-1.5-5.6-1.8-9.3-1-.4.1-.7-.1-.8-.5-.1-.4.1-.7.5-.8 4.1-.9 7.5-.6 10.3 1.1.3.3.4.7.2 1zm1.3-2.9c-.3.4-.8.5-1.2.3-2.9-1.8-7.3-2.3-10.7-1.3-.5.1-.9-.2-1-.6-.1-.5.2-.9.6-1 3.9-1.2 8.7-.6 12 1.4.4.2.5.8.3 1.2zm.1-3.1C15.4 7.5 9.7 7.3 6.4 8.3c-.6.2-1.1-.2-1.3-.7-.2-.6.2-1.1.7-1.3 4-1.2 10.3-1 14.3 1.4.5.3.7 1 .4 1.5-.3.4-1 .6-1.6.4z"
          fill="#000000"
        />
      </svg>
    ),
    unknown: null
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isTranscribing) onClose();
      }}
    >
      <div 
        className={`w-full max-w-lg max-h-[92dvh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden transition-all animate-in zoom-in-95 duration-200 my-auto ${
          isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header - Pinned at top */}
        <div className={`px-4 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between border-b shrink-0 ${
          isDarkMode ? 'border-slate-800 bg-slate-900/80' : 'border-slate-100 bg-slate-50/80'
        }`}>
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-rose-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
              <Link className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-sm leading-tight truncate">
                {lang === 'ar' ? 'الروابط الذكية المتعددة' : lang === 'fr' ? 'Import Multi-Plateformes' : 'Multi-Platform Import'}
              </h3>
              <p className="text-[11px] text-slate-400 font-medium truncate">
                {lang === 'ar' ? 'تفريغ وترجمة وSRT من الرابط' : 'Transcribe, translate & SRT'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isTranscribing}
            aria-label="إغلاق" className="p-2.5 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal In-Context Toast Banner */}
        {modalToast && (
          <div className={`mx-4 sm:mx-5 mt-3 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 shadow-sm animate-in fade-in slide-in-from-top-1 duration-150 shrink-0 ${
            modalToast.type === 'success'
              ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
              : 'bg-blue-500/15 border border-blue-500/30 text-blue-600 dark:text-blue-400'
          }`}>
            <span className="flex items-center gap-1.5">
              {modalToast.type === 'success' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              )}
              <span>{modalToast.message}</span>
            </span>
            <button
              type="button"
              onClick={() => setModalToast(null)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {/* Scrollable Content Container */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-3.5">
            {/* Multi-Platform Compact Grid */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-bold text-slate-400">
                <span>{lang === 'ar' ? 'المنصات المدعومة للتفريغ الفوري:' : 'Supported platforms:'}</span>
                <span className="text-[10px] text-blue-500 font-semibold truncate">
                  {detectedPlatform !== 'unknown' 
                    ? `✓ ${detectedPlatform.toUpperCase()}`
                    : (lang === 'ar' ? '⚡ تعرّف تلقائي' : '⚡ Auto-detect')}
                </span>
              </div>

              {/* Official Brand Logos - Pure Minimalist Icons Row (No text) */}
              <div className="grid grid-cols-5 gap-2 py-0.5">
                {(['youtube', 'tiktok', 'instagram', 'facebook', 'spotify'] as const).map((platformId) => {
                  const isSelected = detectedPlatform === platformId;
                  return (
                    <div
                      key={platformId}
                      className={`h-10 rounded-xl border flex items-center justify-center transition-all duration-200 shadow-sm cursor-default ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/50 ring-2 ring-blue-500/60 scale-105 shadow-md shadow-blue-500/25'
                          : isDarkMode
                          ? 'bg-slate-800/70 border-slate-700/70 hover:bg-slate-800'
                          : 'bg-slate-50 border-slate-200/90 hover:bg-slate-100'
                      }`}
                      title={platformId.toUpperCase()}
                    >
                      {brandLogos[platformId]}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* URL Input Box with Dual Action Buttons (Icon-Only: Trash & Clipboard) */}
            <div className="space-y-1.5">
              <label className="text-[10px] sm:text-[11px] font-bold text-slate-400 block">
                {lang === 'ar' ? 'رابط المقطع المراد تفريغه:' : 'Media URL to extract:'}
              </label>
              <div className="relative flex items-center">
                <input
                  ref={urlInputRef}
                  type="text"
                  inputMode="url"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={url}
                  onChange={(e) => {
                    const v = e.target.value;
                    const m = v.match(/https?:\/\/\S+/i);
                    // إدراج دفعة واحدة (لصق أو اقتراح الحافظة) يحوي نصاً مع رابط: نأخذ الرابط وحده
                    setUrl(m && v.trim() !== m[0] && v.length - url.length > 8 ? m[0] : v);
                    if (error) setError(null);
                  }}
                  disabled={isTranscribing}
                  placeholder={
                    lang === 'ar'
                      ? 'ألصق رابط المقطع هنا...'
                      : 'Paste video or audio link here...'
                  }
                  className={`w-full py-3.5 px-3.5 ${
                    lang === 'ar' ? 'pl-24 text-right' : 'pr-24 text-left'
                  } rounded-2xl border text-xs sm:text-sm font-medium outline-none transition-all shadow-sm ${
                    isDarkMode
                      ? 'bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                      : 'bg-slate-50/90 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                  }`}
                />

                {/* Integrated Action Buttons Cluster (Icon-Only Minimalist UI: Trash + Clipboard) */}
                <div className={`absolute top-1/2 -translate-y-1/2 ${
                  lang === 'ar' ? 'left-2' : 'right-2'
                } flex items-center gap-1.5`}>
                  {/* 1. Clear Button (أيقونة سلة المهملات الصافية) */}
                  <button
                    type="button"
                    onClick={handleClearUrl}
                    disabled={isTranscribing || !url}
                    style={{ width: '40px', height: '40px', padding: '4px' }}
                    className={`rounded-xl border flex items-center justify-center transition-all active:scale-95 shadow-xs disabled:opacity-25 disabled:cursor-not-allowed ${
                      isDarkMode
                        ? 'bg-rose-950/40 border-rose-800/60 text-rose-300 hover:bg-rose-900/60'
                        : 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                    }`}
                    title={lang === 'ar' ? 'مسح الخانة' : 'Clear field'}
                  >
                    <Trash2 className="w-4 h-4 text-rose-500 shrink-0" />
                  </button>

                  {/* 2. One-Touch Paste Button (أيقونة الحافظة الصافية) */}
                  <button
                    type="button"
                    onClick={handlePasteClipboard}
                    disabled={isTranscribing}
                    style={{ width: '40px', height: '40px', padding: '4px' }}
                    className={`rounded-xl border flex items-center justify-center transition-all active:scale-95 shadow-xs ${
                      isDarkMode
                        ? 'bg-blue-900/60 border-blue-700 text-blue-200 hover:bg-blue-800'
                        : 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                    }`}
                    title={lang === 'ar' ? 'لصق بمجرد اللمس' : 'Paste from clipboard'}
                  >
                    <ClipboardPaste className="w-4 h-4 text-blue-500 shrink-0" />
                  </button>
                </div>
              </div>
            </div>

            {pasteHint && !url.trim() && (
              <div className={`rounded-xl border px-3 py-2 text-[12px] leading-snug font-medium ${isDarkMode ? 'border-amber-700/50 bg-amber-950/30 text-amber-200' : 'border-amber-300 bg-amber-50 text-amber-900'}`}>{pasteHint}</div>
            )}

            <LinkExtras url={url} isDarkMode={isDarkMode} lang={lang} disabled={isTranscribing} onPick={(u) => setUrl(u)} onToast={(m) => triggerToast(m, 'info')} />

            <div className={`rounded-2xl border p-3 space-y-3 ${isDarkMode ? 'border-slate-800 bg-slate-950/40' : 'border-slate-200 bg-slate-50/60'}`}>
              <ImportLangPicker value={targetLang} onChange={(v) => { setTargetLang(v); saveImportLang(v); }} disabled={isTranscribing} isDarkMode={isDarkMode} ar={lang === 'ar'} />

            <SrtControls auto={autoSrt} onAuto={(v) => { setAutoSrt(v); saveAutoSrt(v); }} srtReady={!!srtReady} onDownload={() => onDownloadSrt && onDownloadSrt()} disabled={isTranscribing} isDarkMode={isDarkMode} ar={lang === 'ar'} />
            </div>

            <ImportAdvanced langs={exportLangs || null} onExport={(k, l) => onExport && onExport(k, l)} onTranslateMore={(l) => onTranslateMore && onTranslateMore(l)} moreStatus={moreStatus || ''} isDarkMode={isDarkMode} ar={lang === 'ar'} />

            
            {/* Special Spotify Notice when detected */}
            {detectedPlatform === 'spotify' && (
              <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-500" />
                <span className="text-[11px] leading-tight">
                  {lang === 'ar'
                    ? 'Spotify Transcript API: سيتم سحب نصوص وكلمات المقطع برمجياً دون سحب الصوت لتفادي الحظر.'
                    : 'Spotify Transcript API: Extracting lyrics & text safely without audio rip.'}
                </span>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="p-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="text-[11px]">{error}</span>
              </div>
            )}

            {/* Transcribing Progress State */}
            {isTranscribing && (
              <div className={`p-3.5 rounded-2xl border flex items-center gap-3 animate-pulse ${
                isDarkMode ? 'bg-blue-950/30 border-blue-800/40 text-blue-300' : 'bg-blue-50 border-blue-200 text-blue-800'
              }`}>
                <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin shrink-0" />
                <div className="text-xs font-bold flex-1 min-w-0">
                  {statusMessage || (lang === 'ar' ? 'جارٍ عزل وتفريغ الصوت بالذكاء الاصطناعي...' : 'Extracting and transcribing speech with AI...')}
                </div>
                {/^(جارٍ الترجمة|Translating)/.test(statusMessage) && (
                  <button type="button" onClick={requestCancelTranslation} className="shrink-0 min-h-[36px] px-3 rounded-lg bg-rose-600 text-white text-xs font-bold active:scale-95">
                    {lang === 'ar' ? '⏹ إيقاف' : '⏹ Stop'}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Action Buttons - Pinned at bottom of card */}
          <div className={`px-4 py-3 sm:px-5 sm:py-3.5 flex items-center justify-end gap-2 border-t shrink-0 ${
            isDarkMode ? 'border-slate-800 bg-slate-900/90' : 'border-slate-100 bg-slate-50/90'
          }`}>
            <button
              type="button"
              onClick={onClose}
              disabled={isTranscribing}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                isDarkMode
                  ? 'border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.youtubeModal.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={isTranscribing || !url.trim()}
              className="px-4 sm:px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-600 via-indigo-600 to-rose-600 hover:opacity-95 text-white shadow-md shadow-blue-500/25 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center gap-1.5"
            >
              {isTranscribing ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>{lang === 'ar' ? 'جارٍ التفريغ...' : 'Transcribing...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'استيراد وتفريغ الرابط ⚡' : 'Extract & Transcribe ⚡'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
