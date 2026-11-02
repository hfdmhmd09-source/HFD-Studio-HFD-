import React, { useState, useEffect } from 'react';
import { StudioPreset, VoiceControls } from '../types';
import { DEFAULT_STUDIO_PRESETS } from '../constants';
import { 
  Sliders, Star, Sparkles, Check, Trash2, Plus, 
  RotateCcw, Download, Upload, Copy, Flame, Mic, 
  Radio, ShieldAlert, Heart, Zap, BookOpen, Film, PartyPopper, CheckCircle2
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface StudioPresetsManagerProps {
  currentSettings: {
    dialectId: string;
    voiceType: string;
    gender: string;
    voiceName: string;
    fieldId: string;
    controls: VoiceControls;
  };
  onApplyPreset: (preset: StudioPreset) => void;
  language?: 'ar' | 'fr';
}

const STORAGE_KEY = 'savio_studio_custom_presets_v1';

export const StudioPresetsManager: React.FC<StudioPresetsManagerProps> = ({
  currentSettings,
  onApplyPreset,
  language = 'ar'
}) => {
  const [customPresets, setCustomPresets] = useState<StudioPreset[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetDesc, setNewPresetDesc] = useState('');
  const [newPresetCat, setNewPresetCat] = useState<'satire' | 'news' | 'doc' | 'ads' | 'kids' | 'drama' | 'custom'>('satire');
  const [appliedPresetId, setAppliedPresetId] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customPresets));
    } catch (e) {
      console.warn('Failed to save custom presets to localStorage', e);
    }
  }, [customPresets]);

  const allPresets: StudioPreset[] = [...customPresets, ...DEFAULT_STUDIO_PRESETS];

  const filteredPresets = activeCategory === 'all' 
    ? allPresets 
    : activeCategory === 'custom'
      ? customPresets
      : allPresets.filter(p => p.category === activeCategory);

  const handleApply = (preset: StudioPreset) => {
    onApplyPreset(preset);
    setAppliedPresetId(preset.id);
    setNotification(language === 'ar' 
      ? `تم تفعيل قالب "${preset.name}" بنجاح!` 
      : `Préréglage "${preset.name}" activé avec succès !`
    );
    setTimeout(() => {
      setAppliedPresetId(null);
      setNotification(null);
    }, 2800);
  };

  const handleOpenSaveModal = () => {
    const suggestedName = language === 'ar'
      ? `قالب: ${currentSettings.voiceName.split(' ')[0]} (${currentSettings.controls.emotion} + ${currentSettings.controls.speed})`
      : `Preset: ${currentSettings.voiceName.split(' ')[0]} (${currentSettings.controls.emotion})`;
    setNewPresetName(suggestedName);
    setNewPresetDesc(language === 'ar' 
      ? `إعداد مخصص مع نبرة ${currentSettings.controls.emotion}، وسرعة ${currentSettings.controls.speed}، وطبقة ${currentSettings.controls.pitch}.`
      : `Configuration personnalisée : vitesse ${currentSettings.controls.speed}, pitch ${currentSettings.controls.pitch}.`
    );
    setShowSaveModal(true);
  };

  const handleSaveCurrentAsPreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPresetName.trim()) return;

    const newPreset: StudioPreset = {
      id: `custom_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      name: newPresetName.trim(),
      description: newPresetDesc.trim() || (language === 'ar' ? 'إعدادات استوديو مخصصة محفوظة من قبل المستخدم' : 'Preset personnalisé enregistré'),
      category: newPresetCat,
      isCustom: true,
      dialectId: currentSettings.dialectId,
      voiceType: currentSettings.voiceType,
      gender: currentSettings.gender as 'ذكر' | 'أنثى',
      voiceName: currentSettings.voiceName,
      fieldId: currentSettings.fieldId,
      controls: { ...currentSettings.controls },
      icon: newPresetCat === 'satire' ? 'PartyPopper' : newPresetCat === 'news' ? 'Radio' : 'Star',
      tags: [language === 'ar' ? 'مخصص' : 'Custom', currentSettings.controls.emotion, currentSettings.controls.speed],
      createdAt: Date.now()
    };

    setCustomPresets(prev => [newPreset, ...prev]);
    setShowSaveModal(false);
    confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
    setNotification(language === 'ar' 
      ? `🎉 تم حفظ القالب "${newPreset.name}" في مفضلتك!` 
      : `🎉 Préréglage "${newPreset.name}" enregistré avec succès !`
    );
    setTimeout(() => setNotification(null), 3000);
  };

  const handleDeleteCustomPreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomPresets(prev => prev.filter(p => p.id !== id));
  };

  // Check if current settings match a preset
  const isMatchingPreset = (preset: StudioPreset) => {
    return (
      preset.voiceName === currentSettings.voiceName &&
      preset.dialectId === currentSettings.dialectId &&
      preset.controls.emotion === currentSettings.controls.emotion &&
      preset.controls.speed === currentSettings.controls.speed &&
      preset.controls.pitch === currentSettings.controls.pitch &&
      preset.controls.temp === currentSettings.controls.temp
    );
  };

  const renderIcon = (iconName?: string) => {
    switch (iconName) {
      case 'PartyPopper': return <PartyPopper className="w-4 h-4 text-amber-400" />;
      case 'Radio': return <Radio className="w-4 h-4 text-blue-400" />;
      case 'ShieldAlert': return <ShieldAlert className="w-4 h-4 text-rose-400" />;
      case 'Zap': return <Zap className="w-4 h-4 text-orange-400" />;
      case 'Heart': return <Heart className="w-4 h-4 text-pink-400" />;
      case 'BookOpen': return <BookOpen className="w-4 h-4 text-emerald-400" />;
      case 'Film': return <Film className="w-4 h-4 text-indigo-400" />;
      default: return <Sparkles className="w-4 h-4 text-yellow-400" />;
    }
  };

  return (
    <div className="w-full rounded-[32px] glass-3d p-6 md:p-8 space-y-6 border border-amber-500/30 relative overflow-hidden">
      
      {/* Background soft glow */}
      <div className="absolute top-0 right-1/4 w-80 h-32 bg-amber-500/10 blur-3xl pointer-events-none"></div>

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base md:text-lg font-extrabold text-white flex items-center gap-2">
                <span>{language === 'ar' ? 'إعدادات الاستوديو المفضلة (Studio Presets)' : 'Préréglages Favoris du Studio'}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500 text-black">
                  1-Click Apply
                </span>
              </h3>
              <p className="text-xs text-neutral-400">
                {language === 'ar' 
                  ? 'اختر مزيجاً جاهزاً من (النبرة، السرعة، الطبقة، الشخصية) وطبقه بضغطة زر واحدة على أي نص.'
                  : 'Appliquez en un clic une combinaison experte de ton, vitesse, pitch et comédien.'}
              </p>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleOpenSaveModal}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 hover:scale-105 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{language === 'ar' ? 'حفظ إعداداتي الحالية كـ Preset' : 'Enregistrer réglages actuels'}</span>
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Quick Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: 'all', labelAr: 'الكل (All)', labelFr: 'Tous', count: allPresets.length },
          { id: 'drama', labelAr: '📚 قراءة الكتب والروايات', labelFr: '📚 Livres & Romans', count: allPresets.filter(p => p.category === 'drama').length },
          { id: 'doc', labelAr: '🏛️ كتب تاريخية ووثائقي', labelFr: '🏛️ Histoire & Savoirs', count: allPresets.filter(p => p.category === 'doc').length },
          { id: 'news', labelAr: '🎙️ إعلام واستقصاء', labelFr: '🎙️ Info & Enquête', count: allPresets.filter(p => p.category === 'news').length },
          { id: 'kids', labelAr: '🌸 أطفال وحكايات تربوية', labelFr: '🌸 Contes & Enfance', count: allPresets.filter(p => p.category === 'kids').length },
          { id: 'ads', labelAr: '📢 إعلانات سريعة', labelFr: '📢 Publicité', count: allPresets.filter(p => p.category === 'ads').length },
          { id: 'satire', labelAr: '🎭 سخرية وكوميديا', labelFr: '🎭 Satire & Humour', count: allPresets.filter(p => p.category === 'satire').length },
          { id: 'custom', labelAr: `⭐ قوالبي المخصصة (${customPresets.length})`, labelFr: `⭐ Mes Favoris (${customPresets.length})`, count: customPresets.length }
        ].map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeCategory === cat.id 
                ? 'bg-amber-500 text-black shadow-md font-extrabold scale-105' 
                : 'bg-white/5 border border-white/5 text-neutral-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <span>{language === 'ar' ? cat.labelAr : cat.labelFr}</span>
          </button>
        ))}
      </div>

      {/* Presets Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredPresets.map((preset) => {
          const isCurrent = isMatchingPreset(preset);
          const wasJustApplied = appliedPresetId === preset.id;

          return (
            <div
              key={preset.id}
              onClick={() => handleApply(preset)}
              className={`group relative p-4 rounded-2xl border text-right transition-all cursor-pointer flex flex-col justify-between ${
                isCurrent || wasJustApplied
                  ? 'border-amber-400 bg-gradient-to-br from-amber-950/60 via-neutral-900 to-black shadow-xl ring-2 ring-amber-400/40 scale-[1.02]'
                  : 'border-white/10 bg-neutral-900/60 hover:bg-neutral-800/80 hover:border-amber-500/40 hover:-translate-y-1'
              }`}
            >
              {/* Top Row: Icon + Name + Active Badge */}
              <div className="space-y-2 mb-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-white/10 border border-white/10">
                      {renderIcon(preset.icon)}
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/10 text-neutral-300 font-mono">
                      {preset.dialectId === 'moroccan' ? '🇲🇦 مغربية' : preset.dialectId === 'french' ? '🇫🇷 Français' : '🇸🇦 فصحى'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {preset.isCustom && (
                      <button
                        onClick={(e) => handleDeleteCustomPreset(preset.id, e)}
                        title={language === 'ar' ? 'حذف القالب' : 'Supprimer'}
                        className="p-1 rounded-md text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {isCurrent && (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded-full border border-amber-500/40">
                        <Check className="w-3 h-3 stroke-[3]" />
                        <span>نشط</span>
                      </span>
                    )}
                  </div>
                </div>

                <h4 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors line-clamp-1">
                  {preset.name}
                </h4>

                <p className="text-[11px] text-neutral-400 line-clamp-2 leading-relaxed">
                  {preset.description}
                </p>
              </div>

              {/* Middle: Voice & Parameters Badge Matrix */}
              <div className="pt-3 border-t border-white/5 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-amber-200/90 font-mono">
                  <span className="text-neutral-400 font-sans">{language === 'ar' ? 'الصوت:' : 'Voix:'}</span>
                  <span className="font-bold truncate max-w-[150px]">{preset.voiceName}</span>
                </div>

                {/* Parameters pills */}
                <div className="flex flex-wrap gap-1">
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/20 font-bold">
                    نبرة: {preset.controls.emotion}
                  </span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/20">
                    سرعة: {preset.controls.speed}
                  </span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/20">
                    طبقة: {preset.controls.pitch}
                  </span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/20">
                    حرارة: {preset.controls.temp}
                  </span>
                </div>
              </div>

              {/* Bottom: 1-Click Apply Button */}
              <div className="mt-3 pt-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleApply(preset);
                  }}
                  className={`w-full py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    isCurrent
                      ? 'bg-amber-500 text-black font-extrabold shadow-md'
                      : 'bg-white/5 hover:bg-amber-500 hover:text-black text-neutral-300 group-hover:border-amber-500/30'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{isCurrent ? (language === 'ar' ? 'مطبّق حالياً' : 'Actif') : (language === 'ar' ? 'تطبيق بضغطة زر واحدة' : 'Appliquer en 1 clic')}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Save Current Settings as Preset */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-neutral-900 border border-amber-500/40 rounded-3xl max-w-lg w-full p-6 md:p-8 space-y-6 shadow-2xl relative text-right">
            
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                <span>{language === 'ar' ? 'حفظ إعدادات الاستوديو المفضلة (Preset)' : 'Enregistrer ce Préréglage'}</span>
              </h3>
              <button
                onClick={() => setShowSaveModal(false)}
                className="text-neutral-400 hover:text-white text-sm font-bold px-2 py-1 rounded-lg hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCurrentAsPreset} className="space-y-4">
              {/* Preset Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-300">
                  {language === 'ar' ? 'اسم القالب المفضل' : 'Nom du préréglage'} *
                </label>
                <input
                  type="text"
                  required
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  placeholder={language === 'ar' ? 'مثلاً: نبرة ساخرة سريعة للبودكاست' : 'Ex: Satire politique rapide'}
                  className="w-full px-4 py-2.5 rounded-xl bg-neutral-950 border border-white/10 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-300">
                  {language === 'ar' ? 'تصنيف القالب' : 'Catégorie'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'satire', label: '🎭 ساخر وكاريكاتير' },
                    { id: 'news', label: '🎙️ إخباري واستقصاء' },
                    { id: 'ads', label: '📢 إعلانات وتسويق' },
                    { id: 'kids', label: '🌸 أطفال وسنن' },
                    { id: 'doc', label: '🕵️ وثائقي وحرب نفسية' },
                    { id: 'custom', label: '⭐ خاص ومخصص' }
                  ].map(c => (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => setNewPresetCat(c.id as any)}
                      className={`p-2 rounded-xl text-[11px] font-bold border transition-all text-center ${
                        newPresetCat === c.id
                          ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                          : 'border-white/5 bg-white/5 text-neutral-400 hover:bg-white/10'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-300">
                  {language === 'ar' ? 'الوصف وملاحظات الأداء (اختياري)' : 'Description (optionnel)'}
                </label>
                <textarea
                  rows={2}
                  value={newPresetDesc}
                  onChange={(e) => setNewPresetDesc(e.target.value)}
                  placeholder={language === 'ar' ? 'اكتب تذكيراً بسياق استخدام هذا القالب...' : 'Contexte d\'utilisation...'}
                  className="w-full px-4 py-2 rounded-xl bg-neutral-950 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              {/* Summary of settings to be captured */}
              <div className="p-3.5 rounded-2xl bg-neutral-950/80 border border-white/10 space-y-2">
                <h5 className="text-[11px] font-bold text-amber-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'المعايير التي سيتم التقاطها وحفظها:' : 'Paramètres capturés :'}</span>
                </h5>
                <div className="grid grid-cols-2 gap-2 text-[10px] text-neutral-300 font-mono">
                  <div>لهجة: <span className="text-white font-bold">{currentSettings.dialectId}</span></div>
                  <div>الصوت: <span className="text-white font-bold truncate">{currentSettings.voiceName}</span></div>
                  <div>النبرة: <span className="text-amber-300 font-bold">{currentSettings.controls.emotion}</span></div>
                  <div>السرعة: <span className="text-blue-300 font-bold">{currentSettings.controls.speed}</span></div>
                  <div>الطبقة: <span className="text-purple-300 font-bold">{currentSettings.controls.pitch}</span></div>
                  <div>الحرارة: <span className="text-emerald-300 font-bold">{currentSettings.controls.temp}</span></div>
                  <div>العمق: <span className="text-yellow-300 font-bold">{currentSettings.controls.depth}</span></div>
                  <div>الدراما: <span className="text-rose-300 font-bold">{currentSettings.controls.drama}</span></div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-extrabold text-xs shadow-lg shadow-amber-500/20 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>{language === 'ar' ? 'حفظ وتثبيت القالب في المفضلة' : 'Enregistrer le Préréglage'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSaveModal(false)}
                  className="px-5 py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white text-xs font-bold transition-all"
                >
                  {language === 'ar' ? 'إلغاء' : 'Annuler'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
