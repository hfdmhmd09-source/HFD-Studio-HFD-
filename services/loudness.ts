// تثبيت مستوى الصوت (تقريب ITU-R BS.1770): قياس LUFS المتكامل محلياً ثم حساب كسب لبلوغ الهدف. 0 طلب API.
export const LOUD_TARGET = -14;
const KEY = 'hfd_loud';
export const getLoudOn = (): boolean => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export const setLoudOn = (on: boolean) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} };

export const measureLufs = async (buf: AudioBuffer): Promise<number> => {
  const OAC: any = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  const sr = buf.sampleRate, len = buf.length, nch = buf.numberOfChannels;
  const off = new OAC(nch, len, sr);
  const src = off.createBufferSource(); src.buffer = buf;
  const hs = off.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 1500; hs.gain.value = 4;
  const hp = off.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38; hp.Q.value = 0.5;
  src.connect(hs); hs.connect(hp); hp.connect(off.destination); src.start();
  const out: AudioBuffer = await off.startRendering();
  const block = Math.round(0.4 * sr), hop = Math.round(0.1 * sr);
  const ms: number[] = [];
  const chans = Array.from({ length: nch }, (_, c) => out.getChannelData(c));
  for (let s = 0; s + block <= len; s += hop) {
    let sum = 0;
    for (let c = 0; c < nch; c++) { const d = chans[c]; let a = 0; for (let i = s; i < s + block; i++) a += d[i] * d[i]; sum += a / block; }
    ms.push(sum);
  }
  if (!ms.length) return -Infinity;
  const lu = (v: number) => -0.691 + 10 * Math.log10(v);
  const g1 = ms.filter((v) => v > 0 && lu(v) > -70);
  if (!g1.length) return -Infinity;
  const rel = lu(g1.reduce((a, b) => a + b, 0) / g1.length) - 10;
  const g2 = g1.filter((v) => lu(v) > rel);
  return g2.length ? lu(g2.reduce((a, b) => a + b, 0) / g2.length) : -Infinity;
};

export interface LoudResult { lufs: number; gainDb: number; }
// يعيد الكسب (dB) المحصور بين -12 و+12؛ أي فشل ⇒ كسب 0 (لا يوقف التصدير أبداً)
export const computeLoudGain = async (audioUrl: string, target = LOUD_TARGET): Promise<LoudResult> => {
  try {
    const ab = await (await fetch(audioUrl)).arrayBuffer();
    const AC: any = (window as any).AudioContext || (window as any).webkitAudioContext;
    const ctx = new AC();
    let buf: AudioBuffer;
    try { buf = await ctx.decodeAudioData(ab); } finally { try { ctx.close(); } catch {} }
    const lufs = await measureLufs(buf);
    if (!isFinite(lufs)) return { lufs, gainDb: 0 };
    return { lufs, gainDb: Math.max(-12, Math.min(12, target - lufs)) };
  } catch { return { lufs: NaN, gainDb: 0 }; }
};
