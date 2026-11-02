import React, { useState, useMemo } from 'react';
import { 
  Activity, Sparkles, Sliders, CheckCircle2, ChevronDown, 
  HelpCircle, AlertCircle, Play, Heart, Flame, ShieldAlert,
  Radio, PartyPopper, Zap, MessageSquare, Info, Music
} from 'lucide-react';
import { VoiceControls, StudioPreset } from '../types';
import { soundEffectsAndMusicService } from '../services/soundEffectsAndMusicService';
import { ExternalAudioTrack } from './ExternalAudioImporter';
import confetti from 'canvas-confetti';

interface EmotionalSentimentVisualizerProps {
  text: string;
  onApplyPresetRecommendation?: (presetId: string) => void;
  onApplySuggestedControls?: (controls: Partial<VoiceControls>, voiceSuggestion?: string) => void;
  onApplySmartBackgroundMusic?: (track: ExternalAudioTrack) => void;
  language?: 'ar' | 'fr';
}

interface EmotionScore {
  satire: number;     // سخرية وتهكم
  excitement: number; // حماس وإثارة
  anger: number;      // غضب واستنكار
  sadness: number;    // حزن وتأثر
  calm: number;       // هدوء ورسمية
}

interface SegmentAnalysis {
  id: number;
  speaker?: string;
  excerpt: string;
  scores: EmotionScore;
  dominantEmotion: 'satire' | 'excitement' | 'anger' | 'sadness' | 'calm';
  dominantScore: number;
  intensity: number; // 10 to 100
  recommendedTone: {
    emotion: string;
    speed: string;
    pitch: string;
    temp: string;
    presetId: string;
    presetName: string;
  };
}

export const EmotionalSentimentVisualizer: React.FC<EmotionalSentimentVisualizerProps> = ({
  text,
  onApplyPresetRecommendation,
  onApplySuggestedControls,
  onApplySmartBackgroundMusic,
  language = 'ar'
}) => {
  const isAr = language === 'ar';
  const [selectedSegmentId, setSelectedSegmentId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'wave' | 'distribution' | 'segments'>('wave');
  const [appliedFeedback, setAppliedFeedback] = useState<string | null>(null);
  const [isLoadingSmartMusic, setIsLoadingSmartMusic] = useState<boolean>(false);

  // Smart Background Music Generator Handler
  const handleGenerateSmartMusic = async () => {
    if (!onApplySmartBackgroundMusic) return;
    setIsLoadingSmartMusic(true);
    try {
      const matched = soundEffectsAndMusicService.suggestTrackForEmotion(analysis.dominantOverall);
      const url = await soundEffectsAndMusicService.getTrackBlobUrl(matched.id);
      const track: ExternalAudioTrack = {
        id: `smart_music_${matched.id}_${Date.now()}`,
        name: isAr ? matched.nameAr : matched.nameFr,
        url,
        size: 240000,
        duration: matched.duration,
        type: 'audio/wav',
        volume: 0.16, // Optimal ducked level so voice is crisp
        isMuted: false,
        isLoop: true,
        asBackgroundMusic: true
      };
      onApplySmartBackgroundMusic(track);
      confetti({ particleCount: 35, spread: 55, origin: { y: 0.6 } });
      const msg = isAr 
        ? `✨ تم توليد وتثبيت الموسيقى الذكية "${matched.nameAr}" في خط الزمن تلقائياً!` 
        : `Musique IA "${matched.nameFr}" fixée sur la timeline !`;
      setAppliedFeedback(msg);
      setTimeout(() => setAppliedFeedback(null), 3500);
    } catch (err) {
      console.warn('Smart music generation failed', err);
    } finally {
      setIsLoadingSmartMusic(false);
    }
  };

  // Dynamic Text Parsing & Sentiment Analysis
  const analysis = useMemo(() => {
    if (!text || !text.trim()) {
      return {
        segments: [] as SegmentAnalysis[],
        overall: { satire: 20, excitement: 20, anger: 20, sadness: 20, calm: 20 },
        dominantOverall: 'calm' as const,
        recommendation: {
          presetId: 'bouchaib_satire',
          presetName: '🎭 بوشعيب الساخر',
          reasonAr: 'أدخل نصاً لبدء التحليل وتحديد تقلبات المشاعر التفاعلية.',
          reasonFr: 'Entrez un texte pour analyser les fluctuations émotionnelles.'
        }
      };
    }

    // Split text into meaningful segments (by dialogue or line breaks or sentences)
    const rawLines = text
      .split(/\n+/)
      .map(l => l.trim())
      .filter(l => l.length > 5 && !l.startsWith('[مؤثر') && !l.startsWith('---'));

    const segments: SegmentAnalysis[] = [];
    let cumSatire = 0, cumExcitement = 0, cumAnger = 0, cumSadness = 0, cumCalm = 0;

    // Lexicons for political satire, excitement, anger, grief, and calm
    const satireKeywords = ['عفواً', 'نفاخة', 'دليفري', 'تيك آواي', 'تضامن لوجستي', 'مستفة', 'مسطرة', 'كعكة', 'بوشعيب', 'بهلوان', 'تراكتور', 'وهم', 'مسرحية', 'جمالية', 'ذواق', 'العيد الديمقراطي', 'ننظر إلى النصف الممتلئ', 'بياع', 'بالون', 'سريالي', 'عجيب', 'حزبنا'];
    const angerKeywords = ['فضيحة', 'رشاوي', 'تزوير', 'خروقات', 'جريمة', 'أموال', 'شراء الأصوات', 'مؤامرة', 'بكاء وعويل', 'صدمة', 'ذهول', 'استنكار', 'أزمة', 'استقطاب', 'حراسة مشددة', 'تهمة', 'سرقة'];
    const excitementKeywords = ['شغف', 'ديمقراطية', 'ذكاء اصطناعي', 'سرعة', 'فوز', 'تبارك الله', 'فرحة', 'حب', 'حماس', 'عظيم', 'قوة', 'نظام', 'انتصار', 'مليون'];
    const sadnessKeywords = ['فقراء', 'غلاء', 'أسعار', 'معاناة', 'جيوب فارغة', 'شمس أيلول الحارقة', 'عناء', 'طوابير', 'حرمان', 'صبر', 'يأس', 'تنهد'];
    const calmKeywords = ['أهلاً بكم', 'مشاهدينا', 'لقاء خاص', 'نسير مباشرة', 'يسعدني', 'شكراً لك', 'مرحباً', 'توضيحات', 'إدارة', 'مواطنين', 'دراسة', 'رسمي', 'مهنية', 'هدوء'];

    rawLines.forEach((line, index) => {
      let speaker = '';
      let cleanLine = line;

      // Extract speaker if present (e.g. "المذيع (نبيل):" or "المسؤول الحزبي (بوشعيب):")
      const speakerMatch = line.match(/^([^:：]{2,30})[:：](.*)$/);
      if (speakerMatch) {
        speaker = speakerMatch[1].trim();
        cleanLine = speakerMatch[2].trim();
      }

      // Count keyword occurrences
      const lineLower = cleanLine.toLowerCase();

      let scoreSatire = 10;
      let scoreAnger = 10;
      let scoreExcitement = 10;
      let scoreSadness = 5;
      let scoreCalm = 10;

      satireKeywords.forEach(kw => {
        if (lineLower.includes(kw)) scoreSatire += 22;
      });
      angerKeywords.forEach(kw => {
        if (lineLower.includes(kw)) scoreAnger += 22;
      });
      excitementKeywords.forEach(kw => {
        if (lineLower.includes(kw)) scoreExcitement += 18;
      });
      sadnessKeywords.forEach(kw => {
        if (lineLower.includes(kw)) scoreSadness += 18;
      });
      calmKeywords.forEach(kw => {
        if (lineLower.includes(kw)) scoreCalm += 18;
      });

      // Special speaker heuristics
      if (speaker.includes('بوشعيب') || speaker.includes('المسؤول')) {
        scoreSatire += 35;
        scoreCalm += 15;
      } else if (speaker.includes('نبيل') || speaker.includes('المذيع')) {
        scoreAnger += 20;
        scoreCalm += 25;
      }

      const total = scoreSatire + scoreAnger + scoreExcitement + scoreSadness + scoreCalm;
      const pctSatire = Math.round((scoreSatire / total) * 100);
      const pctAnger = Math.round((scoreAnger / total) * 100);
      const pctExcitement = Math.round((scoreExcitement / total) * 100);
      const pctSadness = Math.round((scoreSadness / total) * 100);
      const pctCalm = Math.round((scoreCalm / total) * 100);

      const entries: [keyof EmotionScore, number][] = [
        ['satire', pctSatire],
        ['anger', pctAnger],
        ['excitement', pctExcitement],
        ['sadness', pctSadness],
        ['calm', pctCalm]
      ];
      entries.sort((a, b) => b[1] - a[1]);

      const dominant = entries[0][0];
      const domScore = entries[0][1];

      // Tone recommendation based on dominant emotion
      let recommendedTone = {
        emotion: 'ساخر',
        speed: 'سريعة',
        pitch: 'عالية',
        temp: 'دافئ',
        presetId: 'bouchaib_satire',
        presetName: '🎭 بوشعيب الساخر'
      };

      if (dominant === 'anger') {
        recommendedTone = {
          emotion: 'قوي',
          speed: 'متوسطة',
          pitch: 'متوسطة',
          temp: 'محايد',
          presetId: 'nabil_anchor',
          presetName: '🎙️ نبيل المذيع الجاد'
        };
      } else if (dominant === 'calm') {
        recommendedTone = {
          emotion: 'هادئ',
          speed: 'متوسطة',
          pitch: 'متوسطة',
          temp: 'متوازن',
          presetId: 'nabil_anchor',
          presetName: '🎙️ نبيل المذيع الجاد'
        };
      } else if (dominant === 'excitement') {
        recommendedTone = {
          emotion: 'حماسي',
          speed: 'سريعة',
          pitch: 'عالية',
          temp: 'حار',
          presetId: 'commercial_rush',
          presetName: '📢 إعلان تجاري حماسي'
        };
      } else if (dominant === 'sadness') {
        recommendedTone = {
          emotion: 'درامي',
          speed: 'بطيئة',
          pitch: 'منخفضة',
          temp: 'دافئ',
          presetId: 'epic_narrator',
          presetName: '📖 الراوي الملحمي'
        };
      }

      cumSatire += pctSatire;
      cumAnger += pctAnger;
      cumExcitement += pctExcitement;
      cumSadness += pctSadness;
      cumCalm += pctCalm;

      // Intensity score (for curve height: 25 to 95)
      const intensity = Math.min(Math.max(domScore + (cleanLine.length > 100 ? 15 : 0), 30), 95);

      segments.push({
        id: index + 1,
        speaker,
        excerpt: cleanLine.slice(0, 110) + (cleanLine.length > 110 ? '...' : ''),
        scores: {
          satire: pctSatire,
          anger: pctAnger,
          excitement: pctExcitement,
          sadness: pctSadness,
          calm: pctCalm
        },
        dominantEmotion: dominant,
        dominantScore: domScore,
        intensity,
        recommendedTone
      });
    });

    const segCount = segments.length || 1;
    const avgOverall: EmotionScore = {
      satire: Math.round(cumSatire / segCount),
      anger: Math.round(cumAnger / segCount),
      excitement: Math.round(cumExcitement / segCount),
      sadness: Math.round(cumSadness / segCount),
      calm: Math.round(cumCalm / segCount)
    };

    const overallList = Object.entries(avgOverall) as [keyof EmotionScore, number][];
    overallList.sort((a, b) => b[1] - a[1]);
    const dominantOverall = overallList[0][0];

    // Global recommendation
    let recommendation = {
      presetId: 'bouchaib_satire',
      presetName: '🎭 بوشعيب الساخر (الحقيبة والنفاخات)',
      reasonAr: 'النص مليء بالمفارقات السياسية اللاذعة والتبريرات التهكمية، نوصي بنبرة ساخرة وسرعة سريعة وطبقة صوتية بارزة.',
      reasonFr: 'Texte à forte charge satirique, nous recommandons le profil Bouchaib.'
    };

    if (dominantOverall === 'anger') {
      recommendation = {
        presetId: 'nabil_anchor',
        presetName: '🎙️ نبيل المذيع الجاد (أخبار عاجلة)',
        reasonAr: 'النص يحمل طابع استجواب إعلامي واستنكار للفضائح، نوصي بنبرة رسمية وقورة وقوية مع وقفات تحقيقية.',
        reasonFr: 'Ton d\'enquête sérieux et solennel recommandé.'
      };
    } else if (dominantOverall === 'calm') {
      recommendation = {
        presetId: 'nabil_anchor',
        presetName: '🎙️ نبيل المذيع الجاد (أخبار عاجلة)',
        reasonAr: 'طابع حواري رصين متزن، نوصي بصوت إعلامي هادئ ومتوازن.',
        reasonFr: 'Ton mesuré et professionnel recommandé.'
      };
    }

    return {
      segments,
      overall: avgOverall,
      dominantOverall,
      recommendation
    };
  }, [text]);

  const activeSegment = selectedSegmentId !== null 
    ? analysis.segments.find(s => s.id === selectedSegmentId) 
    : analysis.segments[0];

  const handleApplySegmentRecommendation = (seg: SegmentAnalysis) => {
    if (onApplySuggestedControls) {
      onApplySuggestedControls(
        {
          emotion: seg.recommendedTone.emotion,
          speed: seg.recommendedTone.speed,
          pitch: seg.recommendedTone.pitch,
          temp: seg.recommendedTone.temp
        },
        seg.recommendedTone.presetName
      );
    }
    if (onApplyPresetRecommendation) {
      onApplyPresetRecommendation(seg.recommendedTone.presetId);
    }

    setAppliedFeedback(language === 'ar'
      ? `تم تفعيل إعدادات نبرة: ${seg.recommendedTone.presetName}!`
      : `Paramètres appliqués : ${seg.recommendedTone.presetName}!`
    );
    setTimeout(() => setAppliedFeedback(null), 2500);
  };

  const getEmotionColor = (emotion: string) => {
    switch (emotion) {
      case 'satire': return { hex: '#d946ef', name: 'سخرية وتهكم', bg: 'bg-fuchsia-500/20', text: 'text-fuchsia-400', border: 'border-fuchsia-500/40' };
      case 'anger': return { hex: '#f43f5e', name: 'غضب واستنكار', bg: 'bg-rose-500/20', text: 'text-rose-400', border: 'border-rose-500/40' };
      case 'excitement': return { hex: '#f59e0b', name: 'حماس وإثارة', bg: 'bg-amber-500/20', text: 'text-amber-400', border: 'border-amber-500/40' };
      case 'sadness': return { hex: '#38bdf8', name: 'حزن وتأثر', bg: 'bg-sky-500/20', text: 'text-sky-400', border: 'border-sky-500/40' };
      case 'calm': return { hex: '#10b981', name: 'هدوء ووقار', bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/40' };
      default: return { hex: '#eab308', name: 'متوازن', bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/40' };
    }
  };

  // SVG dimensions for the interactive wave curve
  const svgWidth = 800;
  const svgHeight = 220;
  const paddingX = 40;
  const paddingY = 30;

  const points = analysis.segments.map((seg, i) => {
    const totalSegs = Math.max(analysis.segments.length - 1, 1);
    const x = paddingX + (i / totalSegs) * (svgWidth - paddingX * 2);
    // Y inverted: 100% intensity is at top (paddingY), 0% is at bottom (svgHeight - paddingY)
    const y = svgHeight - paddingY - (seg.intensity / 100) * (svgHeight - paddingY * 2);
    return { x, y, seg };
  });

  // Build SVG path
  let pathD = '';
  if (points.length === 1) {
    pathD = `M ${points[0].x} ${points[0].y}`;
  } else if (points.length > 1) {
    pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cpX = (p0.x + p1.x) / 2;
      pathD += ` C ${cpX} ${p0.y}, ${cpX} ${p1.y}, ${p1.x} ${p1.y}`;
    }
  }

  const fillD = points.length > 1
    ? `${pathD} L ${points[points.length - 1].x} ${svgHeight - 10} L ${points[0].x} ${svgHeight - 10} Z`
    : '';

  return (
    <section className="w-full rounded-[32px] glass-3d p-6 md:p-8 space-y-6 border border-fuchsia-500/30 relative overflow-hidden text-right">
      
      {/* Background Ambience */}
      <div className="absolute top-0 left-10 w-72 h-40 bg-fuchsia-500/10 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 right-10 w-72 h-40 bg-amber-500/10 blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-fuchsia-500/20 text-fuchsia-400 border border-fuchsia-500/30">
              <Activity className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-base md:text-lg font-extrabold text-white flex items-center gap-2">
                <span>{language === 'ar' ? 'تحليل النبرة العاطفية للنص (Emotional Sentiment Wave)' : 'Analyse du Flux Émotionnel'}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-fuchsia-500 text-black">
                  Interactive AI Radar
                </span>
              </h3>
              <p className="text-xs text-neutral-400">
                {language === 'ar' 
                  ? 'رسم بياني تفاعلي يرصد تقلبات المشاعر (سخرية، حماس، غضب، هدوء) عبر مقاطع النص لتوجيه ضبط إعدادات الصوت.'
                  : 'Visualisation dynamique des fluctuations émotionnelles pour adapter vitesse, ton et émotion.'}
              </p>
            </div>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-1.5 bg-neutral-900/80 p-1.5 rounded-2xl border border-white/10">
          <button
            onClick={() => setViewMode('wave')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              viewMode === 'wave' 
                ? 'bg-fuchsia-500 text-black shadow-md font-extrabold' 
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            📈 {language === 'ar' ? 'منحنى التقلبات' : 'Courbe'}
          </button>
          <button
            onClick={() => setViewMode('distribution')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              viewMode === 'distribution' 
                ? 'bg-fuchsia-500 text-black shadow-md font-extrabold' 
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            📊 {language === 'ar' ? 'توزيع النسب' : 'Distribution'}
          </button>
          <button
            onClick={() => setViewMode('segments')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              viewMode === 'segments' 
                ? 'bg-fuchsia-500 text-black shadow-md font-extrabold' 
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            💬 {language === 'ar' ? `المقاطع (${analysis.segments.length})` : 'Segments'}
          </button>
        </div>
      </div>

      {/* Direct AI Preset Recommendation Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-fuchsia-950/40 via-amber-950/30 to-neutral-950 border border-amber-500/30 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold text-amber-300">
                {language === 'ar' ? 'التوجيه الصوتي الذكي المقترح:' : 'Recommandation Studio :'}
              </span>
              <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-amber-500 text-black">
                {analysis.recommendation.presetName}
              </span>
              <span className="text-[11px] text-neutral-400 font-mono">
                (طابع {getEmotionColor(analysis.dominantOverall).name} غالب)
              </span>
            </div>
            <p className="text-[11px] text-neutral-300">
              {language === 'ar' ? analysis.recommendation.reasonAr : analysis.recommendation.reasonFr}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {onApplySmartBackgroundMusic && (
            <button
              type="button"
              disabled={isLoadingSmartMusic}
              onClick={handleGenerateSmartMusic}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-md shadow-purple-500/20 transition-all flex items-center gap-2 hover:scale-105 active:scale-95 disabled:opacity-50"
              title={isAr ? 'توليد واختيار موسيقى خلفية ذكية تلائم عاطفة النص وتثبيتها في خط الزمن' : 'Générer musique IA'}
            >
              {isLoadingSmartMusic ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Music className="w-3.5 h-3.5 text-purple-200" />
              )}
              <span>{isAr ? '🎵 موسيقى خلفية ذكية للنص' : '🎵 Musique IA'}</span>
            </button>
          )}

          <button
            onClick={() => {
              if (onApplyPresetRecommendation) {
                onApplyPresetRecommendation(analysis.recommendation.presetId);
              }
              setAppliedFeedback(language === 'ar' 
                ? `تم تطبيق قالب "${analysis.recommendation.presetName}" بنجاح!` 
                : `Preset activé !`
              );
              setTimeout(() => setAppliedFeedback(null), 2500);
            }}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs shadow-md shadow-amber-500/20 transition-all flex items-center gap-2 hover:scale-105 active:scale-95"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'تطبيق هذا القالب المقترح بضغطة زر' : 'Appliquer ce preset'}</span>
          </button>
        </div>
      </div>

      {appliedFeedback && (
        <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{appliedFeedback}</span>
        </div>
      )}

      {/* VIEW 1: INTERACTIVE EMOTIONAL OSCILLATION WAVE */}
      {viewMode === 'wave' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-neutral-400 px-2">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-fuchsia-400 animate-ping"></span>
              <span>انقر على أي نقطة في المنحنى لاستعراض نبرة المقطع وتطبيق الإعدادات المناسبة</span>
            </span>
            <span className="font-mono text-[11px]">
              {analysis.segments.length} {language === 'ar' ? 'محطات حوارية وشعورية' : 'points d\'ancrage'}
            </span>
          </div>

          <div className="relative w-full overflow-x-auto bg-neutral-950/80 rounded-2xl border border-white/10 p-3 shadow-inner">
            <svg 
              viewBox={`0 0 ${svgWidth} ${svgHeight}`} 
              className="w-full h-56 select-none"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="waveGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="25%" stopColor="#d946ef" />
                  <stop offset="50%" stopColor="#f59e0b" />
                  <stop offset="75%" stopColor="#f43f5e" />
                  <stop offset="100%" stopColor="#d946ef" />
                </linearGradient>
                <linearGradient id="waveFill" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#d946ef" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#d946ef" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              <line x1={paddingX} y1={paddingY} x2={svgWidth - paddingX} y2={paddingY} stroke="rgba(255,255,255,0.06)" strokeDasharray="4 4" />
              <line x1={paddingX} y1={svgHeight / 2} x2={svgWidth - paddingX} y2={svgHeight / 2} stroke="rgba(255,255,255,0.06)" strokeDasharray="4 4" />
              <line x1={paddingX} y1={svgHeight - paddingY} x2={svgWidth - paddingX} y2={svgHeight - paddingY} stroke="rgba(255,255,255,0.08)" />

              {/* Intensity Axis Labels */}
              <text x={svgWidth - 10} y={paddingY + 4} fill="#888" fontSize="10" textAnchor="end" fontFamily="monospace">ذروة التأثير (100%)</text>
              <text x={svgWidth - 10} y={svgHeight / 2 + 3} fill="#666" fontSize="10" textAnchor="end" fontFamily="monospace">متوسط (50%)</text>
              <text x={svgWidth - 10} y={svgHeight - paddingY + 3} fill="#444" fontSize="10" textAnchor="end" fontFamily="monospace">هدوء (0%)</text>

              {/* Fill under curve */}
              {fillD && <path d={fillD} fill="url(#waveFill)" />}

              {/* Main Oscillation Curve */}
              {pathD && (
                <path 
                  d={pathD} 
                  fill="none" 
                  stroke="url(#waveGradient)" 
                  strokeWidth="3.5" 
                  strokeLinecap="round"
                  className="filter drop-shadow-[0_0_8px_rgba(217,70,239,0.5)]"
                />
              )}

              {/* Interactive Node Circles */}
              {points.map(({ x, y, seg }) => {
                const isSelected = selectedSegmentId === seg.id;
                const emoCol = getEmotionColor(seg.dominantEmotion);

                return (
                  <g 
                    key={seg.id} 
                    className="cursor-pointer transition-transform hover:scale-125"
                    onClick={() => setSelectedSegmentId(seg.id)}
                  >
                    {/* Pulsing ring on selected */}
                    {isSelected && (
                      <circle 
                        cx={x} 
                        cy={y} 
                        r="14" 
                        fill="none" 
                        stroke={emoCol.hex} 
                        strokeWidth="2" 
                        className="animate-ping opacity-75"
                      />
                    )}
                    {/* Node shadow halo */}
                    <circle 
                      cx={x} 
                      cy={y} 
                      r={isSelected ? "9" : "6"} 
                      fill={isSelected ? emoCol.hex : "#0a0a0a"} 
                      stroke={emoCol.hex} 
                      strokeWidth={isSelected ? "3" : "2"}
                    />
                    {/* Node label */}
                    <text 
                      x={x} 
                      y={y - 12} 
                      fill={isSelected ? '#fff' : '#aaa'} 
                      fontSize="9" 
                      textAnchor="middle" 
                      fontWeight={isSelected ? 'bold' : 'normal'}
                      fontFamily="monospace"
                    >
                      {seg.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Interactive Inspection Card for Selected Segment */}
          {activeSegment && (
            <div className="p-5 rounded-2xl bg-neutral-900 border border-fuchsia-500/40 space-y-4 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-1 rounded-lg bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30 text-xs font-mono font-bold">
                    المحطة #{activeSegment.id}
                  </span>
                  {activeSegment.speaker && (
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold">
                      {activeSegment.speaker}
                    </span>
                  )}
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${getEmotionColor(activeSegment.dominantEmotion).bg} ${getEmotionColor(activeSegment.dominantEmotion).text}`}>
                    النبرة الغالبة: {getEmotionColor(activeSegment.dominantEmotion).name} ({activeSegment.dominantScore}%)
                  </span>
                </div>

                <button
                  onClick={() => handleApplySegmentRecommendation(activeSegment)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-amber-500 hover:from-fuchsia-500 hover:to-amber-400 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5 hover:scale-105 active:scale-95"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>تطبيق إعدادات هذه النبرة فوراً على الاستوديو</span>
                </button>
              </div>

              {/* Excerpt */}
              <div className="p-3.5 rounded-xl bg-neutral-950/80 border border-white/5 text-xs text-neutral-200 leading-relaxed font-sans">
                "{activeSegment.excerpt}"
              </div>

              {/* Breakdown of this segment & recommended tone settings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Tone settings suggestion */}
                <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-2">
                  <div className="text-[11px] font-bold text-neutral-400 flex items-center justify-between">
                    <span>الإعدادات الصوتية الموصى بها لهذا المقطع:</span>
                    <span className="text-amber-400 font-bold">{activeSegment.recommendedTone.presetName}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-mono">
                    <div className="p-1.5 rounded-lg bg-neutral-900 border border-white/5">
                      <span className="block text-neutral-500">نبرة</span>
                      <span className="font-bold text-amber-300">{activeSegment.recommendedTone.emotion}</span>
                    </div>
                    <div className="p-1.5 rounded-lg bg-neutral-900 border border-white/5">
                      <span className="block text-neutral-500">سرعة</span>
                      <span className="font-bold text-blue-300">{activeSegment.recommendedTone.speed}</span>
                    </div>
                    <div className="p-1.5 rounded-lg bg-neutral-900 border border-white/5">
                      <span className="block text-neutral-500">طبقة</span>
                      <span className="font-bold text-purple-300">{activeSegment.recommendedTone.pitch}</span>
                    </div>
                    <div className="p-1.5 rounded-lg bg-neutral-900 border border-white/5">
                      <span className="block text-neutral-500">حرارة</span>
                      <span className="font-bold text-emerald-300">{activeSegment.recommendedTone.temp}</span>
                    </div>
                  </div>
                </div>

                {/* Score meters for this segment */}
                <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-2">
                  <div className="text-[11px] font-bold text-neutral-400">توزيع المشاعر في هذه الفقرة:</div>
                  <div className="space-y-1.5">
                    {[
                      { key: 'satire', label: 'سخرية وتهكم', val: activeSegment.scores.satire, color: 'bg-fuchsia-500' },
                      { key: 'anger', label: 'غضب واستنكار', val: activeSegment.scores.anger, color: 'bg-rose-500' },
                      { key: 'excitement', label: 'حماس وإثارة', val: activeSegment.scores.excitement, color: 'bg-amber-500' },
                      { key: 'calm', label: 'هدوء ووقار', val: activeSegment.scores.calm, color: 'bg-emerald-500' }
                    ].map(item => (
                      <div key={item.key} className="flex items-center gap-2 text-[10px] font-mono">
                        <span className="w-20 text-neutral-400 text-right">{item.label}</span>
                        <div className="flex-1 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                          <div className={`h-full ${item.color} rounded-full transition-all`} style={{ width: `${item.val}%` }}></div>
                        </div>
                        <span className="w-8 text-left text-neutral-300">{item.val}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: OVERALL EMOTION DISTRIBUTION BARS */}
      {viewMode === 'distribution' && (
        <div className="space-y-6 p-4 rounded-2xl bg-neutral-950/60 border border-white/10">
          <h4 className="text-xs font-bold text-amber-400 uppercase tracking-widest text-center">
            توزيع الطابع العاطفي الإجمالي على كامل النص
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              {[
                { key: 'satire', label: '🎭 سخرية وتهكم سياسي (Satire)', val: analysis.overall.satire, color: 'from-fuchsia-500 to-pink-600', badge: 'text-fuchsia-400' },
                { key: 'anger', label: '⚡ غضب واستنكار إعلامي (Anger / Outrage)', val: analysis.overall.anger, color: 'from-rose-500 to-red-600', badge: 'text-rose-400' },
                { key: 'excitement', label: '🔥 حماس وطاقة سريعة (Excitement)', val: analysis.overall.excitement, color: 'from-amber-400 to-orange-500', badge: 'text-amber-400' },
                { key: 'calm', label: '🌿 هدوء ورسمية ووقار (Calm / Dignity)', val: analysis.overall.calm, color: 'from-emerald-500 to-teal-600', badge: 'text-emerald-400' },
                { key: 'sadness', label: '💧 حزن وتأثر إنساني (Sadness)', val: analysis.overall.sadness, color: 'from-sky-400 to-blue-600', badge: 'text-sky-400' }
              ].map(item => (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-neutral-300">{item.label}</span>
                    <span className={`font-mono font-extrabold ${item.badge}`}>{item.val}%</span>
                  </div>
                  <div className="w-full h-3 bg-neutral-900 rounded-full overflow-hidden p-0.5 border border-white/5">
                    <div 
                      className={`h-full rounded-full bg-gradient-to-r ${item.color} transition-all duration-700`}
                      style={{ width: `${item.val}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>

            {/* Insight card */}
            <div className="p-6 rounded-2xl bg-neutral-900 border border-white/10 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <h5 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>الخلاصة الإخراجية للمكساج الصوتي</span>
                </h5>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  يظهر التحليل أن النص يحتوي على تركيز بنسبة <span className="text-fuchsia-400 font-bold">{analysis.overall.satire}% للسخرية والتهكم</span> ممتزجة مع <span className="text-rose-400 font-bold">{analysis.overall.anger}% من الاستنكار الحواري</span>. 
                  هذا النمط يتطلب تضخيماً في مخارج الحروف، ووقفات تهكمية، وسرعة إلقاء مرتفعة تعكس الثقة والتهرب الذكي من التهم.
                </p>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                <span className="text-xs text-neutral-400">القالب الأمثل الموصى به:</span>
                <span className="px-3 py-1 rounded-xl bg-amber-500 text-black text-xs font-extrabold">
                  {analysis.recommendation.presetName}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: SEGMENTS DIALOGUE LIST */}
      {viewMode === 'segments' && (
        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {analysis.segments.map(seg => {
            const emoCol = getEmotionColor(seg.dominantEmotion);
            const isSelected = selectedSegmentId === seg.id;

            return (
              <div
                key={seg.id}
                onClick={() => setSelectedSegmentId(seg.id)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                  isSelected 
                    ? 'border-fuchsia-500 bg-fuchsia-950/30 shadow-lg' 
                    : 'border-white/5 bg-neutral-950/60 hover:bg-neutral-900'
                }`}
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-neutral-400 font-bold">
                      #{seg.id}
                    </span>
                    {seg.speaker && (
                      <span className="text-xs font-bold text-amber-300">
                        {seg.speaker}
                      </span>
                    )}
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${emoCol.bg} ${emoCol.text}`}>
                      {emoCol.name} ({seg.dominantScore}%)
                    </span>
                  </div>
                  <p className="text-xs text-neutral-300 line-clamp-2">
                    {seg.excerpt}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleApplySegmentRecommendation(seg);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-amber-500 hover:text-black text-xs font-bold text-neutral-300 transition-all flex items-center gap-1"
                  >
                    <Sliders className="w-3 h-3" />
                    <span>تطبيق النبرة</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
