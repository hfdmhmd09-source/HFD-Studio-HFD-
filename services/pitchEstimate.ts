// services/pitchEstimate.ts — تقدير التردد الأساسي (F0) بالارتباط الذاتي (أدق من عدّ عبور الصفر)
export function estimatePitchHz(data: ArrayLike<number>, sampleRate: number): number | null {
  const minLag = Math.max(2, Math.floor(sampleRate / 400));
  const maxLag = Math.ceil(sampleRate / 70);
  const frame = Math.min(data.length, Math.floor(sampleRate * 0.06));
  if (frame < maxLag * 2) return null;
  const hop = Math.floor(frame / 2);
  const limit = Math.min(data.length, Math.floor(sampleRate * 8));
  const found: number[] = [];
  for (let s = 0; s + frame <= limit && found.length < 40; s += hop) {
    let e = 0;
    for (let i = 0; i < frame; i++) e += data[s + i] * data[s + i];
    if (Math.sqrt(e / frame) < 0.02) continue; // صمت
    const n = frame - maxLag;
    const r: number[] = [];
    let best = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let c = 0, a = 0, b = 0;
      for (let i = 0; i < n; i++) { const x = data[s + i], y = data[s + i + lag]; c += x * y; a += x * x; b += y * y; }
      const v = a > 0 && b > 0 ? c / Math.sqrt(a * b) : 0;
      r.push(v);
      if (v > best) best = v;
    }
    if (best < 0.5) continue; // غير صوتي (همس/ضجيج)
    // أصغر فترة بقمة قريبة من الأعلى: يتجنب أخطاء الأوكتاف
    for (let k = 1; k < r.length - 1; k++) {
      if (r[k] >= best * 0.9 && r[k] >= r[k - 1] && r[k] >= r[k + 1]) { found.push(sampleRate / (minLag + k)); break; }
    }
  }
  if (found.length < 2) return null;
  found.sort((x, y) => x - y);
  return found[Math.floor(found.length / 2)];
}
