import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, FileAudio, Play, Pause, RotateCcw, Volume2, 
  VolumeX, Sliders, Check, Trash2, ArrowRightLeft, Music,
  Layers, Sparkles, RefreshCw, Radio
} from 'lucide-react';

export interface ExternalAudioTrack {
  id: string;
  name: string;
  url: string;
  size: number;
  duration: number;
  type: string;
  volume: number; // 0 to 1
  isMuted: boolean;
  isLoop: boolean;
  asBackgroundMusic: boolean;
}

interface ExternalAudioImporterProps {
  onSendToTimeline?: (track: ExternalAudioTrack) => void;
  onSendToCompare?: (track: ExternalAudioTrack) => void;
  language?: 'ar' | 'fr';
  currentGeneratedAudioUrl?: string | null;
}

export const ExternalAudioImporter: React.FC<ExternalAudioImporterProps> = ({
  onSendToTimeline,
  onSendToCompare,
  language = 'ar',
  currentGeneratedAudioUrl
}) => {
  const isAr = language === 'ar';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tracks, setTracks] = useState<ExternalAudioTrack[]>(() => {
    // Demo sample ambient track for quick testing
    return [];
  });

  const [activePlayingId, setActivePlayingId] = useState<string | null>(null);
  const [currentPlayTime, setCurrentPlayTime] = useState<number>(0);
  const [activeDuration, setActiveDuration] = useState<number>(0);
  const [isComparingWithAi, setIsComparingWithAi] = useState<boolean>(false);
  const [activeAiComparisonSource, setActiveAiComparisonSource] = useState<'external' | 'ai' | null>(null);

  // Hidden audio element for external track
  const externalAudioRef = useRef<HTMLAudioElement | null>(null);
  // Optional companion audio element for current AI generated output comparison
  const aiCompanionAudioRef = useRef<HTMLAudioElement | null>(null);

  // Synchronize playing states
  useEffect(() => {
    const el = externalAudioRef.current;
    if (!el) return;

    const onTime = () => setCurrentPlayTime(el.currentTime);
    const onMeta = () => setActiveDuration(el.duration || 0);
    const onEnd = () => {
      const currentTrack = tracks.find(t => t.id === activePlayingId);
      if (currentTrack?.isLoop) {
        el.currentTime = 0;
        el.play().catch(e => console.warn(e));
      } else {
        setActivePlayingId(null);
        setCurrentPlayTime(0);
        if (activeAiComparisonSource === 'external') {
          setActiveAiComparisonSource(null);
        }
      }
    };

    el.addEventListener('timeupdate', onTime);
    el.addEventListener('loadedmetadata', onMeta);
    el.addEventListener('ended', onEnd);

    return () => {
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('loadedmetadata', onMeta);
      el.removeEventListener('ended', onEnd);
    };
  }, [activePlayingId, tracks, activeAiComparisonSource]);

  // Handle file input selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file: File) => {
      // Validate audio file
      if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|ogg|m4a|aac|flac)$/i)) {
        return;
      }

      const blobUrl = URL.createObjectURL(file);
      const tempAudio = new Audio(blobUrl);

      tempAudio.onloadedmetadata = () => {
        const newTrack: ExternalAudioTrack = {
          id: `ext_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          name: file.name.replace(/\.[^/.]+$/, ''),
          url: blobUrl,
          size: file.size,
          duration: tempAudio.duration || 0,
          type: file.type || 'audio/wav',
          volume: 0.7,
          isMuted: false,
          isLoop: false,
          asBackgroundMusic: true
        };

        setTracks(prev => [newTrack, ...prev]);

        // Auto announce / send to timeline
        if (onSendToTimeline) {
          onSendToTimeline(newTrack);
        }
      };
    });

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Play / Pause track
  const togglePlayTrack = (track: ExternalAudioTrack) => {
    const el = externalAudioRef.current;
    if (!el) return;

    if (activePlayingId === track.id) {
      el.pause();
      setActivePlayingId(null);
      if (activeAiComparisonSource === 'external') {
        setActiveAiComparisonSource(null);
      }
    } else {
      el.src = track.url;
      el.volume = track.isMuted ? 0 : track.volume;
      el.loop = track.isLoop;
      el.play().catch(e => console.warn(e));
      setActivePlayingId(track.id);
      setActiveAiComparisonSource('external');

      // If comparing with AI, pause AI audio
      if (aiCompanionAudioRef.current) {
        aiCompanionAudioRef.current.pause();
      }
    }
  };

  // Toggle comparison switch between external audio and AI generated output at same second
  const toggleAiComparisonToggle = (track: ExternalAudioTrack) => {
    const extEl = externalAudioRef.current;
    const aiEl = aiCompanionAudioRef.current;
    if (!extEl || !aiEl || !currentGeneratedAudioUrl) return;

    if (activeAiComparisonSource === 'external') {
      const curTime = extEl.currentTime;
      extEl.pause();
      aiEl.currentTime = curTime;
      aiEl.play().catch(e => console.warn(e));
      setActiveAiComparisonSource('ai');
    } else if (activeAiComparisonSource === 'ai') {
      const curTime = aiEl.currentTime;
      aiEl.pause();
      extEl.currentTime = curTime;
      extEl.play().catch(e => console.warn(e));
      setActiveAiComparisonSource('external');
      setActivePlayingId(track.id);
    } else {
      // Start External
      extEl.src = track.url;
      extEl.play().catch(e => console.warn(e));
      setActiveAiComparisonSource('external');
      setActivePlayingId(track.id);
    }
  };

  // Update track volume
  const updateTrackVolume = (trackId: string, newVol: number) => {
    setTracks(prev => prev.map(t => {
      if (t.id === trackId) {
        if (externalAudioRef.current && activePlayingId === trackId) {
          externalAudioRef.current.volume = t.isMuted ? 0 : newVol;
        }
        return { ...t, volume: newVol };
      }
      return t;
    }));
  };

  // Toggle Mute
  const toggleMute = (trackId: string) => {
    setTracks(prev => prev.map(t => {
      if (t.id === trackId) {
        const nextMute = !t.isMuted;
        if (externalAudioRef.current && activePlayingId === trackId) {
          externalAudioRef.current.volume = nextMute ? 0 : t.volume;
        }
        return { ...t, isMuted: nextMute };
      }
      return t;
    }));
  };

  // Toggle Loop
  const toggleLoop = (trackId: string) => {
    setTracks(prev => prev.map(t => {
      if (t.id === trackId) {
        const nextLoop = !t.isLoop;
        if (externalAudioRef.current && activePlayingId === trackId) {
          externalAudioRef.current.loop = nextLoop;
        }
        return { ...t, isLoop: nextLoop };
      }
      return t;
    }));
  };

  // Remove track
  const removeTrack = (trackId: string) => {
    if (activePlayingId === trackId && externalAudioRef.current) {
      externalAudioRef.current.pause();
      setActivePlayingId(null);
    }
    setTracks(prev => prev.filter(t => t.id !== trackId));
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <section className="glass-3d p-6 md:p-8 rounded-[36px] border border-emerald-500/30 space-y-6 relative overflow-hidden text-right">
      
      {/* Background Ambience */}
      <div className="absolute top-0 left-10 w-96 h-40 bg-emerald-500/10 blur-3xl pointer-events-none"></div>

      {/* Hidden audio element for external playback */}
      <audio ref={externalAudioRef} preload="auto" />
      {currentGeneratedAudioUrl && (
        <audio ref={aiCompanionAudioRef} src={currentGeneratedAudioUrl} preload="auto" />
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 text-emerald-400 border border-emerald-500/40 shadow-lg">
            <Upload className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base md:text-xl font-extrabold text-white">
                {isAr ? 'استيراد صوت خارجي وموسيقى تصويرية' : 'Importation Audio Externe & BGM'}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-400 text-black">
                Timeline & Compare
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              {isAr 
                ? 'استورد ملفاً صوتياً (موسيقى تصويرية، مؤثرات، أو تسجيل خام) لدمجه مع صوت الاستوديو أو لمقارنته مباشرة مع نتائج توليد الذكاء الاصطناعي.'
                : 'Importez vos fichiers audio locaux (MP3, WAV) pour la timeline ou pour la comparaison A/B.'}
            </p>
          </div>
        </div>

        {/* Upload Trigger Button */}
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-xs shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2 hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{isAr ? 'اختر ملف صوتي من جهازك (MP3 / WAV)' : 'Importer un fichier audio'}</span>
          </button>
        </div>
      </div>

      {/* Tracks List or Empty State */}
      {tracks.length === 0 ? (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-white/10 hover:border-emerald-500/40 rounded-3xl p-8 text-center cursor-pointer transition-all bg-neutral-950/40 hover:bg-neutral-950/70 group"
        >
          <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
            <FileAudio className="w-8 h-8" />
          </div>
          <h4 className="text-sm font-bold text-white mb-1">
            {isAr ? 'اسحب وأفلت الملف الصوتي هنا، أو انقر للاستعراض' : 'Glissez-déposez vos fichiers audio ici'}
          </h4>
          <p className="text-xs text-neutral-400 max-w-md mx-auto">
            {isAr 
              ? 'يدعم صيغ MP3, WAV, M4A, OGG. يمكنك استخدامه كـ خلفية موسيقية (Background Music) أو إدخاله في مقارنة مباشرة A/B مع الصوت المولد بالذكاء الاصطناعي.'
              : 'Formats supportés: MP3, WAV, AAC, OGG. Idéal pour ambiance sonore ou test comparatif.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {tracks.map(track => {
            const isThisPlaying = activePlayingId === track.id;

            return (
              <div 
                key={track.id}
                className={`p-5 rounded-3xl border transition-all space-y-4 ${
                  isThisPlaying 
                    ? 'border-emerald-400 bg-gradient-to-r from-emerald-950/40 via-neutral-900 to-black shadow-xl ring-1 ring-emerald-500/30' 
                    : 'border-white/10 bg-neutral-900/60'
                }`}
              >
                {/* Track Top Row */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => togglePlayTrack(track)}
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all ${
                        isThisPlaying 
                          ? 'bg-emerald-400 text-black shadow-lg shadow-emerald-400/40 scale-105' 
                          : 'bg-white/10 hover:bg-white/20 text-white'
                      }`}
                    >
                      {isThisPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
                    </button>

                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-white truncate max-w-xs md:max-w-md">
                          {track.name}
                        </h4>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-mono bg-white/5 border border-white/10 text-emerald-300">
                          {track.type.split('/')[1]?.toUpperCase() || 'AUDIO'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] font-mono text-neutral-400 mt-0.5">
                        <span>{formatTime(track.duration)}</span>
                        <span>•</span>
                        <span>{formatFileSize(track.size)}</span>
                        {track.isLoop && (
                          <>
                            <span>•</span>
                            <span className="text-amber-400 font-bold">تكرار مستمر (Loop)</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Quick Action Badges */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Compare with AI Button (if AI audio available) */}
                    {currentGeneratedAudioUrl && (
                      <button
                        onClick={() => toggleAiComparisonToggle(track)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${
                          activeAiComparisonSource === 'external' && isThisPlaying
                            ? 'bg-emerald-500 text-black border-emerald-400 font-extrabold shadow-sm'
                            : activeAiComparisonSource === 'ai'
                              ? 'bg-amber-500 text-black border-amber-400 font-extrabold shadow-sm'
                              : 'bg-purple-500/20 text-purple-300 border-purple-500/30 hover:bg-purple-500 hover:text-white'
                        }`}
                        title="مقارنة لحظية بالتبديل بين الملف الخارجي ومقطع الذكاء الاصطناعي الحالي"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        <span>
                          {activeAiComparisonSource === 'external' && isThisPlaying 
                            ? 'مستمع للصوت الخارجي (اضغط للذكاء الاصطناعي)' 
                            : activeAiComparisonSource === 'ai'
                              ? 'مستمع لصوت الذكاء الاصطناعي (اضغط للخارجي)'
                              : (isAr ? 'مقارنة مع صوت AI الحالي' : 'Comparer avec IA')}
                        </span>
                      </button>
                    )}

                    {/* Send to A/B Studio Button */}
                    {onSendToCompare && (
                      <button
                        onClick={() => onSendToCompare(track)}
                        className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500 hover:text-black text-cyan-300 border border-cyan-500/30 text-xs font-bold transition-all flex items-center gap-1"
                        title="إرسال هذا المقطع كأحد المسارات في أداة A/B Testing"
                      >
                        <Radio className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إدراج في A/B Testing' : 'Vers A/B Studio'}</span>
                      </button>
                    )}

                    {/* Send to Timeline background button */}
                    {onSendToTimeline && (
                      <button
                        onClick={() => onSendToTimeline(track)}
                        className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-emerald-500 hover:text-black text-neutral-300 text-xs font-bold transition-all flex items-center gap-1 border border-white/10"
                        title="تثبيت هذا المقطع كموسيقى تصويرية خلفية للـ Timeline"
                      >
                        <Music className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{isAr ? 'تثبيت في Timeline' : 'Ajouter Timeline'}</span>
                      </button>
                    )}

                    {/* Delete button */}
                    <button
                      onClick={() => removeTrack(track.id)}
                      className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-neutral-400 hover:text-red-300 border border-white/10 transition-all"
                      title="حذف الملف"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress & Waveform Bar (When active) */}
                {isThisPlaying && (
                  <div className="space-y-1.5 pt-2 border-t border-white/5">
                    <div className="h-6 bg-neutral-950 rounded-xl border border-white/5 p-1 flex items-center gap-0.5 overflow-hidden">
                      {[...Array(30)].map((_, i) => {
                        const progressRatio = activeDuration > 0 ? currentPlayTime / activeDuration : 0;
                        const isPlayed = i / 30 <= progressRatio;
                        return (
                          <div
                            key={i}
                            className={`flex-1 rounded-full transition-all ${
                              isPlayed ? 'bg-emerald-400' : 'bg-neutral-800'
                            }`}
                            style={{ height: `${25 + ((i * 13) % 65)}%` }}
                          ></div>
                        );
                      })}
                    </div>
                    <div className="flex justify-between text-[10px] font-mono text-neutral-400">
                      <span>{formatTime(currentPlayTime)}</span>
                      <span>{formatTime(activeDuration)}</span>
                    </div>
                  </div>
                )}

                {/* Volume & Loop Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-black/40 p-3 rounded-2xl border border-white/5 text-xs">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => toggleMute(track.id)}
                      className="text-neutral-400 hover:text-white transition-colors"
                    >
                      {track.isMuted || track.volume === 0 ? (
                        <VolumeX className="w-4 h-4 text-red-400" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-emerald-400" />
                      )}
                    </button>
                    <span className="text-[11px] text-neutral-400 font-mono w-16">
                      {isAr ? 'مستوى الصوت:' : 'Volume:'}
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={track.isMuted ? 0 : track.volume}
                      onChange={(e) => updateTrackVolume(track.id, parseFloat(e.target.value))}
                      className="flex-1 h-1.5 bg-neutral-800 rounded-full appearance-none cursor-pointer accent-emerald-400"
                    />
                    <span className="text-[10px] font-mono text-neutral-300 w-8">
                      {Math.round((track.isMuted ? 0 : track.volume) * 100)}%
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-3 text-xs">
                    <button
                      onClick={() => toggleLoop(track.id)}
                      className={`px-3 py-1 rounded-xl text-[11px] font-bold border transition-all flex items-center gap-1.5 ${
                        track.isLoop 
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' 
                          : 'bg-white/5 text-neutral-400 border-white/10 hover:text-white'
                      }`}
                    >
                      <RefreshCw className={`w-3 h-3 ${track.isLoop ? 'animate-spin' : ''}`} />
                      <span>{isAr ? 'تكرار مستمر (Loop)' : 'Boucle continue'}</span>
                    </button>

                    <span className="text-[11px] text-emerald-400/90 font-mono flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      <span>{isAr ? 'جاهز للخلط المباشر' : 'Prêt pour mixage'}</span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
