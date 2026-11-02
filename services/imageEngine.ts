// HFD Studio - اختيار محرك الصور (تلقائي / Cloudflare / Pollinations) يُحفظ في المتصفح
export type ImgEngine = 'auto' | 'cf' | 'pol';
export const IMG_ENGINES: { id: ImgEngine; icon: string; ar: string; en: string }[] = [
  { id: 'auto', icon: '⚡', ar: 'تلقائي', en: 'Auto' },
  { id: 'cf', icon: '☁️', ar: 'Cloudflare', en: 'Cloudflare' },
  { id: 'pol', icon: '🌸', ar: 'Pollinations', en: 'Pollinations' }
];
const K = 'hfd_img_engine';
const L = 'hfd_img_last_engine';
export const getImgEngine = (): ImgEngine => { try { const v = localStorage.getItem(K); return IMG_ENGINES.some((e) => e.id === v) ? (v as ImgEngine) : 'auto'; } catch { return 'auto'; } };
export const setImgEngine = (v: ImgEngine) => { try { localStorage.setItem(K, v); } catch {} };
export const getLastImgEngine = (): string => { try { return localStorage.getItem(L) || ''; } catch { return ''; } };
export const setLastImgEngine = (v: string) => { try { localStorage.setItem(L, v); } catch {} };
