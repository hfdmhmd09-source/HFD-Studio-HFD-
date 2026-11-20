import React, { useState, useEffect } from 'react';
import { loadCta, saveCta, CtaPref, ctaLine, paintCta, CTA_THEMES, CTA_MOTIONS, CTA_MAX, CTA_POS, CTA_DURS, ctaY } from '../services/ctaCard';
import { FONTS, SIZE_LABEL, EMOJIS, fontCss, clipGlyph } from '../services/textStyle';
import { ChipGrid, Swatches, StyleSample } from './StyleControls';
import { FieldBox } from './FieldBox';

/* بطاقة الاشتراك (نص قابل للتعديل؛ الفارغ = افتراضي حسب اللغة) مع تنسيق (خط، لون، حجم، حركة، أيقونة) ومعاينة حيّة، وشريط التطبيق العلوي (مطفأ افتراضياً) */
interface Props { ar: boolean; isDarkMode: boolean }

export const CtaBox = ({ ar, isDarkMode }: Props) => {
  const [p, setP] = useState<CtaPref>(() => loadCta());
  const [open, setOpen] = useState(false);
  useEffect(() => { const f = () => setP(loadCta()); window.addEventListener('hfd-substyle', f); return () => window.removeEventListener('hfd-substyle', f); }, []);
  const upd = (n: CtaPref) => { setP(n); saveCta(n); };
  const dark = isDarkMode;
  const chip = (on: boolean) => `min-h-[32px] rounded-lg border text-[11px] font-bold active:scale-95 ${on ? 'bg-amber-500/20 border-amber-400/70 text-amber-500' : dark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-300 text-slate-700'}`;
  const sub = 'text-[10px] font-black opacity-70';
  const sample = p.text.trim() || ctaLine('');
  return (
    <div className={`rounded-2xl border p-1.5 space-y-1.5 ${dark ? 'bg-slate-950/70 border-amber-900/40' : 'bg-amber-50/60 border-amber-200'}`}>
      <div className="text-[11px] font-black opacity-80">{ar ? '🔔 بطاقة الاشتراك (بعد الهوك وقبل النهاية)' : '🔔 Subscribe card'}</div>
      <div className="grid grid-cols-6 gap-1">
        <button type="button" onClick={() => upd({ ...p, on: !p.on })} className={`col-span-4 ${chip(p.on)}`}>{p.on ? (ar ? 'مفعّلة' : 'On') : (ar ? 'معطّلة' : 'Off')}</button>
        <FieldBox grid value={p.text} ar={ar} isDarkMode={dark} onClear={() => upd({ ...p, text: '' })}>
        <input type="text" dir="auto" value={p.text} maxLength={CTA_MAX} disabled={!p.on}
          placeholder={ar ? 'فارغ = نص تلقائي حسب اللغة' : 'empty = auto text'}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => upd({ ...p, text: e.target.value })}
          className={`w-full min-w-0 min-h-[32px] rounded-lg border px-2 text-[11px] disabled:opacity-40 ${dark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`} />
        </FieldBox>
      </div>
      <div className="text-[10px] opacity-60 text-end">{p.text.length}/{CTA_MAX}{ar ? ' · النص الطويل يلتف على سطرين' : ''}</div>
      <div className={sub}>{ar ? '⏱ أول ظهور (بعد الهوك دائماً)' : '⏱ First show'}</div>
      <div className="grid grid-cols-4 gap-1">
        {([[0, ar ? 'تلقائي' : 'Auto'], [10, '10ث'], [15, '15ث'], [20, '20ث']] as [number, string][]).map(([v, l]) => (<button key={v} type="button" onClick={() => upd({ ...p, start: v })} className={chip(p.start === v)}>{l}</button>))}
      </div>
      <button type="button" onClick={() => setOpen(!open)} className={`w-full flex items-center justify-between px-3 ${chip(open)}`}>
        <span>🎨 {ar ? 'تنسيق البطاقة (خط · لون · حجم · حركة · أيقونة)' : 'Style'}</span><span>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="space-y-1.5">
          <StyleSample ar={ar} dark={dark} y0={Math.max(0, Math.round(1280 * ctaY(p) - 150))} dur={Math.min(p.dur, 8)} rest={1.6} deps={[p.font, p.theme, p.size, p.motion, p.icon, p.pos, p.dy, p.dur, p.shine, sample]}
            paint={(ctx, w, h, el) => paintCta(ctx, w, h, sample, el, Math.min(p.dur, 8), p, ctaY(p))} />
          <div className={sub}>{ar ? 'الخط' : 'Font'}</div>
          <ChipGrid dark={dark} value={p.font} onPick={(id) => upd({ ...p, font: id })} items={Object.entries(FONTS).map(([id, f]) => [id, f.ar] as [string, string])} fontOf={fontCss} />
          <div className={sub}>{ar ? 'اللون' : 'Color'}</div>
          <Swatches dark={dark} value={p.theme} onPick={(id) => upd({ ...p, theme: id })} items={Object.entries(CTA_THEMES).map(([id, t]) => [id, t.bg.startsWith('rgba(10') ? t.border : t.bg, t.ar] as [string, string, string])} />
          <div className={sub}>{ar ? 'الحجم' : 'Size'}</div>
          <ChipGrid dark={dark} value={p.size} onPick={(id) => upd({ ...p, size: id })} items={Object.entries(SIZE_LABEL)} />
          <div className={sub}>{ar ? 'الحركة' : 'Motion'}</div>
          <ChipGrid dark={dark} value={p.motion} onPick={(id) => upd({ ...p, motion: id })} items={Object.entries(CTA_MOTIONS).map(([id, m]) => [id, m.ar] as [string, string])} />
          <div className={sub}>{ar ? 'الموضع (يُحفظ لكل قالب ترجمة)' : 'Position (saved per subtitle style)'}</div>
          <ChipGrid dark={dark} value={p.pos} onPick={(id) => upd({ ...p, pos: id })} items={Object.entries(CTA_POS).map(([id, m]) => [id, m.ar] as [string, string])} />
          {p.pos !== 'auto' && (
            <div className="grid grid-cols-3 gap-1">
              <button type="button" onClick={() => upd({ ...p, dy: Math.max(-0.3, +((p.dy || 0) - 0.02).toFixed(2)) })} className={chip(false)}>{ar ? '▲ أعلى' : '▲ Up'}</button>
              <button type="button" onClick={() => upd({ ...p, dy: 0 })} className={chip(!p.dy)}>{Math.round((p.dy || 0) * 100)}% ↺</button>
              <button type="button" onClick={() => upd({ ...p, dy: Math.min(0.3, +((p.dy || 0) + 0.02).toFixed(2)) })} className={chip(false)}>{ar ? '▼ أسفل' : '▼ Down'}</button>
            </div>
          )}
          <div className={sub}>{ar ? 'مدة الظهور (ثوانٍ) وعدد المرات' : 'Duration (s) & times'}</div>
          <ChipGrid dark={dark} value={String(p.dur)} onPick={(id) => upd({ ...p, dur: Number(id) })} items={CTA_DURS.map((d) => [String(d), String(d)] as [string, string])} />
          <div className="grid grid-cols-3 gap-1">
            <button type="button" onClick={() => upd({ ...p, times: 1 })} className={chip(p.times === 1)}>{ar ? 'مرة واحدة' : 'Once'}</button>
            <button type="button" onClick={() => upd({ ...p, times: 2 })} className={chip(p.times !== 1)}>{ar ? 'مرتان (بداية ونهاية)' : 'Twice'}</button>
            <button type="button" onClick={() => upd({ ...p, shine: !p.shine })} className={chip(p.shine)}>{ar ? '✨ لمعة' : '✨ Shine'}</button>
          </div>
          <div className={sub}>{ar ? 'الأيقونة (إيموجي)' : 'Icon (emoji)'}</div>
          <div className="grid grid-cols-9 gap-1">
            {EMOJIS.map((e) => (<button key={e} type="button" onClick={() => upd({ ...p, icon: e })} className={`${chip(p.icon === e)} text-sm`}>{e}</button>))}
            <button type="button" aria-label={ar ? 'بلا أيقونة' : 'No icon'} onClick={() => upd({ ...p, icon: '' })} className={chip(!p.icon)}>✕</button>
          </div>
          <input type="text" value={p.icon} maxLength={8} placeholder={ar ? 'أو اكتب إيموجي آخر' : 'or type another emoji'}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => upd({ ...p, icon: clipGlyph(e.target.value) })}
            className={`w-full min-h-[32px] rounded-lg border px-2 text-[11px] ${dark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`} />
        </div>
      )}
      <button type="button" onClick={() => upd({ ...p, brand: !p.brand })} className={`w-full ${chip(p.brand)}`}>
        {p.brand ? (ar ? '✓ شريط «🎙 HFD Studio» أعلى الفيديو' : '✓ App badge on top') : (ar ? 'شريط «🎙 HFD Studio» أعلى الفيديو (مطفأ)' : 'App badge on top (off)')}
      </button>
    </div>
  );
};
