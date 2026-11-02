import React, { useState, useEffect, useRef } from 'react';
import { VoiceLayer, VoiceLayeringPreset } from '../types';
import { 
  DEFAULT_PRESET_LAYERS, 
  VOICE_LAYERING_PRESETS, 
  voiceLayeringService 
} from '../services/voiceLayeringService';
import { 
  Layers, Play, Pause, RotateCcw, Volume2, VolumeX, Sparkles, 
  Sliders, Plus, Trash2, Check, SlidersHorizontal, Eye, Shield, 
  Wand2, Radio, Ear, Music, CheckCircle2, AlertCircle, Film, Mic
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface VoiceLayeringStudioProps {
  currentGeneratedAudioUrl?: string | null;
  onApplyMergedLayers?: (mergedAudioUrl: string, summary: string) => void;
  language?: 'ar' | 'fr';
}

export const VoiceLayeringStudio: React.FC<VoiceLayeringStudioProps> = ({
  currentGeneratedAudioUrl,
  onApplyMergedLayers,
  language = 'ar'
}) => {
  const isAr = language === 'ar';

  // Layers State
  const [layers, setLayers] = useState<VoiceLayer[]>(DEFAULT_PRESET_LAYERS);
  const [activePresetId, setActivePresetId] = useState<string>('preset_shadow_whisper');
  const [isMerging, setIsMerging] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Playback State
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [totalDuration, setTotalDuration] = useState<number>(0);

  // Audio Context & nodes references for live real-time preview
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const gainNodesRef = useRef<Map<string, GainNode>>(new Map());
  const panNodesRef = useRef<Map<string, StereoPannerNode>>(new Map());
  const startTimeRef = useRef<number>(0);
  const pauseTimeRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);

  // When currentGeneratedAudioUrl changes, update main voice layer
  useEffect(() => {
    if (currentGeneratedAudioUrl) {
      setLayers(prev => prev.map(l => l.type === 'main_voice' ? { ...l, audioUrl: currentGeneratedAudioUrl } : l));
    }
  }, [currentGeneratedAudioUrl]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopLivePlayback();
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Update real-time Gain when layer volume changes
  const updateLayerGainInLivePlayback = (layerId: string, newVolume: number, isMuted: boolean, isSolo: boolean) => {
    const hasSolo = layers.some(l => l.id === layerId ? isSolo : l.isSolo);
    const audible = hasSolo ? isSolo : !isMuted;
    const gainNode = gainNodesRef.current.get(layerId);
    if (gainNode && audioContextRef.current) {
      const targetGain = audible ? newVolume : 0;
      gainNode.gain.setTargetAtTime(targetGain, audioContextRef.current.currentTime, 0.05);
    }
  };

  // Update real-time Pan when layer pan changes
  const updateLayerPanInLivePlayback = (layerId: string, newPan: number) => {
    const panNode = panNodesRef.current.get(layerId);
    if (panNode && audioContextRef.current) {
      panNode.pan.setTargetAtTime(Math.max(-1, Math.min(1, newPan)), audioContextRef.current.currentTime, 0.05);
    }
  };

  // Start Multi-Layer Live Playback
  const startLivePlayback = async () => {
    if (!currentGeneratedAudioUrl) {
      const msg = isAr ? '⚠️ يرجى توليد صوت الراوي أولاً للاستماع إلى تراكب الطبقات الحية.' : 'Veuillez générer la voix avant de tester.';
      setToastMessage(msg);
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new AudioCtxClass();
      }
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      const ctx = audioContextRef.current;
      stopLivePlayback(); // clean up previous nodes

      // 1. Decode main audio
      const mainBuffer = await voiceLayeringService.decodeAudio(currentGeneratedAudioUrl, ctx);
      setTotalDuration(mainBuffer.duration);

      const offset = pauseTimeRef.current % mainBuffer.duration;
      startTimeRef.current = ctx.currentTime - offset;

      const hasSolo = layers.some(l => l.isSolo);

      // 2. Spawn and connect each layer
      for (const layer of layers) {
        let buffer: AudioBuffer;
        if (layer.type === 'main_voice') {
          buffer = mainBuffer;
        } else if (layer.audioUrl) {
          try {
            buffer = await voiceLayeringService.decodeAudio(layer.audioUrl, ctx);
          } catch {
            buffer = voiceLayeringService.synthesizeHumanVocalBuffer(layer.type, mainBuffer.duration, ctx.sampleRate);
          }
        } else {
          buffer = voiceLayeringService.synthesizeHumanVocalBuffer(layer.type, mainBuffer.duration, ctx.sampleRate);
        }

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = layer.type !== 'main_voice';

        // Gain node for transparency
        const gainNode = ctx.createGain();
        const isAudible = hasSolo ? layer.isSolo : !layer.isMuted;
        gainNode.gain.value = isAudible ? layer.volume : 0;
        gainNodesRef.current.set(layer.id, gainNode);

        // Stereo Panner node
        const panNode = ctx.createStereoPanner();
        panNode.pan.value = Math.max(-1, Math.min(1, layer.pan));
        panNodesRef.current.set(layer.id, panNode);

        // Delay node
        const delayNode = ctx.createDelay(1.0);
        delayNode.delayTime.value = Math.max(0, (layer.delayMs || 0) / 1000);

        // Filter Node based on Blend Mode
        const filterNode = ctx.createBiquadFilter();
        if (layer.blendMode === 'whisper') {
          filterNode.type = 'bandpass';
          filterNode.frequency.value = 2200;
          filterNode.Q.value = 1.2;
        } else if (layer.blendMode === 'shadow') {
          filterNode.type = 'lowpass';
          filterNode.frequency.value = 450;
        } else if (layer.blendMode === 'ethereal') {
          filterNode.type = 'highshelf';
          filterNode.frequency.value = 3500;
          filterNode.gain.value = 3.0;
        } else if (layer.blendMode === 'doubler') {
          filterNode.type = 'peaking';
          filterNode.frequency.value = 3000;
          filterNode.gain.value = 2.5;
        } else {
          filterNode.type = 'allpass';
        }

        // Connect graph: source -> delay -> filter -> pan -> gain -> destination
        source.connect(delayNode);
        delayNode.connect(filterNode);
        filterNode.connect(panNode);
        panNode.connect(gainNode);
        gainNode.connect(ctx.destination);

        source.start(0, offset);
        audioSourcesRef.current.push(source);

        if (layer.type === 'main_voice') {
          source.onended = () => {
            setIsPlaying(false);
            pauseTimeRef.current = 0;
            setCurrentTime(0);
          };
        }
      }

      setIsPlaying(true);

      // Playback progress loop
      const updateProgress = () => {
        if (!audioContextRef.current || !isPlaying) return;
        const cur = audioContextRef.current.currentTime - startTimeRef.current;
        if (cur <= mainBuffer.duration) {
          setCurrentTime(cur);
          animFrameRef.current = requestAnimationFrame(updateProgress);
        } else {
          setCurrentTime(mainBuffer.duration);
        }
      };
      animFrameRef.current = requestAnimationFrame(updateProgress);
    } catch (err) {
      console.error('Error starting live multi-layer playback:', err);
    }
  };

  const stopLivePlayback = () => {
    audioSourcesRef.current.forEach(s => {
      try { s.stop(); s.disconnect(); } catch {}
    });
    audioSourcesRef.current = [];
    gainNodesRef.current.clear();
    panNodesRef.current.clear();
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      if (audioContextRef.current) {
        pauseTimeRef.current = audioContextRef.current.currentTime - startTimeRef.current;
      }
      stopLivePlayback();
      setIsPlaying(false);
    } else {
      startLivePlayback();
    }
  };

  const handleResetPlayback = () => {
    pauseTimeRef.current = 0;
    setCurrentTime(0);
    stopLivePlayback();
    setIsPlaying(false);
  };

  // Change Layer Volume (Transparency)
  const handleVolumeChange = (id: string, val: number) => {
    setLayers(prev => prev.map(l => {
      if (l.id === id) {
        updateLayerGainInLivePlayback(id, val, l.isMuted, l.isSolo);
        return { ...l, volume: val };
      }
      return l;
    }));
  };

  // Change Layer Pan (Stereo L/R)
  const handlePanChange = (id: string, val: number) => {
    setLayers(prev => prev.map(l => {
      if (l.id === id) {
        updateLayerPanInLivePlayback(id, val);
        return { ...l, pan: val };
      }
      return l;
    }));
  };

  // Change Layer Delay Offset
  const handleDelayChange = (id: string, val: number) => {
    setLayers(prev => prev.map(l => l.id === id ? { ...l, delayMs: val } : l));
  };

  // Change Layer Blend Mode
  const handleBlendModeChange = (id: string, mode: VoiceLayer['blendMode']) => {
    setLayers(prev => prev.map(l => l.id === id ? { ...l, blendMode: mode } : l));
  };

  // Toggle Layer Mute
  const handleToggleMute = (id: string) => {
    setLayers(prev => prev.map(l => {
      if (l.id === id) {
        const nextMuted = !l.isMuted;
        updateLayerGainInLivePlayback(id, l.volume, nextMuted, l.isSolo);
        return { ...l, isMuted: nextMuted };
      }
      return l;
    }));
  };

  // Toggle Layer Solo
  const handleToggleSolo = (id: string) => {
    setLayers(prev => prev.map(l => {
      const nextSolo = l.id === id ? !l.isSolo : false; // exclusive solo
      updateLayerGainInLivePlayback(l.id, l.volume, l.isMuted, nextSolo);
      return { ...l, isSolo: nextSolo };
    }));
  };

  // Remove Custom Layer
  const handleDeleteLayer = (id: string) => {
    setLayers(prev => prev.filter(l => l.id !== id));
  };

  // Apply Preset
  const handleApplyPreset = (preset: VoiceLayeringPreset) => {
    setActivePresetId(preset.id);
    setLayers(prev => {
      const main = prev.find(l => l.type === 'main_voice') || DEFAULT_PRESET_LAYERS[0];
      const newSubLayers: VoiceLayer[] = preset.layers
        .filter(pl => pl.type !== 'main_voice')
        .map((pl, idx) => ({
          id: `layer_${pl.type}_${Date.now()}_${idx}`,
          name: pl.name,
          type: pl.type,
          volume: pl.volume,
          pan: pl.pan,
          delayMs: pl.delayMs,
          isMuted: false,
          isSolo: false,
          blendMode: pl.blendMode,
          descriptionAr: pl.descriptionAr,
          color: pl.type === 'human_whisper' ? '#06b6d4' : pl.type === 'human_shadow' ? '#8b5cf6' : pl.type === 'human_choir' ? '#ec4899' : '#10b981'
        }));
      return [main, ...newSubLayers];
    });

    const msg = isAr ? `✨ تم تطبيق قالب: "${preset.nameAr}" بنجاح!` : `Preset "${preset.nameFr}" appliqué !`;
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
    confetti({ particleCount: 35, spread: 55, origin: { y: 0.6 } });
  };

  // Add a new subtle layer manually
  const handleAddSubtleLayer = (type: VoiceLayer['type']) => {
    const layerNames: Record<VoiceLayer['type'], string> = {
      main_voice: 'صوت الراوي',
      human_whisper: 'همس بشري خفي إضافي',
      human_shadow: 'صوت ظل باطني إضافي',
      human_choir: 'رنين كورال ملائكي',
      human_breath: 'أنفاس بشرية حية',
      crowd_murmur: 'همهمة حشود بعيدة',
      custom_sfx: 'طبقة مخصصة'
    };

    const newLayer: VoiceLayer = {
      id: `layer_custom_${Date.now()}`,
      name: layerNames[type],
      type,
      volume: 0.20,
      pan: 0.2,
      delayMs: 30,
      isMuted: false,
      isSolo: false,
      blendMode: type === 'human_whisper' ? 'whisper' : type === 'human_shadow' ? 'shadow' : 'natural',
      descriptionAr: 'طبقة صوتية بشرية مركبة مع تحكم بالشفافية والتموضع الاستريو',
      color: '#06b6d4'
    };

    setLayers([...layers, newLayer]);
  };

  // Bake & Merge Layers into Final WAV Output
  const handleMergeAndBakeLayers = async () => {
    if (!currentGeneratedAudioUrl) {
      setToastMessage(isAr ? '⚠️ يرجى توليد صوت الراوي أولاً قبل دمج الطبقات.' : 'Aucune piste vocale à fusionner.');
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    setIsMerging(true);
    stopLivePlayback();
    setIsPlaying(false);

    try {
      const mergedBlobUrl = await voiceLayeringService.mergeVoiceLayers({
        mainVoiceUrl: currentGeneratedAudioUrl,
        layers
      });

      const activeLayerCount = layers.filter(l => !l.isMuted && l.volume > 0.01).length;
      const summary = isAr 
        ? `تم تركيب ${activeLayerCount} طبقات صوتية بنجاح وضبط شفافيتها بدقة!` 
        : `${activeLayerCount} couches vocales fusionnées avec succès !`;

      if (onApplyMergedLayers) {
        onApplyMergedLayers(mergedBlobUrl, summary);
      }

      setToastMessage(`✨ ${summary}`);
      setTimeout(() => setToastMessage(null), 4000);
      confetti({ particleCount: 50, spread: 70, origin: { y: 0.5 } });
    } catch (err) {
      console.error('Error merging voice layers:', err);
      setToastMessage(isAr ? '❌ حدث خطأ أثناء دمج الطبقات الصوتية.' : 'Erreur de mixage.');
      setTimeout(() => setToastMessage(null), 3000);
    } finally {
      setIsMerging(false);
    }
  };

  // Helper formatting for dB
  const volumeToDb = (vol: number) => {
    if (vol <= 0.001) return '-∞ dB';
    const db = 20 * Math.log10(vol);
    return `${db.toFixed(1)} dB`;
  };

  return (
    <div className="p-4 sm:p-6 rounded-[28px] bg-gradient-to-b from-neutral-900 via-neutral-950 to-black border border-cyan-500/30 shadow-2xl space-y-5 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-black font-extrabold shadow-lg shadow-cyan-500/25">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                <span>{isAr ? 'استوديو الطبقات الصوتية المتعددة (Voice Layering Studio)' : 'Studio de Multi-pistes & Superposition Vocale'}</span>
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 font-bold">
                {layers.filter(l => !l.isMuted && l.volume > 0.01).length} {isAr ? 'طبقات نشطة' : 'actives'}
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              {isAr 
                ? 'تركيب طبقات صوتية متزامنة (صوت الراوي + مؤثر صوتي بشري خفي + صدى ملائكي) مع التحكم بشفافية كل طبقة' 
                : 'Superposez plusieurs pistes vocales (voix principale + murmure humain discret + résonance) avec opacité réglable'}
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          {/* Live Preview Button */}
          <button
            type="button"
            onClick={handleTogglePlay}
            disabled={!currentGeneratedAudioUrl}
            className={`px-4 py-2 rounded-xl text-xs font-black shadow-md transition-all flex items-center gap-2 ${
              isPlaying
                ? 'bg-rose-500 hover:bg-rose-400 text-white animate-pulse'
                : 'bg-cyan-400 hover:bg-cyan-300 text-black'
            } disabled:opacity-40 disabled:cursor-not-allowed`}
            title={isAr ? 'استماع مباشر لتراكب كافة الطبقات الصوتية' : 'Écoute multi-pistes en direct'}
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            <span>{isPlaying ? (isAr ? 'إيقاف مؤقت' : 'Pause') : (isAr ? 'معاينة الطبقات حياً' : 'Aperçu Direct')}</span>
          </button>

          {/* Merge & Bake Layers Button */}
          <button
            type="button"
            onClick={handleMergeAndBakeLayers}
            disabled={isMerging || !currentGeneratedAudioUrl}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black text-xs font-black shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2 disabled:opacity-40"
            title={isAr ? 'دمج وتثبيت كافة الطبقات الصوتية في ملف التسجيل المعتمد' : 'Fusionner et intégrer au mixage'}
          >
            {isMerging ? (
              <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{isAr ? 'دمج وتثبيت الطبقات' : 'Fusionner les Pistes'}</span>
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {toastMessage && (
        <div className="p-3 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-200 text-xs font-bold flex items-center justify-between gap-2 animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button type="button" onClick={() => setToastMessage(null)} className="text-neutral-400 hover:text-white px-2">✕</button>
        </div>
      )}

      {/* Playback Progress Indicator */}
      {isPlaying && (
        <div className="p-3 rounded-xl bg-black/60 border border-cyan-500/20 flex items-center gap-3">
          <span className="text-xs font-mono font-bold text-cyan-400">
            {currentTime.toFixed(1)}s / {totalDuration.toFixed(1)}s
          </span>
          <div className="flex-1 bg-white/10 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-cyan-400 h-full rounded-full transition-all duration-100" 
              style={{ width: `${(currentTime / (totalDuration || 1)) * 100}%` }}
            />
          </div>
          <button
            type="button"
            onClick={handleResetPlayback}
            className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white"
            title={isAr ? 'إعادة من البداية' : 'Recommencer'}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* QUICK PRESETS STRIP (قوالب الطبقات الجاهزة)                                */}
      {/* ========================================================================= */}
      <div className="space-y-2">
        <span className="text-[11px] font-extrabold text-neutral-400 block px-1">
          {isAr ? 'قوالب جاهزة للطبقات الصوتية (Quick Layering Presets):' : 'Préréglages de superposition rapide :'}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {VOICE_LAYERING_PRESETS.map(preset => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className={`p-3 rounded-2xl border text-right transition-all flex flex-col justify-between gap-1.5 ${
                  isSelected
                    ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-md shadow-cyan-500/10 scale-[1.01]'
                    : 'bg-black/40 hover:bg-white/5 border-white/10 text-neutral-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold flex items-center gap-1.5 text-cyan-300">
                    <span>{preset.nameAr.split(' ')[0]}</span>
                    <span>{preset.nameAr.slice(2)}</span>
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                </div>
                <p className="text-[10px] text-neutral-400 line-clamp-2">
                  {preset.descriptionAr}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* LAYERS MIXING CONSOLE (طاولة التحكم بشفافية وتموضع الطبقات)                */}
      {/* ========================================================================= */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-neutral-300 px-1">
          <span>{isAr ? 'الطبقات الصوتية ومستوى الشفافية (Voice Layers & Opacity Matrix):' : 'Pistes & Contrôle d\'Opacité :'}</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleAddSubtleLayer('human_whisper')}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-[11px] font-bold transition-all flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>{isAr ? '+ همس بشري' : '+ Murmure'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddSubtleLayer('human_shadow')}
              className="px-2.5 py-1 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 text-[11px] font-bold transition-all flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>{isAr ? '+ صوت باطني' : '+ Ombre'}</span>
            </button>
          </div>
        </div>

        {/* Individual Layer Sliders */}
        <div className="space-y-2.5">
          {layers.map((layer, idx) => {
            const isMain = layer.type === 'main_voice';
            const opacityPercent = Math.round(layer.volume * 100);

            return (
              <div
                key={layer.id}
                className={`p-4 rounded-2xl border transition-all space-y-3 ${
                  layer.isMuted 
                    ? 'bg-neutral-950/60 border-white/5 opacity-60' 
                    : isMain 
                    ? 'bg-gradient-to-r from-amber-500/10 via-neutral-900/90 to-black border-amber-500/30 shadow-md' 
                    : 'bg-black/60 border-cyan-500/20 hover:border-cyan-500/40 shadow-sm'
                }`}
              >
                {/* Layer Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div 
                      className="w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 shadow-sm"
                      style={{ 
                        backgroundColor: layer.color ? `${layer.color}25` : '#06b6d425',
                        color: layer.color || '#06b6d4',
                        border: `1px solid ${layer.color ? `${layer.color}40` : '#06b6d440'}`
                      }}
                    >
                      {idx + 1}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-white">
                          {layer.name}
                        </span>
                        {isMain && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold">
                            {isAr ? 'الأساس' : 'Master'}
                          </span>
                        )}
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white/5 text-neutral-400">
                          {layer.blendMode}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        {layer.descriptionAr}
                      </p>
                    </div>
                  </div>

                  {/* Layer Mute / Solo / Delete Buttons */}
                  <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleMute(layer.id)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold border transition-all flex items-center justify-center ${
                        layer.isMuted
                          ? 'bg-rose-500 text-white border-rose-400 font-black shadow-sm'
                          : 'bg-white/5 hover:bg-white/10 text-neutral-400 border-white/10'
                      }`}
                      title={isAr ? 'كتم هذه الطبقة (Mute)' : 'Muter'}
                    >
                      M
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleSolo(layer.id)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold border transition-all flex items-center justify-center ${
                        layer.isSolo
                          ? 'bg-amber-400 text-black border-amber-300 font-black shadow-sm'
                          : 'bg-white/5 hover:bg-white/10 text-neutral-400 border-white/10'
                      }`}
                      title={isAr ? 'عزل وانفراد هذه الطبقة فقط (Solo)' : 'Solo'}
                    >
                      S
                    </button>

                    {!isMain && (
                      <button
                        type="button"
                        onClick={() => handleDeleteLayer(layer.id)}
                        className="w-7 h-7 rounded-lg bg-white/5 hover:bg-rose-500/20 text-neutral-400 hover:text-rose-300 border border-white/10 transition-all flex items-center justify-center"
                        title={isAr ? 'حذف هذه الطبقة' : 'Supprimer'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Sliders Grid: Transparency (Volume) + Stereo Pan + Delay */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-white/5">
                  {/* Control 1: Transparency / Volume */}
                  <div className="space-y-1.5 bg-neutral-950/40 p-2.5 rounded-xl border border-white/5">
                    <div className="flex justify-between items-center text-[11px] font-bold">
                      <span className="text-neutral-300 flex items-center gap-1.5">
                        <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{isAr ? 'الشفافية الصوتية (Opacity):' : 'Transparence :'}</span>
                      </span>
                      <div className="flex items-center gap-1 font-mono text-[10px]">
                        <span className="text-cyan-300 font-extrabold">{opacityPercent}%</span>
                        <span className="text-neutral-500">({volumeToDb(layer.volume)})</span>
                      </div>
                    </div>

                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={layer.volume}
                      disabled={layer.isMuted}
                      onChange={(e) => handleVolumeChange(layer.id, parseFloat(e.target.value))}
                      className="w-full accent-cyan-400 h-1.5 bg-neutral-800 rounded-lg cursor-pointer"
                    />

                    <div className="flex justify-between text-[9px] text-neutral-500 font-mono">
                      <span>{isAr ? '0% (خافت/صامت)' : '0%'}</span>
                      <span>{isAr ? '50% (متوسط)' : '50%'}</span>
                      <span>{isAr ? '100% (بارز)' : '100%'}</span>
                    </div>
                  </div>

                  {/* Control 2: Stereo Pan (التموضع الاستريو) */}
                  <div className="space-y-1.5 bg-neutral-950/40 p-2.5 rounded-xl border border-white/5">
                    <div className="flex justify-between items-center text-[11px] font-bold">
                      <span className="text-neutral-300 flex items-center gap-1.5">
                        <Ear className="w-3.5 h-3.5 text-purple-400" />
                        <span>{isAr ? 'التموضع الاستريو (Pan):' : 'Panoramique :'}</span>
                      </span>
                      <span className="text-purple-300 font-mono text-[10px] font-extrabold">
                        {layer.pan === 0 ? (isAr ? 'الوسط (Center)' : 'Centre') : layer.pan < 0 ? `${Math.round(Math.abs(layer.pan) * 100)}% L` : `${Math.round(layer.pan * 100)}% R`}
                      </span>
                    </div>

                    <input
                      type="range"
                      min="-1"
                      max="1"
                      step="0.05"
                      value={layer.pan}
                      disabled={layer.isMuted}
                      onChange={(e) => handlePanChange(layer.id, parseFloat(e.target.value))}
                      className="w-full accent-purple-400 h-1.5 bg-neutral-800 rounded-lg cursor-pointer"
                    />

                    <div className="flex justify-between text-[9px] text-neutral-500 font-mono">
                      <span>{isAr ? 'L (يسار)' : 'Gauche'}</span>
                      <span>{isAr ? 'الوسط' : 'C'}</span>
                      <span>{isAr ? 'R (يمين)' : 'Droite'}</span>
                    </div>
                  </div>

                  {/* Control 3: Delay Offset (التأخير الزمني) & Blend Mode */}
                  <div className="space-y-1.5 bg-neutral-950/40 p-2.5 rounded-xl border border-white/5">
                    <div className="flex justify-between items-center text-[11px] font-bold">
                      <span className="text-neutral-300 flex items-center gap-1.5">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                        <span>{isAr ? 'التأخير والنمط (Delay & Mode):' : 'Délai & Mode :'}</span>
                      </span>
                      <span className="text-amber-300 font-mono text-[10px] font-extrabold">
                        {layer.delayMs}ms
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="0"
                        max="200"
                        step="5"
                        value={layer.delayMs}
                        disabled={layer.isMuted || isMain}
                        onChange={(e) => handleDelayChange(layer.id, parseInt(e.target.value, 10))}
                        className="w-2/3 accent-amber-400 h-1.5 bg-neutral-800 rounded-lg cursor-pointer disabled:opacity-30"
                      />

                      <select
                        value={layer.blendMode}
                        disabled={layer.isMuted || isMain}
                        onChange={(e) => handleBlendModeChange(layer.id, e.target.value as any)}
                        className="w-1/3 bg-black/60 border border-white/10 rounded-lg text-[10px] font-bold text-neutral-200 py-1 px-1.5 focus:border-amber-400 disabled:opacity-30"
                      >
                        <option value="natural">{isAr ? 'طبيعي' : 'Naturel'}</option>
                        <option value="whisper">{isAr ? 'همس' : 'Whisper'}</option>
                        <option value="shadow">{isAr ? 'ظل' : 'Shadow'}</option>
                        <option value="ethereal">{isAr ? 'أثيري' : 'Éthéré'}</option>
                        <option value="doubler">{isAr ? 'مضاعفة' : 'Doubler'}</option>
                      </select>
                    </div>

                    <div className="flex justify-between text-[9px] text-neutral-500 font-mono">
                      <span>0ms</span>
                      <span>100ms</span>
                      <span>200ms</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
