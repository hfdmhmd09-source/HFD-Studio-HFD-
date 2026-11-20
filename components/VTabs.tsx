import React, { useSyncExternalStore } from 'react';

/* تبويبات داخل بطاقة: لكل مجموعة (group) تبويب نشط مشترك ويُحفظ؛ كل اللوحات تبقى مركّبة وتُخفى فقط.
   المجموعة الافتراضية (بلا group) تحتفظ بمفتاحها القديم hfd_vtab وتبويبها الافتراضي 'look'. */
interface G { cur: string; key: string; ids: string[]; subs: Set<() => void> }
const groups: Record<string, G> = {};
const grp = (g: string): G => {
  if (!groups[g]) {
    const key = g ? 'hfd_vtab_' + g : 'hfd_vtab';
    let cur = g ? '' : 'look';
    try { cur = localStorage.getItem(key) || cur; } catch { /* تجاهل */ }
    groups[g] = { cur, key, ids: [], subs: new Set() };
  }
  return groups[g];
};
const active = (g: string): string => { const s = grp(g); return s.ids.length && !s.ids.includes(s.cur) ? s.ids[0] : s.cur; };
export const openVTab = (id: string, g = '') => {
  const s = grp(g);
  if (id === s.cur) return;
  s.cur = id;
  try { localStorage.setItem(s.key, id); } catch { /* تجاهل */ }
  s.subs.forEach((f) => f());
};
const useTab = (g: string): string => useSyncExternalStore(
  (f) => { const s = grp(g); s.subs.add(f); return () => { s.subs.delete(f); }; },
  () => active(g),
  () => active(g)
);

/* tabs: [المعرّف، العنوان، سطر ملخص صغير اختياري] */
export const VTabBar = ({ tabs, isDarkMode, group = '' }: { tabs: [string, string, string?][]; isDarkMode: boolean; group?: string }) => {
  grp(group).ids = tabs.map((t) => t[0]);
  const a = useTab(group);
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
      {tabs.map(([id, label, sub]) => (
        <button key={id} type="button" aria-pressed={a === id} onClick={() => openVTab(id, group)}
          className={`${sub ? 'min-h-[44px]' : 'min-h-[34px]'} rounded-lg border px-1 flex flex-col items-center justify-center leading-tight active:scale-95 ${a === id
            ? 'bg-sky-600 border-sky-400 text-white'
            : (isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-300 text-slate-700')}`}>
          <span className={`w-full text-center text-[11px] font-black ${label.includes('\n') ? 'whitespace-pre-line leading-tight py-0.5' : 'truncate'}`}>{label}</span>
          {sub ? <span dir="auto" className="w-full text-center text-[9px] font-bold opacity-75 truncate">{sub}</span> : null}
        </button>
      ))}
    </div>
  );
};

export const VPane = ({ id, className, group = '', children }: { id: string; className?: string; group?: string; children?: React.ReactNode }) => {
  const a = useTab(group);
  return <div className={a === id ? (className || '') : 'hidden'}>{children}</div>;
};
