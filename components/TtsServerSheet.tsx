import React, { useEffect, useState } from 'react';
import { fetchT } from '../services/safeSignal';

const KEY = 'hfd_tts_server';
const KNOWN = ['auto', 'google', 'edge', 'cloudflare', 'azure'];
export const readTtsServer = (): string => { try { const v = localStorage.getItem(KEY) || 'auto'; return KNOWN.includes(v) ? v : 'auto'; } catch { return 'auto'; } };
export const saveTtsServer = (s: string) => { try { localStorage.setItem(KEY, s); } catch { /* ignore */ } };
export const SERVER_SHORT: Record<string, string> = { auto: 'تلقائي', polly: 'Polly', google: 'Google', edge: 'Edge', cloudflare: 'Cloudflare', azure: 'Azure' };

interface Srv { id: string; label: string; desc: string; group: 'free' | 'key'; needsKey: boolean; hasKey: boolean; dialects: boolean; pausedSec: number }
interface Props { open: boolean; onClose: () => void; server: string; setServer: (s: string) => void; ar: boolean; isDarkMode: boolean }

/** نافذة اختيار خادم الصوت المجاني: التلقائي أولاً، ثم بلا مفتاح، ثم بمفتاح */
export const TtsServerSheet = ({ open, onClose, server, setServer, ar, isDarkMode }: Props) => {
  const [list, setList] = useState<Srv[]>([]);
  const [err, setErr] = useState(false);
  const load = () => {
    setErr(false);
    fetchT('/api/tts-servers', {}, 20000).then((r) => r.json()).then((j) => { if (Array.isArray(j)) setList(j); else setErr(true); }).catch(() => setErr(true));
  };
  useEffect(() => { if (open) load(); }, [open]);
  if (!open) return null;

  const pick = (id: string) => { setServer(id); onClose(); };
  const card = (on: boolean, off: boolean) => `w-full text-start rounded-2xl border p-3 transition-all ${
    on ? 'border-indigo-500 bg-indigo-600/15 ring-2 ring-indigo-500/40'
      : isDarkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'
  } ${off ? 'opacity-70' : 'active:scale-[0.99]'}`;
  const head = (t: string) => <div className="text-[11px] font-extrabold opacity-60 pt-1">{t}</div>;

  const item = (s: Srv) => {
    const locked = s.needsKey && !s.hasKey;
    return (
      <div key={s.id} className={card(server === s.id, locked)}>
        <button type="button" disabled={locked} onClick={() => pick(s.id)} className="w-full text-start disabled:cursor-not-allowed">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-black">{s.label}{server === s.id ? ' ✓' : ''}</span>
            <span className="flex items-center gap-1 text-[10px] font-black">
              {s.dialects && <span className="px-1.5 py-0.5 rounded-md bg-emerald-600/20 text-emerald-500">{ar ? 'لهجات' : 'Dialects'}</span>}
              {s.pausedSec > 0 && <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-500">{ar ? `متوقف ${Math.ceil(s.pausedSec / 60)}د` : `paused ${Math.ceil(s.pausedSec / 60)}m`}</span>}
            </span>
          </div>
          <div className="text-[11px] opacity-70 mt-0.5 leading-snug">{s.desc}</div>
        </button>
        {locked && (
          <button type="button" onClick={() => { onClose(); window.dispatchEvent(new CustomEvent('hfd-open-keys')); }} className="mt-2 px-3 py-1.5 rounded-lg bg-amber-500 text-white text-[11px] font-black active:scale-95">
            {ar ? 'أضف المفتاح' : 'Add key'}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/60 p-2" onClick={onClose}>
      <div
        dir={ar ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md max-h-[85vh] overflow-y-auto rounded-3xl border p-3 space-y-2 ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
      >
        <div className="flex items-center justify-between">
          <div className="text-sm font-black">{ar ? 'خوادم الصوت المجانية' : 'Free voice servers'}</div>
          <button type="button" onClick={onClose} className="px-3 py-1 rounded-lg bg-slate-500/30 text-xs font-black">{ar ? 'إغلاق' : 'Close'}</button>
        </div>
        {err && <button type="button" onClick={load} className="w-full py-2 rounded-xl bg-amber-500 text-white text-xs font-black">{ar ? 'تعذّر تحميل القائمة — إعادة' : 'Could not load — retry'}</button>}

        <div className={card(server === 'auto', false)}>
          <button type="button" onClick={() => pick('auto')} className="w-full text-start">
            <div className="text-sm font-black">{ar ? 'تلقائي' : 'Auto'}{server === 'auto' ? ' ✓' : ''}</div>
            <div className="text-[11px] opacity-70 mt-0.5 leading-snug">{ar ? 'الافتراضي: يجرّب الأفضل المتاح ثم ينتقل للبديل تلقائياً.' : 'Default: tries the best available, then falls back.'}</div>
          </button>
        </div>

        {head(ar ? 'بلا مفتاح' : 'No key')}
        {list.filter((s) => s.group === 'free').map(item)}
        {list.some((s) => s.group === 'key') && head(ar ? 'بمفتاح (طبقة مجانية)' : 'With key (free tier)')}
        {list.filter((s) => s.group === 'key').map(item)}
        <div className="text-[10px] opacity-60 leading-snug pt-1">
          {ar ? 'عند اختيار خادم محدد لا ينتقل التطبيق إلى غيره؛ إن فشل يظهر الخطأ ويمكنك العودة إلى «تلقائي».' : 'A chosen server never silently switches; on failure you see the error and can go back to Auto.'}
        </div>
      </div>
    </div>
  );
};
