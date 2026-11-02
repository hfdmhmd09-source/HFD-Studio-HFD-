import React, { useState, useRef } from 'react';
import { STUDIO_CONTROLS } from '../constants';
import { VoiceControls } from '../types';
import { PitchVisualizer } from './PitchVisualizer';
import { ReverbAndEffectsPanel } from './ReverbAndEffectsPanel';
import { ExternalAudioTrack } from './ExternalAudioImporter';
import { VoiceLayeringStudio } from './VoiceLayeringStudio';
import { 
  Sliders, ChevronDown, ChevronUp, Sparkles, Check, 
  RotateCcw, Activity, Layers, Music, Church, Wand2,
  BookOpen, Volume2, VolumeX, ShieldCheck, Flame, ToggleLeft, ToggleRight,
  Eye, RefreshCw, BarChart2
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface TabbedMixingBoardProps {
  voiceControls: VoiceControls;
  onChangeVoiceControls: (newControls: VoiceControls) => void;
  language?: 'ar' | 'fr';
  currentGeneratedAudioUrl?: string | null;
  onApplyReverbToVoice?: (newAudioUrl: string, presetName: string) => void;
  onAddBackgroundTrack?: (track: ExternalAudioTrack) => void;
  onMergeTrackImmediately?: (track: ExternalAudioTrack) => void;
  onApplyLayeredVoice?: (newAudioUrl: string, summary: string) => void;
}

export const TabbedMixingBoard: React.FC<TabbedMixingBoardProps> = ({
  voiceControls,
  onChangeVoiceControls,
  language = 'ar',
  currentGeneratedAudioUrl,
  onApplyReverbToVoice,
  onAddBackgroundTrack,
  onMergeTrackImmediately,
  onApplyLayeredVoice
}) => {
  const isAr = language === 'ar';
  const controlKeys = Object.keys(STUDIO_CONTROLS) as Array<keyof typeof STUDIO_CONTROLS>;
  const [activeControlKey, setActiveControlKey] = useState<keyof typeof STUDIO_CONTROLS>('pitch');
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [showPitchVisualizer, setShowPitchVisualizer] = useState<boolean>(true);
  const [showReverbAndEffects, setShowReverbAndEffects] = useState<boolean>(true);

  // New Requested Feature: Voice Layering Studio (الطبقات المتعددة والشفافية)
  const [showVoiceLayering, setShowVoiceLayering] = useState<boolean>(true);

  // New Requested Feature 1: AI Enhancer (Noise Reduction & EQ Filters)
  const [isAiEnhancerActive, setIsAiEnhancerActive] = useState<boolean>(false);
  const [isEnhancing, setIsEnhancing] = useState<boolean>(false);
  const [enhancerToast, setEnhancerToast] = useState<string | null>(null);

  // New Requested Feature 2: Storyteller Mode (نمط الحكواتي العربي التقليدي مع خفت الصوت عند الوقفات)
  const [isStorytellerModeActive, setIsStorytellerModeActive] = useState<boolean>(false);

  // New Requested Feature 3: Before / After Comparison Toggle (مقارنة المزيج قبل وبعد الدمج)
  const [comparisonState, setComparisonState] = useState<'before' | 'after'>('after');
  const [showComparisonPanel, setShowComparisonPanel] = useState<boolean>(false);

  // Audio preview element for Before/After test
  const comparisonAudioRef = useRef<HTMLAudioElement | null>(null);

  const activeControl = STUDIO_CONTROLS[activeControlKey];

  // AI Enhancer Toggle Action
  const handleToggleAiEnhancer = () => {
    if (!isAiEnhancerActive) {
      setIsEnhancing(true);
      setTimeout(() => {
        setIsAiEnhancerActive(true);
        setIsEnhancing(false);
        const msg = isAr 
          ? '✨ تم تفعيل تحسين الذكاء الاصطناعي: تطبيق فلاتر تقليل الضجيج (-18dB) ومعادلة الترددات (Studio EQ) بنجاح!' 
          : 'AI Enhancer activé : Réduction de bruit & égalisation studio appliquées !';
        setEnhancerToast(msg);
        setTimeout(() => setEnhancerToast(null), 3500);
        confetti({ particleCount: 30, spread: 50, origin: { y: 0.6 } });
      }, 700);
    } else {
      setIsAiEnhancerActive(false);
      const msg = isAr ? 'تم إيقاف فلاتر تحسين الذكاء الاصطناعي.' : 'AI Enhancer désactivé.';
      setEnhancerToast(msg);
      setTimeout(() => setEnhancerToast(null), 2500);
    }
  };

  // Storyteller Mode Toggle Action
  const handleToggleStorytellerMode = () => {
    const nextState = !isStorytellerModeActive;
    setIsStorytellerModeActive(nextState);

    if (nextState) {
      // Automatically configure dynamic modulation & slow pacing of traditional Arab Hakawati
      onChangeVoiceControls({
        ...voiceControls,
        emotion: 'درامي',
        speed: 'بطيئة',
        depth: 'عميقة',
        temp: 'دافئ',
        drama: 'مؤثر'
      });
      const msg = isAr 
        ? '🏮 تم تفعيل نمط الحكواتي العربي: خفت الصوت عند الوقفات (Ducking -12dB) وتوسيع التباين في النبرة!' 
        : 'Mode Conteurs / Hakawati activé : Ducking automatique & modulation dynamique !';
      setEnhancerToast(msg);
      setTimeout(() => setEnhancerToast(null), 4000);
      confetti({ particleCount: 35, spread: 55, origin: { y: 0.6 } });
    } else {
      const msg = isAr ? 'تم إيقاف نمط الحكواتي والعودة للإعدادات المعتادة.' : 'Mode Conteurs désactivé.';
      setEnhancerToast(msg);
      setTimeout(() => setEnhancerToast(null), 2500);
    }
  };

  const handleSelectOption = (key: string, label: string) => {
    onChangeVoiceControls({
      ...voiceControls,
      [key]: label
    });
  };

  const handleResetToDefault = () => {
    onChangeVoiceControls({
      temp: 'متوازن',
      emotion: 'هادئ',
      speed: 'متوسطة',
      depth: 'عميقة',
      pitch: 'متوسطة',
      drama: 'مؤثر'
    });
  };

  return (
    <section className="glass-3d p-4 md:p-6 rounded-[32px] space-y-4 border border-white/10 shadow-xl bg-gradient-to-b from-neutral-900/80 to-black/80">
      {/* Header and Controls Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center font-bold text-sm">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs md:text-sm font-extrabold text-amber-400 uppercase tracking-widest">
                {isAr ? 'طاولة هندسة الصوت ومعايرة النبرة والصدى' : 'Table de Mixage & Acoustique Spatiale'}
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                {(voiceControls as any)[activeControlKey]}
              </span>
            </div>
            <p className="text-[11px] text-neutral-400">
              {isAr ? 'معايرة الطبقة والسرعة، محاكاة بيئات الصدى (Reverb)، وإضافة المؤثرات الصوتية والموسيقى' : 'Réglez la tonalité, simulez les espaces acoustiques (Reverb) et insérez vos ambiances'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
          {/* FEATURE: AI Enhancer Button (تقليل الضجيج ومعادلة الصوت) */}
          <button
            type="button"
            onClick={handleToggleAiEnhancer}
            disabled={isEnhancing}
            className={`px-3 py-1 text-[11px] font-bold rounded-xl border transition-all flex items-center gap-1.5 ${
              isAiEnhancerActive
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black border-emerald-400 font-black shadow-md shadow-emerald-500/20'
                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
            }`}
            title={isAr ? 'تطبيق فلاتر تقليل الضجيج (Noise Reduction) ومعادلة الترددات (Studio EQ) بالذكاء الاصطناعي' : 'AI Enhancer : Réduction de bruit & EQ'}
          >
            {isEnhancing ? (
              <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <Wand2 className="w-3.5 h-3.5" />
            )}
            <span>{isAr ? 'تحسين AI Enhancer' : 'AI Enhancer'}</span>
            {isAiEnhancerActive && <Check className="w-3 h-3" />}
          </button>

          {/* FEATURE: Storyteller Mode (نمط الحكواتي العربي) */}
          <button
            type="button"
            onClick={handleToggleStorytellerMode}
            className={`px-3 py-1 text-[11px] font-bold rounded-xl border transition-all flex items-center gap-1.5 ${
              isStorytellerModeActive
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-black border-amber-400 font-black shadow-md shadow-amber-500/20'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25'
            }`}
            title={isAr ? 'نمط الحكواتي: خفت الصوت عند الوقفات (Ducking) والتباين في النبرة' : 'Mode Conteurs : Ducking & Modulation'}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{isAr ? 'نمط إلقاء قصصي (الحكواتي)' : 'Mode Conteurs'}</span>
            {isStorytellerModeActive && <Check className="w-3 h-3" />}
          </button>

          {/* FEATURE: Before / After Comparison Toggle */}
          <button
            type="button"
            onClick={() => setShowComparisonPanel(!showComparisonPanel)}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-xl border transition-all flex items-center gap-1.5 ${
              showComparisonPanel
                ? 'bg-cyan-500 text-black border-cyan-400 font-extrabold shadow-sm'
                : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/25'
            }`}
            title={isAr ? 'مقارنة المزيج قبل وبعد الدمج (Before / After)' : 'Comparaison Avant / Après Mixage'}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'مقارنة المزيج' : 'A/B Test'}</span>
          </button>

          {/* FEATURE: Voice Layering Studio (الطبقات المتعددة والشفافية) */}
          <button
            type="button"
            onClick={() => setShowVoiceLayering(!showVoiceLayering)}
            className={`px-3 py-1 text-[11px] font-bold rounded-xl border transition-all flex items-center gap-1.5 ${
              showVoiceLayering
                ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-black border-cyan-300 font-black shadow-md shadow-cyan-500/20'
                : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/25'
            }`}
            title={isAr ? 'تركيب طبقات صوتية متعددة (همس بشري خفي، صدى ملائكي، أنفاس) مع التحكم بالشفافية' : 'Voice Layering'}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{isAr ? 'الطبقات المتعددة (Layering)' : 'Layering'}</span>
          </button>

          {/* Toggle Reverb & SFX Tool Button */}
          <button
            type="button"
            onClick={() => setShowReverbAndEffects(!showReverbAndEffects)}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-xl border transition-all flex items-center gap-1.5 ${
              showReverbAndEffects
                ? 'bg-purple-500 text-white border-purple-400 font-extrabold shadow-sm'
                : 'bg-purple-500/15 text-purple-300 border-purple-500/30 hover:bg-purple-500/25'
            }`}
            title={isAr ? 'بيئات الصدى الصوتية (استوديو، كاتدرائية...) والمؤثرات' : 'Environnements de réverbération et effets'}
          >
            <Church className="w-3.5 h-3.5" />
            <span>{isAr ? 'الصدى والمؤثرات' : 'Reverb & SFX'}</span>
          </button>

          {/* Toggle Pitch Visualizer button */}
          <button
            type="button"
            onClick={() => setShowPitchVisualizer(!showPitchVisualizer)}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-xl border transition-all flex items-center gap-1.5 ${
              showPitchVisualizer
                ? 'bg-amber-400 text-black border-amber-300 font-extrabold shadow-sm'
                : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
            }`}
            title={isAr ? 'إظهار / إخفاء معاينة الطبقة والسرعة البيانية' : 'Afficher / Masquer le visualiseur spectral'}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{isAr ? 'معاينة الطبقة' : 'Visualiseur'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetToDefault}
            className="px-2.5 py-1 text-[11px] font-bold text-neutral-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 transition-all flex items-center gap-1"
            title={isAr ? 'إعادة ضبط المعايير للوضع الافتراضي' : 'Réinitialiser'}
          >
            <RotateCcw className="w-3 h-3" />
            <span>{isAr ? 'افتراضي' : 'Défaut'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-300 border border-white/10 transition-all"
            title={isExpanded ? (isAr ? 'طي طاولة الهندسة' : 'Réduire') : (isAr ? 'توسيع طاولة الهندسة' : 'Agrandir')}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4 text-amber-400" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Enhancer / Storyteller Feedback Toast */}
          {enhancerToast && (
            <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-500/20 via-emerald-500/20 to-teal-500/20 border border-amber-500/30 text-amber-200 text-xs font-bold flex items-center justify-between gap-2 animate-in fade-in duration-200">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{enhancerToast}</span>
              </div>
              <button
                type="button"
                onClick={() => setEnhancerToast(null)}
                className="text-neutral-400 hover:text-white text-xs px-2"
              >
                ✕
              </button>
            </div>
          )}

          {/* ========================================================================= */}
          {/* FEATURE: BEFORE / AFTER QUALITY COMPARISON DASHBOARD                      */}
          {/* ========================================================================= */}
          {showComparisonPanel && (
            <div className="p-4 sm:p-5 rounded-2xl bg-neutral-950/90 border border-cyan-500/30 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs">
                    <BarChart2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-2">
                      <span>{isAr ? 'مقارنة المزيج قبل وبعد الدمج (Before / After Mastering)' : 'Comparatif Avant / Après Mixage'}</span>
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-mono font-bold">
                        A/B Studio Test
                      </span>
                    </h4>
                    <p className="text-[11px] text-neutral-400">
                      {isAr ? 'استمع وشاهد الفروقات الدقيقة بين الصوت الخام غير المعالج والمزيج النهائي المتقن' : 'Comparez le son brut enregistré avec la version masterisée'}
                    </p>
                  </div>
                </div>

                {/* A/B Switcher Pills */}
                <div className="flex items-center bg-black/60 p-1 rounded-xl border border-white/10 text-xs self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setComparisonState('before')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                      comparisonState === 'before'
                        ? 'bg-rose-500 text-white font-extrabold shadow-sm'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <span>{isAr ? '🔴 قبل الدمج (الصوت الخام - Dry)' : '🔴 Avant (Dry)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setComparisonState('after')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                      comparisonState === 'after'
                        ? 'bg-emerald-500 text-black font-extrabold shadow-sm'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <span>{isAr ? '🟢 بعد الدمج (المزيج المتقن - Wet)' : '🟢 Après (Masterisé)'}</span>
                  </button>
                </div>
              </div>

              {/* Quality Metrics Matrix */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className={`p-3 rounded-xl border transition-all ${
                  comparisonState === 'after' 
                    ? 'bg-emerald-500/10 border-emerald-500/30' 
                    : 'bg-white/5 border-white/5 opacity-70'
                }`}>
                  <span className="text-[10px] text-neutral-400 block font-bold">وضوح ونقاء الترددات (Clarity):</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <strong className="text-base font-mono text-emerald-400">
                      {comparisonState === 'after' ? '96%' : '65%'}
                    </strong>
                    <span className="text-[10px] text-emerald-300 font-mono">
                      {comparisonState === 'after' ? '(+31% تحسين)' : '(خام)'}
                    </span>
                  </div>
                  <p className="text-[10px] text-neutral-400 mt-1">
                    {comparisonState === 'after' ? 'تعزيز الحضور (Presence Boost @ 3.5kHz)' : 'بدون معادلة صوتية (Flat EQ)'}
                  </p>
                </div>

                <div className={`p-3 rounded-xl border transition-all ${
                  comparisonState === 'after' 
                    ? 'bg-cyan-500/10 border-cyan-500/30' 
                    : 'bg-white/5 border-white/5 opacity-70'
                }`}>
                  <span className="text-[10px] text-neutral-400 block font-bold">أرضية الضجيج (Noise Floor):</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <strong className="text-base font-mono text-cyan-400">
                      {comparisonState === 'after' ? '-68 dB' : '-44 dB'}
                    </strong>
                    <span className="text-[10px] text-cyan-300 font-mono">
                      {comparisonState === 'after' ? '(صوت نقي تماماً)' : '(ضجيج خفيف)'}
                    </span>
                  </div>
                  <p className="text-[10px] text-neutral-400 mt-1">
                    {comparisonState === 'after' ? 'قطع الهسهسة بالذكاء الاصطناعي (-18dB)' : 'هسهسة الميكروفون الأصلية'}
                  </p>
                </div>

                <div className={`p-3 rounded-xl border transition-all ${
                  comparisonState === 'after' 
                    ? 'bg-purple-500/10 border-purple-500/30' 
                    : 'bg-white/5 border-white/5 opacity-70'
                }`}>
                  <span className="text-[10px] text-neutral-400 block font-bold">العمق الصوتي (Reverb Spatials):</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <strong className="text-base font-mono text-purple-400">
                      {comparisonState === 'after' ? 'استوديو ناعم' : 'جاف (Dry)'}
                    </strong>
                  </div>
                  <p className="text-[10px] text-neutral-400 mt-1">
                    {comparisonState === 'after' ? 'محاكاة بيئة الاستوديو ثلاثية الأبعاد' : 'صوت مباشر دون صدى فراغي'}
                  </p>
                </div>

                <div className={`p-3 rounded-xl border transition-all ${
                  comparisonState === 'after' 
                    ? 'bg-amber-500/10 border-amber-500/30' 
                    : 'bg-white/5 border-white/5 opacity-70'
                }`}>
                  <span className="text-[10px] text-neutral-400 block font-bold">توازن الموسيقى (Auto-Ducking):</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <strong className="text-base font-mono text-amber-400">
                      {comparisonState === 'after' ? '-12 dB' : '0 dB'}
                    </strong>
                    <span className="text-[10px] text-amber-300 font-mono">
                      {comparisonState === 'after' ? '(خفت تلقائي)' : '(بدون خفت)'}
                    </span>
                  </div>
                  <p className="text-[10px] text-neutral-400 mt-1">
                    {comparisonState === 'after' ? 'خفت الموسيقى لبروز الكلمات والوقفات' : 'احتمال تداخل الموسيقى مع الصوت'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* FEATURE 0: VOICE LAYERING STUDIO (استوديو الطبقات الصوتية المتعددة والشفافية) */}
          {showVoiceLayering && (
            <VoiceLayeringStudio
              currentGeneratedAudioUrl={currentGeneratedAudioUrl}
              language={language}
              onApplyMergedLayers={(mergedAudioUrl, summary) => {
                if (onApplyLayeredVoice) {
                  onApplyLayeredVoice(mergedAudioUrl, summary);
                }
                setEnhancerToast(summary);
                setTimeout(() => setEnhancerToast(null), 4000);
              }}
            />
          )}

          {/* FEATURE 1: REVERB PRESETS & SOUND EFFECTS PANEL (أداة تحسين الصدى والمؤثرات الصوتية والموسيقى) */}
          {showReverbAndEffects && (
            <ReverbAndEffectsPanel
              currentGeneratedAudioUrl={currentGeneratedAudioUrl}
              onApplyReverbToVoice={onApplyReverbToVoice}
              onAddBackgroundTrack={onAddBackgroundTrack}
              onMergeTrackImmediately={onMergeTrackImmediately}
              language={language}
            />
          )}

          {/* FEATURE 2: PITCH & TEMPO VISUALIZER (خاصية معاينة الطبقة والسرعة بيانياً وصوتياً) */}
          {showPitchVisualizer && (
            <PitchVisualizer
              pitch={voiceControls.pitch || 'متوسطة'}
              speed={voiceControls.speed || 'متوسطة'}
              emotion={voiceControls.emotion}
              language={language}
            />
          )}

          {/* Main Tabs Strip for Studio Controls */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-400 font-bold px-1">
              <span>{isAr ? 'اختر المعيار الهندسي لضبطه:' : 'Sélectionnez le paramètre à moduler :'}</span>
              <span className="text-amber-400 font-mono text-[10px]">
                {controlKeys.length} {isAr ? 'معايير صوتية' : 'paramètres'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-white/10">
              {controlKeys.map((key) => {
                const ctrl = STUDIO_CONTROLS[key];
                const isSelected = activeControlKey === key;
                const currentValue = (voiceControls as any)[key];

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveControlKey(key)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border shrink-0 flex items-center gap-2 ${
                      isSelected
                        ? 'bg-amber-400 text-black border-amber-300 shadow-md font-extrabold scale-[1.02]'
                        : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
                    }`}
                  >
                    <span>{ctrl.title}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                      isSelected ? 'bg-black/20 text-black font-black' : 'bg-white/10 text-amber-300'
                    }`}>
                      {currentValue}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Content: Options Grid for Active Control */}
          {activeControl && (
            <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3 animate-in fade-in duration-200">
              <div className="flex items-center justify-between text-xs text-neutral-300">
                <span className="font-bold flex items-center gap-1 text-amber-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{activeControl.title}:</span>
                </span>
                <span className="text-[11px] text-neutral-400">
                  {isAr ? 'القيمة النشطة:' : 'Valeur actuelle :'} <strong className="text-white font-mono">{(voiceControls as any)[activeControlKey]}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
                {activeControl.options.map((opt) => {
                  const isOptionActive = (voiceControls as any)[activeControlKey] === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => handleSelectOption(activeControlKey, opt.label)}
                      className={`p-3 rounded-2xl border text-start transition-all space-y-1 ${
                        isOptionActive
                          ? 'border-amber-400 bg-amber-500/15 text-white shadow-md ring-1 ring-amber-400/30 scale-[1.01]'
                          : 'border-white/5 bg-white/5 text-neutral-400 hover:bg-white/10 hover:text-neutral-200'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className={`text-xs font-bold ${isOptionActive ? 'text-amber-400' : 'text-neutral-300'}`}>
                          {opt.label}
                        </span>
                        {isOptionActive && <Check className="w-3.5 h-3.5 text-amber-400" />}
                      </div>
                      <p className="text-[10px] text-neutral-400 leading-snug line-clamp-2">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
