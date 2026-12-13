// ============================================================================
// HFD Studio - Nanobana AI Official Cinematic Image Engine (المطور v10)
// نظام توجيه المشاهد الذكي الديناميكي + الترجمة البصرية الحسية لمنع الصور العشوائية
// نظام الطوابير المتتالية الصارم لمنع الحظر التلقائي من السيرفرات
// التخزين الدائم في قاعدة البيانات المحلية (IndexedDB Cache)
// ============================================================================

import { getCachedSceneImage, getCachedSceneRecord, saveCachedSceneImage } from './indexedDbCache';
import {
  resolveEffectiveDuration,
  getCleanSpeechWords,
  getLastSrtTimestamp,
  getDynamicSceneInterval,
  calculateSceneCount
} from './storyboardTimingService';
import { savioService } from './geminiService';
import { geminiImagesOn, fluxViaServer } from './fluxClient';
import { matchStem } from './arabicMatch';
import { faithGuard } from './faithGuard';

export interface SceneDiagnosticLog {
  id: string;
  sceneIndex: number;
  attempt: number;
  maxAttempts: number;
  provider: string;
  model: string;
  durationSec: number;
  status: 'success' | 'failed' | 'retrying' | 'cached';
  error?: string;
  timestamp: string;
}

export interface SceneItem {
  id: string;
  sentenceText: string;
  imageUrl: string;
  sceneIndex: number;
  timeRange?: string; // e.g. "00:00 - 00:15"
  startSec?: number;  // 0
  endSec?: number;    // 15
  cinematicPrompt?: string;
  visualTheme?: string;
  isLoading?: boolean;
  isFailed?: boolean;
  retryCount?: number;
  isFallback?: boolean;
  diagnosticLogs?: SceneDiagnosticLog[];
  credit?: string;
  stockId?: string;
  bgKind?: 'islamic-draw' | 'islamic-stock' | 'nature';
  isCustom?: boolean;
  genSource?: 'picsum' | 'flux' | 'video';
  motionCategory?: 'nature' | 'islamic';
  videoUrl?: string;
  bgStyle?: string;
  bgPalette?: number;
  overlay?: import('./imageText').ImageText; // نص مكتوب على صورة المشهد
  videoStart?: number; // ثانية بداية مقطع فيديو المشهد
  localVideoKey?: string; // مفتاح نسخة فيديو الهاتف المحفوظة في IndexedDB
  manual?: boolean; // تخطيط يدوي: لا يعيد التطبيق توزيع المشاهد تلقائياً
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

const REQUIRED_PROMPT_SUFFIX = 'historical cinematic, highly detailed photorealistic masterpiece, dramatic theatrical lighting, volumetric atmosphere, vertical studio composition, 8k resolution, award-winning photography, no text, no watermark, no logos, no modern objects';
const STRICT_NEGATIVE_PARAM = 'no faces, no people, no women, no girls, no portrait, no humans, no modern digital artifacts, no modern clothes, no text, no watermark, no logos, deformed, blurry, low quality';

function sanitizeEnglishPrompt(prompt: string): string {
  let clean = prompt
    .replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g, ' ')
    .replace(/[`"*_#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  clean = clean.replace(/^(cinematic|photo|image|prompt|scene\s*\d*)\s*:\s*/i, '');
  if (!clean || clean.length < 10) {
    clean = "an ancient golden lantern burning softly inside a sacred stone sanctuary, warm light rays piercing through morning dust particles";
  }

  clean = faithGuard(clean);
  const lower = clean.toLowerCase();
  if (!lower.includes('no text') && !lower.includes('no watermark')) {
    return `${clean}, ${REQUIRED_PROMPT_SUFFIX}`;
  }
  return clean;
}

function simplifyPromptForRetry(prompt: string): string {
  const clean = prompt.replace(REQUIRED_PROMPT_SUFFIX, '').replace(/,\s*$/, '').trim();
  const parts = clean.split(/[.;,]+/);
  const core = parts[0]?.trim() || clean;
  const words = core.split(/\s+/).slice(0, 10).join(' ');
  return `${words}, dramatic lighting, vertical composition, no text, no watermark, no people, no faces`;
}

function generateNonce(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {}
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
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

export interface StoryboardDecomposeResult {
  scenes: StoryboardSceneDef[];
  isFallbackContext: boolean;
}

export class SceneImageService {
  private decomposeCache = new Map<string, StoryboardDecomposeResult>();
  private isDecomposing = false;
  private diagnosticLogs: SceneDiagnosticLog[] = [];

  // Lifecycle, Cancellation & Queue State
  private currentRunId: string = '';
  private isPausedFlag: boolean = false;
  private isStoppedFlag: boolean = false;
  private cancelledSceneIndices = new Set<number>();
  private activeAbortController: AbortController | null = null;
  private activeTimerIds = new Set<any>();
  private delayResolvers = new Set<() => void>();
  private activeImages = new Set<HTMLImageElement>();
  private imageAbortCallbacks = new Set<() => void>();
  private wakeLockSentinel: any = null;
  private queueStartTime: number = 0;

  isPaused(): boolean {
    return this.isPausedFlag;
  }

  isStopped(): boolean {
    return this.isStoppedFlag;
  }

  getCurrentRunId(): string {
    return this.currentRunId;
  }

  isSceneCancelled(sceneIndex: number): boolean {
    return this.cancelledSceneIndices.has(sceneIndex);
  }

  cancelScene(sceneIndex: number): void {
    this.cancelledSceneIndices.add(sceneIndex);
  }

  startGenerationSession(): string {
    this.stopGeneration();
    const runId = `run_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    this.currentRunId = runId;
    this.isPausedFlag = false;
    this.isStoppedFlag = false;
    this.cancelledSceneIndices.clear();
    this.queueStartTime = Date.now();
    this.activeAbortController = new AbortController();
    this.requestWakeLock();
    return runId;
  }

  stopGeneration(): void {
    this.isStoppedFlag = true;
    this.isPausedFlag = false;
    this.currentRunId = '';
    this.isDecomposing = false;
    if (this.activeAbortController) {
      try {
        this.activeAbortController.abort();
      } catch {}
      this.activeAbortController = null;
    }
    this.clearAllTimers();
    this.clearAllActiveImages();
    this.releaseWakeLock();
  }

  finishSession(): void {
    this.releaseWakeLock();
  }

  pauseGeneration(): void {
    this.isPausedFlag = true;
    if (this.activeAbortController) {
      try {
        this.activeAbortController.abort();
      } catch {}
      this.activeAbortController = new AbortController();
    }
    this.clearAllTimers();
    this.clearAllActiveImages();
  }

  resumeGeneration(): void {
    this.isPausedFlag = false;
    this.isStoppedFlag = false;
    if (!this.activeAbortController) {
      this.activeAbortController = new AbortController();
    }
    this.requestWakeLock();
  }

  private registerTimeout(fn: () => void, ms: number): any {
    const timer = setTimeout(() => {
      this.activeTimerIds.delete(timer);
      fn();
    }, ms);
    this.activeTimerIds.add(timer);
    return timer;
  }

  private clearRegisteredTimeout(timer: any): void {
    if (timer) {
      try {
        clearTimeout(timer);
        clearInterval(timer);
      } catch {}
      this.activeTimerIds.delete(timer);
    }
  }

  private clearAllTimers(): void {
    for (const timer of this.activeTimerIds) {
      try {
        clearTimeout(timer);
        clearInterval(timer);
      } catch {}
    }
    this.activeTimerIds.clear();

    for (const resolver of this.delayResolvers) {
      try {
        resolver();
      } catch {}
    }
    this.delayResolvers.clear();
  }

  private registerImage(img: HTMLImageElement): void {
    this.activeImages.add(img);
  }

  private unregisterImage(img: HTMLImageElement): void {
    this.activeImages.delete(img);
  }

  private clearAllActiveImages(): void {
    for (const onAbort of this.imageAbortCallbacks) {
      try {
        onAbort();
      } catch {}
    }
    this.imageAbortCallbacks.clear();

    for (const img of this.activeImages) {
      try {
        img.onload = null;
        img.onerror = null;
        img.src = '';
      } catch {}
    }
    this.activeImages.clear();
  }

  private async requestWakeLock(): Promise<void> {
    try {
      if (this.wakeLockSentinel && !this.wakeLockSentinel.released) return; // لا قفل ثانٍ (كان الأول يضيع فتبقى الشاشة مضاءة)
      if (typeof navigator !== 'undefined' && 'wakeLock' in navigator && (navigator as any).wakeLock) {
        const s = await (navigator as any).wakeLock.request('screen');
        if (this.wakeLockSentinel && !this.wakeLockSentinel.released) { try { s.release(); } catch {} } else this.wakeLockSentinel = s;
      }
    } catch {}
  }

  private releaseWakeLock(): void {
    try {
      if (this.wakeLockSentinel) {
        this.wakeLockSentinel.release();
        this.wakeLockSentinel = null;
      }
    } catch {}
  }

  cancellableDelay(ms: number, runId: string): Promise<boolean> {
    if (this.isStoppedFlag || this.isPausedFlag || this.currentRunId !== runId) {
      return Promise.resolve(false);
    }
    return new Promise<boolean>((resolve) => {
      let timer: any = null;
      const onCancel = () => {
        this.delayResolvers.delete(onCancel);
        if (timer) this.clearRegisteredTimeout(timer);
        resolve(false);
      };
      this.delayResolvers.add(onCancel);

      timer = this.registerTimeout(() => {
        this.delayResolvers.delete(onCancel);
        resolve(!this.isStoppedFlag && !this.isPausedFlag && this.currentRunId === runId);
      }, ms);
    });
  }

  getDiagnosticLogs(): SceneDiagnosticLog[] {
    return [...this.diagnosticLogs];
  }

  clearDiagnosticLogs(): void {
    this.diagnosticLogs = [];
  }

  private addDiagnosticLog(log: SceneDiagnosticLog): void {
    this.diagnosticLogs.push(log);
    if (this.diagnosticLogs.length > 200) {
      this.diagnosticLogs.shift();
    }
  }

  /**
   * المترجم البصري الحسي لمنع العشوائية تماماً ومطابقة محتوى السيرفر بنسبة 100%
   */
  translateArabicMetaphors(text: string): string {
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
  synthesizeVisualPromptFromArabic(text: string, sceneIndex: number = 1, educationCategory?: string, style: 'cinematic' | 'islamic' | 'minimalist' = 'cinematic'): string {
    const clean = stripArabicDiacritics(text || '');

    // Check pre-defined visual concepts first
    const metaphor = this.translateArabicMetaphors(text);
    if (metaphor) return metaphor;

    // Feature detection across rich multi-dimensional thematic spaces
    const visualElements: string[] = [];

    // Style-based thematic enrichment
    if (style === 'islamic') {
      visualElements.push('serene historical architectural sanctuary with intricate Islamic geometric carvings, warm amber lantern glow, and noble antique scrolls');
    } else if (style === 'minimalist') {
      visualElements.push('zen minimalist architectural composition with clean lines, soft diffused lighting, and focus on simple geometric forms and negative space');
    }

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
    
    // Final prompt assembly based on style
    let finalPrompt = `cinematic vertical composition of ${sceneDescription}, ${selectedLight}, ${selectedEnv}`;
    
    if (style === 'minimalist') {
       finalPrompt = `minimalist aesthetic composition of ${sceneDescription}, soft ambient lighting, clean lines, serene focus`;
    } else if (style === 'islamic') {
       finalPrompt = `majestic Islamic architectural scene of ${sceneDescription}, warm divine lighting, intricate patterns, sacred atmosphere`;
    }

    return `${finalPrompt}, majestic award-winning photography, 8k resolution, vertical 9:16 portrait framework`;
  }

  /**
   * Generates a context-aware fallback prompt using the v12.0 dynamic semantic feature extractor
   */
  buildDynamicScenePrompt(sentenceText: string, sceneIndex: number, educationCategory?: string): string {
    return this.synthesizeVisualPromptFromArabic(sentenceText, sceneIndex, educationCategory);
  }

  /**
   * Storyboard Engine client method
   */
  async decomposeInto15sStoryboard(
    fullText: string,
    totalDurationSec?: number,
    srtContent?: string,
    speed?: number,
    calibratedWordsPerSec?: number
  ): Promise<StoryboardDecomposeResult> {
    const cleanTextKey = fullText?.trim() || '';
    if (!cleanTextKey || this.isStoppedFlag || this.isPausedFlag) {
      return { scenes: [], isFallbackContext: false };
    }

    const validDuration = (typeof totalDurationSec === 'number' && !isNaN(totalDurationSec) && totalDurationSec > 0)
      ? Math.round(totalDurationSec)
      : undefined;

    const cacheKey = `${cleanTextKey}_${validDuration || 'calc'}_${(srtContent || '').length}_${speed || 1}_${calibratedWordsPerSec || 'def'}`;
    if (this.decomposeCache.has(cacheKey)) {
      return this.decomposeCache.get(cacheKey)!;
    }

    if (this.isDecomposing) {
      if (this.decomposeCache.has(cacheKey)) return this.decomposeCache.get(cacheKey)!;
    }

    this.isDecomposing = true;
    console.log('[Storyboard Engine Triggered]: User clicked generate');

    try {
      const res = await fetch('/api/storyboard-decompose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullText: cleanTextKey,
          totalDuration: validDuration,
          srtContent,
          speed,
          calibratedWordsPerSec
        }),
        signal: this.activeAbortController?.signal
      });

      if (this.isStoppedFlag || this.isPausedFlag) {
        return { scenes: [], isFallbackContext: false };
      }

      if (res.ok) {
        const data = await res.json();
        if (data?.success && Array.isArray(data.scenes) && data.scenes.length > 0) {
          const result: StoryboardDecomposeResult = {
            scenes: data.scenes.map((s: any) => ({
              ...s,
              isFallback: !!data.isFallbackContext
            })),
            isFallbackContext: !!data.isFallbackContext
          };
          this.decomposeCache.set(cacheKey, result);
          return result;
        }
      }
    } catch (e: any) {
      if (e?.name === 'AbortError' || this.isStoppedFlag || this.isPausedFlag) {
        console.log('[Storyboard Decompose Aborted]: Operation cancelled.');
        return { scenes: [], isFallbackContext: false };
      }
      console.warn('[Storyboard Decompose Fallback]:', e);
    } finally {
      this.isDecomposing = false;
    }

    if (this.isStoppedFlag || this.isPausedFlag) {
      return { scenes: [], isFallbackContext: false };
    }

    // Fallback if network unreachable or error
    const cleanedText = cleanTextKey.replace(/\[[\s\S]*?\]/g, ' ').replace(/\s{2,}/g, ' ').trim();
    const effectiveDuration = resolveEffectiveDuration(validDuration, srtContent, cleanTextKey, speed, calibratedWordsPerSec);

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

    // حدود تراكمية رتيبة: لا تتجاوز المدة الكلية ولا يظهر مشهد بطول سالب
    const rawDurations = wordCounts.map((w) => effectiveDuration * (w / totalWords));
    const clampedDurations = rawDurations.map((d) => Math.max(3, Math.min(20, d)));
    const sumClamped = clampedDurations.reduce((a, b) => a + b, 0);
    const bounds: number[] = [0];
    let acc = 0;
    for (let i = 0; i < clampedDurations.length; i++) {
      acc += clampedDurations[i];
      const b = i === clampedDurations.length - 1 ? effectiveDuration : Math.round((acc / sumClamped) * effectiveDuration);
      bounds.push(Math.max(bounds[bounds.length - 1], Math.min(b, effectiveDuration)));
    }
    const defs: StoryboardSceneDef[] = segments.map((seg, i) => {
      const startSec = bounds[i];
      const endSec = bounds[i + 1];
      const timeRange = formatTimestampRange(startSec, endSec);
      const prompt = sanitizeEnglishPrompt(this.buildDynamicScenePrompt(seg, i + 1));
      return {
        sceneIndex: i + 1,
        timeRange,
        startSec,
        endSec,
        sentenceText: seg || cleanedText.slice(0, 80),
        cinematicPrompt: prompt,
        visualTheme: `Scene ${i + 1} (${timeRange})`,
        mainVisualElement: 'Semantic Fallback',
        isFallback: true
      };
    });

    const fallbackResult: StoryboardDecomposeResult = {
      scenes: defs,
      isFallbackContext: true
    };
    return fallbackResult;
  }

  /**
   * Generates a single scene using smart Gemini/Savio visual prompt synthesis & scenario image generator
   */
  public async generateSingleScene(
    text: string,
    index: number,
    existingPrompt?: string,
    timeRange?: string,
    startSec?: number,
    endSec?: number,
    theme: string = 'cinematic',
    isFallback?: boolean,
    onAttemptProgress?: (sceneIndex: number, totalScenes: number, attempt: number, maxAttempts: number, waitSec: number) => void,
    totalScenes: number = 1,
    runId?: string,
    skipCache: boolean = false
  ): Promise<SceneItem> {
    const sceneId = `hfd_scene_${Date.now()}_${index}`;
    const computedTimeRange = timeRange || formatTimestampRange((index - 1) * 15, index * 15);
    const computedStartSec = typeof startSec === 'number' ? startSec : (index - 1) * 15;
    const computedEndSec = typeof endSec === 'number' ? endSec : index * 15;

    // 0. فحص الذاكرة المؤقتة الدائمة (IndexedDB) أولاً لتفادي إعادة التوليد
    if (text && !skipCache) {
      try {
        const cachedRec = await getCachedSceneRecord(index, text);
        const cachedImg = cachedRec?.imageUrl;
        if (cachedImg) {
          return {
            id: sceneId,
            sentenceText: text,
            imageUrl: cachedImg,
            sceneIndex: index,
            timeRange: computedTimeRange,
            startSec: computedStartSec,
            endSec: computedEndSec,
            cinematicPrompt: existingPrompt || cachedRec?.cinematicPrompt || '',
            visualTheme: theme,
            isLoading: false,
            isFailed: false,
            retryCount: 0,
            isFallback
          };
        }
      } catch (cacheErr) {
        console.warn('[IndexedDB Cache Check Warning]:', cacheErr);
      }
    }

    // 1. صياغة وصف سينمائي إنجليزي ذكي بناءً على سياق النص لمنع العشوائية
    let finalPrompt = existingPrompt;
    if (!finalPrompt) {
      try {
        finalPrompt = await savioService.generateSceneVisualPrompt(
          text, 
          `Scene #${index}`, 
          'dramatic', 
          theme || 'cinematic'
        );
      } catch {
        finalPrompt = `Professional 8k cinematic masterpiece, concept: ${text.slice(0, 80)}`;
      }
    }

    // توليد عبر الخادم (Cloudflare/Pollinations حسب المحرك المختار): لا يمسّ حصة Gemini
    const buildFlux = async (): Promise<SceneItem> => {
      const fluxSeed = Math.floor(Math.random() * 900000) + index * 137;
      const dataUrl = await fluxViaServer(finalPrompt, fluxSeed, () => !!runId && this.currentRunId !== runId);
      if (text) saveCachedSceneImage(index, text, dataUrl, finalPrompt, computedTimeRange).catch(() => {});
      return {
        id: sceneId,
        sentenceText: text,
        imageUrl: dataUrl,
        sceneIndex: index,
        timeRange: computedTimeRange,
        startSec: computedStartSec,
        endSec: computedEndSec,
        cinematicPrompt: finalPrompt,
        visualTheme: theme,
        isLoading: false,
        isFailed: false,
        retryCount: 0,
        isFallback,
        genSource: 'flux'
      };
    };
    if (!geminiImagesOn()) return buildFlux();

    // 2. توليد الصورة مع إعادة محاولة حقيقية (3 محاولات) وبدون صورة بديلة مزيّفة
    const maxAttempts = 3;
    let promptNow = finalPrompt;
    let lastErr: any = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (runId && this.currentRunId !== runId) throw new Error('cancelled');
      const t0 = Date.now();
      try {
        const b64ImageUrl = await savioService.generateScenarioImage(
          promptNow,
          '9:16',
          { title: `المشهد ${index}`, text, emotion: 'درامي', style: theme },
          true
        );
        if (b64ImageUrl && text) {
          saveCachedSceneImage(index, text, b64ImageUrl, finalPrompt, computedTimeRange).catch(() => {});
        }
        this.addDiagnosticLog({
          id: `diag_${Date.now()}_${index}_${attempt}`,
          sceneIndex: index,
          attempt,
          maxAttempts,
          provider: 'Gemini Image',
          model: 'flash-image',
          durationSec: Math.round((Date.now() - t0) / 1000),
          status: 'success',
          timestamp: new Date().toLocaleTimeString()
        });
        return {
          id: sceneId,
          sentenceText: text,
          imageUrl: b64ImageUrl,
          sceneIndex: index,
          timeRange: computedTimeRange,
          startSec: computedStartSec,
          endSec: computedEndSec,
          cinematicPrompt: finalPrompt,
          visualTheme: theme,
          isLoading: false,
          isFailed: false,
          retryCount: 0,
          isFallback
        };
      } catch (err: any) {
        lastErr = err;
        const status = err?.status;
        this.addDiagnosticLog({
          id: `diag_${Date.now()}_${index}_${attempt}`,
          sceneIndex: index,
          attempt,
          maxAttempts,
          provider: 'Gemini Image',
          model: 'flash-image',
          durationSec: Math.round((Date.now() - t0) / 1000),
          status: attempt < maxAttempts ? 'retrying' : 'failed',
          error: `${status || ''} ${String(err?.message || err).slice(0, 120)}`,
          timestamp: new Date().toLocaleTimeString()
        });
        if (attempt >= maxAttempts || err?.exhausted || status === 429) break; // حصة/ضغط: لا نكرر الطلب، ننتقل لـFlux مباشرة
        if (err?.noImage) promptNow = simplifyPromptForRetry(finalPrompt);
        const waitSec = status === 429 ? 20 * attempt : 6 * attempt;
        onAttemptProgress?.(index, totalScenes, attempt + 1, maxAttempts, waitSec);
        const ok = runId
          ? await this.cancellableDelay(waitSec * 1000, runId)
          : await new Promise<boolean>((r) => setTimeout(() => r(true), waitSec * 1000));
        if (!ok) throw new Error('cancelled');
      }
    }

    // عند نفاد حصة صور Gemini (الخطة المجانية): نكمل عبر الخادم بدل رابط Pollinations المباشر
    const quotaLike = lastErr?.exhausted || [429, 403, 404].includes(lastErr?.status);
    if (quotaLike && finalPrompt) return buildFlux();

    throw new Error(`توقف محرك الصور: ${String(lastErr?.message || lastErr)}`);
  }

  /**
   * Main Sequential Processing Loop (Strict 1-Image Sequential Queue + 5s Anti-Rate-Limit Interval):
   */
  async generateSceneSequenceProgressive(
    fullText: string,
    existingScenes: SceneItem[] = [],
    onSceneReady?: (scene: SceneItem, index: number, updatedList: SceneItem[]) => void,
    onProgress?: (current: number, total: number, sentence: string) => void,
    onFallbackContextDetected?: (isFallback: boolean) => void,
    audioDurationOrCustomSentences?: number | string[],
    srtContentOrAudioDuration?: string | number,
    speedOrSrtContent?: number | string,
    calibratedWordsPerSec?: number,
    onAutoPauseConsecutiveFailures?: () => void,
    onAutoPauseTimeout?: () => void
  ): Promise<SceneItem[]> {
    if (!fullText || !fullText.trim()) {
      throw new Error('يرجى إدخال نص أولاً لتوليد صور المشاهد.');
    }

    // 1. Initialize fresh generation session with unique runId
    const runId = this.startGenerationSession();

    // Positional parameter normalization
    let resolvedAudioDuration: number | undefined;
    let resolvedSrtContent: string | undefined;
    let resolvedSpeed: number = 1.0;

    if (typeof audioDurationOrCustomSentences === 'number') {
      resolvedAudioDuration = audioDurationOrCustomSentences;
      if (typeof srtContentOrAudioDuration === 'string') {
        resolvedSrtContent = srtContentOrAudioDuration;
      }
      if (typeof speedOrSrtContent === 'number') {
        resolvedSpeed = speedOrSrtContent;
      }
    } else if (Array.isArray(audioDurationOrCustomSentences)) {
      if (typeof srtContentOrAudioDuration === 'number') {
        resolvedAudioDuration = srtContentOrAudioDuration;
      }
      if (typeof speedOrSrtContent === 'string') {
        resolvedSrtContent = speedOrSrtContent;
      }
    } else {
      if (typeof srtContentOrAudioDuration === 'number') {
        resolvedAudioDuration = srtContentOrAudioDuration;
      } else if (typeof srtContentOrAudioDuration === 'string') {
        resolvedSrtContent = srtContentOrAudioDuration;
      }
      if (typeof speedOrSrtContent === 'string') {
        resolvedSrtContent = speedOrSrtContent;
      } else if (typeof speedOrSrtContent === 'number') {
        resolvedSpeed = speedOrSrtContent;
      }
    }

    onProgress?.(0, 1, '🎬 نانو بانانا AI: جارٍ تحليل وفهم سياق النص بالذكاء الاصطناعي...');

    // Storyboard Engine: Decompose text into 15-second fixed visual scenes with exact duration
    this.decomposeCache.clear();
    const decomposeResult = await this.decomposeInto15sStoryboard(
      fullText,
      resolvedAudioDuration,
      resolvedSrtContent,
      resolvedSpeed,
      calibratedWordsPerSec
    );

    if (this.isStoppedFlag || this.isPausedFlag || this.currentRunId !== runId) {
      return [];
    }

    const storyboardDefs = decomposeResult.scenes;
    const total = storyboardDefs.length;

    if (total === 0) {
      if (this.isStoppedFlag || this.isPausedFlag) return [];
      throw new Error('تعذر تفكيك النص إلى مشاهد بصرية.');
    }

    onFallbackContextDetected?.(decomposeResult.isFallbackContext);

    // Pre-populate state with skeleton cards
    const currentList: SceneItem[] = storyboardDefs.map((def) => ({
      id: `nanobana_placeholder_${def.sceneIndex}_${Date.now()}`,
      sentenceText: def.sentenceText,
      imageUrl: '',
      sceneIndex: def.sceneIndex,
      timeRange: def.timeRange,
      startSec: def.startSec,
      endSec: def.endSec,
      cinematicPrompt: def.cinematicPrompt,
      visualTheme: def.visualTheme,
      isLoading: true,
      isFailed: false,
      retryCount: 0,
      isFallback: def.isFallback || decomposeResult.isFallbackContext
    }));

    onSceneReady?.(currentList[0], 0, [...currentList]);

    // Iterate through ALL scenes strictly 1 by 1
    let sceneCounter = 0;
    let consecutiveFailures = 0;

    for (const def of storyboardDefs) {
      if (this.isStoppedFlag || this.isPausedFlag || this.currentRunId !== runId) {
        break;
      }

      // Check 60-minute timeout
      if (Date.now() - this.queueStartTime > 60 * 60 * 1000) {
        console.warn('[Queue Timeout]: Exceeded 60 minutes. Auto-pausing.');
        this.pauseGeneration();
        onAutoPauseTimeout?.();
        break;
      }

      const sceneIndex = def.sceneIndex;
      const listIndex = sceneCounter;
      sceneCounter++;

      // Check if scene was cancelled individually
      if (this.cancelledSceneIndices.has(sceneIndex)) {
        currentList[listIndex] = {
          ...currentList[listIndex],
          isLoading: false,
          isFailed: true
        };
        onSceneReady?.(currentList[listIndex], listIndex, [...currentList]);
        continue;
      }

      onProgress?.(
        sceneIndex,
        total,
        `مشهد ${sceneIndex}/${total} — محاولة 1/3 — جارٍ التحميل...`
      );

      let generatedScene: SceneItem;
      try {
        generatedScene = await this.generateSingleScene(
          def.sentenceText,
          sceneIndex,
          def.cinematicPrompt,
          def.timeRange,
          def.startSec,
          def.endSec,
          def.visualTheme,
          def.isFallback || decomposeResult.isFallbackContext,
          (sIdx, tCount, attempt, maxAtt, waitSec) => {
            onProgress?.(
              sIdx,
              tCount,
              `مشهد ${sIdx}/${tCount} — محاولة ${attempt}/${maxAtt} — انتظار ${waitSec}ث`
            );
          },
          total,
          runId
        );
      } catch (err: any) {
        console.warn(`[Scene #${sceneIndex} Generation Error]:`, err?.message);
        generatedScene = {
          id: `hfd_scene_${Date.now()}_${sceneIndex}`,
          sentenceText: def.sentenceText,
          imageUrl: '',
          sceneIndex,
          timeRange: def.timeRange || formatTimestampRange((sceneIndex - 1) * 15, sceneIndex * 15),
          startSec: def.startSec,
          endSec: def.endSec,
          cinematicPrompt: def.cinematicPrompt || '',
          visualTheme: def.visualTheme || 'cinematic',
          isLoading: false,
          isFailed: true,
          retryCount: 1,
          isFallback: def.isFallback
        };
      }

      currentList[listIndex] = generatedScene;
      onSceneReady?.(generatedScene, listIndex, [...currentList]);

      if (this.isStoppedFlag || this.isPausedFlag || this.currentRunId !== runId) {
        break;
      }

      // Consecutive failures check: auto-pause after 3 consecutive failures
      if (!generatedScene.imageUrl || generatedScene.isFailed) {
        consecutiveFailures++;
        if (consecutiveFailures >= 3) {
          console.warn('[Queue Auto-Pause]: 3 consecutive scene failures detected.');
          this.pauseGeneration();
          onAutoPauseConsecutiveFailures?.();
          break;
        }
      } else {
        consecutiveFailures = 0;
      }

      // Minimum 5-Second Interval between consecutive scenes to prevent rate-limiting
      if (listIndex < total - 1) {
        onProgress?.(
          sceneIndex,
          total,
          `مشهد ${sceneIndex}/${total} — اكتمال المشهد — فاصل أمان 5ث قبل مشهد ${sceneIndex + 1}`
        );
        const delayOk = await this.cancellableDelay(5000, runId);
        if (!delayOk) break;
      }
    }

    // If stopped, ensure all incomplete scenes have isLoading set to false
    if (this.isStoppedFlag || this.isPausedFlag) {
      for (let i = 0; i < currentList.length; i++) {
        if (!currentList[i].imageUrl && currentList[i].isLoading) {
          currentList[i] = {
            ...currentList[i],
            isLoading: false,
            isFailed: true
          };
        }
      }
    }

    return currentList;
  }

  /**
   * Generates ONLY missing or failed scenes without touching already successful scenes.
   */
  async generateMissingScenesOnly(
    scenes: SceneItem[],
    onSceneReady?: (scene: SceneItem, index: number, updatedList: SceneItem[]) => void,
    onProgress?: (current: number, total: number, sentence: string) => void,
    onAutoPauseConsecutiveFailures?: () => void,
    onAutoPauseTimeout?: () => void
  ): Promise<SceneItem[]> {
    const updatedList = [...scenes];
    const missingIndices = updatedList
      .map((s, idx) => (s.isFailed || !s.imageUrl || s.isLoading ? idx : -1))
      .filter((idx) => idx !== -1);

    const totalMissing = missingIndices.length;
    if (totalMissing === 0) return updatedList;

    const firstMissingScene = updatedList[missingIndices[0]];
    const firstIdx = firstMissingScene?.sceneIndex || 1;
    const resumeLog: SceneDiagnosticLog = {
      id: `diag_resume_${Date.now()}_${firstIdx}`,
      sceneIndex: firstIdx,
      attempt: 1,
      maxAttempts: 5,
      provider: 'Nanobana Queue',
      model: 'Resume',
      durationSec: 0,
      status: 'cached',
      error: `متابعة من المشهد ${firstIdx}`,
      timestamp: new Date().toLocaleTimeString()
    };
    this.addDiagnosticLog(resumeLog);

    const runId = this.startGenerationSession();
    let processedCount = 0;
    let consecutiveFailures = 0;

    for (const idx of missingIndices) {
      if (this.isStoppedFlag || this.isPausedFlag || this.currentRunId !== runId) {
        break;
      }

      // Check 60-minute timeout
      if (Date.now() - this.queueStartTime > 60 * 60 * 1000) {
        console.warn('[Queue Timeout]: Exceeded 60 minutes. Auto-pausing.');
        this.pauseGeneration();
        onAutoPauseTimeout?.();
        break;
      }

      const targetScene = updatedList[idx];
      processedCount++;

      // Check if scene was cancelled individually
      if (this.cancelledSceneIndices.has(targetScene.sceneIndex)) {
        updatedList[idx] = { ...targetScene, isLoading: false, isFailed: true };
        onSceneReady?.(updatedList[idx], targetScene.sceneIndex, [...updatedList]);
        continue;
      }

      // Set target scene to loading
      updatedList[idx] = { ...targetScene, isLoading: true, isFailed: false };
      onSceneReady?.(updatedList[idx], targetScene.sceneIndex, [...updatedList]);

      onProgress?.(
        processedCount,
        totalMissing,
        `مشهد ${targetScene.sceneIndex} (مفقود ${processedCount}/${totalMissing}) — محاولة 1/5...`
      );

      let regenerated: SceneItem;
      try {
        regenerated = await this.generateSingleScene(
          targetScene.sentenceText,
          targetScene.sceneIndex,
          targetScene.cinematicPrompt,
          targetScene.timeRange,
          targetScene.startSec,
          targetScene.endSec,
          targetScene.visualTheme,
          targetScene.isFallback,
          (sIdx, _tCount, attempt, maxAtt, waitSec) => {
            onProgress?.(
              processedCount,
              totalMissing,
              `مشهد ${sIdx} (مفقود ${processedCount}/${totalMissing}) — محاولة ${attempt}/${maxAtt} — انتظار ${waitSec}ث`
            );
          },
          totalMissing,
          runId
        );
      } catch (err: any) {
        console.warn(`[Missing Scene #${targetScene.sceneIndex} Retry Error]:`, err?.message);
        regenerated = {
          ...targetScene,
          isLoading: false,
          isFailed: true,
          retryCount: (targetScene.retryCount || 0) + 1
        };
      }

      updatedList[idx] = regenerated;
      onSceneReady?.(regenerated, targetScene.sceneIndex, [...updatedList]);

      if (this.isStoppedFlag || this.isPausedFlag || this.currentRunId !== runId) {
        break;
      }

      // Consecutive failures check
      if (!regenerated.imageUrl || regenerated.isFailed) {
        consecutiveFailures++;
        if (consecutiveFailures >= 3) {
          console.warn('[Queue Auto-Pause]: 3 consecutive scene failures detected.');
          this.pauseGeneration();
          onAutoPauseConsecutiveFailures?.();
          break;
        }
      } else {
        consecutiveFailures = 0;
      }

      if (processedCount < totalMissing) {
        const delayOk = await this.cancellableDelay(5000, runId);
        if (!delayOk) break;
      }
    }

    if (this.isStoppedFlag || this.isPausedFlag) {
      for (let i = 0; i < updatedList.length; i++) {
        if (!updatedList[i].imageUrl && updatedList[i].isLoading) {
          updatedList[i] = {
            ...updatedList[i],
            isLoading: false,
            isFailed: true
          };
        }
      }
    }

    return updatedList;
  }
}

export const sceneImageService = new SceneImageService();

