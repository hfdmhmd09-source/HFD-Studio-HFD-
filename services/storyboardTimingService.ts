// ============================================================================
// HFD Studio - Storyboard Timing & Duration Synchronization Service (المطور v10)
// خوارزمية الحساب الزمني الديناميكي الصارم والمزامنة التلقائية للمشاهد
// يقوم بحساب الفترات الزمنية ديناميكياً (15ث، 20ث، 35ث، 75ث) لمنع تكدس مئات الصور
// مجهز ومربوط بنسبة 100% مع محركات السيرفر والعميل لتأمين الذاكرة المؤقتة
// ============================================================================

export interface TimedSrtEntry {
  start: number;
  end: number;
  text: string;
}

/**
 * دالة تحليل نصوص ملفات الترجمة SRT وتحويلها إلى مدخلات زمنية دقيقة
 */
export function parseSrtTimedEntries(srt: string): TimedSrtEntry[] {
  if (!srt || !srt.trim()) return [];
  const entries: TimedSrtEntry[] = [];
  const blocks = srt.trim().split(/\n\s*\n/);

  for (const block of blocks) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;

    const timeLine = lines.find((l) => l.includes('-->'));
    if (!timeLine) continue;

    const parts = timeLine.split('-->').map((s) => s.trim());
    if (parts.length !== 2) continue;

    const parseTc = (tc: string): number => {
      const match = tc.match(/(\d+):(\d+):(\d+)[,.](\d+)/);
      if (!match) return 0;
      return (
        parseInt(match[1], 10) * 3600 +
        parseInt(match[2], 10) * 60 +
        parseInt(match[3], 10) +
        parseInt(match[4], 10) / 1000
      );
    };

    const start = parseTc(parts[0]);
    const end = parseTc(parts[1]);

    const textLines = lines.filter((l) => !/^\d+$/.test(l) && !l.includes('-->'));
    const text = textLines.join(' ').trim();
    if (text) {
      entries.push({ start, end, text });
    }
  }

  return entries;
}

/**
 * جلب التوقيت النهائي لآخر سطر ترجمة في ملف SRT
 */
export function getLastSrtTimestamp(srtContent?: string | null): number | null {
  if (!srtContent) return null;
  const entries = parseSrtTimedEntries(srtContent);
  if (entries.length === 0) return null;
  const lastEnd = entries[entries.length - 1].end;
  return lastEnd > 0 ? Math.round(lastEnd) : null;
}

/**
 * دالة تنظيف الكلمات المحكية واستبعاد توجيهات المخرج وعلامات التشكيل
 */
export function getCleanSpeechWords(text: string): string[] {
  if (!text) return [];
  let cleaned = text
    .replace(/\[[\s\S]*?\]/g, ' ')
    .replace(/\([\s\S]*?\)/g, ' ');

  // التشكيل وعلامات القرآن
  cleaned = cleaned.replace(/[\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g, '');

  // التطويل / الكشيدة
  cleaned = cleaned.replace(/\u0640/g, '');

  // علامات الترقيم والرموز
  cleaned = cleaned.replace(/[.,/#!$%\^&\*;:{}=\-_`~()؟،؛!?:«»"'\[\]…—]/g, ' ');

  return cleaned.split(/\s+/).map((w) => w.trim()).filter(Boolean);
}

/**
 * تنسيق المدى الزمني بالدقائق والثواني "MM:SS - MM:SS"
 */
export function formatTimestampRange(startSec: number, endSec: number): string {
  const pad = (n: number) => Math.floor(Math.max(0, n)).toString().padStart(2, '0');
  const startMin = Math.floor(startSec / 60);
  const startRem = Math.floor(startSec % 60);
  const endMin = Math.floor(endSec / 60);
  const endRem = Math.floor(endSec % 60);
  return `${pad(startMin)}:${pad(startRem)} - ${pad(endMin)}:${pad(endRem)}`;
}

/**
 * تنسيق الثواني إلى نسق MM:SS
 */
export function formatSecondsToMMSS(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const s = Math.round(seconds);
  const min = Math.floor(s / 60);
  const rem = s % 60;
  return `${min.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
}

/**
 * دالة تحديد الفاصل الزمني الديناميكي الصارم للمشاهد وفقاً لطول المحتوى:
 * - < 180 ثانية: 15 ثانية
 * - 180 - 299 ثانية: 20 ثانية
 * - 300 - 599 ثانية: 25 ثانية
 * - 600 - 899 ثانية: 30 ثانية
 * - 900 - 1199 ثانية: 35 ثانية
 * - 1200 - 1799 ثانية: 40 ثانية
 * - >= 1800 ثانية: 60 ثانية
 */
export function getDynamicSceneInterval(durationSec: number): number {
  const d = Math.max(0, durationSec || 0);
  if (d < 180) return 15;
  if (d < 300) return 20;
  if (d < 600) return 25;
  if (d < 900) return 30;
  if (d < 1200) return 35;
  if (d < 1800) return 40;
  return 60;
}

/**
 * دالة مساعدة موحدة لحساب الفاصل الزمني الديناميكي (Alias)
 */
export const getDynamicInterval = getDynamicSceneInterval;

/** المشهد النشط عند الزمن t: بالتوقيت (startSec/endSec) إن وُجد، وإلا بفاصل ثابت. المعاينة والتصدير يستعملان هذه الدالة نفسها */
export function getSceneIndexAtTime(
  t: number,
  items: ({ startSec?: number; endSec?: number } | string)[],
  totalDuration: number
): number {
  if (!items || items.length === 0) return 0;
  const first = items[0];
  if (typeof first !== 'string' && first.startSec !== undefined) {
    const idx = (items as { startSec?: number; endSec?: number }[]).findIndex(
      (i) => t >= (i.startSec ?? 0) && t < (i.endSec ?? Infinity)
    );
    return idx !== -1 ? idx : items.length - 1;
  }
  return Math.min(Math.floor(t / getDynamicSceneInterval(totalDuration)), items.length - 1);
}

export interface DurationResolutionInfo {
  duration: number;
  source: 'audio' | 'srt' | 'text_estimate';
  sceneCount: number;
  sceneInterval: number;
  formattedDuration: string;
}

/**
 * حساب تفاصيل المدة الزمنية وعدد المشاهد بدقة متناهية وفقاً للفواصل الديناميكية
 */
export function resolveDurationDetails(
  audioDuration?: number | null,
  srtContent?: string | null,
  rawText?: string | null,
  speed: number = 1.0,
  calibratedWordsPerSec: number = 2.3
): DurationResolutionInfo {
  // الأولوية الأولى (أ): مدة الصوت الفعلية المباشرة
  if (typeof audioDuration === 'number' && !isNaN(audioDuration) && audioDuration > 1) {
    const duration = Math.ceil(audioDuration);
    const sceneInterval = getDynamicSceneInterval(duration);
    return {
      duration,
      source: 'audio',
      sceneInterval,
      sceneCount: calculateSceneCount(duration, sceneInterval),
      formattedDuration: formatSecondsToMMSS(duration)
    };
  }

  // الأولوية الثانية (ب): آخر ختم زمني في ملف SRT
  const srtDuration = getLastSrtTimestamp(srtContent);
  if (srtDuration && srtDuration > 1) {
    const duration = Math.ceil(srtDuration);
    const sceneInterval = getDynamicSceneInterval(duration);
    return {
      duration,
      source: 'srt',
      sceneInterval,
      sceneCount: calculateSceneCount(duration, sceneInterval),
      formattedDuration: formatSecondsToMMSS(duration)
    };
  }

  // الأولوية الثالثة (ج): تقدير الكلمات المحكية الصافية
  const words = getCleanSpeechWords(rawText || '');
  const wordsCount = words.length;
  const userSpeed = typeof speed === 'number' && speed > 0 ? speed : 1.0;
  const baseRate =
    typeof calibratedWordsPerSec === 'number' &&
    calibratedWordsPerSec >= 0.5 &&
    calibratedWordsPerSec <= 6.0
      ? calibratedWordsPerSec
      : 2.3;

  const effectiveRate = baseRate * userSpeed;
  const duration = Math.max(15, Math.ceil(wordsCount / effectiveRate));
  const sceneInterval = getDynamicSceneInterval(duration);
  return {
    duration,
    source: 'text_estimate',
    sceneInterval,
    sceneCount: calculateSceneCount(duration, sceneInterval),
    formattedDuration: formatSecondsToMMSS(duration)
  };
}

/**
 * استخراج المدة الفعالة الحقيقية
 */
export function resolveEffectiveDuration(
  audioDuration?: number | null,
  srtContent?: string | null,
  rawText?: string | null,
  speed: number = 1.0,
  calibratedWordsPerSec: number = 2.3
): number {
  return resolveDurationDetails(audioDuration, srtContent, rawText, speed, calibratedWordsPerSec).duration;
}

/**
 * حساب إجمالي عدد المشاهد بناءً على الفاصل الزمني الديناميكي
 */
export function calculateSceneCount(effectiveDuration: number, customInterval?: number): number {
  const duration = Math.max(1, effectiveDuration || 1);
  const interval = (typeof customInterval === 'number' && customInterval > 0)
    ? customInterval
    : getDynamicSceneInterval(duration);
  return Math.max(1, Math.ceil(duration / interval));
}

/**
 * معايرة سرعة التحدث بناءً على الصوت الحقيقي الأخير
 */
export function calibrateSpeechRate(
  audioDuration: number,
  rawText: string,
  speed: number = 1.0
): number | null {
  if (audioDuration <= 1 || !rawText) return null;
  const words = getCleanSpeechWords(rawText);
  if (words.length === 0) return null;

  const userSpeed = typeof speed === 'number' && speed > 0 ? speed : 1.0;
  const baseRate = words.length / (audioDuration * userSpeed);
  if (baseRate >= 0.5 && baseRate <= 6.0) {
    return Math.round(baseRate * 100) / 100;
  }
  return null;
}

/**
 * مزامنة توقيت المشاهد ديناميكياً ليتطابق مع المدة الإجمالية والفاصل الزمني الديناميكي:
 * - كل مشهد يأخذ (sceneInterval) ثانية ما عدا المشهد الأخير الذي ينتهي بالمدة الدقيقة
 * - حماية أمان صارمة تضمن نهاية المشهد الأخير بدقة عند effectiveDuration
 */
export function synchronizeScenesTiming<T extends {
  sceneIndex: number;
  timeRange?: string;
  startSec?: number;
  endSec?: number;
  [key: string]: any;
}>(
  existingScenes: T[],
  effectiveDuration: number,
  createPlaceholder?: (sceneIndex: number, startSec: number, endSec: number, timeRange: string) => T,
  customInterval?: number
): T[] {
  if (!existingScenes || existingScenes.length === 0) return [];

  const interval = (typeof customInterval === 'number' && customInterval > 0)
    ? customInterval
    : getDynamicSceneInterval(effectiveDuration);
  const targetCount = calculateSceneCount(effectiveDuration, interval);
  const updated: T[] = [];

  for (let i = 0; i < targetCount; i++) {
    const startSec = i * interval;
    const endSec = (i === targetCount - 1) ? effectiveDuration : (i + 1) * interval;
    const timeRange = formatTimestampRange(startSec, endSec);

    if (i < existingScenes.length) {
      updated.push({
        ...existingScenes[i],
        sceneIndex: i + 1,
        startSec,
        endSec,
        timeRange
      });
    } else if (createPlaceholder) {
      updated.push(createPlaceholder(i + 1, startSec, endSec, timeRange));
    }
  }

  // Safety Integrity Check:
  // التأكد الصارم من أن المشهد الأخير ينتهي عند المدة الفعلية بالتمام
  if (updated.length > 0) {
    const last = updated[updated.length - 1];
    if (effectiveDuration > last.startSec) {
      last.endSec = effectiveDuration;
      last.timeRange = formatTimestampRange(last.startSec, effectiveDuration);
    }
  }

  return updated;
}
