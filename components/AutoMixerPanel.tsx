import React, { useState } from 'react';
import { autoMixerService, AUTO_MIXER_PRESETS, AutoMixerPreset } from '../services/autoMixerService';
import { 
  Sliders, Wand2, Volume2, Sparkles, Check, 
  RotateCcw, Activity, ShieldCheck, Flame, Radio, 
  BookOpen, ChevronRight, Play, Pause, Zap
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface AutoMixerPanelProps {
  currentAudioUrl: string | null;
  onApplyMasteredAudio: (newAudioUrl: string, presetName: string) => void;
  language?: 'ar' | 'fr';
}

export const AutoMixerPanel: React.FC<AutoMixerPanelProps> = ({
  currentAudioUrl,
  onApplyMasteredAudio,
  language = 'ar'
}) => {
  const isAr = language === 'ar';
  const [selectedPresetId, setSelectedPresetId] = useState<string>('story_narrator');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [appliedPresetName, setAppliedPresetName] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  // Audio preview for the newly mastered audio
  const [previewAudio, setPreviewAudio] = useState<HTMLAudioElement | null>(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState<boolean>(false);

  const selectedPreset: AutoMixerPreset = AUTO_MIXER_PRESETS[selectedPresetId] || AUTO_MIXER_PRESETS.story_narrator;

  const handleApplyAutoMixer = async () => {
    if (!currentAudioUrl) return;

    setIsProcessing(true);
    try {
      const masteredUrl = await autoMixerService.processAudioWithPreset(currentAudioUrl, selectedPresetId);
      const name = isAr ? selectedPreset.nameAr : selectedPreset.nameFr;
      setAppliedPresetName(name);
      onApplyMasteredAudio(masteredUrl, name);
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
      setTimeout(() => setAppliedPresetName(null), 3500);
    } catch (err) {
      console.error('AutoMixer processing failed:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="w-full p-6 rounded-3xl glass-3d border border-amber-500/30 relative overflow-hidden space-y-6">
      {/* Background Ambience Glow */}
      <div className="absolute top-0 right-1/4 w-96 h-32 bg-gradient-to-r from-amber-500/10 to-orange-500/10 blur-3xl pointer-events-none"></div>

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 text-amber-400 border border-amber-500/30 shadow-lg shadow-amber-500/10">
            <Sliders className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-base font-extrabold text-white">
                {isAr ? 'الموزع الصوتي الذكي (Auto-Mixer)' : 'Auto-Mixer Intelligent & Mastering'}
              </h4>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-sm">
                EQ + Compressor
              </span>
            </div>
            <p className="text-xs text-neutral-400">
              {isAr 
                ? 'معالجة فورية وتلقائية للترددات (EQ) وضغط ديناميكي (Dynamic Compression) لملاءمة قراءة القصص والروايات بشكل سينمائي.' 
                : 'Égalisation multibande (EQ) et compression dynamique automatisées pour narration de romans et contes.'}
            </p>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleApplyAutoMixer}
            disabled={!currentAudioUrl || isProcessing}
            className={`px-5 py-2.5 rounded-2xl font-bold text-xs flex items-center gap-2 transition-all shadow-lg ${
              currentAudioUrl && !isProcessing
                ? 'gold-bg text-black hover:scale-105 active:scale-95 shadow-amber-500/20 cursor-pointer'
                : 'bg-white/10 text-neutral-500 border border-white/5 cursor-not-allowed'
            }`}
          >
            {isProcessing ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
                <span>{isAr ? 'جاري المعايرة والهندسة...' : 'Mastering en cours...'}</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4 fill-current" />
                <span>{isAr ? 'تطبيق المعايرة الذكية على الصوت' : 'Appliquer l\'Auto-Mixer'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Applied Feedback Toast */}
      {appliedPresetName && (
        <div className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            {isAr 
              ? `تم بنجاح تطبيق المعايرة الذكية: "${appliedPresetName}" على المقطع الصوتي!` 
              : `Mastering appliqué avec succès : "${appliedPresetName}" !`}
          </span>
        </div>
      )}

      {/* Presets Selection Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {Object.values(AUTO_MIXER_PRESETS).map((preset) => {
          const isSelected = selectedPresetId === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => setSelectedPresetId(preset.id)}
              className={`p-4 rounded-2xl border text-start transition-all flex flex-col justify-between space-y-2 ${
                isSelected 
                  ? 'border-amber-400 bg-gradient-to-br from-amber-950/40 to-neutral-900 shadow-xl ring-2 ring-amber-400/30 scale-[1.02]' 
                  : 'border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/15'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <h5 className={`text-xs font-bold ${isSelected ? 'text-amber-300' : 'text-neutral-200'}`}>
                    {isAr ? preset.nameAr : preset.nameFr}
                  </h5>
                  {isSelected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                </div>
                <p className="text-[10px] text-neutral-400 leading-relaxed">
                  {isAr ? preset.descriptionAr : preset.descriptionFr}
                </p>
              </div>

              {/* Technical Mini Specs Badges */}
              <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[9px] font-mono text-neutral-400">
                <span>Low: +{preset.bassGain}dB</span>
                <span>Mid: {preset.mudCutGain}dB</span>
                <span>Pres: +{preset.presenceGain}dB</span>
                <span className="text-amber-400">Ratio {preset.compressor.ratio}:1</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Visualizer of Auto-Mixer Parameters */}
      <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-neutral-300 font-bold">
            <Activity className="w-4 h-4 text-amber-400" />
            <span>{isAr ? 'مخطط الترددات والضغط المطبق (EQ & Compression Pipeline)' : 'Paramètres d\'Égalisation & Dynamique'}</span>
          </div>
          <span className="text-[10px] font-mono text-neutral-400">
            {isAr ? 'معايير الإلقاء الروائي والقصصي' : 'Standard Broadcast & Audiobook'}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 pt-2">
          {/* Highpass filter */}
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 space-y-1 text-center">
            <span className="text-[10px] text-neutral-400 block">{isAr ? 'عزل الخشونة (HPF)' : 'Coupe-bas (HPF)'}</span>
            <span className="text-xs font-bold text-amber-300 font-mono">{selectedPreset.lowCutFreq} Hz</span>
          </div>

          {/* Warmth & Body */}
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 space-y-1 text-center">
            <span className="text-[10px] text-neutral-400 block">{isAr ? 'دفء الصدر (Bass)' : 'Chaleur (Grave)'}</span>
            <span className="text-xs font-bold text-amber-300 font-mono">+{selectedPreset.bassGain} dB ({selectedPreset.bassFreq}Hz)</span>
          </div>

          {/* Mud Cut */}
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 space-y-1 text-center">
            <span className="text-[10px] text-neutral-400 block">{isAr ? 'تصفية الصدى (Mid)' : 'Nettoyage (Bas-Méd)'}</span>
            <span className="text-xs font-bold text-amber-300 font-mono">{selectedPreset.mudCutGain} dB ({selectedPreset.mudCutFreq}Hz)</span>
          </div>

          {/* Consonant presence */}
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 space-y-1 text-center">
            <span className="text-[10px] text-neutral-400 block">{isAr ? 'وضوح الحروف (Pres.)' : 'Diction (Présence)'}</span>
            <span className="text-xs font-bold text-amber-300 font-mono">+{selectedPreset.presenceGain} dB ({selectedPreset.presenceFreq}Hz)</span>
          </div>

          {/* Air & Breath */}
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 space-y-1 text-center">
            <span className="text-[10px] text-neutral-400 block">{isAr ? 'نقاء الهواء (Air)' : 'Aération (Aigus)'}</span>
            <span className="text-xs font-bold text-amber-300 font-mono">{selectedPreset.airGain >= 0 ? `+${selectedPreset.airGain}` : selectedPreset.airGain} dB</span>
          </div>

          {/* Compression Ratio */}
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-1 text-center">
            <span className="text-[10px] text-amber-300 block">{isAr ? 'نسبة الضغط (Comp)' : 'Compression'}</span>
            <span className="text-xs font-bold text-white font-mono">{selectedPreset.compressor.ratio}:1 @ {selectedPreset.compressor.threshold}dB</span>
          </div>
        </div>
      </div>
    </div>
  );
};
