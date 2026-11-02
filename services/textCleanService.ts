/**
 * TextCleanService — تنقية النصوص وحذف علامات التوقيت.
 * ملاحظة مهمة: كل المحارف الخاصة (الخفية والتشكيل والإيموجي) تُعرَّف هنا بأرقام (code points)
 * وليس بمحارف حرفية داخل تعابير نمطية، حتى لا تُحوَّل أو تضيع عند اللصق أو التعديل.
 */

export type CleanOptions = { tashkeel: boolean; emoji: boolean; inlineTime: boolean };

// حذف محارف حسب رقمها
function removeByCode(s: string, test: (c: number) => boolean): string {
  let out = '';
  for (const ch of s) {
    const c = ch.codePointAt(0) as number;
    if (!test(c)) out += ch;
  }
  return out;
}

const isInvisible = (c: number) =>
  (c >= 0x200b && c <= 0x200f) || (c >= 0x202a && c <= 0x202e) || c === 0xfeff || c === 0x0640; // 0x0640 = التطويل
const isTashkeel = (c: number) => (c >= 0x064b && c <= 0x0652) || c === 0x0670;
const isEmoji = (c: number) =>
  (c >= 0x1f300 && c <= 0x1faff) || (c >= 0x2600 && c <= 0x27bf) || c === 0xfe0f;

const ALLAH_LIGATURE = String.fromCodePoint(0xfdf2); // الحرف المركب ﷲ
const ALLAH_PLAIN = String.fromCodePoint(0x627, 0x644, 0x644, 0x647); // الله

// صيغ التوقيت العامة: mm:ss أو hh:mm:ss، مع أجزاء الثانية اختيارياً (.650 أو ,650)، ومدى "a --> b" أو "a - b"
const TS = String.raw`\d{1,3}:[0-5]?\d(?::[0-5]?\d)?(?:[.,]\d{1,3})?`;
const RANGE_SEP = String.raw`[ \t]*(?:-->|[-–—])[ \t]*`;
const RE_HEADER = /^\uFEFF?WEBVTT[^\n]*\n+/;
const RE_CUE_INDEX = new RegExp(String.raw`^[ \t]*\d+[ \t]*\n(?=[ \t]*${TS}[ \t]*-->)`, 'gm');
const RE_BRACKETED = new RegExp(String.raw`[\[(]\s*${TS}(?:${RANGE_SEP}${TS})?\s*[\])]`, 'g');
const RE_LINE_START = new RegExp(String.raw`^[ \t]*${TS}(?:${RANGE_SEP}${TS})?[ \t]*[-–—:)]?[ \t]*`, 'gm');

// علامات التوقيت المؤكدة: بين أقواس، أو في بداية السطر (SRT / VTT / تفريغ)
function stripSureTimestamps(s: string): string {
  return s
    .replace(RE_HEADER, '')
    .replace(RE_CUE_INDEX, '')
    .replace(RE_BRACKETED, '')
    .replace(RE_LINE_START, '');
}

// توقيتات داخل السطر. تُحذف فقط إذا وُجدت 3 توقيتات فأكثر (أي أن النص تفريغ فيديو)،
// حتى لا تُحذف أوقات حقيقية مثل «الساعة 8:30» في النص العادي.
const INLINE_ONE = String.raw`(?:\d{1,2}:)?[0-5]\d:[0-5]\d(?:[.,]\d{1,3})?`;
// بلا lookbehind: الحرف السابق يُلتقط ويُعاد في الاستبدال ($1)
const INLINE_TS = new RegExp(String.raw`(^|[^\d:])${INLINE_ONE}(?:${RANGE_SEP}${INLINE_ONE})?(?![\d:])`, 'g');
function stripInlineTimestamps(s: string): string {
  const found = s.match(INLINE_TS);
  if (!found || found.length < 3) return s;
  return s.replace(INLINE_TS, '$1');
}

function tidySpaces(s: string): string {
  return s
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+$/gm, '')
    .replace(/^[ \t]+/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** حذف علامات التوقيت فقط (يُستعمل قبل توليد الصوت وبعد استخراج الروابط). */
export function stripTimestamps(text: string): string {
  if (!text) return '';
  let s = text.replace(/\r\n?/g, '\n');
  s = stripSureTimestamps(s);
  s = stripInlineTimestamps(s);
  return tidySpaces(s);
}

/** التنقية الكاملة لزر 🧹 (لا تحذف الشرطة ولا الأرقام ولا الحروف). */
export function cleanTextPure(input: string, opts: CleanOptions): string {
  let s = (input || '').replace(/\r\n?/g, '\n');
  s = stripSureTimestamps(s);
  if (opts.inlineTime) s = stripInlineTimestamps(s);
  s = s.replace(/https?:\/\/\S+|www\.\S+/gi, '');
  s = removeByCode(s, isInvisible);
  s = s.split(ALLAH_LIGATURE).join(ALLAH_PLAIN);
  if (opts.tashkeel) s = removeByCode(s, isTashkeel);
  if (opts.emoji) s = removeByCode(s, isEmoji);
  return tidySpaces(s);
}
