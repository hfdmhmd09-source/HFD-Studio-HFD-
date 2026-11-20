// HFD Studio - تفريغ الصوت إلى كلمات بأوقاتها (Whisper عبر Cloudflare Workers AI) بمفتاحي Cloudflare نفسيهما
import type { Express, Request, Response } from 'express';
import { cfCreds, cfReady, cfAddAsr, cfBlock } from './cfImage';

const MODEL = '@cf/openai/whisper-large-v3-turbo';
type W = { w: string; s: number; e: number };

// يقبل الأشكال المحتملة للرد: words في الجذر، أو words داخل segments، أو مقاطع بلا كلمات (فتُوزَّع كلماتها بالتساوي)
function extract(r: any): { words: W[]; gran: 'word' | 'segment' } {
  const out: W[] = [];
  const push = (x: any) => {
    const w = String(x?.word ?? x?.text ?? '').trim(), s = Number(x?.start), e = Number(x?.end);
    if (w && isFinite(s) && isFinite(e)) out.push({ w, s, e });
  };
  if (Array.isArray(r?.words)) r.words.forEach(push);
  if (out.length) return { words: out, gran: 'word' };
  const segs: any[] = Array.isArray(r?.segments) ? r.segments : [];
  for (const sg of segs) if (Array.isArray(sg?.words)) sg.words.forEach(push);
  if (out.length) return { words: out, gran: 'word' };
  for (const sg of segs) {
    const ws = String(sg?.text || '').trim().split(/\s+/).filter(Boolean), s = Number(sg?.start), e = Number(sg?.end);
    if (!ws.length || !isFinite(s) || !isFinite(e)) continue;
    const d = (e - s) / ws.length;
    ws.forEach((w, i) => out.push({ w, s: s + i * d, e: s + (i + 1) * d }));
  }
  return { words: out, gran: 'segment' };
}

export function registerAsrRoutes(app: Express) {
  app.post('/api/asr-words', async (req: Request, res: Response) => {
    try {
      const c = cfCreds();
      if (!c) return res.json({ error: 'مفاتيح Cloudflare غير مضافة (أضفها من نافذة المفاتيح)' });
      if (!cfReady()) return res.json({ error: 'Cloudflare محجوب مؤقتاً (نفاد الحصة اليومية أو حدّ الطلبات)، حاول لاحقاً' });
      const audio = typeof req.body?.audio === 'string' ? req.body.audio : '';
      if (audio.length < 2000 || audio.length > 6_000_000) return res.json({ error: 'حجم الصوت غير مناسب للتفريغ' });
      const dur = Math.max(1, Math.min(120, Number(req.body?.dur) || 50));
      const lang = /^[a-z]{2,3}$/.test(String(req.body?.lang || '')) ? String(req.body.lang) : '';
      const body: Record<string, unknown> = { audio, task: 'transcribe', vad_filter: false };
      if (lang) body.language = lang;
      const call = async () => {
        const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(c.acct)}/ai/run/${MODEL}`, {
          method: 'POST', headers: { Authorization: `Bearer ${c.token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body), signal: AbortSignal.timeout(90000)
        });
        const j: any = await r.json().catch(() => ({}));
        const e = Array.isArray(j?.errors) ? j.errors[0] : null;
        return { status: r.status, j, msg: String(e?.message || j?.error || ''), code: Number(e?.code) || 0 };
      };
      let o = await call();
      // النموذج يرفض الخصائص غير المعتمدة: نُسقط ما تذكره رسالة الخطأ ونعيد (مرتين على الأكثر)
      for (let i = 0; i < 2 && o.status === 400; i++) {
        const bad = [...o.msg.matchAll(/'\/(\w+)'/g)].map((m) => m[1]).filter((k) => k !== 'audio' && k in body);
        if (!bad.length) break;
        bad.forEach((k) => delete body[k]);
        o = await call();
      }
      if (o.status === 401 || o.status === 403) return res.json({ error: 'مفتاح Cloudflare غير صالح أو بلا صلاحية Workers AI' });
      if (o.status === 429 || o.code === 4006 || /daily|allocation|neurons|quota/i.test(o.msg)) {
        const daily = o.code === 4006 || /daily|allocation|neurons|quota/i.test(o.msg);
        cfBlock(daily);
        return res.json({ error: daily ? 'نفدت حصة Cloudflare اليومية (تتجدد 00:00 UTC)' : 'تجاوز حدّ الطلبات في الدقيقة، أعد المحاولة بعد دقيقة' });
      }
      const result = o.j?.result;
      if (o.status !== 200 || !result) return res.json({ error: `Cloudflare ${o.status}${o.msg ? ': ' + o.msg.slice(0, 100) : ''}` });
      cfAddAsr(dur);
      const x = extract(result);
      console.log(`[asr] words=${x.words.length} gran=${x.gran} keys=${Object.keys(result).join(',')}`);
      return res.json({ words: x.words, gran: x.gran, text: String(result.text || '').slice(0, 200) });
    } catch (e: any) {
      return res.json({ error: e?.name === 'TimeoutError' ? 'انتهت مهلة التفريغ' : 'تعذّر الاتصال بـ Cloudflare' });
    }
  });
}
