// اختبار انحدار لكاشف ضجة نهاية TTS (بيانات اصطناعية). التشغيل: npx tsx tools/glitch_test.mts  → يطبع PASS/FAIL ويخرج برمز 1 عند أي فشل.
import { findTailGlitchCut } from '../services/ttsTail';
import { findBurstCut } from '../services/ttsBurst';
const SR = 24000;
let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296 - 0.5;
const speech = (sec: number, amp = 0.3) => { const n = Math.floor(sec * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR, env = 0.55 + 0.45 * Math.sin(2 * Math.PI * 3.2 * t) ** 2; o[i] = amp * env * (Math.sin(2 * Math.PI * 140 * t) + 0.5 * Math.sin(2 * Math.PI * 280 * t) + 0.3 * Math.sin(2 * Math.PI * 560 * t)) / 1.8 + 0.01 * rnd(); } return o; };
const gap = (sec: number) => { const n = Math.floor(sec * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = 0.0015 * rnd(); return o; };
const burst = (sec: number, amp = 0.55) => { const n = Math.floor(sec * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = Math.max(-1, Math.min(1, 0.22 * amp / 0.55 + amp * 2 * rnd())); return o; };
const hiss = (sec: number) => { const n = Math.floor(sec * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = 0.03 * rnd(); return o; };
const cat = (...p: Float32Array[]) => { const o = new Float32Array(p.reduce((a, b) => a + b.length, 0)); let k = 0; for (const x of p) { o.set(x, k); k += x.length; } return o; };
let bad = 0;
const check = (name: string, ok: boolean, info: string) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + '  ' + info); if (!ok) bad++; };
const sp = speech(3), endSp = sp.length;
for (const g of [0, 0.04, 0.12, 0.3]) {
  for (const amp of [0.3, 0.1]) {
    const x = cat(speech(3, amp), gap(g), burst(0.16, amp * 1.8), hiss(0.35));
    const c = findTailGlitchCut(x, SR);
    check(`ضجة بعد الكلام بفجوة ${g * 1000}ms سعة ${amp}`, c !== null && c <= endSp + Math.floor(g * SR) + 0.02 * SR && c >= endSp - 0.05 * SR, `cut=${c === null ? null : (c / SR).toFixed(3)}s (نهاية الكلام ${(endSp / SR).toFixed(3)}s)`);
  }
}
check('كلام نظيف بلا قص', findTailGlitchCut(cat(speech(3), gap(0.3)), SR) === null, '');
check('كلام ثم همس خافت بلا قص', findBurstCut(cat(speech(3), gap(0.1), hiss(0.4)), SR) === null, '');
check('ضجة تلتها كلام: لا قص (ليست ذيلاً)', findBurstCut(cat(speech(2), burst(0.16), gap(0.05), speech(2)), SR) === null, '');
{ const x = speech(3); for (let k = 0; k < 6; k++) { const a = 5000 + k * 9000; for (let i = 0; i < 240; i++) x[a + i] += 0.12; } check('نبضات إزاحة قصيرة (10ms) داخل الكلام: لا قص', findBurstCut(cat(x, gap(0.2)), SR) === null, ''); }
check('مقطع قصير جداً: لا قص', findBurstCut(speech(0.3), SR) === null, '');
console.log(bad ? `\nFAILED: ${bad}` : '\nALL PASS'); process.exit(bad ? 1 : 0);
