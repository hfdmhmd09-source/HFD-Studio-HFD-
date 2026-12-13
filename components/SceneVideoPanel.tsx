import React, { useEffect, useRef, useState } from 'react';
import { Fold } from './Fold';
import type { SceneItem } from '../services/sceneImageService';

/* فيديو داخل المشهد: من الهاتف أو من Pixabay (مجاني). يُقصّ/يُكرَّر تلقائياً ليناسب مدة المشهد. */
interface Props {
  lang: string;
  isDarkMode: boolean;
  scene: SceneItem;
  busy: boolean;
  onPhone: (file: File) => void | Promise<void>;
  onStock: (query: string) => void;
  onStart: (sec: number) => void;
  onRemove: () => void;
}

export const SceneVideoPanel = ({ lang, isDarkMode, scene, busy, onPhone, onStock, onStart, onRemove }: Props) => {
  const ar = lang === 'ar';
  const dk = isDarkMode;
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [q, setQ] = useState('');
  const [clip, setClip] = useState(0);
  const dur = Math.max(1, Math.round((scene.endSec ?? 0) - (scene.startSec ?? 0)));
  const url = scene.videoUrl || '';
  const start = Math.max(0, scene.videoStart || 0);

  useEffect(() => {
    setClip(0);
    if (!url) return;
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.muted = true;
    v.onloadedmetadata = () => { if (isFinite(v.duration)) setClip(v.duration); };
    v.src = url;
    return () => { v.removeAttribute('src'); try { v.load(); } catch {} };
  }, [url]);

  const box = dk ? 'bg-slate-950/60 border-slate-700' : 'bg-white border-slate-200';
  const btn = `h-8 min-w-[32px] px-1 rounded-lg border text-sm font-black active:scale-95 ${dk ? 'bg-slate-800 border-slate-600 text-slate-100' : 'bg-slate-100 border-slate-300 text-slate-800'}`;
  const big = `h-10 px-3 rounded-xl border text-xs font-extrabold active:scale-95 disabled:opacity-50 ${dk ? 'bg-slate-800 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-800'}`;
  const maxStart = clip > 1 ? Math.max(0, Math.floor(clip) - 1) : 0;
  const s1 = ar ? 'ث' : 's';
  const summary = url ? `${clip ? Math.round(clip) : '…'}${s1} → ${dur}${s1}` : (ar ? 'بلا فيديو' : 'none');
  const note = !url ? '' : clip <= 0 ? '' : clip >= dur + start
    ? (ar ? `المقطع أطول من المشهد: يُقصّ عند ${dur}${s1}.` : `Clip is longer: trimmed at ${dur}s.`)
    : (ar ? `المقطع أقصر من المشهد: يتكرر تلقائياً حتى ${dur}${s1}.` : `Clip is shorter: loops to fill ${dur}s.`);

  return (
    <Fold icon="🎬" isDarkMode={isDarkMode} title={ar ? 'فيديو المشهد' : 'Scene video'} summary={summary}>
      <div className="space-y-2 text-xs">
        <input ref={fileRef} type="file" accept="video/*" className="hidden" style={{ display: 'none' }}
          onChange={(e) => { const f = e.target.files?.[0]; const clear = () => { if (fileRef.current) fileRef.current.value = ''; }; if (f) Promise.resolve(onPhone(f)).finally(clear); else clear(); }} />
        <div className={`rounded-xl border p-2 space-y-2 ${box}`}>
          <div className="font-extrabold">{ar ? `مدة هذا المشهد: ${dur} ${s1}` : `This scene: ${dur}s`}</div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button type="button" disabled={busy} className={big} onClick={() => fileRef.current?.click()}>{ar ? '📱 من هاتفي' : '📱 From phone'}</button>
          </div>
          <div className="opacity-70 leading-snug">{ar ? 'فيديو الهاتف يبقى ما دامت الصفحة مفتوحة فقط (لا يُحفظ بعد إعادة التحميل).' : 'Phone video lasts only while the page is open.'}</div>
        </div>
        <div className={`rounded-xl border p-2 space-y-2 ${box}`}>
          <div className="font-extrabold">{ar ? 'مقطع مجاني (Pixabay)' : 'Free clip (Pixabay)'}</div>
          <input dir="auto" value={q} onChange={(e) => setQ(e.target.value)} maxLength={60}
            placeholder={ar ? 'كلمة بحث (الإنجليزية أدق) أو اتركها للاقتراح' : 'search word, or leave empty'}
            className={`w-full h-9 rounded-lg border px-2 text-xs ${dk ? 'bg-slate-900 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-800'}`} />
          <button type="button" disabled={busy} className={big} onClick={() => onStock(q.trim())}>{busy ? (ar ? '⏳ جارٍ الجلب…' : '⏳ Fetching…') : (url ? (ar ? '🔁 مقطع آخر' : '🔁 Another') : (ar ? '🔍 اجلب مقطعاً' : '🔍 Fetch a clip'))}</button>
          <div className="opacity-70 leading-snug">{ar ? 'مجاني بلا حصة ذكاء اصطناعي. ضغطة = بحث واحد وتنزيل مقطع.' : 'Free, no AI quota. One tap = one search + one download.'}</div>
        </div>
        {url && (
          <div className={`rounded-xl border p-2 space-y-2 ${box}`}>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold shrink-0">{ar ? 'تبدأ من الثانية' : 'Start at'}</span>
              <button type="button" className={btn} onClick={() => onStart(Math.max(0, start - 1))}>−</button>
              <span className="w-9 text-center font-black">{start}{s1}</span>
              <button type="button" className={btn} onClick={() => onStart(Math.min(maxStart, start + 1))}>+</button>
            </div>
            {note && <div className="opacity-70 leading-snug">{note}</div>}
            <button type="button" className={big} onClick={onRemove}>{ar ? '🗑 إزالة الفيديو (تبقى الصورة)' : '🗑 Remove video'}</button>
          </div>
        )}
      </div>
    </Fold>
  );
};
