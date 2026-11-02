import React, { useState } from 'react';
import { X, ChevronDown, HelpCircle, BookOpen, Wand2, Clock, Music, Save, AlertTriangle, ShieldCheck } from 'lucide-react';
import { APP_VERSION } from '../constants';
import { HELP_CONTENT } from './helpContent';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode?: boolean;
  lang?: 'ar' | 'fr' | 'en';
}

const SECTION_ICONS: Record<string, React.ReactNode> = {
  'sec-1': <HelpCircle className="w-5 h-5 text-purple-500" />,
  'sec-2': <BookOpen className="w-5 h-5 text-emerald-500" />,
  'sec-3': <Wand2 className="w-5 h-5 text-purple-500" />,
  'sec-4': <Clock className="w-5 h-5 text-cyan-500" />,
  'sec-5': <Music className="w-5 h-5 text-amber-500" />,
  'sec-6': <Save className="w-5 h-5 text-emerald-500" />,
  'sec-7': <AlertTriangle className="w-5 h-5 text-rose-500" />,
  'sec-8': <ShieldCheck className="w-5 h-5 text-cyan-500" />
};

export const HelpModal: React.FC<HelpModalProps> = ({
  isOpen,
  onClose,
  isDarkMode = true,
  lang = 'ar'
}) => {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    'sec-1': true,
    'sec-2': true
  });

  if (!isOpen) return null;

  const currentLocale = HELP_CONTENT[lang] || HELP_CONTENT.ar;
  const isRtl = lang === 'ar';

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  return (
    <div
      className="fixed inset-0 z-[1000] bg-black/85 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden animate-in fade-in duration-200"
      onClick={onClose}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div
        className={`w-full max-w-md sm:max-w-2xl h-[100dvh] sm:h-auto sm:max-h-[92vh] flex flex-col rounded-none sm:rounded-3xl border shadow-2xl overflow-hidden transition-colors ${
          isDarkMode
            ? 'bg-slate-950 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div
          className={`shrink-0 h-16 px-4 sm:px-6 border-b flex items-center justify-between backdrop-blur-md ${
            isDarkMode
              ? 'bg-slate-950/95 border-slate-800'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-2xl shrink-0">❓</span>
            <h3
              className={`text-lg sm:text-xl font-bold truncate ${
                isDarkMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              {currentLocale.modalTitle}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-2xl flex items-center justify-center transition-colors shrink-0 cursor-pointer border ${
              isDarkMode
                ? 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
            }`}
            aria-label={currentLocale.closeText}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div
          className={`flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 scrollbar-thin ${
            isDarkMode
              ? 'scrollbar-thumb-slate-700 scrollbar-track-slate-950'
              : 'scrollbar-thumb-slate-300 scrollbar-track-slate-100'
          }`}
        >
          {currentLocale.sections.map((sec) => {
            const isOpen = !!openSections[sec.id];
            const icon = SECTION_ICONS[sec.id] || <HelpCircle className="w-5 h-5 text-purple-500" />;

            return (
              <div
                key={sec.id}
                className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-700/80'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                {/* Accordion Header */}
                <button
                  type="button"
                  onClick={() => toggleSection(sec.id)}
                  className={`w-full min-h-[50px] p-3.5 sm:p-4 flex items-center justify-between gap-3 text-start cursor-pointer select-none transition-colors ${
                    isDarkMode
                      ? 'hover:bg-slate-800/60'
                      : 'hover:bg-slate-100/80'
                  }`}
                  aria-expanded={isOpen}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                        isDarkMode
                          ? 'bg-slate-800 border-slate-700'
                          : 'bg-white border-slate-200 shadow-xs'
                      }`}
                    >
                      {icon}
                    </div>
                    <h4
                      className={`text-base sm:text-lg font-bold leading-tight ${
                        isDarkMode ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {sec.title}
                    </h4>
                  </div>

                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    } ${
                      isDarkMode
                        ? 'text-slate-300 bg-slate-800/80'
                        : 'text-slate-600 bg-white border border-slate-200 shadow-xs'
                    }`}
                  >
                    <ChevronDown className="w-5 h-5" />
                  </div>
                </button>

                {/* Accordion Content */}
                {isOpen && (
                  <div
                    className={`p-4 sm:p-5 pt-1 border-t text-base leading-8 ${
                      isDarkMode
                        ? 'border-slate-800 text-slate-200'
                        : 'border-slate-200/90 text-slate-700'
                    }`}
                  >
                    {sec.type === 'ol' ? (
                      <div className="space-y-2">
                        {sec.content.map((item, idx) => (
                          <p key={idx} className="leading-8">
                            {item}
                          </p>
                        ))}
                      </div>
                    ) : sec.type === 'ul' && sec.bulletItems ? (
                      <ul
                        className={`space-y-3.5 list-disc ${
                          isRtl ? 'list-inside pr-1' : 'list-inside pl-1'
                        }`}
                      >
                        {sec.bulletItems.map((bItem, bIdx) => (
                          <li key={bIdx} className="leading-8">
                            {bItem.label && (
                              <strong
                                className={`font-bold ${
                                  isDarkMode ? 'text-white' : 'text-slate-900'
                                }`}
                              >
                                {bItem.label}{' '}
                              </strong>
                            )}
                            <span>{bItem.text}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="space-y-2">
                        {sec.content.map((pItem, pIdx) => (
                          <p key={pIdx} className="leading-8">
                            {pItem}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Bar: عن النسخة */}
        <div
          className={`shrink-0 px-4 sm:px-6 py-3.5 border-t flex items-center justify-between text-sm ${
            isDarkMode
              ? 'bg-slate-950 border-slate-800 text-slate-300'
              : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}
        >
          <div className="flex items-center gap-2 font-bold text-sm sm:text-base">
            <span className="text-purple-600 dark:text-purple-400 font-extrabold">
              HFD Studio
            </span>
            <span>-</span>
            <span>
              {currentLocale.versionLabel} {APP_VERSION}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`min-h-[44px] px-5 py-2 rounded-xl font-bold transition-colors cursor-pointer text-sm sm:text-base border shadow-xs ${
              isDarkMode
                ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                : 'bg-slate-200 hover:bg-slate-300 text-slate-900 border-slate-300'
            }`}
          >
            {currentLocale.closeText}
          </button>
        </div>
      </div>
    </div>
  );
};
