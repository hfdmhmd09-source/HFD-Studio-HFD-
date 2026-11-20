/* عند توليد الصوت بنص جديد: يُبلَّغ كل مسجِّل (هوك، مقدمة، ختام، نشر، نص الصور…) ليصفّر ما يخص النص القديم. سجل عام: أي مكوّن يسجّل دالته بـ onTextReset */
const KEY = 'hfd_gen_sig';
const fns = new Set<(text: string) => void>();
export const onTextReset = (fn: (text: string) => void): (() => void) => { fns.add(fn); return () => { fns.delete(fn); }; };
const sig = (t: string): string => {
  const s = (t || '').replace(/\s+/g, ' ').trim();
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return `${s.length}:${h}`;
};
/** يقارن بنص آخر توليد؛ إن اختلف يستدعي كل المسجِّلين ويعيد true. أول توليد (لا نص سابق) لا يصفّر شيئاً */
export function checkNewText(text: string): boolean {
  const n = sig(text);
  let o = '';
  try { o = localStorage.getItem(KEY) || ''; } catch { /* تجاهل */ }
  try { localStorage.setItem(KEY, n); } catch { /* تجاهل */ }
  if (!o || o === n) return false;
  fns.forEach((f) => { try { f(text); } catch { /* تجاهل */ } });
  return true;
}
