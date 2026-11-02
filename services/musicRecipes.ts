/**
 * وصفات موسيقى خلفية مولَّدة حسابياً (بلا ملفات ولا API).
 * كل نمط = بيانات فقط: سرعة، أوتار، طبقة، باس، أربيجيو، إيقاع، جرس. المولّد واحد لكل الأنماط.
 */
export interface MusicRecipe {
  id: string; icon: string; short: string; title: string;
  bpm: number;
  /** أوتار كل مازورة (أرقام MIDI) */
  bars: number[][];
  pad: { gain: number; harm: number[]; lfo: number; attack?: number };
  bass?: { steps: number[]; gain: number; oct?: number };
  /** كل خطوة = ربع ضربة؛ القيمة فهرس نغمة الوتر (أو -1 صمت). oct: إزاحة بالأوكتافات */
  arp?: { steps: number[]; gain: number; decay: number; oct: number; harm?: number[]; scale?: number[] };
  kick?: { steps: number[]; gain: number };
  hat?: { steps: number[]; gain: number };
  bell?: { everyBeats: number; gain: number; notes: number[] };
  /** معامل مرشح تمرير منخفض (0..1)؛ أصغر = أنعم */
  lp: number;
}

const m = (...x: number[]) => x;
const X = 1, _ = 0;
const S16 = (s: string) => s.replace(/\s/g, '').split('').map((c) => (c === 'x' || c === '1' ? 1 : 0));
const A16 = (s: string) => s.trim().split(/\s+/).map(Number);

export const MUSIC_RECIPES: MusicRecipe[] = [
  { id: 'calm', icon: '🌊', short: 'هدوء', title: 'موسيقى هادئة مريحة للتأمل والسرد الرقيق', bpm: 60,
    bars: [m(48, 55, 64, 67), m(45, 52, 60, 64), m(41, 48, 57, 60), m(43, 50, 59, 62)],
    pad: { gain: 0.05, harm: [1, 0.3], lfo: 0.12, attack: 2 }, bell: { everyBeats: 8, gain: 0.03, notes: m(79, 81, 84, 86) }, lp: 0.12 },
  { id: 'lofi', icon: '🎧', short: 'لو-في', title: 'إيقاع هادئ دافئ بنكهة جاز خفيف', bpm: 78,
    bars: [m(48, 55, 59, 64), m(45, 52, 60, 64), m(50, 57, 60, 65), m(43, 50, 59, 65)],
    pad: { gain: 0.035, harm: [1, 0.4], lfo: 0.2 },
    bass: { steps: A16('1 0 0 0 0 0 1 0 1 0 0 0 0 0 0 0'), gain: 0.09 },
    arp: { steps: A16('-1 -1 2 -1 -1 3 -1 -1 -1 -1 1 -1 -1 -1 3 -1'), gain: 0.05, decay: 6, oct: 1 },
    kick: { steps: S16('x.....x...x.....'), gain: 0.1 }, hat: { steps: S16('..x...x...x...x.'), gain: 0.025 }, lp: 0.09 },
  { id: 'ethereal', icon: '☁️', short: 'سماوي', title: 'أجواء سماوية رحبة بلمعات عالية', bpm: 50,
    bars: [m(50, 57, 62, 66, 69), m(52, 59, 64, 67, 71)],
    pad: { gain: 0.05, harm: [1, 0.5, 0.2], lfo: 0.09, attack: 3 }, bell: { everyBeats: 4, gain: 0.035, notes: m(81, 83, 86, 88, 90) }, lp: 0.2 },
  { id: 'epic', icon: '⚔️', short: 'ملحمي', title: 'موسيقى ملحمية ضخمة مثيرة', bpm: 100,
    bars: [m(38, 45, 50, 53), m(34, 41, 46, 50), m(41, 48, 53, 57), m(36, 43, 48, 52)],
    pad: { gain: 0.05, harm: [1, 0.5, 0.3], lfo: 0.15 },
    bass: { steps: A16('1 0 1 0 1 0 1 0 1 0 1 0 1 0 1 0'), gain: 0.1, oct: 0 },
    kick: { steps: S16('x.......x.......'), gain: 0.2 }, hat: { steps: S16('....x.......x...'), gain: 0.05 }, lp: 0.3 },
  { id: 'action', icon: '🔥', short: 'أكشن', title: 'إيقاع سريع متوتر للمشاهد الحماسية', bpm: 140,
    bars: [m(40, 47, 52, 55), m(36, 43, 48, 52), m(43, 50, 55, 59), m(38, 45, 50, 54)],
    pad: { gain: 0.03, harm: [1, 0.5], lfo: 0.3 },
    bass: { steps: A16('1 0 1 1 1 0 1 1 1 0 1 1 1 0 1 1'), gain: 0.08 },
    arp: { steps: A16('0 1 2 3 2 1 0 1 0 1 2 3 2 1 0 1'), gain: 0.04, decay: 10, oct: 1, harm: [1, 0.4] },
    kick: { steps: S16('x...x...x...x...'), gain: 0.2 }, hat: { steps: S16('x.x.x.x.x.x.x.x.'), gain: 0.04 }, lp: 0.35 },
  { id: 'motivate', icon: '🚀', short: 'تحفيزي', title: 'موسيقى مشرقة محفزة للإنجاز والطموح', bpm: 118,
    bars: [m(48, 55, 60, 64), m(43, 50, 55, 59), m(45, 52, 57, 60), m(41, 48, 53, 57)],
    pad: { gain: 0.035, harm: [1, 0.4], lfo: 0.25 },
    bass: { steps: A16('1 0 0 0 1 0 0 0 1 0 0 0 1 0 0 1'), gain: 0.08 },
    arp: { steps: A16('0 -1 1 -1 2 -1 3 -1 2 -1 1 -1 0 -1 1 -1'), gain: 0.05, decay: 8, oct: 1, harm: [1, 0.3] },
    kick: { steps: S16('x...x...x...x...'), gain: 0.14 }, hat: { steps: S16('..x...x...x...x.'), gain: 0.035 }, lp: 0.3 },
  { id: 'electro', icon: '🎛️', short: 'إلكتروني', title: 'نبض إلكتروني عصري متواصل', bpm: 124,
    bars: [m(45, 52, 57, 60), m(45, 52, 57, 60), m(41, 48, 53, 57), m(43, 50, 55, 59)],
    pad: { gain: 0.025, harm: [1, 0.6, 0.4], lfo: 0.4 },
    bass: { steps: A16('1 0 1 0 1 0 1 0 1 0 1 0 1 0 1 0'), gain: 0.09 },
    arp: { steps: A16('0 2 1 3 0 2 1 3 0 2 1 3 0 2 1 3'), gain: 0.03, decay: 12, oct: 1, harm: [1, 0.7, 0.4] },
    kick: { steps: S16('x...x...x...x...'), gain: 0.18 }, hat: { steps: S16('..x...x...x...x.'), gain: 0.04 }, lp: 0.4 },
  { id: 'suspense', icon: '🕵️', short: 'تشويق', title: 'ترقب وغموض بنبض خافت', bpm: 70,
    bars: [m(36, 43, 51, 54), m(34, 41, 49, 52), m(36, 43, 51, 54), m(31, 38, 46, 49)],
    pad: { gain: 0.05, harm: [1, 0.6, 0.3], lfo: 0.35, attack: 2 },
    kick: { steps: S16('x.x.............'), gain: 0.16 }, bell: { everyBeats: 6, gain: 0.03, notes: m(84, 85, 90) }, lp: 0.15 },
  { id: 'sad', icon: '🌧️', short: 'حزين', title: 'موسيقى حزينة عاطفية بطيئة', bpm: 56,
    bars: [m(45, 52, 57, 60), m(40, 47, 52, 56), m(41, 48, 53, 57), m(36, 43, 48, 52)],
    pad: { gain: 0.035, harm: [1, 0.3], lfo: 0.1, attack: 2 },
    arp: { steps: A16('0 -1 -1 -1 1 -1 -1 -1 2 -1 -1 -1 1 -1 -1 -1'), gain: 0.06, decay: 3, oct: 1 }, lp: 0.1 },
  { id: 'oriental', icon: '🏜️', short: 'شرقي', title: 'نكهة شرقية بمقام حجاز وإيقاع طبل', bpm: 92,
    bars: [m(50, 57, 62, 66), m(50, 57, 62, 66), m(51, 58, 62, 67), m(50, 57, 62, 66)],
    pad: { gain: 0.035, harm: [1, 0.5], lfo: 0.2 },
    arp: { steps: A16('0 -1 1 2 -1 3 2 1 -1 0 1 -1 2 3 -1 -1'), gain: 0.05, decay: 5, oct: 1, harm: [1, 0.5],
      scale: m(0, 1, 4, 5, 7, 8, 10, 12) },
    kick: { steps: S16('x..x..x...x.x...'), gain: 0.14 }, hat: { steps: S16('..x...x...x...x.'), gain: 0.05 }, lp: 0.25 },
  { id: 'kids', icon: '🎈', short: 'مرح', title: 'لحن مرح خفيف للأطفال والمشاهد الطريفة', bpm: 110,
    bars: [m(48, 55, 60, 64), m(53, 57, 60, 65), m(55, 59, 62, 67), m(48, 55, 60, 64)],
    pad: { gain: 0.02, harm: [1, 0.3], lfo: 0.2 },
    bass: { steps: A16('1 0 0 0 0 0 1 0 1 0 0 0 0 0 1 0'), gain: 0.07 },
    arp: { steps: A16('0 1 2 3 2 1 0 -1 0 1 2 3 2 1 0 -1'), gain: 0.06, decay: 9, oct: 2, harm: [1, 0.2] },
    kick: { steps: S16('x.......x.......'), gain: 0.09 }, lp: 0.35 },
  { id: 'adventure', icon: '🧭', short: 'مغامرة', title: 'إيقاع مغامرة واستكشاف', bpm: 96,
    bars: [m(50, 57, 62, 66), m(48, 55, 60, 64), m(43, 50, 55, 59), m(50, 57, 62, 66)],
    pad: { gain: 0.04, harm: [1, 0.4], lfo: 0.2 },
    bass: { steps: A16('1 0 0 1 0 0 1 0 1 0 0 1 0 0 1 0'), gain: 0.09 },
    arp: { steps: A16('0 -1 1 -1 2 -1 3 2 1 -1 0 -1 1 -1 2 -1'), gain: 0.045, decay: 7, oct: 1 },
    kick: { steps: S16('x.....x.x.....x.'), gain: 0.15 }, hat: { steps: S16('..x...x...x...x.'), gain: 0.04 }, lp: 0.3 }
];
export const MUSIC_RECIPE_IDS = MUSIC_RECIPES.map((r) => r.id);
export type MusicRecipeId = 'calm' | 'lofi' | 'ethereal' | 'epic' | 'action' | 'motivate' | 'electro' | 'suspense' | 'sad' | 'oriental' | 'kids' | 'adventure';
export const getRecipe = (id: string): MusicRecipe | undefined => MUSIC_RECIPES.find((r) => r.id === id);

const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
const TAU = Math.PI * 2;

/** يملأ قناتين بموسيقى الوصفة (القيمة غير مطبَّعة؛ التطبيع يتم خارجاً) */
export function synthRecipe(r: MusicRecipe, left: Float32Array, right: Float32Array, sr: number, dur: number): void {
  const n = left.length;
  const beat = 60 / r.bpm;
  const step = beat / 4;
  const barLen = beat * 4;
  const attack = r.pad.attack ?? 1.5;
  let fL = 0, fR = 0, seed = 1337;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const bar = Math.floor(t / barLen) % r.bars.length;
    const chord = r.bars[bar];
    const s16 = Math.floor(t / step);
    const ph = t - s16 * step;
    let v = 0;
    // pad
    const lfo = 1 + 0.15 * Math.sin(TAU * r.pad.lfo * t);
    let pad = 0;
    for (let k = 0; k < chord.length; k++) {
      const f = hz(chord[k]);
      for (let h = 0; h < r.pad.harm.length; h++) pad += Math.sin(TAU * f * (h + 1) * t + k) * r.pad.harm[h];
    }
    v += pad * (r.pad.gain / chord.length) * lfo;
    // bass
    if (r.bass && r.bass.steps[s16 % r.bass.steps.length]) {
      v += Math.sin(TAU * hz(chord[0] + (r.bass.oct ?? 0)) * t) * Math.exp(-ph * 5) * r.bass.gain;
    }
    // arp
    if (r.arp) {
      const idx = r.arp.steps[s16 % r.arp.steps.length];
      if (idx >= 0) {
        let note: number;
        if (r.arp.scale) note = chord[0] + 12 * (r.arp.oct - 1) + r.arp.scale[idx % r.arp.scale.length];
        else note = chord[idx % chord.length] + 12 * r.arp.oct;
        const f = hz(note);
        const env = Math.exp(-ph * r.arp.decay);
        const hh = r.arp.harm || [1];
        let a = 0;
        for (let h = 0; h < hh.length; h++) a += Math.sin(TAU * f * (h + 1) * t) * hh[h];
        v += a * env * r.arp.gain;
      }
    }
    // kick
    if (r.kick && r.kick.steps[s16 % r.kick.steps.length]) {
      v += Math.sin(TAU * (45 + 90 * Math.exp(-ph * 30)) * ph) * Math.exp(-ph * 9) * r.kick.gain;
    }
    // hat
    if (r.hat && r.hat.steps[s16 % r.hat.steps.length]) {
      v += rnd() * Math.exp(-ph * 60) * r.hat.gain;
    }
    // bell
    if (r.bell) {
      const bt = t % (beat * r.bell.everyBeats);
      if (bt < 2.5) {
        const k = Math.floor(t / (beat * r.bell.everyBeats)) % r.bell.notes.length;
        v += Math.sin(TAU * hz(r.bell.notes[k]) * t) * Math.exp(-bt * 2.5) * r.bell.gain;
      }
    }
    const env = Math.min(1, t / attack) * Math.min(1, (dur - t) / 2);
    v *= env;
    fL += r.lp * (v - fL);
    fR += r.lp * (v * 0.96 - fR);
    left[i] = fL; right[i] = fR;
  }
}
import { NATURE_SHORT } from './natureSounds';
export const MUSIC_SHORT: Record<string, string> = { ...NATURE_SHORT, ...Object.fromEntries(MUSIC_RECIPES.map((r) => [r.id, r.short])), custom: 'موسيقاي' };
