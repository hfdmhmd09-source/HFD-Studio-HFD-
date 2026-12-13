import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onTextReset } from '../services/textReset';
import { fetchT } from '../services/safeSignal';
import { FieldBox } from './FieldBox';
import { VTabBar, VPane } from './VTabs';
import { HookPref, HOOK_SECS, HOOK_PRE, HOOK_ANIMS, HOOK_LOOKS, saveHook, localQuotes } from '../services/hook';
import { HookImg, listHookImgs, addHookImg, removeHookImg, ensureHookImage } from '../services/hookImage';
import { getHookVoice } from '../services/hookVoice';

interface Props { ar: boolean; isDarkMode: boolean; text: string; hook: HookPref; onChange: (h: HookPref) => void; sceneImgs?: string[] }

/* هوك الفيديو بأربعة تبويبات صغيرة (قسم واحد ظاهر): ✍️ النص · ⏱ التوقيت (مكان الظهور والمدة والصوت) · 🖼 الصورة · 🎨 الشكل. */
export const HookBox = ({ ar, isDarkMode, text, hook, onChange, sceneImgs }: Props) => {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [srv, setSrv] = useState<{ mode: string; list: string[] } | null>(null);
  const [recent, setRecent] = useState<HookImg[]>([]);
  const [showScenes, setShowScenes] = useState(false);
  const [imgErr, setImgErr] = useState('');
  const [vBusy, setVBusy] = useState(false);
  const [vMsg, setVMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => onTextReset(() => setSrv(null)), []);
  useEffect(() => {
    let on = true;
    listHookImgs().then((l: HookImg[]) => { if (on) setRecent(l); }).catch(() => {});
    ensureHookImage(hook.img).catch(() => {});
    return () => { on = false; };
  }, [hook.img]);
  const clean = (text || '').replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 2800);
  const commit = (h: HookPref) => {
    let n = h;
    try { // تفعيل صوت الهوك مع «الهوك أولاً» والعنوان هو الاقتباس التلقائي الأول (= أول جملة): نستبدله حتى لا يتكرر
      const was = hook.voice && hook.place === 'pre', now = h.voice && h.place === 'pre';
      if (now && !was && h.mode === 'quote' && h.title) {
        const nz = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
        const auto = localQuotes(clean)[0], alt = localQuotes(clean, 1, 14, true)[0];
        if (auto && alt && nz(h.title) === nz(auto) && nz(clean).startsWith(nz(auto))) n = { ...h, title: alt };
      }
    } catch { /* ignore */ }
    onChange(n); saveHook(n);
  };
  const local = useMemo(() => (hook.on && hook.mode === 'quote' ? localQuotes(clean, 3, 14, hook.voice && hook.place === 'pre') : []), [hook.on, hook.mode, hook.voice, hook.place, clean]);
  const suggest = async () => {
    if (busy || clean.length < 10) return;
    setBusy(true); setErr('');
    try {
      const r = await fetchT('/api/hook-suggest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: clean, mode: hook.mode }) }, 60000);
      const ct = r.headers.get('content-type') || '';
      const d = ct.includes('json') ? await r.json().catch(() => null) : null;
      if (!d || !d.success) setErr(String(d?.error || `HTTP ${r.status}`).slice(0, 120));
      else setSrv({ mode: hook.mode, list: d.data.hooks as string[] });
    } catch (e: any) { setErr(String(e?.message || e).slice(0, 100)); }
    setBusy(false);
  };
  const chooseImg = async (src: string | Blob) => {
    setImgErr('');
    try { const id = await addHookImg(src); await ensureHookImage(id); commit({ ...hook, img: id }); setShowScenes(false); }
    catch { setImgErr(ar ? 'تعذّر استخدام هذه الصورة (قد تكون من موقع خارجي)؛ جرّب «من جهازي».' : 'Could not use this image (maybe external); try Device.'); }
  };
  const testVoice = async () => {
    if (vBusy || !hook.title.trim()) return;
    setVBusy(true); setVMsg('');
    try {
      const hv = await getHookVoice(hook.title, hook.eng);
      const a = new Audio(hv.url); a.playbackRate = hv.rate; a.play().catch(() => {});
      const freeUrl = () => { try { URL.revokeObjectURL(hv.url); } catch {} };
      a.onended = freeUrl; a.onerror = freeUrl;
      const who = hv.engine === 'gemini' ? 'Gemini' : (ar ? 'مجاني' : 'free');
      setVMsg(`✓ ${(hv.dur / hv.rate).toFixed(1)}${ar ? ' ث' : 's'} · ${who} · ${hv.cached ? (ar ? 'من الذاكرة، بلا طلب' : 'cached') : (ar ? 'طلب واحد' : '1 request')}`);
    } catch (e: any) { setVMsg(String(e?.message || e).slice(0, 140)); }
    setVBusy(false);
  };
  const smart = srv && srv.mode === hook.mode ? srv.list : [];
  const inp = `w-full min-w-0 min-h-[34px] rounded-lg border px-2 py-1 text-[11px] ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`;
  const chip = (on: boolean) => `min-h-[34px] rounded-lg border text-[11px] font-bold active:scale-95 ${on ? 'bg-amber-500/25 border-amber-400/70 text-amber-300' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}`;
  const card = (on: boolean) => `min-h-[50px] rounded-lg border p-1.5 text-start active:scale-95 ${on ? 'bg-amber-500/25 border-amber-400/70 text-amber-200' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}`;
  const note = 'text-[10px] opacity-60 leading-snug px-1';
  const pick = (o: string) => (
    <button key={o} type="button" dir="auto" onClick={() => commit({ ...hook, title: o })}
      className="w-full text-start min-h-[32px] px-2 py-1 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-100 text-[11px] leading-snug active:scale-95">{o}</button>
  );
  const pre = hook.place === 'pre';
  const s = ar ? 'ث' : 's';
  const summary = `${pre ? `${ar ? 'مشهد 0' : 'Scene 0'} · ${hook.pre}${s}${hook.voice ? (ar ? ' · بصوت' : ' · voiced') : ''}` : `${ar ? 'داخل الفيديو' : 'Inside'} · ${hook.sec}${s}`} · ${hook.img ? (ar ? 'بصورة' : 'image') : (ar ? 'بلا صورة' : 'no image')}`;
  const engNote = hook.eng === 'gemini' ? (ar ? 'طلب Gemini واحد لكل نص جديد من حصتك، ثم يُحفظ.' : '1 Gemini request per new text, then cached.')
    : hook.eng === 'free' ? (ar ? 'خادم مجاني بلا حصة (طلب لكل نص جديد ثم يُحفظ).' : 'Free server, no quota.')
    : (ar ? 'بصوت آخر توليد ومحركه (مجاني أو Gemini)، طلب لكل نص جديد ثم يُحفظ.' : 'Same voice & engine as your last audio.');
  return (
    <div className="w-full space-y-1.5 p-2 rounded-xl bg-zinc-900 border border-zinc-800" dir={ar ? 'rtl' : 'ltr'}>
      <button type="button" onClick={() => commit({ ...hook, on: !hook.on })}
        className={`w-full min-h-[38px] rounded-lg border text-[12px] font-black active:scale-95 ${hook.on ? 'bg-amber-500/25 border-amber-400/70 text-amber-300' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}`}>
        {hook.on ? (ar ? '🪝 الهوك مفعّل' : '🪝 Hook on') : (ar ? '🪝 الهوك معطّل (اضغط للتفعيل)' : '🪝 Hook off (tap to enable)')}
      </button>
      {hook.on && (
        <>
          <div className="text-[10px] text-amber-300/90 px-1 text-center">{summary}</div>
          <VTabBar group="hook" isDarkMode={isDarkMode} tabs={[['t', ar ? '✍️\nالنص' : '✍️\nText'], ['w', ar ? '⏱\nالتوقيت' : '⏱\nTiming'], ['i', ar ? '🖼\nالصورة' : '🖼\nImage'], ['s', ar ? '🎨\nالشكل' : '🎨\nStyle']]} />

          <VPane group="hook" id="t" className="space-y-1.5">
            <FieldBox inline value={hook.title} ar={ar} isDarkMode={isDarkMode} onClear={() => commit({ ...hook, title: '' })}>
              <input type="text" dir="auto" value={hook.title} maxLength={120}
                placeholder={ar ? 'اقتباس من النص أو اكتب هوكك' : 'Quote from the text or type your hook'}
                onPaste={(e: React.ClipboardEvent<HTMLInputElement>) => { const t = e.clipboardData.getData('text').replace(/\s+/g, ' ').trim(); if (t) { e.preventDefault(); commit({ ...hook, title: t.slice(0, 120) }); } }}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => commit({ ...hook, title: e.target.value })}
                className={inp} />
            </FieldBox>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" className={chip(hook.mode === 'quote')} onClick={() => commit({ ...hook, mode: 'quote' })}>{ar ? 'اقتباس من نصي' : 'Quote'}</button>
              <button type="button" className={chip(hook.mode === 'teaser')} onClick={() => commit({ ...hook, mode: 'teaser' })}>{ar ? 'جملة تشويق' : 'Teaser'}</button>
            </div>
            {local.length > 0 && (<><div className={note}>{ar ? 'اقتباسات من نصك (بلا طلب):' : 'Quotes (no request):'}</div>{local.map(pick)}</>)}
            <button type="button" disabled={busy || clean.length < 10} onClick={suggest}
              className="w-full min-h-[34px] rounded-lg bg-indigo-600 text-white text-[11px] font-black disabled:opacity-40 active:scale-95">
              {busy ? '⏳' : hook.mode === 'quote' ? (ar ? '✨ اختيار أذكى (طلب مجاني واحد)' : '✨ Smarter pick (1 free request)') : (ar ? '✨ اقترح 3 هوكات بلغة نصك (طلب مجاني)' : '✨ Suggest 3 hooks (1 free request)')}
            </button>
            {smart.map(pick)}
            {err && <div className="text-[10px] text-rose-400 leading-snug">{err}</div>}
          </VPane>

          <VPane group="hook" id="w" className="space-y-1.5">
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" className={card(!pre)} onClick={() => commit({ ...hook, place: 'in' })}>
                <div className="text-[11px] font-black">{ar ? '📺 داخل الفيديو' : '📺 Inside video'}</div>
                <div className="text-[9px] opacity-70 leading-snug">{ar ? 'فوق أول ثوانٍ' : 'Over first seconds'}</div>
              </button>
              <button type="button" className={card(pre)} onClick={() => commit({ ...hook, place: 'pre' })}>
                <div className="text-[11px] font-black">{ar ? '🎬 مشهد 0' : '🎬 Scene 0'}</div>
                <div className="text-[9px] opacity-70 leading-snug">{ar ? 'قبل الصوت، يزيد المدة' : 'Before audio'}</div>
              </button>
            </div>
            <div className={note}>{ar ? (pre ? 'مدة المشهد (أو أطول إن كان الصوت أطول):' : 'مدة الهوك:') : 'Duration:'}</div>
            {!pre ? (
              <div className="grid grid-cols-4 gap-1.5">
                {HOOK_SECS.map((x: number) => (<button key={x} type="button" className={chip(hook.sec === x)} onClick={() => commit({ ...hook, sec: x })}>{x}{s}</button>))}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-1.5">
                  {HOOK_PRE.map((x: number) => (<button key={x} type="button" className={chip(hook.pre === x)} onClick={() => commit({ ...hook, pre: x })}>{x}{s}</button>))}
                </div>
                <button type="button" className={`w-full ${chip(hook.voice)}`} onClick={() => commit({ ...hook, voice: !hook.voice })}>{hook.voice ? (ar ? '🔊 صوت للهوك: مفعّل' : '🔊 Voice: on') : (ar ? '🔈 صوت للهوك: معطّل' : '🔈 Voice: off')}</button>
                {hook.voice && (
                  <>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button type="button" className={chip(hook.eng === 'auto')} onClick={() => commit({ ...hook, eng: 'auto' })}>{ar ? '🎙 مثل صوتي' : '🎙 Like mine'}</button>
                      <button type="button" className={chip(hook.eng === 'free')} onClick={() => commit({ ...hook, eng: 'free' })}>{ar ? '🆓 مجاني' : '🆓 Free'}</button>
                      <button type="button" className={chip(hook.eng === 'gemini')} onClick={() => commit({ ...hook, eng: 'gemini' })}>✨ Gemini</button>
                    </div>
                    <button type="button" disabled={vBusy || !hook.title.trim()} className={`w-full ${chip(false)} disabled:opacity-40`} onClick={testVoice}>{vBusy ? '⏳' : (ar ? '▶ تجربة الصوت' : '▶ Test voice')}</button>
                    {vMsg && <div className={note}>{vMsg}</div>}
                    <div className={note}>{engNote}</div>
                  </>
                )}
                <div className={note}>{ar ? 'المعاينة لا تعرض مشهد 0؛ يظهر في التصدير فقط، بلا ترجمة.' : 'Export only, no subtitles.'}</div>
              </>
            )}
            {!pre && (
              <>
                <button type="button" onClick={() => commit({ ...hook, cold: !hook.cold })} className={`w-full ${chip(hook.cold)}`}>{hook.cold ? (ar ? '🎬 مقدمة بصوت الاقتباس: مفعّلة' : '🎬 Voice cold-open: on') : (ar ? '🎬 مقدمة بصوت الاقتباس: معطّلة' : '🎬 Voice cold-open: off')}</button>
                <div className={note}>{ar ? 'في التصدير فقط: يُسمع مقطع جملة الاقتباس من صوتك قبل الفيديو. يلزم صوت مولَّد حديثاً أو SRT. بلا طلبات.' : 'Export only; needs fresh audio or SRT.'}</div>
              </>
            )}
          </VPane>

          <VPane group="hook" id="i" className="space-y-1.5">
            <div className="grid grid-cols-3 gap-1.5">
              <button type="button" className={chip(false)} onClick={() => fileRef.current?.click()}>{ar ? '📱 جهازي' : '📱 Device'}</button>
              <button type="button" disabled={!(sceneImgs && sceneImgs.length)} className={`${chip(showScenes)} disabled:opacity-40`} onClick={() => setShowScenes(!showScenes)}>{ar ? '🎞 مشهد' : '🎞 Scene'}</button>
              <button type="button" disabled={!hook.img} className={`${chip(false)} disabled:opacity-40`} onClick={() => commit({ ...hook, img: '' })}>{ar ? '🚫 بلا' : '🚫 None'}</button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) chooseImg(f); }} />
            {showScenes && sceneImgs && (
              <div className="flex gap-1.5 overflow-x-auto pb-1" dir="ltr">
                {sceneImgs.slice(0, 40).map((u: string, i: number) => (
                  <button key={i} type="button" onClick={() => chooseImg(u)} className="shrink-0 w-12 h-16 rounded-md overflow-hidden border border-zinc-700 active:scale-95"><img src={u} alt="" className="w-full h-full object-cover" /></button>
                ))}
              </div>
            )}
            {recent.length > 0 && (
              <>
                <div className={note}>{ar ? 'صوري الأخيرة (اضغط للاختيار):' : 'Recent (tap to use):'}</div>
                <div className="flex gap-1.5 overflow-x-auto pb-1" dir="ltr">
                  {recent.map((r: HookImg) => (
                    <button key={r.id} type="button" onClick={() => commit({ ...hook, img: r.id })} className={`shrink-0 w-12 h-16 rounded-md overflow-hidden border-2 active:scale-95 ${hook.img === r.id ? 'border-amber-400' : 'border-zinc-700'}`}><img src={r.url} alt="" className="w-full h-full object-cover" /></button>
                  ))}
                </div>
                {hook.img && (
                  <button type="button" className={`w-full ${chip(false)}`} onClick={async () => { const id = hook.img; try { await removeHookImg(id); setRecent(await listHookImgs()); } catch {} commit({ ...hook, img: '' }); }}>{ar ? '🗑 حذف الصورة المحددة' : '🗑 Remove selected'}</button>
                )}
              </>
            )}
            {imgErr && <div className="text-[10px] text-rose-400 leading-snug">{imgErr}</div>}
            <div className={note}>{ar ? 'بلا صورة: يظهر الهوك فوق صورة أول مشهد.' : 'No image: shown over the first scene.'}</div>
          </VPane>

          <VPane group="hook" id="s" className="space-y-1.5">
            <div className={note}>{ar ? 'نمط الظهور:' : 'Animation:'}</div>
            <div className="grid grid-cols-4 gap-1.5">
              {HOOK_ANIMS.map((a) => (<button key={a.id} type="button" className={chip(hook.anim === a.id)} onClick={() => commit({ ...hook, anim: a.id })}>{a.label}</button>))}
            </div>
            <div className={note}>{ar ? 'شكل الخلفية:' : 'Background:'}</div>
            <div className="grid grid-cols-4 gap-1.5">
              {HOOK_LOOKS.map((l) => (<button key={l.id} type="button" className={chip(hook.look === l.id)} onClick={() => commit({ ...hook, look: l.id })}>{l.label}</button>))}
            </div>
            <div className={note}>{ar ? 'يُترجم الهوك للغات المفعّلة، وعند تفعيله لا تظهر بطاقة المقدمة.' : 'Translated to active languages; replaces the intro card.'}</div>
          </VPane>
        </>
      )}
    </div>
  );
};
