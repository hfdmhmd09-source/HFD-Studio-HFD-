import React, { useState, useRef, useEffect } from 'react';
import { VoiceProfile, DialectInfo, VoiceField, DIALECTS, getBaseVoiceForType } from '../constants';
import { VoiceControls } from '../types';
import { savioService } from '../services/geminiService';
import { 
  Columns, Play, Pause, RotateCcw, Download, Sparkles, 
  Check, Volume2, ArrowRightLeft, Sliders, Mic, Award,
  Flame, CheckCircle2, Copy, Upload, FileAudio
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface VoiceCompareTrack {
  id: 'A' | 'B';
  voiceName: string;
  dialectId: string;
  voiceType: string;
  gender: string;
  category: string;
  audioBlobUrl: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isGenerating: boolean;
  volume: number;
  controls: VoiceControls;
  isExternalFile?: boolean;
}

interface VoiceABTestingStudioProps {
  currentText: string;
  language?: 'ar' | 'fr';
  importedExternalTrack?: { name: string; url: string; duration: number } | null;
  onAdoptVoice?: (voiceSettings: {
    dialectId: string;
    voiceName: string;
    voiceType: string;
    gender: string;
    controls: VoiceControls;
  }) => void;
}

export const VoiceABTestingStudio: React.FC<VoiceABTestingStudioProps> = ({
  currentText,
  language = 'ar',
  importedExternalTrack,
  onAdoptVoice
}) => {
  const isAr = language === 'ar';

  // All voices available for flat picker
  const allProfiles = DIALECTS.flatMap(d => d.profiles.map(p => ({
    ...p,
    dialectId: d.id,
    dialectTitle: d.title
  })));

  // Track A State (Default: سامر - رصين رسمي أو بوشعيب)
  const [trackA, setTrackA] = useState<VoiceCompareTrack>({
    id: 'A',
    voiceName: 'سامر',
    dialectId: 'fusha',
    voiceType: 'بالغ',
    gender: 'ذكر',
    category: 'رسمي وإخباري',
    audioBlobUrl: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    isGenerating: false,
    volume: 1,
    controls: {
      temp: 'محايد',
      emotion: 'قوي',
      speed: 'متوسطة',
      depth: 'عميقة',
      pitch: 'متوسطة',
      drama: 'قوي'
    }
  });

  // Track B State (Default: يوسف - وثائقي عميق)
  const [trackB, setTrackB] = useState<VoiceCompareTrack>({
    id: 'B',
    voiceName: 'يوسف',
    dialectId: 'egyptian',
    voiceType: 'بالغ',
    gender: 'ذكر',
    category: 'وثائقي قوي',
    audioBlobUrl: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    isGenerating: false,
    volume: 1,
    controls: {
      temp: 'دافئ',
      emotion: 'درامي',
      speed: 'متوسطة',
      depth: 'عميقة',
      pitch: 'منخفضة',
      drama: 'مؤثر'
    }
  });

  const [compareScript, setCompareScript] = useState<string>(() => {
    return currentText && currentText.trim()
      ? currentText
      : "أهلاً بكم مشاهدينا في هذا اللقاء الاستثنائي؛ حيث تمتزج الدقة الاستقصائية بالرؤية الفنية لتقديم أرقى تجربة صوتية بالذكاء الاصطناعي.";
  });

  const [activePlayback, setActivePlayback] = useState<'A' | 'B' | 'both' | null>(null);
  const [winnerVote, setWinnerVote] = useState<'A' | 'B' | null>(null);

  // Audio HTML elements refs
  const audioRefA = useRef<HTMLAudioElement | null>(null);
  const audioRefB = useRef<HTMLAudioElement | null>(null);

  // Sync script when currentText changes externally if empty
  useEffect(() => {
    if (currentText && currentText.trim() && compareScript.length < 10) {
      setCompareScript(currentText);
    }
  }, [currentText]);

  // Sync external imported track when passed
  useEffect(() => {
    if (importedExternalTrack) {
      setTrackB(prev => ({
        ...prev,
        voiceName: `ملف خارجي (${importedExternalTrack.name})`,
        category: 'صوت خارجي مستورد',
        audioBlobUrl: importedExternalTrack.url,
        duration: importedExternalTrack.duration,
        isExternalFile: true,
        isPlaying: false,
        currentTime: 0
      }));
    }
  }, [importedExternalTrack]);

  // Audio Event Listeners for Track A
  useEffect(() => {
    const el = audioRefA.current;
    if (!el) return;
    const onTime = () => setTrackA(prev => ({ ...prev, currentTime: el.currentTime }));
    const onMeta = () => setTrackA(prev => ({ ...prev, duration: el.duration || 0 }));
    const onEnd = () => {
      setTrackA(prev => ({ ...prev, isPlaying: false, currentTime: 0 }));
      if (activePlayback === 'A') setActivePlayback(null);
    };

    el.addEventListener('timeupdate', onTime);
    el.addEventListener('loadedmetadata', onMeta);
    el.addEventListener('ended', onEnd);
    return () => {
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('loadedmetadata', onMeta);
      el.removeEventListener('ended', onEnd);
    };
  }, [trackA.audioBlobUrl, activePlayback]);

  // Audio Event Listeners for Track B
  useEffect(() => {
    const el = audioRefB.current;
    if (!el) return;
    const onTime = () => setTrackB(prev => ({ ...prev, currentTime: el.currentTime }));
    const onMeta = () => setTrackB(prev => ({ ...prev, duration: el.duration || 0 }));
    const onEnd = () => {
      setTrackB(prev => ({ ...prev, isPlaying: false, currentTime: 0 }));
      if (activePlayback === 'B') setActivePlayback(null);
    };

    el.addEventListener('timeupdate', onTime);
    el.addEventListener('loadedmetadata', onMeta);
    el.addEventListener('ended', onEnd);
    return () => {
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('loadedmetadata', onMeta);
      el.removeEventListener('ended', onEnd);
    };
  }, [trackB.audioBlobUrl, activePlayback]);

  // Generate Audio for Track A or Track B
  const generateTrackAudio = async (trackId: 'A' | 'B') => {
    const track = trackId === 'A' ? trackA : trackB;
    const setTrack = trackId === 'A' ? setTrackA : setTrackB;

    if (!compareScript.trim()) return;

    setTrack(prev => ({ ...prev, isGenerating: true }));

    try {
      const performanceNote = `الصوت: ${track.voiceName} (${track.gender}) | النبرة: ${track.controls.emotion} | السرعة: ${track.controls.speed} | العمق: ${track.controls.depth} | الطبقة: ${track.controls.pitch} | الحرارة: ${track.controls.temp}`;
      const baseVoice = getBaseVoiceForType(track.voiceType, track.gender);

      const url = await savioService.generateVoiceOver(
        compareScript,
        baseVoice,
        performanceNote,
        track.dialectId === 'french' ? 'fr' : 'ar'
      );

      setTrack(prev => ({
        ...prev,
        audioBlobUrl: url,
        isGenerating: false,
        currentTime: 0
      }));
    } catch (err) {
      console.error(`Error generating Track ${trackId} audio:`, err);
      setTrack(prev => ({ ...prev, isGenerating: false }));
    }
  };

  // Generate Both A and B simultaneously
  const generateBothTracks = async () => {
    await Promise.all([
      generateTrackAudio('A'),
      generateTrackAudio('B')
    ]);
  };

  // Play/Pause individual track
  const togglePlayTrack = (trackId: 'A' | 'B') => {
    if (trackId === 'A') {
      const elA = audioRefA.current;
      const elB = audioRefB.current;
      if (!elA) return;

      if (trackA.isPlaying) {
        elA.pause();
        setTrackA(prev => ({ ...prev, isPlaying: false }));
        setActivePlayback(null);
      } else {
        // Stop B if playing
        if (elB && trackB.isPlaying) {
          elB.pause();
          setTrackB(prev => ({ ...prev, isPlaying: false }));
        }
        elA.play().catch(e => console.warn(e));
        setTrackA(prev => ({ ...prev, isPlaying: true }));
        setActivePlayback('A');
      }
    } else {
      const elA = audioRefA.current;
      const elB = audioRefB.current;
      if (!elB) return;

      if (trackB.isPlaying) {
        elB.pause();
        setTrackB(prev => ({ ...prev, isPlaying: false }));
        setActivePlayback(null);
      } else {
        // Stop A if playing
        if (elA && trackA.isPlaying) {
          elA.pause();
          setTrackA(prev => ({ ...prev, isPlaying: false }));
        }
        elB.play().catch(e => console.warn(e));
        setTrackB(prev => ({ ...prev, isPlaying: true }));
        setActivePlayback('B');
      }
    }
  };

  // Switch playback between A and B instantly at the same timestamp (A/B Toggle)
  const instantToggleBetweenAandB = () => {
    const elA = audioRefA.current;
    const elB = audioRefB.current;
    if (!elA || !elB) return;

    if (trackA.isPlaying) {
      const currentTime = elA.currentTime;
      elA.pause();
      setTrackA(prev => ({ ...prev, isPlaying: false }));
      
      elB.currentTime = currentTime;
      elB.play().catch(e => console.warn(e));
      setTrackB(prev => ({ ...prev, isPlaying: true }));
      setActivePlayback('B');
    } else if (trackB.isPlaying) {
      const currentTime = elB.currentTime;
      elB.pause();
      setTrackB(prev => ({ ...prev, isPlaying: false }));

      elA.currentTime = currentTime;
      elA.play().catch(e => console.warn(e));
      setTrackA(prev => ({ ...prev, isPlaying: true }));
      setActivePlayback('A');
    } else {
      // Start A
      elA.play().catch(e => console.warn(e));
      setTrackA(prev => ({ ...prev, isPlaying: true }));
      setActivePlayback('A');
    }
  };

  // Quick preset voice pairs for testing
  const quickTestPairs = [
    {
      title: isAr ? 'سامر (رصين) vs يوسف (وثائقي)' : 'Samer (Neutre) vs Youssef (Doc)',
      voiceA: { name: 'سامر', dialect: 'fusha', type: 'بالغ', gender: 'ذكر', emotion: 'قوي', speed: 'متوسطة' },
      voiceB: { name: 'يوسف', dialect: 'egyptian', type: 'بالغ', gender: 'ذكر', emotion: 'درامي', speed: 'متوسطة' }
    },
    {
      title: isAr ? 'بوشعيب (ساخر) vs كبور (شعبي)' : 'Bouchaib (Satire) vs Kabbour (Populaire)',
      voiceA: { name: 'بوشعيب (المسؤول بياع النفاخات)', dialect: 'moroccan', type: 'شخصية كارتونية', gender: 'ذكر', emotion: 'ساخر', speed: 'سريعة' },
      voiceB: { name: 'كبور الساخر (البهلوان وشاهد الكعكة)', dialect: 'moroccan', type: 'شخصية كارتونية', gender: 'ذكر', emotion: 'حماسي', speed: 'سريعة' }
    },
    {
      title: isAr ? 'لوجين (طفلة فرحة) vs ريم (أنثوي تسويقي)' : 'Lujain (Enfant) vs Rim (Marketing)',
      voiceA: { name: 'لوجين (طفلة ممتنة وسعيدة)', dialect: 'fusha', type: 'شخصية كارتونية', gender: 'أنثى', emotion: 'حماسي', speed: 'متوسطة' },
      voiceB: { name: 'ريم', dialect: 'moroccan', type: 'بالغ', gender: 'أنثى', emotion: 'قوي', speed: 'سريعة' }
    },
    {
      title: isAr ? 'Julien (فرنسي) vs يوسف (وثائقي)' : 'Julien (FR) vs Youssef (Doc)',
      voiceA: { name: 'Julien', dialect: 'french', type: 'بالغ', gender: 'ذكر', emotion: 'هادئ', speed: 'متوسطة' },
      voiceB: { name: 'يوسف (وثائقي استقصائي)', dialect: 'fusha', type: 'بالغ', gender: 'ذكر', emotion: 'درامي', speed: 'متوسطة' }
    }
  ];

  const applyTestPair = (pair: typeof quickTestPairs[0]) => {
    setTrackA(prev => ({
      ...prev,
      voiceName: pair.voiceA.name,
      dialectId: pair.voiceA.dialect,
      voiceType: pair.voiceA.type,
      gender: pair.voiceA.gender,
      controls: { ...prev.controls, emotion: pair.voiceA.emotion, speed: pair.voiceA.speed }
    }));
    setTrackB(prev => ({
      ...prev,
      voiceName: pair.voiceB.name,
      dialectId: pair.voiceB.dialect,
      voiceType: pair.voiceB.type,
      gender: pair.voiceB.gender,
      controls: { ...prev.controls, emotion: pair.voiceB.emotion, speed: pair.voiceB.speed }
    }));
  };

  const handleAdoptWinner = (winnerTrack: VoiceCompareTrack) => {
    setWinnerVote(winnerTrack.id);
    confetti({ particleCount: 70, spread: 80, origin: { y: 0.6 } });
    if (onAdoptVoice) {
      onAdoptVoice({
        dialectId: winnerTrack.dialectId,
        voiceName: winnerTrack.voiceName,
        voiceType: winnerTrack.voiceType,
        gender: winnerTrack.gender,
        controls: winnerTrack.controls
      });
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <section className="w-full glass-3d rounded-[36px] p-6 md:p-8 space-y-6 border border-cyan-500/30 relative overflow-hidden text-right">
      
      {/* Background Ambience */}
      <div className="absolute top-0 right-10 w-96 h-40 bg-cyan-500/10 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 left-10 w-96 h-40 bg-purple-500/10 blur-3xl pointer-events-none"></div>

      {/* Hidden audio elements */}
      {trackA.audioBlobUrl && <audio ref={audioRefA} src={trackA.audioBlobUrl} preload="auto" />}
      {trackB.audioBlobUrl && <audio ref={audioRefB} src={trackB.audioBlobUrl} preload="auto" />}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 text-cyan-400 border border-cyan-500/40 shadow-lg">
            <Columns className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base md:text-xl font-extrabold text-white">
                {isAr ? 'مقارنة الأصوات (A/B Voice Testing)' : 'Comparateur Vocal A/B Testing'}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-400 text-black">
                Side-by-Side
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              {isAr 
                ? 'قارن بين أداء مؤديين صوتيين لنفس النص وجرب النبرة والسرعة المختلفة لاختيار الصوت الفائز لاعتماده في الاستوديو.'
                : 'Générez et comparez deux comédiens voix off avec le même texte côte à côte.'}
            </p>
          </div>
        </div>

        {/* Global Action: Generate Both + Switch Button */}
        <div className="flex items-center gap-2 flex-wrap">
          {(trackA.audioBlobUrl || trackB.audioBlobUrl) && (
            <button
              onClick={instantToggleBetweenAandB}
              className="px-4 py-2 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md transition-all hover:scale-105 active:scale-95"
              title={isAr ? 'التبديل اللحظي بين الصوت A والصوت B عند نفس الثانية' : 'Basculer instantanément entre A et B'}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>{isAr ? 'تبديل فوري A ⇋ B' : 'Toggle Instantané A/B'}</span>
            </button>
          )}

          <button
            onClick={generateBothTracks}
            disabled={trackA.isGenerating || trackB.isGenerating || !compareScript.trim()}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-black font-extrabold text-xs shadow-lg shadow-cyan-500/20 transition-all flex items-center gap-2 hover:scale-105 active:scale-95 disabled:opacity-40"
          >
            {trackA.isGenerating || trackB.isGenerating ? (
              <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{isAr ? 'توليد المقطعين معاً (A & B)' : 'Générer les 2 Pistes'}</span>
          </button>
        </div>
      </div>

      {/* Quick Test Pairs Presets */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-bold text-neutral-400">
          {isAr ? 'ثنائيات اختبار سريعة شائعة (Quick Pairs):' : 'Paires suggérées :'}
        </span>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {quickTestPairs.map((pair, idx) => (
            <button
              key={idx}
              onClick={() => applyTestPair(pair)}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-cyan-500/20 hover:text-cyan-300 border border-white/5 text-[11px] text-neutral-300 font-bold whitespace-nowrap transition-all flex items-center gap-1.5"
            >
              <span>{pair.title}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Comparison Text Area */}
      <div className="space-y-2 bg-neutral-950/70 p-4 rounded-2xl border border-white/5">
        <div className="flex justify-between items-center text-xs">
          <span className="font-bold text-cyan-400 flex items-center gap-1.5">
            <Mic className="w-3.5 h-3.5" />
            <span>{isAr ? 'النص المشترك للاختبار والمقارنة:' : 'Texte commun du test :'}</span>
          </span>
          <span className="text-neutral-500 font-mono text-[11px]">
            {compareScript.trim() ? `${compareScript.trim().split(/\s+/).length} كلمة` : 'فارغ'}
          </span>
        </div>
        <textarea
          rows={2}
          value={compareScript}
          onChange={(e) => setCompareScript(e.target.value)}
          placeholder={isAr ? 'اكتب أو الصق العبارة التي تريد مقارنة أدائها بين الصوتين...' : 'Entrez le texte à comparer...'}
          className="w-full p-3.5 rounded-xl bg-neutral-900 border border-white/10 text-xs text-neutral-200 focus:outline-none focus:border-cyan-500 leading-relaxed resize-none"
        />
      </div>

      {/* Side-by-Side Comparison Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* TRACK A CARD */}
        <div className={`p-6 rounded-3xl border-2 transition-all flex flex-col justify-between space-y-5 ${
          activePlayback === 'A' 
            ? 'border-cyan-400 bg-gradient-to-b from-cyan-950/40 via-neutral-900 to-black shadow-2xl ring-2 ring-cyan-400/40' 
            : winnerVote === 'A'
              ? 'border-emerald-500 bg-emerald-950/30 shadow-xl'
              : 'border-white/10 bg-neutral-900/60'
        }`}>
          {/* Header */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-cyan-500 text-black font-extrabold flex items-center justify-center text-sm shadow-md">
                  A
                </span>
                <div>
                  <h4 className="text-sm font-extrabold text-white">
                    {trackA.voiceName}
                  </h4>
                  <span className="text-[10px] text-cyan-300 font-mono">
                    {trackA.dialectId === 'fusha' ? 'فصحى' : trackA.dialectId === 'moroccan' ? 'مغربية' : 'مصرية'} • {trackA.voiceType}
                  </span>
                </div>
              </div>

              {winnerVote === 'A' && (
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500 text-emerald-400 text-[10px] font-bold flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  <span>الفائز المعتمد</span>
                </span>
              )}
            </div>

            {/* Voice Selectors for Track A */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] text-neutral-400">المؤدي الصوتي:</label>
                <select
                  value={trackA.voiceName}
                  onChange={(e) => {
                    const prof = allProfiles.find(p => p.name === e.target.value);
                    if (prof) {
                      setTrackA(prev => ({
                        ...prev,
                        voiceName: prof.name,
                        gender: prof.gender === 'male' ? 'ذكر' : 'أنثى',
                        voiceType: prof.voiceType,
                        category: prof.category
                      }));
                    }
                  }}
                  className="w-full p-2 rounded-xl bg-neutral-950 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-500"
                >
                  {allProfiles.map((p, i) => (
                    <option key={i} value={p.name}>
                      {p.name} ({p.dialectTitle} - {p.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-neutral-400">النبرة العاطفية:</label>
                <select
                  value={trackA.controls.emotion}
                  onChange={(e) => setTrackA(prev => ({
                    ...prev,
                    controls: { ...prev.controls, emotion: e.target.value }
                  }))}
                  className="w-full p-2 rounded-xl bg-neutral-950 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-500"
                >
                  {['هادئ', 'متوسط', 'قوي', 'شديد', 'ساخر', 'حماسي', 'درامي'].map(em => (
                    <option key={em} value={em}>{em}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Micro Controls */}
            <div className="grid grid-cols-3 gap-2 text-[10px] font-mono">
              <div className="p-2 rounded-xl bg-black/40 border border-white/5 text-center">
                <span className="text-neutral-500 block">سرعة</span>
                <span className="font-bold text-cyan-300">{trackA.controls.speed}</span>
              </div>
              <div className="p-2 rounded-xl bg-black/40 border border-white/5 text-center">
                <span className="text-neutral-500 block">طبقة</span>
                <span className="font-bold text-purple-300">{trackA.controls.pitch}</span>
              </div>
              <div className="p-2 rounded-xl bg-black/40 border border-white/5 text-center">
                <span className="text-neutral-500 block">حرارة</span>
                <span className="font-bold text-amber-300">{trackA.controls.temp}</span>
              </div>
            </div>
          </div>

          {/* Audio Player & Controls for Track A */}
          <div className="space-y-3 pt-3 border-t border-white/10">
            {trackA.audioBlobUrl ? (
              <div className="space-y-2">
                {/* Waveform Progress Bar */}
                <div className="h-8 bg-neutral-950 rounded-xl border border-white/10 p-1 flex items-center gap-0.5 overflow-hidden">
                  {[...Array(24)].map((_, i) => {
                    const progressRatio = trackA.duration > 0 ? trackA.currentTime / trackA.duration : 0;
                    const isPlayed = i / 24 <= progressRatio;
                    return (
                      <div
                        key={i}
                        className={`flex-1 rounded-full transition-all ${
                          isPlayed ? 'bg-cyan-400' : 'bg-neutral-800'
                        }`}
                        style={{ height: `${20 + ((i * 7) % 70)}%` }}
                      ></div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
                  <span>{formatTime(trackA.currentTime)}</span>
                  <span>{formatTime(trackA.duration)}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => togglePlayTrack('A')}
                    className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                      trackA.isPlaying 
                        ? 'bg-cyan-400 text-black shadow-lg shadow-cyan-400/30' 
                        : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                  >
                    {trackA.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                    <span>{trackA.isPlaying ? 'إيقاف مؤقت' : 'تشغيل المسار A'}</span>
                  </button>

                  <a
                    href={trackA.audioBlobUrl}
                    download={`Voice_A_${trackA.voiceName}.wav`}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-300 transition-all"
                    title="تحميل المقطع A"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ) : (
              <button
                onClick={() => generateTrackAudio('A')}
                disabled={trackA.isGenerating || !compareScript.trim()}
                className="w-full py-3 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-black border border-cyan-500/40 font-bold text-xs transition-all flex items-center justify-center gap-2 disabled:opacity-40"
              >
                {trackA.isGenerating ? (
                  <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>توليد صوت المسار A</span>
              </button>
            )}

            {/* Adopt as Winner Button */}
            <button
              onClick={() => handleAdoptWinner(trackA)}
              className="w-full py-2 rounded-xl bg-white/5 hover:bg-emerald-500 hover:text-black text-neutral-300 text-xs font-bold transition-all flex items-center justify-center gap-1.5 border border-white/5 hover:border-emerald-500"
            >
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>اعتماد الصوت A كفائز في الاستوديو</span>
            </button>
          </div>
        </div>

        {/* TRACK B CARD */}
        <div className={`p-6 rounded-3xl border-2 transition-all flex flex-col justify-between space-y-5 ${
          activePlayback === 'B' 
            ? 'border-purple-400 bg-gradient-to-b from-purple-950/40 via-neutral-900 to-black shadow-2xl ring-2 ring-purple-400/40' 
            : winnerVote === 'B'
              ? 'border-emerald-500 bg-emerald-950/30 shadow-xl'
              : 'border-white/10 bg-neutral-900/60'
        }`}>
          {/* Header */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-purple-500 text-white font-extrabold flex items-center justify-center text-sm shadow-md">
                  B
                </span>
                <div>
                  <h4 className="text-sm font-extrabold text-white">
                    {trackB.voiceName}
                  </h4>
                  <span className="text-[10px] text-purple-300 font-mono">
                    {trackB.dialectId === 'fusha' ? 'فصحى' : trackB.dialectId === 'moroccan' ? 'مغربية' : 'مصرية'} • {trackB.voiceType}
                  </span>
                </div>
              </div>

              {winnerVote === 'B' && (
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500 text-emerald-400 text-[10px] font-bold flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  <span>الفائز المعتمد</span>
                </span>
              )}
            </div>

            {/* Voice Selectors for Track B */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] text-neutral-400">المؤدي الصوتي:</label>
                <select
                  value={trackB.voiceName}
                  onChange={(e) => {
                    const prof = allProfiles.find(p => p.name === e.target.value);
                    if (prof) {
                      setTrackB(prev => ({
                        ...prev,
                        voiceName: prof.name,
                        gender: prof.gender === 'male' ? 'ذكر' : 'أنثى',
                        voiceType: prof.voiceType,
                        category: prof.category
                      }));
                    }
                  }}
                  className="w-full p-2 rounded-xl bg-neutral-950 border border-white/10 text-xs text-white focus:outline-none focus:border-purple-500"
                >
                  {allProfiles.map((p, i) => (
                    <option key={i} value={p.name}>
                      {p.name} ({p.dialectTitle} - {p.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-neutral-400">النبرة العاطفية:</label>
                <select
                  value={trackB.controls.emotion}
                  onChange={(e) => setTrackB(prev => ({
                    ...prev,
                    controls: { ...prev.controls, emotion: e.target.value }
                  }))}
                  className="w-full p-2 rounded-xl bg-neutral-950 border border-white/10 text-xs text-white focus:outline-none focus:border-purple-500"
                >
                  {['هادئ', 'متوسط', 'قوي', 'شديد', 'ساخر', 'حماسي', 'درامي'].map(em => (
                    <option key={em} value={em}>{em}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Micro Controls */}
            <div className="grid grid-cols-3 gap-2 text-[10px] font-mono">
              <div className="p-2 rounded-xl bg-black/40 border border-white/5 text-center">
                <span className="text-neutral-500 block">سرعة</span>
                <span className="font-bold text-cyan-300">{trackB.controls.speed}</span>
              </div>
              <div className="p-2 rounded-xl bg-black/40 border border-white/5 text-center">
                <span className="text-neutral-500 block">طبقة</span>
                <span className="font-bold text-purple-300">{trackB.controls.pitch}</span>
              </div>
              <div className="p-2 rounded-xl bg-black/40 border border-white/5 text-center">
                <span className="text-neutral-500 block">حرارة</span>
                <span className="font-bold text-amber-300">{trackB.controls.temp}</span>
              </div>
            </div>
          </div>

          {/* Audio Player & Controls for Track B */}
          <div className="space-y-3 pt-3 border-t border-white/10">
            {trackB.audioBlobUrl ? (
              <div className="space-y-2">
                {/* Waveform Progress Bar */}
                <div className="h-8 bg-neutral-950 rounded-xl border border-white/10 p-1 flex items-center gap-0.5 overflow-hidden">
                  {[...Array(24)].map((_, i) => {
                    const progressRatio = trackB.duration > 0 ? trackB.currentTime / trackB.duration : 0;
                    const isPlayed = i / 24 <= progressRatio;
                    return (
                      <div
                        key={i}
                        className={`flex-1 rounded-full transition-all ${
                          isPlayed ? 'bg-purple-400' : 'bg-neutral-800'
                        }`}
                        style={{ height: `${20 + ((i * 11) % 70)}%` }}
                      ></div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
                  <span>{formatTime(trackB.currentTime)}</span>
                  <span>{formatTime(trackB.duration)}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => togglePlayTrack('B')}
                    className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                      trackB.isPlaying 
                        ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/30' 
                        : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                  >
                    {trackB.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                    <span>{trackB.isPlaying ? 'إيقاف مؤقت' : 'تشغيل المسار B'}</span>
                  </button>

                  <a
                    href={trackB.audioBlobUrl}
                    download={`Voice_B_${trackB.voiceName}.wav`}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-300 transition-all"
                    title="تحميل المقطع B"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ) : (
              <button
                onClick={() => generateTrackAudio('B')}
                disabled={trackB.isGenerating || !compareScript.trim()}
                className="w-full py-3 rounded-2xl bg-purple-500/20 hover:bg-purple-500 text-purple-300 hover:text-white border border-purple-500/40 font-bold text-xs transition-all flex items-center justify-center gap-2 disabled:opacity-40"
              >
                {trackB.isGenerating ? (
                  <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>توليد صوت المسار B</span>
              </button>
            )}

            {/* Adopt as Winner Button */}
            <button
              onClick={() => handleAdoptWinner(trackB)}
              className="w-full py-2 rounded-xl bg-white/5 hover:bg-emerald-500 hover:text-black text-neutral-300 text-xs font-bold transition-all flex items-center justify-center gap-1.5 border border-white/5 hover:border-emerald-500"
            >
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>اعتماد الصوت B كفائز في الاستوديو</span>
            </button>
          </div>
        </div>

      </div>

      {/* Analytical Comparison Table */}
      <div className="p-4 rounded-2xl bg-neutral-950/80 border border-white/5 space-y-2">
        <h5 className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-cyan-400" />
          <span>جدول التحليل والمقارنة الفنية بين المسارين A و B:</span>
        </h5>
        <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-mono">
          <div className="p-2 rounded-xl bg-white/5">
            <span className="block text-neutral-500">المؤدي</span>
            <span className="text-cyan-300 font-bold">{trackA.voiceName}</span> مقابل <span className="text-purple-300 font-bold">{trackB.voiceName}</span>
          </div>
          <div className="p-2 rounded-xl bg-white/5">
            <span className="block text-neutral-500">النبرة</span>
            <span className="text-cyan-300 font-bold">{trackA.controls.emotion}</span> مقابل <span className="text-purple-300 font-bold">{trackB.controls.emotion}</span>
          </div>
          <div className="p-2 rounded-xl bg-white/5">
            <span className="block text-neutral-500">السرعة</span>
            <span className="text-cyan-300 font-bold">{trackA.controls.speed}</span> مقابل <span className="text-purple-300 font-bold">{trackB.controls.speed}</span>
          </div>
          <div className="p-2 rounded-xl bg-white/5">
            <span className="block text-neutral-500">الطبقة والعمق</span>
            <span className="text-cyan-300 font-bold">{trackA.controls.pitch}</span> مقابل <span className="text-purple-300 font-bold">{trackB.controls.pitch}</span>
          </div>
        </div>
      </div>
    </section>
  );
};
