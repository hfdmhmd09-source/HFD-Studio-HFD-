// HFD Studio - خوادم الصوت المجانية: سجل عام لمحركات (Edge/Polly/Google/Azure) + سلسلة تلقائية + اختيار خادم محدد
import type { Express, Request, Response } from 'express';
import { getKey } from './userKeys';
import { cfAddVoice } from './cfImage';

export type TtsReq = { text: string; voice: string; gender: 'm' | 'f'; lang: string; rank: number; pick: string };
export type TtsProvider = {
  id: string; label: string; desc: string;
  group: 'free' | 'key';          // free = بلا مفتاح، key = يحتاج مفتاحاً (طبقة مجانية)
  needsKey: boolean;
  dialects: boolean;              // هل يدعم لهجات منفصلة لنفس اللغة
  catalog?: 'edge';               // يستعمل كتالوج أصوات Edge كما هو
  voices?: (lang: string) => [string, string][]; // أصوات اللغة (معرّف، وصف)
  hasLang: (lang: string) => boolean;
  ready: () => boolean;           // جاهز (المفتاح موجود إن لزم)
  maxConc?: number;               // أقصى طلبات متزامنة للخادم (لتفادي الحجب بالضغط)
  run: (r: TtsReq) => Promise<Buffer>;
};

const PROVIDERS = new Map<string, TtsProvider>();
const AUTO_ORDER = ['azure', 'edge', 'cloudflare', 'google']; // التلقائي: الأجود أولاً (Azure يعمل فقط إن وُجد المفتاح)
const UI_ORDER = ['google', 'edge', 'cloudflare', 'azure']; // ترتيب النافذة: بلا مفتاح ثم بمفتاح
const COOL_MS = 5 * 60 * 1000;
const down = new Map<string, number>();
const UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36';

export function registerTtsProvider(p: TtsProvider) { PROVIDERS.set(p.id, p); }
export const getTtsProvider = (id: string) => PROVIDERS.get(id);

export function splitForTts(text: string, max: number): string[] {
  const out: string[] = [];
  let cur = '';
  const push = () => { if (cur.trim()) out.push(cur.trim()); cur = ''; };
  const sents = text.replace(/\s+/g, ' ').trim().match(/[^.!?؟۔。;؛]+[.!?؟۔。;؛]*\s*/g) || [text];
  for (const s of sents) {
    if (s.length > max) {
      push();
      for (const w of s.split(' ')) { if ((cur + ' ' + w).length > max) push(); cur = cur ? cur + ' ' + w : w; }
      push();
    } else if ((cur + s).length > max) { push(); cur = s; } else cur += s;
  }
  push();
  return out.flatMap((c) => (c.length > max ? c.match(new RegExp(`.{1,${max}}`, 'gs')) || [] : [c]));
}

const isMp3 = (b: Buffer) => b.length > 500 && ((b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0));
const isWav = (b: Buffer) => b.length > 44 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WAVE';
// يدمج عدة ملفات WAV (نفس الصيغة) في ملف واحد سليم الترويسة
function joinWav(parts: Buffer[]): Buffer {
  if (parts.length === 1) return parts[0];
  let fmt: Buffer | null = null;
  const pcm: Buffer[] = [];
  for (const b of parts) {
    let o = 12;
    while (o + 8 <= b.length) {
      const id = b.toString('latin1', o, o + 4);
      const sz = b.readUInt32LE(o + 4);
      const end = id === 'data' ? Math.min(b.length, o + 8 + sz) : o + 8 + sz;
      if (id === 'fmt ' && !fmt) fmt = b.subarray(o + 8, end);
      if (id === 'data') { pcm.push(b.subarray(o + 8, end)); break; }
      o = end + (sz % 2);
    }
  }
  if (!fmt) throw new Error('WAV بلا fmt');
  const data = Buffer.concat(pcm);
  const h = Buffer.alloc(44 + fmt.length - 16);
  h.write('RIFF', 0, 'latin1'); h.writeUInt32LE(h.length - 8 + data.length, 4); h.write('WAVE', 8, 'latin1');
  h.write('fmt ', 12, 'latin1'); h.writeUInt32LE(fmt.length, 16); fmt.copy(h, 20);
  h.write('data', 20 + fmt.length, 'latin1'); h.writeUInt32LE(data.length, 24 + fmt.length);
  return Buffer.concat([h, data]);
}

async function getMp3(url: string, headers: Record<string, string> = {}): Promise<Buffer> {
  const r = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const b = Buffer.from(await r.arrayBuffer());
  if (!isMp3(b)) throw new Error('رد ليس MP3 (' + b.length + 'B)');
  return b;
}

async function chunked(r: TtsReq, max: number, urlOf: (part: string) => string, headers?: Record<string, string>) {
  const bufs: Buffer[] = [];
  for (const p of splitForTts(r.text, max)) bufs.push(await getMp3(urlOf(p), headers));
  if (!bufs.length) throw new Error('نص فارغ');
  return Buffer.concat(bufs);
}

// ---- Google Translate TTS (بلا مفتاح): كل اللغات، صوت واحد ----
registerTtsProvider({
  id: 'google', label: 'Google', group: 'free', needsKey: false, dialects: false,
  desc: 'كل اللغات · صوت واحد آلي (الأبسط جودة)',
  hasLang: (l) => /^[a-z]{2,3}$/.test(l),
  ready: () => true,
  maxConc: 2,
  run: (r) => {
    const tl = r.lang === 'zh' ? 'zh-CN' : r.lang;
    return chunked(r, 180, (p) => `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(p)}`, { Referer: 'https://translate.google.com/' });
  }
});

// ---- Cloudflare Workers AI (MeloTTS): بنفس مفتاحي Cloudflare الموجودين، حصة مجانية يومية، بلا عربية ----
const CF_LANG: Record<string, string> = { en: 'en', fr: 'fr', es: 'es', zh: 'zh', ja: 'jp', ko: 'kr' };
function cfCreds() {
  const account = getKey('cfaccount'), token = getKey('cftoken');
  return account && token ? { account, token } : null;
}
registerTtsProvider({
  id: 'cloudflare', label: 'Cloudflare AI', group: 'key', needsKey: true, dialects: false,
  desc: 'فرنسي · إنجليزي · إسباني · صيني · ياباني · كوري (بلا عربية) · صوت واحد · حصة مجانية يومية',
  hasLang: (l) => !!CF_LANG[l],
  ready: () => !!cfCreds(),
  maxConc: 2,
  run: async (r) => {
    const c = cfCreds();
    if (!c) throw new Error('أضف Account ID وAPI Token من نافذة المفاتيح');
    const bufs: Buffer[] = [];
    for (const p of splitForTts(r.text, 500)) {
      const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${c.account}/ai/run/@cf/myshell-ai/melotts`, {
        method: 'POST', headers: { Authorization: `Bearer ${c.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: p, lang: CF_LANG[r.lang] }), signal: AbortSignal.timeout(30000)
      });
      if (res.status === 401 || res.status === 403) throw new Error('رمز Cloudflare غير صالح أو بلا صلاحية Workers AI');
      if (res.status === 429) throw new Error('انتهت الحصة اليومية (تتجدد 00:00 UTC)');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      let b: Buffer;
      if ((res.headers.get('content-type') || '').includes('audio')) b = Buffer.from(await res.arrayBuffer());
      else {
        const j: any = await res.json().catch(() => null);
        const a = j?.result?.audio ?? j?.audio;
        if (typeof a !== 'string') throw new Error('رد بلا صوت');
        b = Buffer.from(a, 'base64');
      }
      if (!isMp3(b) && !isWav(b)) throw new Error('رد ليس صوتاً معروفاً (' + b.length + 'B، بدايته ' + b.subarray(0, 4).toString('hex') + ')');
      cfAddVoice(b);
      bufs.push(b);
    }
    if (!bufs.length) throw new Error('نص فارغ');
    return bufs.every(isWav) ? joinWav(bufs) : Buffer.concat(bufs);
  }
});

// ---- Azure Speech (بمفتاح، 500 ألف حرف/شهر مجاناً): نفس أصوات Edge ولهجاته. المفتاح بصيغة «المفتاح.المنطقة» ----
function azureCreds() {
  const v = getKey('azure');
  const i = v.lastIndexOf('.');
  if (i < 8 || i >= v.length - 2) return null;
  const region = v.slice(i + 1).toLowerCase();
  return /^[a-z0-9]{3,30}$/.test(region) ? { key: v.slice(0, i), region } : null;
}
const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
registerTtsProvider({
  id: 'azure', label: 'Azure Speech', group: 'key', needsKey: true, dialects: true, catalog: 'edge',
  desc: 'نفس أصوات Edge ولهجاته · طبقة مجانية 500 ألف حرف/شهر',
  hasLang: () => true,
  ready: () => !!azureCreds(),
  run: async (r) => {
    const c = azureCreds();
    if (!c) throw new Error('أضف مفتاح Azure بصيغة المفتاح.المنطقة');
    const loc = r.voice.split('-').slice(0, 2).join('-');
    const bufs: Buffer[] = [];
    for (const p of splitForTts(r.text, 2500)) {
      const res = await fetch(`https://${c.region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST',
        headers: { 'Ocp-Apim-Subscription-Key': c.key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'HFDStudio' },
        body: `<speak version="1.0" xml:lang="${loc}"><voice name="${r.voice}">${xml(p)}</voice></speak>`,
        signal: AbortSignal.timeout(30000)
      });
      if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? 'مفتاح أو منطقة Azure غير صالحين' : 'HTTP ' + res.status);
      const b = Buffer.from(await res.arrayBuffer());
      if (!isMp3(b)) throw new Error('رد ليس MP3 (' + b.length + 'B)');
      bufs.push(b);
    }
    if (!bufs.length) throw new Error('نص فارغ');
    return Buffer.concat(bufs);
  }
});

// حدّ للتزامن لكل خادم: الطلب الزائد ينتظر دوره
const slots = new Map<string, { n: number; q: (() => void)[] }>();
async function withSlot<T>(p: TtsProvider, fn: () => Promise<T>): Promise<T> {
  const max = p.maxConc || 99;
  let s = slots.get(p.id);
  if (!s) { s = { n: 0, q: [] }; slots.set(p.id, s); }
  if (s.n < max) s.n++; else await new Promise<void>((res) => s!.q.push(res));
  try { return await fn(); } finally { const w = s.q.shift(); if (w) w(); else s.n--; }
}

/** only محدد: يُجرَّب هذا الخادم وحده (بلا انتقال صامت). وإلا: التلقائي بالترتيب، وما فشل يُتجاهل 5 دقائق. */
export async function synthChain(r: TtsReq, only?: string): Promise<{ buf: Buffer; engine: string }> {
  if (only && only !== 'auto') {
    const p = PROVIDERS.get(only);
    if (!p) throw new Error('خادم غير معروف');
    if (!p.ready()) throw new Error(`${p.label}: يتطلب مفتاحاً (أضفه من نافذة المفاتيح)`);
    if (!p.hasLang(r.lang)) throw new Error(`${p.label}: لا يدعم هذه اللغة`);
    try {
      return { buf: await withSlot(p, () => p.run(r)), engine: p.id };
    } catch (e: any) {
      throw new Error(`${p.label}: ${String(e?.message || e).slice(0, 120)}`);
    }
  }
  const cands = AUTO_ORDER.map((id) => PROVIDERS.get(id)).filter((p): p is TtsProvider => !!p && p.ready() && p.hasLang(r.lang));
  const now = Date.now();
  const live = cands.filter((p) => (down.get(p.id) || 0) <= now);
  const errs: string[] = [];
  for (const p of [...live, ...cands.filter((p) => !live.includes(p))]) {
    try {
      const buf = await withSlot(p, () => p.run(r));
      down.delete(p.id);
      return { buf, engine: p.id };
    } catch (e: any) {
      const m = String(e?.message || e).slice(0, 80);
      errs.push(`${p.id}: ${m}`);
      down.set(p.id, Date.now() + COOL_MS);
      console.error('[tts]', p.id, 'فشل:', m);
    }
  }
  throw new Error(errs.join(' | ').slice(0, 200) || 'لا يوجد محرك صوت لهذه اللغة');
}

export function registerTtsStatusRoute(app: Express) {
  app.get('/api/tts-engines', (_q: Request, res: Response) => {
    const now = Date.now();
    res.json(AUTO_ORDER.filter((id) => PROVIDERS.has(id)).map((id) => ({ id, label: PROVIDERS.get(id)!.label, pausedSec: Math.max(0, Math.round(((down.get(id) || 0) - now) / 1000)) })));
  });
  // قائمة الخوادم لنافذة الاختيار (المفاتيح لا تُرسل، فقط هل هي موجودة)
  app.get('/api/tts-servers', (_q: Request, res: Response) => {
    const now = Date.now();
    res.json(UI_ORDER.filter((id) => PROVIDERS.has(id)).map((id) => {
      const p = PROVIDERS.get(id)!;
      return { id, label: p.label, desc: p.desc, group: p.group, needsKey: p.needsKey, hasKey: p.ready(), dialects: p.dialects, pausedSec: Math.max(0, Math.round(((down.get(id) || 0) - now) / 1000)) };
    }));
  });
}
