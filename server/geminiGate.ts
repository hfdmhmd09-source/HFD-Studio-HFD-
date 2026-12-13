// HFD Studio - بوابة Gemini: عدّ الطلبات، حجب دائم عند نفاد الحصة، ومنع الطلبات الميتة
// كل استدعاء Gemini في الخادم يمرّ من gatedAI فيُعدّ ويُحجب النموذج المستنفد حتى موعد التجدد (لا محاولات متكررة بلا فائدة)
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { reqSignal } from './userKeys';

export type Kind = 'text' | 'voice' | 'image' | 'other';
type Counts = Record<Kind, number> & { rejected: number };
type State = { day: string; counts: Record<string, Counts>; blocks: Record<string, number> };

const FILE = path.join(os.tmpdir(), 'hfd_gemini_state.json');
const zero = (): Counts => ({ text: 0, voice: 0, image: 0, other: 0, rejected: 0 });

// تتجدد حصص Gemini اليومية عند منتصف الليل بتوقيت المحيط الهادئ
function pacific(t: number): { day: string; secs: number } {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(new Date(t))) p[x.type] = x.value;
  return { day: `${p.year}-${p.month}-${p.day}`, secs: Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second) };
}
export const nextResetAt = (t: number = Date.now()): number => t + (86400 - pacific(t).secs) * 1000;

let S: State = { day: pacific(Date.now()).day, counts: {}, blocks: {} };
try {
  const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  if (raw && typeof raw === 'object' && raw.counts && raw.blocks) S = { day: String(raw.day || S.day), counts: raw.counts, blocks: raw.blocks };
} catch { /* لا حالة محفوظة */ }

let timer: NodeJS.Timeout | null = null;
function save() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    try {
      const t = Date.now();
      for (const k of Object.keys(S.blocks)) if (S.blocks[k] <= t) delete S.blocks[k];
      fs.writeFileSync(FILE + '.tmp', JSON.stringify(S));
      fs.renameSync(FILE + '.tmp', FILE);
    } catch { /* القرص غير متاح: نكمل في الذاكرة */ }
  }, 1500);
  timer.unref?.();
}

const fp = (apiKey: string): string => createHash('sha256').update(apiKey || '-').digest('hex').slice(0, 12);
const kindOf = (model: string): Kind => (/tts/i.test(model) ? 'voice' : /image/i.test(model) ? 'image' : 'text');

function rollDay() {
  const d = pacific(Date.now()).day;
  if (d !== S.day) { S.day = d; S.counts = {}; save(); }
}
// طلب رفضه Google بسبب الازدحام (503) لم يُعالَج: نسترجع عدّه
function uncount(apiKey: string, kind: Kind) {
  const c = S.counts[fp(apiKey)];
  if (c && c[kind] > 0) { c[kind]--; save(); }
}
function count(apiKey: string, kind: Kind, rejected = false) {
  rollDay();
  const c = (S.counts[fp(apiKey)] ||= zero());
  if (rejected) c.rejected++; else c[kind]++;
  save();
}

export function blockedUntil(apiKey: string, model: string): number {
  const u = S.blocks[fp(apiKey) + '|' + model] || 0;
  return u > Date.now() ? u : 0;
}
function block(apiKey: string, model: string, ms: number) {
  S.blocks[fp(apiKey) + '|' + model] = Date.now() + ms;
  save();
}

const left = (ms: number): string => {
  const m = Math.max(1, Math.round(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)} س ${m % 60} د` : `${m} د`;
};
export function quotaMessage(apiKey: string, model: string): string {
  const u = blockedUntil(apiKey, model);
  return u
    ? `نفدت حصة Gemini (${model}) — تتجدد خلال نحو ${left(u - Date.now())}`
    : 'انتهت حصة نماذج Gemini مؤقتاً، حاول بعد قليل';
}

export class QuotaBlockedError extends Error {
  status = 429;
  exhausted = true;
  constructor(msg: string) { super(msg); this.name = 'QuotaBlockedError'; }
}

const is503 = (e: any): boolean =>
  e?.status === 503 || e?.code === 503 || /\b503\b|UNAVAILABLE|high demand|overload/i.test(String(e?.message || e || ''));

const is429 = (e: any): boolean =>
  e?.status === 429 || e?.code === 429 || /\b429\b|RESOURCE_EXHAUSTED/i.test(String(e?.message || e || ''));

/** مدة الحجب من نص الخطأ: يومي ← حتى التجدد، وإلا retryDelay، وإلا دقيقتان */
export function parseBlockMs(msg: string, now: number = Date.now()): number {
  const m = String(msg || '');
  if (/PerDay|per day|daily|limit:\s*0(?![\d.])/i.test(m)) return Math.max(nextResetAt(now) - now, 3600_000);
  const r = m.match(/retry(?:Delay)?["']?\s*[:=]?\s*["']?(\d+(?:\.\d+)?)\s*s/i) || m.match(/retry in (\d+(?:\.\d+)?)\s*s/i);
  if (r) return Math.min(Math.ceil(parseFloat(r[1]) * 1000) + 2000, 300_000);
  return 120_000;
}

/** يلفّ عميل Gemini: يمنع الطلب إن كان النموذج محجوباً، ويعدّ كل طلب، ويحجب عند 429 */
export function gatedAI(apiKey: string): any {
  const ai: any = new GoogleGenAI({ apiKey });
  const models: any = ai.models;
  const generateContent = async (params: any) => {
    const model = String(params?.model || '');
    if (blockedUntil(apiKey, model)) throw new QuotaBlockedError(quotaMessage(apiKey, model));
    // إلغاء حقيقي: لا نُطلق طلباً لعميل انقطع، ونقطع الطلب الجاري عند انقطاعه أو عند المهلة (لا استمرار صامت يستهلك الحصة)
    const rs = reqSignal();
    if (rs?.aborted) throw Object.assign(new Error('أُلغي الطلب'), { name: 'AbortError' });
    const own: AbortSignal | undefined = params?.config?.abortSignal;
    const sigs: AbortSignal[] = [];
    if (own) sigs.push(own); else sigs.push(AbortSignal.timeout(kindOf(model) === 'text' ? 120000 : 240000));
    if (rs) sigs.push(rs);
    const abortSignal = sigs.length > 1 ? (AbortSignal as any).any(sigs) : sigs[0];
    count(apiKey, kindOf(model));
    try {
      return await models.generateContent({ ...params, config: { ...(params?.config || {}), abortSignal } });
    } catch (e: any) {
      if (is503(e)) uncount(apiKey, kindOf(model));
      if (is429(e)) {
        const ms = parseBlockMs(String(e?.message || e));
        block(apiKey, model, ms);
        count(apiKey, kindOf(model), true);
        console.warn(`[gem] 429 ${model}: محجوب ${left(ms)}`);
      }
      throw e;
    }
  };
  const proxyModels = new Proxy(models, {
    get: (t, k) => (k === 'generateContent' ? generateContent : typeof t[k] === 'function' ? t[k].bind(t) : t[k])
  });
  return new Proxy(ai, {
    get: (t, k) => (k === 'models' ? proxyModels : typeof t[k] === 'function' ? t[k].bind(t) : t[k])
  });
}

/** إحصاء اليوم لهذا المفتاح + النماذج المحجوبة وموعد التجدد */
export function geminiUsage(apiKey: string) {
  rollDay();
  const id = fp(apiKey);
  const t = Date.now();
  return {
    day: S.day,
    resetAt: nextResetAt(t),
    hasKey: !!apiKey,
    counts: S.counts[id] || zero(),
    blocks: Object.entries(S.blocks)
      .filter(([k, u]) => k.startsWith(id + '|') && u > t)
      .map(([k, u]) => ({ model: k.slice(id.length + 1), until: u }))
  };
}
