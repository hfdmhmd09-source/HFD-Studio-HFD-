const live = new Set<string>();
export const makeUrl = (b: Blob): string => { const u = URL.createObjectURL(b); live.add(u); return u; };
export const releaseUrls = (urls: (string | undefined)[]) => urls.forEach(u => { if (u && live.delete(u)) URL.revokeObjectURL(u); });
