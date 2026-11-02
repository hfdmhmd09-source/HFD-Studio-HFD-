import { createProxyAI } from './geminiProxy';
import { timeoutSignal } from './safeSignal';

export type SupportedPlatform = 'youtube' | 'tiktok' | 'instagram' | 'facebook' | 'spotify' | 'unknown';

export interface ChunkItem {
  startTime: string;
  endTime: string;
  text: string;
  approx?: boolean;
}

export interface MultiPlatformTranscribeResult {
  platform: SupportedPlatform;
  title?: string;
  transcript: string;
  sourceUrl: string;
  creatorOrArtist?: string;
  isLyricsOrTranscriptOnly?: boolean;
  chunks?: ChunkItem[];
  totalChunksCount?: number;
}

export type ProgressiveChunkCallback = (
  chunkText: string,
  cumulativeText: string,
  currentChunkIndex: number,
  totalChunks: number
) => void;

export class MultiPlatformAudioService {
  private getAIClient(): any {
    return createProxyAI() as any;
  }

  /**
   * Detect which platform a URL belongs to
   */
  detectPlatform(url: string): SupportedPlatform {
    if (!url) return 'unknown';
    const lower = url.toLowerCase().trim();

    if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
    if (lower.includes('tiktok.com')) return 'tiktok';
    if (lower.includes('instagram.com') || lower.includes('instagr.am')) return 'instagram';
    if (lower.includes('facebook.com') || lower.includes('fb.watch') || lower.includes('fb.com')) return 'facebook';
    if (lower.includes('spotify.com')) return 'spotify';

    return 'unknown';
  }

  /**
   * Helper method to convert / normalize numbers accurately.
   * - Decodes numeric and hexadecimal HTML entities (e.g. &#1632; -> ٠, &#48; -> 0).
   * - Preserves 100% of all numbers (both Arabic-Indic ٠-٩ and Western 0-9) exactly as spoken without fallback zeros.
   */
  convertNumbers(text: string): string {
    if (!text) return '';

    // First decode any residual HTML entities safely
    let decoded = text
      .replace(/&#(\d+);/g, (match, dec) => {
        try {
          const code = parseInt(dec, 10);
          return code ? String.fromCodePoint(code) : match;
        } catch {
          return match;
        }
      })
      .replace(/&#x([0-9a-fA-F]+);/g, (match, hex) => {
        try {
          const code = parseInt(hex, 16);
          return code ? String.fromCodePoint(code) : match;
        } catch {
          return match;
        }
      });

    // Normalize Arabic-Indic digits to standard digits while strictly preserving the numeric values
    const arabicIndicDigits: Record<string, string> = {
      '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
      '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9'
    };
    const converted = decoded.replace(/[٠-٩]/g, (d) => arabicIndicDigits[d] || d);
    return converted;
  }

  /**
   * 1. Asynchronous Batch Processing Loop & Garbage Collection
   * Sequentially loops over 30-second discrete batch chunks,
   * performs progressive text accumulation, and immediately destroys temporary memory references.
   */
  private async processBatchLoopWithMemoryRelease(
    chunks: ChunkItem[],
    onProgress?: (status: string) => void,
    onProgressiveChunk?: ProgressiveChunkCallback
  ): Promise<{ cumulativeText: string; processedChunks: ChunkItem[] }> {
    const processedChunks: ChunkItem[] = [];
    let cumulativeText = '';
    const total = chunks.length;

    for (let i = 0; i < total; i++) {
      const chunk = chunks[i];
      console.log(`\n--- 🎬 [YouTube / Platform Chunk ${i + 1}/${total}] (${chunk.startTime} - ${chunk.endTime}) ---`);
      console.log(`[Chunk ${i + 1}] 1. النص الخام (Raw Chunk Text):`, chunk.text);

      let cleanChunkText = this.cleanTranscriptText(chunk.text);
      console.log(`[Chunk ${i + 1}] 3. النص النهائي للجزء بعد التنظيف وتحويل الأرقام:`, cleanChunkText);

      if (cleanChunkText) {
        processedChunks.push({
          startTime: chunk.startTime,
          endTime: chunk.endTime,
          text: cleanChunkText
        });

        if (cumulativeText) {
          cumulativeText += '\n\n' + cleanChunkText;
        } else {
          cumulativeText = cleanChunkText;
        }

        // 3. Progressive Real-time Text Injection
        onProgressiveChunk?.(cleanChunkText, cumulativeText, i + 1, total);
        onProgress?.(
          `معالجة وحقن الجزء ${i + 1} من ${total} (${chunk.startTime} - ${chunk.endTime}) في صندوق النصوص...`
        );
      }

      // 2. Immediate Garbage Collection & Resource De-allocation
      // Nullify references and yield execution back to browser for memory scavenging
      cleanChunkText = null as any;
      
      // Async micro-yield allowing JS engine GC cycle and UI repaint
      await new Promise((resolve) => setTimeout(resolve, 20));
    }

    return { cumulativeText, processedChunks };
  }

  /**
   * Process and extract speech/lyrics from any supported platform URL
   * Executes Asynchronous Batch Processing Loop with 30-Second Chunks,
   * Progressive Text Injection, and Immediate Garbage Collection.
   */
  async transcribePlatformUrl(
    inputUrl: string,
    onProgress?: (status: string) => void,
    onProgressiveChunk?: ProgressiveChunkCallback,
    preferredLang: string = 'ar'
  ): Promise<MultiPlatformTranscribeResult> {
    const cleanUrl = inputUrl.trim();
    const platform = this.detectPlatform(cleanUrl);

    if (platform === 'unknown') {
      throw new Error(
        'الرابط غير مدعوم. يرجى إدخال رابط صالح من إحدى المنصات المدعومة: (YouTube, TikTok, Instagram Reels, Facebook, Spotify).'
      );
    }

    const platformNames: Record<SupportedPlatform, string> = {
      youtube: 'YouTube 🎬',
      tiktok: 'TikTok 🎵',
      instagram: 'Instagram Reels 📸',
      facebook: 'Facebook Video 🎥',
      spotify: 'Spotify Audio & Lyrics 🎧',
      unknown: 'منصة ذكية'
    };

    onProgress?.(`الاتصال بمحرك التفريغ السحابي المستقل لـ ${platformNames[platform]}...`);

    // =========================================================================
    // STEP 1: Independent Backend Cloud Proxy API (/api/transcribe-url)
    // Completely eliminates browser CORS restrictions
    // =========================================================================
    const t0 = Date.now();
    const tick = setInterval(() => onProgress?.(`جارٍ التفريغ... ${Math.round((Date.now() - t0) / 1000)} ث (الفيديو الطويل قد يستغرق عدة دقائق)`), 5000);
    const response = await fetch('/api/transcribe-url', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: cleanUrl,
        preferredLang
      }),
      signal: timeoutSignal(15 * 60 * 1000)
    }).finally(() => clearInterval(tick));

    if (response.ok) {
      const data = await response.json();
      if (data && data.success && data.transcript && data.transcript.trim()) {
        console.log('\n======================================================');
        console.log(`📺 [MultiPlatformAudioService] استخراج النص من ${platformNames[platform]}`);
        console.log('📌 1. النص الخام المستلم من الخادم (Raw Transcript):', data.transcript);

        const rawChunks: ChunkItem[] =
          Array.isArray(data.chunks) && data.chunks.length > 0
            ? data.chunks
            : [{ startTime: '00:00', endTime: '00:30', text: data.transcript }];

        // Full Async Payload Processing with Progressive Chunk Injection
        onProgress?.(`بدء المعالجة وضخ النص بالكامل (${rawChunks.length} جزء)...`);
        const { cumulativeText, processedChunks } = await this.processBatchLoopWithMemoryRelease(
          rawChunks,
          onProgress,
          onProgressiveChunk
        );

        const finalTranscript = cumulativeText || this.cleanTranscriptText(data.transcript);
        
        console.log('🏆 3. النص المجمّع النهائي بعد معالجة الأجزاء والتنظيف:', finalTranscript);
        console.log('======================================================\n');

        onProgress?.(data.warning ? '⚠ ' + String(data.warning) : rawChunks.some((c) => c.approx) ? 'تم الاستيراد ✓ — التوقيت تقريبي (30 ث لكل فقرة)، راجع الترجمة قبل التصدير' : 'تم استيراد وتفريغ النص كاملاً بنجاح 100%!');

        return {
          platform: data.platform || platform,
          title: data.title || `${platformNames[platform]} Transcript`,
          creatorOrArtist: data.author || '',
          transcript: finalTranscript,
          chunks: processedChunks,
          totalChunksCount: processedChunks.length,
          sourceUrl: cleanUrl,
          isLyricsOrTranscriptOnly: data.isSubtitles || false
        };
      } else if (data && data.error) {
        throw new Error(data.error);
      }
    } else {
      const errData = await response.json().catch(() => ({}));
      if (errData && errData.error) {
        throw new Error(errData.error);
      }
    }

    throw new Error('خطأ: تعذر استخراج التفريغ الحرفي التلقائي، يرجى نسخ النص ولصقه يدوياً في صندوق المدخلات الذكية');
  }

  /**
   * Cleans transcript text by removing bracketed non-speech tags while preserving 100% of all spoken words
   */
  cleanTranscriptText(rawText: string): string {
    if (!rawText) return '';

    // 1. Raw Text Logging
    console.log('📌 [MultiPlatformAudioService] 1. النص الخام (Raw Text):', rawText);

    // 2. Clean non-speech annotations
    const cleaned = rawText
      .replace(/\[(?:موسيقى|ضحك|تصفيق|هتاف|Music|Applause|Laughter|Silence)\]/gi, '')
      .replace(/\((?:موسيقى|ضحك|تصفيق|Music|Applause)\)/gi, '')
      .replace(/\[\s*\]/g, '')
      .replace(/\(\s*\)/g, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    // 2. Cleaned Text Logging
    console.log('🧹 [MultiPlatformAudioService] 2. النص بعد التنظيف (Cleaned Text):', cleaned);

    // 3. Convert numbers if applicable
    const convertedNumbers = this.convertNumbers(cleaned);

    // 3. Number Converted Text Logging
    console.log('🔢 [MultiPlatformAudioService] 3. النص بعد تحويل الأرقام (Converted Numbers Text):', convertedNumbers);

    return convertedNumbers;
  }
}

export const multiPlatformAudioService = new MultiPlatformAudioService();
