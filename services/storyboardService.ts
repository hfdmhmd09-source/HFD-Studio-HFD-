// HFD Studio - خدمة الستوري بورد الاحترافي (مستقلة عن بقية مسارات التوليد)
import { sbStrip } from './visualStyles';
import { errText } from './friendlyError';
import { fetchT } from './safeSignal';
export interface SbGuide { topic: string; tone: string; palette: string; lighting: string; style: string; cast?: string; }
export interface SbScene { shot: string; subject: string; metaphor: string; keywords: string[]; prompt: string; prompts?: string[]; alt: string[]; }
export interface SbItem {
  sceneIndex: number;
  sentenceText: string;
  timeRange?: string;
  startSec?: number;
  endSec?: number;
  shot: string;
  subject: string;
  prompt: string;
  alt: string[];
  more?: string[]; // أوصاف اللقطات الإضافية للمشهد (لقطة 2 و3)
}
export interface SbDraft {
  guide: string;
  islamic: boolean;
  items: SbItem[];
  needsAnalysis?: boolean; // تشغيل المخرج تلقائياً عند فتح المعاينة (مرة واحدة)
  restored?: boolean;      // مسودة استُرجعت بعد إعادة تحميل الصفحة
  style?: string;          // معرّف النمط البصري (services/visualStyles.ts)
  noPeople?: boolean;      // منع الأشخاص في الصور
  merged?: { pre: string; suf: string }; // الدليل/النمط المدموجان حالياً في أوصاف المشاهد
}

const CHUNK = 24;
const DRAFT_KEY = 'hfd_sb_draft';

/** طلب مخرج واحد لكل 24 مشهداً؛ الدفعات التالية تأخذ الدليل البصري نفسه لضمان التناسق */
export async function fetchStoryboard(
  texts: string[],
  islamic: boolean,
  signal?: AbortSignal,
  opts?: { shots?: number[]; story?: boolean; people?: boolean; server?: string }
): Promise<{ guide: SbGuide; scenes: SbScene[] }> {
  let guide: SbGuide | undefined;
  const scenes: SbScene[] = [];
  for (let i = 0; i < texts.length; i += CHUNK) {
    const res = await fetchT('/api/storyboard-director', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenes: texts.slice(i, i + CHUNK), islamic, guide, shots: opts?.shots?.slice(i, i + CHUNK), story: opts?.story, people: opts?.people, server: opts?.server }),
      signal
    }, 120000);
    const ct = String(res.headers.get('content-type') || '').split(';')[0];
    const raw = await res.text();
    let data: any = {};
    try { data = JSON.parse(raw); } catch { /* ليس JSON */ }
    if (!res.ok || !Array.isArray(data?.scenes)) {
      if (data?.error) throw Object.assign(new Error(errText(data.error)), { status: res.status });
      // رد غير متوقع: نُظهر الحالة ونوع المحتوى وبداية الرد، ونفحص مسار ping لمعرفة هل الخادم يحمل الكود الجديد
      let ping = '';
      try {
        const p = await fetch('/api/storyboard-director/ping', { signal });
        ping = ` | ping ${p.status} ${String(p.headers.get('content-type') || '').split(';')[0]}`;
      } catch { ping = ' | ping failed'; }
      throw new Error(`HTTP ${res.status} ${ct} «${raw.slice(0, 80).replace(/\s+/g, ' ')}»${ping}`);
    }
    guide = guide || data.guide;
    scenes.push(...data.scenes);
  }
  return { guide: guide as SbGuide, scenes };
}

export const guideToText = (g?: Partial<SbGuide> | null): string =>
  g ? [g.style, g.lighting, g.palette, g.tone, g.cast].filter(Boolean).join(', ') : '';

// لقطات المشهد: mode='auto' ≈7.5 ث للقطة (حتى 3) | '1' لقطة واحدة | 'sec:N' لقطة كل N ثانية (حتى 6 للمشهد)
export const SB_SEC_CHOICES = [3, 5, 8, 10, 15, 20];
export const NEURONS_PER_IMAGE = 173; // تقدير Cloudflare Workers AI للصورة الواحدة
export const CF_DAILY_NEURONS = 10000;
export function shotSec(mode: string): number {
  const m = /^sec:(\d+)$/.exec(String(mode || ''));
  const n = m ? parseInt(m[1], 10) : 0;
  return SB_SEC_CHOICES.includes(n) ? n : 0;
}
export const normShotsMode = (v: string | null | undefined): string => (v === '1' ? '1' : shotSec(String(v || '')) ? String(v) : 'auto');
export function shotCount(it: { startSec?: number; endSec?: number }, mode: string): number {
  if (mode === '1') return 1;
  if (typeof it.startSec !== 'number' || typeof it.endSec !== 'number' || it.endSec <= it.startSec) return 1;
  const dur = it.endSec - it.startSec;
  const sec = shotSec(mode);
  return sec ? Math.min(6, Math.max(1, Math.round(dur / sec))) : Math.min(3, Math.max(1, Math.round(dur / 7.5)));
}
const SHOT_VARIANTS = ['close-up detail of the key element', 'wide establishing view of the whole setting', 'low angle dramatic view', 'medium shot with foreground depth and a different composition', 'high angle overview from above'];
// يضبط عدد أوصاف اللقطات الإضافية لكل مشهد (يحفظ الموجود، ويُكمل الناقص بتنويع محلي مجاني)
export function ensureMore<T extends { startSec?: number; endSec?: number; prompt: string; more?: string[] }>(items: T[], mode: string): T[] {
  return items.map((it) => {
    const n = shotCount(it, mode) - 1;
    const cur = it.more || [];
    if (cur.length === n) return it;
    return { ...it, more: Array.from({ length: n }, (_, k) => cur[k] ?? `${it.prompt}, ${SHOT_VARIANTS[k % SHOT_VARIANTS.length]}`) };
  });
}

// حفظ المسودة في المتصفح: لو أُعيد تحميل الصفحة تعود المعاينة كما هي
export function saveSbDraft(d: SbDraft): void {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...d, needsAnalysis: false, restored: false })); } catch { /* ignore */ }
}
// مكتبة الأوصاف المحفوظة (آخر 10 مجموعات)؛ المفتاح من نصوص المشاهد + النوع، فيُستعاد المحفوظ لنفس النص بلا تحليل جديد
export interface SbLibEntry { key: string; savedAt: number; title: string; count: number; draft: { guide: string; islamic: boolean; items: SbItem[] } }
const LIB_KEY = 'hfd_sb_lib';
const LIB_MAX = 10;
const norm = (s: string) => String(s || '').replace(/\s+/g, ' ').trim();
export function sbKey(items: { sentenceText: string }[], islamic: boolean): string {
  const s = (islamic ? 'i|' : 'n|') + items.map((i) => norm(i.sentenceText)).join('\n');
  let h = 2166136261;
  for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36) + '_' + items.length;
}
export function sbLibList(): SbLibEntry[] {
  try {
    const a = JSON.parse(localStorage.getItem(LIB_KEY) || '[]');
    return Array.isArray(a) ? a.filter((e: any) => e && e.key && e.draft && Array.isArray(e.draft.items) && e.draft.items.length > 0) : [];
  } catch { return []; }
}
const writeLib = (a: SbLibEntry[]) => { try { localStorage.setItem(LIB_KEY, JSON.stringify(a)); } catch { /* التخزين ممتلئ */ } };
export function sbLibSave(d: SbDraft): SbLibEntry[] {
  const key = sbKey(d.items, d.islamic);
  const e: SbLibEntry = { key, savedAt: Date.now(), title: norm(d.items[0]?.sentenceText).slice(0, 40), count: d.items.length, draft: { guide: d.guide, islamic: d.islamic, items: d.merged ? d.items.map((it) => ({ ...it, prompt: sbStrip(it.prompt, d.merged!.pre, d.merged!.suf), more: it.more?.map((t) => sbStrip(t, d.merged!.pre, d.merged!.suf)) })) : d.items } };
  const a = [e, ...sbLibList().filter((x) => x.key !== key)].slice(0, LIB_MAX);
  writeLib(a);
  return a;
}
export const sbLibFind = (items: { sentenceText: string }[], islamic: boolean): SbLibEntry | null => sbLibList().find((e) => e.key === sbKey(items, islamic)) || null;
export function sbLibDelete(key: string): SbLibEntry[] {
  const a = sbLibList().filter((e) => e.key !== key);
  writeLib(a);
  return a;
}

export function clearSbDraft(): void {
  try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
}
export function loadSbDraft(): SbDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    const ok = d && Array.isArray(d.items) && d.items.length > 0 &&
      d.items.every((i: any) => i && typeof i.prompt === 'string' && typeof i.sentenceText === 'string' && Array.isArray(i.alt));
    return ok ? { ...d, guide: String(d.guide || ''), islamic: d.islamic === true, needsAnalysis: false, restored: true } : null;
  } catch {
    return null;
  }
}
