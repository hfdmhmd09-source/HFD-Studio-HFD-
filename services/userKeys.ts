// HFD Studio - مفاتيح المستخدم (تُحفظ في متصفحه فقط وتُرسل مع طلبات /api/)
import { getAspectId, syncAspectCookie } from './aspects';
export type KeyDef = { id: 'gemini' | 'pollinations' | 'pixabay' | 'pexels' | 'supadata' | 'cfaccount' | 'cftoken' | 'azure' | 'gcloud' | 'eleven'; label: string; hdr: string; required: boolean; link: string; hint: string };
export const KEYS: KeyDef[] = [
  { id: 'gemini', label: 'Gemini', hdr: 'x-gemini-key', required: true, link: 'https://aistudio.google.com/apikey', hint: 'للترجمة والنصوص والصوت والمشاهد (مجاني)' },
  { id: 'pollinations', label: 'Pollinations', hdr: 'x-pollinations-key', required: false, link: 'https://enter.pollinations.ai', hint: 'اختياري: لتوليد الصور بسرعة أكبر' },
  { id: 'pixabay', label: 'Pixabay', hdr: 'x-pixabay-key', required: false, link: 'https://pixabay.com/api/docs/', hint: 'اختياري: صور وفيديو جاهز' },
  { id: 'supadata', label: 'Supadata', hdr: 'x-supadata-key', required: false, link: 'https://supadata.ai', hint: 'اختياري: لاستخراج نصوص يوتيوب' }
  ,{ id: 'cfaccount', label: 'Cloudflare Account ID', hdr: 'x-cf-account', required: false, link: 'https://dash.cloudflare.com/?to=/:account/workers/overview', hint: 'اختياري: معرّف الحساب لتوليد صور سريع ومجاني (10 آلاف Neuron يومياً)' },
  { id: 'cftoken', label: 'Cloudflare API Token', hdr: 'x-cf-token', required: false, link: 'https://dash.cloudflare.com/profile/api-tokens', hint: 'اختياري: رمز بصلاحية Workers AI (Read + Edit)' }
  ,{ id: 'azure', label: 'Azure Speech', hdr: 'x-azure-key', required: false, link: 'https://portal.azure.com/#create/Microsoft.CognitiveServicesSpeechServices', hint: 'اختياري: أصوات Edge الرسمية بلهجاتها (500 ألف حرف مجاناً شهرياً). الصيغة: المفتاح ثم نقطة ثم المنطقة، مثل 3f2a...9c.westeurope' }
  ,{ id: 'gcloud', label: 'Google Cloud TTS', hdr: 'x-gcloud-key', required: false, link: 'https://console.cloud.google.com/apis/library/texttospeech.googleapis.com', hint: 'اختياري: أصوات Chirp 3 HD عربية جيدة (مليون حرف مجاناً شهرياً) ويتطلب تفعيل الفوترة؛ ما زاد يُحاسَب' }
  ,{ id: 'eleven', label: 'ElevenLabs', hdr: 'x-eleven-key', required: false, link: 'https://elevenlabs.io/app/settings/api-keys', hint: 'اختياري (مدفوع غالباً): المجاني 10 آلاف حرف شهرياً بلا ترخيص تجاري وقد يُحجب من الخوادم السحابية' }
];
const P = 'hfd_key_';
export const KEY_RE = /^[\w.\-]{8,200}$/;
export const getUserKey = (id: string): string => { try { return localStorage.getItem(P + id) || ''; } catch { return ''; } };
export const setUserKey = (id: string, v: string) => {
  try { v ? localStorage.setItem(P + id, v.trim()) : localStorage.removeItem(P + id); } catch {}
  // نسخة في كوكي للخادم (احتياط): تُرسل تلقائياً مع طلبات نفس الموقع
  try {
    const sec = typeof location !== 'undefined' && location.protocol === 'https:' ? '; SameSite=None; Secure' : '; SameSite=Lax';
    document.cookie = `hfd_k_${id}=${v ? encodeURIComponent(v.trim()) : ''}; path=/api; max-age=${v ? 7776000 : 0}${sec}`;
    document.cookie = `hfd_k_${id}=; path=/; max-age=0${sec}`; // مسح النسخة القديمة (path=/) بالاسم والخصائص نفسها
  } catch {}
};
/** يعيد كتابة الكوكي من المحفوظ عند بدء التطبيق */
export const syncKeyCookies = () => { try { KEYS.forEach((k) => { const v = getUserKey(k.id); if (v) setUserKey(k.id, v); }); } catch {} };

let done = false;
export function installKeyFetch() {
  if (done || typeof window === 'undefined' || !window.fetch) return;
  done = true;
  syncKeyCookies();
  syncAspectCookie();
  const orig = window.fetch.bind(window);
  const wrapped = async (input: RequestInfo | URL, init?: RequestInit) => {
    let isApi = false;
    try {
      const u = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href);
      isApi = u.origin === location.origin && u.pathname.startsWith('/api/');
    } catch {}
    if (!isApi) return orig(input, init);
    const h = new Headers(init?.headers || (typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined));
    KEYS.forEach((k) => { const v = getUserKey(k.id); if (v) h.set(k.hdr, v); });
    h.set('x-aspect', getAspectId());
    const r = await orig(input, { ...init, headers: h });
    if (r.status === 401) {
      r.clone().json().then((j) => {
        if (j?.error === 'NEED_KEY') window.dispatchEvent(new CustomEvent('hfd-need-key', { detail: { need: j.need, invalid: !!j.invalid } }));
      }).catch(() => {});
    }
    return r;
  };
  // في بعض البيئات (مثل AI Studio) fetch للقراءة فقط: لا نكسر التطبيق، ونعتمد على الكوكي
  try { Object.defineProperty(window, 'fetch', { configurable: true, writable: true, value: wrapped }); } catch {}
}
