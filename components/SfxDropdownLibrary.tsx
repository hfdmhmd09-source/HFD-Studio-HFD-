import React, { useState } from 'react';
import { STOCK_SOUNDS, StockSoundItem, soundEffectsAndMusicService } from '../services/soundEffectsAndMusicService';
import { ExternalAudioTrack } from './ExternalAudioImporter';
import { 
  Sparkles, Play, Pause, Plus, Wand2, Check, 
  ChevronDown, ChevronUp, Music, GripVertical, 
  Trees, Building2, Layers, Volume2
} from 'lucide-react';

interface SfxDropdownLibraryProps {
  onSelectTrackForTimeline: (track: ExternalAudioTrack) => void;
  onMergeTrackWithVoice?: (track: ExternalAudioTrack) => void;
  currentGeneratedAudioUrl?: string | null;
  language?: 'ar' | 'fr';
}

export const SfxDropdownLibrary: React.FC<SfxDropdownLibraryProps> = ({
  onSelectTrackForTimeline,
  onMergeTrackWithVoice,
  currentGeneratedAudioUrl,
  language = 'ar'
}) => {
  const isAr = language === 'ar';
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);
  const [loadingTrackId, setLoadingTrackId] = useState<string | null>(null);
  const [addedTrackId, setAddedTrackId] = useState<string | null>(null);

  const categories = [
    { id: 'all', labelAr: 'الكل', labelFr: 'Tous' },
    { id: 'nature', labelAr: '🌿 أصوات الطبيعة', labelFr: '🌿 Nature' },
    { id: 'city', labelAr: '🏙️ أجواء المدينة', labelFr: '🏙️ Ville' },
    { id: 'transition', labelAr: '⚡ انتقال المشاهد', labelFr: '⚡ Transitions' },
    { id: 'music', labelAr: '🎼 موسيقى تصويرية', labelFr: '🎼 Musique' },
  ];

  const filteredSounds = selectedCategory === 'all'
    ? STOCK_SOUNDS
    : STOCK_SOUNDS.filter(s => s.category === selectedCategory);

  // Play / Pause preview
  const handleTogglePreview = async (item: StockSoundItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (playingTrackId === item.id) {
      if (audioElement) audioElement.pause();
      setPlayingTrackId(null);
      return;
    }

    try {
      setLoadingTrackId(item.id);
      if (audioElement) audioElement.pause();

      const url = await soundEffectsAndMusicService.getTrackBlobUrl(item.id);
      const audio = new Audio(url);
      audio.volume = item.recommendedVolume;
      audio.onended = () => setPlayingTrackId(null);
      audio.play().catch(err => console.warn(err));

      setAudioElement(audio);
      setPlayingTrackId(item.id);
    } catch (err) {
      console.warn('Failed to preview sound:', err);
    } finally {
      setLoadingTrackId(null);
    }
  };

  // Build ExternalAudioTrack object
  const buildAudioTrack = async (item: StockSoundItem): Promise<ExternalAudioTrack> => {
    const url = await soundEffectsAndMusicService.getTrackBlobUrl(item.id);
    return {
      id: `sfx_${item.id}_${Date.now()}`,
      name: isAr ? item.nameAr : item.nameFr,
      url,
      size: 250000,
      duration: item.duration,
      type: 'audio/wav',
      volume: item.recommendedVolume,
      isMuted: false,
      isLoop: item.category !== 'transition' && item.category !== 'sfx',
      asBackgroundMusic: item.category === 'music' || item.category === 'nature' || item.category === 'city'
    };
  };

  // Add to timeline
  const handleAddToTimeline = async (item: StockSoundItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      setLoadingTrackId(item.id);
      const track = await buildAudioTrack(item);
      onSelectTrackForTimeline(track);
      setAddedTrackId(item.id);
      setTimeout(() => setAddedTrackId(null), 2500);
    } catch (err) {
      console.error('Error adding track to timeline:', err);
    } finally {
      setLoadingTrackId(null);
    }
  };

  // Direct Merge
  const handleDirectMerge = async (item: StockSoundItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!onMergeTrackWithVoice) return;
    try {
      setLoadingTrackId(item.id);
      const track = await buildAudioTrack(item);
      onMergeTrackWithVoice(track);
      setAddedTrackId(item.id);
      setTimeout(() => setAddedTrackId(null), 2500);
    } catch (err) {
      console.error('Error merging track:', err);
    } finally {
      setLoadingTrackId(null);
    }
  };

  // HTML5 Drag and Drop Start
  const handleDragStart = (e: React.DragEvent, item: StockSoundItem) => {
    e.dataTransfer.setData('text/plain', item.id);
    e.dataTransfer.setData('application/json', JSON.stringify(item));
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div className="w-full rounded-2xl border border-white/10 bg-neutral-900/90 shadow-xl overflow-hidden transition-all">
      {/* Dropdown Toggle Header */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-start hover:bg-white/5 transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-black flex items-center justify-center font-bold text-sm shadow-md">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-extrabold text-white group-hover:text-amber-400 transition-colors">
                {isAr ? 'مكتبة المؤثرات الصوتية الجاهزة (SFX Library)' : 'Bibliothèque d\'effets sonores (SFX)'}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                {STOCK_SOUNDS.length} {isAr ? 'مؤثر' : 'sons'}
              </span>
            </div>
            <p className="text-[11px] text-neutral-400">
              {isAr 
                ? 'أصوات الطبيعة، أجواء المدينة، انتقال المشاهد والموسيقى — اسحب وأسقط مباشرة على خط الزمن أو انقر للإدراج' 
                : 'Nature, Ville, Transitions et Musique — Glissez-déposez sur la timeline ou cliquez pour ajouter'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-amber-400 font-bold hidden sm:inline">
            {isOpen ? (isAr ? 'طي القائمة' : 'Fermer') : (isAr ? 'عرض المؤثرات' : 'Ouvrir')}
          </span>
          <div className="p-1 rounded-lg bg-white/5 text-neutral-400 group-hover:text-white">
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4 text-amber-400" />}
          </div>
        </div>
      </button>

      {/* Expanded Dropdown Content */}
      {isOpen && (
        <div className="p-4 border-t border-white/10 space-y-3 bg-black/40 animate-in fade-in duration-200">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-white/10">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shrink-0 flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-amber-400 text-black border-amber-300 font-extrabold shadow-sm'
                      : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
                  }`}
                >
                  <span>{isAr ? cat.labelAr : cat.labelFr}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Drag & Drop Instruction Hint */}
          <div className="flex items-center justify-between text-[10px] text-neutral-400 bg-neutral-950/60 p-2 rounded-xl border border-white/5 px-3">
            <span className="flex items-center gap-1.5 text-amber-300">
              <GripVertical className="w-3.5 h-3.5" />
              <span>{isAr ? 'نصيحة: يمكنك سحب أي بطاقة وإفلاتها على خط الزمن في الأسفل مباشرة!' : 'Astuce: Vous pouvez glisser-déposer n\'importe quel son sur la timeline ci-dessous !'}</span>
            </span>
            <span className="font-mono text-neutral-500">
              {filteredSounds.length} {isAr ? 'عنصر متاح' : 'disponibles'}
            </span>
          </div>

          {/* Sounds Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[360px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-white/10">
            {filteredSounds.map((sound) => {
              const isPlaying = playingTrackId === sound.id;
              const isAdded = addedTrackId === sound.id;
              const isLoading = loadingTrackId === sound.id;

              return (
                <div
                  key={sound.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, sound)}
                  className="p-3 rounded-2xl border border-white/10 bg-neutral-900/90 hover:border-amber-400/40 transition-all flex flex-col justify-between space-y-2 cursor-grab active:cursor-grabbing group shadow-sm hover:scale-[1.01]"
                  title={isAr ? 'اسحب هذا المقطع لخط الزمن أو استخدم الأزرار' : 'Glissez vers la timeline'}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <GripVertical className="w-3.5 h-3.5 text-neutral-600 group-hover:text-amber-400 shrink-0" />
                        <span className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors">
                          {isAr ? sound.nameAr : sound.nameFr}
                        </span>
                      </div>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-amber-300 border border-white/10 shrink-0">
                        {sound.duration}s
                      </span>
                    </div>

                    <p className="text-[10px] text-neutral-400 leading-snug line-clamp-2">
                      {isAr ? sound.descriptionAr : sound.descriptionFr}
                    </p>
                  </div>

                  {/* Actions Row */}
                  <div className="flex items-center gap-1.5 pt-1.5 border-t border-white/5">
                    {/* Preview Button */}
                    <button
                      type="button"
                      onClick={(e) => handleTogglePreview(sound, e)}
                      disabled={isLoading}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1 ${
                        isPlaying
                          ? 'bg-amber-400 text-black border-amber-300 font-extrabold animate-pulse'
                          : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
                      }`}
                      title={isPlaying ? (isAr ? 'إيقاف' : 'Pause') : (isAr ? 'استماع' : 'Écouter')}
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isPlaying ? (isAr ? 'إيقاف' : 'Pause') : (isAr ? 'معاينة' : 'Écoute')}</span>
                    </button>

                    {/* Add to Timeline Button */}
                    <button
                      type="button"
                      onClick={(e) => handleAddToTimeline(sound, e)}
                      disabled={isLoading}
                      className={`py-1.5 px-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                        isAdded
                          ? 'bg-emerald-500 text-black font-extrabold'
                          : 'bg-amber-500/15 hover:bg-amber-400 hover:text-black text-amber-300 border border-amber-500/30'
                      }`}
                      title={isAr ? 'إدراج كموسيقى/مؤثر في خط الزمن' : 'Ajouter à la timeline'}
                    >
                      {isAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{isAdded ? (isAr ? 'أُضيف!' : 'Ajouté !') : (isAr ? 'خط الزمن' : 'Timeline')}</span>
                    </button>

                    {/* Direct Merge Button (if voice audio generated) */}
                    {currentGeneratedAudioUrl && onMergeTrackWithVoice && (
                      <button
                        type="button"
                        onClick={(e) => handleDirectMerge(sound, e)}
                        disabled={isLoading}
                        className="py-1.5 px-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-sm transition-all flex items-center justify-center gap-1"
                        title={isAr ? 'دمج فوري مع صوت الإلقاء' : 'Mixer avec la voix'}
                      >
                        <Wand2 className="w-3 h-3" />
                        <span>{isAr ? 'دمج' : 'Mix'}</span>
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
