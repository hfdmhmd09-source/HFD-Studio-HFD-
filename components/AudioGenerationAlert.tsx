import React, { useEffect } from 'react';
import { 
  Clock, 
  Square, 
  RotateCcw, 
  Edit3, 
  AlertTriangle, 
  Sparkles, 
  Mic2,
  XCircle,
  Volume2
} from 'lucide-react';

interface AudioGenerationAlertProps {
  isGenerating: boolean;
  estimatedSecondsTotal: number;
  estimatedSecondsRemaining: number;
  elapsedSeconds: number;
  voiceName: string;
  dialectTitle: string;
  wordCount?: number;
  language: 'ar' | 'fr';
  onStopImmediately: () => void;
  mode?: 'card' | 'sticky';
}

export const AudioGenerationAlert: React.FC<AudioGenerationAlertProps> = ({
  isGenerating,
  estimatedSecondsTotal,
  estimatedSecondsRemaining,
  elapsedSeconds,
  voiceName,
  dialectTitle,
  wordCount = 0,
  language = 'ar',
  onStopImmediately,
  mode = 'card',
}) => {
  const isAr = language === 'ar';

  // Listen to Escape key to abort quickly
  useEffect(() => {
    if (!isGenerating) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onStopImmediately();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGenerating, onStopImmediately]);

  if (!isGenerating) return null;

  // Format seconds to mm:ss
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Calculate estimated progress percent (0 - 95%)
  const total = Math.max(estimatedSecondsTotal, 1);
  const progressPercent = Math.min(
    95,
    Math.max(5, Math.round(((total - estimatedSecondsRemaining) / total) * 100))
  );

  // Dynamic process stages based on elapsed time
  const getStageMessage = () => {
    if (elapsedSeconds < 2) {
      return isAr 
        ? 'تحليل النص وتجهيز مخارج الحروف والتشكيل الإعرابي...' 
        : 'Analyse du script, vocalisation & diction...';
    }
    if (elapsedSeconds < 5) {
      return isAr 
        ? `توليد نبرة المؤدي (${voiceName}) بالذكاء الاصطناعي...` 
        : `Synthèse vocale IA avec la voix (${voiceName})...`;
    }
    if (elapsedSeconds < 9) {
      return isAr 
        ? 'تطبيق صدى الاستوديو ومعالجة الترددات الصوتية...' 
        : 'Application de la réverbération et égalisation...';
    }
    return isAr 
      ? 'اللمسات الإخراجية النهائية لملف الصوت...' 
      : 'Mastering final du fichier audio...';
  };

  // STICKY FLOATING BOTTOM BANNER
  if (mode === 'sticky') {
    return (
      <div 
        role="alert"
        aria-live="assertive"
        className="fixed bottom-4 inset-x-3 sm:inset-x-6 z-50 max-w-4xl mx-auto animate-in slide-in-from-bottom duration-300 pointer-events-auto"
      >
        <div className="relative overflow-hidden rounded-2xl bg-neutral-950/95 border-2 border-amber-500/50 shadow-2xl shadow-amber-500/25 p-3.5 sm:p-4 backdrop-blur-xl">
          {/* Ambient Glow */}
          <div className="absolute -top-12 -right-12 w-32 h-32 bg-amber-500/20 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-red-500/15 rounded-full blur-2xl pointer-events-none" />

          {/* Top subtle progress bar */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-neutral-800">
            <div 
              className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400 transition-all duration-1000 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            {/* Left/Start info: Countdown timer & stage */}
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-shrink-0">
                <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 animate-pulse">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black text-amber-400 uppercase tracking-wider">
                    {isAr ? '⏱️ جاري التوليد الصوتي' : '⏱️ Enregistrement en cours'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/30 text-amber-300 font-mono text-xs font-bold">
                    {isAr ? `المتبقي: ~${estimatedSecondsRemaining} ثانية` : `Restant : ~${estimatedSecondsRemaining}s`}
                  </span>
                  <span className="hidden md:inline text-[11px] text-neutral-400 font-mono">
                    ({formatTime(estimatedSecondsRemaining)})
                  </span>
                </div>
                <p className="text-xs text-neutral-300 truncate font-medium mt-0.5">
                  {getStageMessage()}
                </p>
              </div>
            </div>

            {/* Right/End action: Immediate Stop button */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onStopImmediately}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 text-white font-extrabold text-xs shadow-lg shadow-red-500/30 border border-red-400/40 flex items-center justify-center gap-2 transition-all hover:scale-105 active:scale-95 group"
                title={isAr ? 'إيقاف التوليد فوراً لتعديل النص (Esc)' : 'Arrêter immédiatement pour modifier le texte (Esc)'}
              >
                <Square className="w-3.5 h-3.5 fill-current text-white group-hover:rotate-12 transition-transform" />
                <span className="whitespace-nowrap">
                  {isAr ? '🛑 إيقاف التوليد فوراً (تعديل النص)' : '🛑 Arrêter immédiatement'}
                </span>
                <kbd className="hidden lg:inline px-1.5 py-0.5 bg-black/40 rounded text-[10px] font-mono text-red-200">
                  Esc
                </kbd>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // CARD / IN-PAGE DISPLAY
  return (
    <div 
      role="alert"
      aria-live="assertive"
      className="w-full max-w-2xl mx-auto rounded-3xl p-6 sm:p-7 bg-gradient-to-b from-neutral-900 via-neutral-900/95 to-black border-2 border-amber-500/40 shadow-2xl shadow-amber-500/15 space-y-5 animate-in fade-in zoom-in-95 duration-300 relative overflow-hidden"
    >
      {/* Background glow & accents */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-red-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header Row: Title & Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-inner">
              <Mic2 className="w-6 h-6 animate-pulse" />
            </div>
            <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 rounded-full animate-ping" />
            <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-black" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-base font-black text-white">
                {isAr ? 'جلسة تسجيل ومكساج الصوت قيد التنفيذ' : 'Session d\'enregistrement & mastering en cours'}
              </h4>
              <span className="px-2 py-0.5 rounded-full bg-red-500/20 border border-red-500/40 text-red-300 text-[10px] font-bold animate-pulse">
                REC • LIVE
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              {isAr ? `المؤدي: ${voiceName} • اللهجة: ${dialectTitle}` : `Voix: ${voiceName} • Dialecte: ${dialectTitle}`}
            </p>
          </div>
        </div>

        {/* Digital Clock Display */}
        <div className="flex items-center gap-2 bg-black/60 border border-white/10 px-3.5 py-2 rounded-2xl self-start sm:self-auto">
          <Clock className="w-4 h-4 text-amber-400" />
          <div className="text-right font-mono">
            <div className="text-xs text-neutral-400 font-bold">
              {isAr ? 'المتبقي التقديري' : 'Temps restant'}
            </div>
            <div className="text-lg font-black text-amber-400 tracking-wider">
              {formatTime(estimatedSecondsRemaining)}
            </div>
          </div>
        </div>
      </div>

      {/* Progress Bar & Numerical Details */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs font-bold">
          <span className="text-neutral-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
            {getStageMessage()}
          </span>
          <span className="text-amber-400 font-mono">
            {progressPercent}%
          </span>
        </div>

        {/* Progress track */}
        <div className="h-3 w-full bg-neutral-800 rounded-full overflow-hidden p-0.5 border border-white/10">
          <div 
            className="h-full bg-gradient-to-r from-amber-600 via-amber-400 to-emerald-400 rounded-full transition-all duration-700 ease-out relative overflow-hidden"
            style={{ width: `${progressPercent}%` }}
          >
            <div className="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite] -translate-x-full" />
          </div>
        </div>

        <div className="flex justify-between items-center text-[11px] text-neutral-400 font-mono pt-1">
          <span>{isAr ? `المنقضي: ${elapsedSeconds} ثانية` : `Écoulé: ${elapsedSeconds}s`}</span>
          {wordCount > 0 && (
            <span>{isAr ? `طول النص: ~${wordCount} كلمة` : `Longueur: ~${wordCount} mots`}</span>
          )}
          <span>{isAr ? `المقدر الإجمالي: ~${estimatedSecondsTotal} ثانية` : `Total estimé: ~${estimatedSecondsTotal}s`}</span>
        </div>
      </div>

      {/* Animated Visualizer Equalizer Waves */}
      <div className="flex items-center justify-center gap-1.5 h-12 py-1 bg-black/40 rounded-2xl border border-white/5">
        {[40, 65, 85, 30, 95, 60, 45, 90, 75, 55, 35, 80, 50, 70, 90, 40].map((h, i) => (
          <div
            key={i}
            className="w-1.5 rounded-full bg-gradient-to-t from-amber-500/40 via-amber-400 to-amber-300 animate-pulse"
            style={{
              height: `${Math.max(15, (h * (progressPercent / 100)) + Math.sin(i) * 15)}%`,
              animationDelay: `${i * 80}ms`,
              animationDuration: '900ms'
            }}
          />
        ))}
      </div>

      {/* Immediate Stop Action Button & Hint */}
      <div className="pt-2 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onStopImmediately}
          className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 text-white font-extrabold text-sm sm:text-base shadow-xl shadow-red-500/25 border-2 border-red-400/30 flex items-center justify-center gap-2.5 transition-all hover:scale-[1.02] active:scale-95 group cursor-pointer"
        >
          <Square className="w-4 h-4 fill-current text-white group-hover:scale-110 transition-transform" />
          <span>
            {isAr ? 'إيقاف التوليد فوراً (تعديل النص)' : 'Arrêter la génération immédiatement (modifier le texte)'}
          </span>
          <span className="hidden sm:inline px-2 py-0.5 rounded-lg bg-black/30 border border-white/20 text-xs font-mono text-red-200">
            Esc
          </span>
        </button>

        <div className="flex items-center justify-center gap-2 text-xs text-neutral-400 text-center">
          <Edit3 className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
          <span>
            {isAr 
              ? 'هل ترغب في تصحيح كلمة أو تغيير التشكيل؟ اضغط الزر أعلاه للعودة فوراً لمحرر النص دون انتظار.' 
              : 'Envie de corriger un mot ou une ponctuation ? Cliquez ci-dessus pour retourner immédiatement à l\'éditeur.'}
          </span>
        </div>
      </div>
    </div>
  );
};
