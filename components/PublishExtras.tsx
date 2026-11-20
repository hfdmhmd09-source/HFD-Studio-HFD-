import { FieldBox } from './FieldBox';
import React, { useState } from 'react';
import { loadWm, saveWm, WmPref, WmPos, drawWatermark, WM_COLORS, WM_MOTIONS, WM_MAX, WM_FX, WM_FROM, WM_CUT } from '../services/watermark';
import { FONTS, SIZE_LABEL, EMOJIS, fontCss } from '../services/textStyle';
import { ChipGrid, Swatches, StyleSample } from './StyleControls';
import { composeSceneImage } from '../services/imageText';
import { parseSrtTimedEntries } from '../services/storyboardTimingService';
import { cachedTr, ensureSubTranslations } from '../services/subLangs';

/* إضافات النشر: علامة مائية (تُرسم في المعاينة والتصدير)، صورة غلاف، وملف SRT ثنائي اللغة. محلية؛ الترجمة غير المحفوظة فقط تُطلب (مجاناً أولاً) */
interface Props { ar: boolean; isDarkMode: boolean; part?: 'wm' | 'more'; onToast: (m: string) => void; srt: string; coverSrc: string; coverTitle: string }
type L2 = 'fr' | 'en';

const pad = (n: number, w = 2) => String(n).padStart(w, '0');
const tc = (sec: number) => {
  const ms = Math.max(0, Math.round(sec * 1000));
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor((ms % 3600000) / 60000))}:${pad(Math.floor((ms % 60000) / 1000))},${pad(ms % 1000, 3)}`;
};
/** SRT ثنائي: سطر الأصل ثم سطر الترجمة لكل قطعة بالتوقيت نفسه؛ ما لم يُترجَم يبقى الأصل وحده */
export const buildBilingualSrt = (srt: string, lang: string, tr: (t: string, l: string) => string): string => {
  const items = parseSrtTimedEntries(srt);
  return items.map((e, i) => {
    const t = tr(e.text, lang);
    return `${i + 1}\n${tc(e.start)} --> ${tc(Math.max(e.end, e.start + 0.2))}\n${e.text}${t ? '\n' + t : ''}`;
  }).join('\n\n') + '\n';
};

const saveBlob = (b: Blob, name: string) => {
  const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
};

export const PublishExtras = (p: Props) => {
  const open = true;
  const [wm, setWm] = useState<WmPref>(() => loadWm());
  const [wmStyle, setWmStyle] = useState(false);
  const [l2, setL2] = useState<L2>('fr');
  const [busy, setBusy] = useState('');
  const upd = (n: WmPref) => { setWm(n); saveWm(n); };
  const dark = p.isDarkMode;
  const sub = 'text-[11px] font-black opacity-80';
  const chip = (on: boolean) => `min-h-[32px] rounded-lg border text-[11px] font-bold active:scale-95 ${on ? 'bg-sky-600 border-sky-400 text-white' : dark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-300 text-slate-700'}`;

  const entries = open ? parseSrtTimedEntries(p.srt) : [];
  const missing = open ? Array.from(new Set(entries.map((e) => e.text.trim()).filter((t) => t.length >= 2 && !cachedTr(t, l2)))).length : 0;

  const cover = async () => {
    if (!p.coverSrc || busy) return;
    setBusy('cover');
    try {
      const b = await composeSceneImage(p.coverSrc, { text: p.coverTitle || '', pos: 'mid', size: 'L', color: '#ffffff', band: true });
      if (b) { saveBlob(b, `hfd_cover_${Date.now()}.jpg`); p.onToast(p.ar ? 'حُفظ الغلاف ✓' : 'Cover saved ✓'); }
      else p.onToast(p.ar ? 'تعذّر إنشاء الغلاف (الصورة من موقع خارجي؟)' : 'Cover failed');
    } catch { p.onToast(p.ar ? 'تعذّر إنشاء الغلاف' : 'Cover failed'); }
    setBusy('');
  };
  const bilingual = async () => {
    if (!entries.length || busy) return;
    setBusy('srt');
    try {
      const r = await ensureSubTranslations(entries.map((e) => e.text), [l2], true);
      const txt = buildBilingualSrt(p.srt, l2, cachedTr);
      saveBlob(new Blob(['' + txt], { type: 'text/plain;charset=utf-8' }), `hfd_bilingual_${l2}_${Date.now()}.srt`);
      p.onToast(r.failed ? (p.ar ? `حُفظ؛ تعذّرت ترجمة ${r.failed} سطراً فبقي أصلياً` : `Saved; ${r.failed} lines untranslated`) : (p.ar ? 'حُفظ ملف الترجمة الثنائي ✓' : 'Bilingual SRT saved ✓'));
    } catch { p.onToast(p.ar ? 'تعذّر إنشاء الملف' : 'Failed'); }
    setBusy('');
  };

  return (
    <div className={`rounded-2xl border p-1.5 space-y-1.5 ${dark ? 'bg-slate-950/70 border-sky-900/50' : 'bg-sky-50/60 border-sky-200'}`}>
      {open && (
        <div className="space-y-2">
          {p.part !== 'more' && (
          <div className="space-y-1">
            <div className={sub}>{p.ar ? '💧 علامة مائية على الفيديو' : '💧 Watermark'}</div>
            <div className="grid grid-cols-6 gap-1">
              <button type="button" onClick={() => upd({ ...wm, on: !wm.on })} className={`col-span-4 ${chip(wm.on)}`}>{wm.on ? (p.ar ? 'مفعّلة' : 'On') : (p.ar ? 'معطّلة' : 'Off')}</button>
              <FieldBox grid value={wm.text} ar={p.ar} isDarkMode={dark} onClear={() => upd({ ...wm, text: '' })}>
              <input type="text" value={wm.text} maxLength={WM_MAX} placeholder={p.ar ? 'اسم القناة' : 'Channel name'}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => upd({ ...wm, text: e.target.value })}
                className={`w-full min-w-0 min-h-[32px] rounded-lg border px-2 text-[11px] ${dark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`} />
              </FieldBox>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {([['tl', '↖'], ['tr', '↗'], ['bl', '↙'], ['br', '↘']] as [WmPos, string][]).map(([k, s]) => (
                <button key={k} type="button" onClick={() => upd({ ...wm, pos: k })} className={chip(wm.pos === k)}>{s}</button>
              ))}
              {[0.3, 0.6, 0.9].map((a) => (
                <button key={a} type="button" onClick={() => upd({ ...wm, alpha: a })} className={chip(Math.abs(wm.alpha - a) < 0.05)}>{Math.round(a * 100)}%</button>
              ))}
            </div>
            <div className={sub}>{p.ar ? '⏱ تبدأ من' : '⏱ Starts'}</div>
            <div className="grid grid-cols-5 gap-1">
              {WM_FROM.map(([k, l]) => (<button key={k} type="button" onClick={() => upd({ ...wm, from: k })} className={chip(wm.from === k)}>{p.ar ? l : k === 'start' ? 'Start' : k === 'hook' ? 'Hook' : l}</button>))}
            </div>
            <div className={sub}>{p.ar ? '🏁 تنتهي' : '🏁 Ends'}</div>
            <div className="grid grid-cols-3 gap-1">
              {WM_CUT.map((c) => (<button key={c} type="button" onClick={() => upd({ ...wm, cut: c })} className={chip(wm.cut === c)}>{c ? (p.ar ? `قبل النهاية ${c}ث` : `${c}s early`) : (p.ar ? 'حتى النهاية' : 'To end')}</button>))}
            </div>
            <div className="text-[10px] opacity-70">{p.ar ? 'تظهر في المعاينة والتصدير، لا في مشهد 0 ولا الختام (إلا إن اخترت «البداية»).' : 'Preview and export.'}</div>
            <button type="button" onClick={() => setWmStyle(!wmStyle)} className={`w-full flex items-center justify-between px-3 ${chip(wmStyle)}`}>
              <span>🎨 {p.ar ? 'تنسيق العلامة (خط · لون · حجم · حركة)' : 'Style'}</span><span>{wmStyle ? '▲' : '▼'}</span>
            </button>
            {wmStyle && (
              <div className="space-y-1.5">
                <StyleSample ar={p.ar} dark={dark} y0={wm.pos === 'tl' || wm.pos === 'tr' ? 0 : 860} dur={10} rest={1.2} deps={[wm]}
                  paint={(ctx, w, h, el) => drawWatermark(ctx, w, h, { ...wm, text: wm.text.trim() || (p.ar ? 'اسم القناة' : 'Channel name') }, el, true)} />
                <div className={sub}>{p.ar ? 'الخط' : 'Font'}</div>
                <ChipGrid dark={dark} value={wm.font} onPick={(id) => upd({ ...wm, font: id })} items={Object.entries(FONTS).map(([id, f]) => [id, f.ar] as [string, string])} fontOf={fontCss} />
                <div className={sub}>{p.ar ? 'اللون' : 'Color'}</div>
                <Swatches dark={dark} value={wm.color} onPick={(id) => upd({ ...wm, color: id })} items={Object.entries(WM_COLORS).map(([id, c]) => [id, c.fill, c.ar] as [string, string, string])} />
                <div className={sub}>{p.ar ? 'الحجم' : 'Size'}</div>
                <ChipGrid dark={dark} value={wm.size} onPick={(id) => upd({ ...wm, size: id })} items={Object.entries(SIZE_LABEL)} />
                <div className={sub}>{p.ar ? 'الحركة (التناوب: تظهر 6 ث وتختفي 4 ث)' : 'Motion'}</div>
                <ChipGrid dark={dark} value={wm.motion} onPick={(id) => upd({ ...wm, motion: id })} items={Object.entries(WM_MOTIONS).map(([id, m]) => [id, m.ar] as [string, string])} />
                <div className={sub}>{p.ar ? 'التأثير (بدل الحد الأسود السميك)' : 'Effect'}</div>
                <ChipGrid dark={dark} value={wm.fx} onPick={(id) => upd({ ...wm, fx: id })} items={Object.entries(WM_FX)} />
                <button type="button" onClick={() => upd({ ...wm, pill: !wm.pill })} className={`w-full ${chip(wm.pill)}`}>{wm.pill ? (p.ar ? '✓ خلفية كبسولة خلف النص' : '✓ Pill background') : (p.ar ? 'خلفية كبسولة خلف النص (مطفأة)' : 'Pill background (off)')}</button>
                <div className={sub}>{p.ar ? 'إيموجي (يُضاف للنص)' : 'Emoji (appended)'}</div>
                <div className="grid grid-cols-8 gap-1">
                  {EMOJIS.map((em) => (<button key={em} type="button" onClick={() => upd({ ...wm, text: (wm.text + (wm.text && !/\s$/.test(wm.text) ? ' ' : '') + em).slice(0, WM_MAX) })} className={`${chip(false)} text-sm`}>{em}</button>))}
                </div>
              </div>
            )}
          </div>)}
          {p.part !== 'wm' && (<>
          <div className="space-y-1">
            <div className={sub}>{p.ar ? '🖼 صورة الغلاف' : '🖼 Cover image'}</div>
            <button type="button" disabled={!p.coverSrc || !!busy} onClick={cover} className={`w-full ${chip(false)} disabled:opacity-40`}>
              {busy === 'cover' ? '⏳' : (p.ar ? '💾 حفظ الغلاف (أول مشهد + العنوان)' : '💾 Save cover')}
            </button>
            <div className="text-[10px] opacity-70 [overflow-wrap:anywhere]">{p.coverSrc ? `${p.ar ? 'العنوان' : 'Title'}: ${p.coverTitle || '—'}` : (p.ar ? 'لا مشاهد بعد' : 'No scenes yet')}</div>
          </div>
          <div className="space-y-1">
            <div className={sub}>{p.ar ? '🔤 ملف ترجمة ثنائي اللغة (SRT)' : '🔤 Bilingual SRT'}</div>
            <div className="grid grid-cols-3 gap-1">
              {(['fr', 'en'] as L2[]).map((l) => (<button key={l} type="button" onClick={() => setL2(l)} className={chip(l2 === l)}>{l === 'fr' ? (p.ar ? 'فرنسي' : 'French') : (p.ar ? 'إنجليزي' : 'English')}</button>))}
              <button type="button" disabled={!entries.length || !!busy} onClick={bilingual} className={`${chip(false)} disabled:opacity-40`}>{busy === 'srt' ? '⏳' : '💾'}</button>
            </div>
            <div className="text-[10px] opacity-70">{entries.length ? (p.ar ? `${entries.length} سطراً؛ غير مترجم محفوظاً: ${missing}${missing ? ' (يُترجم مجاناً أولاً بطلب واحد تقريباً)' : ''}` : `${entries.length} lines; untranslated: ${missing}`) : (p.ar ? 'ولّد الصوت أولاً' : 'Generate voice first')}</div>
          </div>
          </>)}
        </div>
      )}
    </div>
  );
};
