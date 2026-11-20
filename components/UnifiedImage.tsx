import React, { useRef, useState } from 'react';

export interface UniScene { imageUrl?: string; isFailed?: boolean; isLoading?: boolean }
export type UniMode = 'all' | 'missing' | 'selected';
interface Props {
  ar: boolean;
  isDarkMode: boolean;
  scenes: UniScene[];
  activeIndex: number;
  onApply: (dataUrl: string, mode: UniMode, sel: number[]) => void | Promise<void>;
  onToast: (m: string) => void;
}

/* تصغير الصورة إلى ≤1280px (JPEG) مرة واحدة؛ كل المشاهد تتشارك نفس النص فلا تتضاعف الذاكرة */
const shrink = (src: string): Promise<string> => new Promise((resolve, reject) => {
  const im = new Image();
  im.onload = () => {
    try {
      const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', 0.9));
    } catch (e) { reject(e); }
  };
  im.onerror = () => reject(new Error('img'));
  im.crossOrigin = 'anonymous';
  im.src = src;
});

/* صورة واحدة لكل المشاهد: من الجهاز أو من مشهد موجود؛ تُطبّق على الكل/الناقصة/المحددة. 0 طلبات API */
export const UnifiedImage = ({ ar, isDarkMode, scenes, activeIndex, onApply, onToast }: Props) => {
  const [open, setOpen] = useState(false);
  const [pic, setPic] = useState('');
  const [mode, setMode] = useState<UniMode>('all');
  const [sel, setSel] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const n = scenes.length;
  const missing = scenes.reduce((a: number, s: UniScene) => a + (!s.imageUrl || s.isFailed ? 1 : 0), 0);
  const chip = (x: boolean) => `min-h-[32px] px-1 rounded-lg border text-[10px] font-bold active:scale-95 ${x ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-300' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}`;

  const fromFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) { onToast(ar ? 'اختر ملف صورة' : 'Choose an image'); return; }
    if (f.size > 15 * 1024 * 1024) { onToast(ar ? 'الصورة أكبر من 15MB' : 'Image over 15MB'); return; }
    setBusy(true);
    try {
      const u: string = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result || '')); r.onerror = () => rej(new Error('read')); r.readAsDataURL(f); });
      setPic(await shrink(u));
    } catch { onToast(ar ? 'تعذّرت قراءة الصورة' : 'Could not read image'); }
    setBusy(false);
  };
  const fromScene = async () => {
    const u = scenes[activeIndex]?.imageUrl;
    if (!u) { onToast(ar ? 'المشهد الحالي بلا صورة' : 'Current scene has no image'); return; }
    setBusy(true);
    try { setPic(await shrink(u)); } catch { setPic(u); }
    setBusy(false);
  };
  const toggle = (i: number) => setSel((s: number[]) => (s.includes(i) ? s.filter((x: number) => x !== i) : [...s, i]));
  const targets = mode === 'all' ? n : mode === 'missing' ? missing : sel.length;
  const apply = async () => {
    if (!pic || !targets || busy) return;
    setBusy(true);
    try { await onApply(pic, mode, sel); } catch { onToast(ar ? 'تعذّر التطبيق' : 'Apply failed'); }
    setBusy(false);
  };

  return (
    <div className="w-full space-y-1.5" dir={ar ? 'rtl' : 'ltr'}>
      <button type="button" onClick={() => setOpen((o: boolean) => !o)}
        className="w-full min-h-[36px] rounded-xl bg-zinc-800/90 border border-sky-700/50 text-sky-300 text-[11px] font-black active:scale-95">
        {ar ? '🖼 صورة واحدة لكل المشاهد' : '🖼 One image for all scenes'} {open ? '▴' : '▾'}
      </button>
      {open && (
        <div className="space-y-1.5 p-1.5 rounded-xl bg-zinc-900 border border-zinc-800">
          <input ref={fileRef} type="file" accept="image/*" className="hidden" style={{ display: 'none' }} onChange={fromFile} />
          <div className="flex gap-1">
            <button type="button" disabled={busy} className={`${chip(false)} flex-1 min-w-0`} onClick={() => fileRef.current?.click()}>{ar ? '📁 من الجهاز' : '📁 Device'}</button>
            <button type="button" disabled={busy} className={`${chip(false)} flex-1 min-w-0`} onClick={fromScene}>{ar ? '🎯 المشهد الحالي' : '🎯 Current'}</button>
          </div>
          {pic && <img src={pic} alt="" className="w-full h-24 object-contain rounded-lg bg-black/40" />}
          <div className="flex gap-1">
            <button type="button" className={`${chip(mode === 'all')} flex-1 min-w-0`} onClick={() => setMode('all')}>{ar ? `الكل (${n})` : `All (${n})`}</button>
            <button type="button" className={`${chip(mode === 'missing')} flex-1 min-w-0`} onClick={() => setMode('missing')}>{ar ? `الناقصة (${missing})` : `Missing (${missing})`}</button>
            <button type="button" className={`${chip(mode === 'selected')} flex-1 min-w-0`} onClick={() => setMode('selected')}>{ar ? 'محددة' : 'Pick'}</button>
          </div>
          {mode === 'selected' && (
            <div className="flex flex-wrap gap-1">
              {scenes.map((_: UniScene, i: number) => (
                <button key={i} type="button" onClick={() => toggle(i)} className={`${chip(sel.includes(i))} w-9`}>{i + 1}</button>
              ))}
            </div>
          )}
          <button type="button" disabled={!pic || !targets || busy} onClick={apply}
            className={`w-full min-h-[38px] rounded-xl text-[11px] font-black text-white bg-indigo-600 disabled:opacity-40 active:scale-95 ${isDarkMode ? '' : ''}`}>
            {busy ? '⏳' : (ar ? `طبّق على ${targets} مشهد` : `Apply to ${targets}`)}
          </button>
          <div className="text-[10px] opacity-60 leading-snug">{ar ? 'النص والترجمة ونص الصورة لكل مشهد تبقى كما هي. تُحفظ نسخة أمان قبل التطبيق.' : 'Scene text and overlays stay. A safety snapshot is saved first.'}</div>
        </div>
      )}
    </div>
  );
};
