// HFD Studio - حوار متعدد المتكلمين: تحليل «الاسم: الكلام» أو «[الاسم] الكلام» وتوزيع الأصوات.
// الوضع الافتراضي «off» لا يغيّر أي شيء. لا طلبات شبكة هنا (دوال نقية + حفظ محلي).
export type SpkMode = 'off' | 'auto' | 'manual';
export type SpkKind = 'm' | 'f' | 'c'; // رجل / امرأة / طفل
export interface SpkVoice { gem?: string; edge?: string; pitch?: number; kind?: SpkKind } // pitch: أنصاف نغمة (undefined = تلقائي)
export interface SpkQuotes { ayah: boolean; hadith: boolean }
export interface Turn { who: string; text: string } // who فارغ = الراوي (الصوت الأساسي)
export interface Parsed { active: boolean; turns: Turn[]; names: string[]; virt: string[]; plain: string; strip: string[] }
export const AYAH = 'آية', HADITH = 'حديث'; // متكلمان افتراضيان للاقتباس داخل السطر

const K_MODE = 'hfd_spk_mode', K_VOICES = 'hfd_spk_voices', K_QUOTES = 'hfd_spk_quotes';
export const readSpkQuotes = (): SpkQuotes => {
  try { const r = JSON.parse(localStorage.getItem(K_QUOTES) || '{}'); return { ayah: !!r?.ayah, hadith: !!r?.hadith }; } catch { return { ayah: false, hadith: false }; }
};
export const saveSpkQuotes = (q: SpkQuotes) => { try { localStorage.setItem(K_QUOTES, JSON.stringify(q)); } catch { /* ignore */ } };
export const readSpkMode = (): SpkMode => {
  try { const v = localStorage.getItem(K_MODE); return v === 'auto' || v === 'manual' ? v : 'off'; } catch { return 'off'; }
};
export const readSpkDuo = (): boolean => { try { return localStorage.getItem('hfd_spk_duo') === '1'; } catch { return false; } };
export const saveSpkDuo = (b: boolean) => { try { localStorage.setItem('hfd_spk_duo', b ? '1' : '0'); } catch { /* ignore */ } };
export const saveSpkMode = (m: SpkMode) => { try { localStorage.setItem(K_MODE, m); } catch { /* ignore */ } };
export const readSpkVoices = (): Record<string, SpkVoice> => {
  try { const r = JSON.parse(localStorage.getItem(K_VOICES) || '{}'); return r && typeof r === 'object' && !Array.isArray(r) ? r : {}; } catch { return {}; }
};
export const saveSpkVoices = (v: Record<string, SpkVoice>) => { try { localStorage.setItem(K_VOICES, JSON.stringify(v)); } catch { /* ignore */ } };

export const normName = (s: string) => s.replace(/[ً-ٰٟـ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const RESERVED = ['اللهجة', 'نوع اللهجة', 'المشاعر', 'نوع المشاعر', 'الحضور', 'نوع الحضور', 'الصوت', 'نوع الصوت', 'النبرة', 'نوع النبرة', 'تعليمات', 'النص', 'ملاحظة', 'ملاحظات', 'الحالة الشعورية', 'عنوان', 'style', 'note', 'notes', 'tone', 'mood', 'dialect', 'emotion', 'title', 'http', 'https'];
const NARRATOR = /^(?:ال)?(?:راوي|راوية|معلق)$|^narrat(?:or|eur|rice)$|^voix off$|^voice[ -]?over$/i;
// مجموعة 1 = اسم بين [ ]، مجموعة 2 = اسم قبل النقطتين، مجموعة 3 = بقية السطر
const LINE = /^[ \t]*(?:[-–—•*][ \t]*)?(?:\[([^\[\]\n]{1,24})\][ \t]*[:：]?|([\p{L}][\p{L}\p{M}\p{N}._'’ -]{0,23}?)[ \t]*[:：])[ \t]*(.*)$/u;
const SAID = /^(?:و|ف)?(?:قال|قالت|يقول|تقول|said|says)(?:\s|$)/i; // «قال الله تعالى:» ليست متكلماً
const okName = (n: string) => !!n && n.split(/\s+/).length <= 3 && !RESERVED.includes(normName(n)) && !SAID.test(normName(n));

const EMPTY: Parsed = { active: false, turns: [], names: [], virt: [], plain: '', strip: [] };

// يفصل ﴿آية﴾ و«حديث» داخل السطر إلى متكلمين افتراضيين (إن فُعّل كلٌّ منهما)، وما عداهما يبقى لصاحبه
function splitQuotes(turns: Turn[], q: SpkQuotes): Turn[] {
  if (!q.ayah && !q.hadith) return turns;
  const out: Turn[] = [];
  const push = (who: string, t: string) => {
    if (!t.trim()) return;
    const last = out[out.length - 1];
    if (last && last.who === who) last.text += ' ' + t; else out.push({ who, text: t });
  };
  const RE = /﴿([^﴿﴾]*)﴾|«([^«»]*)»/g;
  for (const tr of turns) {
    let pos = 0, m: RegExpExecArray | null;
    RE.lastIndex = 0;
    while ((m = RE.exec(tr.text))) {
      const isA = m[1] !== undefined;
      if (isA ? !q.ayah : !q.hadith) continue; // نوع غير مفعّل: يبقى كلاماً عادياً
      push(tr.who, tr.text.slice(pos, m.index));
      push(isA ? AYAH : HADITH, (isA ? m[1] : m[2]).trim());
      pos = m.index + m[0].length;
    }
    push(tr.who, tr.text.slice(pos));
  }
  return out;
}

export function parseSpeakers(text: string, mode: SpkMode, quotes: SpkQuotes = readSpkQuotes()): Parsed {
  if (!text || (mode === 'off' && !quotes.ayah && !quotes.hadith)) return EMPTY;
  const lines = text.split('\n');
  type C = { key: string; disp: string; rest: string; br: boolean };
  const cand: (C | null)[] = lines.map((ln) => {
    const m = LINE.exec(ln);
    if (!m) return null;
    const br = m[1] !== undefined;
    const disp = (br ? m[1] : m[2]).trim();
    const rest = (m[3] || '').trim();
    if (!okName(disp)) return null;
    if (!br && rest.startsWith('//')) return null; // رابط وليس اسماً
    if (br && !rest) return null; // [موسيقى] وحدها توجيه وليست متكلماً
    return { key: normName(disp), disp, rest, br };
  });
  const cnt = new Map<string, { n: number; colon: number }>();
  cand.forEach((c) => { if (c) { const o = cnt.get(c.key) || { n: 0, colon: 0 }; o.n++; if (!c.br) o.colon++; cnt.set(c.key, o); } });
  const elig = new Set<string>();
  cnt.forEach((o, k) => { if (o.n >= (NARRATOR.test(k) || (o.colon > 0 && mode === 'manual') ? 1 : 2)) elig.add(k); });
  const real = Array.from(elig).filter((k) => !NARRATOR.test(k));
  const noDlg = mode === 'off' || !real.length || (mode === 'auto' && elig.size < 2);
  if (noDlg) {
    // بلا حوار: النص كله للراوي، والاقتباسات فقط (إن فُعّلت) لها صوتها
    const tq = splitQuotes([{ who: '', text }], quotes);
    const vq = [AYAH, HADITH].filter((n) => tq.some((t) => t.who === n));
    return vq.length ? { active: true, turns: tq, names: [], virt: vq, plain: text, strip: [] } : EMPTY;
  }
  // بعد التأكد من وجود حوار: كل «اسم: كلام» (حتى لو ورد مرة واحدة) متكلم أيضاً
  cnt.forEach((o, k) => { if (o.colon > 0) elig.add(k); });

  const turns: Turn[] = [];
  const names: string[] = [];
  const push = (who: string, t: string) => {
    if (!t.trim()) return;
    const last = turns[turns.length - 1];
    if (last && last.who === who) last.text += '\n' + t; else turns.push({ who, text: t });
  };
  let cur = '';
  lines.forEach((ln, i) => {
    const c = cand[i];
    if (!ln.trim()) { cur = ''; return; } // سطر فارغ ينهي كلام المتكلم
    if (c && elig.has(c.key)) {
      const nar = NARRATOR.test(c.key);
      cur = nar ? '' : (names.find((n) => normName(n) === c.key) || c.disp);
      if (!nar && !names.includes(cur)) names.push(cur);
      push(cur, c.rest);
    } else push(cur, ln);
  });
  const plain = lines.map((ln, i) => { const c = cand[i]; return c && elig.has(c.key) ? c.rest : ln; }).join('\n');
  const tq = splitQuotes(turns, quotes);
  const virt = [AYAH, HADITH].filter((n) => tq.some((t) => t.who === n));
  return { active: tq.some((t) => t.who), turns: tq, names, virt, plain, strip: Array.from(elig) };
}

// ---- مجموعة المتكلمين الفعّالة: تُزال عناوينهم من الترجمة والتوقيت والتصدير (cueStrip) ----
let ACTIVE: Set<string> = new Set();
export const setActiveSpeakers = (keys: string[]) => { ACTIVE = new Set(keys); };
export const syncActiveSpeakers = (text: string): Parsed => {
  const p = parseSpeakers(text, readSpkMode());
  setActiveSpeakers(p.active ? p.strip : []);
  return p;
};
const STRIP = /^[ \t]*(?:[-–—•*][ \t]*)?(?:\[([^\[\]\n]{1,24})\][ \t]*[:：]?|([\p{L}][\p{L}\p{M}\p{N}._'’ -]{0,23}?)[ \t]*[:：])[ \t]*/gmu;
export function stripSpeakerLabels(t: string): string {
  if (!ACTIVE.size || !t) return t;
  return t.replace(STRIP, (m, a, b) => (ACTIVE.has(normName(a ?? b ?? '')) ? '' : m));
}

// ---- توزيع الأصوات ----
export const GEM_VOICES: { id: string; f: boolean }[] = [
  { id: 'Charon', f: false }, { id: 'Fenrir', f: false }, { id: 'Orus', f: false }, { id: 'Puck', f: false }, { id: 'Enceladus', f: false },
  { id: 'Kore', f: true }, { id: 'Aoede', f: true }, { id: 'Leda', f: true }, { id: 'Zephyr', f: true }, { id: 'Gacrux', f: true }
];
const isF = (l: string) => /امرأة|طفلة/.test(l);

/** صوت Gemini لكل متكلم: اليدوي المحفوظ أولاً، وإلا بالتناوب رجل/امرأة بعيداً عن صوت الراوي */
export function assignGem(names: string[], main: string, saved: Record<string, SpkVoice>, useMain = false, forced: Record<string, 'm' | 'f'> = {}): Record<string, string> {
  const mainF = !!GEM_VOICES.find((v) => v.id === main)?.f;
  const pool = (f: boolean) => GEM_VOICES.filter((v) => v.f === f && v.id !== main).map((v) => v.id);
  const idx = { f: 0, m: 0 };
  const out: Record<string, string> = {};
  names.forEach((n, i) => {
    const s = saved[normName(n)]?.gem;
    if (s && GEM_VOICES.some((v) => v.id === s)) { out[n] = s; return; }
    if (useMain && i === 0 && (!forced[n] || (forced[n] === 'f') === mainF)) { out[n] = main; return; } // بلا راوٍ: أول متكلم بصوتك الأساسي (ما لم يُطلب نوع آخر)
    const k = names.slice(useMain ? 1 : 0, i).filter((x) => !forced[x]).length; // الافتراضيون (آية/حديث) لا يُدخَلون في التناوب
    const wantF = forced[n] ? forced[n] === 'f' : k % 2 === 0 ? !mainF : mainF;
    const p = pool(wantF);
    out[n] = p[(wantF ? idx.f++ : idx.m++) % p.length];
  });
  return out;
}

/** صوت Edge لكل متكلم من قائمة اللغة؛ القائمة الفارغة تُبقي الجنس فقط (الخادم يختار الافتراضي) */
export function assignEdge(names: string[], list: { id: string; label: string }[], mainVoice: string | undefined, mainG: 'm' | 'f', saved: Record<string, SpkVoice>, useMain = false, forced: Record<string, 'm' | 'f'> = {}): Record<string, { voice?: string; gender: 'm' | 'f' }> {
  const pool = (f: boolean) => list.filter((v) => isF(v.label) === f && v.id !== mainVoice).map((v) => v.id);
  const idx = { f: 0, m: 0 };
  const out: Record<string, { voice?: string; gender: 'm' | 'f' }> = {};
  names.forEach((n, i) => {
    const s = saved[normName(n)]?.edge;
    const sv = s && list.find((v) => v.id === s);
    if (sv) { out[n] = { voice: sv.id, gender: isF(sv.label) ? 'f' : 'm' }; return; }
    if (useMain && i === 0 && (!forced[n] || forced[n] === mainG)) { out[n] = { voice: mainVoice, gender: mainG }; return; }
    const k = names.slice(useMain ? 1 : 0, i).filter((x) => !forced[x]).length;
    const wantF = forced[n] ? forced[n] === 'f' : k % 2 === 0 ? mainG !== 'f' : mainG === 'f';
    const p = pool(wantF);
    out[n] = { voice: p.length ? p[(wantF ? idx.f++ : idx.m++) % p.length] : undefined, gender: wantF ? 'f' : 'm' };
  });
  return out;
}

/** تقدير طلبات Gemini: طلب لكل مقطع متكلم (≤4500 حرف) */
export const countTurnRequests = (p: Parsed, duo = false): number =>
  duo && duoEligible(p) ? Math.max(1, Math.ceil(p.turns.reduce((s, t) => s + t.text.length + 6, 0) / 4300))
    : p.turns.reduce((s, t) => s + Math.max(1, Math.ceil(t.text.length / 4500)), 0);

// ---- تخمين نوع المتكلم من اسمه (سجلات عامة؛ غير المعروف يبقى «تلقائي» فيتناوب رجل/امرأة) ----
const nz = (x: string) => normName(x).replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي');
const WORDS: Record<SpkKind, string[]> = {
  c: ['طفل', 'طفلة', 'صغير', 'صغيرة', 'kid', 'child', 'enfant', 'petit', 'petite'],
  f: ['سارة', 'سارا', 'فاطمة', 'عائشة', 'مريم', 'زينب', 'خديجة', 'ليلى', 'هدى', 'سلمى', 'نور', 'هند', 'امل', 'منى', 'رنا', 'دعاء', 'سعاد', 'امينة', 'اسماء', 'حنان', 'ريم', 'لينا', 'سمية', 'ياسمين', 'دانا', 'جنى', 'وفاء', 'هبة', 'ايمان', 'ام', 'امي', 'بنت', 'اخت', 'جدة', 'والدة', 'ماما', 'زوجة', 'عمة', 'خالة', 'امراة', 'معلمة', 'طالبة', 'استاذة', 'ممرضة', 'طبيبة',
    'sara', 'sarah', 'anna', 'ann', 'marie', 'maria', 'emma', 'julie', 'sophie', 'fatima', 'laila', 'layla', 'lea', 'lisa', 'mary', 'alice', 'claire', 'nadia', 'amina', 'mother', 'mere', 'maman', 'woman', 'femme', 'girl', 'fille', 'she'],
  m: ['احمد', 'محمد', 'علي', 'عمر', 'خالد', 'يوسف', 'ابراهيم', 'عثمان', 'حسن', 'حسين', 'كريم', 'سامي', 'ياسين', 'مصطفى', 'عبدالله', 'رجل', 'اب', 'ابي', 'اخ', 'جد', 'والد', 'بابا', 'معلم', 'طالب', 'استاذ', 'شيخ', 'عم', 'خال', 'زوج', 'ابن', 'ولد', 'فتى', 'طبيب', 'ممرض',
    'john', 'ahmed', 'ali', 'omar', 'pierre', 'paul', 'jean', 'louis', 'karim', 'bob', 'tom', 'peter', 'mohamed', 'mohammed', 'father', 'pere', 'papa', 'man', 'homme', 'boy', 'garcon', 'he']
};
/** نوع المتكلم من أول كلمة أو الاسم كاملاً؛ undefined = غير معروف */
export function guessKind(name: string): SpkKind | undefined {
  const full = nz(name).replace(/^(?:ال)(?=.{3,})/, '');
  const first = full.split(' ')[0];
  const order: SpkKind[] = ['c', 'f', 'm'];
  if (full.split(' ').some((w) => WORDS.c.includes(w))) return 'c';
  for (const k of order) if (WORDS[k].includes(full) || WORDS[k].includes(first)) return k;
  if (/^[ء-ي]{3,}ة$/.test(first)) return 'f'; // مؤنث عربي بتاء مربوطة
  return undefined;
}
/** النوع الفعلي لكل متكلم: اختيار المستخدم، وإلا الافتراضيان (آية/حديث رجل)، وإلا التخمين. الطفل = صوت امرأة + طبقة أعلى */
export function kindMap(names: string[], saved: Record<string, SpkVoice>): { forced: Record<string, 'm' | 'f'>; kid: Record<string, boolean> } {
  const forced: Record<string, 'm' | 'f'> = {}, kid: Record<string, boolean> = {};
  names.forEach((n) => {
    const k: SpkKind | undefined = saved[normName(n)]?.kind || (FORCED[n] ? FORCED[n] : guessKind(n));
    if (k === 'c') { forced[n] = 'f'; kid[n] = true; } else if (k === 'm' || k === 'f') forced[n] = k;
  });
  return { forced, kid };
}

// ---- وضع الصوتين في طلب واحد (Gemini): ممكن فقط إن كان في النص متكلمان بالضبط (الراوي يُحسب متكلماً) ----
export const duoWhos = (p: Parsed): string[] => { const o: string[] = []; p.turns.forEach((t) => { if (!o.includes(t.who)) o.push(t.who); }); return o; };
export const duoEligible = (p: Parsed): boolean => p.active && duoWhos(p).length === 2;
/** يجمع الأدوار في نصوص «S1: ... S2: ...» لا تتجاوز max حرفاً (الدور الطويل يُقسَّم) */
export function duoChunks(turns: Turn[], whos: string[], clean: (s: string) => string, split: (s: string, n: number) => string[], max = 4500): string[] {
  const out: string[] = [];
  let cur = '';
  for (const t of turns) {
    const c = clean(t.text).replace(/\s*\n\s*/g, ' ').trim();
    if (!c) continue;
    const lab = 'S' + (whos.indexOf(t.who) + 1) + ': ';
    for (const part of split(c, max - 8)) {
      const line = lab + part + '\n';
      if (cur && cur.length + line.length > max) { out.push(cur.trim()); cur = ''; }
      cur += line;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** الافتراضيان: صوت رجل (الآية أعمق) */
export const FORCED: Record<string, 'm' | 'f'> = { [AYAH]: 'm', [HADITH]: 'm' };
/** طبقة كل متكلم بأنصاف النغمة: المحفوظ أولاً، وإلا تلقائياً (امرأة أحدّ، رجل أعمق، الآية أعمق، والراوي/أول متكلم بلا راوٍ بلا تغيير) */
export function assignPitch(names: string[], genderOf: Record<string, 'm' | 'f'>, saved: Record<string, SpkVoice>, useMain = false, kid: Record<string, boolean> = {}): Record<string, number> {
  const out: Record<string, number> = {};
  names.forEach((n, i) => {
    const s = saved[normName(n)]?.pitch;
    if (typeof s === 'number' && isFinite(s)) { out[n] = Math.max(-6, Math.min(6, s)); return; }
    if (useMain && i === 0) { out[n] = 0; return; }
    out[n] = kid[n] ? 4 : n === AYAH ? -3 : n === HADITH ? -1.5 : genderOf[n] === 'f' ? 2 : -2;
  });
  return out;
}
