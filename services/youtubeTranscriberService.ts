import { multiPlatformAudioService } from "./multiPlatformAudioService";

export interface YouTubeTranscribeResult {
  videoId: string;
  title?: string;
  transcript: string;
  language?: string;
  durationFormatted?: string;
}

// دالة مطورة لتنظيف النصوص ومنع التكرار وحذف الخلط اللغوي الناتج عن الصوت الأصلي والخلفي
export function cleanUniversalTranscript(rawText: string): string {
  if (!rawText) return "";
  const words = rawText.replace(/\s+/g, " ").trim().split(" ");

  // لا تُحذف الكلمات الأجنبية (أسماء علامات واختصارات مثل YouTube وiPhone شائعة في العربية).
  // 1) أكثر من تكرارين متتاليين لنفس الكلمة = تلعثم في التفريغ الآلي؛ يبقى تكراران (التوكيد المشروع «لا لا»)
  const out: string[] = [];
  let run = 1;
  for (let i = 0; i < words.length; i++) {
    if (i > 0 && words[i].toLowerCase() === words[i - 1].toLowerCase()) {
      run++;
      if (run > 2) continue;
    } else run = 1;
    out.push(words[i]);
  }

  // 2) حلقة عبارة (4–12 كلمة) تتكرر 3 مرات متتالية فأكثر = هلوسة تفريغ؛ تُحذف التكرارات وتبقى مرة
  const res: string[] = [];
  let i = 0;
  while (i < out.length) {
    let skipped = false;
    for (let len = 12; len >= 4 && !skipped; len--) {
      if (i + 3 * len > out.length) continue;
      const a = out.slice(i, i + len).join(" ").toLowerCase();
      const b = out.slice(i + len, i + 2 * len).join(" ").toLowerCase();
      const c = out.slice(i + 2 * len, i + 3 * len).join(" ").toLowerCase();
      if (a === b && b === c) { i += len * 2; skipped = true; }
    }
    if (!skipped) { res.push(out[i]); i++; }
  }
  return res.join(" ").trim();
}

export class YouTubeTranscriberService {
  /**
   * Extracts clean 11-character YouTube video ID from various URL formats
   */
  extractVideoId(urlOrId: string): string | null {
    if (!urlOrId) return null;
    const clean = urlOrId.trim();

    if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) {
      return clean;
    }

    const patterns = [
      /(?:youtu\.be\/|v\/|u\/\w\/|embed\/|shorts\/)([\w-]{11})/,
      /[?&]v=([\w-]{11})/,
      /youtube\.com\/live\/([\w-]{11})/,
      /youtube\.com\/shorts\/([\w-]{11})/
    ];

    for (const pattern of patterns) {
      const match = clean.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    return null;
  }

  /**
   * Fetches and transcribes speech from YouTube video URL directly via Cloud Subtitles Engine
   */
  async transcribeYouTubeUrl(
    youtubeUrl: string,
    onProgress?: (status: string) => void
  ): Promise<YouTubeTranscribeResult> {
    const videoId = this.extractVideoId(youtubeUrl);
    if (!videoId) {
      throw new Error('رابط يوتيوب غير صالح. يرجى التأكد من كتابة رابط فيديو صحيح (مثل: https://youtu.be/... أو https://www.youtube.com/watch?v=...)');
    }

    const res = await multiPlatformAudioService.transcribePlatformUrl(youtubeUrl, onProgress);
    return {
      videoId,
      title: res.title,
      transcript: cleanUniversalTranscript(res.transcript)
    };
  }
}

export const youtubeTranscriberService = new YouTubeTranscriberService();
