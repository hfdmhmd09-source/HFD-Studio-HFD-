// HFD Studio - طلب نصي بصيغة JSON: المجاني أولاً (Pollinations) ثم Gemini احتياطاً عبر البوابة (محسوب ومحجوب عند النفاد)
import { getKey } from './userKeys';
import { cfCreds } from './cfImage';
import { gatedAI, blockedUntil, quotaMessage } from './geminiGate';
import { TEXT_MODEL_CHAIN } from '../services/models';

export type LlmResult = { data: any | null; source: 'pollinations' | 'cloudflare' | 'gemini' | 'none'; reason: string };
export type LlmServer = 'auto' | 'pollinations' | 'cloudflare' | 'gemini';
type Opts = { geminiModels?: number; pollMs?: number; cfMs?: number; geminiMs?: number; tag?: string; cf?: boolean; server?: LlmServer };

// سبب قصير مفهوم بدل نص الخطأ الخام (التفاصيل الكاملة تبقى في السجل)
const shortWhy = (m: string): string =>
  /enough credits|top up|insufficient/i.test(m) ? 'لا رصيد'
    : /\b503\b|UNAVAILABLE|high demand|overload/i.test(m) ? 'مشغول'
      : /\b429\b|RESOURCE_EXHAUSTED|quota/i.test(m) ? 'نفدت الحصة'
        : /timeout|abort/i.test(m) ? 'مهلة' : m.replace(/\s+/g, ' ').slice(0, 40);
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const isBusy = (m: string) => /\b503\b|UNAVAILABLE|high demand|overload/i.test(m);

const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timeout ${Math.round(ms / 1000)}s`)), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });

export function parseJsonLoose(raw: unknown): any | null {
  const t = String(raw ?? '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  if (!t) return null;
  try { return JSON.parse(t); } catch { /* جرّب استخراج الكتلة */ }
  const m = t.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  if (m) { try { return JSON.parse(m[0]); } catch { /* ليس JSON */ } }
  // النماذج تكتب أحياناً أسطراً/جدولات حقيقية داخل النص بين علامتي التنصيص: نهرّبها داخل النصوص فقط ثم نعيد المحاولة
  const esc = (s: string): string => {
    let o = '', q = false, e = false;
    for (const c of s) {
      if (!q) { if (c === '"') q = true; o += c; continue; }
      if (e) { e = false; o += c; } else if (c === '\\') { e = true; o += c; } else if (c === '"') { q = false; o += c; }
      else if (c === '\n') o += '\\n'; else if (c === '\r') o += ''; else if (c === '\t') o += '\\t'; else o += c;
    }
    return o;
  };
  try { return JSON.parse(esc(m ? m[0] : t)); } catch { /* ليس JSON */ }
  return null;
}

async function viaPollinations(prompt: string, validate: (o: any) => boolean, ms: number): Promise<{ data: any | null; reason: string }> {
  const key = getKey('pollinations');
  const targets: { url: string; headers: Record<string, string> }[] = [];
  if (key) targets.push({ url: 'https://gen.pollinations.ai/v1/chat/completions', headers: { Authorization: 'Bearer ' + key } });
  targets.push({ url: 'https://text.pollinations.ai/openai', headers: {} });
  const why: string[] = [];
  for (const t of targets) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(t.url, {
        method: 'POST', signal: ctl.signal,
        headers: { 'Content-Type': 'application/json', ...t.headers },
        body: JSON.stringify({ model: 'openai', temperature: 0.4, messages: [{ role: 'user', content: prompt }] })
      });
      if (!r.ok) { why.push(`${t.headers.Authorization ? 'مفتاح' : 'مجاني'}:${r.status}`); continue; }
      const j: any = await r.json().catch(() => null);
      const d = parseJsonLoose(j?.choices?.[0]?.message?.content);
      if (d !== null && validate(d)) return { data: d, reason: '' };
      const smp = String(j?.choices?.[0]?.message?.content ?? '').slice(0, 60).replace(/\s+/g, ' ');
      console.warn(`[llm] pollinations invalid response: ${String(j?.choices?.[0]?.message?.content ?? '').slice(0, 300)}`);
      why.push(/enough credits|top up/i.test(smp) ? 'لا رصيد' : `رد غير صالح «${smp}»`);
    } catch (e: any) {
      why.push(e?.name === 'AbortError' ? 'مهلة' : 'شبكة');
    } finally {
      clearTimeout(timer);
    }
  }
  return { data: null, reason: 'Pollinations ' + why.join('/') };
}

// Cloudflare Workers AI نصاً (مفاتيح cfaccount/cftoken نفسها): يجرّب النماذج بالترتيب ويتوقف عند أول رد صالح
const CF_TEXT_MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-3.1-8b-instruct'];
async function viaCloudflare(prompt: string, validate: (o: any) => boolean, ms: number): Promise<{ data: any | null; reason: string }> {
  const c = cfCreds();
  if (!c) return { data: null, reason: 'Cloudflare: لا مفاتيح' };
  const why: string[] = [];
  for (const model of CF_TEXT_MODELS) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(c.acct)}/ai/run/${model}`, {
        method: 'POST', signal: ctl.signal,
        headers: { Authorization: `Bearer ${c.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: prompt }], max_tokens: 4096, temperature: 0.4 })
      });
      const j: any = await r.json().catch(() => null);
      if (!r.ok || j?.success === false) {
        const m = String(j?.errors?.[0]?.message || r.status);
        console.warn(`[llm] cloudflare ${model} failed: ${m.slice(0, 200)}`);
        why.push(shortWhy(m));
        continue;
      }
      const raw = j?.result?.response;
      const txt = typeof raw === 'string' ? raw : raw && typeof raw === 'object' ? JSON.stringify(raw) : '';
      const d = parseJsonLoose(txt);
      if (d !== null && validate(d)) return { data: d, reason: '' };
      console.warn(`[llm] cloudflare ${model} invalid response: ${txt.slice(0, 300)}`);
      why.push('رد غير صالح');
    } catch (e: any) {
      why.push(e?.name === 'AbortError' ? 'مهلة' : 'شبكة');
    } finally {
      clearTimeout(timer);
    }
  }
  return { data: null, reason: 'Cloudflare ' + why.join('/') };
}

// ذاكرة قصيرة: آخر مصدر مجاني نجح لكل وسم، ومصدر علّق/فشل يُتخطّى 5 دقائق (ما لم يختره المستخدم صراحة)
type FreeSrc = 'pollinations' | 'cloudflare';
const SKIP: Partial<Record<FreeSrc, number>> = {};
const LAST_OK: Record<string, FreeSrc> = {};

export async function askJsonFreeFirst(prompt: string, validate: (o: any) => boolean, opts: Opts = {}): Promise<LlmResult> {
  const tag = opts.tag || 'llm';
  // server: اختيار المستخدم لخادم واحد؛ 'auto' = المجاني أولاً (Pollinations ثم Cloudflare إن سُمح بها) ثم Gemini
  const only = opts.server && opts.server !== 'auto' ? opts.server : null;
  let reason = '';
  const freeSrc: FreeSrc[] = only ? (only === 'gemini' ? [] : [only]) : (opts.cf ? ['pollinations', 'cloudflare'] : ['pollinations']);
  let order = freeSrc;
  if (!only && freeSrc.length > 1) {
    const now = Date.now();
    const live = freeSrc.filter((s) => (SKIP[s] || 0) <= now);
    const isLast = (s: FreeSrc) => (LAST_OK[tag] === s ? 1 : 0);
    order = (live.length ? live : freeSrc).slice().sort((a, b) => isLast(b) - isLast(a));
  }
  for (const s of order) {
    const r = s === 'pollinations'
      ? await viaPollinations(prompt, validate, opts.pollMs ?? 40000)
      : await viaCloudflare(prompt, validate, opts.cfMs ?? opts.pollMs ?? 40000);
    if (r.data !== null) {
      delete SKIP[s];
      LAST_OK[tag] = s;
      console.log(`[${tag}] source=${s}`);
      return { data: r.data, source: s, reason: '' };
    }
    if (!only && /مهلة|شبكة|لا رصيد|لا مفاتيح|:\d{3}/.test(r.reason)) SKIP[s] = Date.now() + 5 * 60_000;
    reason = reason ? `${reason} | ${r.reason}` : r.reason;
  }
  if (only === 'pollinations' || only === 'cloudflare') return { data: null, source: 'none', reason };
  const key = getKey('gemini');
  if (!key) {
    return { data: null, source: 'none', reason: reason + ' — لا مفتاح Gemini احتياطي' };
  }
  const ai = gatedAI(key);
  const models = TEXT_MODEL_CHAIN.filter((m) => !blockedUntil(key, m)).slice(0, opts.geminiModels ?? (only === 'gemini' ? 3 : 2));
  if (models.length === 0) {
    return { data: null, source: 'none', reason: `${reason} — ${quotaMessage(key, TEXT_MODEL_CHAIN[0])}` };
  }
  let busySeen = false; // بعد أول ازدحام لا إعادة محاولة لباقي النماذج (الازدحام عام)
  for (const model of models) {
    const t0 = Date.now();
    try {
      const run = () => withTimeout(
        ai.models.generateContent({ model, contents: prompt, config: { responseMimeType: 'application/json' } }),
        opts.geminiMs ?? 30000
      );
      // الخطأ 503 (ضغط مؤقت): محاولة ثانية بعد ثانيتين قبل الانتقال للنموذج التالي
      const r: any = await run().catch(async (e: any) => {
        if (!isBusy(String(e?.message || e)) || busySeen) throw e;
        busySeen = true;
        await sleep(2000);
        return run();
      });
      const d = parseJsonLoose(r?.text);
      if (d !== null && validate(d)) {
        console.log(`[${tag}] source=gemini model=${model} ${Date.now() - t0}ms`);
        return { data: d, source: 'gemini', reason: '' };
      }
      console.warn(`[${tag}] gemini ${model} invalid response: ${String(r?.text ?? '').slice(0, 300)}`);
      reason += ` | ${model}: رد غير صالح «${String(r?.text ?? '').slice(0, 60).replace(/\s+/g, ' ')}»`;
    } catch (e: any) {
      const m = String(e?.message || e);
      const quota = e?.exhausted || e?.status === 429 || /\b429\b|RESOURCE_EXHAUSTED/i.test(m);
      reason += ` | ${model}: ${e?.exhausted ? m : quota ? 'نفدت الحصة' : shortWhy(m)}`;
      console.warn(`[${tag}] gemini ${model} failed ${Date.now() - t0}ms: ${m.slice(0, 80)}`);
    }
  }
  return { data: null, source: 'none', reason };
}
