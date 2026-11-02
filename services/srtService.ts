export interface TimedChunk { startTime: string; endTime: string; text: string }
export type ImportData = { orig: TimedChunk[]; byLang: Record<string, string[]> };
export type ExportKind = 'srt' | 'vtt' | 'bi' | 'txt' | 'txtt';
export type ExportOpts = { format: 'srt' | 'vtt'; maxLine: 42 | 32; bom: boolean };
export type SubOpts = { format?: 'srt' | 'vtt'; maxLine?: number; bom?: boolean; bilingual?: string[] };

const OPTS_KEY = 'hfd_export_opts';
export const loadExportOpts = (): ExportOpts => {
  try {
    const o = JSON.parse(localStorage.getItem(OPTS_KEY) || '{}');
    return { format: o.format === 'vtt' ? 'vtt' : 'srt', maxLine: o.maxLine === 32 ? 32 : 42, bom: !!o.bom };
  } catch { return { format: 'srt', maxLine: 42, bom: false }; }
};
export const saveExportOpts = (o: ExportOpts) => { try { localStorage.setItem(OPTS_KEY, JSON.stringify(o)); } catch {} };

const toSec = (t: string): number => {
  const p = String(t || '').replace(',', '.').split(':').map((x) => Number(x));
  if (!p.length || p.some((n) => Number.isNaN(n))) return 0;
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : p[0] || 0;
};
const pad = (n: number, w = 2) => String(n).padStart(w, '0');
const ts = (sec: number, vtt = false) => {
  const ms = Math.max(0, Math.round(sec * 1000));
  const s = `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor((ms % 3600000) / 60000))}:${pad(Math.floor((ms % 60000) / 1000))},${pad(ms % 1000, 3)}`;
  return vtt ? s.replace(',', '.') : s;
};

// تقسيم نص القطعة (30ث) إلى أسطر ترجمة قصيرة عند نهايات الجمل والفواصل
function splitIntoCues(text: string, max = 84): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sents = clean.match(/[^.!?؟…]+[.!?؟…]*/g) || [clean];
  const pieces: string[] = [];
  for (const raw of sents) {
    let s = raw.trim();
    while (s.length > max) {
      let cut = s.lastIndexOf(' ', max);
      const comma = Math.max(s.lastIndexOf('،', max), s.lastIndexOf(',', max));
      if (comma > max * 0.5) cut = comma + 1;
      if (cut < max * 0.4) cut = max;
      pieces.push(s.slice(0, cut).trim());
      s = s.slice(cut).trim();
    }
    if (s) pieces.push(s);
  }
  const cues: string[] = [];
  for (const p of pieces) {
    const last = cues[cues.length - 1];
    if (last && last.length < max * 0.5 && (last + ' ' + p).length <= max) cues[cues.length - 1] = last + ' ' + p;
    else cues.push(p);
  }
  return cues;
}

// سطران متوازنان
function breakLines(cue: string, w = 42): string {
  if (cue.length <= w) return cue;
  const mid = Math.floor(cue.length / 2);
  let best = -1;
  for (let d = 0; d < mid; d++) {
    if (cue[mid - d] === ' ') { best = mid - d; break; }
    if (cue[mid + d] === ' ') { best = mid + d; break; }
  }
  return best > 0 ? cue.slice(0, best).trim() + '\n' + cue.slice(best + 1).trim() : cue;
}

// يقطع نصاً إلى أجزاء بنسب أطوال معطاة عند أقرب مسافة (لمحاذاة الأصل مع الترجمة داخل القطعة)
function splitByRatios(text: string, ratios: number[]): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (ratios.length <= 1) return [clean];
  const total = ratios.reduce((a, b) => a + b, 0) || 1;
  const out: string[] = [];
  let from = 0;
  let acc = 0;
  for (let k = 0; k < ratios.length - 1; k++) {
    acc += ratios[k];
    let cut = Math.round((clean.length * acc) / total);
    const l = clean.lastIndexOf(' ', cut);
    const r = clean.indexOf(' ', cut);
    cut = l < from ? (r < 0 ? clean.length : r) : r < 0 || cut - l <= r - cut ? l : r;
    out.push(clean.slice(from, cut).trim());
    from = cut;
  }
  out.push(clean.slice(from).trim());
  return out;
}

// ينتج SRT/VTT من قطع زمنية (كل قطعة ~30ث): توقيت أول/آخر القطعة دقيق، وما بينهما موزّع بالتناسب مع طول كل سطر
export function buildSubtitles(chunks: TimedChunk[], opts: SubOpts = {}): string {
  const fmt = opts.format || 'srt';
  const w = opts.maxLine || 42;
  const items = chunks
    .map((c, i) => ({ s: toSec(c.startTime), e: toSec(c.endTime), text: c.text || '', orig: opts.bilingual ? opts.bilingual[i] || '' : '' }))
    .filter((c) => c.text.trim());
  const out: string[] = [];
  let idx = 1;
  let prevEnd = 0;
  items.forEach((c, i) => {
    const start = Math.max(c.s, prevEnd);
    let end = c.e;
    if (!(end > start + 0.5)) end = i + 1 < items.length && items[i + 1].s > start + 0.5 ? Math.min(items[i + 1].s, start + 30) : start + 30;
    const cues = splitIntoCues(c.text, w * 2);
    const lens = cues.map((x) => x.length);
    const total = lens.reduce((n, x) => n + x, 0) || 1;
    const origParts = c.orig ? splitByRatios(c.orig, lens) : null;
    let cursor = start;
    cues.forEach((cue, k) => {
      const dur = (end - start) * (cue.length / total);
      const cueEnd = k === cues.length - 1 ? end : cursor + dur;
      const body = (origParts && origParts[k] ? breakLines(origParts[k], w) + '\n' : '') + breakLines(cue, w);
      const range = `${ts(cursor, fmt === 'vtt')} --> ${ts(Math.max(cueEnd, cursor + 0.2), fmt === 'vtt')}`;
      out.push(fmt === 'vtt' ? `${range}\n${body}` : `${idx++}\n${range}\n${body}`);
      cursor = cueEnd;
    });
    prevEnd = end;
  });
  return (opts.bom ? '\uFEFF' : '') + (fmt === 'vtt' ? 'WEBVTT\n\n' : '') + out.join('\n\n') + '\n';
}

// السلوك السابق كما هو (SRT، سطر 42)
export function buildSrt(chunks: TimedChunk[]): string {
  return buildSubtitles(chunks, { format: 'srt', maxLine: 42 });
}

// يبني ملف التصدير المطلوب من بيانات آخر استيراد (orig = النص الأصلي، وبقية المفاتيح لغات الترجمة)
export function makeExport(data: ImportData, kind: ExportKind, lang: string, opts: ExportOpts): { content: string; name: string; mime: string } {
  const origTexts = data.byLang.orig || data.orig.map((c) => c.text);
  const texts = data.byLang[lang] || origTexts;
  const chunks = data.orig.map((c, i) => ({ ...c, text: texts[i] ?? c.text }));
  const tag = lang === 'orig' ? 'original' : lang;
  const stamp = Date.now();
  if (kind === 'txt') return { content: texts.filter(Boolean).join('\n\n') + '\n', name: `hfd_${tag}_${stamp}.txt`, mime: 'text/plain;charset=utf-8' };
  if (kind === 'txtt') return { content: chunks.map((c) => `[${c.startTime}] ${c.text}`).join('\n\n') + '\n', name: `hfd_${tag}_timed_${stamp}.txt`, mime: 'text/plain;charset=utf-8' };
  const fmt: 'srt' | 'vtt' = kind === 'vtt' ? 'vtt' : kind === 'srt' ? 'srt' : opts.format;
  const bil = kind === 'bi' && lang !== 'orig' ? origTexts : undefined;
  return {
    content: buildSubtitles(chunks, { format: fmt, maxLine: opts.maxLine, bom: opts.bom, bilingual: bil }),
    name: `hfd_${tag}${bil ? '_bi' : ''}_${stamp}.${fmt}`,
    mime: fmt === 'vtt' ? 'text/vtt;charset=utf-8' : 'text/plain;charset=utf-8'
  };
}
