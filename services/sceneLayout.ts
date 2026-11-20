// services/sceneLayout.ts — تخطيط المشاهد يدوياً: كل الدوال نقية (بلا حالة ولا شبكة). المدد أعداد صحيحة بالثواني ومجموعها = مدة الصوت.
import { formatTimestampRange, parseSrtTimedEntries } from './storyboardTimingService';
import { splitSentences } from './subtitleSync';
import type { SceneItem } from './sceneImageService';

export type LayoutMode = 'even' | 'fixed' | 'manual';
export const QUICK_DURS = [3, 5, 8, 10];
export const MAX_SCENES = 60;

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const clampInt = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(Number.isFinite(v) ? v : lo)));

/** مجموع المدد = total تماماً، كل مدة ≥ 1 (الفائض/النقص على الأخير ثم على ما قبله). */
export function normalize(durs: number[], total: number): number[] {
  const T = Math.max(1, Math.round(total));
  let d = durs.map((x) => clampInt(x, 1, T)).slice(0, Math.min(MAX_SCENES, T));
  if (!d.length) d = [T];
  let diff = T - sum(d);
  for (let i = d.length - 1; i >= 0 && diff !== 0; i--) {
    if (diff > 0) { d[i] += diff; diff = 0; }
    else { const take = Math.min(-diff, d[i] - 1); d[i] -= take; diff += take; }
  }
  return d;
}

/** توزيع متساوٍ: n مشهداً، والباقي يُوزَّع ثانية ثانية على الأوائل. */
export function evenDurations(total: number, n: number): number[] {
  const T = Math.max(1, Math.round(total));
  const k = clampInt(n, 1, Math.min(MAX_SCENES, T));
  const base = Math.floor(T / k);
  const rem = T - base * k;
  return Array.from({ length: k }, (_, i) => base + (i < rem ? 1 : 0));
}

/** مدة ثابتة لكل مشهد؛ الباقي: يُضمّ للأخير إن كان أقل من نصف المدة وإلا يصير مشهداً قصيراً. */
export function fixedDurations(total: number, dur: number): number[] {
  const T = Math.max(1, Math.round(total));
  const d = clampInt(dur, 1, T);
  const n = Math.floor(T / d);
  const out = Array.from({ length: n }, () => d);
  const rem = T - n * d;
  if (rem > 0) { if (rem * 2 >= d) out.push(rem); else out[n - 1] += rem; }
  return normalize(out, T);
}

/** تغيير مدة المشهد i إلى v، والفرق يُؤخذ من/يُعطى للمشاهد التالية (أو السابقة إن كان الأخير). المجموع ثابت. */
export function setDuration(durs: number[], i: number, v: number, total: number): number[] {
  const n = durs.length;
  if (i < 0 || i >= n || n < 2) return normalize(durs, total);
  const d = durs.slice();
  const order = i < n - 1 ? Array.from({ length: n - 1 - i }, (_, k) => i + 1 + k) : Array.from({ length: i }, (_, k) => i - 1 - k);
  const room = order.reduce((s, j) => s + (d[j] - 1), 0);
  let want = clampInt(v, 1, d[i] + room);
  let delta = want - d[i];
  d[i] = want;
  if (delta > 0) { for (const j of order) { const take = Math.min(delta, d[j] - 1); d[j] -= take; delta -= take; if (!delta) break; } }
  else if (delta < 0) { d[order[0]] += -delta; }
  return normalize(d, total);
}

/** تقسيم المشهد i إلى نصفين (يحتاج مدة ≥ 2). */
export function splitAt(durs: number[], i: number): number[] {
  if (durs.length >= MAX_SCENES || i < 0 || i >= durs.length || durs[i] < 2) return durs;
  const a = Math.floor(durs[i] / 2);
  const out = durs.slice();
  out.splice(i, 1, a, durs[i] - a);
  return out;
}

/** حذف المشهد i؛ مدته تُضمّ للتالي (أو السابق إن كان الأخير). */
export function removeAt(durs: number[], i: number): number[] {
  if (durs.length < 2 || i < 0 || i >= durs.length) return durs;
  const out = durs.slice();
  const [gone] = out.splice(i, 1);
  out[i < out.length ? i : out.length - 1] += gone;
  return out;
}

/** إضافة مشهد في الآخر بمدة want (افتراضياً 3) تُؤخذ من أطول مشهد (يبقى له ثانية على الأقل). */
export function addEnd(durs: number[], want = 3): number[] {
  if (durs.length >= MAX_SCENES) return durs;
  let li = 0;
  durs.forEach((x, k) => { if (x > durs[li]) li = k; });
  const take = Math.min(want, durs[li] - 1);
  if (take < 1) return durs;
  const out = durs.slice();
  out[li] -= take;
  out.push(take);
  return out;
}

/** المدد الحالية من المشاهد القائمة (للتحرير اليدوي). */
export function durationsOf(scenes: Pick<SceneItem, 'startSec' | 'endSec'>[], total: number): number[] {
  const d = scenes.map((s) => Math.max(1, Math.round((s.endSec ?? 0) - (s.startSec ?? 0))));
  return normalize(d, total);
}

export interface Narration { textFor: (st: number, en: number) => string }

/** نص السرد داخل مدى زمني: من SRT إن وُجد وإلا بنسبة طول الجمل إلى مدة الصوت. */
export function makeNarration(srt: string | undefined | null, text: string, total: number): Narration {
  let entries: { start: number; end: number; text: string }[] = [];
  try { if (srt && srt.includes('-->')) entries = parseSrtTimedEntries(srt); } catch { entries = []; }
  if (entries.length) {
    return { textFor: (st, en) => entries.filter((e) => { const m = (e.start + e.end) / 2; return m >= st && m < en; }).map((e) => e.text.trim()).filter(Boolean).join(' ') };
  }
  let sents: string[] = [];
  try { sents = splitSentences(text || '').map((s) => s.trim()).filter(Boolean); } catch { sents = []; }
  const lens = sents.map((s) => s.length || 1);
  const all = sum(lens) || 1;
  const T = Math.max(1, total);
  return {
    textFor: (st, en) => {
      let acc = 0; const out: string[] = [];
      sents.forEach((s, k) => { const m = ((acc + lens[k] / 2) / all) * T; acc += lens[k]; if (m >= st && m < en) out.push(s); });
      return out.join(' ');
    },
  };
}

const placeholder = (idx: number, tr: string) => `مشهد ${idx} (${tr})`;
const isPlaceholder = (t?: string) => !t || /^مشهد \d+ \(/.test(t) || /^Scene \d+/.test(t);

/** يبني قائمة المشاهد من المدد: يحتفظ بالمشاهد القائمة بالترتيب (صورها وأوصافها) ويضيف جديدة فارغة، ويضع الراية manual. */
export function layoutScenes(old: SceneItem[], durs: number[], total: number, narr: Narration): SceneItem[] {
  const T = Math.max(1, Math.round(total));
  const d = normalize(durs, T);
  let t = 0;
  const stamp = Date.now();
  return d.map((len, i) => {
    const st = t;
    const en = i === d.length - 1 ? T : t + len;
    t += len;
    const idx = i + 1;
    const timeRange = formatTimestampRange(st, en);
    const base = old[i];
    const heard = narr.textFor(st, en);
    if (base) {
      return { ...base, sceneIndex: idx, startSec: st, endSec: en, timeRange, manual: true,
        sentenceText: isPlaceholder(base.sentenceText) ? (heard || placeholder(idx, timeRange)) : base.sentenceText };
    }
    return {
      id: `manual_scene_${stamp}_${idx}`,
      sentenceText: heard || placeholder(idx, timeRange),
      imageUrl: '',
      sceneIndex: idx,
      timeRange,
      startSec: st,
      endSec: en,
      cinematicPrompt: '',
      visualTheme: `Scene ${idx} (${timeRange})`,
      isLoading: false,
      isFailed: false,
      retryCount: 0,
      manual: true,
    } as SceneItem;
  });
}

/** كم مشهداً فيه صورة سيُحذف لو صار العدد n. */
export function droppedWithImages(old: SceneItem[], n: number): number {
  return old.slice(n).filter((s) => !!s.imageUrl).length;
}
