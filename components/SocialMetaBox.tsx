import React, { useRef, useState } from 'react';

/* عنوان + وصف + هاشتاغات للنشر: طلب مجاني واحد (Pollinations) لكل لغة، يُحفظ في الذاكرة لنفس النص واللغة */
type L = 'ar' | 'fr' | 'en';
interface Meta { title: string; description: string; tags: string }
interface Props { text: string; ar: boolean; isDarkMode: boolean; onToast?: (m: string) => void }

export const SocialMetaBox = ({ text, ar, isDarkMode, onToast }: Props) => {
  const [open, setOpen] = useState(false);
  const [lg, setLg] = useState<L>('ar');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [meta, setMeta] = useState<Meta | null>(null);
  const cache = useRef<Record<string, Meta>>({});
  const clean = (text || '').replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 2800);
  const key = lg + '|' + clean.length + '|' + clean.slice(0, 80) + clean.slice(-40);

  const gen = async () => {
    if (busy) return;
    if (cache.current[key]) { setMeta(cache.current[key]); setErr(''); return; }
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/social-meta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: clean, lang: lg }) });
      const ct = r.headers.get('content-type') || '';
      const d = ct.includes('json') ? await r.json().catch(() => null) : null;
      if (!d || !d.success) { setErr(String(d?.error || `HTTP ${r.status}`).slice(0, 120)); }
      else {
        const m: Meta = { title: d.data.title, description: d.data.description, tags: (d.data.hashtags as string[]).map((x) => '#' + x).join(' ') };
        cache.current[key] = m; setMeta(m);
      }
    } catch (e: any) { setErr(String(e?.message || e).slice(0, 100)); }
    setBusy(false);
  };
  const copy = async (s: string) => {
    try { await navigator.clipboard.writeText(s); onToast?.(ar ? 'تم النسخ ✓' : 'Copied ✓'); } catch { onToast?.(ar ? 'تعذّر النسخ' : 'Copy failed'); }
  };
  const box = isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';
  const fld = `w-full rounded-lg border px-2 py-1 text-[11px] leading-snug ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`;
  const btn = 'min-h-[32px] px-2 rounded-lg text-[10px] font-bold active:scale-95';
  return (
    <div className={`rounded-xl border p-1.5 space-y-1.5 ${box}`}>
      <button type="button" className="w-full min-h-[34px] text-[11px] font-extrabold flex items-center justify-between" onClick={() => setOpen(!open)}>
        <span>{ar ? '🏷 عنوان · وصف · هاشتاغات للنشر' : '🏷 Title · caption · hashtags'}</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1">
            {(['ar', 'fr', 'en'] as L[]).map((l) => (
              <button key={l} type="button" onClick={() => setLg(l)}
                className={`${btn} flex-1 border ${lg === l ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-500' : 'bg-slate-500/10 border-slate-400/30 opacity-80'}`}>
                {l === 'ar' ? 'عربي' : l === 'fr' ? 'فرنسي' : 'إنجليزي'}
              </button>
            ))}
            <button type="button" disabled={busy || clean.length < 10} onClick={gen} className={`${btn} flex-1 bg-indigo-600 text-white disabled:opacity-50`}>
              {busy ? (ar ? '... جارٍ' : '...') : (meta ? (ar ? '↻ إعادة' : '↻ Redo') : (ar ? '✨ توليد' : '✨ Make'))}
            </button>
          </div>
          {err && <div className="text-[10px] text-rose-400 leading-snug">{err}</div>}
          {meta && (
            <div className="space-y-1">
              <input className={fld} value={meta.title} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMeta({ ...meta, title: e.target.value })} />
              <textarea className={fld} rows={3} value={meta.description} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setMeta({ ...meta, description: e.target.value })} />
              <textarea className={fld} rows={2} value={meta.tags} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setMeta({ ...meta, tags: e.target.value })} />
              <div className="flex items-center gap-1">
                <button type="button" className={`${btn} flex-1 bg-blue-600 text-white`} onClick={() => copy(`${meta.title}\n${meta.description}\n${meta.tags}`)}>{ar ? 'نسخ الكل' : 'Copy all'}</button>
                <button type="button" className={`${btn} bg-slate-600/30`} onClick={() => copy(meta.title)}>{ar ? 'العنوان' : 'Title'}</button>
                <button type="button" className={`${btn} bg-slate-600/30`} onClick={() => copy(meta.tags)}>#</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
