// HFD Studio - توليد الصور عبر Cloudflare Workers AI (FLUX.1 schnell) + عدّاد يومي وحجب عند نفاد الحصة (تتجدد 00:00 UTC)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { getKey, reqAspect } from './userKeys';
import { ASPECT_COMP } from '../services/aspects';

const MODEL = '@cf/black-forest-labs/flux-1-schnell';
export const CF_GAP_MS = 600;
const NEURON_EST = 173; // مقيس: ≈173 Neuron لصورة 720×1280 (9 صور = 1.56k)
const VOICE_NEURON_PER_SEC = 23 / 60; // مقيس: ≈23 Neuron لدقيقة صوت MeloTTS
const ASR_NEURON_PER_SEC = 46.63 / 60; // Whisper large-v3-turbo: 46.63 Neuron لدقيقة صوت (تسعير Cloudflare)
const DAILY_LIMIT = 10000;
const WARN_AT = 9000;
const MIN_BYTES = 4 * 1024;
const FILE = path.join(os.tmpdir(), 'hfd_cf_state.json');

type Counts = { images: number; neurons: number; failed: number; voiceSec?: number; asrSec?: number };
type State = { day: string; counts: Record<string, Counts>; blocks: Record<string, number> };

const utcDay = (t: number = Date.now()) => new Date(t).toISOString().slice(0, 10);
export const nextUtcMidnight = (t: number = Date.now()): number => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1); };
const fp = (s: string) => createHash('sha256').update(s || '-').digest('hex').slice(0, 12);
const zero = (): Counts => ({ images: 0, neurons: 0, failed: 0 });

let S: State = { day: utcDay(), counts: {}, blocks: {} };
try {
  const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  if (raw && typeof raw === 'object' && raw.counts && raw.blocks) S = { day: String(raw.day || S.day), counts: raw.counts, blocks: raw.blocks };
} catch { /* لا حالة محفوظة */ }

let timer: NodeJS.Timeout | null = null;
function save() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(S)); fs.renameSync(FILE + '.tmp', FILE); } catch { /* نكمل في الذاكرة */ }
  }, 1500);
  timer.unref?.();
}
function rollDay() {
  const d = utcDay();
  if (d !== S.day) { S = { day: d, counts: {}, blocks: {} }; save(); }
}

export function cfCreds(): { acct: string; token: string; id: string } | null {
  const acct = getKey('cfaccount');
  const token = getKey('cftoken');
  return acct && token ? { acct, token, id: fp(acct) } : null;
}

/** هل يمكن تجربة Cloudflare الآن؟ (مفاتيح موجودة وغير محجوب) */
export function cfReady(): boolean {
  const c = cfCreds();
  if (!c) return false;
  rollDay();
  return (S.blocks[c.id] || 0) <= Date.now();
}

export function cfUsage() {
  rollDay();
  const c = cfCreds();
  const id = c?.id || fp('');
  const k = S.counts[id] || zero();
  const until = S.blocks[id] || 0;
  const voiceSec = k.voiceSec || 0;
  const neurons = Math.round(k.images * NEURON_EST + voiceSec * VOICE_NEURON_PER_SEC + (k.asrSec || 0) * ASR_NEURON_PER_SEC); // الحساب من الأعداد لا من تراكم تقديري
  return {
    hasKey: !!c, id: c?.id || '', day: S.day, images: k.images, voiceSec: Math.round(voiceSec), neurons, failed: k.failed, limit: DAILY_LIMIT,
    imageCost: NEURON_EST, voiceCostPerMin: Math.round(VOICE_NEURON_PER_SEC * 60),
    warn: neurons >= WARN_AT, resetAt: nextUtcMidnight(), blockedUntil: until > Date.now() ? until : 0
  };
}

/** يضيف مدة صوت Cloudflare (من ترويسة WAV الفعلية، أو تقدير MP3) إلى عدّاد اليوم */
export function cfAddVoice(b: Buffer): void {
  const c = cfCreds();
  if (!c) return;
  let sec = 0;
  if (b.length > 44 && b.toString('latin1', 0, 4) === 'RIFF') {
    let o = 12, rate = 0;
    while (o + 8 <= b.length) {
      const id = b.toString('latin1', o, o + 4), sz = b.readUInt32LE(o + 4);
      if (id === 'fmt ') rate = b.readUInt32LE(o + 16);
      if (id === 'data') { sec = rate ? Math.min(sz, b.length - o - 8) / rate : 0; break; }
      o += 8 + sz + (sz % 2);
    }
  } else sec = b.length / 16000; // MP3 ≈ 128kbps
  if (!(sec > 0)) return;
  rollDay();
  const k = (S.counts[c.id] ||= zero());
  k.voiceSec = (k.voiceSec || 0) + sec;
  save();
}

/** يضيف مدة تفريغ Whisper (ثوانٍ) إلى عدّاد اليوم */
export function cfAddAsr(sec: number): void {
  const c = cfCreds();
  if (!c || !(sec > 0)) return;
  rollDay();
  const k = (S.counts[c.id] ||= zero());
  k.asrSec = (k.asrSec || 0) + sec;
  save();
}

/** يحجب Cloudflare مؤقتاً: حتى منتصف الليل UTC عند نفاد الحصة اليومية، وإلا دقيقة واحدة */
export function cfBlock(daily: boolean): void {
  const c = cfCreds();
  if (!c) return;
  rollDay();
  S.blocks[c.id] = daily ? nextUtcMidnight() : Date.now() + 60_000;
  save();
}

/** يستعيد عدّاد اليوم من نسخة المتصفح إن صفّر الخادم (نفس الحساب ونفس يوم UTC فقط؛ لا يُنقص أبداً) */
export function cfRestore(m: { id: string; day: string; images: number; voiceSec: number; failed: number }): boolean {
  const c = cfCreds();
  rollDay();
  if (!c || m.id !== c.id || m.day !== S.day) return false;
  const k = (S.counts[c.id] ||= zero());
  k.images = Math.max(k.images, m.images);
  k.voiceSec = Math.max(k.voiceSec || 0, m.voiceSec);
  k.failed = Math.max(k.failed, m.failed);
  save();
  return true;
}

export type CfResult = { ok: true; buf: Buffer; type: string; why?: string } | { ok: false; why: string; daily?: boolean; auth?: boolean };

const sniff = (b: Buffer) => (b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : b[0] === 0x89 && b[1] === 0x50 ? 'image/png' : b.slice(0, 4).toString() === 'RIFF' ? 'image/webp' : '');

async function call(c: { acct: string; token: string }, body: Record<string, unknown>) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 60000);
  try {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(c.acct)}/ai/run/${MODEL}`, {
      method: 'POST', signal: ctl.signal,
      headers: { Authorization: `Bearer ${c.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const type = String(r.headers.get('content-type') || '').toLowerCase();
    if (type.startsWith('image/')) return { status: r.status, buf: Buffer.from(await r.arrayBuffer()), msg: '', code: 0 };
    const j: any = await r.json().catch(() => ({}));
    const e = Array.isArray(j?.errors) ? j.errors[0] : null;
    const b64 = typeof j?.result?.image === 'string' ? j.result.image : '';
    return { status: r.status, buf: b64 ? Buffer.from(b64, 'base64') : null, msg: String(e?.message || j?.error || ''), code: Number(e?.code) || 0 };
  } finally {
    clearTimeout(timer);
  }
}

export async function cfGenerate(prompt: string, seed: number, log: (m: string) => void = () => {}): Promise<CfResult> {
  const c = cfCreds();
  if (!c) return { ok: false, why: 'مفاتيح Cloudflare غير مضافة' };
  rollDay();
  const k = (S.counts[c.id] ||= zero());
  try {
    // النموذج يرفض الخصائص غير المعتمدة عنده (مثل seed أو الأبعاد): نُسقط ما تذكره رسالة الخطأ ونعيد، بدل افتراض قائمة ثابتة
    const A = reqAspect();
    const body: Record<string, unknown> = { prompt: `${prompt}, ${ASPECT_COMP[A.id] || ''}`.replace(/,\s*$/, ''), steps: 4, seed, width: A.w, height: A.h };
    let o = await call(c, body);
    for (let i = 0; i < 4 && !o.buf && o.status === 400; i++) {
      const bad = [...o.msg.matchAll(/'\/(\w+)'/g)].map((m) => m[1]).filter((k) => k !== 'prompt' && k in body);
      if (!bad.length) { const k = ['seed', 'width', 'height', 'steps'].find((x) => x in body); if (!k) break; bad.push(k); }
      bad.forEach((k) => delete body[k]);
      o = await call(c, body);
    }
    log(`[cf] status=${o.status} code=${o.code} bytes=${o.buf?.length || 0} ${o.msg.slice(0, 80)}`);
    if (o.buf && o.buf.length >= MIN_BYTES && sniff(o.buf)) {
      k.images++; save();
      return { ok: true, buf: o.buf, type: sniff(o.buf) };
    }
    k.failed++;
    if (o.status === 401 || o.status === 403 || o.code === 10000) { save(); return { ok: false, why: 'مفتاح Cloudflare غير صالح أو بلا صلاحية Workers AI', auth: true }; }
    if (o.status === 429 || o.code === 4006 || /daily|allocation|neurons|quota/i.test(o.msg)) {
      // 429 عابر (حد الطلبات في الدقيقة) لا يعني نفاد الحصة اليومية: لا نحجب Cloudflare حتى منتصف الليل
      const daily = o.code === 4006 || /daily|allocation|neurons|quota/i.test(o.msg);
      S.blocks[c.id] = daily ? nextUtcMidnight() : Date.now() + 60_000; save();
      return daily
        ? { ok: false, why: 'نفدت حصة Cloudflare اليومية (تتجدد 00:00 UTC)', daily: true }
        : { ok: false, why: 'تجاوز حدّ الطلبات في الدقيقة؛ ستُعاد المحاولة بعد دقيقة' };
    }
    save();
    return { ok: false, why: `Cloudflare ${o.status}${o.msg ? ': ' + o.msg.slice(0, 80) : ''}` };
  } catch (e: any) {
    k.failed++; save();
    return { ok: false, why: e?.name === 'AbortError' ? 'انتهت مهلة Cloudflare' : 'تعذر الاتصال بـ Cloudflare' };
  }
}
