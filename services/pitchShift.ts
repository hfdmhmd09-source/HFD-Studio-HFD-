// HFD Studio - تغيير طبقة الصوت (وتبدّل الرنين قليلاً) مع بقاء المدة: إعادة أخذ عيّنات بنسبة r ثم تمديد WSOLA بالنسبة المعاكسة.
// semis بأنصاف النغمة (+ أحدّ، − أعمق)؛ المجال مقيّد ±6. دالة نقية على Float32Array.
import { stretch } from './dubAssemble';

export function pitchShift(x: Float32Array, semis: number): Float32Array {
  const r = Math.pow(2, Math.max(-6, Math.min(6, semis)) / 12);
  if (Math.abs(r - 1) < 0.015 || x.length < 4000) return x;
  const n = x.length, m = Math.floor((n - 3) / r);
  const y = new Float32Array(m);
  for (let i = 0; i < m; i++) { // استيفاء كاتمول-روم التكعيبي
    const p = i * r, k = Math.floor(p), t = p - k;
    const a = x[Math.max(0, k - 1)], b = x[k], c = x[k + 1], d = x[Math.min(n - 1, k + 2)];
    y[i] = b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  }
  return stretch(y, 1 / r);
}
