/**
 * SoundEffectsAndMusicService: Synthesizes ambient backdrops, cityscapes, nature ambiances,
 * and transition whooshes using Web Audio API synthesis without external downloads.
 */

export interface StockSoundItem {
  id: string;
  nameAr: string;
  nameFr: string;
  category: 'nature' | 'city' | 'transition' | 'music' | 'sfx';
  categoryLabelAr: string;
  categoryLabelFr: string;
  icon: string;
  descriptionAr: string;
  descriptionFr: string;
  duration: number; // in seconds
  recommendedVolume: number;
}

export const STOCK_SOUNDS: StockSoundItem[] = [
  // NATURE (أصوات الطبيعة)
  {
    id: 'nature_forest_birds',
    nameAr: '🌲 غابة خضراء وتغريد طيور (Forest Birds)',
    nameFr: '🌲 Forêt Calme & Chant d\'Oiseaux',
    category: 'nature',
    categoryLabelAr: 'أصوات الطبيعة',
    categoryLabelFr: 'Nature & Forêt',
    icon: 'Trees',
    descriptionAr: 'حفيف أشجار لطيف مع زقزقة عصافير هادئة؛ مثالي للسرد الروائي والقصص الملحمية.',
    descriptionFr: 'Bruissement de feuilles et chants d\'oiseaux pour récits et contes.',
    duration: 25,
    recommendedVolume: 0.18
  },
  {
    id: 'gentle_rain',
    nameAr: '🌧️ قطرات مطر ناعمة (Rainfall)',
    nameFr: '🌧️ Douce Pluie & Gouttes',
    category: 'nature',
    categoryLabelAr: 'أصوات الطبيعة',
    categoryLabelFr: 'Nature & Forêt',
    icon: 'CloudRain',
    descriptionAr: 'خرير قطرات المطر اللطيفة؛ مثالي للمشاهد الوجدانية والتأملات الفكرية.',
    descriptionFr: 'Bruit rose filtré simulant une pluie douce et apaisante.',
    duration: 25,
    recommendedVolume: 0.20
  },
  {
    id: 'night_crickets',
    nameAr: '🌌 نسيم ليل وصرصار الحقل (Night Breeze)',
    nameFr: '🌌 Nuit d\'Été & Grillons',
    category: 'nature',
    categoryLabelAr: 'أصوات الطبيعة',
    categoryLabelFr: 'Nature & Forêt',
    icon: 'Moon',
    descriptionAr: 'هدوء سكون الليل وأصوات الريف والبادية لسرد الحكايات التراثية.',
    descriptionFr: 'Atmosphère nocturne mystérieuse et intime.',
    duration: 25,
    recommendedVolume: 0.16
  },
  {
    id: 'ocean_waves',
    nameAr: '🌊 أمواج بحر وشاطئ هادئ (Ocean Waves)',
    nameFr: '🌊 Vagues & Océan Paisible',
    category: 'nature',
    categoryLabelAr: 'أصوات الطبيعة',
    categoryLabelFr: 'Nature & Forêt',
    icon: 'Waves',
    descriptionAr: 'مد وجزر متناغم للأمواج يمنح إحساساً بالرحابة والعمق والتأمل المستمر.',
    descriptionFr: 'Ressac régulier des vagues pour voyages et évasions poétiques.',
    duration: 24,
    recommendedVolume: 0.20
  },

  // CITY & URBAN (أجواء المدينة والحياة العامة)
  {
    id: 'city_street_ambience',
    nameAr: '🏙️ صخب شوارع المدينة (Urban Traffic)',
    nameFr: '🏙️ Rues Urbaines & Circulation',
    category: 'city',
    categoryLabelAr: 'أجواء المدينة',
    categoryLabelFr: 'Ambiance Urbaine',
    icon: 'Building2',
    descriptionAr: 'همهمات بعيدة لمركبات وحركة المدينة؛ مناسبة للتقارير الإخبارية وروايات العصر الحديث.',
    descriptionFr: 'Murmures urbains lointains et trafic routier feutré.',
    duration: 20,
    recommendedVolume: 0.14
  },
  {
    id: 'cafe_ambience',
    nameAr: '☕ مقهى وحوارات دافئة (Cozy Cafe)',
    nameFr: '☕ Café Chaleureux & Tasses',
    category: 'city',
    categoryLabelAr: 'أجواء المدينة',
    categoryLabelFr: 'Ambiance Urbaine',
    icon: 'Coffee',
    descriptionAr: 'حوارات خافتة بعيدة ولمسات فناجين القهوة؛ للبودكاست والحوارات الشخصية.',
    descriptionFr: 'Ambiance de bistrot conviviale et bruits de tasses feutrés.',
    duration: 22,
    recommendedVolume: 0.15
  },

  // TRANSITIONS (أصوات انتقال المشاهد)
  {
    id: 'transition_cinematic_whoosh',
    nameAr: '💨 تدفق سينمائي سريع (Cinematic Whoosh)',
    nameFr: '💨 Transition Whoosh Cinématique',
    category: 'transition',
    categoryLabelAr: 'انتقال المشاهد',
    categoryLabelFr: 'Transitions',
    icon: 'Sparkles',
    descriptionAr: 'حركة هوائية سريعة وواضحة للفصل بين المشاهد والأفكار في السيناريو.',
    descriptionFr: 'Balayage d\'air dynamique marquant un changement de plan ou d\'époque.',
    duration: 1.8,
    recommendedVolume: 0.32
  },
  {
    id: 'transition_glock_chime',
    nameAr: '🔔 جرس رنان للانتقال (Scene Chime)',
    nameFr: '🔔 Carillon de Transition Éthérée',
    category: 'transition',
    categoryLabelAr: 'انتقال المشاهد',
    categoryLabelFr: 'Transitions',
    icon: 'Bell',
    descriptionAr: 'نغمة كلاسيكية رنانة تلمح إلى ومضة فكرة جديدة أو تغير زمني.',
    descriptionFr: 'Tintement cristallin marquant une transition narrative.',
    duration: 2.2,
    recommendedVolume: 0.28
  },
  {
    id: 'book_page_turn',
    nameAr: '📖 تقليب صفحات كتاب عتيق (Page Turn SFX)',
    nameFr: '📖 Tourner de Page Antique',
    category: 'transition',
    categoryLabelAr: 'انتقال المشاهد',
    categoryLabelFr: 'Transitions',
    icon: 'BookOpen',
    descriptionAr: 'صوت حفيف ورقة كتاب مسموعة تدل على الانتقال بين فصول الرواية.',
    descriptionFr: 'Bruissement naturel de papier feutré pour marquer une transition.',
    duration: 1.5,
    recommendedVolume: 0.35
  },

  // MUSIC PADS (موسيقى تصويرية دافئة)
  {
    id: 'ambient_story_pad',
    nameAr: '🎼 وسادة نغمية دافئة (Storyteller Pad)',
    nameFr: '🎼 Nappe Musicale Conte Doux',
    category: 'music',
    categoryLabelAr: 'موسيقى خلفية',
    categoryLabelFr: 'Musique de fond',
    icon: 'Music',
    descriptionAr: 'أنغام هادئة من الأوتار المتصلة تضفي وقاراً ورقة تحت صوت الراوي.',
    descriptionFr: 'Accords majeurs feutrés et apaisants pour accompagner la lecture.',
    duration: 30,
    recommendedVolume: 0.18
  },
  {
    id: 'cinematic_drone',
    nameAr: '🎻 هدوء درامي وتشويق (Cinematic Tension)',
    nameFr: '🎻 Tension & Mystère Cinématique',
    category: 'music',
    categoryLabelAr: 'موسيقى خلفية',
    categoryLabelFr: 'Musique de fond',
    icon: 'Flame',
    descriptionAr: 'طبقات صوتية عميقة مشحونة بالترقب والغموض للمشاهد الاستقصائية والتاريخية.',
    descriptionFr: 'Basses profondes et nappes mineures pour scènes d\'enquête ou suspense.',
    duration: 30,
    recommendedVolume: 0.15
  },
  {
    id: 'magical_sparkle',
    nameAr: '✨ رنين سحري ولمعة دهشة (Magic Chime)',
    nameFr: '✨ Tintement Magique & Féérie',
    category: 'sfx',
    categoryLabelAr: 'مؤثر صوتي',
    categoryLabelFr: 'Bruitage SFX',
    icon: 'Sparkles',
    descriptionAr: 'نغمات بلورية مشرقة تومض عند لحظات الاستنارة، الحلول المفاجئة أو قصص الأطفال.',
    descriptionFr: 'Carillon cristallin pour découvertes merveilleuses ou contes d\'enfants.',
    duration: 3,
    recommendedVolume: 0.25
  }
];

class SoundEffectsAndMusicService {
  private audioCtx: AudioContext | null = null;

  private getAudioContext(): AudioContext {
    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioCtx = new AudioCtxClass();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  /**
   * Generates sound buffer synthetically based on item id
   */
  async generateTrackBuffer(id: string): Promise<AudioBuffer> {
    const ctx = this.getAudioContext();
    const sampleRate = ctx.sampleRate;
    const item = STOCK_SOUNDS.find(s => s.id === id) || STOCK_SOUNDS[0];
    const duration = item.duration;
    const numSamples = Math.floor(sampleRate * duration);

    const buffer = ctx.createBuffer(2, numSamples, sampleRate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    if (id === 'ambient_story_pad') {
      const freqs = [130.81, 196.00, 246.94, 293.66, 329.63];
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        let sampleL = 0;
        let sampleR = 0;
        freqs.forEach((freq, idx) => {
          const lfo = Math.sin(t * (0.2 + idx * 0.05)) * 0.15;
          const tone = Math.sin(2 * Math.PI * freq * t + lfo) + 0.3 * Math.sin(4 * Math.PI * freq * t);
          sampleL += tone * (0.05 / freqs.length);
          sampleR += tone * (0.05 / freqs.length);
        });
        const envelope = Math.min(1, t / 2.0) * Math.min(1, (duration - t) / 3.0);
        left[i] = sampleL * envelope;
        right[i] = sampleR * envelope;
      }
    } else if (id === 'cinematic_drone') {
      const freqs = [73.42, 110.00, 174.61];
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        let val = 0;
        freqs.forEach(freq => {
          const detune = Math.sin(t * 0.3) * 0.8;
          val += Math.sin(2 * Math.PI * (freq + detune) * t) * 0.1;
          val += Math.sin(4 * Math.PI * freq * t) * 0.03;
        });
        const env = Math.min(1, t / 3.0) * Math.min(1, (duration - t) / 4.0);
        left[i] = val * env;
        right[i] = val * env;
      }
    } else if (id === 'gentle_rain') {
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < numSamples; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.05;
        b1 = 0.96300 * b1 + white * 0.11;
        b2 = 0.57000 * b2 + white * 0.25;
        const pink = (b0 + b1 + b2 + white * 0.1) * 0.12;
        left[i] = pink;
        right[i] = pink * (0.9 + Math.random() * 0.2);
      }
    } else if (id === 'night_crickets') {
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const cricketChirp = Math.sin(2 * Math.PI * 4600 * t) * (Math.sin(2 * Math.PI * 18 * t) > 0.4 ? 0.08 : 0);
        const air = (Math.random() * 2 - 1) * 0.015;
        left[i] = (cricketChirp + air);
        right[i] = (cricketChirp * 0.85 + air);
      }
    } else if (id === 'nature_forest_birds') {
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        // Rustling tree breeze
        const breeze = (Math.random() * 2 - 1) * (0.02 + 0.015 * Math.sin(t * 0.5));
        // Intermittent bird warbles (frequency modulated chirp)
        const chirpPeriod = (t % 4.5);
        let bird = 0;
        if (chirpPeriod < 0.4) {
          const chirpFreq = 2800 + Math.sin(chirpPeriod * 35) * 600;
          bird = Math.sin(2 * Math.PI * chirpFreq * t) * 0.09 * (1 - chirpPeriod / 0.4);
        } else if (chirpPeriod > 2.0 && chirpPeriod < 2.3) {
          const chirpFreq2 = 3400 + Math.cos((chirpPeriod - 2) * 45) * 500;
          bird = Math.sin(2 * Math.PI * chirpFreq2 * t) * 0.07 * (1 - (chirpPeriod - 2) / 0.3);
        }
        left[i] = breeze + bird;
        right[i] = breeze * 0.9 + bird * 0.95;
      }
    } else if (id === 'ocean_waves') {
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const wavePeriod = 6.0;
        const wavePhase = (t % wavePeriod) / wavePeriod;
        const surge = Math.pow(Math.sin(wavePhase * Math.PI), 3);
        const noise = (Math.random() * 2 - 1) * surge * 0.16;
        left[i] = noise;
        right[i] = noise * (0.8 + 0.3 * Math.sin(t * 0.3));
      }
    } else if (id === 'city_street_ambience') {
      // Low rumble of cars + distant city air
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const rumble = Math.sin(2 * Math.PI * 65 * t) * 0.05 + Math.sin(2 * Math.PI * 110 * t) * 0.03;
        const cityHiss = (Math.random() * 2 - 1) * 0.04;
        left[i] = rumble + cityHiss;
        right[i] = rumble * 0.9 + cityHiss * 1.1;
      }
    } else if (id === 'cafe_ambience') {
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const murmur = (Math.random() * 2 - 1) * 0.03 * (0.8 + 0.2 * Math.sin(t * 2));
        // Occasional coffee cup clink
        const cupTime = (t % 5.2);
        let clink = 0;
        if (cupTime < 0.08) {
          clink = Math.sin(2 * Math.PI * 3800 * cupTime) * Math.exp(-cupTime * 60) * 0.12;
        }
        left[i] = murmur + clink;
        right[i] = murmur * 0.95 + clink * 0.8;
      }
    } else if (id === 'transition_cinematic_whoosh') {
      // Dynamic frequency-swept whoosh (lowpass filter sweep)
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const progress = t / duration; // 0 to 1
        const envelope = Math.sin(progress * Math.PI); // peak in middle
        const noise = (Math.random() * 2 - 1) * envelope * 0.35;
        // Pitch shift effect
        const sweepTone = Math.sin(2 * Math.PI * (200 + progress * 800) * t) * envelope * 0.15;
        left[i] = noise + sweepTone;
        right[i] = noise * (progress) + sweepTone * (1 - progress);
      }
    } else if (id === 'transition_glock_chime') {
      // Resonant clean bell chime
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const tone1 = Math.sin(2 * Math.PI * 1046.50 * t) * Math.exp(-t * 2.2) * 0.25; // C6
        const tone2 = Math.sin(2 * Math.PI * 1567.98 * t) * Math.exp(-t * 2.5) * 0.18; // G6
        const tone3 = Math.sin(2 * Math.PI * 2093.00 * t) * Math.exp(-t * 3.0) * 0.12; // C7
        left[i] = tone1 + tone2 + tone3;
        right[i] = tone1 * 0.9 + tone2 * 1.1 + tone3;
      }
    } else if (id === 'book_page_turn') {
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const env = Math.exp(-t * 4.5) * Math.sin(t * 40);
        const noise = (Math.random() * 2 - 1) * 0.3 * env;
        left[i] = noise;
        right[i] = noise * 0.9;
      }
    } else if (id === 'magical_sparkle') {
      const chimeFreqs = [1200, 1600, 2000, 2400, 3200];
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        let val = 0;
        chimeFreqs.forEach((f, idx) => {
          const startDelay = idx * 0.12;
          if (t >= startDelay) {
            const toneTime = t - startDelay;
            val += Math.sin(2 * Math.PI * f * toneTime) * Math.exp(-toneTime * 2.8) * 0.15;
          }
        });
        left[i] = val;
        right[i] = val;
      }
    }

    return buffer;
  }

  /**
   * Automatically suggests and returns the best matching stock track based on emotional sentiment analysis
   */
  suggestTrackForEmotion(dominantEmotion: 'satire' | 'excitement' | 'anger' | 'sadness' | 'calm' | string): StockSoundItem {
    switch (dominantEmotion) {
      case 'satire':
        return STOCK_SOUNDS.find(s => s.id === 'cafe_ambience') || STOCK_SOUNDS[0];
      case 'anger':
        return STOCK_SOUNDS.find(s => s.id === 'cinematic_drone') || STOCK_SOUNDS[0];
      case 'excitement':
        return STOCK_SOUNDS.find(s => s.id === 'ambient_story_pad') || STOCK_SOUNDS[0];
      case 'sadness':
        return STOCK_SOUNDS.find(s => s.id === 'gentle_rain') || STOCK_SOUNDS[0];
      case 'calm':
      default:
        return STOCK_SOUNDS.find(s => s.id === 'nature_forest_birds') || STOCK_SOUNDS[0];
    }
  }

  /**
   * Generates and returns a playable WAV Blob URL for the given stock track
   */
  async getTrackBlobUrl(id: string): Promise<string> {
    const buffer = await this.generateTrackBuffer(id);
    const { audioBufferToWavBlob } = await import('./autoMixerService');
    const blob = audioBufferToWavBlob(buffer);
    return URL.createObjectURL(blob);
  }
}

export const soundEffectsAndMusicService = new SoundEffectsAndMusicService();
