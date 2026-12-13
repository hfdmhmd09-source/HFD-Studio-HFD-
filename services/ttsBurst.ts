// HFD Studio - كاشف ضجة نهاية مقطع TTS بـ«بصمتها»: شريحة قصيرة عالية الطاقة بإزاحة صفرية واضحة (بيانات صوت تالفة من Gemini).
// يكمّل كاشف الوقفة (ttsTail): هذه الضجة قد تلتصق بآخر الكلام بلا وقفة قبلها فلا يلتقطها ذاك. الكلام العادي لا يحمل إزاحة صفرية مستمرة.
// يُرجع موضع القص (رقم العينة) أو null. لا يقصّ إلا إن كانت الشريحة في ذيل المقطع (≤1ث من نهايته) ولا كلام بعدها.
export function findBurstCut(data: ArrayLike<number>, sr: number): number | null {
  const ws = Math.max(1, Math.floor(sr * 0.01)); // نافذة 10ms
  const n = Math.floor(data.length / ws);
  if (n < 40) return null;
  const mean = new Float32Array(n), rms = new Float32Array(n);
  for (let w = 0; w < n; w++) {
    let s = 0, q = 0;
    const o = w * ws;
    for (let i = 0; i < ws; i++) { const v = data[o + i]; s += v; q += v * v; }
    mean[w] = s / ws;
    rms[w] = Math.sqrt(q / ws);
  }
  const act = Array.from(rms).filter((v) => v > 0.01).sort((a, b) => a - b);
  if (act.length < 30) return null;
  const ref = act[Math.floor(act.length * 0.75)]; // مستوى الكلام المعتاد (لا يتأثر بشريحة قصيرة)
  if (!(ref >= 0.02)) return null;
  const bad = (w: number) => Math.abs(mean[w]) >= 0.3 * ref && rms[w] >= 1.3 * ref;
  const runs: [number, number][] = []; // [بداية, نهاية) بالنوافذ؛ الفجوة ≤3 نوافذ تُدمج
  let st = -1, last = -1;
  for (let w = 0; w <= n; w++) {
    if (w < n && bad(w)) { if (st < 0) st = w; last = w; }
    else if (st >= 0 && (w >= n || w - last > 3)) { runs.push([st, last + 1]); st = -1; }
  }
  for (const [a, b] of runs) {
    if (b - a < 5 || a < 15 || b < n - 100) continue; // ≥50ms، بعد 150ms من البداية، وفي ذيل المقطع (≤1ث)
    let speechAfter = false;
    for (let w = b + 3; w < n; w++) if (rms[w] >= 0.6 * ref) { speechAfter = true; break; } // نتجاوز 30ms من تلاشي الشريحة نفسها
    if (speechAfter) continue; // كلام بعدها: ليست ذيلاً، لا نقصّ
    return Math.max(1, a - 2) * ws; // نتراجع نافذتين: بداية الشريحة تتسلل قبل عتبتها
  }
  return null;
}
