export interface SceneKindInfo { icon: string; text: string }

const AR: Record<string, SceneKindInfo> = {
  'islamic-stock': { icon: '🕌', text: 'صور إسلامية حقيقية' },
  'islamic-draw': { icon: '🎨', text: 'خلفيات إسلامية مرسومة' },
  nature: { icon: '🌿', text: 'صور طبيعية حقيقية' },
  custom: { icon: '🖼️', text: 'صورة من الاستوديو' },
  picsum: { icon: '🎲', text: 'صور عشوائية (فوري)' },
  flux: { icon: '🎨', text: 'ذكاء اصطناعي خارجي (Flux)' },
  ai: { icon: '✨', text: 'ذكاء اصطناعي (Gemini)' },
  video: { icon: '🎞️', text: 'خلفية متحركة' }
};
const EN: Record<string, SceneKindInfo> = {
  'islamic-stock': { icon: '🕌', text: 'Real Islamic photos' },
  'islamic-draw': { icon: '🎨', text: 'Drawn Islamic backgrounds' },
  nature: { icon: '🌿', text: 'Real nature photos' },
  custom: { icon: '🖼️', text: 'Gallery photo' },
  picsum: { icon: '🎲', text: 'Random photos (instant)' },
  flux: { icon: '🎨', text: 'External AI (Flux)' },
  ai: { icon: '✨', text: 'AI (Gemini)' },
  video: { icon: '🎞️', text: 'Motion background' }
};

function keyOf(kind?: string, isCustom?: boolean, genSource?: string): string {
  if (isCustom) return 'custom';
  if (kind) return kind;
  if (genSource) return genSource;
  return 'ai';
}

export function sceneKindLabel(kind: string | undefined, lang: string, isCustom?: boolean, genSource?: string): SceneKindInfo {
  const m = lang === 'ar' ? AR : EN;
  return m[keyOf(kind, isCustom, genSource)] || m.ai;
}

// ملخص نوع التوليد لكل المشاهد: نوع واحد أو «مختلط»
export function summarizeSceneKinds(items: Array<{ bgKind?: string; isCustom?: boolean; genSource?: string }>, lang: string): string {
  const kinds = new Set(items.map((s) => keyOf(s.bgKind, s.isCustom, s.genSource)));
  if (kinds.size === 0) return '';
  if (kinds.size === 1) {
    const i = (lang === 'ar' ? AR : EN)[Array.from(kinds)[0]] || (lang === 'ar' ? AR : EN).ai;
    return i.icon + ' ' + i.text;
  }
  return lang === 'ar' ? '🔀 أنواع مختلطة' : '🔀 Mixed types';
}
