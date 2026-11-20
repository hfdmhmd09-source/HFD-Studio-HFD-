// HFD Studio - مفتاح خاص لكل مستخدم (يُرسل في ترويسات الطلب ولا يُخزَّن على الخادم)
import { AsyncLocalStorage } from 'node:async_hooks';
import type { Request, Response, NextFunction } from 'express';
import { findAspect } from '../services/aspects';

export type KeyName = 'gemini' | 'pollinations' | 'pixabay' | 'pexels' | 'supadata' | 'cfaccount' | 'cftoken' | 'azure' | 'gcloud' | 'eleven';
const HDR: Record<KeyName, string> = { gemini: 'x-gemini-key', pollinations: 'x-pollinations-key', pixabay: 'x-pixabay-key', pexels: 'x-pexels-key', supadata: 'x-supadata-key', cfaccount: 'x-cf-account', cftoken: 'x-cf-token', azure: 'x-azure-key', gcloud: 'x-gcloud-key', eleven: 'x-eleven-key' };
const ENV: Record<KeyName, string[]> = { gemini: ['GEMINI_API_KEY', 'API_KEY'], pollinations: ['POLLINATIONS_API_KEY'], pixabay: ['PIXABAY_API_KEY'], pexels: ['PEXELS_API_KEY'], supadata: ['SUPADATA_API_KEY'], cfaccount: ['CF_ACCOUNT_ID'], cftoken: ['CF_API_TOKEN'], azure: ['AZURE_SPEECH_KEY'], gcloud: ['GOOGLE_TTS_KEY'], eleven: ['ELEVENLABS_API_KEY'] };
type Ctx = Partial<Record<KeyName | 'aspect', string>> & { sig?: AbortSignal };
const store = new AsyncLocalStorage<Ctx>();
const clean = (v: unknown) => (typeof v === 'string' && /^[\w.\-]{8,200}$/.test(v.trim()) ? v.trim() : '');

// يجب تركيبه بعد express.json/raw ليبقى السياق ثابتاً حتى نهاية المعالج
export function userKeys(req: Request, res: Response, next: NextFunction) {
  const k: Ctx = {};
  const ck = String(req.headers.cookie || '');
  (Object.keys(HDR) as KeyName[]).forEach((n) => {
    // الترويسة أولاً، ثم الكوكي (احتياط إن تعذّر تعديل fetch في المتصفح)
    const m = ck.match(new RegExp('(?:^|;\\s*)hfd_k_' + n + '=([^;]+)'));
    const v = clean(req.headers[HDR[n]]) || clean(m ? decodeURIComponent(m[1]) : '');
    if (v) k[n] = v;
  });
  // شكل الفيديو الحالي (ترويسة x-aspect ثم الكوكي)
  try {
    const am = ck.match(/(?:^|;\s*)hfd_aspect=([^;]+)/);
    const av = String(req.headers['x-aspect'] || (am ? decodeURIComponent(am[1]) : ''));
    if (/^\d{1,2}:\d{1,2}$/.test(av)) k.aspect = av;
  } catch {}
  // إشارة إلغاء: تُفعَّل إن قطع العميل الاتصال قبل اكتمال الرد (إيقاف/خروج) فتُلغى طلبات Gemini الجارية ولا تُطلق جديدة
  const ac = new AbortController();
  res.on('close', () => { if (!res.writableFinished) ac.abort(); });
  k.sig = ac.signal;
  store.run(k, next);
}
export const reqSignal = (): AbortSignal | undefined => store.getStore()?.sig;

// تعريف شكل الفيديو للطلب الجاري (الافتراضي 9:16)
export const reqAspect = () => findAspect(store.getStore()?.aspect);

// مفتاح المستخدم أولاً؛ مفاتيح صاحب التطبيق (Secrets) لا تُستعمل إلا إذا ضُبط ALLOW_OWNER_KEYS=1
export function getKey(n: KeyName): string {
  const u = store.getStore()?.[n];
  if (u) return u;
  if (process.env.ALLOW_OWNER_KEYS === '1') for (const e of ENV[n]) { const v = (process.env[e] || '').trim(); if (v) return v; }
  return '';
}

export function needKey(res: Response, need: KeyName = 'gemini', invalid = false) {
  return res.status(401).json({ error: 'NEED_KEY', need, invalid, message: invalid ? 'مفتاح Gemini غير صالح، أدخل مفتاحاً صحيحاً' : 'أضف مفتاح Gemini الخاص بك (مجاني) لاستخدام هذه الميزة' });
}

export function requireGemini(_req: Request, res: Response, next: NextFunction) {
  if (!getKey('gemini')) return needKey(res, 'gemini');
  next();
}
