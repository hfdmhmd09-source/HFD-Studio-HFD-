import React, { useState, useEffect } from 'react';
import { KEYS, KEY_RE, getUserKey, setUserKey } from '../services/userKeys';

/** زر المفاتيح في الشريط العلوي */
export const KeysButton: React.FC<{ isDarkMode: boolean }> = ({ isDarkMode }) => {
  const [has, setHas] = useState(true);
  useEffect(() => {
    const f = () => setHas(!!getUserKey('gemini'));
    f();
    window.addEventListener('hfd-keys-changed', f);
    return () => window.removeEventListener('hfd-keys-changed', f);
  }, []);
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event('hfd-open-keys'))} aria-label="مفاتيحي" title="مفاتيحي"
      className={`p-1.5 sm:px-2 rounded-xl text-xs font-bold border transition-all active:scale-95 flex items-center gap-1 shrink-0 relative ${isDarkMode ? 'bg-slate-800 hover:bg-slate-750 text-slate-200 border-slate-700' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'}`}>
      <span className="text-sm leading-none">🔑</span>
      {!has && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500" />}
    </button>
  );
};

export const KeysModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [why, setWhy] = useState('');
  const [vals, setVals] = useState<Record<string, string>>({});
  const [err, setErr] = useState('');
  const [hasG, setHasG] = useState(true);

  const load = () => {
    const v: Record<string, string> = {};
    KEYS.forEach((k) => { v[k.id] = getUserKey(k.id); });
    setVals(v); setHasG(!!v.gemini);
  };
  useEffect(() => {
    load();
    // أول زيارة بلا مفتاح: رسالة ترحيب مرة واحدة
    try {
      if (!getUserKey('gemini') && !localStorage.getItem('hfd_keys_intro')) {
        localStorage.setItem('hfd_keys_intro', '1');
        setWhy('مرحباً بك في HFD Studio. التطبيق لا يعمل من دون مفاتيح، وعليك إضافة مفتاحك بنفسه: مفتاح Gemini المجاني مطلوب كحدٍّ أدنى. الشرح الكامل في زر ❓ ← حول التطبيق.');
        setOpen(true);
      }
    } catch {}
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail || {};
      load(); setErr('');
      setWhy(d.invalid ? 'مفتاح Gemini المحفوظ غير صالح. أدخل مفتاحاً صحيحاً.' : 'هذه الميزة تحتاج مفتاح Gemini الخاص بك. إنشاؤه مجاني ويستغرق دقيقة.');
      setOpen(true);
    };
    const openNow = () => { load(); setWhy(''); setErr(''); setOpen(true); };
    window.addEventListener('hfd-need-key', on);
    window.addEventListener('hfd-open-keys', openNow);
    return () => { window.removeEventListener('hfd-need-key', on); window.removeEventListener('hfd-open-keys', openNow); };
  }, []);

  const save = () => {
    for (const k of KEYS) {
      const v = (vals[k.id] || '').trim();
      if (v && !KEY_RE.test(v)) { setErr(`مفتاح ${k.label} يحوي رموزاً غير صالحة (لا مسافات)`); return; }
    }
    KEYS.forEach((k) => setUserKey(k.id, (vals[k.id] || '').trim()));
    setHasG(!!(vals.gemini || '').trim()); setErr(''); setOpen(false); setWhy('');
    try { window.dispatchEvent(new Event('hfd-keys-changed')); } catch {}
  };

  const field = 'w-full min-w-0 rounded-xl border border-slate-600 bg-slate-950 text-slate-100 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500';
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-[400] bg-black/70 flex items-end sm:items-center justify-center sm:p-4" dir="rtl">
          <div className="w-full sm:max-w-lg max-h-[94vh] overflow-y-auto overflow-x-hidden rounded-t-3xl sm:rounded-3xl border border-slate-700 bg-slate-900 text-slate-100 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-base font-black">🔑 مفاتيحي</div>
              <button type="button" onClick={() => setOpen(false)} className="w-10 h-10 rounded-full hover:bg-slate-700" aria-label="إغلاق">✕</button>
            </div>
            {why && <div className="rounded-xl bg-amber-500/15 text-amber-400 text-sm font-bold p-3">{why}</div>}
            <div className="text-xs text-slate-400 leading-relaxed">لكل مستخدم مفتاحه الخاص حتى لا تُستهلك حصة صاحب التطبيق. يُحفظ المفتاح في متصفحك فقط، ويُرسل مع طلباتك إلى خادم التطبيق لتنفيذها ولا يُخزَّن عليه.</div>
            <div className="text-[11px] text-slate-400 leading-relaxed">للحصول على مفتاح Gemini: اضغط «احصل عليه» ← سجّل بحساب Google ← أنشئ مفتاحاً مجانياً ← انسخه والصقه هنا ← حفظ. الشرح الكامل في زر ❓ ← حول التطبيق.</div>
            {KEYS.map((k) => (
              <div key={k.id} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{k.label} {k.required ? <span className="text-red-400 text-xs">(مطلوب)</span> : <span className="text-slate-500 text-xs">(اختياري)</span>} {vals[k.id] ? '✅' : ''}</span>
                  <a href={k.link} target="_blank" rel="noreferrer" className="text-xs text-indigo-400 underline shrink-0">احصل عليه</a>
                </div>
                <input type="password" autoComplete="off" spellCheck={false} dir="ltr" value={vals[k.id] || ''} onChange={(e) => setVals((o) => ({ ...o, [k.id]: e.target.value }))} placeholder={k.hint} className={field} />
              </div>
            ))}
            {err && <div className="text-xs font-bold text-red-400">{err}</div>}
            <button type="button" onClick={save} className="w-full min-h-[48px] rounded-xl bg-indigo-600 text-white font-bold">حفظ</button>
          </div>
        </div>
      )}
    </>
  );
};
