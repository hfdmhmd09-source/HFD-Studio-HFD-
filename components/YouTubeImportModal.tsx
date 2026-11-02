import React, { useState } from 'react';
import { Link, Sparkles, X, AlertCircle, ArrowRight, ArrowLeft } from 'lucide-react';
import { TranslationDictionary, Language } from '../services/translations';

const YouTubeIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);

interface YouTubeImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTranscribe: (url: string) => Promise<void>;
  isTranscribing: boolean;
  statusMessage: string;
  isDarkMode: boolean;
  lang: Language;
  t: TranslationDictionary;
}

export const YouTubeImportModal: React.FC<YouTubeImportModalProps> = ({
  isOpen,
  onClose,
  onTranscribe,
  isTranscribing,
  statusMessage,
  isDarkMode,
  lang,
  t
}) => {
  const [url, setUrl] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setError(lang === 'ar' ? 'يرجى إدخال رابط يوتيوب صالح' : 'Please provide a valid YouTube URL');
      return;
    }
    setError(null);
    try {
      await onTranscribe(url.trim());
      setUrl('');
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء تفريغ الصوت.');
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text.trim());
        setError(null);
      }
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className={`w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden transition-all animate-in zoom-in-95 duration-200 ${
          isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className={`px-5 py-4 flex items-center justify-between border-b ${
          isDarkMode ? 'border-slate-800 bg-slate-900/50' : 'border-slate-100 bg-slate-50/50'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-500 flex items-center justify-center text-white shadow-md shadow-red-500/20">
              <YouTubeIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base leading-tight">
                {t.youtubeModal.title}
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">
                {t.youtubeModal.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isTranscribing}
            className="p-1.5 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold block">
              {t.youtubeModal.inputLabel}
            </label>
            <div className="relative">
              <input
                type="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (error) setError(null);
                }}
                disabled={isTranscribing}
                placeholder={t.youtubeModal.placeholder}
                className={`w-full py-2.5 px-3.5 ${lang === 'ar' ? 'pl-20' : 'pr-20'} rounded-2xl border text-xs font-medium outline-none transition-all ${
                  isDarkMode
                    ? 'bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-600 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                }`}
              />
              <button
                type="button"
                onClick={handlePasteClipboard}
                disabled={isTranscribing}
                className={`absolute top-1.5 ${lang === 'ar' ? 'left-1.5' : 'right-1.5'} px-2 py-1.5 rounded-xl text-[10px] font-bold border transition-all active:scale-95 ${
                  isDarkMode
                    ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.pasteBtn}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {t.youtubeModal.helpText}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Transcribing Progress State */}
          {isTranscribing && (
            <div className={`p-4 rounded-2xl border flex items-center gap-3 animate-pulse ${
              isDarkMode ? 'bg-red-950/30 border-red-800/40 text-red-300' : 'bg-red-50 border-red-200 text-red-800'
            }`}>
              <div className="w-5 h-5 border-2 border-red-500 border-t-transparent rounded-full animate-spin shrink-0" />
              <div className="text-xs font-bold">
                {statusMessage || t.youtubeModal.transcribingStatus}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isTranscribing}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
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
              className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-md shadow-red-500/25 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center gap-1.5"
            >
              {isTranscribing ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>{t.youtubeTranscribingBtn}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.youtubeModal.submitBtn}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
