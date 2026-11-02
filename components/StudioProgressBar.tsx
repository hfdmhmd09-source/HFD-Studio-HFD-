import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, Mic, CheckCircle2, AlertCircle, Activity, 
  Volume2, Cpu, ArrowRight, Zap, Clock, Square, Timer,
  RotateCcw, XCircle, Edit3
} from 'lucide-react';

export interface StudioProgressBarProps {
  isPreprocessing: boolean;
  isGenerating: boolean;
  error?: string | null;
  activeVoiceName?: string;
  dialectTitle?: string;
  hasResult?: boolean;
  estimatedSecondsRemaining?: number;
  generationElapsedSeconds?: number;
  totalEstimatedSeconds?: number;
  onStopGeneration?: () => void;
  language?: 'ar' | 'fr';
}

export const StudioProgressBar: React.FC<StudioProgressBarProps> = ({
  isPreprocessing,
  isGenerating,
  error,
  activeVoiceName,
  dialectTitle,
  hasResult,
  estimatedSecondsRemaining = 0,
  generationElapsedSeconds = 0,
  totalEstimatedSeconds = 0,
  onStopGeneration,
  language = 'ar'
}) => {
  const isAr = language === 'ar';
  const [progress, setProgress] = useState<number>(0);
  const [phase, setPhase] = useState<'idle' | 'preprocessing' | 'generating' | 'completed' | 'error'>('idle');
  const [completedType, setCompletedType] = useState<'preprocessing' | 'generating' | null>(null);

  const prevPreprocessingRef = useRef(isPreprocessing);
  const prevGeneratingRef = useRef(isGenerating);
  const intervalRef = useRef<any>(null);
  const resetTimerRef = useRef<any>(null);

  // Handle phase changes and smooth progress progression
  useEffect(() => {
    // Clear any pending timeouts on state shift
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }

    if (error) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setPhase('error');
      setProgress(100);
      return;
    }

    // Started Preprocessing
    if (isPreprocessing && !prevPreprocessingRef.current) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setPhase('preprocessing');
      setProgress(8);

      intervalRef.current = setInterval(() => {
        setProgress(prev => {
          if (prev < 30) return prev + 3.2;
          if (prev < 60) return prev + 1.8;
          if (prev < 85) return prev + 0.9;
          if (prev < 93) return prev + 0.3;
          return prev; // hold at ~93% until complete
        });
      }, 75);
    }

    // Finished Preprocessing
    if (!isPreprocessing && prevPreprocessingRef.current && phase === 'preprocessing') {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setProgress(100);
      setPhase('completed');
      setCompletedType('preprocessing');

      resetTimerRef.current = setTimeout(() => {
        setPhase('idle');
        setProgress(0);
        setCompletedType(null);
      }, 2500);
    }

    // Started Audio Generating
    if (isGenerating && !prevGeneratingRef.current) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setPhase('generating');
      setProgress(6);

      intervalRef.current = setInterval(() => {
        setProgress(prev => {
          if (prev < 25) return prev + 2.8;
          if (prev < 55) return prev + 1.6;
          if (prev < 80) return prev + 0.8;
          if (prev < 94) return prev + 0.25;
          return prev; // hold at ~94% until complete
        });
      }, 85);
    }

    // Finished Audio Generating
    if (!isGenerating && prevGeneratingRef.current && phase === 'generating') {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setProgress(100);
      setPhase('completed');
      setCompletedType('generating');

      resetTimerRef.current = setTimeout(() => {
        setPhase('idle');
        setProgress(0);
        setCompletedType(null);
      }, 3500);
    }

    prevPreprocessingRef.current = isPreprocessing;
    prevGeneratingRef.current = isGenerating;

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPreprocessing, isGenerating, error]);

  // Derived current stage descriptions based on progress & active phase
  const getStageInfo = () => {
    if (phase === 'preprocessing') {
      if (progress < 35) {
        return {
          stepNum: 1,
          totalSteps: 3,
          labelFr: 'Analyse syntaxique & détection des respirations',
          labelAr: 'تحليل البنية اللغوية ومواضع الوقفات التنفسية',
          icon: <Cpu className="w-4 h-4 text-amber-400 animate-pulse" />
        };
      } else if (progress < 70) {
        return {
          stepNum: 2,
          totalSteps: 3,
          labelFr: 'Optimisation du phrasé & ponctuation dramatique',
          labelAr: 'ضبط التشكيل، مخارج الحروف، والوقفات الدرامية',
          icon: <Sparkles className="w-4 h-4 text-amber-300 animate-spin" />
        };
      } else {
        return {
          stepNum: 3,
          totalSteps: 3,
          labelFr: 'Finalisation du manuscrit studio prêt pour l\'enregistrement',
          labelAr: 'إعداد المسوّدة النهائية الجاهزة للتسجيل الصوتي',
          icon: <Zap className="w-4 h-4 text-amber-400" />
        };
      }
    }

    if (phase === 'generating') {
      if (progress < 30) {
        return {
          stepNum: 1,
          totalSteps: 3,
          labelFr: `Calibrage du profil vocal : ${activeVoiceName || 'Voix sélectionnée'}`,
          labelAr: `معايرة النبرة الصوتية والشحنة العاطفية (${activeVoiceName || 'الصوت المحدد'})`,
          icon: <Activity className="w-4 h-4 text-amber-400 animate-pulse" />
        };
      } else if (progress < 65) {
        return {
          stepNum: 2,
          totalSteps: 3,
          labelFr: 'Synthèse vocale neuronale HD (Gemini Flash Audio Engine)',
          labelAr: 'توليد طبقات الصوت عالية الدقة والنطق الفصيح المتناغم',
          icon: <Mic className="w-4 h-4 text-amber-300 animate-pulse" />
        };
      } else {
        return {
          stepNum: 3,
          totalSteps: 3,
          labelFr: 'Égalisation acoustique, dynamique & mastering WAV',
          labelAr: 'المكساج النهائي، التوازن الصوتي، وضبط ترددات البث',
          icon: <Volume2 className="w-4 h-4 text-amber-400" />
        };
      }
    }

    if (phase === 'completed') {
      if (completedType === 'preprocessing') {
        return {
          stepNum: 3,
          totalSteps: 3,
          labelFr: 'Prétraitement IA réussi • Manuscrit studio optimisé',
          labelAr: 'تمت معالجة وضبط النص بنجاح • جاهز للتسجيل الصوتي',
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        };
      } else {
        return {
          stepNum: 3,
          totalSteps: 3,
          labelFr: 'Mastering audio terminé • Piste vocale prête à l\'écoute',
          labelAr: 'اكتمل توليد الصوت والماسترينغ • المسار الصوتي جاهز للاستماع',
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        };
      }
    }

    if (phase === 'error') {
      return {
        stepNum: 0,
        totalSteps: 3,
        labelFr: error || 'Une erreur est survenue lors du traitement',
        labelAr: 'حدث خطأ أثناء المعالجة',
        icon: <AlertCircle className="w-4 h-4 text-red-400" />
      };
    }

    // Idle
    return {
      stepNum: 0,
      totalSteps: 3,
      labelFr: hasResult 
        ? 'Piste masterisée disponible • Prêt pour une nouvelle prise' 
        : 'Studio en veille • Prêt pour le prétraitement ou la synthèse vocale',
      labelAr: 'الاستوديو في وضع الاستعداد • جاهز لمعالجة النصوص أو التسجيل الصوتي',
      icon: <Activity className="w-4 h-4 text-neutral-400" />
    };
  };

  const stage = getStageInfo();
  const isActive = phase === 'preprocessing' || phase === 'generating';
  const isDone = phase === 'completed';
  const isErr = phase === 'error';

  return (
    <div 
      id="studio-progress-feedback"
      className={`w-full rounded-2xl sm:rounded-3xl transition-all duration-500 overflow-hidden border backdrop-blur-xl ${
        isActive 
          ? 'bg-gradient-to-b from-neutral-900/95 via-neutral-900/90 to-amber-950/30 border-amber-500/50 shadow-2xl shadow-amber-500/15' 
          : isDone
          ? 'bg-neutral-900/90 border-emerald-500/40 shadow-xl shadow-emerald-500/10'
          : isErr
          ? 'bg-neutral-900/90 border-red-500/40 shadow-xl shadow-red-500/10'
          : 'bg-neutral-900/60 border-white/10 hover:border-white/15'
      }`}
    >
      <div className="p-4 sm:p-5 space-y-3.5">
        {/* Header Row: Phase Tag & Percentage Counter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {/* Pulsing indicator light */}
            <div className="relative flex items-center justify-center">
              <span 
                className={`w-3 h-3 rounded-full ${
                  isActive 
                    ? 'bg-amber-400 animate-ping opacity-75' 
                    : isDone
                    ? 'bg-emerald-400' 
                    : isErr
                    ? 'bg-red-400'
                    : 'bg-neutral-600'
                }`} 
              />
              <span 
                className={`absolute w-2 h-2 rounded-full ${
                  isActive 
                    ? 'bg-amber-400' 
                    : isDone
                    ? 'bg-emerald-400' 
                    : isErr
                    ? 'bg-red-400'
                    : 'bg-neutral-500'
                }`} 
              />
            </div>

            {/* Stage Title */}
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-white/5 border border-white/10">
                {stage.icon}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold tracking-wide text-white">
                    {phase === 'preprocessing' && 'Prétraitement IA du Texte (Polishing & Pauses)'}
                    {phase === 'generating' && 'Enregistrement & Mastering Studio (Gemini Audio)'}
                    {phase === 'completed' && 'Opération réussie'}
                    {phase === 'error' && 'Erreur de traitement'}
                    {phase === 'idle' && 'Flux de Production Studio'}
                  </span>
                  {isActive && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono font-bold border border-amber-500/30">
                      Étape {stage.stepNum}/{stage.totalSteps}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-neutral-400 flex items-center gap-1.5 mt-0.5">
                  <span>{stage.labelFr}</span>
                  <span className="text-neutral-600">•</span>
                  <span className="font-arabic text-amber-400/90 text-[11px]">{stage.labelAr}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Right badge: Numeric percentage or idle status + Timer + Stop Action */}
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {/* Countdown Alert Timer when generating audio */}
            {isGenerating && (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold shadow-sm animate-pulse">
                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  {isAr 
                    ? `متبقي: ~${estimatedSecondsRemaining}ث` 
                    : `Reste : ~${estimatedSecondsRemaining}s`}
                </span>
                <span className="text-[10px] text-neutral-400 opacity-80">
                  ({generationElapsedSeconds}s)
                </span>
              </div>
            )}

            {/* Instant Stop Generation Action Button */}
            {(isGenerating || isPreprocessing) && onStopGeneration && (
              <button
                type="button"
                onClick={onStopGeneration}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 text-white font-extrabold text-xs border border-red-400/50 shadow-md shadow-red-600/30 flex items-center gap-1.5 transition-all active:scale-95 animate-in fade-in"
                title={isAr ? 'إيقاف التوليد فوراً للرجوع وتعديل النص' : 'Arrêter immédiatement'}
              >
                <Square className="w-3 h-3 fill-current" />
                <span>{isAr ? 'إيقاف التوليد فوراً' : 'Arrêter'}</span>
              </button>
            )}

            {isActive && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30">
                <div className="w-3 h-3 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-mono font-extrabold text-amber-300">
                  {Math.round(progress)}%
                </span>
              </div>
            )}

            {isDone && (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>100% Terminé</span>
              </div>
            )}

            {phase === 'idle' && (
              <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-neutral-400">
                Prêt
              </span>
            )}
          </div>
        </div>

        {/* Linear Progress Bar Component */}
        <div className="space-y-1.5">
          <div 
            className="w-full h-2.5 sm:h-3 rounded-full bg-neutral-950/90 p-0.5 border border-white/10 overflow-hidden relative shadow-inner"
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {/* The Animated Fill */}
            <div 
              className={`h-full rounded-full transition-all duration-300 ease-out relative overflow-hidden ${
                isErr
                  ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]'
                  : isDone
                  ? 'bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                  : isActive
                  ? 'bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-300 shadow-[0_0_15px_rgba(245,158,11,0.6)]'
                  : 'bg-neutral-800'
              }`}
              style={{ width: `${isActive || isDone || isErr ? Math.max(progress, 3) : 0}%` }}
            >
              {/* Shimmer Light sweep across the bar when active */}
              {isActive && (
                <div 
                  className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent animate-pulse"
                  style={{
                    backgroundSize: '200% 100%',
                  }}
                />
              )}
            </div>

            {/* Subtle Milestone Markers at 33% and 66% */}
            <div className="absolute inset-0 pointer-events-none flex justify-between px-[33.3%]">
              <span className="w-0.5 h-full bg-black/40" />
              <span className="w-0.5 h-full bg-black/40" />
            </div>
          </div>

          {/* Bottom Milestone Labels (Shown when active or completing) */}
          <div className="flex justify-between items-center text-[10px] text-neutral-500 font-mono px-1">
            <span className={progress >= 5 ? (isActive ? 'text-amber-400/90 font-bold' : 'text-neutral-400') : ''}>
              01 • Début
            </span>
            <span className={progress >= 35 ? (isActive ? 'text-amber-400/90 font-bold' : 'text-neutral-400') : ''}>
              02 • Traitement IA
            </span>
            <span className={progress >= 70 ? (isActive ? 'text-amber-400/90 font-bold' : 'text-neutral-400') : ''}>
              03 • Mastering & Rendu
            </span>
            <span className={progress >= 100 ? 'text-emerald-400 font-bold' : ''}>
              100%
            </span>
          </div>
        </div>

        {/* Active Audio Generation Alert Banner with Live Countdown Timer & Stop Option */}
        {isGenerating && (
          <div className="pt-2 border-t border-amber-500/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-black/40 p-3 rounded-2xl animate-in fade-in duration-300">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <Timer className="w-4 h-4 animate-spin" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-white">
                    {isAr ? 'مؤقت التوليد الصوتي المباشر' : 'Chronomètre Studio en Direct'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {isAr ? `الوقت المتبقي المقدر: ~${estimatedSecondsRemaining} ثوانٍ` : `Restant : ~${estimatedSecondsRemaining}s`}
                  </span>
                </div>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  {isAr 
                    ? `الوقت المنقضي: ${generationElapsedSeconds} ثانية • اضغط "إيقاف التوليد فوراً" في أي لحظة للرجوع إلى النص وتعديله دون انتظار.`
                    : `Écoulé : ${generationElapsedSeconds}s • Cliquez sur "Arrêter" à tout moment pour modifier le texte immédiatement.`}
                </p>
              </div>
            </div>

            {onStopGeneration && (
              <button
                type="button"
                onClick={onStopGeneration}
                className="px-4 py-2 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/40 text-xs font-extrabold transition-all flex items-center gap-1.5 shadow-sm active:scale-95 shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{isAr ? 'إيقاف التوليد وتعديل النص' : 'Arrêter et modifier'}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
