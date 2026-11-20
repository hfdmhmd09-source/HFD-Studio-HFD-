/** حدّ ذروة موضعي (limiter) بدل خفض الملف كله: يخفض فقط حول اللحظات التي تتجاوز السقف، بنظرة استباقية 3ms وتحرير 80ms.
    لا يغيّر شيئاً إن لم تتجاوز الذروة السقف. يعدّل الـbuffer في مكانه. */
export function peakLimit(ab: AudioBuffer, ceil = 0.891): void {
  const N = ab.length, C = ab.numberOfChannels, sr = ab.sampleRate;
  const ch: Float32Array[] = [];
  let pk = 0;
  for (let c = 0; c < C; c++) {
    const d = ab.getChannelData(c); ch.push(d);
    for (let i = 0; i < N; i++) { const a = d[i] < 0 ? -d[i] : d[i]; if (a > pk) pk = a; }
  }
  if (pk <= ceil) return;
  const W = Math.max(8, Math.round(sr * 0.003));
  const g = new Float32Array(N).fill(1);
  for (let i = 0; i < N; i++) {
    let p = 0;
    for (let c = 0; c < C; c++) { const a = ch[c][i] < 0 ? -ch[c][i] : ch[c][i]; if (a > p) p = a; }
    if (p > ceil) {
      const t = ceil / p, a = Math.max(0, i - W), b = Math.min(N - 1, i + W);
      for (let j = a; j <= b; j++) if (g[j] > t) g[j] = t;
    }
  }
  // تنعيم بمتوسط متحرك بعرض 2W+1 (يبقى ≤ الهدف لأن الغلاف موسَّع W من كل جهة)
  const cs = new Float64Array(N + 1);
  for (let i = 0; i < N; i++) cs[i + 1] = cs[i] + g[i];
  const sm = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = Math.max(0, i - W), b = Math.min(N - 1, i + W); sm[i] = (cs[b + 1] - cs[a]) / (b - a + 1); }
  // تحرير تدريجي 80ms (يزيد الخفض فقط، فلا يكسر السقف)
  const k = 1 / (sr * 0.08);
  let prev = 1;
  for (let i = 0; i < N; i++) {
    const r = prev + (1 - prev) * k;
    prev = sm[i] < r ? sm[i] : r;
    for (let c = 0; c < C; c++) ch[c][i] *= prev;
  }
}
