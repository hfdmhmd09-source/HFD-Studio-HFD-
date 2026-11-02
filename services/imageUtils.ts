// shared helper for CORS image loading with proxy fallback
export function loadImageCors(src: string, timeoutMs = 12000): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    let proxied = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const tm = setTimeout(() => resolve(img.naturalWidth > 0 ? img : null), timeoutMs);
    img.onload = () => { clearTimeout(tm); resolve(img); };
    img.onerror = () => {
      if (!proxied && /^https?:/.test(src)) {
        proxied = true;
        img.src = '/api/img-proxy?u=' + encodeURIComponent(src);
      } else { clearTimeout(tm); resolve(null); }
    };
    img.src = src;
  });
}

export function compressImageUrl(url: string, maxWidth = 800, quality = 0.8): Promise<string | null> {
  return new Promise((resolve) => {
    if (!url || url.startsWith('data:')) return resolve(url);
    loadImageCors(url, 8000).then((img) => {
      if (!img) return resolve(url);
      try {
        const canvas = document.createElement('canvas');
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(url);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(url);
      }
    });
  });
}
