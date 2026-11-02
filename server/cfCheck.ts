// HFD Studio - فحص مفتاحي Cloudflare خطوة بخطوة (لا يُرجع المفاتيح ولا يستهلك Gemini)
import type { Express, Request, Response } from 'express';
import { getKey } from './userKeys';

type Step = { step: string; ok: boolean; msg: string };
const API = 'https://api.cloudflare.com/client/v4';
const errText = (j: any) => String(j?.errors?.[0] ? `${j.errors[0].code}: ${j.errors[0].message}` : '').slice(0, 120);

async function cf(path: string, token: string, init?: RequestInit) {
  const r = await fetch(API + path, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000) });
  const j: any = await r.json().catch(() => null);
  return { status: r.status, j };
}

export function registerCfCheck(app: Express) {
  app.get('/api/cf-check', async (_req: Request, res: Response) => {
    const steps: Step[] = [];
    const done = () => res.json({ ok: steps.every((s) => s.ok), steps });
    try {
      const acct = getKey('cfaccount'), token = getKey('cftoken');
      steps.push({ step: 'وصول المفاتيح للسيرفر', ok: !!acct && !!token, msg: acct && token ? 'وصل المعرّف والرمز' : `${acct ? '' : 'Account ID مفقود. '}${token ? '' : 'API Token مفقود. '}أضفهما من نافذة المفاتيح ثم أعد الفحص` });
      if (!acct || !token) return done();
      const idOk = /^[0-9a-f]{32}$/i.test(acct);
      steps.push({ step: 'شكل Account ID', ok: idOk, msg: idOk ? '32 خانة سليمة' : `الطول ${acct.length} (المطلوب 32 حرفاً من 0-9 وa-f). انسخه من رابط لوحة Cloudflare بعد /accounts/` });
      const pre = (token.match(/^cf[a-z]{2}_/) || [''])[0];
      steps.push({ step: 'طول API Token', ok: token.length >= 30 && token.length <= 60, msg: `${token.length} حرفاً` + (pre ? `، يبدأ بـ ${pre} (${pre === 'cfut_' ? 'رمز مستخدم' : pre === 'cfat_' ? 'رمز حساب' : 'صيغة جديدة'})` : '، بلا بادئة cf…_') + (token.length >= 30 && token.length <= 60 ? '' : ' (غير معتاد: ربما نُسخ ناقصاً أو هو Global API Key)') });

      // رمز المستخدم يُفحص من /user، ورمز الحساب من /accounts/{id}: نجرّب الاثنين مهما كان نوع الخطأ
      const vu = await cf('/user/tokens/verify', token);
      const va = await cf(`/accounts/${acct}/tokens/verify`, token);
      const okU = vu.status === 200 && vu.j?.result?.status === 'active';
      const okA = va.status === 200 && va.j?.result?.status === 'active';
      const active = okU || okA;
      steps.push({
        step: 'صلاحية الرمز', ok: active,
        msg: active ? `الرمز فعّال (${okU ? 'رمز مستخدم' : 'رمز حساب'})`
          : `مرفوض: فحص المستخدم ${vu.status} ${errText(vu.j)} | فحص الحساب ${va.status} ${errText(va.j)} — الرمز غير صحيح أو ناقص أو محذوف أو منتهٍ`
      });

      const t = await cf(`/accounts/${acct}/ai/run/@cf/baai/bge-small-en-v1.5`, token, { method: 'POST', body: JSON.stringify({ text: 'hi' }) });
      const runOk = t.status === 200 && t.j?.success !== false;
      let why = '';
      if (!runOk) {
        if (t.status === 401 || t.status === 403) why = active ? 'الرمز صالح لكن بلا صلاحية Workers AI على هذا الحساب (أنشئه من قالب «Workers AI») أو أنه لحساب آخر' : 'الرمز مرفوض';
        else if (t.status === 404) why = 'Account ID غير موجود';
        else if (t.status === 429) why = /daily|allocation|neurons|quota/i.test(errText(t.j)) ? 'انتهت الحصة اليومية' : 'تجاوز حدّ الطلبات (انتظر دقيقة وأعد الفحص)';
        else why = 'HTTP ' + t.status;
      }
      steps.push({ step: 'تشغيل Workers AI', ok: runOk, msg: runOk ? 'يعمل (طلب صغير جداً)' : `${why} ${errText(t.j)}`.trim() });
      return done();
    } catch (e: any) {
      steps.push({ step: 'الاتصال بـ Cloudflare', ok: false, msg: String(e?.message || e).slice(0, 100) });
      return done();
    }
  });
}
