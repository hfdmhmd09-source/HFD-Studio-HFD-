// services/safeSplit.ts — تقسيم النص بلا lookbehind (حتى لا يتعطل التطبيق على Safari القديم)
// after: يُقطع بعد هذه الحروف مباشرة | before: يُقطع قبلها | spaced: يُقطع عند فراغ يلي أحد هذه الحروف (ويُحذف الفراغ)
// lines: أسطر جديدة تعمل فاصلاً (وتُحذف)
export function splitSmart(
  text: string,
  o: { after?: string; before?: string; spaced?: string; lines?: boolean } = {}
): string[] {
  const A = o.after || '', B = o.before || '', S = o.spaced || '';
  const out: string[] = [];
  let cur = '';
  const n = text.length;
  let i = 0;
  while (i < n) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      let j = i;
      while (j < n && /\s/.test(text[j])) j++;
      const prev = cur.slice(-1);
      if ((S && prev && S.includes(prev)) || (o.lines && /\n/.test(text.slice(i, j)))) {
        if (cur) out.push(cur);
        cur = '';
        i = j;
        continue;
      }
    }
    if (B.includes(ch) && cur) { out.push(cur); cur = ''; }
    cur += ch;
    i++;
    if (A.includes(ch)) { out.push(cur); cur = ''; }
  }
  if (cur) out.push(cur);
  return out;
}
