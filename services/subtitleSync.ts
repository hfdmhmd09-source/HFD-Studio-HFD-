// HFD Studio - مزامنة الترجمة المكتوبة مع الصوت الفعلي (تحليل محلي للصوت بلا أي طلب API)
import { parseSrtTimedEntries } from './storyboardTimingService';
export interface TimedSub { text: string; start: number; end: number; index: number }
interface Seg { s: number; e: number }

const HOP = 0.02;          // طول إطار التحليل (ث)
const MERGE_GAP = 0.15;    // صمت أقصر من هذا يُعدّ جزءاً من الكلام
const MIN_SEG = 0.06;      // أقصر مقطع كلام معتبر
const MIN_SUB = 0.25;      // أقل مدة لترجمة واحدة

export const splitSentences = (text: string): string[] =>
  text.replace(/\[[\s\S]*?\]/g, '').replace(/\([\s\S]*?\)/g, '').trim()
    .split(/[.،؛!؟\n]+/).map((s) => s.trim()).filter((s) => s.length > 0);

/** التقدير القديم (احتياط): توزيع بعدد الحروف على المدة الكلية */
export function estimateSubs(sentences: string[], total: number): TimedSub[] {
  if (!sentences.length) return [];
  const chars = sentences.reduce((a, s) => a + s.length, 0) || 1;
  const minD = Math.min(1.2, total / sentences.length);
  const raw = sentences.map((s) => Math.max(minD, (s.length / chars) * total));
  const k = total / raw.reduce((a, b) => a + b, 0); // نعيد المقياس ليساوي المجموعُ المدةَ بلا مقاطع صفرية
  let acc = 0;
  return sentences.map((text, index) => {
    const start = acc;
    const end = index === sentences.length - 1 ? total : start + raw[index] * k;
    acc = end;
    return { text, start, end, index };
  });
}

/** مقاطع الكلام من قيم RMS لكل إطار (العتبة نسبية من مستوى الصوت نفسه) */
export function speechSegments(rms: ArrayLike<number>, hop: number = HOP): Seg[] {
  const n = rms.length;
  if (!n) return [];
  const sorted = Array.from(rms).sort((a, b) => a - b);
  const ref = sorted[Math.min(n - 1, Math.floor(n * 0.95))] || 0;
  if (ref <= 1e-5) return [];
  const floor = sorted[Math.floor(n * 0.1)] || 0; // مستوى الخلفية (موسيقى خافتة مثلاً)
  const thr = Math.max(ref * 0.12, floor + 0.3 * (ref - floor));
  const raw: Seg[] = [];
  let st = -1;
  for (let i = 0; i <= n; i++) {
    const on = i < n && rms[i] > thr;
    if (on && st < 0) st = i;
    if (!on && st >= 0) { raw.push({ s: st * hop, e: i * hop }); st = -1; }
  }
  const merged: Seg[] = [];
  for (const g of raw) {
    const last = merged[merged.length - 1];
    if (last && g.s - last.e < MERGE_GAP) last.e = g.e; else merged.push({ ...g });
  }
  return merged.filter((g) => g.e - g.s >= MIN_SEG);
}

const weightOf = (s: string) => Math.max(1, s.replace(/[\s\p{P}\p{S}]/gu, '').length);

/** يوزّع الجمل على زمن الكلام الفعلي فقط ويُلصق حدودها بأقرب وقفة حقيقية */
export function alignSentences(sentences: string[], segs: Seg[], total: number): TimedSub[] {
  if (!sentences.length) return [];
  if (!segs.length) return estimateSubs(sentences, total);
  const speech = segs.reduce((a, g) => a + (g.e - g.s), 0);
  const w = sentences.map(weightOf);
  const wSum = w.reduce((a, b) => a + b, 0);
  const wallAt = (t: number): number => {
    let rest = t;
    for (const g of segs) { const d = g.e - g.s; if (rest <= d) return g.s + rest; rest -= d; }
    return segs[segs.length - 1].e;
  };
  const pauses = segs.slice(1).map((g, k) => ({ a: segs[k].e, b: g.s, len: g.s - segs[k].e, t: Math.max(segs[k].e, g.s - 0.05) }));
  const first = Math.max(0, segs[0].s - 0.05);
  const speechBefore = (t: number): number => {
    let acc = 0;
    for (const g of segs) { if (t >= g.e) acc += g.e - g.s; else { if (t > g.s) acc += t - g.s; break; } }
    return acc;
  };
  const nB = sentences.length - 1; // عدد الحدود بين الجمل
  let bounds: number[] = [];
  if (nB > 0 && pauses.length >= nB) {
    // برمجة ديناميكية: تختار وقفة لكل حدّ بحيث تبقى سرعة النطق (زمن الكلام لكل حرف) سلسة من جملة لأخرى
    // وتفضّل الوقفات الأطول (نهايات الجمل أطول من الفواصل). تتكيّف مع تغيّر السرعة تدريجياً فلا يتراكم الانحراف.
    const sp = pauses.map((p) => speechBefore(p.t));
    const reward = (k: number) => -3 * Math.min(pauses[k].len, 1);
    const LAMBDA = 4, AHEAD = 10, rate0 = speech / wSum;
    const best: number[][] = [], from: number[][] = [], rho: number[][] = [];
    for (let i = 0; i < nB; i++) { best.push(pauses.map(() => Infinity)); from.push(pauses.map(() => -1)); rho.push(pauses.map(() => rate0)); }
    const step = (cost0: number, rho0: number, sp0: number, i: number, k: number) => {
      const r = Math.max(1e-3, (sp[k] - sp0) / w[i]);
      return { cost: cost0 + LAMBDA * Math.log(r / rho0) ** 2 + reward(k), rho: 0.7 * rho0 + 0.3 * r };
    };
    const expect0 = rate0 * w[0]; // زمن الكلام المتوقع قبل الحد الأول
    for (let k = 0; k < pauses.length; k++) {
      if (pauses[k].t <= first + MIN_SUB) continue;
      if (sp[k] > expect0 * 2.5 + 1) break; // أبعد بكثير من أي حد أول معقول
      const r = step(0, rate0, 0, 0, k);
      best[0][k] = r.cost; rho[0][k] = r.rho;
    }
    for (let i = 1; i < nB; i++) {
      for (let j = 0; j < pauses.length; j++) {
        if (!isFinite(best[i - 1][j])) continue;
        for (let k = j + 1; k <= Math.min(pauses.length - 1, j + AHEAD); k++) {
          if (pauses[k].t < pauses[j].t + MIN_SUB) continue;
          const r = step(best[i - 1][j], rho[i - 1][j], sp[j], i, k);
          if (r.cost < best[i][k]) { best[i][k] = r.cost; from[i][k] = j; rho[i][k] = r.rho; }
        }
      }
    }
    let bk = -1, bc = Infinity;
    for (let k = 0; k < pauses.length; k++) {
      if (!isFinite(best[nB - 1][k])) continue;
      const r = Math.max(1e-3, (speech - sp[k]) / w[nB]);
      const c = best[nB - 1][k] + LAMBDA * Math.log(r / rho[nB - 1][k]) ** 2;
      if (c < bc) { bc = c; bk = k; }
    }
    if (bk >= 0) { for (let i = nB - 1; i >= 0; i--) { bounds.unshift(pauses[bk].t); bk = from[i][bk]; } }
  }
  if (bounds.length !== nB) {
    // لا وقفات كافية: توزيع تناسبي على زمن الكلام
    bounds = [];
    let cum = 0, prev = first;
    for (let i = 0; i < nB; i++) { cum += w[i]; prev = Math.max(wallAt(speech * (cum / wSum)), prev + MIN_SUB); bounds.push(prev); }
  }
  // لا حدود بعد نهاية الصوت: نضغط من النهاية للخلف ثم نضمن التزايد
  const cap = Math.max(total, 0.5);
  const last = Math.min(cap, segs[segs.length - 1].e + 0.4);
  const edges = [first, ...bounds, last];
  const gap = Math.min(MIN_SUB, cap / edges.length);
  for (let i = edges.length - 2; i >= 0; i--) edges[i] = Math.min(edges[i], edges[i + 1] - gap);
  for (let i = 0; i < edges.length; i++) {
    edges[i] = Math.max(0, edges[i]);
    if (i > 0) edges[i] = Math.max(edges[i], edges[i - 1]);
  }
  return sentences.map((text, index) => ({ text, start: edges[index], end: edges[index + 1], index }));
}

/** يفك ترميز الصوت محلياً ويستخرج مقاطع الكلام؛ null عند أي فشل */
export async function analyseSpeech(url: string): Promise<Seg[] | null> {
  try {
    const buf = await (await fetch(url)).arrayBuffer();
    if (buf.byteLength > 80 * 1024 * 1024) return null;
    const Ctx = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    try {
      const ab: AudioBuffer = await ctx.decodeAudioData(buf.slice(0));
      const chans = Array.from({ length: ab.numberOfChannels }, (_, c) => ab.getChannelData(c));
      const step = Math.max(1, Math.round(ab.sampleRate * HOP));
      const frames = Math.floor(ab.length / step);
      const rms = new Float32Array(frames);
      for (let f = 0; f < frames; f++) {
        let sum = 0, cnt = 0;
        for (const ch of chans) for (let i = f * step; i < (f + 1) * step; i += 2) { sum += ch[i] * ch[i]; cnt++; }
        rms[f] = Math.sqrt(sum / Math.max(1, cnt));
      }
      return speechSegments(rms, step / ab.sampleRate);
    } finally {
      try { await ctx.close(); } catch { /* ignore */ }
    }
  } catch {
    return null;
  }
}

// تعويض يدوي لزمن الترجمة (ث): موجب = تتأخر الترجمة، سالب = تتقدم؛ يُحفظ في المتصفح ويُطبَّق في المعاينة والتصدير
const OFF_KEY = 'hfd_sub_offset';
export const getSubOffset = (): number => {
  try { const v = parseFloat(localStorage.getItem(OFF_KEY) || '0'); return isFinite(v) ? Math.max(-1.5, Math.min(1.5, v)) : 0; } catch { return 0; }
};
export const setSubOffset = (v: number) => { try { localStorage.setItem(OFF_KEY, String(v)); } catch { /* ignore */ } };
export const shiftSubs = (subs: TimedSub[], off: number): TimedSub[] =>
  off ? subs.map((s) => ({ ...s, start: Math.max(0, s.start + off), end: Math.max(0, s.end + off) })) : subs;

/** الترجمة النشطة عند الزمن t: آخر ترجمة بدأت (تبقى خلال الفجوات والذيل)، والأولى قبل البداية */
export function pickSubtitle<T extends { start: number }>(subs: T[], t: number): T | null {
  if (!subs.length) return null;
  if (t < subs[0].start) return subs[0];
  for (let i = subs.length - 1; i >= 0; i--) if (t >= subs[i].start) return subs[i];
  return subs[0];
}

/** مرجع واحد للمعاينة والتصدير: SRT حقيقي (مستورد) إن وُجد، وإلا تحليل الصوت الفعلي */
export async function resolveTimedSubtitles(o: { srtContent?: string | null; text: string; audioUrl: string; total: number }): Promise<TimedSub[]> {
  if (o.srtContent && o.srtContent.includes('-->')) {
    const e = parseSrtTimedEntries(o.srtContent);
    if (e.length) return e.map((x, index) => ({ text: x.text, start: x.start, end: x.end, index }));
  }
  return buildTimedSubtitles(splitSentences(o.text), o.audioUrl, o.total);
}

/** الواجهة الوحيدة المستعملة: ترجمة موقَّتة من الصوت الفعلي، وعند الفشل التقدير القديم */
export async function buildTimedSubtitles(sentences: string[], audioUrl: string, total: number): Promise<TimedSub[]> {
  const segs = audioUrl ? await analyseSpeech(audioUrl) : null;
  return segs && segs.length ? alignSentences(sentences, segs, total) : estimateSubs(sentences, total);
}
