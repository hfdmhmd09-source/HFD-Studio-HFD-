// HFD Studio - كشف فرقعة/ضوضاء نهاية مقطع TTS (يظهر في Gemini): مقطع أخير قصير عالٍ شبيه بالضوضاء ومعزول بوقفة عن الكلام.
// العتبات نسبية من مستوى الصوت نفسه؛ وتمييز الضوضاء عن الكلام بمعدل عبور الصفر (الكلام المصوَّت منخفض، الضوضاء مرتفع).
// يُرجع موضع القص (رقم العينة) أو null إن لم يوجد شيء؛ لا يقصّ مقطعاً هو الوحيد ولا مقطعاً متصلاً بالكلام.
import { findBurstCut } from './ttsBurst';

/** أصغر موضع قصّ بين الكاشفين: (1) نبضة عالية بعد وقفة، (2) ضجة بصمتها (إزاحة صفرية + طاقة) حتى لو التصقت بالكلام */
export function findTailGlitchCut(data: ArrayLike<number>, sr: number): number | null {
  const a = findGapGlitchCut(data, sr);
  const b = findBurstCut(data, sr);
  return a === null ? b : b === null ? a : Math.min(a, b);
}

function findGapGlitchCut(data: ArrayLike<number>, sr: number): number | null {
  const ws = Math.max(1, Math.floor(sr * 0.01)); // نافذة 10ms
  const n = Math.floor(data.length / ws);
  if (n < 40) return null;
  const k = sr / 24000; // معايرة عبور الصفر إلى 24kHz
  const rms = new Float32Array(n), zcr = new Float32Array(n);
  for (let w = 0; w < n; w++) {
    let s = 0, z = 0;
    const o = w * ws;
    for (let i = 0; i < ws; i++) { const v = data[o + i]; s += v * v; if (i > 0 && (v < 0) !== (data[o + i - 1] < 0)) z++; }
    rms[w] = Math.sqrt(s / ws);
    zcr[w] = (z / ws) * k;
  }
  const sorted = Array.from(rms).sort((a, b) => a - b);
  const ref = sorted[Math.min(n - 1, Math.floor(n * 0.9))];
  const floor = sorted[Math.floor(n * 0.1)];
  if (!(ref >= 0.02)) return null;
  const thr = Math.max(ref * 0.12, floor + 0.3 * (ref - floor));
  const segs: [number, number][] = [];
  let st = -1;
  for (let i = 0; i <= n; i++) {
    const on = i < n && rms[i] > thr;
    if (on && st < 0) st = i;
    if (!on && st >= 0) {
      const last = segs[segs.length - 1];
      if (last && st - last[1] < 15) last[1] = i; else segs.push([st, i]); // وقفة أقصر من 150ms تُدمج
      st = -1;
    }
  }
  const act = Math.max(floor * 2.5, 0.012); // أي نشاط فوق مستوى الخلفية (يشمل ذيل الكلام الخافت)
  let cut: number | null = null;
  while (segs.length >= 2) {
    const [a, b] = segs[segs.length - 1];
    let pe = a - 4; // نتجاوز 40ms من بداية النبضة نفسها (بداية صاعدة)
    while (pe >= 0 && rms[pe] <= act) pe--;
    pe++; // نهاية آخر نشاط قبل المقطع
    const zs: number[] = [];
    for (let i = a; i < b; i++) if (rms[i] > thr) zs.push(zcr[i]);
    zs.sort((p, q) => p - q);
    const med = zs.length ? zs[Math.floor(zs.length / 2)] : 0;
    if (pe > 0 && (b - a) * 10 <= 500 && med >= 0.12 && (a - pe) * 10 >= 100) {
      const w = Math.min(a - 2, Math.max(Math.round((pe + a) / 2), pe + 6)); // منتصف الوقفة، ولا أقل من 60ms بعد آخر نشاط
      cut = Math.max(1, w) * ws;
      segs.pop();
    } else break;
  }
  return cut;
}
