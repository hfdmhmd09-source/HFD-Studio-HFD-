// ============================================================================
// HFD Studio - Automatic Contextual Sound Effects (SFX) Engineering Engine
// Phase 1: AI-powered emotional/scene mood classification via Gemini 3.8 Flash
// Phase 2: Broadcast-grade Web Audio API multi-layered synthesis & offline audio merging
// ============================================================================

import { createProxyAI } from './geminiProxy';
import { parseSrtTimedEntries } from './storyboardTimingService';
import { TEXT_MODEL_CHAIN } from './models';
import { ExtraMood, ExtraSfxType, EXTRA_MOOD_LIBRARY, EXTRA_PATTERNS, generateExtraSfx } from './sfxExtra';

export type SfxMoodCategory = 
  | 'enthusiastic'    // حماسي / تشويقي / ملحمي
  | 'calm'            // هادئ / سكينة / طبيعة / تأمل
  | 'surprise'        // مفاجئ / انتقال سريع / دهشة
  | 'celebration'     // احتفالي / فرح / تتويج / فخر
  | 'tension'         // توتر / ترقب / غموض / نبض درامي
  | 'inspirational'   // إلهام / لمعان / إشراق / أمل
  | 'reverence'       // وقار / روحاني / ديني / تذكير
  | ExtraMood;        // فئات إضافية من sfxExtra

export type SfxSoundType =
  | 'chime'
  | 'applause'
  | 'whoosh'
  | 'heartbeat'
  | 'sparkle'
  | 'nature'
  | 'tension_riser'
  | 'cinematic_hit'
  | 'triumph_fanfare'
  | 'zen_chime'
  | 'sacred_bell'
  | 'sub_drop'
  | ExtraSfxType;

export interface SfxCue {
  id: string;
  type: SfxSoundType;
  title: string;
  emoji: string;
  moodCategory: SfxMoodCategory;
  candidateSoundIndex: number; // 0, 1, 2 (1-3 candidate variations)
  triggerWord?: string;
  triggerSentence?: string;
  timeOffsetRatio: number;      // 0.0 to 1.0 within total duration
  timeOffsetSeconds?: number;   // Calculated exact seconds
  realTime?: boolean;           // true = الزمن من الترجمة الفعلية (لا يُحوَّل بحسب الكلام)
  volume?: number;              // 0.15 to 0.35 (subtle studio mix level)
  durationSeconds?: number;     // 1.0 to 3.0s
}

export class SfxContextEngine {
  private getAIClient(): any {
    return createProxyAI() as any;
  }

  // Preset dictionary of mood categories & candidate SFX sound libraries
  public readonly MOOD_LIBRARY: Record<SfxMoodCategory, {
    titleAr: string;
    emoji: string;
    soundTypes: SfxSoundType[];
    descriptions: string[];
  }> = {
    enthusiastic: {
      titleAr: 'حماسي وتشويقي',
      emoji: '⚡',
      soundTypes: ['cinematic_hit', 'sub_drop', 'tension_riser'],
      descriptions: ['ضربة سنمائية عميقة (Cinematic Punch)', 'هبوط باس جهوري (Sub Drop)', 'تصاعد إثارة وترقب (Riser Hit)']
    },
    calm: {
      titleAr: 'سكينة وهدوء وتأمل',
      emoji: '🌿',
      soundTypes: ['nature', 'zen_chime', 'sparkle'],
      descriptions: ['نسيم وهدير طبيعة هادئ', 'جرس زن متناغم (Zen Bowl Chime)', 'تموجات مائية وأثيرية دافئة']
    },
    surprise: {
      titleAr: 'مفاجأة وانتقال سريع',
      emoji: '💨',
      soundTypes: ['whoosh', 'cinematic_hit', 'chime'],
      descriptions: ['زفير هوائي سريع (Air Whoosh)', 'صدمة إيقاعية مباغتة (Stinger)', 'رنين حاد للانتقال (Transition Chime)']
    },
    celebration: {
      titleAr: 'احتفال وإنجاز وفرح',
      emoji: '👏',
      soundTypes: ['applause', 'triumph_fanfare', 'sparkle'],
      descriptions: ['تصفيق حار وجمهور مبتهج', 'نغمة تتويج مشرقة (Triumph Chime)', 'بريق احتفالي متلألئ']
    },
    tension: {
      titleAr: 'توتر وترقب وغموض',
      emoji: '💓',
      soundTypes: ['heartbeat', 'tension_riser', 'sub_drop'],
      descriptions: ['نبض قلب درامي مزدوج', 'تصاعد وتري غامض (Tension Swell)', 'طنين خافت للغموض والشك']
    },
    inspirational: {
      titleAr: 'إلهام وأمل ولمعان',
      emoji: '✨',
      soundTypes: ['sparkle', 'chime', 'zen_chime'],
      descriptions: ['أربيجيو كريستالي متدرج (Crystal Shimmer)', 'جرس ذهبي ملهم', 'رنين بلوري ساطع']
    },
    reverence: {
      titleAr: 'وقار وروحانية وتنبيه',
      emoji: '🔔',
      soundTypes: ['sacred_bell', 'chime', 'zen_chime'],
      descriptions: ['رنين نبوي جليل (Sacred Bell)', 'جرس تنبيه ذهبي ناصع', 'تردد نقي ذو صدى عريض']
    },
    ...EXTRA_MOOD_LIBRARY
  };

  private keywordPatterns: {
    mood: SfxMoodCategory;
    type: SfxSoundType;
    title: string;
    emoji: string;
    keywords: string[];
  }[] = [
    {
      mood: 'reverence',
      type: 'sacred_bell',
      title: 'رنين وقار وتنبيه',
      emoji: '🔔',
      keywords: ['انتبه', 'لاحظ', 'تذكر', 'معلومة', 'إشعار', 'جرس', 'فائدة', 'تنبيه', 'سؤال', 'ركز', 'مهم', 'حكمة', 'قال', 'سبحان', 'رسول', 'نبي', 'حديث']
    },
    {
      mood: 'celebration',
      type: 'applause',
      title: 'تصفيق واحتفال',
      emoji: '👏',
      keywords: ['مبروك', 'تهانينا', 'نجاح', 'فوز', 'أحسنت', 'إنجاز', 'رائع', 'ممتاز', 'عظيم', 'انتصار', 'فخر', 'بطل', 'كأس', 'مكافأة']
    },
    {
      mood: 'surprise',
      type: 'whoosh',
      title: 'زفير وهواء سريع',
      emoji: '💨',
      keywords: ['انتقال', 'تحول', 'سريع', 'قفزة', 'طيران', 'ريح', 'حركة', 'فجأة', 'انطلق', 'عاصفة', 'مرور', 'لحظة', 'مباشرة', 'تغير']
    },
    {
      mood: 'tension',
      type: 'heartbeat',
      title: 'نبض درامي حماسي',
      emoji: '💓',
      keywords: ['خوف', 'ترقب', 'حماس', 'قلب', 'إثارة', 'صدمة', 'خطر', 'توتر', 'قلق', 'غموض', 'تحدي', 'سر', 'مجهول', 'كارثة', 'أزمة']
    },
    {
      mood: 'inspirational',
      type: 'sparkle',
      title: 'لمعان وبريق ساحر',
      emoji: '✨',
      keywords: ['جميل', 'ذهبي', 'نور', 'سحر', 'إشراق', 'لمعان', 'بريق', 'أمل', 'إلهام', 'إعجاز', 'مشرق', 'شمس', 'فجر', 'فرح', 'سعادة']
    },
    {
      mood: 'calm',
      type: 'nature',
      title: 'أجواء الطبيعة والهدوء',
      emoji: '🌿',
      keywords: ['بحر', 'مطر', 'شمس', 'طيور', 'هدوء', 'واحة', 'نهر', 'شجر', 'نسيم', 'سكينة', 'طبيعة', 'تأمل', 'سلام', 'راحة', 'سكون']
    },
    {
      mood: 'enthusiastic',
      type: 'cinematic_hit',
      title: 'إيقاع سينمائي قوي',
      emoji: '⚡',
      keywords: ['قوة', 'عزم', 'انفجار', 'شجاعة', 'تغيير', 'طاقة', 'اندفاع', 'ثورة', 'همة', 'قمة', 'إصرار']
    },
    ...EXTRA_PATTERNS
  ];

  /**
   * Phase 1: Gemini AI Scene & Emotional Mood Classification for Text Segments
   * Pass each sentence or segment of text to classify the emotional/cinematic state
   * and generate contextual SFX placement even without explicit keywords.
   */
  async detectCuesWithAI(
    text: string,
    srtContent?: string,
    totalDurationSeconds: number = 20
  ): Promise<SfxCue[]> {
    if (!text || text.trim().length < 8) return [];

    // 1. Break text into logical sentences / segments
    // نحتفظ بموضع كل جملة في SRT الأصلي (الذي يُبنى بلا تصفية) كي لا تُزاح المؤثرات
    const sentences: string[] = [];
    const srtIndexOf: number[] = [];
    text
      .split(/[.،؛!؟\n]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0)
      .forEach((s, i) => { if (s.length >= 4) { sentences.push(s); srtIndexOf.push(i); } });

    if (sentences.length === 0) return [];

    // Parse SRT if provided for millimeter-accurate timestamps
    const srtEntries = srtContent ? parseSrtTimedEntries(srtContent) : [];

    // توفير الحصة: التصنيف بـ Gemini اختياري (افتراضياً الكشف المحلي المجاني)
    let aiSfx = false;
    try { aiSfx = typeof localStorage !== 'undefined' && localStorage.getItem('hfd_ai_sfx') === '1'; } catch { /* ignore */ }
    if (!aiSfx) return this.detectCuesHeuristic(text, srtContent, totalDurationSeconds);

    // Try Gemini classification
    try {
      const ai = this.getAIClient();
      const prompt = `
أنت مهندس صوت ومخرج سينمائي ومؤثرات صوتية (Sound Designer) في استوديو HFD Studio.
مهمتك: تصنيف الحالة العاطفية والمشهدية لكل مقطع نصي واختيار المقاطع المناسبة لدس مؤثر صوتي احترافي خافت (SFX).

قائمة الحالات المعتمدة (اختر واحدة فقط لكل مقطع مرشح):
- enthusiastic (حماسي/ملحمي/قوة)
- calm (هادئ/سكينة/طبيعة/تأمل)
- surprise (مفاجئ/انتقال سريع/دهشة)
- celebration (احتفالي/فرح/نجاح/تصفيق)
- tension (توتر/ترقب/غموض/نبض)
- inspirational (إلهام/لمعان/إشراق/أمل)
- reverence (وقار/روحاني/تنبيه مهم)
- nature_fx (رعد/برق/ماء/ريح)
- time_fx (ساعة/زمن/انتظار/بداية رسمية)
- action_fx (طرق باب/طبل/خطوات)
- media_fx (كتاب/كتابة/تصوير)
- alert_fx (تحذير/خطأ/إشعار)

المقاطع المرقمة:
${sentences.map((s, idx) => `[${idx}] "${s}"`).join('\n')}

المطلوب:
أخرج مصفوفة JSON فقط تحتوي على المقاطع الأبرز درامياً (بحد أقصى 3 إلى 5 مؤثرات في النص لتجنب الإزعاج):
[
  {
    "sentenceIndex": 0,
    "mood": "enthusiastic",
    "soundVariation": 0,
    "confidence": 0.9,
    "reasonAr": "جملة افتتاحية قوية وحماسية"
  }
]
`;

      const response = await ai.models.generateContent({
        model: TEXT_MODEL_CHAIN[3],
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      const responseText = response.text?.trim() || '';
      if (responseText.startsWith('[') || responseText.startsWith('{')) {
        let parsed: any = JSON.parse(responseText);
        if (!Array.isArray(parsed) && Array.isArray(parsed.cues)) {
          parsed = parsed.cues;
        }

        if (Array.isArray(parsed) && parsed.length > 0) {
          const aiCues: SfxCue[] = [];
          const totalChars = sentences.reduce((acc, s) => acc + s.length, 0) || 1;
          let runningChars = 0;

          parsed.forEach((item: any, i: number) => {
            const sIdx = Number(item.sentenceIndex);
            if (isNaN(sIdx) || sIdx < 0 || sIdx >= sentences.length) return;

            const mood: SfxMoodCategory = this.MOOD_LIBRARY[item.mood as SfxMoodCategory] ? item.mood : 'inspirational';
            const libraryItem = this.MOOD_LIBRARY[mood];
            const soundIndex = Math.min(2, Math.max(0, Number(item.soundVariation) || 0));
            const soundType = libraryItem.soundTypes[soundIndex] || libraryItem.soundTypes[0];

            // Calculate precise timing: from SRT or proportionate character progress
            let timeInSeconds = 0;
            let realTime = false;
            const srtIdx = srtIndexOf[sIdx] ?? sIdx;
            if (srtEntries.length > srtIdx && srtEntries[srtIdx]) {
              timeInSeconds = Math.max(0.1, srtEntries[srtIdx].start + 0.15);
              realTime = true;
            } else {
              // Calculate from sentence index
              let prefixChars = 0;
              for (let k = 0; k < sIdx; k++) {
                prefixChars += sentences[k].length;
              }
              const ratio = Math.max(0.04, Math.min(0.92, (prefixChars + 2) / totalChars));
              timeInSeconds = ratio * totalDurationSeconds;
            }

            aiCues.push({
              id: `ai_sfx_${mood}_${sIdx}_${i}`,
              type: soundType,
              title: `${libraryItem.titleAr} (${libraryItem.descriptions[soundIndex] || libraryItem.descriptions[0]})`,
              emoji: libraryItem.emoji,
              moodCategory: mood,
              candidateSoundIndex: soundIndex,
              triggerSentence: sentences[sIdx],
              timeOffsetRatio: Math.max(0.04, Math.min(0.92, timeInSeconds / Math.max(1, totalDurationSeconds))),
              timeOffsetSeconds: Number(timeInSeconds.toFixed(2)),
              realTime,
              volume: mood === 'tension' ? 0.26 : mood === 'enthusiastic' ? 0.25 : 0.22,
              durationSeconds: soundType === 'applause' ? 2.5 : soundType === 'nature' ? 2.8 : 1.8
            });
          });

          if (aiCues.length > 0) {
            return aiCues;
          }
        }
      }
    } catch (aiErr) {
      console.warn('Gemini SFX detection notice, falling back to heuristic detector:', aiErr);
    }

    // Fallback: Smart heuristic keyword & punctuation scanning
    return this.detectCuesHeuristic(text, srtContent, totalDurationSeconds);
  }

  /**
   * Fast Heuristic Cue Detection based on semantic dictionary and punctuation rhythm
   */
  detectCuesHeuristic(
    text: string,
    srtContent?: string,
    totalDurationSeconds: number = 20
  ): SfxCue[] {
    if (!text || text.trim().length < 5) return [];

    const words = text.split(/\s+/);
    const totalWords = Math.max(1, words.length);
    const cues: SfxCue[] = [];
    const usedMoods = new Set<string>();
    const srtEntries = srtContent ? parseSrtTimedEntries(srtContent) : [];

    words.forEach((word, idx) => {
      const cleanWord = word.replace(/[.,،؛!؟"'\(\)\[\]]/g, '').trim().toLowerCase();
      if (!cleanWord) return;

      for (const pat of this.keywordPatterns) {
        if (!usedMoods.has(pat.mood) && pat.keywords.some(k => cleanWord.includes(k) || (cleanWord.length >= 4 && k.includes(cleanWord)))) {
          usedMoods.add(pat.mood);
          const ratio = Math.max(0.05, Math.min(0.92, idx / totalWords));
          const timeSeconds = srtEntries.length > 0
            ? Math.min(totalDurationSeconds - 0.5, (idx / totalWords) * totalDurationSeconds)
            : ratio * totalDurationSeconds;

          cues.push({
            id: `sfx_${pat.type}_${idx}`,
            type: pat.type,
            title: pat.title,
            emoji: pat.emoji,
            moodCategory: pat.mood,
            candidateSoundIndex: 0,
            triggerWord: cleanWord,
            timeOffsetRatio: ratio,
            timeOffsetSeconds: Number(timeSeconds.toFixed(2)),
            volume: 0.22,
            durationSeconds: pat.type === 'applause' ? 2.5 : 1.8
          });
          break;
        }
      }
    });

    return cues;
  }

  /**
   * Phase 2: Web Audio API Raw Sound Generation with 1-3 Variations per Mood
   */
  private generateSfxRaw(
    type: SfxSoundType,
    ctx: AudioContext | OfflineAudioContext,
    sampleRate: number = 24000,
    variationIndex: number = 0
  ): AudioBuffer {
    const extra = generateExtraSfx(type, ctx, sampleRate);
    if (extra) return extra;

    // 1. Chime / Cathedral Sacred Bell (رنين التنبيه والوقار)
    if (type === 'chime' || type === 'sacred_bell' || type === 'zen_chime') {
      const duration = type === 'sacred_bell' ? 2.4 : 1.6;
      const numSamples = Math.floor(sampleRate * duration);
      const buf = ctx.createBuffer(2, numSamples, sampleRate);
      const left = buf.getChannelData(0);
      const right = buf.getChannelData(1);

      const f1 = type === 'sacred_bell' ? 880.0 : (variationIndex === 1 ? 1567.98 : 1318.5); // A5 or G6 or E6
      const f2 = type === 'sacred_bell' ? 1320.0 : (variationIndex === 1 ? 2093.0 : 1975.5); // E6 or C7 or B6

      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const decay1 = Math.exp(-t * (type === 'sacred_bell' ? 2.2 : 3.6));
        const decay2 = Math.exp(-t * (type === 'sacred_bell' ? 1.8 : 2.5));
        const shimmer = Math.sin(2 * Math.PI * 6.0 * t) * 0.03;

        const sig = (
          Math.sin(2 * Math.PI * (f1 + shimmer) * t) * 0.22 * decay1 +
          Math.sin(2 * Math.PI * (f2) * t) * 0.14 * decay2 +
          Math.sin(2 * Math.PI * (f1 * 2) * t) * 0.05 * Math.exp(-t * 6.0)
        );

        left[i] = sig;
        right[i] = sig * 0.95;
      }
      return buf;
    }

    // 2. Whoosh (زفير هوائي سريع وانتقال ديناميكي)
    if (type === 'whoosh') {
      const duration = variationIndex === 1 ? 1.1 : 0.85;
      const numSamples = Math.floor(sampleRate * duration);
      const buf = ctx.createBuffer(2, numSamples, sampleRate);
      const left = buf.getChannelData(0);
      const right = buf.getChannelData(1);

      for (let i = 0; i < numSamples; i++) {
        const t = i / numSamples; // 0 to 1
        const env = Math.sin(Math.PI * t);
        const noise = (Math.random() * 2 - 1) * env * 0.18;
        const baseFreq = variationIndex === 1 ? 150 : 220;
        const sweep = Math.sin(2 * Math.PI * (baseFreq + 700 * Math.sin(Math.PI * t)) * (i / sampleRate)) * 0.09 * env;
        
        // Dynamic stereo panning sweep from Left to Right
        left[i] = (noise + sweep) * (1 - t * 0.4);
        right[i] = (noise + sweep) * (0.6 + t * 0.4);
      }
      return buf;
    }

    // 3. Heartbeat / Sub Drop / Tension Riser (نبض وترقب درامي)
    if (type === 'heartbeat' || type === 'sub_drop' || type === 'tension_riser') {
      const duration = type === 'tension_riser' ? 2.2 : 1.4;
      const numSamples = Math.floor(sampleRate * duration);
      const buf = ctx.createBuffer(2, numSamples, sampleRate);
      const left = buf.getChannelData(0);
      const right = buf.getChannelData(1);

      if (type === 'tension_riser') {
        for (let i = 0; i < numSamples; i++) {
          const t = i / numSamples;
          const freq = 60 + Math.pow(t, 2) * 320;
          const env = Math.pow(t, 1.5) * (1 - t * 0.2);
          const sig = Math.sin(2 * Math.PI * freq * (i / sampleRate)) * 0.20 * env;
          left[i] = sig;
          right[i] = sig;
        }
      } else {
        for (let i = 0; i < numSamples; i++) {
          const t = i / sampleRate;
          let sig = 0;
          // Pulse 1 at t = 0.10
          if (t >= 0.1 && t <= 0.45) {
            const pt = t - 0.1;
            const pulseAmp = Math.exp(-pt * 15) * 0.38;
            const fund = Math.sin(2 * Math.PI * 62 * pt);
            const harm1 = Math.sin(2 * Math.PI * 124 * pt) * 0.45;
            const harm2 = Math.sin(2 * Math.PI * 186 * pt) * 0.25;
            sig += (fund + harm1 + harm2) * pulseAmp;
          }
          // Pulse 2 at t = 0.42
          if (t >= 0.42 && t <= 0.85) {
            const pt = t - 0.42;
            const pulseAmp = Math.exp(-pt * 17) * 0.30;
            const fund = Math.sin(2 * Math.PI * 52 * pt);
            const harm1 = Math.sin(2 * Math.PI * 124 * pt) * 0.45;
            const harm2 = Math.sin(2 * Math.PI * 186 * pt) * 0.25;
            sig += (fund + harm1 + harm2) * pulseAmp;
          }
          left[i] = sig;
          right[i] = sig;
        }
      }
      return buf;
    }

    // 4. Sparkle & Crystalline Arpeggio (لمعان وإلهام)
    if (type === 'sparkle' || type === 'triumph_fanfare') {
      const duration = 1.8;
      const numSamples = Math.floor(sampleRate * duration);
      const buf = ctx.createBuffer(2, numSamples, sampleRate);
      const left = buf.getChannelData(0);
      const right = buf.getChannelData(1);
      const notes = [1046.5, 1318.5, 1567.98, 2093.0, 2637.0, 3135.96]; // C6, E6, G6, C7, E7, G7

      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        let sig = 0;
        notes.forEach((freq, nIdx) => {
          const startT = nIdx * 0.10;
          if (t >= startT) {
            const dt = t - startT;
            sig += Math.sin(2 * Math.PI * freq * dt) * Math.exp(-dt * 4.8) * 0.08;
          }
        });
        left[i] = sig;
        right[i] = sig * 0.92;
      }
      return buf;
    }

    // 5. Applause (تصفيق واحتفال)
    if (type === 'applause') {
      const duration = 2.4;
      const numSamples = Math.floor(sampleRate * duration);
      const buf = ctx.createBuffer(2, numSamples, sampleRate);
      const left = buf.getChannelData(0);
      const right = buf.getChannelData(1);

      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const env = Math.min(1, t / 0.35) * Math.exp(-(t - 0.35) * 1.2);
        const noiseL = (Math.random() * 2 - 1) * env * 0.13;
        const noiseR = (Math.random() * 2 - 1) * env * 0.13;
        left[i] = noiseL;
        right[i] = noiseR;
      }
      return buf;
    }

    // 6. Cinematic Hit (ضربة سينمائية حماسية مع جسم متوسط التردد)
    if (type === 'cinematic_hit') {
      const duration = 1.6;
      const numSamples = Math.floor(sampleRate * duration);
      const buf = ctx.createBuffer(2, numSamples, sampleRate);
      const left = buf.getChannelData(0);
      const right = buf.getChannelData(1);

      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const decay = Math.exp(-t * 4.2);
        const pitchDrop = 120 * Math.exp(-t * 12);
        const sub = Math.sin(2 * Math.PI * (45 + pitchDrop) * t) * decay * 0.32;
        // جسم متوسط التردد: جيب 110Hz و220Hz بسعة 0.18 لكل منهما بنفس الانحدار الأسي
        const midBody = (Math.sin(2 * Math.PI * 110 * t) * 0.18 + Math.sin(2 * Math.PI * 220 * t) * 0.18) * decay;
        // فرقعة ضوضاء قصيرة 0.06 ثانية بدل 0.03
        const click = t < 0.06 ? (Math.random() * 2 - 1) * 0.25 : 0;
        const sig = sub + midBody + click;
        left[i] = sig;
        right[i] = sig;
      }
      return buf;
    }

    // 7. Nature & Gentle Ambient Breeze (ريح طبيعية وزقزقة طيور واقعية)
    const duration = 2.5;
    const numSamples = Math.floor(sampleRate * duration);
    const buf = ctx.createBuffer(2, numSamples, sampleRate);
    const left = buf.getChannelData(0);
    const right = buf.getChannelData(1);

    let filterY_L = 0;
    let filterY_R = 0;
    const birdTimes = [0.4, 1.1, 1.8];

    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;

      // ريح = ضوضاء بيضاء تمر على مرشح تمرير منخفض بسيط (y += 0.06*(x-y)) مع غلاف جيبي بطيء، سعة 0.12
      const whiteNoiseL = Math.random() * 2 - 1;
      const whiteNoiseR = Math.random() * 2 - 1;
      filterY_L += 0.06 * (whiteNoiseL - filterY_L);
      filterY_R += 0.06 * (whiteNoiseR - filterY_R);
      const windEnv = Math.sin(Math.PI * (t / duration));
      const windL = filterY_L * windEnv * 0.12;
      const windR = filterY_R * windEnv * 0.12;

      // ثلاث زقزقات طيور قصيرة (0.12 ثانية) كل منها جيب يتغير ترده من 3200 إلى 4200Hz بسعة 0.07 في الثواني 0.4 و1.1 و1.8
      let birdChirp = 0;
      for (const startTime of birdTimes) {
        if (t >= startTime && t < startTime + 0.12) {
          const chirpT = t - startTime;
          const u = chirpT / 0.12; // 0 to 1
          const freq = 3200 + 1000 * u;
          const chirpEnv = Math.sin(Math.PI * u);
          birdChirp += Math.sin(2 * Math.PI * freq * chirpT) * 0.07 * chirpEnv;
        }
      }

      left[i] = windL + birdChirp;
      right[i] = windR + birdChirp;
    }
    return buf;
  }

  /**
   * Phase 2: Web Audio API Sound Generation with Peak Normalization (Peak = 0.8)
   * Generates crystal clear, broadcast-grade synthetic AudioBuffer
   */
  generateSfxAudioBuffer(
    type: SfxSoundType,
    ctx: AudioContext | OfflineAudioContext,
    sampleRate: number = 24000,
    variationIndex: number = 0
  ): AudioBuffer {
    const rawBuf = this.generateSfxRaw(type, ctx, sampleRate, variationIndex);

    // Peak normalization to 0.8
    let maxPeak = 0;
    const numChannels = rawBuf.numberOfChannels;
    const numSamples = rawBuf.length;

    for (let ch = 0; ch < numChannels; ch++) {
      const data = rawBuf.getChannelData(ch);
      for (let i = 0; i < numSamples; i++) {
        const absVal = Math.abs(data[i]);
        if (absVal > maxPeak) {
          maxPeak = absVal;
        }
      }
    }

    if (maxPeak > 0.001) {
      const scale = 0.8 / maxPeak;
      for (let ch = 0; ch < numChannels; ch++) {
        const data = rawBuf.getChannelData(ch);
        for (let i = 0; i < numSamples; i++) {
          data[i] *= scale;
        }
      }
    }

    return rawBuf;
  }
}

export const sfxContextEngine = new SfxContextEngine();
