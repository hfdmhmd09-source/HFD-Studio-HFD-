import React from 'react';
import { ImageText, IMG_TEXT_DEFAULT, IMG_TEXT_COLORS, ImgTextPos, ImgTextSize } from '../services/imageText';

interface Props { value?: ImageText; onChange: (v: ImageText) => void; onApplyAll: (v: ImageText) => void; ar: boolean; isDarkMode: boolean }

export const ImageTextEditor = ({ value, onChange, onApplyAll, ar, isDarkMode }: Props) => {
  const v: ImageText = value || IMG_TEXT_DEFAULT;
  const set = (p: Partial<ImageText>) => onChange({ ...v, ...p });
  const on = (x: boolean) => (x ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-300' : 'bg-zinc-800 border-zinc-700 text-zinc-300');
  const chip = 'min-h-[30px] px-1 rounded-lg border text-[10px] font-bold active:scale-95 flex-1';
  const pos: [ImgTextPos, string][] = [['top', ar ? 'أعلى' : 'Top'], ['mid', ar ? 'وسط' : 'Mid'], ['bottom', ar ? 'أسفل' : 'Bottom']];
  const size: ImgTextSize[] = ['S', 'M', 'L'];
  return (
    <div className="space-y-1.5 p-1.5 rounded-xl bg-zinc-900 border border-zinc-800">
      <textarea
        rows={2}
        value={v.text}
        maxLength={140}
        placeholder={ar ? 'النص على صورة هذا المشهد (فارغ = بلا نص)' : 'Text on this scene image'}
        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => set({ text: e.target.value })}
        className={`w-full rounded-lg border px-2 py-1 text-[11px] leading-snug ${isDarkMode ? 'bg-zinc-950 border-zinc-700 text-zinc-100' : 'bg-white border-slate-300 text-slate-900'}`}
      />
      <div className="flex items-center gap-1">
        {pos.map(([k, l]) => <button key={k} type="button" className={`${chip} ${on(v.pos === k)}`} onClick={() => set({ pos: k })}>{l}</button>)}
        {size.map((k) => <button key={k} type="button" className={`${chip} ${on(v.size === k)}`} onClick={() => set({ size: k })}>{k === 'S' ? 'ص' : k === 'M' ? 'م' : 'ك'}</button>)}
      </div>
      <div className="flex items-center gap-1">
        {IMG_TEXT_COLORS.map((c) => (
          <button key={c} type="button" aria-label={c} onClick={() => set({ color: c })}
            className={`w-8 h-7 rounded-lg border-2 active:scale-90 ${v.color === c ? 'border-emerald-400' : 'border-zinc-700'}`} style={{ background: c }} />
        ))}
        <button type="button" className={`${chip} ${on(v.band)}`} onClick={() => set({ band: !v.band })}>{ar ? 'شريط' : 'Band'}</button>
      </div>
      <div className="flex items-center gap-1">
        <button type="button" className={`${chip} bg-indigo-600 border-indigo-500 text-white`} onClick={() => onApplyAll(v)}>{ar ? 'تطبيق على كل المشاهد' : 'Apply to all'}</button>
        <button type="button" className={`${chip} bg-zinc-800 border-zinc-700 text-zinc-200`} onClick={() => onChange({ ...v, text: '' })}>{ar ? 'مسح' : 'Clear'}</button>
      </div>
    </div>
  );
};
