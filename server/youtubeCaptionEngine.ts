// HFD Studio - جلب ترجمات يوتيوب مباشرة (innertube / صفحة المشاهدة / timedtext) + خدمة API اختيارية
import { parseSubs, cleanSub, SubItem } from './subtitleParser';
import { diag } from './ytDlpSetup';
import { getKey } from './userKeys';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const AV = process.env.YT_ANDROID_VERSION || '20.10.38';
const WV = process.env.YT_WEB_VERSION || '2.20250312.04.00';
const CONSENT = 'CONSENT=YES+1; SOCS=CAI';

export type Track = { baseUrl: string; languageCode: string; kind?: string };
export type YtInfo = { title: string; author: string; isLive: boolean; lengthSeconds: number; tracks: Track[] };

const http = (url: string, init: any = {}) => {
  const { timeout = 12000, ...rest } = init;
  return fetch(url, { ...rest, signal: AbortSignal.timeout(timeout) });
};

/** اليدوي بلغة الطلب > الآلي بها > عربي > إنجليزي > أي مسار */
export function pickTrack(tracks: Track[], lang: string): Track | null {
  const ok = (tracks || []).filter((t) => t && t.baseUrl);
  if (!ok.length) return null;
  const by = (p: (t: Track) => boolean) => ok.find((t) => t.kind !== 'asr' && p(t)) || ok.find(p);
  const c = (t: Track) => String(t.languageCode || '');
  return by((t) => c(t) === lang) || by((t) => c(t).startsWith(lang)) || by((t) => c(t).startsWith('ar')) || by((t) => c(t).startsWith('en')) || ok[0];
}

async function downloadTrack(track: Track): Promise<SubItem[]> {
  const base = track.baseUrl.replace(/&fmt=[^&]*/g, '');
  for (const suffix of ['&fmt=json3', '']) {
    try {
      const r = await http(base + suffix, { headers: { 'User-Agent': UA, 'Accept-Language': 'ar,en;q=0.8' }, timeout: 20000 });
      if (!r.ok) continue;
      const items = parseSubs(await r.text());
      if (items.length) return items;
    } catch {}
  }
  return [];
}

async function playerRequest(videoId: string, client: 'ANDROID' | 'WEB'): Promise<any> {
  const a = client === 'ANDROID';
  const r = await http('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': a ? `com.google.android.youtube/${AV} (Linux; U; Android 11) gzip` : UA,
      'X-YouTube-Client-Name': a ? '3' : '1',
      'X-YouTube-Client-Version': a ? AV : WV,
      Origin: 'https://www.youtube.com',
      Cookie: CONSENT
    },
    body: JSON.stringify({
      context: { client: a ? { clientName: 'ANDROID', clientVersion: AV, androidSdkVersion: 30, osName: 'Android', osVersion: '11', hl: 'en', gl: 'US' } : { clientName: 'WEB', clientVersion: WV, hl: 'en', gl: 'US' } },
      videoId,
      contentCheckOk: true,
      racyCheckOk: true
    }),
    timeout: 12000
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

/** معلومات الفيديو (العنوان، المدة، هل هو بث جارٍ، مسارات الترجمة) من innertube */
export async function getYtInfo(videoId: string): Promise<YtInfo> {
  let best: YtInfo | null = null;
  let err = 'no info';
  for (const client of ['ANDROID', 'WEB'] as const) {
    try {
      const j = await playerRequest(videoId, client);
      const vd = j?.videoDetails || {};
      const info: YtInfo = {
        title: vd.title || '',
        author: vd.author || '',
        isLive: !!vd.isLive,
        lengthSeconds: parseInt(vd.lengthSeconds || '0', 10) || 0,
        tracks: j?.captions?.playerCaptionsTracklistRenderer?.captionTracks || []
      };
      if (info.tracks.length) return info;
      if (!best && (info.title || info.lengthSeconds)) best = info;
      err = `${client}: ${j?.playabilityStatus?.status || 'no tracks'}`;
    } catch (e: any) {
      err = `${client}: ${String(e?.message || e).slice(0, 40)}`;
    }
  }
  if (best) return best;
  diag['innertube'] = err;
  throw new Error(err);
}

export async function captionsFromInfo(info: YtInfo, lang: string): Promise<SubItem[]> {
  const t = pickTrack(info.tracks, lang);
  return t ? downloadTrack(t) : [];
}

/** يقرأ مصفوفة JSON بعد مفتاح معيّن مع موازنة الأقواس (الـ regex الكسول ينقطع عند أول ]) */
function jsonArrayAfter(text: string, key: string): any[] | null {
  const k = text.indexOf(key);
  if (k === -1) return null;
  const st = text.indexOf('[', k);
  if (st === -1) return null;
  let depth = 0;
  let inStr = false;
  for (let i = st; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (c === '\\') i++;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '[') depth++;
    else if (c === ']' && --depth === 0) {
      try { return JSON.parse(text.slice(st, i + 1)); } catch { return null; }
    }
  }
  return null;
}

export async function fetchViaWatchPage(videoId: string, lang: string): Promise<SubItem[]> {
  const r = await http(`https://www.youtube.com/watch?v=${videoId}&hl=en&bpctr=9999999999&has_verified=1`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9', Cookie: CONSENT },
    timeout: 15000
  });
  const tracks = jsonArrayAfter(await r.text(), '"captionTracks":') as Track[] | null;
  const t = tracks && pickTrack(tracks, lang);
  if (!t) throw new Error('watch: no tracks');
  const items = await downloadTrack({ ...t, baseUrl: t.baseUrl.replace(/\\u0026/g, '&') });
  if (!items.length) throw new Error('watch: empty');
  return items;
}

export async function fetchViaTimedText(videoId: string, lang: string): Promise<SubItem[]> {
  const job = async (l: string, kind: string): Promise<SubItem[]> => {
    const r = await http(`https://www.youtube.com/api/timedtext?v=${videoId}&lang=${l}${kind}&fmt=json3`, { headers: { 'User-Agent': UA }, timeout: 10000 });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const items = parseSubs(await r.text());
    if (!items.length) throw new Error('empty');
    return items;
  };
  // الأولوية للغة المطلوبة (لا يفوز أسرع مسار بلغة أخرى)؛ التوازي داخل اللغة الواحدة فقط (يدوي/تلقائي)
  for (const l of Array.from(new Set([lang, 'ar', 'en', 'fr']))) {
    try { return await Promise.any([job(l, ''), job(l, '&kind=asr')]); } catch { /* جرّب اللغة التالية */ }
  }
  throw new Error('timedtext: no track');
}

/** خدمة API مختصة اختيارية (Supadata): تعمل فقط إن وُضع SUPADATA_API_KEY في Secrets. mode=native: لا تفريغ بالذكاء الاصطناعي */
export async function fetchViaApi(videoId: string, lang: string): Promise<SubItem[]> {
  const key = getKey('supadata');
  if (!key) throw new Error('no key');
  const headers = { 'x-api-key': key };
  const url = `https://api.supadata.ai/v1/transcript?url=${encodeURIComponent('https://www.youtube.com/watch?v=' + videoId)}&lang=${encodeURIComponent(lang)}&text=false&mode=native`;
  let r = await http(url, { headers, timeout: 25000 });
  if (!r.ok && r.status !== 202) throw new Error('API HTTP ' + r.status);
  let j: any = await r.json();
  // مهمة غير متزامنة (فيديو طويل): نستعلم حتى 40 ثانية
  const jobId = j?.jobId;
  for (let n = 0; jobId && n < 27 && !Array.isArray(j?.content); n++) {
    await new Promise((res) => setTimeout(res, 1500));
    r = await http(`https://api.supadata.ai/v1/transcript/${encodeURIComponent(jobId)}`, { headers, timeout: 15000 });
    j = await r.json();
    if (j?.status === 'failed') throw new Error('API job failed');
  }
  const c = j?.content;
  if (Array.isArray(c)) {
    const items = c
      .map((x: any) => ({ text: cleanSub(String(x?.text || '')), offset: Number(x?.offset) || 0, duration: Number(x?.duration) || 2000 }))
      .filter((x: SubItem) => x.text);
    if (items.length) return items;
  }
  throw new Error('API empty');
}
