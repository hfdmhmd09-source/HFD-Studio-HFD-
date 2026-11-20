/* هاشتاغات النشر الثابتة: مجموعة يحفظها المستخدم (محلياً، بلا طلبات) تُلحق بكل وصف؛ ووسم ذكي واحد اختياري من المولّد */
const KEY = 'hfd_tags';
export interface TagPref { tags: string; extra: boolean }
export const DEFAULT_TAGS = '#rappelislam #ibntaymiyya #islamenfrançais #foi #qadar';

export const loadTags = (): TagPref => {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (o && typeof o.tags === 'string') return { tags: o.tags, extra: o.extra === true };
  } catch { /* تجاهل */ }
  return { tags: DEFAULT_TAGS, extra: false };
};
export const saveTags = (p: TagPref) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* تجاهل */ } };

const key = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** نص حر ← وسوم نظيفة بلا # ومن غير تكرار */
export const parseTags = (s: string): string[] => {
  const seen = new Set<string>(); const out: string[] = [];
  for (const raw of (s || '').split(/[\s,،;]+/)) {
    const t = raw.replace(/^#+/, '').replace(/[^\p{L}\p{N}_]/gu, '');
    if (t && !seen.has(key(t))) { seen.add(key(t)); out.push(t); }
  }
  return out;
};
/** الثابتة أولاً ثم (اختيارياً) أول وسم موضوعي من المولّد غير مكرر؛ إن لم توجد ثابتة يُستعمل ما ولّده المولّد كما كان */
export const composeTags = (ai: string[], p: TagPref): string => {
  const fixed = parseTags(p.tags);
  const pool = parseTags((ai || []).join(' '));
  if (!fixed.length) return pool.slice(0, 7).map((x) => '#' + x).join(' ');
  const out = fixed.slice();
  if (p.extra) {
    const seen = new Set(fixed.map(key));
    const pick = [2, 3, 4, 0, 1, 5, 6, 7, 8, 9].map((i) => pool[i]).find((x) => x && !seen.has(key(x)));
    if (pick) out.push(pick);
  }
  return out.map((x) => '#' + x).join(' ');
};
