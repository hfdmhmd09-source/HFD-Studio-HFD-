// HFD Studio - فحص الخوادم الخارجية المجانية (Pollinations / Google TTS / Azure) بطلب صغير لكل خطوة؛ لا يستهلك Gemini ولا يُرجع المفاتيح
import type { Express, Request, Response } from 'express';
import { getKey } from './userKeys';

type Step = { step: string; ok: boolean; msg: string };
const UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Mobile Safari/537.36';

async function probe(url: string, init: RequestInit = {}, ms = 15000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { ...init, signal: ctl.signal });
    return { status: r.status, type: String(r.headers.get('content-type') || '').split(';')[0], buf: Buffer.from(await r.arrayBuffer()), err: '' };
  } catch (e: any) {
    return { status: 0, type: '', buf: Buffer.alloc(0), err: e?.name === 'AbortError' ? 'انتهت المهلة' : 'تعذر الاتصال' };
  } finally {
    clearTimeout(t);
  }
}
const snip = (b: Buffer) => b.toString('utf8', 0, 100).replace(/\s+/g, ' ').trim();
const hint = (s: number) => (s === 401 || s === 403 ? 'مرفوض (مفتاح غير صالح أو محجوب)' : s === 429 ? 'تجاوز حد الطلبات مؤقتاً' : s >= 500 ? 'الخدمة معطّلة مؤقتاً' : '');

const chat = (url: string, key?: string) => probe(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: 'Bearer ' + key } : {}) },
  body: JSON.stringify({ model: 'openai', messages: [{ role: 'user', content: 'Reply with the word ok' }], max_tokens: 5 })
});

export function registerSrvCheck(app: Express) {
  app.get('/api/srv-check', async (_req: Request, res: Response) => {
    const steps: Step[] = [];
    try {
      // 1) Pollinations نص بلا مفتاح (ما يعتمد عليه المخرج مجاناً)
      const a = await chat('https://text.pollinations.ai/openai');
      const aOk = a.status === 200 && a.buf.toString('utf8').includes('choices');
      steps.push({ step: 'Pollinations نص (بلا مفتاح)', ok: aOk, msg: aOk ? 'يعمل' : `${a.err || 'HTTP ' + a.status} ${hint(a.status)} ${snip(a.buf)}`.trim() });
      // 2) Pollinations نص بالمفتاح
      const pk = getKey('pollinations');
      if (pk) {
        const b = await chat('https://gen.pollinations.ai/v1/chat/completions', pk);
        const bOk = b.status === 200 && b.buf.toString('utf8').includes('choices');
        steps.push({ step: 'Pollinations نص (بالمفتاح)', ok: bOk, msg: bOk ? 'المفتاح يعمل' : `${b.err || 'HTTP ' + b.status} ${hint(b.status)} ${b.status === 401 ? '— احذف المفتاح أو أبدله (المجاني يعمل بدونه)' : snip(b.buf)}`.trim() });
      } else steps.push({ step: 'Pollinations نص (بالمفتاح)', ok: true, msg: 'لا مفتاح مضاف (اختياري)' });
      // 3) Pollinations صورة صغيرة
      const c = await probe('https://image.pollinations.ai/prompt/test?width=64&height=64&nologo=true&seed=1', { headers: { 'User-Agent': UA } }, 30000);
      const cOk = c.status === 200 && c.type.startsWith('image/') && c.buf.length > 500;
      steps.push({ step: 'Pollinations صورة', ok: cOk, msg: cOk ? `يعمل (${c.buf.length}B)` : `${c.err || 'HTTP ' + c.status} ${hint(c.status)} ${c.type} ${snip(c.buf)}`.trim() });
      // 4) Google TTS
      const d = await probe('https://translate.google.com/translate_tts?ie=UTF-8&q=hello&tl=en&client=tw-ob', { headers: { 'User-Agent': UA, Referer: 'https://translate.google.com/' } });
      const dOk = d.status === 200 && d.buf.length > 500 && d.type.startsWith('audio');
      steps.push({ step: 'Google للصوت', ok: dOk, msg: dOk ? `يعمل (${d.buf.length}B)` : `${d.err || 'HTTP ' + d.status} ${hint(d.status)} ${d.type}`.trim() });
      // 5) Azure إن وُجد مفتاحه («المفتاح.المنطقة»)
      const az = getKey('azure');
      if (az) {
        const i = az.lastIndexOf('.');
        const key = i > 0 ? az.slice(0, i) : '', region = i > 0 ? az.slice(i + 1) : '';
        if (!key || !/^[a-z0-9]+$/i.test(region)) steps.push({ step: 'Azure Speech', ok: false, msg: 'الصيغة المطلوبة «المفتاح.المنطقة» (مثل …9c.westeurope)' });
        else {
          const e = await probe(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
            method: 'POST',
            headers: { 'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'HFDStudio' },
            body: "<speak version='1.0' xml:lang='en-US'><voice name='en-US-JennyNeural'>ok</voice></speak>"
          });
          const eOk = e.status === 200 && e.buf.length > 200;
          steps.push({ step: 'Azure Speech', ok: eOk, msg: eOk ? 'المفتاح والمنطقة يعملان' : `${e.err || 'HTTP ' + e.status} ${hint(e.status)} ${e.status === 404 ? '(المنطقة خاطئة؟)' : ''}`.trim() });
        }
      } else steps.push({ step: 'Azure Speech', ok: true, msg: 'لا مفتاح مضاف (اختياري)' });
      return res.json({ ok: steps.every((s) => s.ok), steps });
    } catch (e: any) {
      steps.push({ step: 'الفحص', ok: false, msg: String(e?.message || e).slice(0, 100) });
      return res.json({ ok: false, steps });
    }
  });
}
