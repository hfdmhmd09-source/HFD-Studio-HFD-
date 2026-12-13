import React, { useState } from 'react';

/* قوالبي: حفظ إعدادات الإنتاج باسم وتطبيقها بضغطة. عام: يعمل على سجل حقول {مفتاح، قراءة، كتابة} يمرّره التطبيق (لا النص ولا الصور ولا المفاتيح) */
export interface TplField { k: string; get: () => any; set: (v: any) => void }
interface Tpl { name: string; at: number; data: Record<string, any> }
interface Props { fields: TplField[]; ar: boolean; isDarkMode: boolean; onToast?: (m: string) => void; onApply?: () => void }

const KEY = 'hfd_templates_v1';
const MAX = 20;
const load = (): Tpl[] => {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(a) ? a.filter((x: any) => x && typeof x.name === 'string' && x.data && typeof x.data === 'object') : [];
  } catch { return []; }
};
const store = (l: Tpl[]) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {} };

export const TemplatesBar = ({ fields, ar, isDarkMode, onToast, onApply }: Props) => {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<Tpl[]>(load);
  const [name, setName] = useState('');
  const [del, setDel] = useState('');

  const save = () => {
    const n = name.trim().slice(0, 30);
    if (!n) { onToast?.(ar ? 'اكتب اسماً للقالب أولاً' : 'Type a name first'); return; }
    const data: Record<string, any> = {};
    fields.forEach((f) => { try { data[f.k] = f.get(); } catch {} });
    const next = [{ name: n, at: Date.now(), data }, ...list.filter((t: Tpl) => t.name !== n)].slice(0, MAX);
    setList(next); store(next); setName('');
    onToast?.(ar ? `تم حفظ القالب «${n}» ✓` : `Template "${n}" saved ✓`);
  };
  const apply = (t: Tpl) => {
    let ok = 0;
    onApply?.();
    fields.forEach((f) => {
      if (!(f.k in t.data)) return;
      const v = t.data[f.k];
      let cur: any;
      try { cur = f.get(); } catch { return; }
      if (typeof v !== typeof cur || Array.isArray(v) !== Array.isArray(cur)) return;
      try { f.set(v); ok++; } catch {}
    });
    onToast?.(ar ? `طُبّق «${t.name}» (${ok} إعداداً) ✓` : `Applied "${t.name}" (${ok}) ✓`);
  };
  const remove = (n: string) => {
    if (del !== n) { setDel(n); window.setTimeout(() => setDel(''), 3000); return; }
    const next = list.filter((t: Tpl) => t.name !== n);
    setList(next); store(next); setDel('');
  };

  const box = isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';
  const fld = `flex-1 min-w-0 rounded-lg border px-2 py-1 text-[11px] ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`;
  const btn = 'min-h-[32px] px-2 rounded-lg text-[10px] font-bold active:scale-95';
  return (
    <div className={`rounded-xl border p-1.5 space-y-1.5 ${box}`}>
      <button type="button" className="w-full min-h-[34px] text-[11px] font-extrabold flex items-center justify-between" onClick={() => setOpen(!open)}>
        <span>{ar ? `📋 قوالبي (${list.length})` : `📋 My templates (${list.length})`}</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1">
            <input className={fld} value={name} maxLength={30} placeholder={ar ? 'اسم القالب (مثل: تيك توك ديني)' : 'Template name'}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)} />
            <button type="button" className={`${btn} bg-emerald-600 text-white`} onClick={save}>{ar ? 'حفظ الحالي' : 'Save'}</button>
          </div>
          {list.length === 0 && <div className="text-[10px] opacity-70 leading-snug">{ar ? 'يحفظ الصوت والموسيقى والمؤثرات وتحسينات الصوت وإعدادات الفيديو والترجمة. لا يحفظ النص ولا الصور.' : 'Saves voice, music, effects and video settings only.'}</div>}
          {list.map((t: Tpl) => (
            <div key={t.name} className="flex items-center gap-1">
              <span className="flex-1 min-w-0 text-[11px] font-bold truncate">{t.name}</span>
              <button type="button" className={`${btn} bg-indigo-600 text-white`} onClick={() => apply(t)}>{ar ? 'تطبيق' : 'Apply'}</button>
              <button type="button" aria-label="delete" className={`${btn} ${del === t.name ? 'bg-red-600 text-white' : 'bg-slate-600/30'}`} onClick={() => remove(t.name)}>{del === t.name ? (ar ? 'تأكيد؟' : 'Sure?') : '🗑'}</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
