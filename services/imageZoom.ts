// services/imageZoom.ts — فتح صورة مكبّرة بملء الشاشة من أي مكان (النافذة تُركَّب مرة واحدة في App)
export type ZoomReq = { src: string; title?: string };
let listener: ((r: ZoomReq) => void) | null = null;

export function setZoomListener(fn: ((r: ZoomReq) => void) | null): () => void {
  listener = fn;
  return () => { if (listener === fn) listener = null; };
}

// يعيد false إن لم تكن النافذة مركّبة أو لا توجد صورة
export function openImageZoom(src: string | undefined | null, title?: string): boolean {
  if (!listener || !src) return false;
  listener({ src, title });
  return true;
}
