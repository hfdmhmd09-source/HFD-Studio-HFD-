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
const UI_ORDER = ['google', 'edge', 'cloudflare', 'azure', 'gcloud', 'elevenlabs']; // ترتيب النافذة: بلا مفتاح ثم بمفتاح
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

// ---- Google Cloud TTS (Chirp 3 HD، بمفتاح API): مليون حرف شهرياً مجاناً ثم يُحاسَب. اختياري صرف: لا يدخل في «تلقائي» أبداً ----
const GC_LOC: Record<string, string> = { ar: 'ar-XA', fr: 'fr-FR', en: 'en-US', es: 'es-ES', de: 'de-DE', it: 'it-IT', nl: 'nl-NL', tr: 'tr-TR', pt: 'pt-BR', ru: 'ru-RU' };
const GC_VOICES: [string, string][] = [['Charon', 'Charon (رجل)'], ['Fenrir', 'Fenrir (رجل)'], ['Orus', 'Orus (رجل)'], ['Puck', 'Puck (رجل)'], ['Enceladus', 'Enceladus (رجل)'], ['Kore', 'Kore (امرأة)'], ['Aoede', 'Aoede (امرأة)'], ['Leda', 'Leda (امرأة)'], ['Zephyr', 'Zephyr (امرأة)'], ['Gacrux', 'Gacrux (امرأة)']];
const GC_FEMALE = new Set(['Kore', 'Aoede', 'Leda', 'Zephyr', 'Gacrux']);
const GC_CAP = 900000; // حدّ أمان أقل من المجاني (مليون). العدّاد في ذاكرة الخادم: يُصفَّر بإعادة تشغيله، فراقب لوحة Google أيضاً
const gcUsed = new Map<string, number>();
registerTtsProvider({
  id: 'gcloud', label: 'Google Cloud', group: 'key', needsKey: true, dialects: false,
  desc: 'Chirp 3 HD: أصوات بشرية جيدة بالعربية والفرنسية والإنجليزية · مليون حرف مجاناً شهرياً (يتطلب الفوترة) · اختياري',
  voices: () => GC_VOICES,
  hasLang: (l) => !!GC_LOC[l],
  ready: () => !!getKey('gcloud'),
  maxConc: 3,
  run: async (r) => {
    const key = getKey('gcloud');
    if (!key) throw new Error('أضف مفتاح Google Cloud TTS من نافذة المفاتيح');
    const loc = GC_LOC[r.lang];
    const pool = GC_VOICES.filter(([id]) => GC_FEMALE.has(id) === (r.gender === 'f'));
    const name = GC_VOICES.some(([id]) => id === r.pick) ? r.pick : pool[Math.max(0, r.rank) % pool.length][0];
    const ck = new Date().toISOString().slice(0, 7) + '|' + key.slice(-8);
    const bufs: Buffer[] = [];
    for (const p of splitForTts(r.text, 1800)) {
      if ((gcUsed.get(ck) || 0) + p.length > GC_CAP) throw new Error('بلغتَ حدّ الأمان الشهري (900 ألف حرف من مليون مجانية). اختر خادماً آخر أو ارفع الحدّ بإذنك');
      const res = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize?key=' + encodeURIComponent(key), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: { text: p }, voice: { languageCode: loc, name: `${loc}-Chirp3-HD-${name}` }, audioConfig: { audioEncoding: 'MP3' } }),
        signal: AbortSignal.timeout(30000)
      });
      if (!res.ok) {
        const j: any = await res.json().catch(() => null);
        const m = String(j?.error?.message || '');
        if (res.status === 400 && /api key/i.test(m)) throw new Error('مفتاح Google Cloud غير صالح');
        if (res.status === 403) throw new Error('فعّل Cloud Text-to-Speech API وحساب الفوترة لهذا المفتاح');
        if (res.status === 429) throw new Error('تجاوزتَ حدّ الطلبات؛ حاول بعد قليل');
        throw new Error('HTTP ' + res.status + (m ? ' ' + m.slice(0, 80) : ''));
      }
      const j: any = await res.json().catch(() => null);
      const b = Buffer.from(String(j?.audioContent || ''), 'base64');
      if (!isMp3(b)) throw new Error('رد ليس MP3 (' + b.length + 'B)');
      gcUsed.set(ck, (gcUsed.get(ck) || 0) + p.length);
      bufs.push(b);
    }
    if (!bufs.length) throw new Error('نص فارغ');
    return Buffer.concat(bufs);
  }
});

// ---- ElevenLabs (بمفتاح، اختياري صرف): الأجود غالباً لكنه مدفوع فعلياً (المجاني 10 آلاف حرف بلا ترخيص تجاري وقد يُحجب من الخوادم السحابية) ----
const EL_LANGS = new Set(['ar', 'fr', 'en', 'es', 'de', 'it', 'pt', 'nl', 'tr', 'ru', 'pl', 'hi', 'ja', 'ko', 'zh']);
const EL_VOICES: [string, string][] = [['pNInz6obpgDQGcFmaJgB', 'Adam (رجل)'], ['TxGEqnHWrfWFTfGW9XjX', 'Josh (رجل)'], ['ErXwobaYiN019PkySvjV', 'Antoni (رجل)'], ['21m00Tcm4TlvDq8ikWAM', 'Rachel (امرأة)'], ['EXAVITQu4vr4xnSDxMaL', 'Bella (امرأة)'], ['MF3mGyEYCl7XYWbV9V6O', 'Elli (امرأة)']];
const elPremade = new Map<string, string>();
async function elFallbackVoice(key: string, female: boolean): Promise<string> {
  const k = female ? 'f' : 'm';
  if (elPremade.has(k)) return elPremade.get(k)!;
  const res = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': key }, signal: AbortSignal.timeout(15000) });
  const j: any = await res.json().catch(() => null);
  const v = (Array.isArray(j?.voices) ? j.voices : []).find((x: any) => x?.category === 'premade' && String(x?.labels?.gender || '').toLowerCase() === (female ? 'female' : 'male'));
  if (!v?.voice_id) throw new Error('لا صوت جاهز متاح في حسابك');
  elPremade.set(k, v.voice_id);
  return v.voice_id;
}
registerTtsProvider({
  id: 'elevenlabs', label: 'ElevenLabs', group: 'key', needsKey: true, dialects: false,
  desc: 'جودة عالية · غالباً مدفوع (المجاني 10 آلاف حرف/شهر بلا ترخيص تجاري وقد يُحجب) · اختياري',
  voices: () => EL_VOICES,
  hasLang: (l) => EL_LANGS.has(l),
  ready: () => !!getKey('eleven'),
  maxConc: 2,
  run: async (r) => {
    const key = getKey('eleven');
    if (!key) throw new Error('أضف مفتاح ElevenLabs من نافذة المفاتيح');
    const female = r.gender === 'f';
    const pool = EL_VOICES.filter(([, l]) => /امرأة/.test(l) === female);
    let voice = EL_VOICES.some(([id]) => id === r.pick) ? r.pick : pool[Math.max(0, r.rank) % pool.length][0];
    const bufs: Buffer[] = [];
    for (const p of splitForTts(r.text, 2500)) {
      let res: globalThis.Response | null = null, j: any = null;
      for (let att = 0; att < 2; att++) {
        res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`, {
          method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
          body: JSON.stringify({ text: p, model_id: 'eleven_multilingual_v2' }), signal: AbortSignal.timeout(40000)
        });
        if (res.ok) break;
        j = await res.json().catch(() => null);
        if (res.status === 404 && att === 0) { voice = await elFallbackVoice(key, female); continue; } // صوت غير موجود في حسابك: نختار صوتاً جاهزاً
        break;
      }
      if (!res || !res.ok) {
        const st = String(j?.detail?.status || j?.detail || '');
        if (/unusual_activity/i.test(st)) throw new Error('ElevenLabs حجب المجاني من هذا الخادم (نشاط غير معتاد)؛ يلزم خطة مدفوعة');
        if (/quota/i.test(st)) throw new Error('انتهى رصيد ElevenLabs');
        if (res?.status === 401) throw new Error('مفتاح ElevenLabs غير صالح');
        if (res?.status === 402 || /paid|subscription/i.test(st)) throw new Error('هذا الصوت يتطلب خطة مدفوعة');
        throw new Error('HTTP ' + (res?.status ?? '?') + (st ? ' ' + st.slice(0, 60) : ''));
      }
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
