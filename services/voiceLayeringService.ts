/**
 * VoiceLayeringService: Multi-track Voice Layering & Acoustic Transparency Studio
 * Allows overlaying multiple vocal layers (main narrator voice + subtle human vocal effects,
 * whispers, ethereal choirs, subconscious shadows, and breaths) with full transparency,
 * volume, stereo panning, delay offset, and acoustic blend mode controls.
 */

import { VoiceLayer, VoiceLayeringPreset } from '../types';
import { audioBufferToWavBlob } from './autoMixerService';

export const DEFAULT_PRESET_LAYERS: VoiceLayer[] = [
  {
    id: 'layer_main',
    name: 'صوت الراوي الأساسي (Main Narrator Track)',
    type: 'main_voice',
    volume: 1.0, // 100% opacity
    pan: 0.0, // Center
    delayMs: 0,
    isMuted: false,
    isSolo: false,
    blendMode: 'natural',
    descriptionAr: 'الصوت الأصلي المولد للراوي بدرجة نقاء ووضوح كاملة دون أي تعديل',
    color: '#f59e0b'
  },
  {
    id: 'layer_whisper',
    name: 'همس بشري خفي (Subtle Human Whisper)',
    type: 'human_whisper',
    volume: 0.22, // 22% transparency (subtle background presence)
    pan: 0.25, // Slight Right
    delayMs: 25,
    isMuted: false,
    isSolo: false,
    blendMode: 'whisper',
    descriptionAr: 'مؤثر همس بشري ناعم يرافق الصوت الأساسي ليمنح جواً من السرية والقرب الحميمي',
    color: '#06b6d4'
  },
  {
    id: 'layer_shadow',
    name: 'صوت الضمير والظل الباطني (Subconscious Vocal Shadow)',
    type: 'human_shadow',
    volume: 0.18, // 18% transparency
    pan: -0.25, // Slight Left
    delayMs: 40,
    isMuted: false,
    isSolo: false,
    blendMode: 'shadow',
    descriptionAr: 'ترددات صوتية بشرية دافئة وعميقة تجسد الصوت الداخلي أو الخواطر المستترة',
    color: '#8b5cf6'
  },
  {
    id: 'layer_choir',
    name: 'رنين هارموني ملائكي (Ethereal Vocal Resonance)',
    type: 'human_choir',
    volume: 0.16, // 16% transparency
    pan: 0.0, // Wide stereo
    delayMs: 70,
    isMuted: true, // Muted by default, user can unmute
    isSolo: false,
    blendMode: 'ethereal',
    descriptionAr: 'رنين صوتي متعدد الطبقات يضفي طابعاً روحانياً مهيباً في المشاهد الوجدانية والابتهالات',
    color: '#ec4899'
  },
  {
    id: 'layer_breath',
    name: 'أنفاس بشرية حية وتنهد (Organic Breaths & Sighs)',
    type: 'human_breath',
    volume: 0.20,
    pan: 0.0,
    delayMs: 0,
    isMuted: true,
    isSolo: false,
    blendMode: 'natural',
    descriptionAr: 'إشارات تنفس طبيعية تزيد من الإحساس البشري التلقائي وتملأ السكتات التأملية',
    color: '#10b981'
  }
];

export const VOICE_LAYERING_PRESETS: VoiceLayeringPreset[] = [
  {
    id: 'preset_shadow_whisper',
    nameAr: '🤫 همس الأسرار والخواطر الباطنية (Secret Whisper & Shadow)',
    nameFr: '🤫 Murmures Secrets & Ombre Intérieure',
    descriptionAr: 'مزيج راوٍ مع همس بشري خفيف (22%) وظل باطني (18%) ليمنح انطباعاً نفسياً عميقاً',
    icon: 'Eye',
    layers: [
      { type: 'main_voice', name: 'الراوي', volume: 1.0, pan: 0, delayMs: 0, blendMode: 'natural', descriptionAr: 'صوت أساسي' },
      { type: 'human_whisper', name: 'همس خفي', volume: 0.24, pan: 0.3, delayMs: 25, blendMode: 'whisper', descriptionAr: 'همس يمين' },
      { type: 'human_shadow', name: 'ظل باطني', volume: 0.20, pan: -0.3, delayMs: 45, blendMode: 'shadow', descriptionAr: 'صوت باطني يسار' }
    ]
  },
  {
    id: 'preset_epic_cinema',
    nameAr: '🎬 سرد سينمائي فخم ومضاعفة هوليوود (Cinema Vocal Doubler)',
    nameFr: '🎬 Doublage Cinématique Hollywoodien',
    descriptionAr: 'مضاعفة صوتية استريو واسعة مع تأخير 35ms لضخامة الحضور في الإعلانات والروايات الملحمية',
    icon: 'Film',
    layers: [
      { type: 'main_voice', name: 'الراوي', volume: 1.0, pan: 0, delayMs: 0, blendMode: 'natural', descriptionAr: 'صوت أساسي' },
      { type: 'human_whisper', name: 'مضاعفة هوليوودية', volume: 0.35, pan: 0.4, delayMs: 35, blendMode: 'doubler', descriptionAr: 'تكرار استريو يمين' },
      { type: 'human_shadow', name: 'تضخيم عميق', volume: 0.25, pan: -0.4, delayMs: 38, blendMode: 'doubler', descriptionAr: 'تكرار استريو يسار' }
    ]
  },
  {
    id: 'preset_spiritual_resonance',
    nameAr: '🕌 ابتهال وروحانيات مع صدى ملائكي (Spiritual Ethereal Choir)',
    nameFr: '🕌 Résonance Spirituelle & Chœur Éthéré',
    descriptionAr: 'رنين هارموني لطيف يعانق الصوت في الأدعية والتأملات الدينية والمشاهد الإيمانية',
    icon: 'Sparkles',
    layers: [
      { type: 'main_voice', name: 'الراوي', volume: 1.0, pan: 0, delayMs: 0, blendMode: 'natural', descriptionAr: 'صوت أساسي' },
      { type: 'human_choir', name: 'رنين ملائكي', volume: 0.25, pan: 0, delayMs: 80, blendMode: 'ethereal', descriptionAr: 'رنين هارموني واسع' }
    ]
  },
  {
    id: 'preset_organic_documentary',
    nameAr: '🎙️ وثائقي حيوي مع أنفاس طبيعية (Organic Living Documentary)',
    nameFr: '🎙️ Documentaire Réaliste & Souffle Humain',
    descriptionAr: 'أنفاس بشرية حية وتنهدات بين الوقفات لإبعاد أي شعور آلي وإضفاء مصداقية وثائقية حقيقية',
    icon: 'Mic',
    layers: [
      { type: 'main_voice', name: 'الراوي', volume: 1.0, pan: 0, delayMs: 0, blendMode: 'natural', descriptionAr: 'صوت أساسي' },
      { type: 'human_breath', name: 'أنفاس وسكتات حية', volume: 0.22, pan: 0, delayMs: 0, blendMode: 'natural', descriptionAr: 'تنفس عفوي' }
    ]
  }
];

class VoiceLayeringService {
  private liveAudioCtx: AudioContext | null = null;
  private activeSources: AudioBufferSourceNode[] = [];
  private activeGainNodes: Map<string, GainNode> = new Map();
  private activePanNodes: Map<string, StereoPannerNode> = new Map();
  private playbackStartTime: number = 0;
  private isLivePlaying: boolean = false;

  private getAudioContext(): AudioContext {
    if (!this.liveAudioCtx || this.liveAudioCtx.state === 'closed') {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      this.liveAudioCtx = new AudioCtxClass();
    }
    if (this.liveAudioCtx.state === 'suspended') {
      this.liveAudioCtx.resume();
    }
    return this.liveAudioCtx;
  }

  /**
   * Helper to decode an audio URL into an AudioBuffer
   */
  async decodeAudio(url: string, targetCtx?: BaseAudioContext): Promise<AudioBuffer> {
    const res = await fetch(url);
    const arrayBuffer = await res.arrayBuffer();
    const ctx = targetCtx || this.getAudioContext();
    return await ctx.decodeAudioData(arrayBuffer);
  }

  /**
   * Synthesize special human acoustic layers (whisper, choir, shadow, breath)
   */
  synthesizeHumanVocalBuffer(
    type: VoiceLayer['type'],
    duration: number,
    sampleRate: number = 44100
  ): AudioBuffer {
    const safeDuration = Math.max(2.0, Math.min(duration, 300));
    const numSamples = Math.floor(sampleRate * safeDuration);
    const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
    const tempCtx = new AudioCtxClass();
    const buffer = tempCtx.createBuffer(2, numSamples, sampleRate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    if (type === 'human_whisper') {
      // Formant-filtered whisper with organic aspiration
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const white = Math.random() * 2 - 1;
        // Pinkish breath filtering
        b0 = 0.99 * b0 + white * 0.08;
        b1 = 0.95 * b1 + white * 0.15;
        b2 = 0.60 * b2 + white * 0.28;
        const breath = (b0 + b1 + b2) * 0.08;
        
        // Formant vowels resonance modulation (cycles every ~2.5 seconds like syllables)
        const syllableCycle = Math.sin(2 * Math.PI * 0.8 * t) * 0.5 + 0.5;
        const formant1 = Math.sin(2 * Math.PI * 780 * t) * 0.03 * syllableCycle;
        const formant2 = Math.sin(2 * Math.PI * 2150 * t) * 0.02 * (1 - syllableCycle);
        
        // Gentle breathing dynamics envelope
        const breathWave = 0.7 + 0.3 * Math.sin(2 * Math.PI * 0.25 * t);
        
        left[i] = (breath + formant1 + formant2) * breathWave;
        right[i] = (breath * 0.9 + formant1 * 1.1 + formant2 * 0.8) * breathWave;
      }
    } else if (type === 'human_shadow') {
      // Subconscious warm low-frequency vocal drone & murmur
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        // Warm vocal fundamentals (A2 110Hz and D3 146.8Hz)
        const f1 = Math.sin(2 * Math.PI * 110 * t + Math.sin(t * 1.5) * 0.3) * 0.08;
        const f2 = Math.sin(2 * Math.PI * 165 * t) * 0.04;
        const f3 = Math.sin(2 * Math.PI * 220 * t) * 0.02;
        const bodyMurmur = (Math.random() * 2 - 1) * 0.015;
        
        // Slow pulsing
        const lfo = 0.8 + 0.2 * Math.sin(2 * Math.PI * 0.18 * t);
        
        left[i] = (f1 + f2 + f3 + bodyMurmur) * lfo;
        right[i] = (f1 * 0.95 + f2 * 1.05 + f3 * 0.9 + bodyMurmur * 1.1) * lfo;
      }
    } else if (type === 'human_choir') {
      // Ethereal vocal choral harmony (A major chord A3, C#4, E4 with slow choir vibrato)
      const choralNotes = [220.0, 277.18, 329.63, 440.0];
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        let sumL = 0;
        let sumR = 0;
        choralNotes.forEach((freq, idx) => {
          const vibrato = Math.sin(2 * Math.PI * (4.5 + idx * 0.3) * t) * 1.5;
          const tone = Math.sin(2 * Math.PI * (freq + vibrato) * t);
          const panOffset = (idx % 2 === 0 ? 1.1 : 0.9);
          sumL += tone * 0.03 * panOffset;
          sumR += tone * 0.03 * (2 - panOffset);
        });
        const envelope = Math.min(1, t / 1.5) * Math.min(1, (safeDuration - t) / 2.0);
        left[i] = sumL * envelope;
        right[i] = sumR * envelope;
      }
    } else if (type === 'human_breath') {
      // Periodic human breath in-and-out cycles
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        // Breathing cycle: every 5 seconds, 1.2 second breath
        const cycle = t % 5.0;
        let breathAmp = 0;
        if (cycle < 1.2) {
          const p = cycle / 1.2;
          breathAmp = Math.sin(p * Math.PI) * 0.12;
        }
        const white = Math.random() * 2 - 1;
        left[i] = white * breathAmp;
        right[i] = white * breathAmp * 0.92;
      }
    } else {
      // Generic subtle warm murmur
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const low = Math.sin(2 * Math.PI * 130 * t) * 0.05;
        const air = (Math.random() * 2 - 1) * 0.02;
        left[i] = low + air;
        right[i] = low * 0.9 + air * 1.1;
      }
    }

    tempCtx.close();
    return buffer;
  }

  /**
   * Bakes & Merges all active vocal layers into a single mastered WAV audio file
   * using OfflineAudioContext.
   */
  async mergeVoiceLayers(options: {
    mainVoiceUrl: string;
    layers: VoiceLayer[];
  }): Promise<string> {
    const { mainVoiceUrl, layers } = options;

    // 1. Decode main voice
    const mainBuffer = await this.decodeAudio(mainVoiceUrl);
    const sampleRate = mainBuffer.sampleRate;
    const duration = mainBuffer.length / sampleRate;
    const totalDuration = duration + 1.2; // small release tail
    const totalFrames = Math.floor(sampleRate * totalDuration);

    const offlineCtx = new OfflineAudioContext(2, totalFrames, sampleRate);

    // Check if any layer is soloed
    const hasSolo = layers.some(l => l.isSolo);

    // Render Main Voice Layer
    const mainLayerConfig = layers.find(l => l.type === 'main_voice') || {
      volume: 1.0,
      pan: 0,
      delayMs: 0,
      isMuted: false,
      isSolo: false
    };

    const isMainAudible = hasSolo ? mainLayerConfig.isSolo : !mainLayerConfig.isMuted;

    if (isMainAudible && mainLayerConfig.volume > 0.001) {
      const mainSource = offlineCtx.createBufferSource();
      mainSource.buffer = mainBuffer;

      const mainGain = offlineCtx.createGain();
      mainGain.gain.value = mainLayerConfig.volume;

      const mainPan = offlineCtx.createStereoPanner();
      mainPan.pan.value = Math.max(-1, Math.min(1, mainLayerConfig.pan));

      mainSource.connect(mainPan);
      mainPan.connect(mainGain);
      mainGain.connect(offlineCtx.destination);
      mainSource.start(0);
    }

    // Render Sub-Layers (human vocal fx, whispers, choirs, shadows, breaths)
    for (const layer of layers) {
      if (layer.type === 'main_voice') continue; // already handled
      const isAudible = hasSolo ? layer.isSolo : !layer.isMuted;
      if (!isAudible || layer.volume < 0.005) continue;

      let layerBuffer: AudioBuffer;
      if (layer.audioUrl) {
        try {
          layerBuffer = await this.decodeAudio(layer.audioUrl, offlineCtx);
        } catch {
          layerBuffer = this.synthesizeHumanVocalBuffer(layer.type, duration, sampleRate);
        }
      } else {
        layerBuffer = this.synthesizeHumanVocalBuffer(layer.type, duration, sampleRate);
      }

      const layerSource = offlineCtx.createBufferSource();
      layerSource.buffer = layerBuffer;
      layerSource.loop = true; // loop along narrator track

      // Delay Node
      const delaySec = Math.max(0, (layer.delayMs || 0) / 1000);
      const delayNode = offlineCtx.createDelay(1.0);
      delayNode.delayTime.value = delaySec;

      // Filter Node based on Blend Mode
      const filterNode = offlineCtx.createBiquadFilter();
      if (layer.blendMode === 'whisper') {
        filterNode.type = 'bandpass';
        filterNode.frequency.value = 2200;
        filterNode.Q.value = 1.2;
      } else if (layer.blendMode === 'shadow') {
        filterNode.type = 'lowpass';
        filterNode.frequency.value = 420;
      } else if (layer.blendMode === 'ethereal') {
        filterNode.type = 'highshelf';
        filterNode.frequency.value = 3500;
        filterNode.gain.value = 3.0;
      } else if (layer.blendMode === 'doubler') {
        filterNode.type = 'peaking';
        filterNode.frequency.value = 3000;
        filterNode.gain.value = 2.5;
        filterNode.Q.value = 1.0;
      } else {
        filterNode.type = 'allpass';
      }

      // Stereo Panner
      const panNode = offlineCtx.createStereoPanner();
      panNode.pan.value = Math.max(-1, Math.min(1, layer.pan));

      // Gain (Transparency) Node
      const gainNode = offlineCtx.createGain();
      const targetGain = Math.max(0, Math.min(1, layer.volume));
      gainNode.gain.setValueAtTime(0.001, 0);
      gainNode.gain.linearRampToValueAtTime(targetGain, 0.4); // soft fade in
      gainNode.gain.setValueAtTime(targetGain, duration);
      gainNode.gain.linearRampToValueAtTime(0.001, totalDuration); // soft fade out

      // Connect graph: source -> delay -> filter -> pan -> gain -> destination
      layerSource.connect(delayNode);
      delayNode.connect(filterNode);
      filterNode.connect(panNode);
      panNode.connect(gainNode);
      gainNode.connect(offlineCtx.destination);

      layerSource.start(0);
      layerSource.stop(totalDuration);
    }

    // Render buffer
    const renderedBuffer = await offlineCtx.startRendering();
    const wavBlob = audioBufferToWavBlob(renderedBuffer);
    return URL.createObjectURL(wavBlob);
  }
}

export const voiceLayeringService = new VoiceLayeringService();
