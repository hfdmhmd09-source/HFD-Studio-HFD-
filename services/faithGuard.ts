// services/faithGuard.ts — يمنع الكنائس والصلبان في صور المحتوى الإسلامي (نقي: لا يعتمد على المتصفح ولا الخادم)
// نماذج الصور لا تفهم النفي جيداً، فنستبدل الكلمات الملتبسة بوصف إيجابي للمسجد بدل كتابة «بلا كنيسة»
const CUES = /\b(mosques?|masjid|minarets?|islam\w*|muslims?|qur'?an|koran|mecca|makkah|medina|madinah|kaaba|prayer (?:rugs?|mats?|halls?)|ramadan|hijab|mihrab|crescent)\b/i;
const CHURCH = /\b(cathedrals?|churches|church|chapels?|basilicas?|abbeys?|monasteries|monastery|convents?|steeples?|bell[- ]?towers?|clock towers?)\b/gi;
const CROSS = /\b(?:crucifix(?:es)?|(?:(?:holy|wooden|golden|stone|iron|metal|large|tall|giant|big|white|red)\s+)?cross(?:es)?(?=\s+(?:on|atop|above|symbol|shaped|at)\b))/gi;
const OTHER = /\b(?:christian\w*|gothic|romanesque|baroque|byzantine)\s*/gi;
const AMBIG = /\b(sanctuar(?:y|ies)|temples?|shrines?|houses? of worship|places? of worship|religious (?:buildings?|sites?)|holy (?:places?|sites?))\b/gi;
const BUILD = /\b(buildings?|architecture|dome|domes|minarets?|mosques?|halls?|courtyards?|arch(?:es)?|monuments?|structures?|skyline|city|town|village|facade|interior|stone)\b/i;
const POS = 'any building shown is a mosque with a rounded dome and a slender minaret topped with a crescent moon, Islamic architecture';

export function faithGuard(prompt: string, islamic?: boolean): string {
  const p = String(prompt || '');
  if (!p || !(islamic || CUES.test(p))) return p;
  let c = p
    .replace(CHURCH, 'mosque')
    .replace(CROSS, (m) => (/es$/i.test(m) ? 'crescents' : 'crescent'))
    .replace(OTHER, '')
    .replace(AMBIG, (m) => (/^sanctuar/i.test(m) ? 'mosque hall' : 'mosque'))
    .replace(/\btowers?\b/gi, (m) => (/s$/i.test(m) ? 'minarets' : 'minaret'))
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+,/g, ',');
  if (BUILD.test(c) && !/Islamic architecture/i.test(c)) c += ', ' + POS;
  return c;
}
