import React, { useEffect, useRef, useState } from 'react';
import { NEURONS_PER_IMAGE, CF_DAILY_NEURONS } from '../services/storyboardService';
import { acquireAwake, getAwakeInfo } from '../services/keepAwake';
import { saveLastVideo, loadLastVideo, clearLastVideo } from '../services/lastVideo';
import { onTextReset } from '../services/textReset';
import { fetchT } from '../services/safeSignal';
import { loadTags, composeTags } from '../services/fixedTags';

/* إنتاج وإرسال: صور ناقصة ← صوت ← فيديو 9:16 ← (عنوان/وصف اختياري) ثم مشاركة الهاتف بضغطة منك.
   يعيد استعمال أزرار التطبيق نفسها؛ البطاقة تعرض عدد الطلبات قبل البدء. المشاركة تحتاج ضغطة مستخدم فلا تُنفَّذ آلياً. */
type St = 'idle' | 'run' | 'done' | 'skip' | 'err';
type Key = 'scenes' | 'voice' | 'video' | 'meta';
export interface ProduceApi {
  stats: () => { voice: boolean; scenes: number; missing: number };
  scenes: () => Promise<void>;
  voice: () => Promise<void>;
  video: () => Promise<Blob | null>;
  stop: () => void;
}
interface Props {
  ar: boolean; isDarkMode: boolean; busy: boolean; onToast: (m: string) => void;
  text: string; hasVoice: boolean; sceneTotal: number; sceneMissing: number;
  voiceEngine: string; ttsServer: string; extraSubLangs: number; introOn: boolean;
  estSec: () => number; api: ProduceApi;
}

// حجم الجزء لكل خادم صوت (حروف لكل طلب) — من حدود الخادم
const CHUNK: Record<string, number> = { google: 180, cloudflare: 500, azure: 2500 };
export const estimateProduce = (p: { chars: number; hasVoice: boolean; sceneTotal: number; sceneMissing: number; sentences: number; voiceEngine: string; ttsServer: string; extraSubLangs: number; metaOn: boolean; sec: number }) => {
  const gem = p.voiceEngine === 'gemini';
  const chunk = CHUNK[p.ttsServer] || CHUNK.google;
  const voiceReq = p.hasVoice ? 0 : gem ? Math.max(1, Math.ceil(p.chars / 1500)) : Math.max(1, Math.ceil(p.chars / chunk));
  const images = p.sceneTotal > 0 ? p.sceneMissing : Math.min(24, Math.max(1, p.sentences));
  return {
    voiceReq, gemini: gem && !p.hasVoice, images, neurons: images * NEURONS_PER_IMAGE,
    overCap: images * NEURONS_PER_IMAGE > CF_DAILY_NEURONS,
    trReq: p.extraSubLangs * Math.max(1, Math.ceil(p.chars / 12000)), metaReq: p.metaOn ? 1 : 0,
    mb: Math.max(1, Math.round((p.sec * 4) / 8)) // ≈4 ميغابت/ث (قياس فعلي 51.7MB لـ1:42)
  };
};

const fmtSec = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export const ProduceBar = (p: Props) => {
  const [open, setOpen] = useState(false);
  const [metaOn, setMetaOn] = useState<boolean>(() => { try { return localStorage.getItem('hfd_prod_meta') !== '0'; } catch { return true; } });
  const [lg, setLg] = useState<'ar' | 'fr' | 'en'>('ar');
  const [st, setSt] = useState<Record<Key, St>>({ scenes: 'idle', voice: 'idle', video: 'idle', meta: 'idle' });
  const [err, setErr] = useState('');
  const [running, setRunning] = useState(false);
  const [caption, setCaption] = useState('');
  const [ready, setReady] = useState(false);
  const [savedAt, setSavedAt] = useState(0);
  const [awake, setAwake] = useState('');
  const blobRef = useRef<Blob | null>(null);
  const stopRef = useRef(false);
  const aliveRef = useRef(true);
  // StrictMode يشغّل التركيب مرتين: يجب إعادة الراية إلى true عند كل تركيب وإلا تتجمد الحالة
  useEffect(() => { aliveRef.current = true; return () => { aliveRef.current = false; }; }, []);
  // نص جديد: يُمسح العنوان والوصف (في الشاشة وفي نسخة آخر فيديو المحفوظة) ويبقى الفيديو حتى يُستبدل
  useEffect(() => onTextReset(() => { setCaption(''); loadLastVideo().then((r) => { if (r && r.caption) saveLastVideo(r.blob, ''); }); }), []);
  // استرجاع آخر فيديو محفوظ بعد تحديث الصفحة
  useEffect(() => {
    let on = true;
    loadLastVideo().then((r) => {
      if (!on || !r || blobRef.current) return;
      blobRef.current = r.blob; setCaption(r.caption || ''); setSavedAt(r.ts); setReady(true);
    });
    return () => { on = false; };
  }, []);

  const clean = (p.text || '').replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
  const sentences = open ? clean.split(/[.!?؟…]+/).filter((x) => x.trim().length > 3).length : 0;
  const est = open
    ? estimateProduce({ chars: clean.length, hasVoice: p.hasVoice, sceneTotal: p.sceneTotal, sceneMissing: p.sceneMissing, sentences, voiceEngine: p.voiceEngine, ttsServer: p.ttsServer, extraSubLangs: p.extraSubLangs, metaOn, sec: p.estSec() })
    : null;
  const set = (k: Key, v: St) => { if (aliveRef.current) setSt((s: Record<Key, St>) => ({ ...s, [k]: v })); };

  const doMeta = async (): Promise<string> => {
    const r = await fetchT('/api/social-meta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: clean.slice(0, 2800), lang: lg }) }, 60000);
    const ct = r.headers.get('content-type') || '';
    const d = ct.includes('json') ? await r.json().catch(() => null) : null;
    if (!d || !d.success) throw new Error(String(d?.error || `HTTP ${r.status}`).slice(0, 100));
    return `${d.data.title}\n\n${d.data.description}\n\n${composeTags(d.data.hashtags as string[], loadTags())}`;
  };

  const run = async () => {
    if (running || p.busy || !clean) return;
    setRunning(true); setErr(''); stopRef.current = false; setReady(false); blobRef.current = null; setCaption('');
    const relAwake = acquireAwake();
    const awTimer = setInterval(() => {
      const a = getAwakeInfo();
      if (aliveRef.current) setAwake(a.active ? (p.ar ? '🔆 الشاشة مُبقاة مضيئة' : '🔆 Screen kept on') : a.fallback ? (p.ar ? '🔆 الشاشة: بديل الفيديو' : '🔆 Screen: video fallback') : (p.ar ? '⚠️ تعذّر إبقاء الشاشة: لا تُطفئها' : '⚠️ Keep the screen on yourself'));
    }, 1000);
    let capNow = '';
    const order: Key[] = ['scenes', 'voice', 'video', 'meta'];
    const fresh: Record<Key, St> = { scenes: 'idle', voice: 'idle', video: 'idle', meta: 'idle' };
    setSt(fresh);
    try {
      for (const k of order) {
        if (stopRef.current) throw new Error(p.ar ? 'أُوقف' : 'Stopped');
        if (k === 'meta' && !metaOn) { set(k, 'skip'); continue; }
        const s0 = p.api.stats();
        if ((k === 'scenes' && s0.scenes > 0 && s0.missing === 0) || (k === 'voice' && s0.voice)) { set(k, 'skip'); continue; }
        set(k, 'run');
        if (k === 'scenes') {
          await p.api.scenes();
          const s1 = p.api.stats();
          if (s1.scenes === 0 || s1.missing > 0) throw new Error(p.ar ? `مشاهد ناقصة: ${s1.missing || 'كلها'} — اضغط «إكمال»` : 'Missing scenes — press Resume');
        } else if (k === 'voice') {
          await p.api.voice();
          if (!p.api.stats().voice) throw new Error(p.ar ? 'فشل توليد الصوت (التفاصيل في رسالة التوليد)' : 'Voice generation failed');
        } else if (k === 'video') {
          const b = await p.api.video();
          if (!b) throw new Error(p.ar ? 'فشل تصدير الفيديو أو أُلغي' : 'Video export failed');
          blobRef.current = b;
        } else {
          try { const c = await doMeta(); capNow = c; if (aliveRef.current) setCaption(c); } catch (e: any) { set(k, 'err'); setErr((p.ar ? 'العنوان/الوصف: ' : 'Caption: ') + String(e?.message || e)); continue; }
        }
        set(k, 'done');
      }
      if (blobRef.current) {
        const r = await saveLastVideo(blobRef.current, capNow);
        if (r === 'ok') { if (aliveRef.current) setSavedAt(Date.now()); }
        else if (aliveRef.current) setErr(r === 'nospace' ? (p.ar ? 'التخزين لا يتسع للفيديو: احفظه الآن (💾) لأنه سيختفي بعد التحديث' : 'Not enough storage: save the file now') : (p.ar ? 'تعذّر حفظ الفيديو للتحديث: احفظه الآن (💾)' : 'Could not keep the video: save it now'));
      }
      if (aliveRef.current) setReady(true);
    } catch (e: any) {
      if (aliveRef.current) { setErr(String(e?.message || e).slice(0, 160)); setSt((s: Record<Key, St>) => { const n = { ...s }; (Object.keys(n) as Key[]).forEach((k) => { if (n[k] === 'run') n[k] = 'err'; }); return n; }); }
    } finally {
      clearInterval(awTimer); relAwake(); if (aliveRef.current) setAwake('');
      if (aliveRef.current) setRunning(false);
    }
  };
  const stop = () => { stopRef.current = true; p.api.stop(); };

  const fileName = () => `hfd_short_${Date.now()}.mp4`;
  const save = () => {
    const b = blobRef.current; if (!b) return;
    const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  };
  const copyCap = async () => { try { await navigator.clipboard.writeText(caption); p.onToast(p.ar ? 'تم نسخ الوصف ✓' : 'Copied ✓'); } catch { p.onToast(p.ar ? 'تعذّر النسخ' : 'Copy failed'); } };
  const share = async () => {
    const b = blobRef.current; if (!b) return;
    try {
      const f = new File([b], fileName(), { type: 'video/mp4' });
      const nav: any = navigator;
      if (nav.share && nav.canShare && nav.canShare({ files: [f] })) {
        if (caption) { try { await navigator.clipboard.writeText(caption); } catch { /* ignore */ } }
        await nav.share({ files: [f], title: caption.split('\n')[0] || 'HFD', text: caption });
        return;
      }
    } catch (e: any) { if (e?.name === 'AbortError') return; }
    save(); if (caption) await copyCap();
    p.onToast(p.ar ? 'المشاركة المباشرة غير متاحة هنا: حُفظ الفيديو ونُسخ الوصف، افتح تيك توك وارفعه' : 'Share unavailable: saved video, copied caption');
  };

  const dark = p.isDarkMode;
  const row = 'flex items-center justify-between gap-2 text-[10.5px] leading-snug';
  const ic = (s: St) => (s === 'run' ? '⏳' : s === 'done' ? '✅' : s === 'skip' ? '⏭' : s === 'err' ? '⚠️' : '▫️');
  const names: [Key, string][] = [['scenes', p.ar ? '🖼 الصور الناقصة' : '🖼 Images'], ['voice', p.ar ? '🎙 الصوت' : '🎙 Voice'], ['video', p.ar ? '🎬 فيديو 9:16' : '🎬 Video 9:16'], ['meta', p.ar ? '🏷 عنوان ووصف' : '🏷 Caption']];
  return (
    <div className={`rounded-2xl border p-1.5 space-y-1.5 ${dark ? 'bg-slate-950/70 border-fuchsia-900/50' : 'bg-fuchsia-50/60 border-fuchsia-200'}`}>
      <button type="button" onClick={() => setOpen(!open)}
        className="w-full min-h-[40px] rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-white text-xs font-black flex items-center justify-between px-3 active:scale-95">
        <span>{p.ar ? '🚀 إنتاج وإرسال' : '🚀 Produce & send'}</span><span>{open ? '▲' : '▼'}</span>
      </button>
      {open && est && (
        <div className="space-y-1.5">
          <div className={`rounded-lg border p-1.5 space-y-0.5 ${dark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-800'}`}>
            <div className="text-[11px] font-black">{p.ar ? '📊 الطلبات قبل البدء (تقدير)' : '📊 Requests (estimate)'}</div>
            <div className={row}><span>{p.ar ? 'الصور' : 'Images'}</span><span className="tabular-nums">{est.images} · {est.neurons}/{CF_DAILY_NEURONS} Neuron</span></div>
            <div className={row}><span>{p.ar ? 'الصوت' : 'Voice'}</span><span className="tabular-nums">{est.voiceReq}{est.gemini ? (p.ar ? ' (Gemini)' : ' (Gemini)') : ''}</span></div>
            <div className={row}><span>{p.ar ? 'ترجمة الترجمة' : 'Subtitle translation'}</span><span className="tabular-nums">{est.trReq}</span></div>
            <div className={row}><span>{p.ar ? 'عنوان ووصف' : 'Caption'}</span><span className="tabular-nums">{est.metaReq}</span></div>
            <div className={row}><span>{p.ar ? 'الفيديو ≈' : 'Video ≈'}</span><span className="tabular-nums">{fmtSec(p.estSec())} · {est.mb}MB</span></div>
          </div>
          <div className={`rounded-lg border p-1.5 space-y-0.5 text-[10.5px] leading-snug ${dark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
            <div className="text-[11px] font-black">{p.ar ? '✔ قائمة التحقق' : '✔ Checklist'}</div>
            <div>{clean ? '✅' : '⚠️'} {p.ar ? 'النص موجود' : 'Text present'}</div>
            <div>{p.sceneTotal > 0 && p.sceneMissing === 0 ? '✅' : '⚠️'} {p.ar ? (p.sceneTotal === 0 ? 'لا مشاهد بعد: ستُولَّد تلقائياً' : p.sceneMissing ? `${p.sceneMissing} مشهد بلا صورة: سيُولَّد` : 'كل الصور جاهزة') : 'Scenes'}</div>
            <div>{p.hasVoice ? '✅' : '⚠️'} {p.ar ? (p.hasVoice ? 'الصوت جاهز (لن يُعاد)' : 'لا صوت بعد: سيُولَّد') : 'Voice'}</div>
            <div>{p.introOn ? '✅' : 'ℹ️'} {p.ar ? (p.introOn ? 'المقدمة مفعّلة' : 'بلا مقدمة') : 'Intro'}</div>
            <div>{p.extraSubLangs > 0 ? '✅' : 'ℹ️'} {p.ar ? (p.extraSubLangs > 0 ? 'ترجمة مطبوعة بلغة إضافية' : 'الترجمة الأصلية فقط') : 'Subtitle langs'}</div>
            {est.overCap && <div className="text-amber-500 font-bold">⚠️ {p.ar ? 'الصور تتجاوز حد Cloudflare اليومي؛ الزائد يمرّ إلى Pollinations ببطء' : 'Image count exceeds daily Cloudflare cap'}</div>}
            {est.gemini && <div className="text-amber-500 font-bold">⚠️ {p.ar ? 'الصوت بـGemini يستهلك من حصتك' : 'Gemini voice uses your quota'}</div>}
          </div>
          <label className="flex items-center gap-2 text-[11px] font-bold px-1">
            <input type="checkbox" checked={metaOn} onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setMetaOn(e.target.checked); try { localStorage.setItem('hfd_prod_meta', e.target.checked ? '1' : '0'); } catch { /* ignore */ } }} />
            <span>{p.ar ? '✨ توليد العنوان والوصف تلقائياً (طلب مجاني)' : '✨ Auto caption (free)'}</span>
          </label>
          {metaOn && (
            <div className="grid grid-cols-3 gap-1">
              {(['ar', 'fr', 'en'] as const).map((l) => (
                <button key={l} type="button" onClick={() => setLg(l)} className={`min-h-[30px] rounded-lg border text-[10px] font-bold ${lg === l ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-500' : 'bg-slate-500/10 border-slate-400/30 opacity-80'}`}>{l === 'ar' ? 'عربي' : l === 'fr' ? 'فرنسي' : 'إنجليزي'}</button>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-1">
            {names.map(([k, n]) => (<div key={k} className="text-[10.5px] font-bold flex items-center gap-1">{ic(st[k])} <span className="truncate">{n}</span></div>))}
          </div>
          {err && <div className="text-[10.5px] text-rose-400 font-bold leading-snug [overflow-wrap:anywhere]">{err}</div>}
          {running && awake && <div className="text-[10px] opacity-80">{awake}</div>}
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" disabled={running || p.busy || !clean} onClick={run}
              className="min-h-[38px] rounded-xl bg-emerald-600 text-white text-[11px] font-black disabled:opacity-40 active:scale-95">
              {running ? '⏳' : ((['scenes', 'voice', 'video', 'meta'] as Key[]).some((k: Key) => st[k] === 'err') ? (p.ar ? '⏩ إكمال' : '⏩ Resume') : (p.ar ? '▶ ابدأ الإنتاج' : '▶ Start'))}
            </button>
            <button type="button" disabled={!running} onClick={stop} className="min-h-[38px] rounded-xl bg-rose-600 text-white text-[11px] font-black disabled:opacity-40 active:scale-95">{p.ar ? '■ إيقاف' : '■ Stop'}</button>
          </div>
          {p.busy && !running && <div className="text-[10px] opacity-70">{p.ar ? 'انتظر انتهاء العملية الجارية ثم ابدأ.' : 'Wait for the running task.'}</div>}
          {ready && (
            <div className={`rounded-lg border p-1.5 space-y-1 ${dark ? 'bg-emerald-950/40 border-emerald-700/50' : 'bg-emerald-50 border-emerald-200'}`}>
              <div className="text-[11px] font-black">{p.ar ? '✅ الفيديو جاهز' : '✅ Video ready'}{blobRef.current ? ` · ${(blobRef.current.size / 1048576).toFixed(1)}MB` : ''}</div>
              {caption && <textarea readOnly value={caption} rows={4} className={`w-full rounded-lg border px-2 py-1 text-[10.5px] leading-snug ${dark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`} />}
              <div className="grid grid-cols-3 gap-1">
                <button type="button" onClick={share} className="min-h-[36px] rounded-lg bg-fuchsia-600 text-white text-[11px] font-black active:scale-95">{p.ar ? '📤 مشاركة' : '📤 Share'}</button>
                <button type="button" onClick={save} className="min-h-[36px] rounded-lg bg-slate-600 text-white text-[11px] font-black active:scale-95">{p.ar ? '💾 حفظ' : '💾 Save'}</button>
                <button type="button" disabled={!caption} onClick={copyCap} className="min-h-[36px] rounded-lg bg-indigo-600 text-white text-[11px] font-black disabled:opacity-40 active:scale-95">{p.ar ? '📋 الوصف' : '📋 Caption'}</button>
              </div>
              <div className="text-[10px] opacity-70">{p.ar ? 'اختر تيك توك من شاشة المشاركة؛ الوصف يُنسخ تلقائياً لتلصقه.' : 'Pick TikTok in the share sheet; caption is copied.'}</div>
              {savedAt > 0 && (
                <div className="flex items-center justify-between gap-2 text-[10px] opacity-80">
                  <span>{p.ar ? '💾 محفوظ ويبقى بعد التحديث · ' : '💾 Kept after reload · '}{new Date(savedAt).toLocaleString()}</span>
                  <button type="button" onClick={async () => { await clearLastVideo(); blobRef.current = null; setSavedAt(0); setReady(false); setCaption(''); }} className="shrink-0 px-2 py-0.5 rounded bg-rose-600/80 text-white font-bold active:scale-95">{p.ar ? '🗑 حذف' : '🗑 Delete'}</button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
