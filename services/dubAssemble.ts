// HFD Studio - توليد صوت الدبلجة (Edge مجاني أو Gemini اختياري)، ضبط المدة، وتجميع WAV
import { Modality } from '@google/genai';
import { createProxyAI } from './geminiProxy';
import { timeoutSignal } from './safeSignal';
import { findTailGlitchCut } from './ttsTail';

export type DubSeg = { start: number; end: number; tr: string };
export type Cache = ({ key: string; pcm: Int16Array } | null)[];
export type DubMode = 'seg' | 'chunk';
export type Ctl = { stop: boolean; reason: string };
export type Pace = 'off' | 'auto' | 'slow' | 'fast';
export type Opts = { engine: 'edge' | 'gemini'; voice: string; target: string; ctl: Ctl; pace?: Pace };
export const DUB_SR = 24000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export let lastErr = '';

const toI16 = (a: Float32Array) => { const o = new Int16Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.round(Math.max(-1, Math.min(1, a[i])) * 32767); return o; };
const toF32 = (a: Int16Array) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] / 32768; return o; };

/** يحذف الصمت من الطرفين (عتبة النهاية أعلى لإزالة ذيل الضجيج) */
export function trimSilence(a: Float32Array, thrS = 0.012, thrE = 0.02): Float32Array {
  let s = 0, e = a.length - 1;
  while (s < e && Math.abs(a[s]) < thrS) s++;
  while (e > s && Math.abs(a[e]) < thrE) e--;
  return a.subarray(Math.max(0, s - 240), Math.min(a.length, e + 241));
}

/** تغيير المدة بإعادة أخذ العينات (rate>1 أسرع وأقصر) */
export function resample(a: Float32Array, rate: number): Float32Array {
  if (Math.abs(rate - 1) < 0.01) return a;
  const n = Math.max(1, Math.floor(a.length / rate));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = i * rate, k = Math.floor(p), f = p - k;
    out[i] = a[k] * (1 - f) + (a[k + 1] ?? a[k]) * f;
  }
  return out;
}

/** تغيير المدة مع الحفاظ على الطبقة (WSOLA): rate>1 أسرع وأقصر، rate<1 أبطأ وأطول */
export function stretch(x: Float32Array, rate: number): Float32Array {
  if (Math.abs(rate - 1) < 0.02 || x.length < 4000) return x;
  const N = 960, H = 480, TOL = 240, D = 4, L = N / D;
  const outLen = Math.floor(x.length / rate);
  const out = new Float32Array(outLen + N);
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  const dl = Math.floor(x.length / D), d = new Float32Array(dl);
  for (let i = 0; i < dl; i++) { let s = 0; for (let j = 0; j < D; j++) s += x[i * D + j]; d[i] = s / D; }
  const maxA = x.length - N;
  let aPrev = 0;
  for (let i = 0; i < N; i++) out[i] += x[i] * win[i];
  for (let k = 1; ; k++) {
    const pos = k * H;
    if (pos >= outLen) break;
    const nom = Math.round(pos * rate);
    const rs = Math.floor(Math.min(aPrev + H, maxA) / D);
    let best = Math.min(Math.max(nom, 0), maxA), bestC = -Infinity;
    for (let c = Math.max(0, nom - TOL); c <= Math.min(maxA, nom + TOL); c += D) {
      const cs = Math.floor(c / D);
      if (cs + L > dl || rs + L > dl) break;
      let dot = 0, e = 1e-9;
      for (let i = 0; i < L; i++) { const v = d[cs + i]; dot += d[rs + i] * v; e += v * v; }
      const sc = dot / Math.sqrt(e);
      if (sc > bestC) { bestC = sc; best = c; }
    }
    for (let i = 0; i < N; i++) out[pos + i] += x[best + i] * win[i];
    aPrev = best;
  }
  return out.subarray(0, outLen);
}
const clampRate = (r: number) => Math.min(1.15, Math.max(0.8, r));

let dctx: any = null;
async function decodeAudio(ab: ArrayBuffer): Promise<Float32Array> {
  const Ctx = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
  if (!dctx) dctx = new Ctx({ sampleRate: DUB_SR });
  const buf = await dctx.decodeAudioData(ab);
  return new Float32Array(buf.getChannelData(0));
}

// الخادم المختار في نافذة «خوادم الصوت» (تلقائي = بلا تحديد)
const dubServer = (): string | undefined => { try { const s = localStorage.getItem('hfd_tts_server') || 'auto'; return ['google', 'edge', 'cloudflare', 'azure'].includes(s) ? s : undefined; } catch { return undefined; } };

/** صوت مجاني عبر خادم التطبيق (السلسلة التلقائية أو الخادم المختار): يعيد MP3 فنفكّه إلى PCM */
async function ttsEdge(text: string, o: Opts): Promise<Float32Array | null> {
  for (let a = 0; a < 2 && !o.ctl.stop; a++) {
    try {
      const r = await fetch('/api/tts-edge', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, target: o.target, voice: o.voice, provider: dubServer() }),
        signal: timeoutSignal(60000)
      });
      const ty = r.headers.get('content-type') || '';
      if (!r.ok || !ty.includes('audio')) { const j: any = ty.includes('json') ? await r.json().catch(() => ({})) : {}; throw new Error(j.error || 'HTTP ' + r.status); }
      return trimSilence(await decodeAudio(await r.arrayBuffer()));
    } catch (e: any) { lastErr = String(e?.message || e).slice(0, 160); await sleep(1500); }
  }
  return null;
}

/** Gemini (اختياري): عند انتهاء الحصة يتوقف الكل فوراً ولا تُهدر طلبات */
async function ttsGemini(text: string, o: Opts): Promise<Float32Array | null> {
  const ai: any = createProxyAI();
  const models = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
  let mi = 0;
  for (let a = 0; a < 2 && !o.ctl.stop; a++) {
    try {
      const r: any = await ai.models.generateContent({
        model: models[mi], contents: [{ parts: [{ text }] }],
        config: { responseModalities: [Modality.AUDIO], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: o.voice } } }, abortSignal: timeoutSignal(60000) }
      });
      const d = r?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (d) {
        const bin = atob(d), n = bin.length >> 1, f = new Float32Array(n);
        for (let i = 0; i < n; i++) { const v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8); f[i] = (v >= 0x8000 ? v - 0x10000 : v) / 32768; }
        const g = findTailGlitchCut(f, 24000);
        return trimSilence(g !== null && g > 0 && g < f.length ? f.subarray(0, g) : f);
      }
      lastErr = 'رد بلا صوت';
    } catch (e: any) {
      const m = String(e?.message || e);
      lastErr = m.slice(0, 160);
      if (e?.exhausted || /429|quota|RESOURCE_EXHAUSTED|الحصة|exhausted/i.test(m)) { o.ctl.stop = true; o.ctl.reason = 'حصة Gemini منتهية: ' + lastErr; return null; }
      if (/404|not found|400|invalid|unsupported/i.test(m) && mi < models.length - 1) mi++;
    }
    await sleep(2000);
  }
  return null;
}

export function wavBlob(pcm: Int16Array, sr = DUB_SR): Blob {
  const h = new ArrayBuffer(44), v = new DataView(h);
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  return new Blob([h, pcm as any], { type: 'audio/wav' });
}

type Unit = { key: string; text: string; start: number; end: number; members: number[] };

/** وحدات التوليد: جملة لكل وحدة، أو مقاطع كبيرة (~50ث، حتى 14 جملة، تنقطع عند فجوة > 1.5ث) */
export function makeUnits(segs: DubSeg[], mode: DubMode, win = 50, maxN = 14, gap = 1.5): Unit[] {
  if (mode === 'seg') return segs.map((s, i) => ({ key: s.tr.trim(), text: s.tr.trim(), start: s.start, end: s.end, members: [i] }));
  const out: Unit[] = [];
  let a = 0;
  for (let i = 0; i < segs.length; i++) {
    const brk = i === segs.length - 1 || segs[i + 1].start - segs[i].end > gap || segs[i].end - segs[a].start >= win || i - a + 1 >= maxN;
    if (!brk) continue;
    const text = segs.slice(a, i + 1).map((s) => s.tr.trim()).filter(Boolean).join(' ');
    out.push({ key: text, text, start: segs[a].start, end: segs[i].end, members: Array.from({ length: i - a + 1 }, (_, k) => a + k) });
    a = i + 1;
  }
  return out;
}
/** عدد طلبات الصوت التي سيستهلكها التوليد */
export const countCalls = (segs: DubSeg[], mode: DubMode) => makeUnits(segs, mode).filter((u) => u.text).length;

export type DubResult = { blob: Blob; durations: { rate: number; over: boolean; fail: boolean }[]; err: string };

/**
 * يولّد الصوت لكل وحدة ويضبط سرعتها على مدتها ويضعها عند بدايتها الأصلية بتلاشٍ قصير.
 * cache: ما نجح سابقاً لا يُعاد. توقف فوري عند ctl.stop أو 6 إخفاقات متتالية.
 */
export async function buildDub(
  segs: DubSeg[], mode: DubMode, cache: Cache, o: Opts,
  onProgress: (done: number, total: number, err: string) => void
): Promise<DubResult> {
  const units = makeUnits(segs, mode);
  if (units.length === 0) return { blob: wavBlob(new Int16Array(DUB_SR)), durations: [], err: 'لا توجد مقاطع للدبلجة' };
  const pre = `${o.engine}|${o.voice}|${o.target}|`;
  units.forEach((u) => { u.key = pre + u.key; });
  while (cache.length < units.length) cache.push(null);
  cache.length = units.length;
  lastErr = '';
  const need = (i: number) => !!units[i].text && !(cache[i] && cache[i]!.key === units[i].key);
  let done = units.filter((_, i) => !need(i)).length, fails = 0;
  onProgress(done, units.length, '');
  const gen = o.engine === 'edge' ? ttsEdge : ttsGemini;
  const pass = async (conc: number) => {
    let next = 0;
    const worker = async () => {
      while (!o.ctl.stop) {
        const i = next++;
        if (i >= units.length) return;
        if (!need(i)) continue;
        const text = units[i].text;
        const pcm = await gen(text, o);
        if (pcm && pcm.length) { cache[i] = { key: units[i].key, pcm: toI16(pcm) }; done++; fails = 0; }
        else if (!o.ctl.stop && ++fails >= 6) { o.ctl.stop = true; o.ctl.reason = 'توقف بعد 6 إخفاقات متتالية: ' + lastErr; }
        onProgress(done, units.length, lastErr);
      }
    };
    await Promise.all(Array.from({ length: Math.min(conc, units.length) }, worker));
  };
  await pass(3);
  if (!o.ctl.stop && units.some((_, i) => need(i))) { await sleep(5000); await pass(2); }

  const info: DubResult['durations'] = segs.map(() => ({ rate: 1, over: false, fail: false }));
  const FADE = 360; // 15ms
  if (o.pace && o.pace !== 'off') {
    // إيقاع موحّد: سرعة واحدة للمشروع، انحراف ±8% لكل وحدة، والتأخير المتراكم محدود
    const have = units.map((u, i) => { const c = cache[i]; return c && c.pcm.length && c.key === u.key ? c.pcm.length / DUB_SR / Math.max(0.5, u.end - u.start) : 0; }).filter((r) => r > 0).sort((a, b) => a - b);
    const med = have.length ? have[Math.floor(have.length / 2)] : 1;
    const mul = o.pace === 'slow' ? 0.93 : o.pace === 'fast' ? 1.07 : 1;
    const G = Math.min(1.12, Math.max(0.85, med)) * mul;
    const MAXR = 1.2, MINR = 0.8;
    const put: { off: number; out: Float32Array }[] = [];
    let cursor = 0;
    units.forEach((u, i) => {
      const c = cache[i];
      if (!c || !c.pcm.length || c.key !== u.key) { if (u.text) u.members.forEach((m) => (info[m].fail = true)); return; }
      const natural = c.pcm.length / DUB_SR;
      let rate = Math.min(MAXR, Math.max(MINR, Math.min(G * 1.08, Math.max(G * 0.92, natural / Math.max(0.5, u.end - u.start)))));
      const off = Math.max(u.start, cursor);
      const nextStart = i + 1 < units.length ? units[i + 1].start : u.end + 1;
      const limit = nextStart + 0.8 - off;
      if (natural / rate > limit && limit > 0.3) rate = Math.min(Math.min(G * 1.15, MAXR), Math.max(rate, natural / limit));
      const out = stretch(toF32(c.pcm), rate);
      const f = Math.min(FADE, out.length >> 1);
      for (let k = 0; k < f; k++) { out[k] *= k / f; out[out.length - 1 - k] *= k / f; }
      put.push({ off: Math.floor(off * DUB_SR), out });
      cursor = off + out.length / DUB_SR + 0.08;
      u.members.forEach((m) => { info[m].rate = Math.round(rate * 100) / 100; info[m].over = off - u.start > 0.8; });
    });
    const tot = Math.max(Math.ceil((units[units.length - 1].end + 1) * DUB_SR), ...put.map((q) => q.off + q.out.length));
    const mx = new Int16Array(tot);
    put.forEach((q) => { for (let k = 0; k < q.out.length; k++) { const v = Math.max(-1, Math.min(1, q.out[k] + mx[q.off + k] / 32768)); mx[q.off + k] = Math.round(v * 32767); } });
    return { blob: wavBlob(mx), durations: info, err: o.ctl.reason || lastErr };
  }
  const total = Math.ceil((units[units.length - 1].end + 1) * DUB_SR);
  const mix = new Int16Array(total);
  units.forEach((u, i) => {
    const c = cache[i];
    if (!c || !c.pcm.length || c.key !== u.key) { if (u.text) u.members.forEach((m) => (info[m].fail = true)); return; }
    const rate = clampRate(c.pcm.length / DUB_SR / Math.max(0.5, u.end - u.start));
    let out = stretch(toF32(c.pcm), rate);
    const room = Math.floor(((i + 1 < units.length ? units[i + 1].start : u.end + 1) - u.start) * DUB_SR);
    const over = out.length > room;
    if (over) out = out.subarray(0, room);
    const f = Math.min(FADE, out.length >> 1);
    for (let k = 0; k < f; k++) { out[k] *= k / f; out[out.length - 1 - k] *= k / f; }
    const off = Math.floor(u.start * DUB_SR);
    for (let k = 0; k < out.length && off + k < total; k++) {
      const v = Math.max(-1, Math.min(1, out[k] + mix[off + k] / 32768));
      mix[off + k] = Math.round(v * 32767);
    }
    u.members.forEach((m) => { info[m].rate = Math.round(rate * 100) / 100; info[m].over = over; });
  });
  return { blob: wavBlob(mix), durations: info, err: o.ctl.reason || lastErr };
}

/** معاينة مقطع واحد بالصوت الحالي: يولّده ويضبط مدته على نافذته ويعيده WAV */
export async function previewSeg(seg: DubSeg, o: Opts): Promise<{ blob: Blob; rate: number; natural: number }> {
  const text = seg.tr.trim();
  if (!text) throw new Error('لا ترجمة لهذا المقطع');
  lastErr = '';
  const pcm = await (o.engine === 'edge' ? ttsEdge : ttsGemini)(text, o);
  if (!pcm || !pcm.length) throw new Error(o.ctl.reason || lastErr || 'فشل التوليد');
  const natural = pcm.length / DUB_SR;
  const rate = clampRate(natural / Math.max(0.5, seg.end - seg.start));
  const out = stretch(pcm, rate);
  const f = Math.min(360, out.length >> 1);
  for (let k = 0; k < f; k++) { out[k] *= k / f; out[out.length - 1 - k] *= k / f; }
  return { blob: wavBlob(toI16(out)), rate: Math.round(rate * 100) / 100, natural: Math.round(natural * 10) / 10 };
}
