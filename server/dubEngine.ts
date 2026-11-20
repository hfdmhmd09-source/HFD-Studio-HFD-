import { getKey, reqSignal } from './userKeys';
import type { Express, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { TEXT_MODEL_CHAIN } from '../services/models';
import { gatedAI } from './geminiGate';
import { transcribeYouTube, extractYouTubeVideoId } from './transcriptionEngine';
import { parseSubs } from './subtitleParser';

type Item = { text: string; offset: number; duration: number };
export type Seg = { start: number; end: number; text: string };
type Out = Seg & { src: string; tr: string; words: number; max: number; ok: boolean };

// لغات الهدف: سرعة نطق تقريبية (كلمة/ثانية) تُستبدل بالقياس الفعلي عند توليد الصوت
const LANGS: Record<string, { name: string; wps: number }> = {
  fr: { name: 'French', wps: 2.6 },
  en: { name: 'English', wps: 2.8 },
  nl_be: { name: 'Belgian Dutch (Flemish)', wps: 2.5 },
  ar_standard: { name: 'clear Modern Standard Arabic', wps: 2.2 },
  ar_morocco: { name: 'Moroccan Arabic (Darija)', wps: 2.3 },
  ar_egypt: { name: 'Egyptian Arabic', wps: 2.3 },
  ar_saudi: { name: 'Saudi/Gulf Arabic', wps: 2.3 }
};
// حذف التشكيل: يقلل الرموز ويمنع رفض/إسقاط المقاطع المشكولة والآيات
const plain = (s: string) => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
const wc = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** يقسّم مقطعاً طويلاً إلى أجزاء ≤ maxSec: عند علامات الجمل إن وُجدت، وإلا بالكلمات، والوقت يتوزع بنسبة الحروف */
function splitLong(seg: Seg, maxSec: number): Seg[] {
  const dur = seg.end - seg.start;
  if (dur <= maxSec * 1.4) return [seg];
  const n = Math.ceil(dur / maxSec);
  let toks = seg.text.split(/(?<=[.!?؟…])\s+/).filter(Boolean);
  if (toks.length < n) toks = seg.text.split(/\s+/).filter(Boolean);
  const total = toks.reduce((a, t) => a + t.length + 1, 0);
  const target = total / n;
  const parts: string[] = [];
  let cur = '';
  for (const t of toks) {
    if (cur && cur.length + t.length > target && parts.length < n - 1) { parts.push(cur.trim()); cur = ''; }
    cur += t + ' ';
  }
  if (cur.trim()) parts.push(cur.trim());
  const sum = parts.reduce((a, p) => a + p.length, 0) || 1;
  let t0 = seg.start;
  return parts.map((p) => {
    const d = (dur * p.length) / sum;
    const o = { start: t0, end: t0 + d, text: p };
    t0 += d;
    return o;
  });
}

/** يجمع عناصر الترجمة في مقاطع ~3–9 ثوانٍ تنتهي عند علامة جملة أو فجوة صمت */
export function buildSegments(items: Item[], approx: boolean, maxSec = 9, minSec = 2.5, gapSec = 1.2): Seg[] {
  const s = items.filter((x) => x && x.text && x.text.trim()).sort((a, b) => a.offset - b.offset);
  const raw: Seg[] = [];
  let cur: Seg | null = null;
  s.forEach((it, i) => {
    const st = it.offset / 1000;
    const nextSt = i + 1 < s.length ? s[i + 1].offset / 1000 : st + Math.min(it.duration / 1000, 30);
    const en = approx ? nextSt : Math.max(st + 0.5, Math.min(st + it.duration / 1000, nextSt > st ? nextSt : st + 8));
    if (cur) {
      const gap = st - cur.end;
      const len = cur.end - cur.start;
      if (gap > gapSec || len >= maxSec || (/[.!?؟…]$/.test(cur.text) && len >= minSec)) { raw.push(cur); cur = null; }
    }
    if (!cur) cur = { start: st, end: en, text: it.text.trim() };
    else { cur.text += ' ' + it.text.trim(); cur.end = Math.max(cur.end, en); }
  });
  if (cur) raw.push(cur);
  for (let i = 0; i + 1 < raw.length; i++) if (raw[i].end > raw[i + 1].start) raw[i].end = raw[i + 1].start;
  return raw.flatMap((r) => splitLong(r, maxSec)).filter((r) => r.end - r.start >= 0.3 && r.text);
}

type Ctx = { pollOff: boolean; mt: number; llm: number; gem: number };
const parseJson = (raw: string): any | null => {
  const t = String(raw || '').trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '');
  if (!t) return null;
  try { return JSON.parse(t); } catch {}
  const m = t.match(/\[[\s\S]*\]/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  return null;
};
// 1) نموذج Pollinations المجاني (يحترم ميزانية الكلمات)
async function askPollinations(prompt: string, ctx: Ctx): Promise<any | null> {
  if (ctx.pollOff) return null;
  const key = getKey('pollinations');
  const targets: { url: string; headers: Record<string, string> }[] = [];
  if (key) targets.push({ url: 'https://gen.pollinations.ai/v1/chat/completions', headers: { Authorization: 'Bearer ' + key } });
  targets.push({ url: 'https://text.pollinations.ai/openai', headers: {} });
  for (const t of targets) {
    for (let a = 0; a < 2; a++) {
      try {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 70000);
        const r = await fetch(t.url, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', ...t.headers }, body: JSON.stringify({ model: 'openai', temperature: 0.3, messages: [{ role: 'user', content: prompt }] }) }).finally(() => clearTimeout(timer));
        if (r.status === 429) { await new Promise((z) => setTimeout(z, 6000)); continue; }
        if (!r.ok) break;
        const j: any = await r.json().catch(() => null);
        const out = parseJson(j?.choices?.[0]?.message?.content);
        if (out) return out;
      } catch {}
    }
  }
  ctx.pollOff = true; // فشل متكرر: نكمل هذا الطلب بالبدائل
  return null;
}
// 2) ترجمة آلية مجانية بلا مفتاح (لا تعرف المدة، لذلك تُستعمل كاحتياط)
const MT_CODE: Record<string, string> = { fr: 'fr', en: 'en', nl_be: 'nl', ar_standard: 'ar', ar_morocco: 'ar', ar_egypt: 'ar', ar_saudi: 'ar' };
async function mtOne(text: string, lang: string): Promise<string> {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20000);
    const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${MT_CODE[lang] || 'fr'}&dt=t&q=${encodeURIComponent(text)}`, { signal: ctl.signal }).finally(() => clearTimeout(timer));
    if (!r.ok) return '';
    const j: any = await r.json();
    return Array.isArray(j?.[0]) ? j[0].map((x: any) => String(x?.[0] ?? '')).join('').trim() : '';
  } catch { return ''; }
}
async function mtRows(rows: { i: number; text: string }[], lang: string): Promise<Record<number, string>> {
  const out: Record<number, string> = {};
  let n = 0;
  await Promise.all(Array.from({ length: Math.min(4, rows.length) }, async () => {
    while (n < rows.length) { const r = rows[n++]; const t = await mtOne(r.text, lang); if (t) out[r.i] = t; }
  }));
  return out;
}
// 3) Gemini: آخر خيار فقط
async function askJson(prompt: string): Promise<any | null> {
  const apiKey = getKey('gemini');
  if (!apiKey) return null;
  const ai = gatedAI(apiKey);
  for (const model of TEXT_MODEL_CHAIN.slice(0, 3)) {
    if (reqSignal()?.aborted) break;
    try {
      const r: any = await ai.models.generateContent({ model, contents: prompt, config: { responseMimeType: 'application/json', temperature: 0.3, abortSignal: AbortSignal.timeout(60000) } });
      const t = String(r?.text || '').trim().replace(/^```json\s*/i, '').replace(/\s*```$/i, '');
      if (t) return JSON.parse(t);
    } catch {}
  }
  return null;
}

async function translateBatch(rows: { i: number; sec: number; max: number; text: string; prev: string; next: string }[], lang: string, mode: 'normal' | 'shorten' | 'expand', ctx: Ctx): Promise<Record<number, string>> {
  if (reqSignal()?.aborted) return {}; // المستخدم ألغى: لا نكمل الدفعات
  const prompt = `You are a professional dubbing translator. Translate each spoken line into ${LANGS[lang].name} so that the translated line can be SPOKEN within the same duration as the original.
Rules:
- Keep the full meaning faithfully; no additions, no commentary. Names, Quran verses and hadith stay accurate.
- Natural spoken style. Each translation must use between 90% and 100% of "max" words, never more than max${mode === 'shorten' ? ' (the previous attempt was too long: shorten by dropping fillers and rephrasing, never cut key meaning)' : mode === 'expand' ? ' (the previous attempt was too short: use fuller natural wording, connectors and faithful rephrasing to reach 90-100% of max, without adding new ideas)' : ' (if the natural translation is shorter, use fuller natural wording; if longer, condense gently)'}.
- "prev" and "next" are context only: do not translate them.
Input is a JSON array of {i, sec, max, text, prev, next}. Return ONLY a JSON array of {i, t} with exactly one item per input line.

${JSON.stringify(rows)}`;
  const fill = (j: any, out: Record<number, string>) => { if (Array.isArray(j)) for (const x of j) if (x && typeof x.i === 'number' && typeof x.t === 'string' && x.t.trim()) out[x.i] = x.t.trim(); };
  const out: Record<number, string> = {};
  fill(await askPollinations(prompt, ctx), out);
  if (Object.keys(out).length) { ctx.llm++; return out; }
  if (mode === 'normal') {
    Object.assign(out, await mtRows(rows, lang));
    if (Object.keys(out).length) { ctx.mt++; return out; }
  }
  if (mode === 'normal' || ctx.llm + ctx.gem > 0) { fill(await askJson(prompt), out); if (Object.keys(out).length) ctx.gem++; }
  return out;
}

/** يترجم كل المقاطع بدفعات (3 متوازية) مع إعادة محاولة صارمة للمقاطع التي تجاوزت ميزانية الكلمات */
export async function translateSegments(segs: Seg[], lang: string): Promise<Out[]> {
  const wps = LANGS[lang].wps;
  const base = segs.map((s, i) => ({
    i,
    sec: Math.round((s.end - s.start) * 10) / 10,
    max: Math.max(1, Math.round((s.end - s.start) * wps)),
    text: plain(s.text),
    prev: i > 0 ? plain(segs[i - 1].text).slice(-120) : '',
    next: i + 1 < segs.length ? plain(segs[i + 1].text).slice(0, 120) : ''
  }));
  const ctx: Ctx = { pollOff: false, mt: 0, llm: 0, gem: 0 };
  const tr: Record<number, string> = {};
  const run = async (rows: typeof base, mode: 'normal' | 'shorten' | 'expand') => {
    const BATCH = 15;
    const chunks: (typeof base)[] = [];
    for (let k = 0; k < rows.length; k += BATCH) chunks.push(rows.slice(k, k + BATCH));
    let next = 0;
    const worker = async () => {
      while (true) {
        const c = next++;
        if (c >= chunks.length || reqSignal()?.aborted) return;
        let got: Record<number, string> = {};
        for (let a = 0; a < 2 && Object.keys(got).length < chunks[c].length; a++) {
          const need = chunks[c].filter((r) => !got[r.i]);
          Object.assign(got, await translateBatch(need, lang, mode, ctx));
        }
        Object.assign(tr, got);
      }
    };
    await Promise.all(Array.from({ length: Math.min(ctx.pollOff ? 5 : 2, chunks.length) }, worker));
  };
  await run(base, 'normal');
  const mtOnly = ctx.llm === 0 && ctx.gem === 0; // الترجمة الآلية لا تغيّر طولها عند إعادة المحاولة
  const over = base.filter((r) => !tr[r.i] || wc(tr[r.i]) > r.max * 1.15);
  if (over.length && !mtOnly) await run(over, 'shorten');
  const under = base.filter((r) => tr[r.i] && r.max >= 6 && wc(tr[r.i]) < r.max * 0.75);
  if (under.length && !mtOnly) await run(under, 'expand');
  // المقاطع التي ما زالت بلا ترجمة: واحداً واحداً
  const miss = base.filter((r) => !tr[r.i]);
  for (const r of miss) { if (reqSignal()?.aborted) break; Object.assign(tr, await translateBatch([r], lang, 'normal', ctx)); }
  console.log(`[dub] segs=${segs.length} missing=${base.filter((r) => !tr[r.i]).length} pollinations=${ctx.llm} mt=${ctx.mt} gemini=${ctx.gem}`);
  return segs.map((s, i) => {
    const t = tr[i] || '';
    return { ...s, src: s.text, tr: t, words: wc(t), max: base[i].max, ok: !!t && wc(t) <= base[i].max * 1.3 && (base[i].max < 6 || wc(t) >= base[i].max * 0.7) };
  });
}

const mmss = (t: string) => { const p = t.split(':').map(Number); return (p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]) || 0; };

export function registerDubRoutes(app: Express) {
  // POST { url? (يوتيوب) | srt? (نص SRT/VTT)، target } → { segments, title, approx }
  app.post('/api/dub-segments', async (req: Request, res: Response) => {
    try {
      const target = String(req.body?.target || 'fr');
      if (!LANGS[target]) return res.status(400).json({ success: false, error: 'لغة غير مدعومة' });
      const T0 = Date.now();
      let items: Item[] = [];
      let approx = false;
      let title = '';
      const srt = typeof req.body?.srt === 'string' ? req.body.srt.slice(0, 600000) : '';
      const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
      if (srt.trim()) {
        items = parseSubs(srt);
      } else if (url) {
        const id = extractYouTubeVideoId(url);
        if (!id || !/youtu/i.test(url)) return res.status(400).json({ success: false, error: 'الدبلجة تدعم روابط يوتيوب أو لصق ملف SRT/VTT' });
        const r = await transcribeYouTube(id, 'ar', { noGemini: req.body?.allowGemini !== true });
        title = r.title || '';
        if (r.items && r.items.length) { items = r.items; approx = !!r.approx; }
        else {
          approx = true;
          items = (r.chunks || []).map((c) => ({ text: c.text, offset: mmss(c.startTime) * 1000, duration: 30000 }));
        }
      } else {
        return res.status(400).json({ success: false, error: 'أدخل رابط يوتيوب أو الصق ملف SRT' });
      }
      const T1 = Date.now();
      const segs = buildSegments(items, approx);
      if (!segs.length) return res.status(422).json({ success: false, error: 'لم أجد نصاً بتوقيت. جرّب لصق ملف SRT' });
      if (segs.length > 700) return res.status(413).json({ success: false, error: 'الفيديو طويل جداً للدبلجة في طلب واحد' });
      const out = await translateSegments(segs, target);
      console.log(`[dub] تفريغ=${T1 - T0}ms ترجمة=${Date.now() - T1}ms مقاطع=${segs.length}`);
      if (!out.some((o) => o.tr)) return res.status(502).json({ success: false, error: 'تعذرت الترجمة من كل المصادر الآن، حاول لاحقاً' });
      return res.json({ success: true, title, approx, target, segments: out });
    } catch (e: any) {
      if (e?.needsGemini) return res.json({ success: false, needsGemini: true, calls: e.calls || 1, error: 'الفيديو بلا ترجمة جاهزة: تفريغه يحتاج Gemini' });
      console.error('[dub] error', e);
      const m = String(e?.message || '');
      return res.status(500).json({ success: false, error: m.startsWith('خطأ:') ? m : 'خطأ في الخادم: ' + m.slice(0, 160) });
    }
  });
}
