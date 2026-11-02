import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Activity, Gauge, Zap, Volume2, Sparkles } from 'lucide-react';

interface PitchVisualizerProps {
  pitch: string; // 'عالية' | 'متوسطة' | 'منخفضة'
  speed: string; // 'سريعة' | 'متوسطة' | 'بطيئة'
  emotion?: string;
  language?: 'ar' | 'fr';
}

export const PitchVisualizer: React.FC<PitchVisualizerProps> = ({
  pitch,
  speed,
  emotion,
  language = 'ar'
}) => {
  const isAr = language === 'ar';
  const [isPlayingAudition, setIsPlayingAudition] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Derive mathematical and visual metrics from pitch & speed
  const metrics = useMemo(() => {
    // Frequency calculation (Hz approx representation)
    let baseFreq = 220; // Hz
    let pitchLabelAr = 'متوسطة (طبيعية)';
    let pitchLabelFr = 'Moyenne (Naturelle)';
    let pitchColor = 'text-amber-400';
    let pitchBg = 'bg-amber-500/10 border-amber-500/30';
    let waveAmplitude = 24; // px

    if (pitch === 'عالية') {
      baseFreq = 340;
      pitchLabelAr = 'عالية (نبرة مرتفعة / استنكارية / حيوية)';
      pitchLabelFr = 'Aiguë / Élevée (Vive / Interrogative)';
      pitchColor = 'text-rose-400';
      pitchBg = 'bg-rose-500/15 border-rose-500/40';
      waveAmplitude = 32;
    } else if (pitch === 'منخفضة') {
      baseFreq = 140;
      pitchLabelAr = 'منخفضة (جهورية / وقورة / دافئة)';
      pitchLabelFr = 'Grave / Profonde (Solennelle / Chaude)';
      pitchColor = 'text-indigo-400';
      pitchBg = 'bg-indigo-500/15 border-indigo-500/40';
      waveAmplitude = 16;
    }

    // Speed calculation (rate / wavelength factor)
    let speedFactor = 1.0;
    let tempoLabelAr = 'متوسطة (سرد إذاعي متزن)';
    let tempoLabelFr = 'Modérée (Récit posé)';
    let waveCycles = 5;
    let animDuration = 2.4; // seconds per cycle

    if (speed === 'سريعة') {
      speedFactor = 1.45;
      tempoLabelAr = 'سريعة (إعلانات / حوارات خاطفة)';
      tempoLabelFr = 'Rapide (Publicités / Dynamique)';
      waveCycles = 8;
      animDuration = 1.2;
    } else if (speed === 'بطيئة') {
      speedFactor = 0.75;
      tempoLabelAr = 'بطيئة (تأمل / وقفات درامية)';
      tempoLabelFr = 'Lente (Contemplative / Dramatique)';
      waveCycles = 3.2;
      animDuration = 3.6;
    }

    // Tone impact summary
    let toneEffectAr = '';
    let toneEffectFr = '';

    if (pitch === 'عالية' && speed === 'سريعة') {
      toneEffectAr = '⚡ نبرة خاطفة عالية الطاقة والتردد: تلفت الانتباه فوراً، مثالية للشخصيات الكارتونية أو الإعلانات السريعة والتحذيرات العاجلة.';
      toneEffectFr = '⚡ Tonalité percutante et haute fréquence : capte l\'attention immédiate, idéale pour les spots promotionnels et animations.';
    } else if (pitch === 'عالية' && speed === 'بطيئة') {
      toneEffectAr = '❓ نبرة تساؤلية مشدودة: مناسبة لجمل الاستنكار والتعجب مع وقفات صمت تؤكد الحيرة.';
      toneEffectFr = '❓ Interrogation solennelle : accentue l\'indignation et le questionnement dramatique.';
    } else if (pitch === 'منخفضة' && speed === 'بطيئة') {
      toneEffectAr = '📜 نبرة جهورية وقورة وعميقة: إيقاع رزين وضخم يمنح الكلمات مهابة وثقلاً مناسباً للكتب الفكرية والوثائقيات والتعظيم.';
      toneEffectFr = '📜 Timbre grave et solennel : apporte une autorité magistrale, idéal pour les essais, récits historiques et sagesses.';
    } else if (pitch === 'منخفضة' && speed === 'سريعة') {
      toneEffectAr = '🕶️ نبرة رجولية حاسمة سريعة: تعطي انطباع السرية، التحقيق الاستقصائي، أو السرد المشوق المتلاحق.';
      toneEffectFr = '🕶️ Rythme soutenu et voix grave : dynamique d\'enquête, action et suspense narratif.';
    } else {
      toneEffectAr = '🎙️ إيقاع متوازن طبيعي: وضوح مخارج الحروف وانسيابية مريحة للأذن البشرية لأطول مدة استماع.';
      toneEffectFr = '🎙️ Équilibre naturel : clarté optimale d\'articulation pour une écoute fluide et prolongée.';
    }

    return {
      baseFreq,
      pitchLabelAr,
      pitchLabelFr,
      pitchColor,
      pitchBg,
      waveAmplitude,
      speedFactor,
      tempoLabelAr,
      tempoLabelFr,
      waveCycles,
      animDuration,
      toneEffectAr,
      toneEffectFr
    };
  }, [pitch, speed]);

  // Clean AudioContext on unmount
  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Quick Auditory Preview Tone (Safe Web Audio API synthesizer)
  const handleAuditionPitchTone = () => {
    try {
      if (isPlayingAudition) return;

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Configure waveform tone matching pitch & warmth
      osc.type = pitch === 'عالية' ? 'triangle' : pitch === 'منخفضة' ? 'sine' : 'sine';
      osc.frequency.setValueAtTime(metrics.baseFreq, ctx.currentTime);

      // Modulate frequency slightly to mimic human vocal inflection
      osc.frequency.exponentialRampToValueAtTime(metrics.baseFreq * (speed === 'سريعة' ? 1.05 : 0.98), ctx.currentTime + (speed === 'سريعة' ? 0.4 : 0.8));

      // Gentle acoustic envelope
      const now = ctx.currentTime;
      const duration = speed === 'سريعة' ? 0.6 : speed === 'بطيئة' ? 1.3 : 0.9;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration);

      setIsPlayingAudition(true);
      setTimeout(() => {
        setIsPlayingAudition(false);
        ctx.close().catch(() => {});
      }, duration * 1000 + 100);
    } catch (err) {
      console.warn('Web Audio pitch audition preview failed:', err);
      setIsPlayingAudition(false);
    }
  };

  // Generate SVG smooth waveform path based on pitch & speed
  const wavePoints = useMemo(() => {
    const width = 360;
    const height = 70;
    const centerY = height / 2;
    const points: string[] = [];

    const numPoints = 80;
    const cycles = metrics.waveCycles;
    const amp = metrics.waveAmplitude;

    for (let i = 0; i <= numPoints; i++) {
      const x = (i / numPoints) * width;
      // Normal wave combined with a gentle harmonic
      const angle = (i / numPoints) * cycles * Math.PI * 2;
      const y = centerY + Math.sin(angle) * amp * 0.85 + Math.sin(angle * 2) * (amp * 0.25);
      points.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }

    return points.join(' ');
  }, [metrics]);

  return (
    <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-black/80 via-neutral-950/70 to-black/80 p-4 space-y-3 shadow-lg relative overflow-hidden backdrop-blur-sm">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3 border-b border-white/5 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center font-bold text-xs">
            <Activity className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h4 className="text-xs font-extrabold text-white flex items-center gap-1.5">
              <span>{isAr ? 'معاينة الطبقة والسرعة (Pitch & Tempo Visualizer)' : 'Visualiseur de Tonalité & Tempo'}</span>
            </h4>
            <p className="text-[10px] text-neutral-400">
              {isAr ? 'تمثيل بياني مباشر يوضح تأثير الطبقة والسرعة على خامة الصوت' : 'Aperçu graphique en direct de la hauteur et du débit vocal'}
            </p>
          </div>
        </div>

        {/* Audition Tone Button */}
        <button
          type="button"
          onClick={handleAuditionPitchTone}
          disabled={isPlayingAudition}
          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1.5 border shadow-sm ${
            isPlayingAudition
              ? 'bg-amber-400 text-black border-amber-300 font-extrabold animate-pulse'
              : 'bg-white/5 hover:bg-white/10 text-amber-300 border-white/10 hover:border-amber-400/40'
          }`}
          title={isAr ? 'استمع إلى نغمة تردد الطبقة المختارة' : 'Écouter la fréquence'}
        >
          <Volume2 className={`w-3.5 h-3.5 ${isPlayingAudition ? 'animate-bounce' : ''}`} />
          <span>{isPlayingAudition ? (isAr ? 'نغمة...' : 'Ton...') : (isAr ? 'استماع للتردد' : 'Aperçu')}</span>
        </button>
      </div>

      {/* Main Visualizer Area: Dynamic Waveform & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        {/* Animated Waveform Display */}
        <div className="md:col-span-8 bg-black/60 rounded-xl p-3 border border-white/5 relative overflow-hidden flex flex-col justify-between min-h-[90px]">
          {/* Subtle grid lines background */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />

          {/* Top Indicators inside canvas */}
          <div className="flex items-center justify-between text-[10px] font-mono z-10">
            <span className="text-neutral-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
              <span>{isAr ? 'التردد المقدر:' : 'Fréquence :'} <strong className="text-white">{metrics.baseFreq} Hz</strong></span>
            </span>
            <span className="text-neutral-400">
              {isAr ? 'معامل السرعة:' : 'Facteur tempo :'} <strong className="text-amber-400">{metrics.speedFactor}x</strong>
            </span>
          </div>

          {/* SVG Wave */}
          <div className="w-full h-14 flex items-center justify-center my-1 z-10">
            <svg
              viewBox="0 0 360 70"
              className="w-full h-full overflow-visible"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="pitchWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.4" />
                  <stop offset="50%" stopColor={pitch === 'عالية' ? '#f43f5e' : pitch === 'منخفضة' ? '#6366f1' : '#fbbf24'} stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.4" />
                </linearGradient>
              </defs>

              {/* Center baseline */}
              <line x1="0" y1="35" x2="360" y2="35" stroke="#ffffff10" strokeDasharray="3 3" />

              {/* Dynamic Animated Curve */}
              <path
                d={wavePoints}
                fill="none"
                stroke="url(#pitchWaveGrad)"
                strokeWidth={pitch === 'عالية' ? '2.5' : pitch === 'منخفضة' ? '3.5' : '3'}
                strokeLinecap="round"
                className="transition-all duration-300"
              />
            </svg>
          </div>

          {/* Dynamic Frequency Scale Labels */}
          <div className="flex justify-between text-[9px] font-mono text-neutral-500 z-10 pt-1 border-t border-white/5">
            <span>20 Hz ({isAr ? 'قرار عميق' : 'Graves'})</span>
            <span className="text-neutral-400">
              {pitch === 'عالية' ? (isAr ? '↑ صعود طبقي حاد' : 'Haute fréquence') : pitch === 'منخفضة' ? (isAr ? '↓ عمق جهوري' : 'Basse fréquence') : (isAr ? '↔ توازن طبيعي' : 'Fréquence neutre')}
            </span>
            <span>20 kHz ({isAr ? 'جواب حاد' : 'Aigus'})</span>
          </div>
        </div>

        {/* Selected Parameters Badges & Gauges */}
        <div className="md:col-span-4 space-y-2">
          {/* Pitch Badge */}
          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between">
            <div className="space-y-0.5 text-start">
              <span className="text-[10px] text-neutral-400 block font-bold">
                {isAr ? 'طبقة الصوت (Pitch):' : 'Tonalité :'}
              </span>
              <span className={`text-xs font-extrabold ${metrics.pitchColor}`}>
                {pitch}
              </span>
            </div>
            <span className={`text-[9px] px-2 py-0.5 rounded-md font-bold border ${metrics.pitchBg}`}>
              {pitch === 'عالية' ? '+3 st' : pitch === 'منخفضة' ? '-3 st' : '0 st'}
            </span>
          </div>

          {/* Speed Badge */}
          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between">
            <div className="space-y-0.5 text-start">
              <span className="text-[10px] text-neutral-400 block font-bold">
                {isAr ? 'سرعة الإلقاء (Tempo):' : 'Débit vocal :'}
              </span>
              <span className="text-xs font-extrabold text-amber-300">
                {speed}
              </span>
            </div>
            <span className="text-[9px] px-2 py-0.5 rounded-md font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20 font-mono">
              {metrics.speedFactor}x
            </span>
          </div>
        </div>
      </div>

      {/* Tone Impact Descriptive Guidance */}
      <div className="p-2.5 rounded-xl bg-amber-500/5 border border-amber-500/15 flex items-start gap-2">
        <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-[11px] text-neutral-300 leading-relaxed font-sans">
          {isAr ? metrics.toneEffectAr : metrics.toneEffectFr}
        </p>
      </div>
    </div>
  );
};
