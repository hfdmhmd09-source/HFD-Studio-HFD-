import React, { useState, useEffect } from 'react';
import { DialectInfo, VoiceProfile, VOICE_TYPES } from '../constants';
import { AutoVoiceRecommendation } from '../services/voiceAutoSelectorService';
import { QuickVoicePreset, VoiceControls } from '../types';
import { 
  Globe, Volume2, Volume1, CheckCircle2, ChevronDown, 
  Search, SlidersHorizontal, User, Sparkles, Filter,
  Check, Mic, ChevronRight, Layers, LayoutGrid, ListFilter,
  Zap, Wrench, ShieldCheck, BookmarkPlus, Plus, Trash2, Heart, X
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const DEFAULT_QUICK_PRESETS: QuickVoicePreset[] = [
  {
    id: 'quick_doc_epic',
    name: 'وثائقي ناشيونال جيوغرافيك',
    icon: '🏛️',
    dialectId: 'fusha',
    voiceName: 'طارق (الراوي الحكيم)',
    voiceType: 'بالغ',
    gender: 'ذكر',
    controls: { temp: '0.85', emotion: '0.75', speed: '0.95', depth: '0.90', pitch: '0.95', drama: '0.75' },
    reverbPresetId: 'recording_studio',
    createdAt: 1700000000000
  },
  {
    id: 'quick_cinema_drama',
    name: 'دراما سينمائية مشحونة',
    icon: '🎭',
    dialectId: 'fusha',
    voiceName: 'صخر (الصوت الجهوري الدرامي)',
    voiceType: 'بالغ',
    gender: 'ذكر',
    controls: { temp: '0.85', emotion: '0.95', speed: '0.90', depth: '0.95', pitch: '0.85', drama: '0.95' },
    reverbPresetId: 'warm_hall',
    createdAt: 1700000000000
  },
  {
    id: 'quick_commercial_fast',
    name: 'إعلان تسويقي سريع وحيوي',
    icon: '📢',
    dialectId: 'gulf',
    voiceName: 'زياد (المتحمس الإعلاني)',
    voiceType: 'شاب',
    gender: 'ذكر',
    controls: { temp: '0.80', emotion: '0.90', speed: '1.15', depth: '0.75', pitch: '1.05', drama: '0.65' },
    reverbPresetId: 'radio_broadcast',
    createdAt: 1700000000000
  },
  {
    id: 'quick_spiritual_peace',
    name: 'سرد روحي وقصص إيمانية',
    icon: '🌿',
    dialectId: 'fusha',
    voiceName: 'أميرة (الوثائقية الرصينة)',
    voiceType: 'بالغة',
    gender: 'أنثى',
    controls: { temp: '0.90', emotion: '0.85', speed: '0.90', depth: '0.90', pitch: '0.90', drama: '0.85' },
    reverbPresetId: 'sacred_mosque',
    createdAt: 1700000000000
  },
  {
    id: 'quick_satirical_darija',
    name: 'بودكاست ساخر ومتهكم',
    icon: '😏',
    dialectId: 'moroccan',
    voiceName: 'سي البشير (الحكواتي الساخر)',
    voiceType: 'شخصية',
    gender: 'ذكر',
    controls: { temp: '0.65', emotion: '0.85', speed: '1.10', depth: '0.70', pitch: '1.05', drama: '0.80' },
    reverbPresetId: 'radio_broadcast',
    createdAt: 1700000000000
  }
];

interface VoiceStudioSelectorProps {
  dialects: DialectInfo[];
  selectedDialectId: string;
  onSelectDialect: (dialectId: string) => void;
  selectedVoiceName: string;
  onSelectVoice: (voiceName: string) => void;
  selectedType: string;
  onSelectType: (type: string) => void;
  selectedGender: string;
  onSelectGender: (gender: string) => void;
  filteredProfiles: VoiceProfile[];
  testingVoiceName: string | null;
  onTestVoiceSample: (profile: VoiceProfile, e: React.MouseEvent) => void;
  language: 'ar' | 'fr';
  generationMode?: 'manual' | 'auto';
  onChangeGenerationMode?: (mode: 'manual' | 'auto') => void;
  onTriggerAutoMatch?: () => void;
  autoRecommendation?: AutoVoiceRecommendation | null;
  currentVoiceControls?: VoiceControls;
  currentReverbPresetId?: string;
  onApplyQuickPreset?: (preset: QuickVoicePreset) => void;
}

export const VoiceStudioSelector: React.FC<VoiceStudioSelectorProps> = ({
  dialects,
  selectedDialectId,
  onSelectDialect,
  selectedVoiceName,
  onSelectVoice,
  selectedType,
  onSelectType,
  selectedGender,
  onSelectGender,
  filteredProfiles,
  testingVoiceName,
  onTestVoiceSample,
  language,
  generationMode = 'manual',
  onChangeGenerationMode,
  onTriggerAutoMatch,
  autoRecommendation,
  currentVoiceControls,
  currentReverbPresetId,
  onApplyQuickPreset
}) => {
  const isAr = language === 'ar';
  // Mode selection: 'tabs' (مبوبة بأناقة مع بطاقات مدمجة) or 'dropdowns' (قوائم منسدلة مضغوطة للغاية)
  const [viewMode, setViewMode] = useState<'tabs' | 'dropdowns'>('tabs');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialectDropdownOpen, setIsDialectDropdownOpen] = useState(false);
  const [isVoiceDropdownOpen, setIsVoiceDropdownOpen] = useState(false);

  // Quick Presets State
  const [customPresets, setCustomPresets] = useState<QuickVoicePreset[]>(() => {
    try {
      const stored = localStorage.getItem('savio_quick_voice_presets');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [showSavePresetModal, setShowSavePresetModal] = useState<boolean>(false);
  const [newPresetName, setNewPresetName] = useState<string>('');
  const [newPresetIcon, setNewPresetIcon] = useState<string>('🎙️');
  const [presetToast, setPresetToast] = useState<string | null>(null);

  // Save current preset
  const handleSaveCurrentAsPreset = () => {
    if (!newPresetName.trim()) return;

    const preset: QuickVoicePreset = {
      id: `custom_${Date.now()}`,
      name: newPresetName.trim(),
      icon: newPresetIcon || '🎙️',
      dialectId: selectedDialectId,
      voiceName: selectedVoiceName,
      voiceType: selectedType,
      gender: selectedGender,
      controls: currentVoiceControls || { temp: '0.80', emotion: '0.75', speed: '1.00', depth: '0.80', pitch: '1.00', drama: '0.70' },
      reverbPresetId: currentReverbPresetId || 'recording_studio',
      createdAt: Date.now()
    };

    const updated = [preset, ...customPresets];
    setCustomPresets(updated);
    try {
      localStorage.setItem('savio_quick_voice_presets', JSON.stringify(updated));
    } catch (e) {
      console.warn('Could not save custom preset to localStorage', e);
    }

    setPresetToast(isAr ? `تم حفظ القالب "${preset.name}" بنجاح!` : `Preset "${preset.name}" enregistré !`);
    setTimeout(() => setPresetToast(null), 3000);
    confetti({ particleCount: 35, spread: 55, origin: { y: 0.6 } });

    setShowSavePresetModal(false);
    setNewPresetName('');
  };

  // Delete custom preset
  const handleDeleteCustomPreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customPresets.filter(p => p.id !== id);
    setCustomPresets(updated);
    try {
      localStorage.setItem('savio_quick_voice_presets', JSON.stringify(updated));
    } catch (err) {
      console.warn(err);
    }
  };

  const currentDialect = dialects.find(d => d.id === selectedDialectId) || dialects[0];
  const activeProfile = filteredProfiles.find(p => p.name === selectedVoiceName) || 
    dialects.flatMap(d => d.profiles).find(p => p.name === selectedVoiceName);

  // Filtered by search if user is querying voices
  const displayedProfiles = filteredProfiles.filter(p => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return p.name.toLowerCase().includes(query) || 
      p.category.toLowerCase().includes(query) || 
      p.description.toLowerCase().includes(query);
  });

  return (
    <section className="glass-3d p-4 md:p-6 rounded-[32px] space-y-5 border border-amber-500/20 shadow-2xl relative overflow-hidden bg-gradient-to-b from-neutral-950/90 via-black/80 to-neutral-950/90">
      {/* Decorative ambient subtle glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header and Mode Toggle Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <span className="text-amber-400">{isAr ? '1 & 2. اختيار اللهجة والمؤدي الصوتي' : '1 & 2. Dialecte & Comédien Vocal'}</span>
            </h3>
          </div>
          <p className="text-xs text-neutral-400 mt-0.5">
            {isAr 
              ? 'اختر اللهجة والمؤدي عبر التبويبات السريعة أو القوائم المنسدلة المدمجة لتوفير المساحة' 
              : 'Sélectionnez le dialecte et le comédien via onglets ou listes déroulantes compactes'}
          </p>
        </div>

        {/* View mode toggle tabs: Tabs vs Dropdowns */}
        <div className="flex items-center bg-black/60 p-1 rounded-2xl border border-white/10 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('tabs')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              viewMode === 'tabs' 
                ? 'bg-amber-400 text-black shadow-md font-extrabold' 
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{isAr ? 'عرض مبوّب (Tabs)' : 'Onglets'}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('dropdowns')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              viewMode === 'dropdowns' 
                ? 'bg-amber-400 text-black shadow-md font-extrabold' 
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <ListFilter className="w-3.5 h-3.5" />
            <span>{isAr ? 'قوائم منسدلة (Dropdowns)' : 'Menus Déroulants'}</span>
          </button>
        </div>
      </div>

      {/* Mode Selector: الاختيار الذاتي (Manual) vs الاختيار التلقائي (Auto-Pilot) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-neutral-900/90 border border-white/10">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl text-black font-extrabold ${generationMode === 'auto' ? 'bg-cyan-400' : 'bg-amber-400'}`}>
            {generationMode === 'auto' ? <Zap className="w-4 h-4" /> : <Wrench className="w-4 h-4" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">
                {isAr ? 'نمط توليد الصوت:' : 'Mode de Sélection :' }
              </span>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                generationMode === 'auto' 
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' 
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}>
                {generationMode === 'auto' ? (isAr ? '⚡ اختيار تلقائي ذكي (Auto-Pilot)' : '⚡ Auto-Pilot') : (isAr ? '🎛️ اختيار ذاتي / يدوي' : '🎛️ Manuel')}
              </span>
            </div>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              {generationMode === 'auto'
                ? (isAr ? 'يقوم الذكاء الاصطناعي بتحليل النص واختيار المؤدي واللهجة والمعايير تلقائياً.' : 'L\'IA analyse le texte et choisit le comédien et les réglages automatiquement.')
                : (isAr ? 'تحكم كامل وتخصيص دقيق في اختيار اللهجة والمؤدي وجميع منزلقات الصوت.' : 'Contrôle total sur le dialecte, le comédien et tous les paramètres.')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
          <div className="flex bg-black/60 p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => onChangeGenerationMode?.('manual')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                generationMode === 'manual'
                  ? 'bg-amber-400 text-black shadow-md font-extrabold'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{isAr ? 'اختيار ذاتي' : 'Manuel'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onChangeGenerationMode?.('auto');
                onTriggerAutoMatch?.();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                generationMode === 'auto'
                  ? 'bg-cyan-400 text-black shadow-md font-extrabold'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{isAr ? 'اختيار تلقائي' : 'Automatique'}</span>
            </button>
          </div>

          {onTriggerAutoMatch && (
            <button
              type="button"
              onClick={onTriggerAutoMatch}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500/20 to-blue-500/20 hover:from-cyan-500/30 hover:to-blue-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
              title={isAr ? 'تحليل النص واقتراح أنسب صوت فوراً' : 'Analyser et adapter la voix'}
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isAr ? 'مطابقة صوتية للنص' : 'Adapter'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Auto Recommendation Banner if available */}
      {autoRecommendation && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/40 via-neutral-900 to-black/60 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 font-mono text-[10px] font-bold">
                🎯 {isAr ? 'المطابقة التلقائية المقترحة' : 'Recommandation Auto'} ({autoRecommendation.confidenceScore}% {isAr ? 'دقة' : 'confiance'})
              </span>
              <span className="text-xs font-bold text-white">
                {autoRecommendation.voiceName} • {autoRecommendation.dialectTitleAr}
              </span>
            </div>
            <p className="text-[11px] text-neutral-300 leading-relaxed">
              {isAr ? autoRecommendation.reasonAr : autoRecommendation.reasonFr}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-mono text-cyan-300 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
              {autoRecommendation.suggestedEmotion}
            </span>
          </div>
        </div>
      )}

      {/* Quick Voice Presets Section (القوالب الصوتية السريعة) */}
      <div className="p-4 rounded-3xl bg-neutral-900/90 border border-white/10 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <BookmarkPlus className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-white">
                  {isAr ? 'القوالب الصوتية السريعة (Quick Presets):' : 'Presets Vocaux Rapides :'}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {DEFAULT_QUICK_PRESETS.length + customPresets.length} {isAr ? 'قالب جاهز' : 'presets'}
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                {isAr 
                  ? 'طبّق تركيبة الصوت (المؤدي، السرعة، الطبقة، الصدى) بنقرة واحدة، أو احفظ إعداداتك كقالب مستقبلي' 
                  : 'Appliquez un profil complet (voix, tempo, pitch, reverb) en un clic'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSavePresetModal(true)}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs transition-all flex items-center gap-1.5 self-end sm:self-auto shadow-md"
            title={isAr ? 'حفظ إعدادات الصوت الحالية كقالب جاهز للمشاريع القادمة' : 'Sauvegarder comme preset'}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'حفظ كقالب جديد' : 'Nouveau preset'}</span>
          </button>
        </div>

        {presetToast && (
          <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{presetToast}</span>
          </div>
        )}

        {/* Presets Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {/* Built-in Studio Presets */}
          {DEFAULT_QUICK_PRESETS.map((preset) => {
            const isCurrentlyActive = selectedVoiceName === preset.voiceName && selectedDialectId === preset.dialectId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  if (onApplyQuickPreset) {
                    onApplyQuickPreset(preset);
                  } else {
                    onSelectDialect(preset.dialectId);
                    onSelectVoice(preset.voiceName);
                    onSelectType(preset.voiceType);
                    onSelectGender(preset.gender);
                  }
                  setPresetToast(isAr ? `تم تطبيق قالب "${preset.name}" بنجاح!` : `Preset "${preset.name}" appliqué !`);
                  setTimeout(() => setPresetToast(null), 2500);
                }}
                className={`p-2.5 rounded-2xl border text-right transition-all flex flex-col justify-between space-y-1.5 group hover:scale-[1.02] shadow-sm relative ${
                  isCurrentlyActive
                    ? 'bg-amber-500/20 border-amber-400 text-white shadow-amber-500/10'
                    : 'bg-black/50 border-white/10 hover:border-amber-500/40 text-neutral-300'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-base">{preset.icon}</span>
                  <span className="text-[10px] font-mono text-amber-400/80 bg-white/5 px-1.5 py-0.5 rounded">
                    {preset.controls.speed}x • {preset.reverbPresetId?.slice(0, 7)}
                  </span>
                </div>

                <div className="space-y-0.5">
                  <span className="text-xs font-extrabold line-clamp-1 group-hover:text-amber-300 transition-colors">
                    {preset.name}
                  </span>
                  <p className="text-[10px] text-neutral-400 truncate font-mono">
                    {preset.voiceName.split(' ')[0]} ({preset.dialectId})
                  </p>
                </div>
              </button>
            );
          })}

          {/* User Custom Presets */}
          {customPresets.map((preset) => {
            const isCurrentlyActive = selectedVoiceName === preset.voiceName && selectedDialectId === preset.dialectId;
            return (
              <div
                key={preset.id}
                onClick={() => {
                  if (onApplyQuickPreset) {
                    onApplyQuickPreset(preset);
                  } else {
                    onSelectDialect(preset.dialectId);
                    onSelectVoice(preset.voiceName);
                    onSelectType(preset.voiceType);
                    onSelectGender(preset.gender);
                  }
                  setPresetToast(isAr ? `تم تطبيق قالبك "${preset.name}"!` : `Preset "${preset.name}" appliqué !`);
                  setTimeout(() => setPresetToast(null), 2500);
                }}
                className={`p-2.5 rounded-2xl border text-right transition-all flex flex-col justify-between space-y-1.5 group hover:scale-[1.02] shadow-sm relative cursor-pointer ${
                  isCurrentlyActive
                    ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-cyan-500/10'
                    : 'bg-black/50 border-cyan-500/20 hover:border-cyan-400 text-neutral-300'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-base">{preset.icon || '⭐'}</span>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteCustomPreset(preset.id, e)}
                    className="p-1 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    title={isAr ? 'حذف هذا القالب' : 'Supprimer'}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>

                <div className="space-y-0.5">
                  <span className="text-xs font-extrabold line-clamp-1 group-hover:text-cyan-300 transition-colors">
                    {preset.name}
                  </span>
                  <p className="text-[10px] text-neutral-400 truncate font-mono">
                    {preset.voiceName.split(' ')[0]} ({preset.dialectId})
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Save Custom Quick Preset Modal */}
      {showSavePresetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div 
            className="w-full max-w-md bg-neutral-900 border border-white/15 rounded-3xl p-5 shadow-2xl space-y-4 text-start"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <BookmarkPlus className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-extrabold text-white">
                  {isAr ? 'حفظ إعدادات الصوت الحالية كقالب' : 'Enregistrer le Profil Vocal'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSavePresetModal(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-300">
                  {isAr ? 'اسم القالب الصوتي:' : 'Nom du preset :'}
                </label>
                <input
                  type="text"
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  placeholder={isAr ? "مثال: إعلانات انستغرام، بودكاست تاريخي..." : "Ex: Podcast, Pub..."}
                  className="w-full p-2.5 rounded-xl bg-neutral-950 border border-white/10 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              {/* Emoji icon picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-300">
                  {isAr ? 'أيقونة مميزة:' : 'Icône :'}
                </label>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {['🎙️', '🎭', '📢', '⚡', '👑', '🌿', '🔮', '😏', '🚀', '🌟'].map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setNewPresetIcon(emoji)}
                      className={`w-9 h-9 rounded-xl border text-base flex items-center justify-center transition-all ${
                        newPresetIcon === emoji
                          ? 'bg-amber-400/20 border-amber-400 scale-110'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary of current settings to be captured */}
              <div className="p-3 rounded-2xl bg-black/60 border border-white/5 text-[11px] text-neutral-400 space-y-1">
                <div className="text-neutral-300 font-bold">{isAr ? 'المعايير التي سيتم حفظها:' : 'Paramètres enregistrés :'}</div>
                <div>• المؤدي: <strong className="text-amber-300">{selectedVoiceName}</strong> ({selectedDialectId})</div>
                <div>• السرعة: {currentVoiceControls?.speed || '1.00'}x | الطبقة: {currentVoiceControls?.pitch || '1.00'}</div>
                <div>• بيئة الصدى: {currentReverbPresetId || 'استوديو تسجيل'}</div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowSavePresetModal(false)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-300 text-xs font-bold transition-all"
              >
                {isAr ? 'إلغاء' : 'Annuler'}
              </button>
              <button
                type="button"
                onClick={handleSaveCurrentAsPreset}
                disabled={!newPresetName.trim()}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-extrabold transition-all disabled:opacity-40 shadow-md"
              >
                {isAr ? 'حفظ في قوالبي' : 'Sauvegarder'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODE 1: COMPACT DROPDOWNS (قوائم منسدلة متكاملة لتقليل طول الصفحة لأقصى حد) */}
      {viewMode === 'dropdowns' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Dropdown 1: Dialect */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-amber-400" />
                <span>{isAr ? 'اللهجة المستهدفة:' : 'Dialecte cible :'}</span>
              </label>
              <div className="relative">
                <select
                  value={selectedDialectId}
                  onChange={(e) => {
                    const newDialectId = e.target.value;
                    onSelectDialect(newDialectId);
                    const d = dialects.find(dia => dia.id === newDialectId);
                    if (d && d.profiles[0]) {
                      onSelectVoice(d.profiles[0].name);
                    }
                  }}
                  className="w-full bg-neutral-900 border border-white/10 hover:border-amber-400 text-white rounded-xl px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400/40 appearance-none cursor-pointer"
                >
                  {dialects.map((d) => (
                    <option key={d.id} value={d.id} className="bg-neutral-900 text-white">
                      {d.title} ({d.profiles.length} {isAr ? 'مؤدي' : 'voix'})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-amber-400 absolute end-3 top-3 pointer-events-none" />
              </div>
            </div>

            {/* Dropdown 2: Voice Type (Age / Field) */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-amber-400" />
                <span>{isAr ? 'الفئة ونوع الإلقاء:' : 'Type de voix :'}</span>
              </label>
              <div className="relative">
                <select
                  value={selectedType}
                  onChange={(e) => onSelectType(e.target.value)}
                  className="w-full bg-neutral-900 border border-white/10 hover:border-amber-400 text-white rounded-xl px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400/40 appearance-none cursor-pointer"
                >
                  {VOICE_TYPES.map((vt) => (
                    <option key={vt} value={vt} className="bg-neutral-900 text-white">
                      {vt === 'قراء الكتب' 
                        ? (isAr ? '📚 قراء الكتب والروايات' : '📚 Lecteurs de Livres & Romans') 
                        : vt === 'بالغ' 
                          ? (isAr ? '👤 بالغ (Adult)' : '👤 Adulte') 
                          : vt === 'كبار السن' 
                            ? (isAr ? '👴 كبار السن والحكماء' : '👴 Seniors & Récitants') 
                            : (isAr ? '🎨 شخصية كارتونية وأطفال' : '🎨 Cartoon / Enfant')}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-amber-400 absolute end-3 top-3 pointer-events-none" />
              </div>
            </div>

            {/* Dropdown 3: Gender */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-amber-400" />
                <span>{isAr ? 'الجنس:' : 'Genre :'}</span>
              </label>
              <div className="relative">
                <select
                  value={selectedGender}
                  onChange={(e) => onSelectGender(e.target.value)}
                  className="w-full bg-neutral-900 border border-white/10 hover:border-amber-400 text-white rounded-xl px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400/40 appearance-none cursor-pointer"
                >
                  <option value="ذكر" className="bg-neutral-900 text-white">
                    {isAr ? '👨 ذكر (Homme)' : '👨 Homme'}
                  </option>
                  <option value="أنثى" className="bg-neutral-900 text-white">
                    {isAr ? '👩 أنثى (Femme)' : '👩 Femme'}
                  </option>
                </select>
                <ChevronDown className="w-4 h-4 text-amber-400 absolute end-3 top-3 pointer-events-none" />
              </div>
            </div>

            {/* Dropdown 4: Voice Actor Profile */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-300 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isAr ? 'المؤدي الصوتي:' : 'Comédien vocal :'}</span>
                </span>
                <span className="text-[10px] text-amber-400 font-mono">
                  {filteredProfiles.length} {isAr ? 'متاح' : 'disponibles'}
                </span>
              </label>
              <div className="relative">
                <select
                  value={selectedVoiceName}
                  onChange={(e) => onSelectVoice(e.target.value)}
                  className="w-full bg-black/80 border border-amber-500/50 hover:border-amber-400 text-amber-300 rounded-xl px-3.5 py-2.5 text-xs font-extrabold focus:outline-none focus:ring-2 focus:ring-amber-400/40 appearance-none cursor-pointer"
                >
                  {filteredProfiles.map((p) => (
                    <option key={p.name} value={p.name} className="bg-neutral-900 text-white">
                      {p.name} — ({p.category})
                    </option>
                  ))}
                  {filteredProfiles.length === 0 && (
                    <option value="" disabled className="bg-neutral-900 text-neutral-500">
                      {isAr ? 'لا يوجد مؤدين بهذا التصنيف' : 'Aucune voix disponible'}
                    </option>
                  )}
                </select>
                <ChevronDown className="w-4 h-4 text-amber-400 absolute end-3 top-3 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Active Voice Card with Quick Audio Audition */}
          {activeProfile && (
            <div className="p-4 rounded-2xl bg-neutral-900/80 border border-amber-500/30 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-base shrink-0">
                  🎙️
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-extrabold text-amber-300">{activeProfile.name}</h4>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-neutral-300 font-medium">
                      {activeProfile.category}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      {currentDialect?.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400 leading-relaxed max-w-2xl">
                    {activeProfile.description}
                  </p>
                </div>
              </div>

              {/* Audition Button */}
              <button
                type="button"
                onClick={(e) => onTestVoiceSample(activeProfile, e)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-md shrink-0 ${
                  testingVoiceName === activeProfile.name
                    ? 'bg-amber-400 text-black font-extrabold animate-pulse'
                    : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 hover:scale-[1.02]'
                }`}
              >
                {testingVoiceName === activeProfile.name ? (
                  <>
                    <Volume2 className="w-4 h-4 animate-bounce" />
                    <span>{isAr ? 'يتم الاستماع...' : 'Écoute en cours...'}</span>
                  </>
                ) : (
                  <>
                    <Volume1 className="w-4 h-4" />
                    <span>{isAr ? 'تجربة عينة صوت المؤدي' : 'Écouter l\'échantillon'}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: TABBED STUDIO (تبويبات أفقية منزلقة أنيقة مع بطاقات مدمجة للتصفح) */}
      {viewMode === 'tabs' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Dialect Tabs Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-300">
              <span className="flex items-center gap-1.5 text-amber-300">
                <Globe className="w-3.5 h-3.5" />
                <span>{isAr ? 'تبويبات اللهجات:' : 'Onglets des Dialectes :'}</span>
              </span>
              <span className="text-[11px] text-neutral-400 font-normal">
                {currentDialect?.title} • {currentDialect?.profiles.length} {isAr ? 'مؤدي' : 'voix'}
              </span>
            </div>

            {/* Horizontal Scrollable Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/10">
              {dialects.map((dialect) => {
                const isSelected = selectedDialectId === dialect.id;
                return (
                  <button
                    key={dialect.id}
                    type="button"
                    onClick={() => {
                      onSelectDialect(dialect.id);
                      if (dialect.profiles[0]) {
                        onSelectVoice(dialect.profiles[0].name);
                      }
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border flex items-center gap-2 shrink-0 ${
                      isSelected
                        ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-black border-amber-300 shadow-lg shadow-amber-500/20 font-extrabold scale-[1.02]'
                        : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <span>{dialect.title}</span>
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-black" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Secondary Sub-Tabs: Age/Category & Gender & Search */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-black/40 border border-white/5 items-center">
            {/* Voice Type Category Tabs */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-neutral-400 flex items-center gap-1">
                <Filter className="w-3 h-3 text-amber-400" />
                {isAr ? 'الفئة:' : 'Catégorie :'}
              </label>
              <div className="flex gap-1 overflow-x-auto pb-1">
                {VOICE_TYPES.map(vt => (
                  <button
                    key={vt}
                    type="button"
                    onClick={() => onSelectType(vt)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap transition-all ${
                      selectedType === vt 
                        ? 'bg-amber-400 text-black border-amber-300 shadow-sm' 
                        : 'border-white/10 bg-white/5 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {vt === 'قراء الكتب' 
                      ? (isAr ? '📚 كتب' : '📚 Livres') 
                      : vt === 'بالغ' 
                        ? (isAr ? 'بالغ' : 'Adulte') 
                        : vt === 'كبار السن' 
                          ? (isAr ? 'شيوخ' : 'Senior') 
                          : (isAr ? 'كارتون' : 'Cartoon')}
                  </button>
                ))}
              </div>
            </div>

            {/* Gender Toggle */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-neutral-400">
                {isAr ? 'الجنس:' : 'Genre :'}
              </label>
              <div className="flex gap-1.5">
                {['ذكر', 'أنثى'].map(gender => (
                  <button
                    key={gender}
                    type="button"
                    onClick={() => onSelectGender(gender)}
                    className={`flex-1 py-1 px-3 rounded-lg border text-xs font-bold transition-all text-center ${
                      selectedGender === gender 
                        ? 'bg-amber-500/20 text-amber-300 border-amber-400 font-extrabold shadow-sm' 
                        : 'border-white/10 bg-white/5 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {gender === 'ذكر' ? (isAr ? 'ذكر' : 'Homme') : (isAr ? 'أنثى' : 'Femme')}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Input */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-neutral-400 flex items-center justify-between">
                <span>{isAr ? 'بحث سريع عن مؤدي:' : 'Recherche :'}</span>
                <span className="text-[10px] text-amber-400 font-mono">
                  {displayedProfiles.length} {isAr ? 'مؤدي' : 'trouvés'}
                </span>
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute start-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث باسم المؤدي أو النمط...' : 'Nom ou style...'}
                  className="w-full bg-white/5 border border-white/10 rounded-xl ps-8 pe-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>
          </div>

          {/* Compact Voice Cards Grid (Limited Height to Prevent Long Pages) */}
          <div className="space-y-2">
            {displayedProfiles.length === 0 ? (
              <div className="p-6 text-center rounded-2xl bg-white/5 border border-dashed border-white/10 text-neutral-400 text-xs">
                <p>{isAr ? 'لم يتم العثور على مؤدين يطابقون هذه الفئة في اللهجة المختارة.' : 'Aucun comédien dans cette catégorie.'}</p>
                <button
                  type="button"
                  onClick={() => {
                    onSelectType('بالغ');
                    onSelectGender('ذكر');
                    setSearchQuery('');
                  }}
                  className="mt-2 text-amber-400 underline font-bold"
                >
                  {isAr ? 'إعادة ضبط المرشحات' : 'Réinitialiser les filtres'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 max-h-[360px] overflow-y-auto p-1 scrollbar-thin scrollbar-thumb-white/20">
                {displayedProfiles.map((profile, idx) => {
                  const isActive = selectedVoiceName === profile.name;
                  const isTestingThisVoice = testingVoiceName === profile.name;

                  return (
                    <div
                      key={idx}
                      onClick={() => onSelectVoice(profile.name)}
                      className={`p-3 rounded-2xl border text-start transition-all flex flex-col justify-between cursor-pointer space-y-2 relative ${
                        isActive 
                          ? 'border-amber-400 bg-gradient-to-br from-amber-950/60 to-neutral-900 shadow-lg ring-1 ring-amber-400/40' 
                          : 'border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/15'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <h5 className={`text-xs font-bold truncate ${isActive ? 'text-amber-300' : 'text-neutral-200'}`}>
                            {profile.name}
                          </h5>
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/10 text-neutral-300 font-medium shrink-0">
                            {profile.category}
                          </span>
                        </div>
                        <p className="text-[10px] text-neutral-400 leading-tight line-clamp-2">
                          {profile.description}
                        </p>
                      </div>

                      {/* Card Bottom: Selection tag + Audition button */}
                      <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 text-[10px]">
                          {isActive ? (
                            <span className="text-amber-400 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                              <span>{isAr ? 'محدد' : 'Actif'}</span>
                            </span>
                          ) : (
                            <span className="text-neutral-500">
                              {isAr ? 'اختر' : 'Choisir'}
                            </span>
                          )}
                        </div>

                        {/* Audition Button */}
                        <button
                          type="button"
                          onClick={(e) => onTestVoiceSample(profile, e)}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1 shadow-sm shrink-0 ${
                            isTestingThisVoice
                              ? 'bg-amber-400 text-black font-extrabold animate-pulse'
                              : 'bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 hover:border-amber-400'
                          }`}
                          title={isAr ? 'تجربة عينة صوت المؤدي' : 'Tester la voix'}
                        >
                          {isTestingThisVoice ? (
                            <>
                              <Volume2 className="w-3 h-3 animate-bounce" />
                              <span>{isAr ? 'تشغيل...' : 'Écoute...'}</span>
                            </>
                          ) : (
                            <>
                              <Volume1 className="w-3 h-3" />
                              <span>{isAr ? 'تجربة' : 'Essayer'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
