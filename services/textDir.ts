// اتجاه صناديق الكتابة تلقائياً لكل التطبيق (كود واحد): عربي ⇒ يمين→يسار، لاتيني ⇒ يسار→يمين، الفارغ ⇒ اتجاه الواجهة.
// يعمل على كل textarea وinput نصي (حتى ما يُنشأ لاحقاً أو تُعبَّأ قيمته برمجياً). استثناءات: عنصر له dir من الكود، أو data-keepdir.
export type Dir = 'rtl' | 'ltr';
let uiDir: Dir = 'rtl';
let installed = false;
const FIELD = 'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="url"], input[type="email"]';

export const detectDir = (t: string): Dir | null => {
  const s = (t || '').slice(0, 300);
  const ar = (s.match(/\p{Script=Arabic}/gu) || []).length; // كل الحروف العربية (بلا أحرف تحكم مخفية)
  const lat = (s.match(/[A-Za-zÀ-ſ]/g) || []).length;
  if (!ar && !lat) return null;
  return ar >= lat ? 'rtl' : 'ltr';
};

const apply = (el: HTMLInputElement | HTMLTextAreaElement) => {
  if (el.dataset.keepdir) return;
  if (el.hasAttribute('dir') && !el.dataset.autodir) return; // اتجاه محدد من الكود
  const d: Dir = detectDir(el.value || '') || uiDir;
  if (el.getAttribute('dir') !== d) { el.setAttribute('dir', d); el.dataset.autodir = '1'; }
  const ta = getComputedStyle(el).textAlign;
  if (ta === 'left' || ta === 'right') el.style.textAlign = d === 'rtl' ? 'right' : 'left';
};

export const sweepTextDir = () => {
  try { document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(FIELD).forEach(apply); } catch {}
};
export const setUiDir = (d: Dir) => { uiDir = d; sweepTextDir(); };

export const installTextDir = () => {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  try {
    const onEv = (e: Event) => { const t = e.target as HTMLElement | null; if (t && t.matches && t.matches(FIELD)) apply(t as HTMLInputElement); };
    document.addEventListener('input', onEv, true);
    document.addEventListener('focusin', onEv, true);
    let raf = 0;
    const mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; sweepTextDir(); }); });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    setInterval(() => { if (!document.hidden) sweepTextDir(); }, 1500); // قيم تُعبَّأ برمجياً بلا حدث إدخال
    sweepTextDir();
  } catch {}
};
