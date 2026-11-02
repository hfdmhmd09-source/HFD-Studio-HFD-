/**
 * AudioMixerService: Web Audio API Professional Story & Audiobook Auto-Mixer
 * Real-time Equalization (EQ) & Dynamic Compression for storytelling and audiobooks.
 * Can be applied live through an AudioNode graph or rendered offline into a polished WAV.
 */

export interface AutoMixerPreset {
  id: string;
  nameAr: string;
  nameFr: string;
  descriptionAr: string;
  descriptionFr: string;
  lowCutFreq: number;       // High-pass to remove mic rumble (Hz)
  bassGain: number;         // Warmth & depth on male/female chest voice (dB)
  bassFreq: number;         // Low shelf frequency (Hz)
  mudCutFreq: number;       // Dip boxiness/room resonance (Hz)
  mudCutGain: number;       // Gain dip for boxiness (dB)
  presenceFreq: number;     // Articulation and consonant clarity (Hz)
  presenceGain: number;     // Presence boost (dB)
  airFreq: number;          // High shelf for airy breath (Hz)
  airGain: number;          // Air gain (dB)
  compressor: {
    threshold: number;      // -50 to 0 dB
    knee: number;           // 0 to 40 dB
    ratio: number;          // 1 to 20
    attack: number;         // 0 to 1 sec
    release: number;        // 0 to 1 sec
  };
  makeupGain: number;       // Linear multiplier (1.0 = 0dB)
}

export const AUTO_MIXER_PRESETS: Record<string, AutoMixerPreset> = {
  story_narrator: {
    id: 'story_narrator',
    nameAr: '📖 الراوي الروائي الذهبي (Gold Storytelling)',
    nameFr: '📖 Conte & Roman Doré (Warm Storytelling)',
    descriptionAr: 'معايرة دافئة وممتعة للأذن تعزل خشونة الصوت وتعزز مخارج الحروف الشجية وضغط متزن.',
    descriptionFr: 'Chaleur feutrée, rondeur dans les graves et clarté des consonnes pour écoute prolongée.',
    lowCutFreq: 80,
    bassGain: 2.5,
    bassFreq: 160,
    mudCutFreq: 450,
    mudCutGain: -2.0,
    presenceFreq: 3200,
    presenceGain: 3.0,
    airFreq: 9000,
    airGain: 1.8,
    compressor: {
      threshold: -22,
      knee: 12,
      ratio: 3.2,
      attack: 0.015,
      release: 0.22,
    },
    makeupGain: 1.25,
  },
  dramatic_novel: {
    id: 'dramatic_novel',
    nameAr: '🎭 الدراما والروايات الملحمية (Epic Drama)',
    nameFr: '🎭 Roman Épique & Drame (Cinematic)',
    descriptionAr: 'عمق جهوري سينمائي وضغط ديناميكي يرفع من وطأة المشاهد المشحونة بالعاطفة.',
    descriptionFr: 'Basses profondes et compression accrue pour une présence cinématographique intense.',
    lowCutFreq: 70,
    bassGain: 4.0,
    bassFreq: 130,
    mudCutFreq: 400,
    mudCutGain: -3.0,
    presenceFreq: 2800,
    presenceGain: 3.5,
    airFreq: 11000,
    airGain: 2.5,
    compressor: {
      threshold: -24,
      knee: 8,
      ratio: 4.2,
      attack: 0.008,
      release: 0.18,
    },
    makeupGain: 1.35,
  },
  clear_audiobook: {
    id: 'clear_audiobook',
    nameAr: '📚 صفاء الكتاب الصوتي (Crystal Audiobook)',
    nameFr: '📚 Pureté Audiobook (Crystal Clear)',
    descriptionAr: 'تركيز فائق على فصاحة مخارج الحروف وعزل الصدى والتشويش لإلقاء علمي وفكري ناصع.',
    descriptionFr: 'Neutralité irréprochable et intelligibilité maximale des syllabes et liaisons.',
    lowCutFreq: 100,
    bassGain: 0.8,
    bassFreq: 180,
    mudCutFreq: 500,
    mudCutGain: -2.5,
    presenceFreq: 3800,
    presenceGain: 4.0,
    airFreq: 8000,
    airGain: 2.2,
    compressor: {
      threshold: -20,
      knee: 15,
      ratio: 2.8,
      attack: 0.02,
      release: 0.25,
    },
    makeupGain: 1.2,
  },
  bedtime_calm: {
    id: 'bedtime_calm',
    nameAr: '🌙 قصص هادئة قبل النوم (Calm & Soft)',
    nameFr: '🌙 Contes Apaisants du Soir (Soft & Velvet)',
    descriptionAr: 'نبرة حريرية مخملية هادئة تخفض الترددات الحادة لتمنح شعوراً بالسكينة والاسترخاء.',
    descriptionFr: 'Aigus adoucis et dynamique ultra-lisse pour une voix veloutée et rassurante.',
    lowCutFreq: 90,
    bassGain: 2.0,
    bassFreq: 180,
    mudCutFreq: 380,
    mudCutGain: -1.5,
    presenceFreq: 2500,
    presenceGain: 0.5,
    airFreq: 7000,
    airGain: -1.0,
    compressor: {
      threshold: -26,
      knee: 20,
      ratio: 2.5,
      attack: 0.03,
      release: 0.35,
    },
    makeupGain: 1.15,
  }
};

/**
 * Converts an AudioBuffer to a 16-bit PCM WAV Blob
 */
export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2 + 44;
  const outBuffer = new ArrayBuffer(length);
  const view = new DataView(outBuffer);
  let pos = 0;

  function setUint16(data: number) {
    view.setUint16(pos, data, true);
    pos += 2;
  }

  function setUint32(data: number) {
    view.setUint32(pos, data, true);
    pos += 4;
  }

  // RIFF identifier
  setUint32(0x46464952); // "RIFF"
  setUint32(length - 8);
  setUint32(0x45564157); // "WAVE"
  setUint32(0x20746d66); // "fmt "
  setUint32(16);          // SubChunk1Size (16 for PCM)
  setUint16(1);           // AudioFormat (1 = PCM)
  setUint16(numOfChan);
  setUint32(buffer.sampleRate);
  setUint32(buffer.sampleRate * 2 * numOfChan); // ByteRate
  setUint16(numOfChan * 2);                    // BlockAlign
  setUint16(16);                               // BitsPerSample
  setUint32(0x61746164); // "data"
  setUint32(length - pos - 4);

  // Write interleaved PCM samples
  const channels = [];
  for (let i = 0; i < numOfChan; i++) {
    channels.push(buffer.getChannelData(i));
  }

  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numOfChan; ch++) {
      let sample = channels[ch][i];
      // Clamp sample to [-1, 1]
      sample = Math.max(-1, Math.min(1, sample));
      // Scale to 16-bit signed integer
      const intSample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      view.setInt16(pos, intSample, true);
      pos += 2;
    }
  }

  return new Blob([outBuffer], { type: 'audio/wav' });
}

class AutoMixerService {
  /**
   * Applies the Auto-Mixer Equalization + Compressor pipeline to an audio URL
   * and returns a newly mastered Blob URL.
   */
  async processAudioWithPreset(
    inputAudioUrl: string,
    presetId: string = 'story_narrator'
  ): Promise<string> {
    const preset = AUTO_MIXER_PRESETS[presetId] || AUTO_MIXER_PRESETS.story_narrator;

    // Fetch the audio bytes
    const response = await fetch(inputAudioUrl);
    const arrayBuffer = await response.arrayBuffer();

    // Decode with an AudioContext
    const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
    const tempCtx = new AudioCtxClass();
    const decodedBuffer = await tempCtx.decodeAudioData(arrayBuffer);
    tempCtx.close();

    // Run offline mastering with OfflineAudioContext
    const offlineCtx = new OfflineAudioContext(
      decodedBuffer.numberOfChannels,
      decodedBuffer.length,
      decodedBuffer.sampleRate
    );

    const source = offlineCtx.createBufferSource();
    source.buffer = decodedBuffer;

    // 1. Highpass filter (Remove mic rumble & breath pop)
    const highpass = offlineCtx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = preset.lowCutFreq;
    highpass.Q.value = 0.707;

    // 2. Low Shelf (Chest voice warmth)
    const lowShelf = offlineCtx.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.value = preset.bassFreq;
    lowShelf.gain.value = preset.bassGain;

    // 3. Peaking Bell filter (Scoop boxiness / room mud)
    const mudFilter = offlineCtx.createBiquadFilter();
    mudFilter.type = 'peaking';
    mudFilter.frequency.value = preset.mudCutFreq;
    mudFilter.Q.value = 1.2;
    mudFilter.gain.value = preset.mudCutGain;

    // 4. Peaking Bell filter (Presence & Consonant diction)
    const presenceFilter = offlineCtx.createBiquadFilter();
    presenceFilter.type = 'peaking';
    presenceFilter.frequency.value = preset.presenceFreq;
    presenceFilter.Q.value = 1.0;
    presenceFilter.gain.value = preset.presenceGain;

    // 5. High Shelf filter (Air, Silk & Breath)
    const airFilter = offlineCtx.createBiquadFilter();
    airFilter.type = 'highshelf';
    airFilter.frequency.value = preset.airFreq;
    airFilter.gain.value = preset.airGain;

    // 6. Dynamic Range Compressor (Smooth storytelling leveling)
    const compressor = offlineCtx.createDynamicsCompressor();
    compressor.threshold.value = preset.compressor.threshold;
    compressor.knee.value = preset.compressor.knee;
    compressor.ratio.value = preset.compressor.ratio;
    compressor.attack.value = preset.compressor.attack;
    compressor.release.value = preset.compressor.release;

    // 7. Makeup Gain Node
    const gainNode = offlineCtx.createGain();
    gainNode.gain.value = preset.makeupGain;

    // Connect node chain:
    // source -> highpass -> lowShelf -> mudFilter -> presenceFilter -> airFilter -> compressor -> gainNode -> destination
    source.connect(highpass);
    highpass.connect(lowShelf);
    lowShelf.connect(mudFilter);
    mudFilter.connect(presenceFilter);
    presenceFilter.connect(airFilter);
    airFilter.connect(compressor);
    compressor.connect(gainNode);
    gainNode.connect(offlineCtx.destination);

    source.start(0);

    // Render processed buffer
    const renderedBuffer = await offlineCtx.startRendering();

    // Export to WAV blob
    const wavBlob = audioBufferToWavBlob(renderedBuffer);
    return URL.createObjectURL(wavBlob);
  }
}

export const autoMixerService = new AutoMixerService();
