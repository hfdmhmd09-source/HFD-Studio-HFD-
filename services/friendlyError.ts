// services/friendlyError.ts — يحوّل رسائل الأخطاء التقنية إلى عبارات بسيطة. مصدر جديد = سطر واحد في RULES.
type L = { ar: string; fr: string; en: string };
const RULES: { re: RegExp; t: L }[] = [
  { re: /failed to fetch|networkerror|load failed|network request failed|err_internet|offline/i,
    t: { ar: 'لا يوجد اتصال بالإنترنت أو انقطع. تأكد من الشبكة ثم أعد المحاولة.', fr: 'Pas de connexion Internet. Vérifiez le réseau puis réessayez.', en: 'No internet connection. Check your network and try again.' } },
  { re: /\b429\b|resource_exhausted|quota|rate.?limit|too many requests/i,
    t: { ar: 'تجاوزتَ حصة هذا الخادم مؤقتاً. انتظر دقيقة أو جرّب خادماً آخر.', fr: 'Quota du serveur dépassé. Attendez une minute ou changez de serveur.', en: 'Server quota exceeded for now. Wait a minute or try another server.' } },
  { re: /\b40[13]\b|unauthorized|forbidden|api.?key|permission_denied|invalid.{0,20}key/i,
    t: { ar: 'المفتاح مرفوض أو غير صالح. راجع مفتاح هذا الخادم في «المفاتيح».', fr: 'Clé refusée ou invalide. Vérifiez la clé de ce serveur dans « Clés ».', en: 'Key rejected or invalid. Check this server\'s key in Keys.' } },
  { re: /\b50[234]\b|unavailable|overloaded|busy|timeout|timed out/i,
    t: { ar: 'الخادم مشغول أو بطيء الآن. أعد المحاولة بعد قليل.', fr: 'Serveur occupé ou lent. Réessayez dans un instant.', en: 'Server is busy or slow. Try again shortly.' } },
  { re: /\b500\b|internal/i,
    t: { ar: 'عطل مؤقت عند الخادم. أعد المحاولة.', fr: 'Panne temporaire du serveur. Réessayez.', en: 'Temporary server error. Try again.' } },
  { re: /unexpected token|json|<!doctype|<html/i,
    t: { ar: 'ردّ الخادم غير مفهوم (غالباً عطل مؤقت). أعد المحاولة.', fr: 'Réponse du serveur illisible (panne temporaire). Réessayez.', en: 'Unreadable server reply (likely temporary). Try again.' } },
];
const FALLBACK: L = { ar: 'تعذّر إكمال العملية. أعد المحاولة، وإن تكرر جرّب خادماً آخر.', fr: 'Opération impossible. Réessayez, ou changez de serveur.', en: 'Could not complete. Try again, or use another server.' };

/** رسالة بسيطة للمستخدم؛ الرسائل العربية الجاهزة التي لا تحمل رمز خطأ تقني تمرّ كما هي. */
export function friendlyError(raw: unknown, lang: string): string {
  const msg = String((raw as any)?.message ?? raw ?? '');
  const k: keyof L = lang === 'ar' ? 'ar' : lang === 'fr' ? 'fr' : 'en';
  const hit = RULES.find((r) => r.re.test(msg));
  if (hit) return hit.t[k];
  if (/[\u0600-\u06FF]/.test(msg)) return msg;
  return FALLBACK[k];
}
