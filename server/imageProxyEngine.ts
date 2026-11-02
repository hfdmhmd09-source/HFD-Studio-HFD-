// ============================================================================
// HFD Studio - Reverse Image Proxy Engine (المطور الموحد v10)
// نظام السيرفر الموحد: الفرز الزمني الديناميكي العابر للمنظومة والترجمة الحسية الشاملة
// متوافق ومربوط بنسبة 100% مع محرك العميل لتفادي التكرار والاختناق
// حماية كاملة ضد الحظر التلقائي والأوصاف الاحتياطية الثابتة
// ============================================================================

import { getKey } from './userKeys';
import { GoogleGenAI } from '@google/genai';
import { gatedAI } from './geminiGate';
import { TEXT_MODEL_CHAIN } from '../services/models';
import { getDynamicSceneInterval } from '../services/storyboardTimingService';
import { matchStem } from '../services/arabicMatch';
import { faithGuard } from '../services/faithGuard';

export interface ProxySceneItem {
  id: string;
  sentenceText: string;
  imageUrl: string;
  sceneIndex: number;
}

export interface StoryboardSceneDef {
  sceneIndex: number;
  timeRange: string;
  startSec: number;
  endSec: number;
  sentenceText: string;
  cinematicPrompt: string;
  visualTheme: string;
  mainVisualElement?: string;
  isFallback?: boolean;
}

export interface StoryboardSceneItem extends ProxySceneItem {
  timeRange?: string;
  startSec?: number;
  endSec?: number;
  cinematicPrompt?: string;
  visualTheme?: string;
  mainVisualElement?: string;
}

export interface StoryboardDecomposeResult {
  scenes: StoryboardSceneDef[];
  isFallbackContext: boolean;
  topicSummary?: string;
  visualMood?: string;
}

function formatTimestampRange(startSec: number, endSec: number): string {
  const pad = (n: number) => Math.floor(n).toString().padStart(2, '0');
  const startMin = Math.floor(startSec / 60);
  const startRem = Math.floor(startSec % 60);
  const endMin = Math.floor(endSec / 60);
  const endRem = Math.floor(endSec % 60);
  return `${pad(startMin)}:${pad(startRem)} - ${pad(endMin)}:${pad(endRem)}`;
}

function stripArabicDiacritics(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();
}

function getCleanSpeechWords(text: string): string[] {
  if (!text) return [];
  let cleaned = text
    .replace(/\[[\s\S]*?\]/g, ' ')
    .replace(/\([\s\S]*?\)/g, ' ')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[.,/#!$%\^&\*;:{}=\-_`~()؟،؛!?:«»"'\[\]…—]/g, ' ');
  return cleaned.split(/\s+/).map((w) => w.trim()).filter(Boolean);
}

const REQUIRED_PROMPT_SUFFIX = 'historical cinematic, highly detailed photorealistic masterpiece, dramatic theatrical lighting, volumetric atmosphere, vertical studio composition, 8k resolution, award-winning photography, no text, no watermark, no logos, no modern objects';
const STRICT_NEGATIVE_PARAM = 'no faces, no people, no women, no girls, no portrait, no humans, no modern digital artifacts, no modern clothes, no text, no watermark, no logos, deformed, blurry, low quality';

function sanitizeEnglishPrompt(prompt: string): string {
  let clean = prompt
    .replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g, ' ')
    .replace(/[`"*_#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip any accidental negative phrases if returned by LLM
  clean = clean.replace(/^(cinematic|photo|image|prompt|scene\s*\d*)\s*:\s*/i, '');
  
  if (!clean || clean.length < 10) {
    clean = "an ancient golden lantern burning softly inside a sacred stone sanctuary, warm light rays piercing through morning dust particles";
  }

  // Remove existing redundant suffix if already present
  clean = faithGuard(clean);
  const lower = clean.toLowerCase();
  if (!lower.includes('no text') && !lower.includes('no watermark')) {
    return `${clean}, ${REQUIRED_PROMPT_SUFFIX}`;
  }
  return clean;
}

function generateNonce(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {}
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}-${Math.floor(Math.random() * 1000000)}`;
}

function parseSrtToTimedEntries(srt?: string | null): { start: number; end: number; text: string }[] {
  if (!srt || typeof srt !== 'string' || !srt.trim()) return [];
  const entries: { start: number; end: number; text: string }[] = [];
  const blocks = srt.trim().split(/\n\s*\n/);

  // يقبل HH:MM:SS,mmm و MM:SS,mmm؛ والكسر بحسب عدد خاناته (1.5 ثانية لا 1.005)
  const parseTc = (tc: string): number => {
    const m = String(tc || '').trim().match(/^(?:(\d+):)?(\d+):(\d+)(?:[,.](\d+))?/);
    if (!m) return 0;
    const frac = m[4] ? parseInt(m[4].padEnd(3, '0').slice(0, 3), 10) / 1000 : 0;
    return (parseInt(m[1] || '0', 10)) * 3600 + parseInt(m[2], 10) * 60 + parseInt(m[3], 10) + frac;
  };

  for (const block of blocks) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;

    const timeLine = lines.find((l) => l.includes('-->'));
    if (!timeLine) continue;

    const parts = timeLine.split('-->').map((s) => s.trim());
    if (parts.length < 2) continue;

    const start = parseTc(parts[0]);
    const end = parseTc(parts[1]);

    // نحذف رقم التسلسل فقط (ما قبل سطر التوقيت)، فلا يضيع نص رقمي مثل «2024»
    const textLines = lines.slice(lines.indexOf(timeLine) + 1).filter((l) => !l.includes('-->'));
    const text = textLines.join(' ').trim();
    if (text && end >= start) {
      entries.push({ start, end, text });
    }
  }

  return entries;
}

export class ImageProxyEngine {
  private geminiRateLimitCooldown: number = 0;

  private getAIClient(): GoogleGenAI | null {
    try {
      const apiKey = getKey('gemini');
      if (!apiKey) return null;
      return gatedAI(apiKey) as unknown as GoogleGenAI;
    } catch {
      return null;
    }
  }

  /**
   * Robust multi-tier Gemini caller with 5 sequential defense lines:
   * 1. 'gemini-3.8-flash' (Primary)
   * 2. 'gemini-3.7-flash'
   * 3. 'gemini-3.6-flash'
   * 4. 'gemini-3.5-flash'
   * 5. 'gemini-3.5-flash-lite' (Lightweight backup)
   */
  async callGeminiWithRetry(prompt: string, attemptCount: number = 5): Promise<string | null> {
    const delays = [1500, 3000, 6000, 10000, 15000];
    const models = TEXT_MODEL_CHAIN;
    const maxAttempts = Math.min(attemptCount, models.length);

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const ai = this.getAIClient();
      if (!ai) return null;

      const modelToUse = models[attempt] || 'gemini-3.8-flash';
      try {
        console.log(`[Gemini Storyboard] Defense line ${attempt + 1}/${maxAttempts} using ${modelToUse}...`);
        const response = await ai.models.generateContent({
          model: modelToUse,
          contents: prompt,
          config: {
            responseMimeType: 'application/json'
          }
        });
        const text = response.text?.trim();
        if (text && text.length > 10) {
          return text;
        }
      } catch (err: any) {
        const errMsg = err?.message || String(err);
        console.warn(`[Gemini Storyboard Defense Line ${attempt + 1} Notice (${modelToUse})]:`, errMsg);
        if (attempt < maxAttempts - 1) {
          const waitMs = delays[attempt] || 2000;
          console.log(`[Gemini Storyboard] Switching to next fallback model in ${waitMs / 1000}s...`);
          await new Promise((r) => setTimeout(r, waitMs));
        }
      }
    }
    return null;
  }

  /**
   * المترجم البصري الحسي السيرفري لمنع العشوائية تماماً ومطابقة محتوى العميل
   */
  translateArabicMetaphors(text: string, overallTopicHint?: string): string {
    const clean = stripArabicDiacritics(text);

    // 1. العلم والتعلم والمدرسة والتدريس
    if (matchStem(clean, 'علم') || matchStem(clean, 'تعلم') || matchStem(clean, 'مدرسه') || matchStem(clean, 'تلميذ') || matchStem(clean, 'استاذ') || matchStem(clean, 'درس') || matchStem(clean, 'تعليم') || matchStem(clean, 'جامعه')) {
      return 'an ancient majestic house of wisdom, large stone library hall with infinite bookshelves, open scrolls on massive wooden tables, atmospheric light casting soft rays';
    }

    // 2. القيم والروحانيات والحديث والقرآن
    if (matchStem(clean, 'صداقه') || matchStem(clean, 'حق') || matchStem(clean, 'صدق') || matchStem(clean, 'امانه') || matchStem(clean, 'قران') || matchStem(clean, 'حديث') || matchStem(clean, 'نبي')) {
      return 'a serene spiritual sanctuary interior with intricate geometric stone carvings on the walls, a beautiful antique open book rest made of dark carved wood, majestic warm morning light flooding through arches';
    }

    // 3. العدل والقضاء والميزان
    if (matchStem(clean, 'عدل') || matchStem(clean, 'حكم') || matchStem(clean, 'قضاء') || matchStem(clean, 'ميزان')) {
      return 'a grand historical courthouse interior with monumental stone pillars, an ancient highly detailed brass scale of justice balancing perfectly under an overhead volumetric dramatic beam of light';
    }

    // 4. الشجاعة والمعارك والفروسية والدفاع
    if (matchStem(clean, 'جهاد') || matchStem(clean, 'معركه') || matchStem(clean, 'سيف') || matchStem(clean, 'خيل') || matchStem(clean, 'شجاعه') || matchStem(clean, 'فرسان')) {
      return 'a cinematic powerful shot of an ancient ornate metallic shield and a noble sword leaning against an old stone fortress wall, battlefield dust catching sunset light lines in the background';
    }

    // 5. المخطوطات والورق والخط العربي
    if (matchStem(clean, 'مخطوط') || matchStem(clean, 'كتب') || matchStem(clean, 'قلم') || matchStem(clean, 'حبر') || matchStem(clean, 'ورق') || matchStem(clean, 'مكتبه')) {
      return 'close-up shot of an ancient handmade inkwell, a raw reed pen resting on weathered historical organic paper sheets covered in exquisite traditional geometric scripts';
    }

    // 6. الحكمة والصبر والزمن والفلك
    if (matchStem(clean, 'صبر') || matchStem(clean, 'حكمه') || matchStem(clean, 'زمان') || matchStem(clean, 'عمر') || matchStem(clean, 'فلك')) {
      return 'an antique highly detailed celestial astrolabe instrument made of brass resting on an old wooden desk inside an astronomer observatory at midnight, starlight shining through open dome';
    }

    // 7. التقنية والذكاء والشبكات
    if (matchStem(clean, 'ذكاء') || matchStem(clean, 'اصطناعي') || matchStem(clean, 'بيانات') || matchStem(clean, 'حاسوب') || matchStem(clean, 'رقمي') || matchStem(clean, 'خوارزم') || matchStem(clean, 'شريحة')) {
      return 'a server matrix network room, glowing deep cyan and violet optical lines, high-speed data flow visualization inside a secure abstract clean environment';
    }

    // 8. الأبواب الموصدة والأسرار
    if (
      matchStem(clean, 'موصد') ||
      matchStem(clean, 'مغلق') ||
      matchStem(clean, 'خلف الباب') ||
      (matchStem(clean, 'باب') && (matchStem(clean, 'سر') || matchStem(clean, 'حاجز') || matchStem(clean, 'مظلم') || matchStem(clean, 'قديم')))
    ) {
      return 'mysterious heavy architectural portal door with antique iron fixtures in dark stone hall, moody volumetric rim lighting';
    }

    // 9. انبثاق النور والفتوحات
    if (
      (matchStem(clean, 'دفع') && matchStem(clean, 'باب')) ||
      (matchStem(clean, 'فتح') && matchStem(clean, 'باب')) ||
      (matchStem(clean, 'ضوء') && matchStem(clean, 'يمحو')) ||
      matchStem(clean, 'نور ساطع') ||
      matchStem(clean, 'انبثاق النور') ||
      matchStem(clean, 'شعاع يبدد')
    ) {
      return 'colossal grand architectural door pushed wide open, intensely brilliant divine golden sunlight flooding through dark hallway with dramatic god rays';
    }

    // 10. عقارب الساعة والتروس
    if (matchStem(clean, 'عقارب') || matchStem(clean, 'تروس') || matchStem(clean, 'تدق') || matchStem(clean, 'دقات') || matchStem(clean, 'تكتكه')) {
      return 'extreme macro close-up of intricate antique brass mechanical clockwork gears and ticking clock hands with moody atmospheric lighting';
    }

    // 11. المرايا والانعكاسات
    if (matchStem(clean, 'مراه') || matchStem(clean, 'مرايا') || matchStem(clean, 'انعكاس') || matchStem(clean, 'بلور')) {
      return 'colossal monolithic geometric crystalline mirror standing in sleek minimalist architectural hall, reflecting moody twilight atmosphere with rim lighting';
    }

    // 12. الفضاء والمجرات والكون
    if (matchStem(clean, 'فضاء') || matchStem(clean, 'كواكب') || matchStem(clean, 'نجوم') || matchStem(clean, 'مجره') || matchStem(clean, 'كون')) {
      return 'deep celestial cosmic nebula with glowing star clusters and deep blue atmospheric gradients';
    }

    // 13. البحار والمحيطات والأنهار
    if (matchStem(clean, 'بحر') || matchStem(clean, 'محيط') || matchStem(clean, 'نهر') || matchStem(clean, 'شلال') || matchStem(clean, 'امواج') || matchStem(clean, 'ماء')) {
      return 'crystal clear deep emerald water cascading through majestic natural canyon with glistening morning light';
    }

    // 14. الزراعة والحصاد والسنبلة
    if (
      matchStem(clean, 'زراعه') ||
      matchStem(clean, 'نبات') ||
      matchStem(clean, 'اشجار') ||
      matchStem(clean, 'غابه') ||
      matchStem(clean, 'حقول') ||
      matchStem(clean, 'مزرعه') ||
      matchStem(clean, 'حصاد') ||
      matchStem(clean, 'سنابل') ||
      matchStem(clean, 'حدائق') ||
      matchStem(clean, 'طبيعه') ||
      matchStem(clean, 'ازهار') ||
      matchStem(clean, 'ورود')
    ) {
      return 'breathtaking sun-drenched golden wheat field swaying under a dramatic twilight sky, cinematic lens flare and misty mountain horizon in the distance';
    }

    // 15. الطرق والأسفار والمسارات
    if (
      matchStem(clean, 'طريق') ||
      matchStem(clean, 'درب') ||
      matchStem(clean, 'مسار') ||
      matchStem(clean, 'سفر') ||
      matchStem(clean, 'رحله') ||
      matchStem(clean, 'مفترق') ||
      matchStem(clean, 'محطه') ||
      matchStem(clean, 'ممر') ||
      matchStem(clean, 'افق')
    ) {
      return 'winding scenic architectural road cutting through mist-shrouded monumental mountain passes at dawn, cinematic golden hour lighting with volumetric fog';
    }

    // 16. القلاع والقصور والحضارة القديمة
    if (matchStem(clean, 'قلعه') || matchStem(clean, 'قصر') || matchStem(clean, 'حصن') || matchStem(clean, 'صرح') || matchStem(clean, 'اثار') || matchStem(clean, 'حضاره') || matchStem(clean, 'تراث')) {
      return 'grand monumental ancient stone fortress illuminated by dramatic dusk amber light, colossal monumental archways with moody atmospheric fog';
    }

    // 17. السكينة والهدوء والتأمل
    if (matchStem(clean, 'هدوء') || matchStem(clean, 'صمت') || matchStem(clean, 'سكينه') || matchStem(clean, 'عزله') || matchStem(clean, 'سلام') || matchStem(clean, 'طمانينه') || matchStem(clean, 'تامل')) {
      return 'zen minimalist stone courtyard with still reflecting pool surrounded by bamboo and soft morning ambient mist, cinematic geometric symmetry';
    }

    // 18. الجبال والقمم الشامخة
    if (matchStem(clean, 'جبل') || matchStem(clean, 'قمم') || matchStem(clean, 'مرتفعات') || matchStem(clean, 'صعود') || matchStem(clean, 'قمه')) {
      return 'dramatic jagged alpine mountain peak rising above swirling sea of clouds at golden hour sunrise, sharp cinematic contrast and pristine snowcaps';
    }

    // 19. الصحراء والكثبان الذهبية
    if (matchStem(clean, 'صحراء') || matchStem(clean, 'رمال') || matchStem(clean, 'كثبان') || matchStem(clean, 'واحه') || matchStem(clean, 'بيداء')) {
      return 'sculpted golden sand dunes rippling under dramatic low-angle evening sunlight with deep crisp shadows, cinematic epic desert vista';
    }

    return '';
  }

  /**
   * HFD Studio - Dynamic Semantic Feature Extractor (v12.0)
   * Open, non-restrictive extraction algorithm for rich 8K cinematic prompts from Arabic text
   */
  synthesizeVisualPromptFromArabic(text: string, sceneIndex: number = 1, educationCategory?: string): string {
    const clean = stripArabicDiacritics(text || '');

    // Check pre-defined visual concepts first
    const metaphor = this.translateArabicMetaphors(text);
    if (metaphor) return metaphor;

    // Feature detection across rich multi-dimensional thematic spaces
    const visualElements: string[] = [];

    // Educational category thematic enrichment (Education Mode)
    if (educationCategory === 'hadiths') {
      visualElements.push('sacred historical architectural sanctuary with intricate Islamic geometric carvings, warm amber lantern glow, and noble antique scrolls radiating prophetic reverence');
    } else if (educationCategory === 'morals') {
      visualElements.push('symbolic noble architectural monument with pristine white marble colonnades, radiant dawn rays, and tranquil flowing clear stream embodying timeless moral virtue');
    } else if (educationCategory === 'stories') {
      visualElements.push('epic narrative historical panoramic vista with winding mountain pathways, ancient fortified caravanserai gateway, and dramatic atmospheric twilight horizon');
    } else if (educationCategory === 'wisdom') {
      visualElements.push('classical heritage sanctuary with celestial brass astrolabe, illuminated ancient manuscripts, and contemplative philosophical depth');
    }

    // 1. Natural landscapes, flora, weather, terrain
    if (matchStem(clean, 'طريق') || matchStem(clean, 'ممر') || matchStem(clean, 'درب') || matchStem(clean, 'سفر') || matchStem(clean, 'مسار') || matchStem(clean, 'خطوة')) {
      visualElements.push('winding architectural pathway cutting through breathtaking scenic topography leading toward luminous horizon');
    }
    if (matchStem(clean, 'شجر') || matchStem(clean, 'اشجار') || matchStem(clean, 'غابه') || matchStem(clean, 'اغصان') || matchStem(clean, 'نبات') || matchStem(clean, 'زهر') || matchStem(clean, 'بستان')) {
      visualElements.push('majestic ancient woodland with ancient towering trees and emerald foliage bathed in soft dappled sunlight');
    }
    if (matchStem(clean, 'جبل') || matchStem(clean, 'قمم') || matchStem(clean, 'صخر') || matchStem(clean, 'هضبه') || matchStem(clean, 'وادي') || matchStem(clean, 'مرتفع')) {
      visualElements.push('monumental jagged mountain ridges piercing through ethereal low-hanging cloud banks at alpine altitude');
    }
    if (matchStem(clean, 'بحر') || matchStem(clean, 'محيط') || matchStem(clean, 'ماء') || matchStem(clean, 'نهر') || matchStem(clean, 'شاطئ') || matchStem(clean, 'موج') || matchStem(clean, 'بحيره')) {
      visualElements.push('vast crystal azure waters with gentle rolling waves reflecting sky gradients and distant tranquil coastline');
    }
    if (matchStem(clean, 'صحراء') || matchStem(clean, 'رمل') || matchStem(clean, 'كثيب') || matchStem(clean, 'واحه') || matchStem(clean, 'باديه')) {
      visualElements.push('sculpted golden sand dunes rippling under sweeping horizons with dramatic sharp shadows');
    }
    if (matchStem(clean, 'مطر') || matchStem(clean, 'غيم') || matchStem(clean, 'سحاب') || matchStem(clean, 'عاصفه') || matchStem(clean, 'رعد') || matchStem(clean, 'برق')) {
      visualElements.push('dramatic storm clouds gathering over panoramic landscape with dynamic atmosphere and moisture glistening on ground');
    }

    // 2. Architecture, monuments, interiors, artifacts
    if (matchStem(clean, 'حجر') || matchStem(clean, 'جدار') || matchStem(clean, 'بناء') || matchStem(clean, 'قلعه') || matchStem(clean, 'صرح') || matchStem(clean, 'قصر') || matchStem(clean, 'حصن') || matchStem(clean, 'برج')) {
      visualElements.push('grand historical stone architecture with monumental weathered masonry, towering arches, and majestic ancient foundations');
    }
    if (matchStem(clean, 'باب') || matchStem(clean, 'مدخل') || matchStem(clean, 'بوابه') || matchStem(clean, 'رواق') || matchStem(clean, 'شرفه') || matchStem(clean, 'نافذه')) {
      visualElements.push('magnificent carved wooden gateway with antique bronze fittings opening toward an illuminated courtyard');
    }
    if (matchStem(clean, 'مكتبه') || matchStem(clean, 'كتاب') || matchStem(clean, 'كتب') || matchStem(clean, 'قلم') || matchStem(clean, 'حبر') || matchStem(clean, 'ورق') || matchStem(clean, 'مخطوط')) {
      visualElements.push('scholarly heritage archives with floor-to-ceiling wooden bookshelves, parchment manuscripts, and classic writing instruments');
    }
    if (matchStem(clean, 'ساعه') || matchStem(clean, 'زمان') || matchStem(clean, 'وقت') || matchStem(clean, 'عمر') || matchStem(clean, 'تروس') || matchStem(clean, 'عقارب')) {
      visualElements.push('intricate antique brass horological mechanism with interlocking astronomical gears and timeless vintage precision');
    }

    // 3. Illumination, cosmos, celestial phenomena
    if (matchStem(clean, 'نار') || matchStem(clean, 'لهب') || matchStem(clean, 'شعله') || matchStem(clean, 'ضوء') || matchStem(clean, 'نور') || matchStem(clean, 'مصباح') || matchStem(clean, 'قنديل') || matchStem(clean, 'شمع')) {
      visualElements.push('warm glowing lantern light casting intimate amber illumination and dramatic long shadows across textured surfaces');
    }
    if (matchStem(clean, 'قمر') || matchStem(clean, 'نجم') || matchStem(clean, 'سماء') || matchStem(clean, 'مساء') || matchStem(clean, 'ليل') || matchStem(clean, 'فلك') || matchStem(clean, 'مجره')) {
      visualElements.push('deep celestial night sky with glowing starry constellations and ethereal crescent moon casting tranquil luminescence');
    }
    if (matchStem(clean, 'شمس') || matchStem(clean, 'صباح') || matchStem(clean, 'فجر') || matchStem(clean, 'شروق') || matchStem(clean, 'ضحى') || matchStem(clean, 'نهار')) {
      visualElements.push('breathtaking sunrise breaking over pristine horizon with radiant golden beams piercing morning mist');
    }

    // 4. Human endeavors, philosophy, knowledge, modern progress
    if (matchStem(clean, 'علم') || matchStem(clean, 'فكر') || matchStem(clean, 'حكمه') || matchStem(clean, 'عقل') || matchStem(clean, 'معرفه') || matchStem(clean, 'دراسه')) {
      visualElements.push('tranquil contemplation sanctuary with open educational scrolls, brass astrolabe, and serene scholarly ambiance');
    }
    if (matchStem(clean, 'قوه') || matchStem(clean, 'عزم') || matchStem(clean, 'شجاعه') || matchStem(clean, 'اراده') || matchStem(clean, 'صمود') || matchStem(clean, 'نصر') || matchStem(clean, 'امل')) {
      visualElements.push('symbolic towering monument standing resilient against dramatic weather elements, bathed in inspiring victory light');
    }
    if (matchStem(clean, 'تقنيه') || matchStem(clean, 'ذكاء') || matchStem(clean, 'رقمي') || matchStem(clean, 'بيانات') || matchStem(clean, 'شبكه') || matchStem(clean, 'مستقبل')) {
      visualElements.push('futuristic architectural atrium with streamlined organic curves, glowing subtle cyan ambient guides, and cutting-edge minimalism');
    }
    if (matchStem(clean, 'عمل') || matchStem(clean, 'انجاز') || matchStem(clean, 'بناء') || matchStem(clean, 'صناعه') || matchStem(clean, 'تجاره') || matchStem(clean, 'سفينه')) {
      visualElements.push('bustling historic maritime harbor at golden hour with majestic trade vessels docking along stone quays');
    }

    // Dynamic environmental and lighting arrays ensuring zero repetition across scenes
    const lightingPool = [
      'dramatic golden hour volumetric rays',
      'ethereal soft morning daylight filtering through mist',
      'moody chiaroscuro directional lighting with rich deep shadows',
      'radiant twilight glow with subtle warm rim lighting',
      'cinematic ambient luminescence and delicate highlights',
      'crystal-clear daylight with hyper-detailed texture contrast',
      'warm amber lantern glow casting evocative evening accents',
      'atmospheric diffused overcast illumination with balanced tones'
    ];

    const environmentPool = [
      'vast cinematic depth of field and panoramic atmospheric perspective',
      'intricate architectural surroundings and subtle foreground textures',
      'serene natural expanse with tranquil mist drifting across horizon',
      'grand monumental scale with harmonious symmetrical framing',
      'rich authentic historical environment with layered visual depth',
      'clean elegant contemporary spatial design with pristine surfaces',
      'epic outdoor vista with dramatic terrain layers',
      'immersive contemplative space filled with organic balance'
    ];

    const indexOffset = Math.abs(sceneIndex - 1);
    const textHash = (clean || '').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const selectedLight = lightingPool[(indexOffset + textHash) % lightingPool.length];
    const selectedEnv = environmentPool[(indexOffset + Math.floor(textHash / 7)) % environmentPool.length];

    // Determine visual subject description
    let sceneDescription: string;
    if (visualElements.length > 0) {
      sceneDescription = visualElements.slice(0, 3).join(' and ');
    } else {
      // Open dynamic thematic concepts derived from text hash and sceneIndex
      const openThematicConcepts = [
        'grand monumental architectural gateway opening toward expansive atmospheric horizon',
        'serene reflecting courtyard with ancient stone colonnades and calm waters',
        'majestic natural landscape with dramatic undulating topography and distant ridges',
        'tranquil minimalist contemplative atrium bathed in soft natural daylight',
        'historic stone terrace overlooking vast scenic valley shrouded in morning vapor',
        'celestial observatory pavilion overlooking quiet star-speckled sky',
        'ancient scholarly chamber with ornate carved arches and timeless artifacts',
        'panoramic coastal cliff overlooking gentle boundless ocean swells'
      ];
      sceneDescription = openThematicConcepts[(indexOffset + textHash) % openThematicConcepts.length];
    }

    return `cinematic vertical composition of ${sceneDescription}, ${selectedLight}, ${selectedEnv}, majestic award-winning photography, 8k resolution, vertical 9:16 portrait framework`;
  }

  /**
   * Translates and enriches Arabic scene context into a focused 8K photographic prompt
   */
  async expandSentenceToPrompt(sentenceText: string, sceneIndex: number): Promise<string> {
    const predefinedExpansion = this.translateArabicMetaphors(sentenceText);
    if (predefinedExpansion) {
      return predefinedExpansion;
    }

    if (Date.now() < this.geminiRateLimitCooldown) {
      return this.synthesizeVisualPromptFromArabic(sentenceText, sceneIndex);
    }

    const ai = this.getAIClient();
    if (ai) {
      const expansionPrompt = `
You are an expert cinematic art director at HFD Studio.
Translate this Arabic voiceover scene into a single concise English visual prompt (~25 words) expressing its concrete or metaphorical objects.
Do NOT default to manuscripts or candles or mountains unless explicitly stated.
Strictly NO faces, NO human characters, NO women, NO girls, NO portraits, NO text, NO watermarks.

Arabic Text (Scene ${sceneIndex}):
"""
${sentenceText}
"""

Output ONLY the English visual description:
`;

      try {
        const response = await ai.models.generateContent({
          model: TEXT_MODEL_CHAIN[0],
          contents: expansionPrompt
        });

        const expanded = response.text?.trim();
        if (
          expanded &&
          expanded.length > 15 &&
          !expanded.toLowerCase().includes('girl') &&
          !expanded.toLowerCase().includes('woman') &&
          !expanded.toLowerCase().includes('female')
        ) {
          return expanded;
        }
      } catch (err: any) {
        const errMsg = err?.message || String(err);
        if (errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('Quota exceeded')) {
          this.geminiRateLimitCooldown = Date.now() + 65000;
        }
      }
    }

    return this.synthesizeVisualPromptFromArabic(sentenceText, sceneIndex);
  }

  /**
   * Fetches remote image buffer and converts to base64 Data URL
   */
  async fetchImageAsDataUrl(url: string, timeoutMs: number = 7000): Promise<string | null> {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': 'image/avif,image/webp,image/apng,image/jpeg,image/*,*/*;q=0.8'
        }
      });
      clearTimeout(timer);

      if (!res.ok) return null;
      const buffer = await res.arrayBuffer();
      if (buffer.byteLength < 1000) return null; // Reject corrupted responses

      const base64 = Buffer.from(buffer).toString('base64');
      const contentType = res.headers.get('content-type') || 'image/jpeg';
      return `data:${contentType};base64,${base64}`;
    } catch {
      return null;
    }
  }

  /**
   * Generates a single scene image with strict Negative Prompts and Pollinations open endpoints (9:16 Vertical 720x1280)
   */
  async generateSingleSceneImage(
    sentenceText: string,
    sceneIndex: number,
    customPrompt?: string
  ): Promise<string> {
    const rawPrompt = customPrompt && customPrompt.trim().length > 10
      ? customPrompt.trim()
      : await this.expandSentenceToPrompt(sentenceText, sceneIndex);
    
    const finalPrompt = sanitizeEnglishPrompt(rawPrompt);
    const nonce = generateNonce();
    const seed = Math.floor(Math.random() * 900000 + 100000) + (sceneIndex * 137);
    const encodedPrompt = encodeURIComponent(finalPrompt);
    const encodedNegative = encodeURIComponent(STRICT_NEGATIVE_PARAM);
    let modelParam = 'flux-schnell';

    console.log(`[Scene #${sceneIndex} Image Prompt]: ${finalPrompt}`);
    return `https://image.pollinations.ai/prompt/${encodedPrompt}?width=720&height=1280&nologo=true&seed=${seed}&negative=${encodedNegative}&model=${modelParam}&nonce=${nonce}&t=${Date.now()}`;
  }

  /**
   * Generates a single scene item with verified ID, Index, and optional 15-second Storyboard metadata
   */
  async generateSingleScene(
    sentenceText: string,
    sceneIndex: number,
    customPrompt?: string,
    timeRange?: string,
    startSec?: number,
    endSec?: number,
    visualTheme?: string
  ): Promise<StoryboardSceneItem> {
    const promptToUse = customPrompt ? sanitizeEnglishPrompt(customPrompt) : undefined;
    const imageUrl = await this.generateSingleSceneImage(sentenceText, sceneIndex, promptToUse);
    return {
      id: `nano_scene_${Date.now()}_${sceneIndex}_${Math.floor(Math.random() * 10000)}`,
      sentenceText,
      imageUrl,
      sceneIndex,
      timeRange: timeRange || formatTimestampRange((sceneIndex - 1) * 15, sceneIndex * 15),
      startSec: typeof startSec === 'number' ? startSec : (sceneIndex - 1) * 15,
      endSec: typeof endSec === 'number' ? endSec : sceneIndex * 15,
      cinematicPrompt: promptToUse || sanitizeEnglishPrompt(this.translateArabicMetaphors(sentenceText) || this.synthesizeVisualPromptFromArabic(sentenceText)),
      visualTheme
    };
  }

  /**
   * Storyboard Engine: Decomposes full text into sequential, 15-second fixed visual scenes.
   * Aligns with audio timeline (0-15s, 15-30s, 30-45s...) using SRT timestamps or speech cadence.
   * Utilizes Gemini AI in ONE single batch request to translate each 15s excerpt into a short English metaphorical prompt (~25 words).
   */
  async decomposeInto15sStoryboard(
    fullText: string,
    totalDurationSec?: number,
    srtContent?: string,
    speed?: number,
    calibratedWordsPerSec?: number
  ): Promise<StoryboardDecomposeResult> {
    const cleanedText = fullText
      .replace(/\[[\s\S]*?\]/g, ' ')
      .replace(/\([\s\S]*?\)/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();

    if (!cleanedText) return { scenes: [], isFallbackContext: false };

    const srtEntries = srtContent ? parseSrtToTimedEntries(srtContent) : [];
    let effectiveDuration = 15;
    const srtDuration = srtEntries.length > 0 ? srtEntries[srtEntries.length - 1].end : 0;
    if (typeof totalDurationSec === 'number' && !isNaN(totalDurationSec) && totalDurationSec > 1) {
      effectiveDuration = Math.round(totalDurationSec);
    } else if (srtDuration > 1) {
      effectiveDuration = Math.round(srtDuration);
    } else {
      const cleanWords = getCleanSpeechWords(cleanedText);
      const wordsCount = cleanWords.length;
      const userSpeed = typeof speed === 'number' && speed > 0 ? speed : 1.0;
      const baseRate =
        typeof calibratedWordsPerSec === 'number' &&
        calibratedWordsPerSec >= 0.5 &&
        calibratedWordsPerSec <= 6.0
          ? calibratedWordsPerSec
          : 2.3;
      effectiveDuration = Math.max(10, Math.round(wordsCount / (baseRate * userSpeed)));
    }

    // Semantic sentence / clause splitting
    const rawSegments = cleanedText
      .split(/[.،؛!؟\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 1);

    const segments: string[] = [];
    for (const seg of rawSegments) {
      const words = seg.split(/\s+/).filter(Boolean);
      if (words.length > 25) {
        for (let i = 0; i < words.length; i += 20) {
          segments.push(words.slice(i, i + 20).join(' '));
        }
      } else if (words.length > 0) {
        segments.push(seg);
      }
    }

    if (segments.length === 0) {
      segments.push(cleanedText);
    }

    // عدد المشاهد حسب جدول الفاصل الزمني الموحد (مثلاً أقل من 3 دقائق = كل 15 ثانية) وليس حسب عدد الجمل
    {
      const tierInterval = getDynamicSceneInterval(effectiveDuration);
      const tierTarget = Math.max(1, Math.ceil(effectiveDuration / tierInterval));
      const allWords = cleanedText.split(/\s+/).filter(Boolean);
      if (allWords.length >= tierTarget) {
        const perScene = Math.ceil(allWords.length / tierTarget);
        segments.length = 0;
        for (let w = 0; w < allWords.length; w += perScene) {
          segments.push(allWords.slice(w, w + perScene).join(' '));
        }
      }
    }

    const wordCounts = segments.map((seg) => seg.split(/\s+/).filter(Boolean).length || 1);
    const totalWords = wordCounts.reduce((a, b) => a + b, 0);

    const rawDurations = wordCounts.map((w) => effectiveDuration * (w / totalWords));
    const clampedDurations = rawDurations.map((d) => Math.max(3, Math.min(20, d)));

    const sumClamped = clampedDurations.reduce((a, b) => a + b, 0);
    const finalDurations = clampedDurations.map((d) => Math.round((d / sumClamped) * effectiveDuration));

    const sumFinal = finalDurations.reduce((a, b) => a + b, 0);
    if (sumFinal !== effectiveDuration && finalDurations.length > 0) {
      finalDurations[finalDurations.length - 1] += (effectiveDuration - sumFinal);
      if (finalDurations[finalDurations.length - 1] < 3) finalDurations[finalDurations.length - 1] = 3;
    }

    let currentTime = 0;
    const sceneBinnedText = segments.map((seg, idx) => {
      const startSec = currentTime;
      const duration = Math.max(3, finalDurations[idx] || 5);
      const endSec = startSec + duration;
      currentTime = endSec;
      const timeRange = formatTimestampRange(startSec, endSec);
      return {
        sceneIndex: idx + 1,
        timeRange,
        startSec,
        endSec,
        sentenceText: seg
      };
    });

    if (sceneBinnedText.length > 0) {
      const lastBin = sceneBinnedText[sceneBinnedText.length - 1];
      if (Math.abs(lastBin.endSec - effectiveDuration) > 1) {
        lastBin.endSec = effectiveDuration;
        lastBin.timeRange = formatTimestampRange(lastBin.startSec, effectiveDuration);
      }
    }

    // 3. AI Storyboard Director: Single Batch Request to Gemini with 4-Tier Retry & Model Fallback
    const scenesInputDescription = sceneBinnedText
      .map((s) => `[Scene ${s.sceneIndex} | Range: ${s.timeRange} (15 seconds)]:\n"${s.sentenceText}"`)
      .join('\n\n');

    const systemPrompt = `You are the Master Cinematic Storyboard Director at HFD Studio.
Analyze the full narrative and each 15-second scene to produce a coherent, visually captivating storyboard.

SCRIPT CONTEXT:
"""
${cleanedText}
"""

SCENES (15 seconds each):
${scenesInputDescription}

INSTRUCTIONS:
1. TOPIC & MOOD: Identify the script's topic (e.g., modern AI/technology discussion, futuristic medical research, dialogue, philosophy, cosmic discovery) and maintain a cohesive cinematic visual atmosphere with unified color palette and lighting.
2. CONCRETE SCENE VISUALS: For EACH scene, create a short, vivid, metaphorical English visual description (one concise sentence, about 25 words).
   - Base the prompt FIRST on tangible concrete objects mentioned in that scene (e.g. optical neural networks, servers, holographic displays, medical lab, giant mirrors, open doors, illuminated skyline, wings of light...).
   - If a scene is abstract or has no concrete objects, borrow a tangible visual metaphor from the OVERARCHING TOPIC.
   - Ensure EACH scene has a DISTINCT primary visual element differing from the previous scene.
   - FORBIDDEN DEFAULTS: NEVER output manuscripts, parchment, candles, generic mountains, or generic sunrise unless explicitly mentioned in that scene.
   - Strictly NO faces, NO human characters, NO women, NO girls, NO portraits, NO selfies, NO text, NO watermarks.

OUTPUT FORMAT:
Return ONLY a valid JSON array of objects with no text outside the JSON:
[
  {
    "sceneIndex": 1,
    "mainVisualElement": "Holographic Neural Core",
    "visualTheme": "Neural Matrix",
    "cinematicPrompt": "sleek dark server room with glowing cyan fiber optic neural networks and pulsing blue data streams"
  }
]`;

    const rawResponse = await this.callGeminiWithRetry(systemPrompt, 5);
    if (rawResponse) {
      try {
        let rawJson = rawResponse.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
        const parsed = JSON.parse(rawJson);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const scenes = sceneBinnedText.map((bin) => {
            const aiScene = parsed.find((p) => p.sceneIndex === bin.sceneIndex) || parsed[bin.sceneIndex - 1];
            const rawPrompt = aiScene?.cinematicPrompt?.trim() || this.translateArabicMetaphors(bin.sentenceText) || this.synthesizeVisualPromptFromArabic(bin.sentenceText, bin.sceneIndex);
            const finalPrompt = sanitizeEnglishPrompt(rawPrompt);
            const mainElement = aiScene?.mainVisualElement?.trim() || `Visual Scene #${bin.sceneIndex}`;
            const theme = aiScene?.visualTheme?.trim() || `Scene ${bin.sceneIndex}`;

            console.log(`[Scene #${bin.sceneIndex} | Element: ${mainElement}]: ${finalPrompt}`);

            return {
              ...bin,
              cinematicPrompt: finalPrompt,
              visualTheme: theme,
              mainVisualElement: mainElement
            };
          });

          // Safety integrity check: ensure the last scene ends exactly at effectiveDuration
          if (scenes.length > 0) {
            const last = scenes[scenes.length - 1];
            if (Math.abs(last.endSec - effectiveDuration) > 1) {
              last.endSec = effectiveDuration;
              last.timeRange = formatTimestampRange(last.startSec, effectiveDuration);
            }
          }

          return {
            scenes,
            isFallbackContext: false
          };
        }
      } catch (parseErr) {
        console.warn('[Gemini Storyboard JSON Parse Warning]:', parseErr);
      }
    }

    // 4. Semantic Fallback Engine (Triggered only after 4 failed Gemini attempts)
    console.warn('[Storyboard Engine]: Gemini is currently unavailable after 4 retries. Utilizing Enhanced Semantic Keyword Fallback.');
    const fallbackScenes = sceneBinnedText.map((bin) => {
      const fallbackEnglish = this.translateArabicMetaphors(bin.sentenceText) || this.synthesizeVisualPromptFromArabic(bin.sentenceText, bin.sceneIndex);
      const finalPrompt = sanitizeEnglishPrompt(fallbackEnglish);
      console.log(`[Scene #${bin.sceneIndex} | Element: Semantic Fallback]: ${finalPrompt}`);
      return {
        ...bin,
        cinematicPrompt: finalPrompt,
        visualTheme: `Scene ${bin.sceneIndex} (${bin.timeRange})`,
        mainVisualElement: 'Semantic Keyword Visual',
        isFallback: true
      };
    });

    // Safety integrity check on fallback scenes
    if (fallbackScenes.length > 0) {
      const last = fallbackScenes[fallbackScenes.length - 1];
      if (Math.abs(last.endSec - effectiveDuration) > 1) {
        last.endSec = effectiveDuration;
        last.timeRange = formatTimestampRange(last.startSec, effectiveDuration);
      }
    }

    return {
      scenes: fallbackScenes,
      isFallbackContext: true
    };
  }

  /**
   * Re-analyzes existing scenes via Gemini AI without re-decomposing the timeline.
   */
  async reanalyzeContextWithAI(fullText: string, scenes: StoryboardSceneDef[]): Promise<StoryboardDecomposeResult> {
    const scenesInputDescription = scenes
      .map((s) => `[Scene ${s.sceneIndex} | Range: ${s.timeRange} (15 seconds)]:\n"${s.sentenceText}"`)
      .join('\n\n');

    const systemPrompt = `You are the Master Cinematic Storyboard Director at HFD Studio.
Re-analyze the full narrative context and each scene to produce high-accuracy, topic-matched English cinematic prompts.

SCRIPT CONTEXT:
"""
${fullText}
"""

SCENES:
${scenesInputDescription}

CRITICAL RULES:
1. Topic-matched cinematography with unified lighting and mood.
2. Concrete objects from text or metaphorical symbols from overall topic.
3. FORBIDDEN DEFAULTS: NO manuscripts, NO candles, NO generic mountains unless explicitly stated.
4. Strictly NO faces, NO humans, NO women, NO girls, NO portraits, NO text, NO watermarks.

OUTPUT FORMAT:
Return ONLY a valid JSON array:
[
  {
    "sceneIndex": 1,
    "mainVisualElement": "Key Object",
    "visualTheme": "Theme",
    "cinematicPrompt": "Detailed English prompt (~25 words)"
  }
]`;

    const rawResponse = await this.callGeminiWithRetry(systemPrompt, 5);
    if (rawResponse) {
      try {
        let rawJson = rawResponse.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
        const parsed = JSON.parse(rawJson);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const updatedScenes = scenes.map((scene) => {
            const aiScene = parsed.find((p) => p.sceneIndex === scene.sceneIndex) || parsed[scene.sceneIndex - 1];
            const rawPrompt = aiScene?.cinematicPrompt?.trim() || scene.cinematicPrompt;
            const finalPrompt = sanitizeEnglishPrompt(rawPrompt);
            const mainElement = aiScene?.mainVisualElement?.trim() || scene.mainVisualElement || `Scene ${scene.sceneIndex}`;
            console.log(`[Reanalyzed Scene #${scene.sceneIndex} | Element: ${mainElement}]: ${finalPrompt}`);
            return {
              ...scene,
              cinematicPrompt: finalPrompt,
              mainVisualElement: mainElement,
              visualTheme: aiScene?.visualTheme?.trim() || scene.visualTheme
            };
          });
          return {
            scenes: updatedScenes,
            isFallbackContext: false
          };
        }
      } catch (err) {
        console.warn('Reanalyze parse error:', err);
      }
    }

    return {
      scenes,
      isFallbackContext: true
    };
  }

  /**
   * Process all scenes dynamically according to the input sentences count (No 6-image limit!).
   * Applies 1.5s delay between sequential calls to protect connection.
   */
  async processSceneSequence(
    sentences: string[],
    existingScenes?: ProxySceneItem[]
  ): Promise<StoryboardSceneItem[]> {
    const total = sentences.length;
    const results: StoryboardSceneItem[] = [];

    for (let i = 0; i < total; i++) {
      const sentence = sentences[i];
      const sceneIndex = i + 1;
      const startSec = (sceneIndex - 1) * 15;
      const endSec = sceneIndex * 15;
      const timeRange = formatTimestampRange(startSec, endSec);

      // Smart Image Caching: Retain already valid scenes
      const existing = existingScenes?.find((s) => s.sceneIndex === sceneIndex);
      const isAlreadyValid =
        existing &&
        existing.imageUrl &&
        !existing.imageUrl.startsWith('data:image/svg') &&
        !existing.imageUrl.includes('placeholder') &&
        existing.imageUrl.length > 100 &&
        (existing.imageUrl.startsWith('data:image') || existing.imageUrl.startsWith('http'));

      if (isAlreadyValid) {
        results.push({
          ...existing,
          sentenceText: sentence,
          timeRange,
          startSec,
          endSec
        });
        continue;
      }

      console.log(`[Nano Banana Image Engine] Generating Dynamic Scene ${sceneIndex}/${total} [${timeRange}]: "${sentence.slice(0, 40)}..."`);
      try {
        const item = await this.generateSingleScene(sentence, sceneIndex, undefined, timeRange, startSec, endSec);
        results.push(item);
      } catch (err: any) {
        console.warn(`[Nano Banana Image Engine] Scene ${sceneIndex} failover:`, err?.message || err);
        const literalPrompt = sanitizeEnglishPrompt(this.translateArabicMetaphors(sentence) || this.synthesizeVisualPromptFromArabic(sentence));
        const safePrompt = encodeURIComponent(literalPrompt);
        const neg = encodeURIComponent(STRICT_NEGATIVE_PARAM);
        const fallbackNonce = generateNonce();
        const fallbackSeed = Math.floor(Math.random() * 900000 + 100000) + (sceneIndex * 137);
        let modelParam = 'flux-schnell';
        results.push({
          id: `nano_scene_${Date.now()}_${sceneIndex}`,
          sentenceText: sentence,
          imageUrl: `https://image.pollinations.ai/prompt/${safePrompt}?width=720&height=1280&nologo=true&seed=${fallbackSeed}&negative=${neg}&model=${modelParam}&nonce=${fallbackNonce}&t=${Date.now()}`,
          sceneIndex,
          timeRange,
          startSec,
          endSec,
          cinematicPrompt: literalPrompt
        });
      }

      // 1.5-second sequential delay to protect connection and ensure 100% completion
      if (i < total - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }

    return results;
  }
}

export const imageProxyEngine = new ImageProxyEngine();
