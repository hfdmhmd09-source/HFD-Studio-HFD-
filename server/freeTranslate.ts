// ترجمة مجانية بلا مفتاح عبر نقطة Google Translate العامة (غير رسمية؛ قد تتغير أو تُقيَّد)
const ALLOWED = new Set(['ar', 'fr', 'en']);
export const isAllowedTarget = (t: unknown): t is string => typeof t === 'string' && ALLOWED.has(t);

const ENDPOINT = 'https://translate.googleapis.com/translate_a/single';

async function callOnce(text: string, target: string, client: string): Promise<string> {
  const body = new URLSearchParams({ client, sl: 'auto', tl: target, dt: 't', q: text });
  const r = await fetch(`${ENDPOINT}?${new URLSearchParams({ client, sl: 'auto', tl: target, dt: 't' }).toString()}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8', 'User-Agent': 'Mozilla/5.0' },
    body: body.toString(),
    signal: AbortSignal.timeout(20000)
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const data: any = await r.json();
  if (!Array.isArray(data) || !Array.isArray(data[0])) throw new Error('bad shape');
  const out = data[0].map((seg: any) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : '')).join('');
  if (!out.trim()) throw new Error('empty');
  // حارس البتر: ناتج أقصر بكثير من الأصل يعني ترجمة ناقصة
  if (text.length > 400 && out.length < text.length * 0.25) throw new Error('truncated');
  return out;
}

export async function freeTranslate(text: string, target: string): Promise<string> {
  let lastErr: any;
  for (const client of ['gtx', 'dict-chrome-ex']) {
    try {
      return await callOnce(text, target, client);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}
