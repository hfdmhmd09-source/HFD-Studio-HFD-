/**
 * HFD Studio - توقيت الكلمات من الصوت نفسه (Whisper عبر Cloudflare Workers AI) ومطابقته مع نص التعليق.
 * طلب واحد لكل 50 ثانية صوت (≈47 Neuron للدقيقة)، ويُنفَّذ بزر في المعاينة فقط.
 */
export interface WordTimes {
  w: string[];          // كلمات نص التعليق بالترتيب
  t: number[];          // [بداية0، نهاية0، بداية1، نهاية1، ...] بالثواني على زمن الصوت النهائي
  m: number;            // عدد الكلمات المطابقة فعلاً للتفريغ
  n: number;            // عدد كلمات النص
  g: 'word' | 'segment'; // دقة التوقيت الواردة من النموذج
}

const store = new Map<string, WordTimes>();
export const registerWordTimes = (url: string, wt: WordTimes) => { if (url && wt && Array.isArray(wt.w) && wt.w.length) store.set(url, wt); };
export const getWordTimes = (url: string): WordTimes | undefined => store.get(url);

const norm = (s: string) => String(s || '').toLowerCase().normalize('NFD')
  .replace(/[\p{M}ـ]/gu, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[^\p{L}\p{N}]/gu, '');

const lev = (a: string, b: string): number => {
  const m = a.length, n = b.length;
  let prev: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
};

// 2 تطابق تام، 1 تطابق تقريبي، -1 لا تطابق
const sim = (a: string, b: string): number => {
  if (!a || !b) return -1;
  if (a === b) return 2;
  const L = Math.max(a.length, b.length), S = Math.min(a.length, b.length);
  if (L >= 4 && lev(a, b) <= Math.floor(L / 4)) return 1;
  if (S >= 3 && (a.startsWith(b) || b.startsWith(a))) return 1;
  return -1;
};

const weight = (s: string) => Math.max(1, s.replace(/[^\p{L}\p{N}]/gu, '').length + 3 * (s.match(/\p{N}/gu) || []).length);

/** يطابق كلمات التفريغ مع كلمات النص (محاذاة تسلسلية)؛ ما لم يُطابَق يُقدَّر بين أقرب كلمتين مطابقتين بنسبة وزنه المنطوق */
export function alignWords(asr: { w: string; s: number; e: number }[], src: string[]): { t: number[]; m: number } {
  const A = asr.map((x) => norm(x.w)), B = src.map(norm);
  const n = A.length, m = B.length, W = m + 1;
  const sc = new Int16Array((n + 1) * W), bk = new Uint8Array((n + 1) * W);
  for (let i = 1; i <= n; i++) { sc[i * W] = -i; bk[i * W] = 1; }
  for (let j = 1; j <= m; j++) { sc[j] = -j; bk[j] = 2; }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const d = sc[(i - 1) * W + j - 1] + sim(A[i - 1], B[j - 1]);
      const u = sc[(i - 1) * W + j] - 1, l = sc[i * W + j - 1] - 1;
      if (d >= u && d >= l) { sc[i * W + j] = d; bk[i * W + j] = 0; }
      else if (u >= l) { sc[i * W + j] = u; bk[i * W + j] = 1; }
      else { sc[i * W + j] = l; bk[i * W + j] = 2; }
    }
  }
  const st = new Array<number>(m).fill(NaN), en = new Array<number>(m).fill(NaN);
  let matched = 0;
  for (let i = n, j = m; i > 0 || j > 0;) {
    const b = bk[i * W + j];
    if (i > 0 && j > 0 && b === 0) {
      if (sim(A[i - 1], B[j - 1]) > 0) { st[j - 1] = asr[i - 1].s; en[j - 1] = asr[i - 1].e; matched++; }
      i--; j--;
    } else if (i > 0 && (b === 1 || j === 0)) i--;
    else j--;
  }
  const t0 = asr.length ? asr[0].s : 0, t1 = asr.length ? asr[asr.length - 1].e : 0;
  for (let j = 0; j < m;) {
    if (!isNaN(st[j])) { j++; continue; }
    let k = j; while (k < m && isNaN(st[k])) k++;
    const L = j > 0 ? en[j - 1] : t0, R = k < m ? st[k] : t1;
    const span = Math.max(0, R - L), ws = src.slice(j, k).map(weight), tot = ws.reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    for (let q = j; q < k; q++) { st[q] = L + (span * acc) / tot; acc += ws[q - j]; en[q] = L + (span * acc) / tot; }
    j = k;
  }
  const t: number[] = [];
  let last = 0;
  for (let j = 0; j < m; j++) {
    const s = Math.max(last, st[j]), e = Math.max(s, en[j]);
    t.push(s, e); last = s;
  }
  return { t, m: matched };
}

function toMono16k(ch: Float32Array[], rate: number): Float32Array {
  const len = ch[0].length, mono = new Float32Array(len);
  for (const c of ch) for (let i = 0; i < len; i++) mono[i] += c[i] / ch.length;
  const step = rate / 16000, outLen = Math.floor(len / step), out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const a = Math.floor(i * step), b = Math.min(len, Math.max(a + 1, Math.ceil((i + 1) * step)));
    let s = 0; for (let k = a; k < b; k++) s += mono[k];
    out[i] = s / (b - a);
  }
  return out;
}

// أجزاء ≤ 50 ث، وتُقطع عند أهدأ نقطة في آخر 3 ثوانٍ حتى لا تُشطر كلمة
function splitPoints(x: Float32Array): [number, number][] {
  const CH = 50 * 16000, WIN = 800, out: [number, number][] = [];
  let a = 0;
  while (a < x.length) {
    if (x.length - a <= CH * 1.2) { out.push([a, x.length]); break; }
    let best = a + CH, bestE = Infinity;
    for (let p = a + CH - 3 * 16000; p <= a + CH - WIN; p += WIN) {
      let e = 0; for (let k = p; k < p + WIN; k++) e += x[k] * x[k];
      if (e < bestE) { bestE = e; best = p + (WIN >> 1); }
    }
    out.push([a, best]); a = best;
  }
  return out;
}

function wav16(x: Float32Array, a: number, b: number): Uint8Array {
  const n = b - a, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const wr = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  wr(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); wr(8, 'WAVE'); wr(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  wr(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, x[a + i])) * 32767), true);
  return new Uint8Array(buf);
}

const b64 = (u: Uint8Array) => {
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, Array.from(u.subarray(i, i + 0x8000)));
  return btoa(s);
};

/** يفرّغ الصوت إلى كلمات بأوقاتها ويطابقها مع كلمات النص؛ يرمي خطأً بنص عربي واضح عند الفشل */
export async function transcribeWords(url: string, src: string[], lang?: string, onProgress?: (i: number, n: number) => void): Promise<WordTimes> {
  if (!url || !src.length) throw new Error('لا يوجد صوت أو نص');
  const raw = await (await fetch(url)).arrayBuffer();
  const Ctx: any = (window as any).AudioContext || (window as any).webkitAudioContext;
  const ctx = new Ctx();
  let ab: AudioBuffer;
  try { ab = await ctx.decodeAudioData(raw.slice(0)); } finally { try { ctx.close(); } catch { /* ignore */ } }
  const ch: Float32Array[] = [];
  for (let c = 0; c < ab.numberOfChannels; c++) ch.push(ab.getChannelData(c));
  const pcm = toMono16k(ch, ab.sampleRate);
  const parts = splitPoints(pcm);
  const all: { w: string; s: number; e: number }[] = [];
  let gran: 'word' | 'segment' = 'word';
  for (let k = 0; k < parts.length; k++) {
    onProgress?.(k + 1, parts.length);
    const [a, b] = parts[k];
    const r = await fetch('/api/asr-words', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audio: b64(wav16(pcm, a, b)), dur: (b - a) / 16000, lang })
    });
    const j: any = await r.json().catch(() => null);
    if (!j || j.error || !Array.isArray(j.words)) throw new Error(String(j?.error || 'تعذّر التفريغ (ردّ غير متوقع من الخادم)'));
    if (j.gran === 'segment') gran = 'segment';
    const off = a / 16000;
    for (const x of j.words) all.push({ w: String(x.w || ''), s: Number(x.s) + off, e: Number(x.e) + off });
  }
  if (!all.length) throw new Error('لم يُرجع النموذج أي كلمات');
  const al = alignWords(all, src);
  return { w: src.slice(), t: al.t, m: al.m, n: src.length, g: gran };
}
