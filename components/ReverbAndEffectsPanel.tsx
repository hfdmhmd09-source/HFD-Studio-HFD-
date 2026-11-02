import React, { useState } from 'react';
import { REVERB_PRESETS, ReverbPreset, reverbPresetsService } from '../services/reverbPresetsService';
import { 
  STOCK_SOUNDS, StockSoundItem, soundEffectsAndMusicService 
} from '../services/soundEffectsAndMusicService';
import { ExternalAudioTrack } from './ExternalAudioImporter';
import { 
  Layers, Volume2, Sparkles, Wand2, Play, Pause, 
  Check, Sliders, Music, CloudRain, Church, Home, 
  Sun, Radio, RotateCcw, Plus, Info, Volume1
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface ReverbAndEffectsPanelProps {
  currentGeneratedAudioUrl?: string | null;
  onApplyReverbToVoice?: (newAudioUrl: string, presetName: string) => void;
  onAddBackgroundTrack?: (track: ExternalAudioTrack) => void;
  onMergeTrackImmediately?: (track: ExternalAudioTrack) => void;
  language?: 'ar' | 'fr';
}

export const ReverbAndEffectsPanel: React.FC<ReverbAndEffectsPanelProps> = ({
  currentGeneratedAudioUrl,
  onApplyReverbToVoice,
  onAddBackgroundTrack,
  onMergeTrackImmediately,
  language = 'ar'
}) => {
  const isAr = language === 'ar';

  // Sub-tabs: 'reverb' | 'sound_effects'
  const [activeSubTab, setActiveSubTab] = useState<'reverb' | 'effects'>('reverb');

  // Reverb State
  const [selectedReverbId, setSelectedReverbId] = useState<string>('recording_studio');
  const [wetDryRatio, setWetDryRatio] = useState<number>(0.25);
  const [isApplyingReverb, setIsApplyingReverb] = useState<boolean>(false);
  const [appliedReverbName, setAppliedReverbName] = useState<string | null>(null);

  // Sound Effects & Music State
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);
  const [addedTrackId, setAddedTrackId] = useState<string | null>(null);
  const [isLoadingTrack, setIsLoadingTrack] = useState<string | null>(null);

  const selectedPreset: ReverbPreset = REVERB_PRESETS[selectedReverbId] || REVERB_PRESETS.recording_studio;

  // Icon mapping for Reverb
  const getReverbIcon = (id: string) => {
    switch (id) {
      case 'recording_studio': return <Radio className="w-4 h-4 text-amber-400" />;
      case 'cathedral': return <Church className="w-4 h-4 text-purple-400" />;
      case 'small_room': return <Home className="w-4 h-4 text-emerald-400" />;
      case 'open_theater': return <Sun className="w-4 h-4 text-orange-400" />;
      case 'mosque_dome': return <Sparkles className="w-4 h-4 text-cyan-400" />;
      case 'radio_booth': return <Radio className="w-4 h-4 text-blue-400" />;
      default: return <Layers className="w-4 h-4 text-amber-400" />;
    }
  };

  // Icon mapping for SFX
  const getSfxIcon = (category: string) => {
    switch (category) {
      case 'music': return <Music className="w-4 h-4 text-amber-400" />;
      case 'ambient': return <CloudRain className="w-4 h-4 text-cyan-400" />;
      default: return <Sparkles className="w-4 h-4 text-emerald-400" />;
    }
  };

  // Apply Reverb to Generated Voice
  const handleApplyReverb = async () => {
    if (!currentGeneratedAudioUrl) return;

    setIsApplyingReverb(true);
    try {
      const processedUrl = await reverbPresetsService.applyReverbToAudio(
        currentGeneratedAudioUrl,
        selectedReverbId,
        wetDryRatio
      );
      const name = isAr ? selectedPreset.nameAr : selectedPreset.nameFr;
      setAppliedReverbName(name);

      if (onApplyReverbToVoice) {
        onApplyReverbToVoice(processedUrl, name);
      }
      confetti({ particleCount: 40, spread: 50, origin: { y: 0.6 } });
      setTimeout(() => setAppliedReverbName(null), 3000);
    } catch (err) {
      console.error('Failed to apply reverb preset:', err);
    } finally {
      setIsApplyingReverb(false);
    }
  };

  // Preview Stock Sound Effect or Music
  const handleTogglePreviewSound = async (item: StockSoundItem) => {
    if (playingTrackId === item.id) {
      if (audioElement) {
        audioElement.pause();
      }
      setPlayingTrackId(null);
      return;
    }

    try {
      setIsLoadingTrack(item.id);
      if (audioElement) {
        audioElement.pause();
      }

      const url = await soundEffectsAndMusicService.getTrackBlobUrl(item.id);
      const audio = new Audio(url);
      audio.volume = item.recommendedVolume;
      audio.onended = () => setPlayingTrackId(null);
      audio.play().catch(e => console.warn(e));

      setAudioElement(audio);
      setPlayingTrackId(item.id);
    } catch (err) {
      console.warn('Preview sound failed:', err);
    } finally {
      setIsLoadingTrack(null);
    }
  };

  // Add Sound Effect / Music directly to Studio Timeline
  const handleAddToTimeline = async (item: StockSoundItem) => {
    try {
      setIsLoadingTrack(item.id);
      const url = await soundEffectsAndMusicService.getTrackBlobUrl(item.id);
      const newTrack: ExternalAudioTrack = {
        id: `stock_${item.id}_${Date.now()}`,
        name: isAr ? item.nameAr : item.nameFr,
        url,
        size: 250000,
        duration: item.duration,
        type: 'audio/wav',
        volume: item.recommendedVolume,
        isMuted: false,
        isLoop: item.category !== 'sfx',
        asBackgroundMusic: item.category !== 'sfx'
      };

      if (onAddBackgroundTrack) {
        onAddBackgroundTrack(newTrack);
      }

      setAddedTrackId(item.id);
      setTimeout(() => setAddedTrackId(null), 2500);
    } catch (err) {
      console.warn('Failed to add track to timeline:', err);
    } finally {
      setIsLoadingTrack(null);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-black/60 p-4 space-y-4">
      {/* Feedback banner */}
      {appliedReverbName && (
        <div className="p-2.5 rounded-xl bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-bold text-center flex items-center justify-center gap-2 animate-in fade-in duration-200">
          <Check className="w-4 h-4 text-purple-400" />
          <span>{isAr ? `تم تطبيق البيئة الصوتية: ${appliedReverbName} بنجاح!` : `Environnement acoustique appliqué !`}</span>
        </div>
      )}

      {/* Navigation Sub-Tabs: Reverb Presets vs SFX / Music */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xs">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-2">
              <span>{isAr ? 'محاكي البيئات الصوتية والتأثيرات (Reverb & SFX)' : 'Acoustique Spatiale & Effets'}</span>
            </h4>
            <p className="text-[10px] text-neutral-400">
              {isAr ? 'اختر بيئة صدى صوتية واقعية، أو أضف خلفيات ومؤثرات موسيقية للمقطع' : 'Choisissez une réverbération réaliste ou ajoutez des ambiances musicales'}
            </p>
          </div>
        </div>

        {/* Sub-Tabs Switcher */}
        <div className="flex items-center bg-black/50 p-1 rounded-xl border border-white/10 text-xs">
          <button
            type="button"
            onClick={() => setActiveSubTab('reverb')}
            className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'reverb'
                ? 'bg-purple-500 text-white shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Church className="w-3.5 h-3.5" />
            <span>{isAr ? 'بيئات الصدى (Reverb)' : 'Réverbérations'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('effects')}
            className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'effects'
                ? 'bg-amber-400 text-black shadow-md font-extrabold'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>{isAr ? 'المؤثرات والموسيقى (SFX)' : 'Effets & Musique'}</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: REVERB PRESETS (بيئات الصدى الصوتية)                            */}
      {/* ========================================================================= */}
      {activeSubTab === 'reverb' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Presets Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {Object.values(REVERB_PRESETS).map((preset) => {
              const isSelected = selectedReverbId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSelectedReverbId(preset.id);
                    setWetDryRatio(preset.wetDryRatio);
                  }}
                  className={`p-3 rounded-2xl border text-start transition-all space-y-1.5 relative overflow-hidden group ${
                    isSelected
                      ? 'border-purple-400 bg-purple-500/15 text-white shadow-md ring-1 ring-purple-400/30'
                      : 'border-white/5 bg-white/5 text-neutral-400 hover:bg-white/10 hover:text-neutral-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-purple-500/30' : 'bg-black/30'}`}>
                        {getReverbIcon(preset.id)}
                      </div>
                      <span className={`text-xs font-bold ${isSelected ? 'text-purple-300' : 'text-neutral-200'}`}>
                        {isAr ? preset.nameAr : preset.nameFr}
                      </span>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-purple-400" />}
                  </div>

                  <p className="text-[10px] text-neutral-400 leading-snug line-clamp-2">
                    {isAr ? preset.descriptionAr : preset.descriptionFr}
                  </p>

                  <div className="flex items-center justify-between text-[9px] font-mono text-neutral-500 pt-1 border-t border-white/5">
                    <span>{isAr ? 'المدة:' : 'Durée :'} {preset.duration}s</span>
                    <span>{isAr ? 'التلاشي:' : 'Decay :'} {preset.decay}x</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Wet/Dry Mix Slider & Apply Button */}
          <div className="p-3.5 rounded-2xl bg-neutral-950/80 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 flex-1 max-w-md">
              <div className="flex justify-between text-xs font-bold text-neutral-300">
                <span className="flex items-center gap-1.5 text-purple-300">
                  <Sliders className="w-3.5 h-3.5" />
                  <span>{isAr ? 'نسبة الصدى (Wet/Dry Mix):' : 'Intensité de la réverbération :'}</span>
                </span>
                <span className="text-white font-mono">{Math.round(wetDryRatio * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.75"
                step="0.05"
                value={wetDryRatio}
                onChange={(e) => setWetDryRatio(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-purple-400"
              />
              <div className="flex justify-between text-[9px] text-neutral-500 font-mono">
                <span>{isAr ? 'خافت (طبيعي)' : 'Subtil'}</span>
                <span>{isAr ? 'متوسط' : 'Modéré'}</span>
                <span>{isAr ? 'عميق وملحمي' : 'Immersif'}</span>
              </div>
            </div>

            {/* Apply Reverb Button */}
            <button
              type="button"
              onClick={handleApplyReverb}
              disabled={!currentGeneratedAudioUrl || isApplyingReverb}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md shrink-0 ${
                currentGeneratedAudioUrl && !isApplyingReverb
                  ? 'bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white cursor-pointer active:scale-95'
                  : 'bg-white/5 text-neutral-500 border border-white/5 cursor-not-allowed'
              }`}
              title={isAr ? 'تطبيق بيئة الصدى المختارة على الصوت المولد الحالي' : 'Appliquer la réverbération au fichier audio'}
            >
              {isApplyingReverb ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>{isAr ? 'جاري معالجة البيئة...' : 'Calcul acoustique...'}</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  <span>{isAr ? 'تطبيق البيئة الصوتية على الصوت' : 'Appliquer l\'acoustique'}</span>
                </>
              )}
            </button>
          </div>

          {!currentGeneratedAudioUrl && (
            <p className="text-[10px] text-neutral-500 text-center font-mono">
              {isAr 
                ? 'ملاحظة: يتوفر زر "تطبيق البيئة الصوتية" فور قيامك بتوليد مقطع صوتي في الاستوديو.' 
                : 'Note : Le bouton d\'application s\'active dès qu\'un audio est généré.'}
            </p>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: STOCK SFX & MUSIC (المؤثرات الصوتية والموسيقى الخلفية)          */}
      {/* ========================================================================= */}
      {activeSubTab === 'effects' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between text-xs text-neutral-400 font-bold px-1">
            <span>{isAr ? 'مكتبة مؤثرات وموسيقى مدمجة جاهزة للمرافقة:' : 'Banque d\'effets sonores et musiques prêts à l\'emploi :'}</span>
            <span className="text-amber-400 font-mono text-[10px]">
              {STOCK_SOUNDS.length} {isAr ? 'مسارات سينمائية' : 'pistes'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {STOCK_SOUNDS.map((item) => {
              const isPlaying = playingTrackId === item.id;
              const isJustAdded = addedTrackId === item.id;
              const isLoading = isLoadingTrack === item.id;

              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl border border-white/10 bg-neutral-900/80 hover:bg-neutral-900 transition-all space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        {getSfxIcon(item.category)}
                        <span>{isAr ? item.nameAr : item.nameFr}</span>
                      </span>
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-white/5 text-amber-300 border border-white/10">
                        {isAr ? item.categoryLabelAr : item.categoryLabelFr}
                      </span>
                    </div>

                    <p className="text-[10px] text-neutral-400 leading-snug">
                      {isAr ? item.descriptionAr : item.descriptionFr}
                    </p>
                  </div>

                  {/* Actions: Preview, Add to Timeline, and Direct Merge */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/5">
                    {/* Preview Sound Button */}
                    <button
                      type="button"
                      onClick={() => handleTogglePreviewSound(item)}
                      disabled={isLoading}
                      className={`flex-1 min-w-[70px] py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1 ${
                        isPlaying
                          ? 'bg-amber-400 text-black border-amber-300 font-extrabold animate-pulse'
                          : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
                      }`}
                      title={isPlaying ? (isAr ? 'إيقاف الاستماع' : 'Arrêter') : (isAr ? 'استماع تجريبي' : 'Écouter')}
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isPlaying ? (isAr ? 'إيقاف' : 'Pause') : (isAr ? 'معاينة' : 'Écouter')}</span>
                    </button>

                    {/* Add to Timeline Button */}
                    <button
                      type="button"
                      onClick={() => handleAddToTimeline(item)}
                      disabled={isLoading}
                      className={`py-1.5 px-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                        isJustAdded
                          ? 'bg-emerald-500 text-black font-extrabold'
                          : 'bg-amber-500/15 hover:bg-amber-400 hover:text-black text-amber-300 border border-amber-500/30'
                      }`}
                      title={isAr ? 'إدراج هذا المسار في منصة مرافقة الصوت بالاستوديو' : 'Ajouter à la timeline audio'}
                    >
                      {isJustAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{isJustAdded ? (isAr ? 'أُضيف!' : 'Ajouté !') : (isAr ? 'مرافقة' : 'Ajouter')}</span>
                    </button>

                    {/* Direct Merge with Voice Button (if voice audio exists) */}
                    {currentGeneratedAudioUrl && onMergeTrackImmediately && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            setIsLoadingTrack(item.id);
                            const url = await soundEffectsAndMusicService.getTrackBlobUrl(item.id);
                            const newTrack: ExternalAudioTrack = {
                              id: `stock_${item.id}_${Date.now()}`,
                              name: isAr ? item.nameAr : item.nameFr,
                              url,
                              size: 250000,
                              duration: item.duration,
                              type: 'audio/wav',
                              volume: item.recommendedVolume,
                              isMuted: false,
                              isLoop: item.category !== 'sfx',
                              asBackgroundMusic: item.category !== 'sfx'
                            };
                            onMergeTrackImmediately(newTrack);
                          } finally {
                            setIsLoadingTrack(null);
                          }
                        }}
                        disabled={isLoading}
                        className="py-1.5 px-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-sm transition-all flex items-center justify-center gap-1"
                        title={isAr ? 'دمج هذا المؤثر/الموسيقى فوراً مع صوت الإلقاء المولد' : 'Fusionner directement avec la voix'}
                      >
                        <Wand2 className="w-3 h-3" />
                        <span>{isAr ? 'دمج فوري' : 'Mixer'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
