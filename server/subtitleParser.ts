// HFD Studio - محلّل ترجمات يوتيوب: json3 / srv3 / timedtext XML / TTML / VTT / SRT
export type SubItem = { text: string; offset: number; duration: number };

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const cp = (n: number, m: string) => { try { return n ? String.fromCodePoint(n) : m; } catch { return m; } };
const dec = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => cp(parseInt(h, 16), m))
    .replace(/&#(\d+);/g, (m, d) => cp(parseInt(d, 10), m))
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_m, n) => NAMED[n]);

/** ينظّف نص ترجمة: وسوم داخلية + كيانات (حتى المزدوجة) + علامات غير منطوقة */
export function cleanSub(raw: string): string {
  if (!raw) return '';
  let s = dec(raw.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ''));
  if (/&(#\d+|#x[0-9a-f]+|amp|lt|gt|quot|apos);/i.test(s)) s = dec(s);
  return s
    .replace(/[♪♫]/g, '')
    .replace(/(^|\s)>>+(?=\s|$)/g, ' ')
    .replace(/\[(?:موسيقى|ضحك|تصفيق|هتاف|Music|Applause|Laughter|Silence)\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const attr = (a: string, n: string): string | null => {
  const m = a.match(new RegExp('(?:^|\\s)' + n + '\\s*=\\s*"([^"]*)"', 'i'));
  return m ? m[1] : null;
};

/** "01:02:03.456" | "02:03,456" | "12.5s" | "1234ms" → ميلي ثانية (مع الساعات) */
function clockMs(v: string | null): number {
  if (!v) return 0;
  const s = v.trim();
  let m = s.match(/^([\d.]+)ms$/i);
  if (m) return Math.round(parseFloat(m[1]));
  m = s.match(/^([\d.]+)s$/i);
  if (m) return Math.round(parseFloat(m[1]) * 1000);
  const p = s.replace(',', '.').split(':');
  if (p.length >= 2 && p.every((x) => /^[\d.]+$/.test(x))) {
    const n = p.map(parseFloat);
    const [h, mi, se] = n.length >= 3 ? [n[n.length - 3], n[n.length - 2], n[n.length - 1]] : [0, n[0], n[1]];
    return Math.round(((h * 60 + mi) * 60 + se) * 1000);
  }
  const f = parseFloat(s);
  return isNaN(f) ? 0 : Math.round(f * 1000);
}

export function parseSubs(payload: string): SubItem[] {
  const out: SubItem[] = [];
  if (!payload || typeof payload !== 'string') return out;
  const body = payload.replace(/^\uFEFF/, '').trim();

  if (body.startsWith('{')) {
    try {
      const d = JSON.parse(body);
      if (Array.isArray(d.events)) {
        for (const ev of d.events) {
          if (!Array.isArray(ev.segs)) continue;
          const t = cleanSub(ev.segs.map((x: any) => x.utf8 || '').join(''));
          if (t) out.push({ text: t, offset: ev.tStartMs || 0, duration: ev.dDurationMs || 2000 });
        }
        if (out.length) return out;
      }
    } catch {}
  }

  // srv3 (<p t d>) و TTML (<p begin end>)
  if (/<p\b[^>]*\b(?:t|begin)="/i.test(body)) {
    const re = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(body)) !== null) {
      const t = attr(m[1], 't');
      const b = attr(m[1], 'begin');
      if (t === null && b === null) continue;
      const text = cleanSub(m[2]);
      if (!text) continue;
      if (t !== null) out.push({ text, offset: parseInt(t, 10) || 0, duration: parseInt(attr(m[1], 'd') || '2000', 10) || 2000 });
      else {
        const s = clockMs(b);
        const e = clockMs(attr(m[1], 'end'));
        out.push({ text, offset: s, duration: e > s ? e - s : 2000 });
      }
    }
    if (out.length) return out;
  }

  // timedtext القديم (<text start dur>)
  if (/<text\b/i.test(body)) {
    const re = /<text\b([^>]*)>([\s\S]*?)<\/text>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(body)) !== null) {
      const st = attr(m[1], 'start');
      if (st === null) continue;
      const text = cleanSub(m[2]);
      if (text) out.push({ text, offset: Math.round(parseFloat(st) * 1000) || 0, duration: Math.round(parseFloat(attr(m[1], 'dur') || '2') * 1000) || 2000 });
    }
    if (out.length) return out;
  }

  // VTT / SRT (مع الساعات + إزالة تكرار السطور المتدحرجة في الترجمة الآلية)
  if (body.includes('-->')) {
    let prev: string[] = [];
    for (const block of body.split(/\r?\n\s*\r?\n/)) {
      const lines = block.split(/\r?\n/);
      const ti = lines.findIndex((l) => l.includes('-->'));
      if (ti === -1) continue;
      const [a, b] = lines[ti].split('-->').map((x) => x.trim().split(/\s+/)[0]);
      const s = clockMs(a);
      const e = clockMs(b);
      const rows = lines.slice(ti + 1).map(cleanSub).filter(Boolean);
      // التكرار المتدحرج (ترجمة آلية): رأس المقطع الحالي يطابق ذيل السابق بالترتيب؛ يُحذف الرأس المتطابق فقط لا أي تكرار مقصود
      let k = 0;
      if (prev.length >= 2) for (let n = Math.min(prev.length, rows.length - 1); n >= 1 && !k; n--) if (rows.slice(0, n).every((l, i) => l === prev[prev.length - n + i])) k = n;
      const text = rows.slice(k).join(' ').trim() || rows.join(' ').trim();
      prev = rows;
      if (text) out.push({ text, offset: s, duration: e > s ? e - s : 2500 });
    }
  }
  return out;
}
