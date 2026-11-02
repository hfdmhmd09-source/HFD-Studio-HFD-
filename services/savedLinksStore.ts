export interface SavedLink {
  url: string;
  platform: string;
  savedAt: number;
}

const KEY = 'hfd-saved-links';
const MAX = 100;

function read(): SavedLink[] {
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((x: any) => x && typeof x.url === 'string') : [];
  } catch {
    return [];
  }
}

function write(list: SavedLink[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {}
  try {
    window.dispatchEvent(new Event('hfd-links-changed'));
  } catch {}
}

export function listLinks(): SavedLink[] {
  return read();
}

export function saveLink(url: string, platform: string): boolean {
  const u = (url || '').trim();
  if (!u) return false;
  const list = read().filter((x) => x.url !== u);
  list.unshift({ url: u, platform: platform || 'unknown', savedAt: Date.now() });
  write(list);
  return true;
}

export function removeLink(url: string) {
  write(read().filter((x) => x.url !== url));
}

export function clearLinks() {
  write([]);
}
