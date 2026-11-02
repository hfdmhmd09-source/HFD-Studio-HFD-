// HFD Studio - طلب نصي بصيغة JSON: المجاني أولاً (Pollinations) ثم Gemini احتياطاً عبر البوابة (محسوب ومحجوب عند النفاد)
import { getKey } from './userKeys';
import { gatedAI, blockedUntil, quotaMessage } from './geminiGate';
import { TEXT_MODEL_CHAIN } from '../services/models';

export type LlmResult = { data: any | null; source: 'pollinations' | 'gemini' | 'none'; reason: string };
type Opts = { geminiModels?: number; pollMs?: number; geminiMs?: number; tag?: string };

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
      why.push(`رد غير صالح «${smp}»`);
    } catch (e: any) {
      why.push(e?.name === 'AbortError' ? 'مهلة' : 'شبكة');
    } finally {
      clearTimeout(timer);
    }
  }
  return { data: null, reason: 'Pollinations ' + why.join('/') };
}

export async function askJsonFreeFirst(prompt: string, validate: (o: any) => boolean, opts: Opts = {}): Promise<LlmResult> {
  const tag = opts.tag || 'llm';
  const free = await viaPollinations(prompt, validate, opts.pollMs ?? 40000);
  if (free.data !== null) {
    console.log(`[${tag}] source=pollinations`);
    return { data: free.data, source: 'pollinations', reason: '' };
  }
  const key = getKey('gemini');
  let reason = free.reason;
  if (!key) {
    return { data: null, source: 'none', reason: reason + ' — لا مفتاح Gemini احتياطي' };
  }
  const ai = gatedAI(key);
  const models = TEXT_MODEL_CHAIN.filter((m) => !blockedUntil(key, m)).slice(0, opts.geminiModels ?? 2);
  if (models.length === 0) {
    return { data: null, source: 'none', reason: `${reason} — ${quotaMessage(key, TEXT_MODEL_CHAIN[0])}` };
  }
  for (const model of models) {
    const t0 = Date.now();
    try {
      const r: any = await withTimeout(
        ai.models.generateContent({ model, contents: prompt, config: { responseMimeType: 'application/json' } }),
        opts.geminiMs ?? 30000
      );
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
      reason += ` | ${model}: ${e?.exhausted ? m : quota ? 'نفدت الحصة (429)' : m.slice(0, 60)}`;
      console.warn(`[${tag}] gemini ${model} failed ${Date.now() - t0}ms: ${m.slice(0, 80)}`);
    }
  }
  return { data: null, source: 'none', reason };
}
