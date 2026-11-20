// مقاسات الفيديو: سجل واحد عام (الضلع الأقصر دائماً 720 ليبقى حجم الخطوط والعناصر متناسقاً)
export interface AspectDef { id: string; label: string; icon: string; w: number; h: number; }
export const ASPECTS: AspectDef[] = [
  { id: '9:16', label: '9:16', icon: '📱', w: 720, h: 1280 },
  { id: '4:5', label: '4:5', icon: '🖼', w: 720, h: 900 },
  { id: '1:1', label: '1:1', icon: '⬜', w: 720, h: 720 },
  { id: '16:9', label: '16:9', icon: '🖥', w: 1280, h: 720 },
];
const KEY = 'hfd_aspect';
export const findAspect = (id?: string | null): AspectDef => ASPECTS.find((a) => a.id === id) || ASPECTS[0];
export const getAspectId = (): string => {
  try { return findAspect(localStorage.getItem(KEY)).id; } catch { return ASPECTS[0].id; }
};
// جملة تركيب لكل شكل (للنماذج التي لا تقبل الأبعاد مثل Cloudflare)
export const ASPECT_COMP: Record<string, string> = {
  '9:16': 'vertical 9:16 portrait composition',
  '4:5': '4:5 portrait composition',
  '1:1': 'square 1:1 composition',
  '16:9': 'wide horizontal 16:9 landscape composition',
};
// نسخة الشكل في كوكي للخادم (احتياط إن تعذّر تعديل fetch)
export const syncAspectCookie = (id?: string) => {
  try {
    const sec = typeof location !== 'undefined' && location.protocol === 'https:' ? '; SameSite=None; Secure' : '; SameSite=Lax';
    document.cookie = `hfd_aspect=${encodeURIComponent(findAspect(id ?? getAspectId()).id)}; path=/; max-age=7776000${sec}`;
  } catch {}
};
export const setAspectId = (id: string) => { try { localStorage.setItem(KEY, findAspect(id).id); } catch {} syncAspectCookie(id); };
