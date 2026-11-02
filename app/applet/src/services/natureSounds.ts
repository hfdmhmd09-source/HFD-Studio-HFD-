/* أصوات الطبيعة المولَّدة محلياً (ضجيج مفلتر + أحداث عشوائية)؛ تُستعمل كنمط خلفية أو كطبقة فوق الموسيقى. 0 API */
const TAU = Math.PI * 2;
type Fn = (out: Float32Array, sr: number, dur: number, seed: number, ch: number) => void;

const mk = (seed: number) => { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2147483648 - 1; }; };
const u01 = (r: () => number) => (r() + 1) / 2;
const lpA = (fc: number, sr: number) => 1 - Math.exp(-TAU * fc / sr);
const pinkGen = () => {
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  return (w: number) => {
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    const o = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; return o;
  };
};
const pan = (r: () => number, ch: number) => { const p = u01(r); return ch ? Math.sqrt(p) : Math.sqrt(1 - p); };

const rainFn = (heavy: boolean): Fn => (out, sr, dur, seed, ch) => {
  const r = mk(seed * 7 + ch * 131 + 11), re = mk(seed), pk = pinkGen();
  const aHi = lpA(heavy ? 5200 : 7500, sr), aLo = lpA(heavy ? 250 : 400, sr);
  let l1 = 0, l2 = 0;
  for (let i = 0; i < out.length; i++) {
    const p = pk(r()); l1 += aHi * (p - l1); l2 += aLo * (l1 - l2);
    out[i] = (l1 - l2) * (heavy ? 1.1 : 0.7) * (1 + 0.12 * Math.sin(TAU * 0.13 * (i / sr) + ch));
  }
  const n = Math.floor(dur * (heavy ? 90 : 45));
  for (let k = 0; k < n; k++) {
    const t0 = u01(re) * dur, amp = (0.1 + 0.9 * Math.pow(u01(re), 3)) * (heavy ? 0.5 : 0.35);
    const len = Math.floor(sr * (0.004 + 0.012 * u01(re))), f = 1800 + u01(re) * 4500, g = pan(re, ch), s = Math.floor(t0 * sr);
    for (let j = 0; j < len && s + j < out.length; j++) out[s + j] += Math.sin(TAU * f * j / sr) * Math.exp(-j / (len * 0.25)) * amp * g;
  }
  if (heavy) {
    let t = 8 + u01(re) * 8;
    while (t < dur) {
      const s = Math.floor(t * sr), len = Math.floor(sr * 4.5), a = lpA(110, sr), g = 0.7 + 0.3 * u01(re); let y = 0;
      for (let j = 0; j < len && s + j < out.length; j++) {
        y += a * (r() - y);
        out[s + j] += y * 4 * g * Math.min(1, j / (sr * 0.25)) * Math.exp(-j / (sr * 1.4));
      }
      t += 14 + u01(re) * 12;
    }
  }
};

const wavesFn: Fn = (out, sr, dur, seed, ch) => {
  const r = mk(seed * 5 + ch * 17 + 3), pk = pinkGen(); let l1 = 0, l2 = 0, h = 0;
  const period = 9 + ch * 1.3;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr, ph = (t / period) % 1;
    const env = ph < 0.55 ? Math.pow(Math.sin(Math.PI / 2 * ph / 0.55), 2) : Math.pow(Math.cos(Math.PI / 2 * (ph - 0.55) / 0.45), 1.5);
    const w = pk(r()), a = Math.min(0.9, TAU * (300 + 2800 * env) / sr);
    l1 += a * (w - l1); l2 += a * (l1 - l2); h += 0.25 * (w - h);
    out[i] = l2 * (0.4 + 0.9 * env) * 2 + (w - h) * Math.pow(env, 3) * 0.5;
  }
};

const waterfallFn: Fn = (out, sr, dur, seed, ch) => {
  const r = mk(seed * 3 + ch * 29 + 5), pk = pinkGen(), aH = lpA(150, sr), aL = lpA(7000, sr), aM = lpA(3, sr), aB = lpA(90, sr);
  let hp = 0, lp = 0, m = 0, b = 0;
  for (let i = 0; i < out.length; i++) {
    const p = pk(r()); hp += aH * (p - hp); lp += aL * ((p - hp) - lp); m += aM * (r() - m); b += aB * (r() - b);
    out[i] = lp * (1 + 2.5 * m) + b * 3;
  }
};

const streamFn: Fn = (out, sr, dur, seed, ch) => {
  const r = mk(seed * 11 + ch * 7 + 2), re = mk(seed), pk = pinkGen(), aH = lpA(500, sr), aL = lpA(4500, sr), aM = lpA(7, sr);
  let hp = 0, lp = 0, m = 0;
  for (let i = 0; i < out.length; i++) {
    const p = pk(r()); hp += aH * (p - hp); lp += aL * ((p - hp) - lp); m += aM * (r() - m);
    out[i] = lp * (1 + 4 * m) * 0.8;
  }
  const n = Math.floor(dur * 7);
  for (let k = 0; k < n; k++) {
    const s = Math.floor(u01(re) * dur * sr), len = Math.floor(sr * (0.04 + 0.05 * u01(re))), f0 = 500 + u01(re) * 900, g = pan(re, ch), amp = 0.12 + 0.2 * u01(re);
    let ph = 0;
    for (let j = 0; j < len && s + j < out.length; j++) {
      const u = j / len; ph += TAU * f0 * (1 + 0.6 * u) / sr;
      out[s + j] += Math.sin(ph) * Math.pow(Math.sin(Math.PI * u), 2) * amp * g;
    }
  }
};

const windFn = (desert: boolean): Fn => (out, sr, dur, seed, ch) => {
  const r = mk(seed * 13 + ch * 41 + 9), aG = lpA(0.25, sr);
  let brown = 0, g = 0, l1 = 0, l2 = 0, low = 0, band = 0;
  for (let i = 0; i < out.length; i++) {
    const w = r(); brown = brown * 0.995 + w * 0.06; g += aG * (r() - g);
    const gust = Math.max(0, Math.min(1, 0.5 + g * 14)), a = Math.min(0.5, TAU * (200 + 900 * gust) / sr);
    l1 += a * (brown - l1); l2 += a * (l1 - l2);
    let v = l2 * (0.4 + 1.1 * gust) * 3;
    if (desert) {
      const f = 2 * Math.sin(Math.PI * (600 + 1300 * gust) / sr), hi = w * 0.3 - low - 0.1 * band;
      band += f * hi; low += f * band; v = v * 0.7 + band * (0.5 + gust) * 1.6;
    }
    out[i] = v;
  }
};

const birdsFn: Fn = (out, sr, dur, seed, ch) => {
  const r = mk(seed * 17 + ch * 3 + 1), re = mk(seed + 99), pk = pinkGen(), aL = lpA(800, sr); let l = 0;
  for (let i = 0; i < out.length; i++) { l += aL * (pk(r()) - l); out[i] = l * 0.12; }
  [[2200, 3200], [3400, 5200], [2600, 4200]].forEach((rg) => {
    let t = u01(re) * 2; const p = pan(re, ch);
    while (t < dur) {
      const notes = 3 + Math.floor(u01(re) * 4), base = rg[0] + u01(re) * (rg[1] - rg[0]);
      let tt = t;
      for (let n = 0; n < notes; n++) {
        const nd = 0.06 + 0.08 * u01(re), f0 = base * (0.85 + 0.4 * u01(re)), gl = -0.3 + 0.7 * u01(re), vib = u01(re) > 0.5 ? 28 : 0;
        const s = Math.floor(tt * sr), len = Math.floor(nd * sr); let ph = 0;
        for (let j = 0; j < len && s + j < out.length; j++) {
          const u = j / len, f = f0 * (1 + gl * u) * (1 + (vib ? 0.03 * Math.sin(TAU * vib * j / sr) : 0));
          ph += TAU * f / sr;
          out[s + j] += (Math.sin(ph) + 0.25 * Math.sin(2 * ph)) * Math.pow(Math.sin(Math.PI * u), 1.2) * 0.35 * p;
        }
        tt += nd + 0.05 + 0.04 * u01(re);
      }
      t += 2 + u01(re) * 4.5;
    }
  });
};

const forestFn: Fn = (out, sr, dur, seed, ch) => {
  const r = mk(seed * 19 + ch * 5 + 4), re = mk(seed + 7), pk = pinkGen(), aL = lpA(600, sr); let l = 0;
  const crickets = [4300, 4700, 5100].map((f) => ({ f: f + u01(re) * 150, off: u01(re) * 0.6, T: 0.55 + u01(re) * 0.15, p: pan(re, ch) }));
  for (let i = 0; i < out.length; i++) {
    const t = i / sr; l += aL * (pk(r()) - l);
    let v = l * 0.25 * (1 + 0.3 * Math.sin(TAU * 0.07 * t));
    for (const c of crickets) {
      const ub = (t + c.off) % c.T;
      if (ub < 0.25) { const pp = (ub * 32) % 1; if (pp < 0.6) v += Math.sin(TAU * c.f * t) * Math.pow(Math.sin(Math.PI * pp / 0.6), 2) * 0.09 * c.p; }
    }
    out[i] = v;
  }
  let t = 6 + u01(re) * 8;
  while (t < dur) {
    const p = pan(re, ch);
    for (let k = 0; k < 2; k++) {
      const s = Math.floor((t + k * 0.55) * sr), len = Math.floor(0.35 * sr); let ph = 0;
      for (let j = 0; j < len && s + j < out.length; j++) {
        const u = j / len; ph += TAU * (420 - 40 * u) / sr;
        out[s + j] += Math.sin(ph) * Math.pow(Math.sin(Math.PI * u), 1.5) * 0.3 * p;
      }
    }
    t += 14 + u01(re) * 10;
  }
};

const fireFn: Fn = (out, sr, dur, seed, ch) => {
  const r = mk(seed * 23 + ch * 9 + 6), re = mk(seed + 3), pk = pinkGen(), aB = lpA(420, sr), aH = lpA(3000, sr), aS = lpA(0.5, sr);
  let b = 0, h = 0, sm = 0;
  for (let i = 0; i < out.length; i++) {
    const w = r(), p = pk(w); b += aB * (w - b); h += aH * (p - h); sm += aS * (r() - sm);
    out[i] = b * 2.2 * (1 + 3 * sm) + (p - h) * 0.25;
  }
  const n = Math.floor(dur * 26);
  for (let k = 0; k < n; k++) {
    const s = Math.floor(u01(re) * dur * sr), len = Math.floor(sr * (0.001 + 0.004 * u01(re))), amp = 0.05 + 0.9 * Math.pow(u01(re), 4), g = pan(re, ch);
    for (let j = 0; j < len && s + j < out.length; j++) out[s + j] += r() * Math.exp(-4 * j / len) * amp * g;
  }
  const m = Math.floor(dur * 0.6);
  for (let k = 0; k < m; k++) {
    const s = Math.floor(u01(re) * dur * sr), len = Math.floor(sr * 0.08), g = pan(re, ch), a = lpA(900, sr); let y = 0;
    for (let j = 0; j < len && s + j < out.length; j++) { y += a * (r() - y); out[s + j] += y * 3.5 * Math.exp(-5 * j / len) * g; }
  }
};

export interface NatureSound { id: string; icon: string; short: string; title: string; fn: Fn; seed: number }
export const NATURE_SOUNDS: NatureSound[] = [
  { id: 'n_rain', icon: '🌧', short: 'مطر خفيف', title: 'مطر خفيف هادئ', fn: rainFn(false), seed: 101 },
  { id: 'n_storm', icon: '⛈', short: 'عاصفة', title: 'مطر غزير مع رعد بعيد', fn: rainFn(true), seed: 202 },
  { id: 'n_waves', icon: '🌊', short: 'أمواج', title: 'أمواج بحر تتتابع', fn: wavesFn, seed: 303 },
  { id: 'n_waterfall', icon: '💧', short: 'شلال', title: 'شلال متدفق', fn: waterfallFn, seed: 404 },
  { id: 'n_stream', icon: '🏞', short: 'جدول', title: 'جدول ماء صغير', fn: streamFn, seed: 505 },
  { id: 'n_wind', icon: '🌬', short: 'رياح', title: 'رياح هادئة بين الأشجار', fn: windFn(false), seed: 606 },
  { id: 'n_birds', icon: '🐦', short: 'طيور', title: 'طيور صباحية', fn: birdsFn, seed: 707 },
  { id: 'n_night', icon: '🌙', short: 'غابة ليلاً', title: 'غابة ليلية (صراصير وبومة بعيدة)', fn: forestFn, seed: 808 },
  { id: 'n_fire', icon: '🔥', short: 'نار', title: 'نار موقد تفرقع', fn: fireFn, seed: 909 },
  { id: 'n_desert', icon: '🏜', short: 'صحراء', title: 'رياح صحراء مع صفير خفيف', fn: windFn(true), seed: 1010 }
];
export type NatureId = 'n_rain' | 'n_storm' | 'n_waves' | 'n_waterfall' | 'n_stream' | 'n_wind' | 'n_birds' | 'n_night' | 'n_fire' | 'n_desert';
export const isNatureId = (id: string): boolean => NATURE_SOUNDS.some((n) => n.id === id);
export const NATURE_SHORT: Record<string, string> = Object.fromEntries(NATURE_SOUNDS.map((n) => [n.id, n.short]));

/** يملأ قناتين: توحيد الجهارة (RMS) ثم حدّ ناعم ثم تلاشٍ في الطرفين */
export function synthNature(id: string, left: Float32Array, right: Float32Array, sr: number, dur: number): void {
  const n = NATURE_SOUNDS.find((x) => x.id === id);
  if (!n) return;
  n.fn(left, sr, dur, n.seed, 0);
  n.fn(right, sr, dur, n.seed, 1);
  let ss = 0;
  for (let i = 0; i < left.length; i++) ss += left[i] * left[i] + right[i] * right[i];
  const rms = Math.sqrt(ss / Math.max(1, left.length * 2)) || 1, k = 0.12 / rms, lim = Math.tanh(1.2);
  for (let i = 0; i < left.length; i++) {
    const t = i / sr, f = Math.min(1, t / 1.5) * Math.min(1, (dur - t) / 2);
    left[i] = (Math.tanh(left[i] * k * 1.2) / lim) * f;
    right[i] = (Math.tanh(right[i] * k * 1.2) / lim) * f;
  }
}

/* طبقة الطبيعة الاختيارية فوق الصوت (يقرؤها محرك الصوت مباشرة) */
const KEY = 'hfd_nature';
export interface NaturePref { id: string; vol: number }
export const loadNature = (): NaturePref => {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    const id = typeof o?.id === 'string' && isNatureId(o.id) ? o.id : 'none';
    const vol = typeof o?.vol === 'number' && o.vol >= 0.05 && o.vol <= 1 ? o.vol : 0.35;
    return { id, vol };
  } catch { return { id: 'none', vol: 0.35 }; }
};
export const saveNature = (p: NaturePref) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} };
