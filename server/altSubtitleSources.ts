import { diag } from './ytDlpSetup';

/**
 * مصادر بديلة مستقلة لترجمات يوتيوب (Piped / Invidious).
 * تُجرَّب كلها بالتوازي ويُعاد أول نص ينجح. أي فشل لا يوقف شيئاً.
 */
const envList = (n: string) => (process.env[n] || '').split(',').map((x) => x.trim().replace(/\/+$/, '')).filter((x) => /^https?:\/\//.test(x));
const PIPED = [...envList('ALT_PIPED_INSTANCES'), 'https://pipedapi.kavin.rocks', 'https://pipedapi.adminforge.de', 'https://api.piped.private.coffee'];
const INVIDIOUS = [...envList('ALT_INVIDIOUS_INSTANCES'), 'https://inv.nadeko.net', 'https://yewtu.be', 'https://invidious.nerdvpn.de'];

type Sub = { code: string; url: string };

function pick(list: Sub[], lang: string): Sub | null {
  const ok = list.filter((s) => s && s.url);
  if (ok.length === 0) return null;
  return (
    ok.find((s) => s.code === lang) ||
    ok.find((s) => String(s.code || '').startsWith('ar')) ||
    ok.find((s) => String(s.code || '').startsWith('en')) ||
    ok[0]
  );
}

async function getText(url: string): Promise<string> {
  const r = await fetch(url, { signal: AbortSignal.timeout(7000), headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.text();
}

async function viaPiped(base: string, id: string, lang: string): Promise<string> {
  const j = JSON.parse(await getText(`${base}/streams/${id}`));
  const subs: Sub[] = (Array.isArray(j?.subtitles) ? j.subtitles : []).map((x: any) => ({ code: x.code, url: x.url }));
  const s = pick(subs, lang);
  if (!s) throw new Error('no subs');
  return getText(s.url);
}

async function viaInvidious(base: string, id: string, lang: string): Promise<string> {
  const j = JSON.parse(await getText(`${base}/api/v1/captions/${id}`));
  const caps: Sub[] = (Array.isArray(j?.captions) ? j.captions : []).map((x: any) => ({
    code: x.language_code,
    url: x.url
  }));
  const s = pick(caps, lang);
  if (!s) throw new Error('no subs');
  return getText(s.url.startsWith('http') ? s.url : base + s.url);
}

export async function fetchAltSubtitlePayload(videoId: string, lang: string = 'ar'): Promise<string | null> {
  const tasks: Promise<string>[] = [
    ...PIPED.map((b) => viaPiped(b, videoId, lang)),
    ...INVIDIOUS.map((b) => viaInvidious(b, videoId, lang))
  ];
  try {
    const text = await Promise.any(tasks);
    if (text && text.trim().length > 20) return text;
  } catch {}
  diag['مصادر بديلة'] = 'فشلت';
  return null;
}
