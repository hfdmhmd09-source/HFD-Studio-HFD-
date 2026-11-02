/**
 * ReverbPresetsService: Web Audio API Acoustic Environment Simulation
 * Generates synthetic impulse responses (ConvolverNode) for varied spatial acoustics:
 * 1. Recording Studio (استوديو تسجيل)
 * 2. Grand Cathedral (كاتدرائية فخمة)
 * 3. Small Intimate Room (غرفة صغيرة)
 * 4. Open-Air Amphitheater (مسرح مفتوح)
 * 5. Mosque Dome (قبة مسجد رحبة)
 * 6. Radio Broadcast Booth (كابينة إذاعية معزولة)
 */

import { audioBufferToWavBlob } from './autoMixerService';

export interface ReverbPreset {
  id: string;
  nameAr: string;
  nameFr: string;
  descriptionAr: string;
  descriptionFr: string;
  icon: string;
  duration: number; // impulse duration in seconds
  decay: number;    // exponential decay factor
  wetDryRatio: number; // 0 to 1 (wet mix ratio)
  preDelay: number; // delay in ms
  highCutFreq: number; // lowpass dampening in Hz
  diffusion: number; // stereo width / diffusion
}

export const REVERB_PRESETS: Record<string, ReverbPreset> = {
  recording_studio: {
    id: 'recording_studio',
    nameAr: '🎙️ استوديو تسجيل احترافي (Studio Pro)',
    nameFr: '🎙️ Studio d\'Enregistrement Pro',
    descriptionAr: 'عزل فائق مع صدى دافئ وخافت جداً يمنح الصوت بروزاً وقرباً من الميكروفون.',
    descriptionFr: 'Traitement acoustique maîtrisé, réverbération subtile et chaleur intime.',
    icon: 'Mic',
    duration: 0.6,
    decay: 3.5,
    wetDryRatio: 0.15,
    preDelay: 10,
    highCutFreq: 6500,
    diffusion: 0.7
  },
  cathedral: {
    id: 'cathedral',
    nameAr: '⛪ كاتدرائية وصرح تاريخي (Grand Cathedral)',
    nameFr: '⛪ Grande Cathédrale & Voûtes',
    descriptionAr: 'صدى رحب مهيب طويل المدى مع ارتدادات متعددة تملأ الفضاء الملحمي والروحي.',
    descriptionFr: 'Réverbération majestueuse, longue traîne sonore et spacialisation spectaculaire.',
    icon: 'Church',
    duration: 3.8,
    decay: 1.5,
    wetDryRatio: 0.42,
    preDelay: 45,
    highCutFreq: 4200,
    diffusion: 0.95
  },
  small_room: {
    id: 'small_room',
    nameAr: '🛋️ غرفة صغيرة حميمية (Small Room)',
    nameFr: '🛋️ Petite Pièce Confinée',
    descriptionAr: 'ارتدادات سريعة وقريبة تشبه التواجد في غرفة معيشة أو مكتب قراءة شخصي.',
    descriptionFr: 'Échos courts et intimistes simulant une pièce meublée ou un salon d\'écoute.',
    icon: 'Home',
    duration: 0.8,
    decay: 2.8,
    wetDryRatio: 0.22,
    preDelay: 15,
    highCutFreq: 5000,
    diffusion: 0.6
  },
  open_theater: {
    id: 'open_theater',
    nameAr: '🏛️ مسرح مفتوح ومدرج هواء طلق (Open Amphitheater)',
    nameFr: '🏛️ Théâtre Ouvert & Amphithéâtre',
    descriptionAr: 'انتشار صوتي واسع مع تبدد سريع في الهواء الطلق، مناسب للإلقاء الخطابي والتمثيل.',
    descriptionFr: 'Diffusion spatiale aérée avec déperdition naturelle en plein air.',
    icon: 'Sun',
    duration: 1.8,
    decay: 2.1,
    wetDryRatio: 0.28,
    preDelay: 30,
    highCutFreq: 5500,
    diffusion: 0.85
  },
  mosque_dome: {
    id: 'mosque_dome',
    nameAr: '🕌 قبة مسجد ومحراب شجي (Mosque Dome)',
    nameFr: '🕌 Coupole & Voûte Céleste',
    descriptionAr: 'صدى متصاعد رنان يمتلئ بالخشوع والسكينة، مثالي للأذكار والتلاوات والقصص العبادية.',
    descriptionFr: 'Résonance sereine et spirituelle sous une coupole majestueuse.',
    icon: 'Sparkles',
    duration: 2.8,
    decay: 1.8,
    wetDryRatio: 0.35,
    preDelay: 35,
    highCutFreq: 4800,
    diffusion: 0.9
  },
  radio_booth: {
    id: 'radio_booth',
    nameAr: '📻 كابينة إذاعية جافة ومباشرة (Radio Booth)',
    nameFr: '📻 Cabine Radio Isolée',
    descriptionAr: 'صوت جاف تماماً بدون أي انعكاسات جدارية؛ ناصع الوضوح ومناسب للأخبار والبودكاست.',
    descriptionFr: 'Absence totale de réverbération, voix directe "in-your-face" pour l\'information.',
    icon: 'Radio',
    duration: 0.25,
    decay: 5.0,
    wetDryRatio: 0.05,
    preDelay: 5,
    highCutFreq: 8000,
    diffusion: 0.5
  }
};

class ReverbPresetsService {
  /**
   * Generates a stereo impulse response buffer for the ConvolverNode
   */
  generateImpulseResponse(
    audioCtx: BaseAudioContext,
    duration: number,
    decay: number,
    reverse: boolean = false
  ): AudioBuffer {
    const sampleRate = audioCtx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const impulse = audioCtx.createBuffer(2, length, sampleRate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const n = reverse ? length - i : i;
      // Exponential decay envelope with slight random noise
      const envelope = Math.pow(1 - n / length, decay);
      left[i] = (Math.random() * 2 - 1) * envelope;
      right[i] = (Math.random() * 2 - 1) * envelope;
    }

    return impulse;
  }

  /**
   * Processes input audio URL through the selected Reverb preset
   * and returns a newly rendered WAV blob URL
   */
  async applyReverbToAudio(
    inputAudioUrl: string,
    presetId: string = 'recording_studio',
    customWetRatio?: number
  ): Promise<string> {
    const preset = REVERB_PRESETS[presetId] || REVERB_PRESETS.recording_studio;
    const wetRatio = customWetRatio !== undefined ? customWetRatio : preset.wetDryRatio;

    // Fetch original audio
    const res = await fetch(inputAudioUrl);
    const arrayBuffer = await res.arrayBuffer();

    const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
    const tempCtx = new AudioCtxClass();
    const decodedBuffer = await tempCtx.decodeAudioData(arrayBuffer);
    tempCtx.close();

    // Reverb extends the audio duration slightly
    const reverbTailSeconds = preset.duration;
    const totalLength = decodedBuffer.length + Math.floor(decodedBuffer.sampleRate * reverbTailSeconds);

    const offlineCtx = new OfflineAudioContext(
      2,
      totalLength,
      decodedBuffer.sampleRate
    );

    // Source node
    const source = offlineCtx.createBufferSource();
    source.buffer = decodedBuffer;

    // Dry / Wet Routing
    const dryGain = offlineCtx.createGain();
    const wetGain = offlineCtx.createGain();
    dryGain.gain.value = 1.0 - (wetRatio * 0.4); // keep voice audible and prominent
    wetGain.gain.value = wetRatio * 1.2;

    // Convolver node for acoustic simulation
    const convolver = offlineCtx.createConvolver();
    convolver.buffer = this.generateImpulseResponse(
      offlineCtx,
      preset.duration,
      preset.decay
    );

    // Pre-delay delay node
    const preDelayNode = offlineCtx.createDelay();
    preDelayNode.delayTime.value = preset.preDelay / 1000;

    // High cut filter to dampen harsh metallic frequencies in the reverb tail
    const dampeningFilter = offlineCtx.createBiquadFilter();
    dampeningFilter.type = 'lowpass';
    dampeningFilter.frequency.value = preset.highCutFreq;
    dampeningFilter.Q.value = 0.707;

    // Master output limiter
    const masterGain = offlineCtx.createGain();
    masterGain.gain.value = 1.0;

    // Connect nodes
    // Dry path: source -> dryGain -> masterGain -> destination
    source.connect(dryGain);
    dryGain.connect(masterGain);

    // Wet path: source -> preDelayNode -> convolver -> dampeningFilter -> wetGain -> masterGain -> destination
    source.connect(preDelayNode);
    preDelayNode.connect(convolver);
    convolver.connect(dampeningFilter);
    dampeningFilter.connect(wetGain);
    wetGain.connect(masterGain);

    masterGain.connect(offlineCtx.destination);

    source.start(0);

    // Render offline
    const renderedBuffer = await offlineCtx.startRendering();
    const wavBlob = audioBufferToWavBlob(renderedBuffer);
    return URL.createObjectURL(wavBlob);
  }
}

export const reverbPresetsService = new ReverbPresetsService();
