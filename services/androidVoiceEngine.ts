import { Modality } from "@google/genai";
import { loadTrEngine, freeTyped, GOOGLE_TARGET, pickFree, TrEngine } from './transcriptTranslateService';
import { createProxyAI } from './geminiProxy';
import { cloudAudioLibrary } from "./cloudAudioLibraryService";
import { loadNature, isNatureId } from "./natureSounds";
import { localOcrService } from "./localOcrService";
import { sfxContextEngine } from "./sfxContextEngine";
import { makeUrl } from "./blobUrls";
import { getDialectInstruction, DIALOGUE_WORDS_PER_SEC } from './dialogueLangs';
import { generateWithFallback } from './models';
import { fetchT, timeoutSignal, anySignal } from './safeSignal';
import { errText } from './friendlyError';
import { stretch } from './dubAssemble';
import { estimateSubs, framesFromBuffer, registerDryFrames, splitSentences, speechMapper, speechSegments } from './subtitleSync';
import { peakLimit } from './peakLimiter';
import { findTailGlitchCut } from './ttsTail';
import { stripCues } from './cueStrip';
import { parseSpeakers, setActiveSpeakers, assignGem, assignEdge, assignPitch, kindMap, duoEligible, duoWhos, duoChunks, GEM_VOICES, SpkVoice, SpkQuotes } from './speakers';
import { turnKey, getTurn, putTurn } from './turnCache';
import { pitchShift } from './pitchShift';

export interface FullLiteralTranslateOptions {
  text: string;
  targetLanguage: 'ar_standard' | 'ar_morocco' | 'ar_egypt' | 'ar_saudi' | 'fr' | 'en' | 'nl_be';
  onProgress?: (progressMsg: string, currentChunk: number, totalChunks: number) => void;
}

export interface FullLiteralTranslateResult {
  translatedText: string;
  originalText: string;
  originalCharCount: number;
  originalWordCount: number;
  translatedCharCount: number;
  translatedWordCount: number;
  isPotentiallyIncomplete: boolean;
  charDifferenceRatio: number;
  chunkCount: number;
  warningMessage?: string;
}

export interface AudioEffectsSettings {
  reverb?: boolean;
  bassBoost?: boolean;
  vocalClarity?: boolean;
  eloquenceEnhancer?: boolean;
}

export type VoicePersona = 'auto' | 'man' | 'woman' | 'child' | 'cartoon';

export interface ClonedVoiceProfile {
  id: string;
  name: string;
  pitchShift?: number;
  speedFactor?: number;
  recommendedBaseVoice?: 'Puck' | 'Charon' | 'Fenrir' | 'Kore' | 'Aoede';
  timbreDescription?: string;
  eqProfile?: 'deep_male' | 'clear_female' | 'child_bright' | 'cartoon_punchy' | 'balanced_warm';
}

export interface VoiceEngineParams {
  text: string;
  dialect: 'ar_standard' | 'ar_morocco' | 'ar_egypt' | 'ar_saudi' | 'fr' | 'en' | 'nl_be' | 'ai_auto';
  persona?: VoicePersona;
  voicePref?: { m?: string; f?: string }; // صوت القالب النشط للرجل/المرأة (اختياري)
  clonedVoice?: ClonedVoiceProfile;
  speed: number; // 0.5 to 2.0 (default 1.0)
  enthusiasm: number; // 0 to 100 (default 50)
  voiceDepth: number; // 0 to 100 (default 50)
  bgMusicEnabled: boolean;
  bgMusic: 'auto' | 'none' | 'documentary' | 'promo' | 'story' | 'sacred';
  enableAutoSfx?: boolean;
  sfxVolumeScale?: number;
  disabledSfxMoods?: string[];
  effects?: AudioEffectsSettings;
  engine?: 'auto' | 'edge' | 'gemini';
  signal?: AbortSignal;
  edgeTarget?: string;
  edgeVoice?: string;
  edgeProvider?: string;
  transform?: (t: string) => string;
  edgePre?: (t: string, target: string) => Promise<string>;
  speakers?: { mode: 'off' | 'auto' | 'manual'; voices: Record<string, SpkVoice>; quotes?: SpkQuotes; duo?: boolean };
}

export interface SegOpts {
  engine?: 'auto' | 'edge' | 'gemini';
  signal?: AbortSignal;
  target?: string;
  gender?: 'm' | 'f';
  voice?: string;
  provider?: string;
  transform?: (t: string) => string;
  edgePre?: (t: string, target: string) => Promise<string>;
  state?: { skipGemini: boolean; fails?: number };
  onEngine?: (e: 'edge' | 'gemini') => void;
}

export interface GeneratedVoiceResult {
  audioBlobUrl: string;
  mp3BlobUrl: string;
  duration: number;
  waveformPoints: number[];
  srtContent: string;
  srtSynthetic?: boolean; // الترجمة مقدَّرة بعدد الحروف: لا تُفضَّل على تحليل الصوت
  txtContent: string;
  detectedDialect?: string;
  chunkCount?: number;
  engineUsed?: 'edge' | 'gemini' | 'mixed' | 'imported';
}

// Binary audio helpers
function decodeBase64ToArrayBuffer(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeRawPcmToAudioBuffer(
  data: Uint8Array,
  ctx: AudioContext | OfflineAudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer, data.byteOffset, data.byteLength / 2);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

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

  setUint32(0x46464952); // "RIFF"
  setUint32(length - 8);
  setUint32(0x45564157); // "WAVE"
  setUint32(0x20746d66); // "fmt "
  setUint32(16);         // 16 for PCM
  setUint16(1);          // Linear PCM
  setUint16(numOfChan);
  setUint32(buffer.sampleRate);
  setUint32(buffer.sampleRate * 2 * numOfChan);
  setUint16(numOfChan * 2);
  setUint16(16);         // 16-bit
  setUint32(0x61746164); // "data"
  setUint32(length - pos - 4);

  const channels: Float32Array[] = [];
  for (let i = 0; i < numOfChan; i++) {
    channels.push(buffer.getChannelData(i));
  }

  let offset = 0;
  while (pos < length) {
    for (let i = 0; i < numOfChan; i++) {
      let sample = Math.max(-1, Math.min(1, channels[i][offset] || 0));
      sample = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
      view.setInt16(pos, sample, true);
      pos += 2;
    }
    offset++;
  }

  return new Blob([outBuffer], { type: 'audio/wav' });
}

/**
 * Cleans spurious bursts/pops and DC offset at the end/start of TTS audio segments.
 * 1) Analyzes trailing 10ms windows backwards. If a pop/burst <= 400ms (RMS > 0.02)
 *    is preceded by a gap >= 80ms (RMS < 0.06) after valid speech, trims past gap midpoint.
 * 2) Applies 8ms linear fade-in and 25ms linear fade-out.
 * 3) Removes DC offset by subtracting channel mean.
 */
function cleanTtsTail(buf: AudioBuffer, trim: boolean = true): AudioBuffer {
  const numChannels = buf.numberOfChannels;
  const sampleRate = buf.sampleRate;
  const originalLength = buf.length;
  if (originalLength === 0) return buf;

  // Analysis on primary channel (usually channel 0 for TTS)
  const mainData = buf.getChannelData(0);
  const winSize = Math.max(1, Math.floor(sampleRate * 0.01)); // 10ms window
  const totalWindows = Math.floor(originalLength / winSize);
  if (totalWindows < 10) {
    // Buffer too short for pop detection, still apply DC offset & micro-fades
    const copyCtx = new ((window as any).AudioContext || (window as any).webkitAudioContext)({ sampleRate });
    const outBuf = copyCtx.createBuffer(numChannels, originalLength, sampleRate);
    copyCtx.close();
    for (let ch = 0; ch < numChannels; ch++) {
      const src = buf.getChannelData(ch);
      const dst = outBuf.getChannelData(ch);
      let sum = 0;
      for (let i = 0; i < originalLength; i++) sum += src[i];
      const mean = sum / originalLength;
      for (let i = 0; i < originalLength; i++) dst[i] = src[i] - mean;
      // Fades
      const fadeInSamples = Math.min(Math.floor(sampleRate * 0.008), originalLength);
      for (let i = 0; i < fadeInSamples; i++) dst[i] *= (i / fadeInSamples);
      const fadeOutSamples = Math.min(Math.floor(sampleRate * 0.025), originalLength);
      for (let i = 0; i < fadeOutSamples; i++) {
        const idx = originalLength - 1 - i;
        dst[idx] *= (i / fadeOutSamples);
      }
    }
    return outBuf;
  }

  // Calculate RMS per 10ms window
  const rmsArray = new Float32Array(totalWindows);
  for (let w = 0; w < totalWindows; w++) {
    const start = w * winSize;
    let sumSq = 0;
    for (let i = 0; i < winSize; i++) {
      const s = mainData[start + i];
      sumSq += s * s;
    }
    rmsArray[w] = Math.sqrt(sumSq / winSize);
  }

  // 1. Scan backwards from the end of the segment: skip trailing pure silence (RMS < 0.004)
  let lastNonSilentWindow = totalWindows - 1;
  while (lastNonSilentWindow >= 0 && rmsArray[lastNonSilentWindow] < 0.004) {
    lastNonSilentWindow--;
  }

  let cutSampleIndex = originalLength;
  let trimmedMs = 0;

  if (trim && lastNonSilentWindow >= 0) {
    // Examine the last burst (consecutive windows with RMS >= 0.004)
    let burstEndWindow = lastNonSilentWindow;
    let burstStartWindow = burstEndWindow;
    while (burstStartWindow >= 0 && rmsArray[burstStartWindow] >= 0.004) {
      burstStartWindow--;
    }
    burstStartWindow++; // First window of last burst

    const burstDurationMs = (burstEndWindow - burstStartWindow + 1) * 10;
    // Calculate RMS of this trailing burst
    let burstMaxRms = 0;
    let burstSumSq = 0;
    let burstSamplesCount = 0;
    for (let w = burstStartWindow; w <= burstEndWindow; w++) {
      if (rmsArray[w] > burstMaxRms) burstMaxRms = rmsArray[w];
      const start = w * winSize;
      for (let i = 0; i < winSize; i++) {
        const s = mainData[start + i];
        burstSumSq += s * s;
        burstSamplesCount++;
      }
    }
    const burstOverallRms = burstSamplesCount > 0 ? Math.sqrt(burstSumSq / burstSamplesCount) : 0;

    // Check if burst qualifies as trailing glitch burst (length <= 400ms and RMS > 0.02)
    if (burstDurationMs <= 400 && (burstOverallRms > 0.02 || burstMaxRms > 0.02)) {
      // Check gap preceding this burst: contiguous windows before burstStartWindow with RMS < 0.06
      let gapEndWindow = burstStartWindow - 1;
      let gapStartWindow = gapEndWindow;
      while (gapStartWindow >= 0 && rmsArray[gapStartWindow] < 0.06) {
        gapStartWindow--;
      }
      gapStartWindow++; // First window of gap

      const gapDurationMs = (gapEndWindow - gapStartWindow + 1) * 10;
      // Preceding gap must be >= 80ms and must have valid speech before it (gapStartWindow > 0)
      if (gapDurationMs >= 80 && gapStartWindow > 0) {
        // Cut everything after the midpoint of the gap
        const gapMidpointWindow = Math.floor((gapStartWindow + gapEndWindow) / 2);
        cutSampleIndex = Math.min(originalLength, Math.max(1, gapMidpointWindow * winSize));
        trimmedMs = Math.round(((originalLength - cutSampleIndex) / sampleRate) * 1000);
        console.log(`[TTS tail trimmed ${trimmedMs}ms]`);
      }
    }
  }

  // فرقعة/ضوضاء أخيرة عالية بعد وقفة (تظهر في Gemini): تُقصّ مع الوقفة قبلها
  if (trim) {
    try {
      const gc = findTailGlitchCut(mainData, sampleRate);
      if (gc !== null && gc < cutSampleIndex) {
        trimmedMs = Math.round(((originalLength - gc) / sampleRate) * 1000);
        cutSampleIndex = gc;
        console.log(`[TTS tail glitch trimmed ${trimmedMs}ms]`);
      }
    } catch { /* ignore */ }
  }

  // Create new AudioBuffer with cut length
  const finalLen = Math.max(1, cutSampleIndex);
  const cleanedBuf = new AudioBuffer({ length: finalLen, numberOfChannels: numChannels, sampleRate });

  const fadeInSamples = Math.min(Math.floor(sampleRate * 0.008), finalLen);  // first 8ms
  const fadeOutSamples = Math.min(Math.floor(sampleRate * (finalLen < originalLength ? 0.04 : 0.025)), finalLen); // last 25ms (40ms بعد القص)

  for (let ch = 0; ch < numChannels; ch++) {
    const src = buf.numberOfChannels > ch ? buf.getChannelData(ch) : buf.getChannelData(0);
    const dst = cleanedBuf.getChannelData(ch);

    // 3) Remove DC offset: calculate channel mean over the retained length and subtract
    let sum = 0;
    for (let i = 0; i < finalLen; i++) {
      sum += src[i];
    }
    const dcMean = sum / finalLen;

    for (let i = 0; i < finalLen; i++) {
      dst[i] = src[i] - dcMean;
    }

    // 2) Apply 8ms linear fade-in
    if (fadeInSamples > 0) {
      for (let i = 0; i < fadeInSamples; i++) {
        dst[i] *= (i / fadeInSamples);
      }
    }

    // 2) Apply 25ms linear fade-out
    if (fadeOutSamples > 0) {
      for (let i = 0; i < fadeOutSamples; i++) {
        const idx = finalLen - 1 - i;
        dst[idx] *= (i / fadeOutSamples);
      }
    }
  }

  return cleanedBuf;
}

/**
 * Merges multiple AudioBuffers into a single contiguous AudioBuffer with seamless precision
 */
function concatenateAudioBuffers(buffers: AudioBuffer[], sampleRate: number = 24000): AudioBuffer {
  if (buffers.length === 0) {
    const AudioCtxClass = (window as any).AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioCtxClass();
    try {
      return ctx.createBuffer(1, sampleRate * 1, sampleRate);
    } finally {
      ctx.close().catch(() => {});
    }
  }
  if (buffers.length === 1) {
    return buffers[0];
  }

  const numChannels = buffers[0].numberOfChannels;
  let totalLength = 0;
  for (const b of buffers) {
    totalLength += b.length;
  }

  const AudioCtxClass = (window as any).AudioContext || (window as any).webkitAudioContext;
  const ctx = new AudioCtxClass();
  try {
    const mergedBuffer = ctx.createBuffer(numChannels, totalLength, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
      const mergedData = mergedBuffer.getChannelData(channel);
      let offset = 0;
      for (const b of buffers) {
        const channelData = b.numberOfChannels > channel ? b.getChannelData(channel) : b.getChannelData(0);
        mergedData.set(channelData, offset);
        offset += b.length;
      }
    }

    return mergedBuffer;
  } finally {
    ctx.close().catch(() => {});
  }
}

export class AndroidVoiceEngineService {
  private getAIClient(): any {
    return createProxyAI() as any;
  }

  /**
   * 1. Smart Regex Text Filter:
   * Strips all bracketed director cues like [...], (...), {...}, <...>, «...»
   * and all directive keywords & meta labels ("نوع اللهجة", "نوع المشاعر", "نوع الحضور", "حكواتي", "الأسلوب", etc.)
   * ensuring that TTS pronounces ONLY 100% pure human spoken words.
   */
  sanitizeTextForSpeech(rawText: string): string {
    if (!rawText) return '';
    let cleaned = rawText;

    // 1. Remove all bracket types and their entire contents
    cleaned = stripCues(cleaned); // [..] {..} <..> و(..) بلا حروف: مصدر واحد مشترك مع الترجمة والتوقيت
    cleaned = cleaned.replace(/[«(]/g, ' ').replace(/\s*[»)]/g, ''); // ما بين « » و( ) كلام يُقرأ: تُحذف علامتاه فقط

    // 2. Remove directive headers, meta prefixes, and entire instruction lines
    const directivePatterns = [
      /(?:نوع\s*)?اللهجة\s*[:：].*?(?:\n|$)/gi,
      /(?:نوع\s*)?المشاعر\s*[:：].*?(?:\n|$)/gi,
      /(?:نوع\s*)?الحضور\s*[:：].*?(?:\n|$)/gi,
      /(?:نوع\s*)?الصوت\s*[:：].*?(?:\n|$)/gi,
      /(?:نوع\s*)?النبرة\s*[:：].*?(?:\n|$)/gi,
      /(?:أسلوب|طريقة)\s*(?:الأداء|الإلقاء)\s*[:：].*?(?:\n|$)/gi,
      /الحالة\s*الشعورية\s*[:：].*?(?:\n|$)/gi,
      /تعليمات\s*(?:الإخراج|الصوت|الأداء|الهندسة)?\s*[:：].*?(?:\n|$)/gi,
      /النص\s*(?:المطلوب|المراد|الأصلي|النهائي)?\s*[:：]/gi,
      /(?:المتحدث|الراوي|حكواتي|المعلق)\s*(\d+|الأول|الثاني|الأساسي)?\s*[:：]/gi,
      /\bحكواتي\b/gi,
      /\bراوٍ\s*محترف\b/gi,
      /\bمعلق\s*وثائقي\b/gi,
      /(?:Direction\s*artistique|Style|Émotion|Débit|Présence|Speaker|Tone|Mood)\s*[:：].*?(?:\n|$)/gi,
      /Texte\s*à\s*(?:énoncer|lire|enregistrer)\s*[:：].*?(?:\n|$)/gi
    ];

    for (const pattern of directivePatterns) {
      // في بداية السطر فقط، فلا يُحذف كلام عادي يحوي «الصوت:» أو «Style :» وسط الجملة
      cleaned = cleaned.replace(new RegExp('(^|\\n)[ \\t*_#>-]*(?:' + pattern.source + ')', 'gi'), '$1 ');
    }

    // 3. Remove markdown symbols & quotes
    cleaned = cleaned.replace(/[*#_~`"]/g, ' ');
    // الفاصلة العليا تُحذف فقط حين تكون علامة اقتباس لا داخل كلمة (l'âme، aujourd'hui) فلا تضيع من الترجمة والنطق
    cleaned = cleaned.replace(/(^|[^\p{L}\p{N}])'+/gu, '$1 ').replace(/'+(?![\p{L}\p{N}])/gu, ' ');
    // فقرة (سطر فارغ) بلا علامة نهاية تأخذ نقطة: يتوقف الصوت وتنفصل الترجمة؛ وكل فراغ فيه سطر جديد يصير سطراً واحداً (لا يُدمج مع التالي)
    cleaned = cleaned.replace(/([^\s.!?؟…،؛:,;])[^\S\n]*\n[^\S\n]*\n\s*/g, '$1.\n');
    cleaned = cleaned.replace(/\s+/g, (m) => (m.includes('\n') ? '\n' : ' ')).trim();

    return cleaned;
  }

  /**
   * Smartly splits text exceeding 5,000 characters at natural sentence boundaries
   */
  splitTextIntoSmartChunks(text: string, maxChunkLength: number = 4500): string[] {
    const cleanText = text.trim();
    if (cleanText.length <= maxChunkLength) {
      return [cleanText];
    }

    const chunks: string[] = [];
    let remaining = cleanText;

    while (remaining.length > 0) {
      if (remaining.length <= maxChunkLength) {
        chunks.push(remaining.trim());
        break;
      }

      const searchWindow = remaining.slice(0, maxChunkLength);
      let splitIndex = -1;

      // Priority 1: Double newline
      const paragraphBreak = searchWindow.lastIndexOf('\n\n');
      if (paragraphBreak > maxChunkLength * 0.6) {
        splitIndex = paragraphBreak + 2;
      }

      // Priority 2: Sentence punctuation
      if (splitIndex === -1) {
        const sentenceMatch = searchWindow.match(/[.!?؟\n](?![\s\S]*[.!?؟\n])/);
        if (sentenceMatch && sentenceMatch.index && sentenceMatch.index > maxChunkLength * 0.5) {
          splitIndex = sentenceMatch.index + 1;
        }
      }

      // Priority 3: Arabic comma / semicolon
      if (splitIndex === -1) {
        const commaMatch = searchWindow.match(/[،؛,;](?![\s\S]*[،؛,;])/);
        if (commaMatch && commaMatch.index && commaMatch.index > maxChunkLength * 0.5) {
          splitIndex = commaMatch.index + 1;
        }
      }

      // Priority 4: Space boundary
      if (splitIndex === -1) {
        const lastSpace = searchWindow.lastIndexOf(' ');
        if (lastSpace > maxChunkLength * 0.4) {
          splitIndex = lastSpace + 1;
        } else {
          splitIndex = maxChunkLength;
        }
      }

      const chunk = remaining.slice(0, splitIndex).trim();
      if (chunk.length > 0) {
        chunks.push(chunk);
      }
      remaining = remaining.slice(splitIndex).trim();
    }

    return chunks.filter(c => c.length > 0);
  }

  /**
   * 2. Auto-generate dialogue or narration from an idea
   */
  async generateDialogueFromIdea(
    idea: string,
    dialect: string = 'ar_standard',
    opts: { engine?: 'auto' | 'pollinations' | 'cloudflare' | 'gemini'; signal?: AbortSignal; seconds?: number; refine?: { text: string; mode: 'again' | 'shorter' | 'longer' }; onMeta?: (m: { source: string; ms: number }) => void } = {}
  ): Promise<string> {

    let dialectInstruction = 'بالعربية الفصحى البليغة والمشوقة مع تشكيل الكلمات الرئيسية.';
    if (dialect === 'ar_morocco') {
      dialectInstruction = 'بالدارجة المغربية الأصيلة، الحوارية، العفوية والمحبوبة، مع استخدام الكلمات المغربية اليومية السلسة والواضحة (دابا، مزيان، كيفاش، واش، تبارك الله) بنبرة ممتعة ومؤثرة.';
    } else if (dialect === 'ar_algeria') {
      dialectInstruction = 'باللهجة الجزائرية الأصيلة والحوارية العفوية (الدارجة الجزائرية 🇩🇿) بمفردات يومية سلسة ومعبرة ودافئة تناسب الإلقاء الصوتي البشري الممتع.';
    } else if (dialect === 'ar_egypt') {
      dialectInstruction = 'بالعامية المصرية العصرية والذكية والمحبوبة مع إبراز خفة الظل والروح الحوارية.';
    } else if (dialect === 'ar_saudi') {
      dialectInstruction = 'باللهجة السعودية والخليجية الراقية والواثقة والمناسبة للمحتوى التفاعلي والإعلاني.';
    } else if (dialect === 'fr') {
      dialectInstruction = 'En français captivant, élégant et percutant, prêt pour enregistrement voix-off.';
    } else if (dialect === 'en') {
      dialectInstruction = 'In clear, engaging and expressive English, ready for professional voiceover and podcasting.';
    } else if (dialect === 'nl_be') {
      dialectInstruction = 'In het natuurlijk en vlot Belgisch-Nederlands (Vlaams), perfect voor voice-over en documentaires.';
    }

    const extraInstruction = getDialectInstruction(dialect);
    if (extraInstruction) dialectInstruction = extraInstruction;

    // الطول المطلوب (ثوانٍ ← كلمات) وإعادة الصياغة (أخرى/أقصر/أطول) على نص سابق
    const secs = opts.seconds && opts.seconds > 0 ? Math.round(opts.seconds) : 0;
    const rf = opts.refine && opts.refine.text.trim() ? opts.refine : null;
    const prev = rf ? rf.text.trim().slice(0, 5000) : '';
    const lenLine = secs && !(rf && rf.mode !== 'again')
      ? `\n4. الطول: حوالي ${Math.round(secs * DIALOGUE_WORDS_PER_SEC)} كلمة (نحو ${secs} ثانية من الإلقاء)، لا أقل بكثير ولا أكثر بكثير.` : '';
    const refineLine = !rf ? ''
      : rf.mode === 'shorter' ? `\n\nأعد كتابة النص التالي بنفس الفكرة واللغة والأسلوب لكن أقصر بنحو 40% مع الإبقاء على الأهم:\n\"\"\"\n${prev}\n\"\"\"`
      : rf.mode === 'longer' ? `\n\nأعد كتابة النص التالي بنفس الفكرة واللغة والأسلوب لكن أطول بنحو 50% بتفاصيل وأمثلة إضافية:\n\"\"\"\n${prev}\n\"\"\"`
      : `\n\nاكتب صياغة جديدة مختلفة تماماً (أفكار وتعابير مختلفة) عن الصياغة التالية مع الالتزام بالمتطلبات:\n\"\"\"\n${prev}\n\"\"\"`;

    const prompt = `
أنت كاتب سيناريو وحوارات ومخرج فويس أوفر محترف في استوديو HFD Studio.
مهمتك: كتابة نص حواري أو تعليق صوتي تفاعلي متكامل ومبهر مبني على الفكرة التالية:

الفكرة:
"${idea}"

المتطلبات الصارمة:
1. الصياغة: ${dialectInstruction}
2. الإيقاع: مناسب جداً للأداء الصوتي البشري الممتع، ويحتوي على جمل قصيرة، وسكتات تعبيرية (...) ووقفات درامية.
3. التنسيق: نص مباشر وجاهز فوراً للإلقاء بدون أي مقدمات أو تعليقات خارجية، وبدون أي نصوص أو تعليمات بين أقواس نهائياً.${lenLine}${refineLine}

أخرج النص المكتوب الصافي فقط:
`;

    const signal = opts.signal;
    const stopped = () => new Error('أُوقف التأليف');

    // 1) المسار المجاني أولاً (Pollinations ثم Gemini احتياطاً عبر الخادم) ما لم يُطلب Gemini فقط
    if (opts.engine !== 'gemini') {
      const ctl = new AbortController();
      const onAbort = () => ctl.abort();
      signal?.addEventListener('abort', onAbort);
      const t0 = Date.now();
      const tm = setTimeout(() => ctl.abort(), 200000);
      try {
        const r = await fetch('/api/dialogue-compose', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, server: opts.engine || 'auto' }),
          signal: ctl.signal
        });
        const d = await r.json().catch(() => null);
        if (d && typeof d.text === 'string' && d.text.trim()) {
          opts.onMeta?.({ source: String(d.source || ''), ms: Number(d.ms) || (Date.now() - t0) });
          return d.text.trim();
        }
        throw new Error(d?.error || 'تعذر تأليف الحوار (رد غير صالح من الخادم).');
      } catch (err: any) {
        if (signal?.aborted) throw stopped();
        if (err?.name === 'AbortError') throw new Error('انتهت المهلة (أكثر من 3 دقائق) دون رد. أعد المحاولة أو جرّب «Gemini».');
        throw err instanceof Error ? err : new Error(String(err));
      } finally {
        clearTimeout(tm);
        signal?.removeEventListener('abort', onAbort);
      }
    }

    // 2) Gemini فقط (المسار القديم) مع مهلة وإمكانية الإيقاف
    const ai = this.getAIClient();
    let tmo: any;
    let onSigAbort: () => void = () => {};
    const t0g = Date.now();
    try {
      const net = new AbortController(); // يقطع الطلب فعلياً عند المهلة أو الإيقاف (لا يبقى يستهلك الحصة)
      let rejGuard: (e: any) => void = () => {};
      onSigAbort = () => { net.abort(); rejGuard(stopped()); };
      const guard = new Promise<never>((_, rej) => {
        rejGuard = rej;
        tmo = setTimeout(() => { net.abort(); rej(new Error('انتهت المهلة (دقيقتان) دون رد من Gemini.')); }, 120000);
        signal?.addEventListener('abort', onSigAbort);
      });
      const response: any = await Promise.race([generateWithFallback(ai, { contents: prompt, config: { abortSignal: net.signal } }, 2), guard]);
      const composed = String(response.text || '').trim();
      if (!composed) throw new Error('رد Gemini فارغ؛ أعد المحاولة.');
      opts.onMeta?.({ source: 'gemini', ms: Date.now() - t0g });
      return composed;
    } catch (err: any) {
      console.warn('Dialogue generation error:', err);
      if (signal?.aborted) throw stopped();
      const m = String(err?.message || '');
      throw new Error(m.startsWith('انتهت') ? m : 'تعذر تأليف الحوار عبر Gemini (الحصة أو الاتصال). ' + m.slice(0, 120));
    } finally {
      clearTimeout(tmo);
      signal?.removeEventListener('abort', onSigAbort);
    }
  }

  /**
   * 3. OCR: High Precision Multilingual Vision OCR with Silent Local Engine Failover
   */
  async extractTextFromImage(file: File | Blob): Promise<string> {
    const apiKey = navigator.onLine ? 'proxy' : '';

    // If no API key configured or offline, silently route straight to high-precision local OCR engine
    if (!apiKey) {
      try {
        const localExtracted = await localOcrService.extractText(file);
        if (localExtracted && localExtracted.trim().length > 0) {
          return localExtracted.trim();
        }
      } catch {}
      return '';
    }

    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const res = reader.result as string;
          const base64 = res.split(',')[1] || res;
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const mimeType = (file as File).type || 'image/jpeg';

      const prompt = `
Vous êtes un expert en reconnaissance optique de caractères (OCR) et transcription de haute précision pour HFD Studio.
Tâche : Extrayez l'intégralité des textes visibles sur cette image avec une exactitude totale, qu'ils soient en français, en arabe ou en anglais.

Consignes strictes :
1. Transcription fidèle et rigoureuse des mots français, titres de chapitres et accents (ex: "Chapitre", "Le grenier du hibou vert", "é", "è", "à", "ç", "ô").
2. Transcription intégrale des textes arabes avec leurs lettres et leur sens.
3. Conservez la mise en page, les paragraphes et la ponctuation exacte.
4. N'ajoutez aucun commentaire, ni préambule, ni balise : renvoyez uniquement le texte brut extrait.
`;

      const ai = this.getAIClient();
      const response = await generateWithFallback(ai, {
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: base64Data
                }
              },
              { text: prompt }
            ]
          }
        ]
      });

      const extracted = response.text?.trim();
      if (extracted && extracted.length > 0) {
        return extracted;
      }
    } catch (err: any) {
      // Completely silent failover to local OCR engine without triggering any black popup error messages
      console.warn('Gemini Vision silent fallback to Local OCR:', err?.message || err);
    }

    // High Precision Local UTF-8 Tesseract OCR Failover
    try {
      const localExtracted = await localOcrService.extractText(file);
      if (localExtracted && localExtracted.trim().length > 0) {
        return localExtracted.trim();
      }
    } catch (localErr) {
      console.warn('Local OCR silent notice:', localErr);
    }

    return '';
  }

  /**
   * 4. Extract text from uploaded documents (PDF, TXT, DOCX) directly from device memory
   */
  async extractTextFromFile(file: File): Promise<string> {
    const fileName = file.name.toLowerCase();

    // Plain text files
    if (fileName.endsWith('.txt') || file.type === 'text/plain') {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const text = (reader.result as string || '').trim();
          if (text) resolve(text); else reject(new Error('الملف النصي فارغ.'));
        };
        reader.onerror = () => reject(new Error('فشل قراءة الملف النصي.'));
        reader.readAsText(file, 'UTF-8');
      });
    }

    // PDF files - Parse via Gemini Multimodal document ingestion
    if ((fileName.endsWith('.pdf') || file.type === 'application/pdf') && file.size > 15 * 1024 * 1024) throw new Error('ملف PDF أكبر من 15MB: قسّمه أو استخدم TXT/DOCX.');
    if (fileName.endsWith('.pdf') || file.type === 'application/pdf') {
      try {
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const res = reader.result as string;
            const base64 = res.split(',')[1] || res;
            resolve(base64);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        const ai = this.getAIClient();
        const prompt = `
أنت قارئ مستندات ومحلل نصوص احترافي.
استخرج النص الكامل والمقروء من ملف الـ PDF المرفق بدقة ونظافة، مع إزالة أرقام الصفحات والهوامش المكررة، وترتيب الفقرات لتصبح جاهزة للإلقاء الصوتي.
أخرج فقط النص المستخرج الصافي دون أي مقدمات:
`;
        const response = await generateWithFallback(ai, {
          contents: [
            {
              parts: [
                {
                  inlineData: {
                    mimeType: 'application/pdf',
                    data: base64Data
                  }
                },
                { text: prompt }
              ]
            }
          ]
        }, 2);

        const resultText = response.text?.trim();
        if (resultText) return resultText;
      } catch (err) {
        console.warn('PDF parsing with Gemini fallback:', err);
      }
    }

    if (fileName.endsWith('.pdf') || file.type === 'application/pdf') throw new Error('تعذّرت قراءة ملف PDF الآن (الحصة أو الاتصال). أعد المحاولة لاحقاً أو انسخ النص يدوياً.');
    if (fileName.endsWith('.docx')) {
      const { documentParserService } = await import('./documentParserService');
      const dt = (await documentParserService.parseDocx(file)).trim();
      if (dt) return dt;
      throw new Error('لم أجد نصاً داخل ملف DOCX.');
    }
    if (fileName.endsWith('.doc')) throw new Error('صيغة DOC القديمة غير مدعومة: احفظ الملف بصيغة DOCX أو TXT.');

    // Fallback: Read as text (نصّية فقط)
    if (!(file.type.startsWith('text/') || /\.(md|csv|rtf|log|html?)$/i.test(fileName))) throw new Error('صيغة الملف غير مدعومة. استخدم TXT أو PDF أو DOCX.');
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const raw = reader.result as string;
        const clean = raw.replace(/[^\p{L}\p{M}\p{N}\p{P}\p{Sc}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
        if (clean) resolve(clean); else reject(new Error('الملف فارغ.'));
      };
      reader.onerror = () => reject(new Error('تعذر استخراج النص من هذا الملف.'));
      reader.readAsText(file, 'UTF-8');
    });
  }

  /**
   * Splits source text into high-capacity safe chunks (starting from 12,000 chars) ensuring cuts happen only at
   * natural sentence or paragraph boundaries (. ! ? ؟ \n\n \n ، ;) and never inside words or sentences.
   */
  splitTextForLiteralTranslation(text: string, maxChunkLength: number = 12000): string[] {
    const clean = text.trim();
    if (clean.length <= maxChunkLength) {
      return [clean];
    }

    const chunks: string[] = [];
    let remaining = clean;

    while (remaining.length > 0) {
      if (remaining.length <= maxChunkLength) {
        chunks.push(remaining.trim());
        break;
      }

      const searchWindow = remaining.slice(0, maxChunkLength);
      let splitIndex = -1;

      // 1. Double paragraph newline
      const paragraphBreak = searchWindow.lastIndexOf('\n\n');
      if (paragraphBreak > maxChunkLength * 0.45) {
        splitIndex = paragraphBreak + 2;
      }

      // 2. Single newline
      if (splitIndex === -1) {
        const lineBreak = searchWindow.lastIndexOf('\n');
        if (lineBreak > maxChunkLength * 0.45) {
          splitIndex = lineBreak + 1;
        }
      }

      // 3. Sentence ending punctuation (. ! ? ؟) followed by whitespace or end
      if (splitIndex === -1) {
        const sentenceMatch = searchWindow.match(/[.!?؟]+(\s|$)(?![\s\S]*[.!?؟]+(\s|$))/);
        if (sentenceMatch && typeof sentenceMatch.index === 'number' && sentenceMatch.index > maxChunkLength * 0.35) {
          splitIndex = sentenceMatch.index + sentenceMatch[0].length;
        }
      }

      // 4. Arabic or Latin semicolon / comma
      if (splitIndex === -1) {
        const commaMatch = searchWindow.match(/[،؛,;]+(\s|$)(?![\s\S]*[،؛,;]+(\s|$))/);
        if (commaMatch && typeof commaMatch.index === 'number' && commaMatch.index > maxChunkLength * 0.35) {
          splitIndex = commaMatch.index + commaMatch[0].length;
        }
      }

      // 5. Space boundary
      if (splitIndex === -1) {
        const lastSpace = searchWindow.lastIndexOf(' ');
        if (lastSpace > maxChunkLength * 0.25) {
          splitIndex = lastSpace + 1;
        } else {
          splitIndex = maxChunkLength;
        }
      }

      const chunk = remaining.slice(0, splitIndex).trim();
      if (chunk.length > 0) {
        chunks.push(chunk);
      }
      remaining = remaining.slice(splitIndex).trim();
    }

    return chunks.filter(c => c.length > 0);
  }

  /**
   * Full Literal Translation (ترجمة كاملة بدون أي اختصار أو تلخيص)
   * High-capacity chunking (12,000+ characters per block) for lightning fast processing,
   * passes strict System Instructions forbidding summarization, and re-assembles sequential parts.
   */
  async translateFullLiteralText(options: FullLiteralTranslateOptions): Promise<FullLiteralTranslateResult> {
    const { text, targetLanguage, onProgress } = options;
    const cleanText = text.trim();
    if (!cleanText) {
      return {
        translatedText: '',
        originalText: '',
        originalCharCount: 0,
        originalWordCount: 0,
        translatedCharCount: 0,
        translatedWordCount: 0,
        isPotentiallyIncomplete: false,
        charDifferenceRatio: 0,
        chunkCount: 0
      };
    }

    const trEng = loadTrEngine();
    let failedParts = 0;
    let failReason = '';
    if (trEng === 'google' && !GOOGLE_TARGET[targetLanguage]) {
      throw new Error('Google المجاني لا يدعم هذه اللهجة. اختر Poll أو Gemini من أزرار المحرك.');
    }
    const ai = this.getAIClient();

    let targetDesc = 'العربية الفصحى البليغة والواضحة';
    if (targetLanguage === 'ar_morocco') targetDesc = 'الدارجة المغربية الأصيلة والكاملة (Moroccan Darija 🇲🇦) مع استخدام المفردات المغربية اليومية السلسة والواضحة دون اختصار';
    if (targetLanguage === 'ar_egypt') targetDesc = 'العامية المصرية الأصيلة والكاملة بدون اختصار';
    if (targetLanguage === 'ar_saudi') targetDesc = 'اللهجة السعودية والخليجية الراقية والكاملة بدون اختصار';
    if (targetLanguage === 'fr') targetDesc = 'le français soutenu, complet et fidèle mot à mot sans résumé';
    if (targetLanguage === 'en') targetDesc = 'accurate, complete, professional and unshortened English without summarization';
    if (targetLanguage === 'nl_be') targetDesc = 'volledig, getrouw en onverkort Belgisch-Nederlands (Vlaams 🇧🇪)';

    // High-capacity batch: 12,000 characters chunk threshold to process long texts in parallel
    const chunks = this.splitTextForLiteralTranslation(cleanText, 12000);
    const translatedChunks: string[] = new Array(chunks.length);
    let completedCount = 0;

    const systemInstruction = `ترجم النص التالي ترجمة حرفية كاملة ومهنية ودقيقة دون أي اختصار أو تلخيص أو حذف لأي جملة، وحافظ على كامل البنية الأصلية للفقرات.
اللغة المستهدفة للترجمة: ${targetDesc}.

قواعد إجبارية صارمة:
1. ترجم النص التالي ترجمة حرفية كاملة ومهنية ودقيقة دون أي اختصار أو تلخيص أو حذف لأي جملة، وحافظ على كامل البنية الأصلية للفقرات.
2. ممنوع منعاً باتاً تلخيص النص أو اختصاره أو دمج فقراته أو حذف أي مثال أو اقتباس أو اسم أو كلمة.
3. حافظ على كل فقرة وكل جملة من المصدر في الترجمة بالترتيب نفسه تماماً دون أي تغيير في السياق.
4. ممنوع إضافة أي مقدمات أو اعتذارات أو حواشي أو تعليقات توضيحية. أخرج فقط النص المترجم الصافي 100%.`;

    // 1) General Parallel Processing (المعالجة المتوازية العامة):
    // Dispatch all split chunks concurrently to Gemini in the same moment rather than sequentially waiting
    if (chunks.length > 1) {
      onProgress?.(
        `إرسال كافة الأجزاء (${chunks.length} أجزاء) للمعالجة المتوازية بالتزامن عبر الذكاء الاصطناعي...`,
        0,
        chunks.length
      );
    } else {
      onProgress?.(
        `جاري الترجمة الحرفية الكاملة دفعة واحدة...`,
        0,
        1
      );
    }

    const translateOne = async (chunk: string, index: number) => {
      const prompt = `ترجم النص التالي ترجمة حرفية كاملة ومهنية ودقيقة دون أي اختصار أو تلخيص أو حذف لأي جملة، وحافظ على كامل البنية الأصلية للفقرات:\n\n"""\n${chunk}\n"""`;

      let translatedChunk = '';

      let doneFree = false;
      if (trEng === 'google' || trEng === 'poll' || trEng === 'auto') {
        const fr = await freeTyped(chunk, targetLanguage, pickFree(trEng, targetLanguage));
        if (!fr.failed || trEng !== 'auto') {
          failedParts += fr.failed;
          if (fr.reason) failReason = fr.reason;
          translatedChunk = fr.text;
          doneFree = true;
        }
      }
      if (!doneFree)
      try {
        const response = await generateWithFallback(ai, {
          contents: prompt,
          config: {
            systemInstruction
          }
        });

        translatedChunk = response.text?.trim() || '';
        if (!translatedChunk) { translatedChunk = chunk; failedParts++; failReason = failReason || 'Gemini'; }
      } catch (chunkErr) {
        console.warn(`Parallel translation chunk ${index + 1} fallback notice:`, chunkErr);
        // Fallback: retry with direct prompt
        try {
          const fallbackResp = await generateWithFallback(ai, {
            contents: `ترجم النص التالي ترجمة حرفية كاملة ومهنية ودقيقة دون أي اختصار أو تلخيص أو حذف لأي جملة، وحافظ على كامل البنية الأصلية للفقرات إلى ${targetDesc}:\n\n${chunk}`
          });
          translatedChunk = fallbackResp.text?.trim() || '';
          if (!translatedChunk) { translatedChunk = chunk; failedParts++; failReason = failReason || 'Gemini'; }
        } catch {
          translatedChunk = chunk;
          failedParts++;
          failReason = failReason || 'Gemini';
        }
      }

      // 2) Dynamic Sequential Ordering (التجميع الديناميكي المرتب):
      // Assign strictly into slot [index] matching its exact original sequential position
      translatedChunks[index] = translatedChunk;
      completedCount++;


      onProgress?.(
        `اكتملت ترجمة الجزء ${index + 1} (${completedCount} من ${chunks.length} منجز بالتوازي)...`,
        completedCount,
        chunks.length
      );

      return { index, translatedChunk };
    };

    // عمّال محدودون (3) على مؤشر مشترك بدل إطلاق كل الأجزاء معاً (يمنع اندفاع 429 وسقوط الأجزاء)
    let nextChunk = 0;
    const worker = async () => { while (nextChunk < chunks.length) { const i = nextChunk++; await translateOne(chunks[i], i); } };
    await Promise.all(Array.from({ length: Math.min(3, chunks.length) }, worker));

    // 2) Dynamic Sequential Ordering: Combine chunks in exact original numerical sequence
    const finalTranslatedText = translatedChunks.join('\n\n').trim();

    // تنظيف مفاتيح قديمة كانت تُكتب بلا قراءة (نص مترجم كامل في المتصفح)
    try { localStorage.removeItem('hfd_literal_translation_cache'); localStorage.removeItem('hfd_literal_translation_last_completed'); } catch { /* ignore */ }

    const originalCharCount = cleanText.length;
    const translatedCharCount = finalTranslatedText.length;
    const originalWordCount = cleanText.split(/\s+/).filter(Boolean).length;
    const translatedWordCount = finalTranslatedText.split(/\s+/).filter(Boolean).length;

    const charDifferenceRatio = originalCharCount > 0
      ? (translatedCharCount - originalCharCount) / originalCharCount
      : 0;

    // Check if translated text is shorter than original by more than 50%
    const isPotentiallyIncomplete = (originalCharCount > 80 && translatedCharCount < originalCharCount * 0.5) || failedParts > 0;

    let warningMessage: string | undefined;
    if (isPotentiallyIncomplete) {
      warningMessage = `⚠️ تنبيه: قد تكون الترجمة غير مكتملة (النص المترجم ${translatedCharCount} حرفاً وهو أقصر من المصدر ${originalCharCount} حرفاً بأكثر من النصف). يرجى مراجعة الأجزاء.`;
    }

    if (failedParts) warningMessage = `⚠️ تعذّرت ترجمة ${failedParts} جزء بالمحرك المختار${failReason ? ' (' + failReason + ')' : ''} وبقي بلغته الأصلية؛ أعد الترجمة أو بدّل المحرك.`;
    return {
      translatedText: finalTranslatedText,
      originalText: cleanText,
      originalCharCount,
      originalWordCount,
      translatedCharCount,
      translatedWordCount,
      isPotentiallyIncomplete,
      charDifferenceRatio,
      chunkCount: chunks.length,
      warningMessage
    };
  }

  /**
   * 5. Instant Smart Translation for Inputs (الترجمة الفورية للمدخلات)
   */
  async translateText(
    text: string,
    targetLanguage: 'ar_standard' | 'ar_morocco' | 'ar_egypt' | 'ar_saudi' | 'fr' | 'en' | 'nl_be',
    engineOverride?: TrEngine
  ): Promise<string> {
    if (!text.trim()) return '';
    // الاختيار الصريح (Google/Poll) لا يتحوّل بصمت؛ «تلقائي» = Pollinations ثم Gemini عند الفشل
    const trEng = engineOverride || loadTrEngine();
    if (trEng === 'google' && !GOOGLE_TARGET[targetLanguage]) {
      throw new Error('Google المجاني لا يدعم هذه اللهجة. اختر Poll أو Gemini من أزرار المحرك.');
    }
    if (trEng === 'google' || trEng === 'poll' || trEng === 'auto') {
      const fr = await freeTyped(text, targetLanguage, pickFree(trEng, targetLanguage));
      if (!fr.failed) return fr.text;
      if (trEng !== 'auto') throw new Error(`تعذّرت ترجمة ${fr.failed} جزء بمحرك ${trEng === 'google' ? 'Google' : 'Pollinations'}${fr.reason ? ' (' + fr.reason + ')' : ''}. أعد المحاولة أو غيّر المحرك.`);
    }
    const ai = this.getAIClient();

    let targetDesc = 'العربية الفصحى المشكولة والجاهزة للأداء الصوتي';
    if (targetLanguage === 'ar_morocco') targetDesc = 'الدارجة المغربية الأصيلة والمحبوبة (Moroccan Darija 🇲🇦) بتعابير دارجة مغربية عفوية وسلسة ومتقنة للأداء الصوتي البشري الممتع';
    if (targetLanguage === 'ar_egypt') targetDesc = 'اللهجة المصرية الحوارية والعصرية الجذابة';
    if (targetLanguage === 'ar_saudi') targetDesc = 'اللهجة السعودية والخليجية الراقية والواثقة';
    if (targetLanguage === 'fr') targetDesc = 'le français fluide, élégant et captivant (voix-off)';
    if (targetLanguage === 'en') targetDesc = 'fluent, natural, broadcast-quality English voiceover';
    if (targetLanguage === 'nl_be') targetDesc = 'het Belgisch-Nederlands / Vlaams (Belgisch Vlaams 🇧🇪 met authentieke Vlaamse woordenschat, idiomen, zinsbouw en natuurlijke Europese dictie voor voice-over)';

    const prompt = `
أنت مترجم فوري ومعد نصوص تعليق صوتي (Voiceover Script Adapter) في HFD Studio.
مهمتك: ترجمة النص التالي وصياغته مباشرة واحترافياً إلى ${targetDesc}.

النص الأصلي:
"""
${text}
"""

القواعد:
1. ترجمة طبيعية وبشرية دقيقة بدون ركاكة أو ترجمة حرفية جافة.
2. إذا كانت اللهجة المطلوبة هي الدارجة المغربية (Moroccan Darija 🇲🇦): احرص على استخدام الألفاظ والتعابير اليومية المغربية الأصيلة والسلسة (مثال: دابا، مزيان، كيفاش، واش، تبارك الله، ماكاينش مشكل، هادشي، بزاف) واجعل الجمل ذات إيقاع مغربي أصيل وطبيعي.
3. إذا كانت اللغة المطلوبة هي الفلمنكية البلجيكية (Belgian Flemish / Vlaams 🇧🇪): احرص على استخدام الكلمات والمفردات والتركيبات الخاصة ببلجيكا (Vlaanderen/België) ومطابقة السياق الثقافي الأوروبي بدقة.
4. جاهزة تماماً للأداء الصوتي البشري (مع علامات الترقيم السليمة).
5. أخرج النص المترجم الصافي فقط، بدون أي شروحات أو مقدمات أو علامات تنصيص إضافية.
`;

    try {
      const response = await generateWithFallback(ai, {
        contents: prompt
      });
      return response.text?.trim() || text;
    } catch (err) {
      console.warn('Instant translation error:', err);
      throw new Error('تعذرت الترجمة الآن (الحصة أو الاتصال)، حاول بعد قليل.');
    }
  }

  /**
   * 6. Detect Dialect / Language automatically
   */
  detectDialect(text: string): 'ar_standard' | 'ar_morocco' | 'ar_egypt' | 'ar_saudi' | 'fr' | 'en' {
    if (!text) return 'ar_standard';
    if (/[a-zA-Zà-ÿÀ-Ÿ]/.test(text.slice(0, 80)) && (text.match(/[a-zA-Zà-ÿÀ-Ÿ]/g) || []).length > (text.match(/[\u0600-\u06FF]/g) || []).length) {
      const head = text.slice(0, 300);
      const en = (head.match(/\b(the|and|is|are|of|to|in|that|for|with|you|this|it|on|be)\b/gi) || []).length;
      const fr = (head.match(/\b(le|la|les|des|est|une|un|et|que|pour|dans|avec|vous|nous|du|au|ce)\b/gi) || []).length;
      return en > fr ? 'en' : 'fr';
    }
    const moroccanKeywords = ['ديال', 'ديالي', 'دابا', 'مزيان', 'كيفاش', 'واش', 'بزاف', 'زوين', 'كاين', 'ماكاينش', 'هادشي', 'علاش', 'فين'];
    const egyptianKeywords = ['ازيك', 'عايز', 'كده', 'ايه', 'بتاع', 'دلوقتي', 'عشان', 'مش', 'ليه', 'بقى', 'حاجة', 'قوي'];
    const saudiKeywords = ['وش', 'ابشر', 'ودي', 'عشانك', 'تكفى', 'ياخي', 'حياك', 'سعودي', 'وشلونك', 'الحين', 'يالغالي'];

    const hasMoroccan = moroccanKeywords.some(w => text.includes(w));
    if (hasMoroccan) return 'ar_morocco';

    const hasEgyptian = egyptianKeywords.some(w => text.includes(w));
    if (hasEgyptian) return 'ar_egypt';

    const hasSaudi = saudiKeywords.some(w => text.includes(w));
    if (hasSaudi) return 'ar_saudi';

    return 'ar_standard';
  }

  /**
   * Auto detect ambient music style based on text mood & content
   */
  detectAmbientMusicStyle(text: string): 'documentary' | 'promo' | 'story' | 'sacred' {
    const lower = text.toLowerCase();
    const sacredKeywords = ['الله', 'القرآن', 'الإيمان', 'الصلاة', 'الدعاء', 'رسول', 'سبحان', 'الجنة', 'الآخرة', 'ذكر', 'quran', 'allah', 'islam', 'prayer', 'faith'];
    const promoKeywords = ['خصم', 'عروض', 'تطبيق', 'اشتري', 'مجانا', 'حمل الآن', 'سريع', 'عرض', 'promo', 'app', 'discount', 'free'];
    const storyKeywords = ['كان يا ما كان', 'في قديم الزمان', 'ملك', 'قصة', 'رواية', 'سافر', 'معركة', 'حكاية', 'story', 'tale', 'hero', 'legend'];

    if (sacredKeywords.some(w => lower.includes(w))) return 'sacred';
    if (promoKeywords.some(w => lower.includes(w))) return 'promo';
    if (storyKeywords.some(w => lower.includes(w))) return 'story';
    return 'documentary';
  }

  /**
   * 7. Generate SRT Synchronized Subtitles
   */
  private generateSrt(text: string, durationSeconds: number): string {
    const sentences = splitSentences(text); // مصدر واحد لتقسيم الجمل (المعاينة والتصدير وSRT)

    if (sentences.length === 0) {
      return `1\n00:00:00,000 --> 00:00:04,000\n${text}\n`;
    }

    const fmt = (seconds: number) => {
      const ms = Math.max(0, Math.round(seconds * 1000));
      const p = (n: number, w = 2) => String(n).padStart(w, '0');
      return `${p(Math.floor(ms / 3600000))}:${p(Math.floor((ms % 3600000) / 60000))}:${p(Math.floor((ms % 60000) / 1000))},${p(ms % 1000, 3)}`;
    };
    // نفس التقدير المُصحَّح (لا مقاطع صفرية الطول في الذيل)
    return estimateSubs(sentences, durationSeconds)
      .map((s, i) => `${i + 1}\n${fmt(s.start)} --> ${fmt(s.end)}\n${s.text}\n`)
      .join('\n');
  }


  /**
   * 8. Extract Waveform Amplitude Peaks for Animated Visualizer
   */
  private extractWaveformPeaks(buffer: AudioBuffer, numPoints: number = 80): number[] {
    const channelData = buffer.getChannelData(0);
    const blockSize = Math.floor(channelData.length / numPoints) || 1;
    const peaks: number[] = [];

    for (let i = 0; i < numPoints; i++) {
      let max = 0;
      const start = i * blockSize;
      const end = Math.min(start + blockSize, channelData.length);
      for (let j = start; j < end; j += 4) {
        const val = Math.abs(channelData[j]);
        if (val > max) max = val;
      }
      peaks.push(Math.min(1.0, Math.max(0.08, max * 1.6)));
    }
    return peaks;
  }

  /**
   * Helper: Generate single raw speech AudioBuffer for PURE spoken words
   */
  private async generateSingleSegmentAudio(
    segmentText: string,
    chosenVoice: string,
    speed: number,
    opts?: SegOpts
  ): Promise<AudioBuffer> {
    const eng = opts?.engine || 'auto';
    const ai = this.getAIClient();
    const pureSpokenText = this.sanitizeTextForSpeech(segmentText);

    if (!pureSpokenText) {
      const AudioCtxClass = (window as any).AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtxClass();
      try {
        return ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
      } finally {
        ctx.close().catch(() => {});
      }
    }

    if (eng === 'edge' || (eng === 'auto' && opts?.state?.skipGemini)) {
      const eb = await this.edgeSegment(pureSpokenText, opts);
      opts?.onEngine?.('edge');
      return eb;
    }

    let geminiErr: any = null;
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        // PASS ONLY PURE SPOKEN TEXT: NO META INSTRUCTIONS IN THE TEXT PART!
        contents: [{ parts: [{ text: opts?.transform ? opts.transform(pureSpokenText) : pureSpokenText }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: chosenVoice }
            }
          },
          abortSignal: eng === 'auto' ? anySignal(opts?.signal, timeoutSignal(75000)) : opts?.signal // تلقائي: بعد 75ث ننتقل لـEdge بدل انتظار 180ث
        }
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const AudioCtxClass = (window as any).AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtxClass({ sampleRate: 24000 });
        try {
          const bytes = decodeBase64ToArrayBuffer(base64Audio);
          const gb = await decodeRawPcmToAudioBuffer(bytes, ctx, 24000, 1);
          opts?.onEngine?.('gemini');
          if (opts?.state) opts.state.fails = 0;
          return gb;
        } finally {
          ctx.close().catch(() => {});
        }
      }
    } catch (err) {
      geminiErr = err;
      console.warn('Gemini TTS segment error:', err);
    }

    if (eng === 'gemini') throw geminiErr || new Error('Gemini لم يُرجع صوتاً');

    // تلقائي: احتياطي Edge المجاني بدل الصوت الوهمي
    try {
      const b = await this.edgeSegment(pureSpokenText, opts);
      opts?.onEngine?.('edge');
      const gm = String(geminiErr?.message || '') + (geminiErr?.exhausted ? ' exhausted' : '');
      // حصة نفدت: نتوقف عن Gemini فوراً. أي فشل آخر: بعد فشلين متتاليين نكمل بالمجاني فلا يضيع طلب لكل مقطع
      if (opts?.state) {
        if (/429|quota|exhausted|نفدت|RESOURCE/i.test(gm)) opts.state.skipGemini = true;
        else { opts.state.fails = (opts.state.fails || 0) + 1; if (opts.state.fails >= 2) opts.state.skipGemini = true; }
      }
      return b;
    } catch (edgeErr: any) {
      if (edgeErr?.name === 'AbortError') throw edgeErr;
      throw new Error(`Gemini: ${String(geminiErr?.message || 'لا صوت').slice(0, 120)} | Edge: ${String(edgeErr?.message || edgeErr).slice(0, 120)}`);
    }
  }

  /** وضع الصوتين: متكلمان في نص واحد وطلب واحد (generateContent متعدد المتكلمين) */
  private async duoSegment(text: string, labels: string[], voices: string[], signal?: AbortSignal): Promise<AudioBuffer> {
    const ai = this.getAIClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { multiSpeakerVoiceConfig: { speakerVoiceConfigs: labels.map((l, i) => ({ speaker: l, voiceConfig: { prebuiltVoiceConfig: { voiceName: voices[i] } } })) } },
        abortSignal: signal
      }
    });
    const b64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!b64) throw new Error('Gemini لم يُرجع صوتاً');
    const AudioCtxClass = (window as any).AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioCtxClass({ sampleRate: 24000 });
    try { return await decodeRawPcmToAudioBuffer(decodeBase64ToArrayBuffer(b64), ctx, 24000, 1); } finally { ctx.close().catch(() => {}); }
  }

  /** صوت قصير للهوك: مجاني (edge) أو Gemini (طلب واحد)؛ يُرجع WAV ومدته */
  async hookSpeech(text: string, o: { engine: 'edge' | 'gemini'; gem: string; target: string; voice?: string; provider?: string; gender: 'm' | 'f' }): Promise<{ blob: Blob; dur: number; engine: string }> {
    let used = '';
    const buf = await this.generateSingleSegmentAudio(text, o.gem || 'Charon', 1, {
      engine: o.engine, target: o.target, voice: o.voice, provider: o.provider, gender: o.gender,
      onEngine: (e) => { used = e; }
    });
    const eng = used || o.engine;
    const out = cleanTtsTail(buf, eng === 'gemini'); // نفس قص خرخشة النهاية المستعمل في الصوت الرئيسي
    return { blob: audioBufferToWavBlob(out), dur: out.duration, engine: eng };
  }

  /** صوت Edge المجاني لمقطع: طلب لكل ≤3400 حرف، ثم دمج */
  private async edgeSegment(text: string, opts?: SegOpts): Promise<AudioBuffer> {
    let spoken = text;
    if (opts?.edgePre) {
      try { spoken = await opts.edgePre(spoken, opts.target || ''); } catch (e: any) { if (e?.name === 'AbortError') throw e; }
    }
    if (opts?.transform) spoken = opts.transform(spoken);
    const parts = this.splitTextIntoSmartChunks(spoken, 3400);
    const AudioCtxClass = (window as any).AudioContext || (window as any).webkitAudioContext;
    const bufs: AudioBuffer[] = [];
    for (const p of parts) {
      if (opts?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const r = await fetchT('/api/tts-edge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: p, target: opts?.target || 'ar_standard', gender: opts?.gender, voice: opts?.voice, provider: opts?.provider }),
        signal: opts?.signal
      }, 90000);
      const type = r.headers.get('content-type') || '';
      if (!r.ok || !type.includes('audio')) {
        let msg = '';
        try { msg = type.includes('json') ? errText((await r.json())?.error) : ''; } catch { /* ignore */ }
        throw Object.assign(new Error(msg || (r.ok ? 'Invalid JSON reply' : `Edge TTS غير متاح (${r.status})`)), { status: r.status });
      }
      try { const eg = r.headers.get('x-tts-engine') || 'edge'; localStorage.setItem('hfd_tts_free_last', eg); window.dispatchEvent(new CustomEvent('hfd-tts-engine', { detail: eg })); } catch { /* ignore */ }
      const ab = await r.arrayBuffer();
      const ctx = new AudioCtxClass({ sampleRate: 24000 });
      try { bufs.push(await ctx.decodeAudioData(ab)); } finally { ctx.close().catch(() => {}); }
    }
    return concatenateAudioBuffers(bufs, 24000);
  }

  /**
   * 9. Master Full Voice Pipeline with Regex Text Filter, Smart Chunking, Cloud Audio Library Mixing (85% Ducking)
   */
  async generateFullVoiceMaster(
    params: VoiceEngineParams,
    onProgressStep?: (stepName: string, stepNumber: number) => void
  ): Promise<GeneratedVoiceResult> {
    const { text, dialect, speed, enthusiasm, voiceDepth, bgMusicEnabled, bgMusic } = params;
    
    // 1. FILTER & SANITIZE: Strip all [...] and (...) commands before sending to TTS!
    // حوار متعدد المتكلمين (اختياري): «كما هو» لا يمسّ شيئاً
    const dlg = params.speakers ? parseSpeakers(text, params.speakers.mode, params.speakers.quotes) : null;
    const dlgOn = dlg && dlg.active ? dlg : null;
    if (params.speakers) setActiveSpeakers(dlgOn ? dlgOn.strip : []);
    const cleanSpokenText = this.sanitizeTextForSpeech(dlgOn ? dlgOn.plain : text);
    if (!cleanSpokenText) throw new Error('لا يوجد نص منطوق: النص كله أوامر داخل [ ] أو { } أو < >.');
    const activeDialect = dialect === 'ai_auto' ? this.detectDialect(cleanSpokenText) : dialect;
    const isFrench = activeDialect === 'fr'; // مصدر واحد للقرار (كان يختلف عن detectDialect)

    // STEP 1: Text analysis & Smart Chunking
    onProgressStep?.('تصفية الأوامر وتحليل النص الصافي...', 1);

    const chunks = this.splitTextIntoSmartChunks(cleanSpokenText, 4500);

    // Voice Persona & Cloned Voice Selection Logic
    const persona = params.persona || 'auto';
    // هوية الصوت تتحدد من: بصمة الاستنساخ (إن كان لها صوت أساسي) ثم الشخصية ثم اللغة فقط.
    // الحماس والعمق لا يغيّران الصوت المختار؛ تأثيرهما محصور في معالجة EQ لاحقاً.
    const PERSONA_VOICE = new Map<string, string>([['man', 'Fenrir'], ['woman', 'Kore'], ['child', 'Puck'], ['cartoon', 'Puck']]);
    // صوت القالب النشط (اختياري): للرجل/المرأة حسب الشخصية، وللآلي حسب اللغة؛ لا أثر للطفل/الكرتون؛ يُتجاهل أي اسم غير مدعوم
    const vp = params.voicePref;
    const tplVoice = !vp ? undefined : persona === 'man' ? vp.m : persona === 'woman' ? vp.f : persona === 'auto' ? (isFrench ? vp.f : vp.m) : undefined;
    const chosenVoice: string = params.clonedVoice?.recommendedBaseVoice
      || (GEM_VOICES.some((g) => g.id === tplVoice) ? tplVoice : undefined)
      || PERSONA_VOICE.get(persona)
      || (isFrench ? 'Kore' : 'Charon');

    // STEP 2: Process all chunks sequentially
    const segmentBuffers: AudioBuffer[] = [];
    const FEMALE_VOICES = ['Kore', 'Aoede', 'Leda', 'Zephyr', 'Callirrhoe', 'Autonoe', 'Despina', 'Erinome', 'Laomedeia', 'Achernar', 'Gacrux', 'Pulcherrima', 'Vindemiatrix', 'Sulafat'];
    const edgeGender: 'm' | 'f' = FEMALE_VOICES.includes(chosenVoice) ? 'f' : 'm';
    try { localStorage.setItem('hfd_last_tts', JSON.stringify({ target: params.edgeTarget || activeDialect, voice: params.edgeVoice || '', provider: params.edgeProvider || '', gender: edgeGender, rate: speed })); } catch {}
    const engineState: { skipGemini: boolean; fails: number } = { skipGemini: false, fails: 0 };
    const usedEngines = new Set<'edge' | 'gemini'>();

    // مهام التوليد: مقطع لكل ≤4500 حرف بالصوت الأساسي (كما كان)، أو مقطع لكل متكلم في وضع الحوار
    type Job = { text: string; gem: string; voice?: string; gender: 'm' | 'f'; who: string; pitch: number };
    let spkGem: Record<string, string> = {};
    let jobs: Job[] = chunks.map((c) => ({ text: c, gem: chosenVoice, voice: params.edgeVoice, gender: edgeGender, who: '', pitch: 0 }));
    if (dlgOn) {
      let evs: { id: string; label: string }[] = [];
      if (params.engine !== 'gemini') {
        try {
          const r = await fetchT('/api/tts-edge-voices?target=' + encodeURIComponent(params.edgeTarget || activeDialect), { signal: params.signal }, 15000);
          const j = await r.json();
          if (Array.isArray(j)) evs = j;
        } catch (e: any) { if (e?.name === 'AbortError') throw e; }
      }
      const saved = params.speakers?.voices || {};
      const useMain = dlgOn.names.length > 0 && !dlgOn.turns.some((t) => !t.who);
      const all = [...dlgOn.names, ...dlgOn.virt];
      const { forced, kid } = kindMap(all, saved); // رجل/امرأة/طفل: اختيارك ثم تخمين الاسم
      const gm = assignGem(all, chosenVoice, saved, useMain, forced);
      spkGem = gm;
      const ed = assignEdge(all, evs, params.edgeVoice, edgeGender, saved, useMain, forced);
      const gOf: Record<string, 'm' | 'f'> = {};
      all.forEach((n) => { gOf[n] = params.engine === 'edge' ? (ed[n]?.gender || 'm') : (GEM_VOICES.find((v) => v.id === gm[n])?.f ? 'f' : 'm'); });
      const pt = assignPitch(all, gOf, saved, useMain && gm[all[0]] === chosenVoice, kid); // فرق طبقة بين المتكلمين يقوّي التمييز في كل المحركات
      jobs = [];
      for (const t of dlgOn.turns) {
        const sp = this.sanitizeTextForSpeech(t.text);
        if (!sp) continue;
        for (const c of this.splitTextIntoSmartChunks(sp, 4500)) {
          jobs.push(t.who
            ? { text: c, gem: gm[t.who], voice: ed[t.who]?.voice, gender: ed[t.who]?.gender || edgeGender, who: t.who, pitch: pt[t.who] || 0 }
            : { text: c, gem: chosenVoice, voice: params.edgeVoice, gender: edgeGender, who: '', pitch: 0 });
        }
      }
      if (!jobs.length) throw new Error('لا يوجد نص منطوق.');
    }
    // حوار Gemini المجاني: حدّ الطلبات في الدقيقة (مثلاً 3): ننتظر المدة التي يحددها الخادم ثم نكمل بدل الفشل، ونوزّع الطلبات على الدقيقة
    let gapMs = 0, lastAt = 0;
    const wait = (ms: number) => new Promise<void>((res, rej) => {
      const t = setTimeout(res, ms);
      params.signal?.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('Aborted', 'AbortError')); }, { once: true });
    });
    const waitSecs = (m: string): number => {
      if (/PerDay|per day|daily|limit:\s*0(?![\d.])|نحو\s*\d+\s*س/i.test(m)) return 0; // حصة يومية: لا ينفع الانتظار
      const r = m.match(/retry(?:Delay)?["']?\s*[:=]?\s*["']?(\d+(?:\.\d+)?)\s*s/i) || m.match(/retry in (\d+(?:\.\d+)?)\s*s/i);
      if (r) return Math.min(Math.ceil(parseFloat(r[1])) + 3, 120);
      const b = m.match(/نحو\s*(\d+)\s*د/);
      if (b) return Math.min(parseInt(b[1], 10) * 60, 120);
      return /429|quota|RESOURCE_EXHAUSTED|exhausted/i.test(m) ? 45 : 0;
    };
    const dlgRun = async (call: () => Promise<AudioBuffer>, i: number, n: number): Promise<AudioBuffer> => {
      for (let att = 0; ; att++) {
        const pace = (params.engine || 'auto') !== 'edge' && !engineState.skipGemini ? lastAt + gapMs - Date.now() : 0;
        if (pace > 0) { onProgressStep?.(`حدّ طلبات Gemini: ننتظر ${Math.ceil(pace / 1000)} ث قبل المقطع ${i + 1} من ${n}...`, 2); await wait(pace); }
        lastAt = Date.now();
        try { return await call(); }
        catch (e: any) {
          const m = String(e?.message || e);
          const q = m.match(/quotaValue["']?\s*:\s*["']?(\d+)/);
          if (q && +q[1] > 0) gapMs = Math.ceil(60000 / +q[1]) + 1500;
          const w = e?.name === 'AbortError' ? 0 : waitSecs(m);
          if (!w || att >= 3) throw e;
          onProgressStep?.(`حدّ طلبات Gemini في الدقيقة: ننتظر ${w} ث ثم نتابع (المقطع ${i + 1} من ${n})...`, 2);
          await wait(w * 1000);
        }
      }
    };
    // وضع الصوتين (اختياري): متكلمان بطلب Gemini واحد؛ أي فشل غير الحصة يعود تلقائياً للطريقة العادية
    let duoBufs: AudioBuffer[] | null = null;
    if (dlgOn && params.speakers?.duo && (params.engine || 'auto') !== 'edge' && !engineState.skipGemini && duoEligible(dlgOn)) {
      const dw = duoWhos(dlgOn);
      const dvo = dw.map((w) => (w ? spkGem[w] : chosenVoice) || chosenVoice);
      const dch = dvo[0] !== dvo[1] ? duoChunks(dlgOn.turns, dw, (s) => this.sanitizeTextForSpeech(s), (s, n) => this.splitTextIntoSmartChunks(s, n)) : [];
      if (dch.length) {
        try {
          duoBufs = [];
          for (let i = 0; i < dch.length; i++) {
            if (params.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
            onProgressStep?.(`توليد الصوتين في طلب واحد (${i + 1} من ${dch.length})...`, 2);
            const b = await dlgRun(() => this.duoSegment(dch[i], dw.map((_, k) => 'S' + (k + 1)), dvo, params.signal), i, dch.length);
            duoBufs.push(cleanTtsTail(b, true));
          }
          usedEngines.add('gemini');
        } catch (e: any) {
          if (e?.name === 'AbortError' || /429|quota|RESOURCE_EXHAUSTED|exhausted/i.test(String(e?.message || e))) throw e;
          console.warn('Gemini duo failed, falling back:', e);
          duoBufs = null;
          onProgressStep?.('وضع الصوتين غير متاح الآن، ننتقل للطريقة العادية (طلب لكل متكلم)...', 2);
        }
        if (duoBufs) duoBufs.forEach((b) => segmentBuffers.push(b));
      }
    }
    let prevWho: string | null = null;
    for (let i = 0; !duoBufs && i < jobs.length; i++) {
      const jb = jobs[i];
      const stepText = jobs.length > 1
        ? `توليد الصوت البشري الصافي (المقطع ${i + 1} من ${jobs.length}${jb.who ? ' — ' + jb.who : ''})...`
        : 'توليد الصوت البشري الصافي عبر الذكاء الاصطناعي...';
      onProgressStep?.(stepText, 2);

      if (params.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      let segEng = '' as string;
      const segCall = () => this.generateSingleSegmentAudio(jb.text, jb.gem, speed, {
        engine: params.engine || 'auto',
        signal: params.signal,
        target: params.edgeTarget || activeDialect,
        voice: jb.voice,
        provider: params.edgeProvider,
        transform: params.transform,
        edgePre: params.edgePre,
        gender: jb.gender,
        state: engineState,
        onEngine: (e) => { usedEngines.add(e); segEng = e; }
      });
      let rawSegBuf: AudioBuffer | null = null;
      let ckey = '';
      if ((params.engine || 'auto') !== 'edge' && !engineState.skipGemini) { // ذاكرة المقاطع (حوار وعادي): نفس النص والصوت لا يُطلب مرتين
        try {
          let sent = this.sanitizeTextForSpeech(jb.text);
          if (params.transform) sent = params.transform(sent);
          ckey = turnKey(['g2', jb.gem, sent]); // طلب Gemini لا يتأثر بالسرعة (تُطبّق بعده)، فلا تُبطل تغييرُها الذاكرة
          const hit = await getTurn(ckey);
          if (hit) {
            rawSegBuf = new AudioBuffer({ length: hit.pcm.length, numberOfChannels: 1, sampleRate: hit.sr });
            rawSegBuf.copyToChannel(hit.pcm as Float32Array<ArrayBuffer>, 0);
            segEng = 'gemini'; usedEngines.add('gemini');
            onProgressStep?.(`المقطع ${i + 1} من ${jobs.length} جاهز من الذاكرة (بلا طلب)...`, 2);
          }
        } catch { rawSegBuf = null; }
      }
      if (!rawSegBuf) {
        rawSegBuf = dlgOn ? await dlgRun(segCall, i, jobs.length) : await segCall();
        if (ckey && segEng === 'gemini') void putTurn(ckey, rawSegBuf.getChannelData(0).slice(), rawSegBuf.sampleRate);
      }
      let cleanedSegBuf = cleanTtsTail(rawSegBuf, segEng === 'gemini'); // قص النقرات خاص بـGemini
      if (jb.pitch) {
        try { // طبقة المتكلم (قناة واحدة؛ أي فشل يُبقي الصوت كما هو)
          const ps = pitchShift(cleanedSegBuf.getChannelData(0), jb.pitch);
          if (ps !== cleanedSegBuf.getChannelData(0)) {
            const nb = new AudioBuffer({ length: ps.length, numberOfChannels: 1, sampleRate: cleanedSegBuf.sampleRate });
            nb.copyToChannel(ps as Float32Array<ArrayBuffer>, 0);
            cleanedSegBuf = nb;
          }
        } catch { /* ignore */ }
      }
      if (dlgOn && prevWho !== null && jb.who !== prevWho) segmentBuffers.push(new AudioBuffer({ length: Math.round(24000 * 0.3), numberOfChannels: 1, sampleRate: 24000 })); // وقفة بين المتكلمين
      prevWho = jb.who;
      segmentBuffers.push(cleanedSegBuf);
    }

    // Seamlessly concatenate all chunks
    if (jobs.length > 1) {
      onProgressStep?.('دمج الأجزاء الصوتية في مسار نهائي موحد...', 2);
    }
    let rawVoiceBuffer = concatenateAudioBuffers(segmentBuffers, 24000);
    try { const lt = JSON.parse(localStorage.getItem('hfd_last_tts') || '{}'); lt.eng = usedEngines.has('gemini') ? 'gemini' : 'edge'; lt.gem = chosenVoice; localStorage.setItem('hfd_last_tts', JSON.stringify(lt)); } catch {}

    // STEP 3: Apply DSP (Speed Resampling, Bass EQ, Mastering & Optional Effects Suite)
    onProgressStep?.('هندسة الترددات والماسترينغ الصوتي...', 3);

    const activeBgMusic = bgMusicEnabled 
      ? (bgMusic === 'auto' ? this.detectAmbientMusicStyle(cleanSpokenText) : bgMusic)
      : 'none';

    // Pitch Shift calculation for Child / Cartoon / Cloned Voice Profile
    let pitchMultiplier = 1.0;
    if (params.clonedVoice?.pitchShift) {
      pitchMultiplier = Math.pow(2, (params.clonedVoice.pitchShift) / 12);
    } else if (persona === 'child') {
      pitchMultiplier = 1.15; // +2.4 semitones youthful frequency scale
    } else if (persona === 'cartoon') {
      pitchMultiplier = 1.22; // +3.5 semitones animated punchy frequency scale
    }

    // السرعة بتمديد زمني يحفظ النبرة (WSOLA) بدل تسريع التشغيل الذي يرفع الطبقة؛ playbackRate للشخصيات (طفل/كرتون) فقط
    let speedByStretch = false;
    const spd = Math.max(0.5, Math.min(2, speed));
    if (Math.abs(spd - 1) >= 0.02) {
      try {
        const chs: Float32Array[] = [];
        for (let c = 0; c < rawVoiceBuffer.numberOfChannels; c++) chs.push(stretch(rawVoiceBuffer.getChannelData(c), spd));
        const nb = new AudioBuffer({ length: chs[0].length, numberOfChannels: chs.length, sampleRate: rawVoiceBuffer.sampleRate });
        chs.forEach((d, c) => nb.copyToChannel(d as any, c));
        rawVoiceBuffer = nb; speedByStretch = true;
      } catch { /* يعود للمسار القديم (تسريع التشغيل) */ }
    }
    const voicePlaybackRate = Math.max(0.5, Math.min(2.2, (speedByStretch ? 1 : speed) * pitchMultiplier)); // معدل واحد للمدة والتشغيل والمؤثرات
    const voiceDuration = rawVoiceBuffer.duration / voicePlaybackRate;
    let dryFr: { rms: Float32Array; hop: number } | null = null;
    try { const f0 = framesFromBuffer(rawVoiceBuffer); dryFr = { rms: f0.rms, hop: f0.hop / voicePlaybackRate }; } catch { /* يرجع التحليل من الدمج */ }
    const finalDuration = voiceDuration + (activeBgMusic !== 'none' ? 1.2 : 0.4);
    const sampleRate = rawVoiceBuffer.sampleRate;
    const finalSamples = Math.floor(sampleRate * finalDuration);
    if (finalSamples * 2 * 4 > 400 * 1024 * 1024) {
      throw new Error('النص طويل جداً لتوليد ملف صوتي واحد (حوالي 30 دقيقة كحد أقصى). قسّمه إلى أجزاء وأعد المحاولة.');
    }

    const offlineCtx = new OfflineAudioContext(2, finalSamples, sampleRate);

    // Master Output Gain with 60ms linear fade-out ramp before end of offlineCtx
    const masterOutGain = offlineCtx.createGain();
    masterOutGain.gain.setValueAtTime(1.0, 0);
    const fadeOutStart = Math.max(0, finalDuration - 0.06);
    masterOutGain.gain.setValueAtTime(1.0, fadeOutStart);
    masterOutGain.gain.linearRampToValueAtTime(0.0001, finalDuration);
    masterOutGain.connect(offlineCtx.destination);

    // Source node for voice
    const voiceSource = offlineCtx.createBufferSource();
    voiceSource.buffer = rawVoiceBuffer;
    voiceSource.playbackRate.value = voicePlaybackRate;

    // Bass / Depth EQ filter
    const bassFilter = offlineCtx.createBiquadFilter();
    bassFilter.type = 'lowshelf';
    bassFilter.frequency.value = 220;
    let baseBassGain = ((voiceDepth - 50) / 50) * 5.0;
    if (params.effects?.bassBoost) {
      baseBassGain += 5.5; // Optional Bass Boost Suite
    }
    bassFilter.gain.value = baseBassGain;

    // Presence / Clarity filter
    const presenceFilter = offlineCtx.createBiquadFilter();
    presenceFilter.type = 'peaking';
    presenceFilter.frequency.value = 3200;
    presenceFilter.Q.value = 1.2;
    let basePresenceGain = ((enthusiasm - 50) / 50) * 3.5;
    if (params.effects?.vocalClarity) {
      basePresenceGain += 4.0; // Optional Vocal Clarity Suite
    }
    presenceFilter.gain.value = basePresenceGain;

    // Master Voice Gain
    const voiceGain = offlineCtx.createGain();
    voiceGain.gain.value = 1.0;

    // Connect core voice chain
    voiceSource.connect(bassFilter);
    bassFilter.connect(presenceFilter);

    let lastVoiceNode: AudioNode = presenceFilter;

    // AI Eloquence Enhancer (تحسين الذكاء الاصطناعي للفصاحة ومعالجة طبقات مخارج الحروف العربية)
    if (params.effects?.eloquenceEnhancer) {
      // 1. Pharyngeal & Classical Guttural Formant (مخارج الحروف الحلقية: ح، خ، ع، غ، ق)
      const eloquenceFormant = offlineCtx.createBiquadFilter();
      eloquenceFormant.type = 'peaking';
      eloquenceFormant.frequency.value = 2150;
      eloquenceFormant.Q.value = 1.15;
      eloquenceFormant.gain.value = 3.0;

      // 2. Diction, Sibilance & Consonant Articulation (مخارج الحروف اللثوية والصفير والقلقلة: ص، ض، ط، ظ، ث، ش، س)
      const eloquenceDiction = offlineCtx.createBiquadFilter();
      eloquenceDiction.type = 'peaking';
      eloquenceDiction.frequency.value = 5000;
      eloquenceDiction.Q.value = 1.35;
      eloquenceDiction.gain.value = 4.2;

      // 3. Resonant Vocal Body & Eloquent Warmth (رنين الصوت الفصيح ودفء الأداء الإذاعي)
      const eloquenceWarmth = offlineCtx.createBiquadFilter();
      eloquenceWarmth.type = 'peaking';
      eloquenceWarmth.frequency.value = 480;
      eloquenceWarmth.Q.value = 0.95;
      eloquenceWarmth.gain.value = 1.8;

      // 4. Syllabic Micro-Dynamic Leveler (تنعيم وموازنة حركات الإعراب والتنوين)
      const eloquenceCompressor = offlineCtx.createDynamicsCompressor();
      eloquenceCompressor.threshold.value = -19;
      eloquenceCompressor.knee.value = 6;
      eloquenceCompressor.ratio.value = 2.8;
      eloquenceCompressor.attack.value = 0.006;
      eloquenceCompressor.release.value = 0.12;

      lastVoiceNode.connect(eloquenceWarmth);
      eloquenceWarmth.connect(eloquenceFormant);
      eloquenceFormant.connect(eloquenceDiction);
      eloquenceDiction.connect(eloquenceCompressor);
      lastVoiceNode = eloquenceCompressor;
    }

    lastVoiceNode.connect(voiceGain);

    // Optional Studio Reverb (Convolver impulse connected dynamically to speech rate)
    if (params.effects?.reverb) {
      try {
        const reverbDuration = Math.max(0.35, 0.70 / Math.max(0.5, speed));
        const decay = 2.9 * Math.max(0.8, speed);
        const revLen = Math.floor(sampleRate * reverbDuration);
        const revBuffer = offlineCtx.createBuffer(2, revLen, sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const revData = revBuffer.getChannelData(ch);
          let sd = (0x9e3779b9 + ch * 7919) >>> 0; // بذرة ثابتة: الصدى نفسه في كل توليد
          for (let i = 0; i < revLen; i++) {
            const t = i / sampleRate;
            sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0;
            revData[i] = ((sd / 4294967296) * 2 - 1) * Math.exp(-t * decay);
          }
        }
        const convolver = offlineCtx.createConvolver();
        convolver.buffer = revBuffer;

        const reverbWet = offlineCtx.createGain();
        reverbWet.gain.value = 0.20; // warm studio reflection level

        lastVoiceNode.connect(convolver);
        convolver.connect(reverbWet);
        reverbWet.connect(voiceGain);
      } catch (revErr) {
        console.warn('Reverb impulse error:', revErr);
      }
    }

    voiceGain.connect(masterOutGain);
    voiceSource.start(0);

    // STEP 4: Cloud Audio Library Integration with Dynamic 85% Ducking (15% during speech, swells during pauses)
    if (activeBgMusic !== 'none') {
      onProgressStep?.('سحب الموسيقى السحابية وتفعيل خفض الصوت الذكي 85%...', 4);
      try {
        const musicBuffer = await cloudAudioLibrary.fetchCloudAudioBuffer(
          activeBgMusic as any,
          finalDuration,
          sampleRate
        );

        const musicSource = offlineCtx.createBufferSource();
        musicSource.buffer = musicBuffer;
        musicSource.loop = true;

        const musicGain = offlineCtx.createGain();

        // Dynamic 85% Ducking Curve Calculation:
        // Analyzes speech volume in 50ms windows. When voice is active, duck music to 15% (0.15).
        // During silences and sentence pauses, music gently swells to normal (~0.75).
        const voiceChannel = rawVoiceBuffer.getChannelData(0);
        const windowSize = Math.floor(sampleRate * 0.05);
        const totalWindows = Math.max(10, Math.ceil(finalDuration / 0.05));
        const gainCurve = new Float32Array(totalWindows);
        const speechThreshold = 0.012; // احتياط إن تعذّر تحليل الإطارات
        let duckSegs: { s: number; e: number }[] = [];
        try { if (dryFr) duckSegs = speechSegments(dryFr.rms, dryFr.hop); } catch { duckSegs = []; }
        let segPtr = 0;
        const speakingAt = (t0: number, t1: number): boolean => { while (segPtr < duckSegs.length && duckSegs[segPtr].e < t0) segPtr++; return segPtr < duckSegs.length && duckSegs[segPtr].s < t1; };
        let smoothedGain = 0.50; // smooth intro

        for (let w = 0; w < totalWindows; w++) {
          const currentTime = w * 0.05;
          const rawTime = currentTime * voicePlaybackRate;
          const startSample = Math.floor(rawTime * sampleRate);
          const endSample = Math.min(startSample + windowSize, voiceChannel.length);

          let rms = 0;
          if (startSample < voiceChannel.length) {
            let sumSq = 0;
            let count = 0;
            for (let s = startSample; s < endSample; s += 2) {
              sumSq += voiceChannel[s] * voiceChannel[s];
              count++;
            }
            rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
          }

          let targetGain = 0.70;
          if (currentTime <= voiceDuration) {
            if (duckSegs.length ? speakingAt(currentTime, currentTime + 0.05) : rms > speechThreshold) {
              // 85% Ducking: music at 15% (0.15) level during speech (الطبيعة كخلفية: خفض لطيف 0.45)
              targetGain = isNatureId(activeBgMusic) ? 0.45 : 0.15;
            } else {
              // Pause or silence between sentences: rise to 0.70
              targetGain = 0.70;
            }
          } else {
            // Outro after speech: gentle swell then fade to zero
            const outroRemain = Math.max(0, finalDuration - currentTime);
            const fadeOut = Math.min(1, outroRemain / 0.7);
            targetGain = 0.65 * fadeOut;
          }

          // Smooth attack (fast duck: alpha = 0.45) vs smooth release (gentle swell: alpha = 0.15)
          const alpha = targetGain < smoothedGain ? 0.45 : 0.15;
          smoothedGain = smoothedGain + alpha * (targetGain - smoothedGain);
          gainCurve[w] = Math.max(0.0, Math.min(1.0, smoothedGain));
        }

        musicGain.gain.setValueCurveAtTime(gainCurve, 0, finalDuration);

        musicSource.connect(musicGain);
        musicGain.connect(masterOutGain);
        musicSource.start(0);
      } catch (err) {
        console.warn('Cloud audio mixing fallback:', err);
      }
    }

    // طبقة طبيعة اختيارية (مطر/أمواج/...) فوق الموسيقى بمستوى ثابت
    {
      const nat = loadNature();
      if (nat.id !== 'none' && isNatureId(nat.id)) {
        try {
          const nb = await cloudAudioLibrary.fetchCloudAudioBuffer(nat.id as any, finalDuration, sampleRate);
          const ns = offlineCtx.createBufferSource();
          ns.buffer = nb;
          ns.loop = true;
          const ng = offlineCtx.createGain();
          ng.gain.value = nat.vol;
          ns.connect(ng);
          ng.connect(masterOutGain);
          ns.start(0);
        } catch (err) {
          console.warn('Nature layer fallback:', err);
        }
      }
    }

    // Generate Subtitles & TXT early for precise timestamp alignment
    const srtContent = this.generateSrt(cleanSpokenText || text, voiceDuration);
    const txtContent = cleanSpokenText || text;

    // STEP 5: Smart Auto-SFX Contextual Sound Effects Injection & Layering
    const mergedSfxLog: {
      id: string;
      title: string;
      emoji: string;
      moodCategory: string;
      exactSeconds: number;
      formattedTime: string;
      volume: number;
    }[] = [];

    if (params.enableAutoSfx !== false) {
      onProgressStep?.('تحليل المشاهد العاطفية ودمج طبقات المؤثرات الصوتية في الصوت النهائي...', 4);
      try {
        const detectedCues = await sfxContextEngine.detectCuesWithAI(
          cleanSpokenText || text,
          srtContent,
          voiceDuration
        );

        const mapT = speechMapper(dryFr, voiceDuration);
        for (const cue of detectedCues) {
          if (params.disabledSfxMoods && params.disabledSfxMoods.includes(cue.moodCategory)) {
            continue;
          }

          const sfxBuf = sfxContextEngine.generateSfxAudioBuffer(
            cue.type,
            offlineCtx,
            sampleRate,
            cue.candidateSoundIndex
          );
          const sfxSource = offlineCtx.createBufferSource();
          sfxSource.buffer = sfxBuf;

          const sfxGain = offlineCtx.createGain();
          const targetVol = cue.volume ?? 0.24; // subtle studio ambience level (20-28%)
          const finalAppliedVol = Math.min(0.9, targetVol * (params.sfxVolumeScale ?? 1));
          sfxGain.gain.value = finalAppliedVol;

          const cueTime = cue.realTime && cue.timeOffsetSeconds != null ? cue.timeOffsetSeconds : mapT(cue.timeOffsetSeconds ?? (cue.timeOffsetRatio * voiceDuration));
          const maxSfxStart = Math.max(0.05, finalDuration - 2.6);
          const startTime = Math.max(0.05, Math.min(maxSfxStart, cueTime));

          sfxSource.connect(sfxGain);
          sfxGain.connect(masterOutGain);
          sfxSource.start(startTime);

          const mins = Math.floor(startTime / 60);
          const secs = (startTime % 60).toFixed(2).padStart(5, '0');
          const formattedTime = `${String(mins).padStart(2, '0')}:${secs}`;

          mergedSfxLog.push({
            id: cue.id,
            title: cue.title,
            emoji: cue.emoji,
            moodCategory: cue.moodCategory,
            exactSeconds: Number(startTime.toFixed(2)),
            formattedTime,
            volume: finalAppliedVol
          });
        }
      } catch (sfxErr) {
        console.warn('Auto-SFX injection notice:', sfxErr);
      }
    }

    // Render Master Audio (Voice + Music Ducking + Merged SFX Layers)
    onProgressStep?.('تصيير ودمج جميع الطبقات الصوتية والمؤثرات في ملف Master موحد...', 5);
    const masteredBuffer = await offlineCtx.startRendering();
    peakLimit(masteredBuffer, 0.891); // سقف الذروة -1 dBFS موضعياً (لا خفض للملف كله)
    const wavBlob = audioBufferToWavBlob(masteredBuffer);
    const audioBlobUrl = makeUrl(wavBlob);
    if (dryFr) registerDryFrames(audioBlobUrl, dryFr);

    // Confirmation console log
    if (mergedSfxLog.length > 0) {
      console.log('\n========================================================');
      console.log(`🔊 [SFX Master Audio Merged] تم دمج ${mergedSfxLog.length} مؤثر صوتي بنجاح في الإخراج الصوتي النهائي:`);
      mergedSfxLog.forEach((item, idx) => {
        console.log(`  ${idx + 1}. [${item.formattedTime}] ${item.emoji} ${item.title} (الحالة: ${item.moodCategory} | الموضع: ${item.exactSeconds}s | الحجم: ${Math.round(item.volume * 100)}%)`);
      });
      console.log('========================================================\n');
    } else {
      console.log('ℹ️ [SFX Master Audio] تم تصيير الصوت الرئيسي بدون مؤثرات إضافية.');
    }

    // Build MP3
    const mp3Blob = new Blob([await wavBlob.arrayBuffer()], { type: 'audio/wav' }); // البايتات WAV فعلاً
    const mp3BlobUrl = makeUrl(mp3Blob);

    // Generate waveform peaks
    const waveformPoints = this.extractWaveformPeaks(masteredBuffer, 80);

    return {
      audioBlobUrl,
      mp3BlobUrl,
      duration: masteredBuffer.duration, // المدة الفعلية بعد الذيل (كانت voiceDuration فيتجمد آخر الفيديو)
      waveformPoints,
      srtContent,
      srtSynthetic: true,
      txtContent,
      detectedDialect: activeDialect,
      chunkCount: chunks.length,
      engineUsed: usedEngines.size === 0 ? undefined : usedEngines.size > 1 ? 'mixed' : usedEngines.has('edge') ? 'edge' : 'gemini'
    };
  }

  /**
   * 10. Live Microphone Audio Transcriber (Speech-to-Text via Gemini)
   * Converts recorded audio blob to 100% literal verbatim text.
   */
  async transcribeAudioBlob(audioBlob: Blob): Promise<string> {
    const arrayBuffer = await audioBlob.arrayBuffer();
    const uint8 = new Uint8Array(arrayBuffer);
    let binary = '';
    const len = uint8.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(uint8[i]);
    }
    const base64Data = btoa(binary);

    const ai = this.getAIClient();
    const mimeType = audioBlob.type ? audioBlob.type.split(';')[0] : 'audio/webm';
    const prompt = 'Transcribe all spoken words in this audio recording accurately and completely in the original spoken language. Output ONLY the literal verbatim speech, without any commentary, translation, or markdown headers.';

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: [
        {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || 'audio/webm',
                data: base64Data
              }
            },
            { text: prompt }
          ]
        }
      ]
    });

    return (response.text || '').trim();
  }
}

export const androidVoiceEngine = new AndroidVoiceEngineService();
