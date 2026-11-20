// ============================================================================
// HFD Studio - Stock Nature Client Service (المطور v1.0)
// Maps Arabic narration text to high-fidelity nature queries
// Communicates with /api/stock-image (Pexels + Wikimedia Commons proxy)
// ============================================================================

import { matchStem, normalizeArabicLite } from './arabicMatch';

export interface StockNatureResult {
  dataUrl: string;
  source: 'pexels' | 'wikimedia';
  credit: string;
  id: string;
}

export function detectNatureSearchQuery(arabicText: string): string {
  const clean = normalizeArabicLite(arabicText);
  const any = (...stems: string[]) => stems.some((s) => matchStem(clean, s));

  if (any('ليل', 'ليله', 'نجوم', 'نجم', 'كواكب') || clean.includes('سماء الليل')) {
    return 'night sky stars';
  }
  if (any('ماء', 'بحر', 'نهر', 'بحيره', 'شاطي', 'امواج', 'مياه', 'ينبوع')) {
    return 'calm sea water';
  }
  if (any('جبل', 'جبال', 'قمه', 'قمم', 'مرتفعات')) {
    return 'mountains landscape';
  }
  if (any('مطر', 'غابه', 'شجر', 'اشجار', 'رعد', 'غابات', 'اوراق', 'خريف')) {
    return 'rain forest';
  }
  if (any('صحراء', 'رمل', 'رمال', 'كثبان', 'واحه', 'بيداء')) {
    return 'desert dunes';
  }
  if (any('فجر', 'صباح', 'نور', 'شروق', 'ضياء', 'اشراق')) {
    return 'sunrise nature';
  }
  if (any('سماء', 'غيم', 'غيوم', 'سحاب', 'افق', 'سحب')) {
    return 'sky clouds';
  }

  return 'peaceful nature landscape';
}

/**
 * Fetches a stock nature image from the secure backend proxy
 */
export async function fetchNatureStockImage(
  query: string,
  excludeIds: string[] = []
): Promise<StockNatureResult> {
  const res = await fetch('/api/stock-image', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      query: query || 'peaceful nature landscape',
      excludeIds
    })
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP ${res.status}`);
  }

  const data = await res.json();
  if (!data?.dataUrl) {
    throw new Error('Invalid image payload from stock server');
  }

  return {
    dataUrl: data.dataUrl,
    source: data.source || 'wikimedia',
    credit: data.credit || 'Wikimedia Commons',
    id: String(data.id || Date.now())
  };
}

/** كلمات البحث عن فيديو متحرك مناسب للنص (طبيعة أو إسلامي) */
export function detectMotionQuery(arabicText: string, category: 'nature' | 'islamic' = 'nature'): string {
  const clean = normalizeArabicLite(arabicText);
  const any = (...stems: string[]) => stems.some((s) => matchStem(clean, s));

  if (category === 'islamic') {
    if (any('كعبه', 'حج', 'عمره', 'مكه', 'طواف')) return 'kaaba mecca';
    if (any('قران', 'مصحف', 'ايه', 'تلاوه', 'كتاب')) return 'quran book';
    if (any('ليل', 'ليله', 'نجوم', 'تهجد', 'قيام')) return 'mosque night';
    if (any('رمضان', 'صيام', 'فانوس', 'افطار')) return 'ramadan lantern';
    return 'mosque';
  }
  if (any('نهر', 'جدول', 'شلال', 'ينبوع')) return 'river stream';
  if (any('بحر', 'امواج', 'شاطي', 'موج', 'محيط')) return 'ocean waves';
  if (any('ليل', 'ليله', 'نجوم', 'نجم', 'كواكب')) return 'night sky stars timelapse';
  if (any('سحاب', 'غيم', 'غيوم', 'سحب', 'سماء', 'افق')) return 'clouds sky timelapse';
  if (any('مطر', 'رعد', 'غابه', 'شجر', 'اشجار', 'غابات')) return 'forest rain';
  if (any('جبل', 'جبال', 'قمه', 'قمم')) return 'mountains clouds';
  if (any('صحراء', 'رمل', 'رمال', 'كثبان', 'واحه')) return 'desert dunes';
  if (any('فجر', 'صباح', 'شروق', 'نور', 'ضياء')) return 'sunrise timelapse';
  if (any('ماء', 'مياه')) return 'river stream';
  return 'nature landscape';
}

/** يعيد رابط الفيديو للمشاهد المحفوظة (الرابط لا يُحفظ؛ stockId يكفي والخادم يعيد التنزيل إن فُقد الملف) */
export function restoreStockVideos<T extends { stockId?: string; genSource?: string; videoUrl?: string }>(items: T[]): T[] {
  return (items || []).map((s) => (s && s.genSource === 'video' && s.stockId && /^(\d+|ai_[a-f0-9]{16})$/.test(s.stockId) && !s.videoUrl
    ? { ...s, videoUrl: s.stockId.startsWith('ai_') ? `/api/ai-video/file/${s.stockId}.mp4` : `/api/stock-video/file/${s.stockId}.mp4` } : s));
}

/** يجلب فيديو قصيراً من الخادم (Pixabay) ويعيد رابطاً من نفس النطاق */
export async function fetchStockVideo(
  query: string,
  excludeIds: string[] = []
): Promise<{ url: string; id: string; credit: string }> {
  const res = await fetch('/api/stock-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, excludeIds })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.url) throw new Error(data?.error || `HTTP ${res.status}`);
  return { url: String(data.url), id: String(data.id), credit: String(data.credit || 'Pixabay') };
}
