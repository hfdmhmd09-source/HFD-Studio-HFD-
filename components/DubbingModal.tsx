import React, { useState, useRef, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { useAwake } from '../services/keepAwake';
import { buildDub, countCalls, previewSeg, type Cache, type DubMode, type Ctl, type Pace } from '../services/dubAssemble';
import { listProjects, saveProject, saveAudio, loadAudio, deleteProject, type DubProject } from '../services/dubStore';
import { askConfirm } from '../services/confirmDialog';

type Seg = DubProject['segs'][number];
const LANGS: [string, string][] = [
  ['fr', 'Français'], ['en', 'English'], ['nl_be', 'Nederlands (BE)'],
  ['ar_standard', 'عربية فصحى'], ['ar_morocco', 'دارجة مغربية'], ['ar_egypt', 'مصرية'], ['ar_saudi', 'خليجية']
];
const ts = (t: number) => {
  const ms = Math.round(t * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};
const WPS: Record<string, number> = { fr: 2.6, en: 2.8, nl_be: 2.5 };
const tsec = (t: string) => { const m = t.trim().replace(',', '.').split(':').map(Number); return m.length === 3 ? m[0] * 3600 + m[1] * 60 + m[2] : m.length === 2 ? m[0] * 60 + m[1] : NaN; };
// قراءة SRT/VTT محلياً: كل مقطع = فقرة جاهزة
const parseSrt = (txt: string): { start: number; end: number; text: string }[] => {
  const out: { start: number; end: number; text: string }[] = [];
  txt.replace(/\r/g, '').replace(/^\uFEFF/, '').split(/\n{2,}/).forEach((b) => {
    const l = b.split('\n').map((x) => x.trim()).filter(Boolean);
    const k = l.findIndex((x) => /-->/.test(x));
    if (k < 0) return;
    const [a, c] = l[k].split('-->');
    const start = tsec(a), end = tsec((c || '').trim().split(/\s+/)[0]);
    const text = l.slice(k + 1).join(' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (text && Number.isFinite(start) && Number.isFinite(end) && end > start) out.push({ start, end, text });
  });
  return out;
};
const wcnt = (v: string) => v.trim().split(/\s+/).filter(Boolean).length;
const okOf = (w: number, max: number) => w > 0 && w <= max * 1.3 && (max < 6 || w >= max * 0.7);
const kind = (s: Seg) => (!s.tr.trim() ? 'none' : s.words > s.max * 1.3 ? 'long' : s.max >= 6 && s.words < s.max * 0.7 ? 'short' : 'ok');

export const DubbingModal: React.FC<{ isOpen: boolean; onClose: () => void; isDarkMode: boolean; showToast?: (m: string) => void; onInsert?: (t: string) => void }> = ({ isOpen, onClose, isDarkMode, showToast, onInsert }) => {
  const [input, setInput] = useState('');
  const [target, setTarget] = useState('fr');
  const [busy, setBusy] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [err, setErr] = useState('');
  const [segs, setSegs] = useState<Seg[]>([]);
  const [approx, setApprox] = useState(false);
  const [engine, setEngine] = useState<'edge' | 'gemini'>('edge');
  const [mode, setMode] = useState<DubMode>('seg');
  const [voice, setVoice] = useState('');
  const [pace, setPace] = useState<Pace>('off');
  const [voices, setVoices] = useState<{ id: string; label: string }[]>([]);
  const [pg, setPg] = useState({ d: 0, t: 0 });
  const [live, setLive] = useState('');
  const [pvIdx, setPvIdx] = useState(-1);
  const [pvUrl, setPvUrl] = useState('');
  const [pvInfo, setPvInfo] = useState('');
  const [audio, setAudio] = useState('');
  const [flags, setFlags] = useState<{ over: boolean; fail: boolean }[]>([]);
  const [lastErr, setLastErr] = useState('');
  const [pid, setPid] = useState('');
  const [title, setTitle] = useState('');
  const [projects, setProjects] = useState<DubProject[]>([]);
  const ctl = useRef<Ctl>({ stop: false, reason: '' });
  const cSeg = useRef<Cache>([]);
  const cChunk = useRef<Cache>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const refresh = () => listProjects().then(setProjects);
  const closeAsk = async () => {
    if (busy) {
      if (!(await askConfirm('العمل جارٍ. إغلاق النافذة يوقفه (ما اكتمل منه يبقى محفوظاً). إغلاق؟'))) return;
      ctl.current.stop = true; abortRef.current?.abort();
    }
    onClose();
  };
  useEffect(() => { if (isOpen) refresh(); }, [isOpen]);
  useEffect(() => {
    if (!isOpen || engine !== 'edge') return;
    fetch('/api/tts-edge-voices?target=' + target).then((r) => r.json()).then((l: { id: string; label: string }[]) => {
      if (!Array.isArray(l) || !l.length) return;
      setVoices(l);
      setVoice((v) => (l.some((x) => x.id === v) ? v : l[0].id));
    }).catch(() => {});
  }, [isOpen, engine, target]);
  // حفظ تلقائي للمشروع (النص والإعدادات) بعد كل تعديل
  useEffect(() => {
    if (!pid || !segs.length) return;
    const t = setTimeout(() => { saveProject({ id: pid, title, url: input, target, voice, updated: 0, segs }).then(refresh); }, 1200);
    return () => clearTimeout(t);
  }, [pid, segs, voice, target, title]);
  useAwake(busy || translating);
  if (!isOpen) return null;

  const run = async (reuse = false, allow = false) => {
    const v = input.trim();
    if (busy || (!reuse && !v)) return;
    const reSrt = reuse ? segs.map((s, i) => `${i + 1}\n${ts(s.start)} --> ${ts(s.end)}\n${s.src}\n`).join('\n') : '';
    if (reuse && !(await askConfirm(`سيُترجم النص الأصلي (${segs.length} مقطع) إلى اللغة المختارة. المصادر المجانية أولاً، ولا يُستعمل Gemini إلا إن فشلت كلها (حتى ${Math.ceil(segs.length / 15)} طلب). متابعة؟`))) return;
    setBusy(true); setTranslating(true); setErr('');
    // إعادة الترجمة: لا تُمسح مقاطع المستخدم قبل نجاح الطلب (يفشل الطلب فتبقى تعديلاته)
    if (!reuse) { setSegs([]); setAudio(''); setFlags([]); cSeg.current = []; cChunk.current = []; setPid(''); }
    const ac = new AbortController(); abortRef.current = ac;
    const to = setTimeout(() => ac.abort(), 15 * 60 * 1000);
    try {
      const isUrl = /^https?:\/\//i.test(v);
      const r = await fetch('/api/dub-segments', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reuse ? { srt: reSrt, target } : isUrl ? { url: v, target, allowGemini: allow } : { srt: v, target }),
        signal: ac.signal
      });
      const raw = await r.text();
      let j: any = {};
      try { j = JSON.parse(raw); } catch {}
      if (j.needsGemini) {
        clearTimeout(to); abortRef.current = null; setBusy(false); setTranslating(false);
        if (await askConfirm(`الفيديو بلا ترجمة جاهزة، وتفريغ صوته يحتاج Gemini: ${j.calls} طلب غالباً (حتى ${j.calls * 2} عند الإعادة) من حصتك. متابعة؟`)) return run(false, true);
        return;
      }
      if (!r.ok || !j.success) throw new Error(j.error || `رد غير متوقع من الخادم (${r.status}) ${raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 120)}`);
      setApprox(!!j.approx); setTitle(reuse ? title : j.title || (isUrl ? v : 'مشروع'));
      if (reuse) { setAudio(''); setFlags([]); cSeg.current = []; cChunk.current = []; }
      setSegs(j.segments); setPid(Date.now().toString(36));
    } catch (e: any) { setErr(e?.name === 'AbortError' ? 'أُلغيت العملية' : String(e?.message || e)); }
    clearTimeout(to); abortRef.current = null;
    setBusy(false); setTranslating(false);
  };

  const gen = async () => {
    if (busy || !segs.length) return;
    const tr = segs.map((s) => ({ start: s.start, end: s.end, tr: s.tr }));
    if (engine === 'gemini' && !(await askConfirm(`سيستهلك التوليد حتى ${countCalls(tr, mode)} طلب صوت من حصة Gemini. متابعة؟`))) return;
    setBusy(true); setErr(''); setLive(''); setPg({ d: 0, t: 1 }); ctl.current = { stop: false, reason: '' };
    try {
      const cache = mode === 'chunk' ? cChunk.current : cSeg.current;
      const r = await buildDub(tr, mode, cache, { engine, voice, target, ctl: ctl.current, pace }, (d, t, e) => { setPg({ d, t }); setLive(e); });
      setFlags(r.durations); setLastErr(r.durations.some((f) => f.fail) || ctl.current.stop ? r.err : '');
      if (audio) URL.revokeObjectURL(audio);
      setAudio(URL.createObjectURL(r.blob));
      if (pid) saveAudio(pid, { seg: cSeg.current, chunk: cChunk.current });
    } catch (e: any) { setErr(String(e?.message || e)); }
    setBusy(false); setPg({ d: 0, t: 0 }); setLive('');
  };

  const preview = async (i: number) => {
    if (busy || pvIdx >= 0 || !segs[i]?.tr.trim()) return;
    if (engine === 'gemini' && !(await askConfirm('المعاينة تستهلك طلب صوت واحداً من حصة Gemini. متابعة؟'))) return;
    setPvIdx(i); setPvInfo(''); setErr('');
    try {
      const s = segs[i];
      const r = await previewSeg({ start: s.start, end: s.end, tr: s.tr }, { engine, voice, target, ctl: { stop: false, reason: '' } });
      if (pvUrl) URL.revokeObjectURL(pvUrl);
      setPvUrl(URL.createObjectURL(r.blob));
      setPvInfo(`المقطع ${i + 1} · طبيعي ${r.natural}ث ← نافذة ${(s.end - s.start).toFixed(1)}ث · سرعة ×${r.rate}`);
    } catch (e: any) { setErr(String(e?.message || e)); }
    setPvIdx(-1);
  };
  const firstIdx = () => { const k = segs.findIndex((s) => wcnt(s.tr) >= 4); return k >= 0 ? k : segs.findIndex((s) => s.tr.trim()); };

  const open = async (p: DubProject) => {
    setSegs(p.segs); setInput(p.url); setTarget(p.target); setVoice(p.voice); setTitle(p.title); setPid(p.id);
    setAudio(''); setFlags([]); setErr(''); setApprox(false);
    const a = await loadAudio(p.id);
    cSeg.current = a?.seg || []; cChunk.current = a?.chunk || [];
  };
  const del = async (id: string) => { await deleteProject(id); if (id === pid) { setPid(''); setSegs([]); } refresh(); };
  const copy = async (txt: string) => {
    try { await navigator.clipboard.writeText(txt); showToast?.('تم النسخ'); } catch { showToast?.('تعذر النسخ'); }
  };
  const exportProj = (p: { title: string; url: string; target: string; voice: string; segs: Seg[] }) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ hfdDub: 1, ...p })], { type: 'application/json' }));
    a.download = (p.title || 'dub').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60) + '.dub.json';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const onFile = async (f?: File | null) => {
    if (!f) return;
    try {
      const txt = await f.text();
      if (/\.json$/i.test(f.name)) {
        const j = JSON.parse(txt);
        if (!j?.hfdDub || !Array.isArray(j.segs) || !j.segs.every((x: any) => typeof x?.tr === 'string' && Number.isFinite(x?.start) && Number.isFinite(x?.end))) throw new Error('ملف مشروع غير صالح');
        const p: DubProject = { id: Date.now().toString(36), title: String(j.title || 'مشروع'), url: String(j.url || ''), target: String(j.target || 'fr'), voice: String(j.voice || ''), updated: 0, segs: j.segs.map((x: any) => ({ start: x.start, end: x.end, src: String(x.src || ''), tr: x.tr, words: wcnt(x.tr), max: Number(x.max) || 1, ok: okOf(wcnt(x.tr), Number(x.max) || 1) })) };
        await saveProject(p); await refresh(); await open(p); showToast?.('تم استيراد المشروع');
      } else {
        const cues = parseSrt(txt);
        if (!cues.length) throw new Error('لم أجد مقاطع بتوقيت في الملف');
        const tg = /[\u0600-\u06FF]/.test(txt) && !target.startsWith('ar') ? 'ar_standard' : target;
        const wps = WPS[tg] ?? 2.3;
        const p: DubProject = { id: Date.now().toString(36), title: f.name.replace(/\.[^.]+$/, ''), url: '', target: tg, voice: '', updated: 0,
          segs: cues.map((c) => { const max = Math.max(1, Math.round((c.end - c.start) * wps)), w = wcnt(c.text); return { start: c.start, end: c.end, src: '', tr: c.text, words: w, max, ok: okOf(w, max) }; }) };
        await saveProject(p); await refresh(); await open(p); setTarget(tg);
        showToast?.(`تم تحميل ${cues.length} مقطع جاهز. تأكد أن لغة الصوت المختارة هي لغة الملف`);
      }
    } catch (e: any) { setErr(String(e?.message || 'تعذر قراءة الملف')); }
    if (fileRef.current) fileRef.current.value = '';
  };
  const edit = (i: number, v: string) => setSegs((a) => a.map((s, k) => (k === i ? { ...s, tr: v, words: wcnt(v), ok: okOf(wcnt(v), s.max) } : s)));
  const srt = segs.map((s, i) => `${i + 1}\n${ts(s.start)} --> ${ts(s.end)}\n${s.tr}\n`).join('\n');
  const bad = segs.filter((s) => !s.ok).length;

  const dk = isDarkMode;
  const card = `rounded-2xl border p-2 space-y-1 ${dk ? 'bg-slate-800/60 border-slate-700' : 'bg-gray-50 border-gray-200'}`;
  const field = `w-full min-w-0 rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${dk ? 'bg-slate-900 text-slate-100 border-slate-600' : 'bg-white text-gray-900 border-gray-300'}`;
  const btn = 'min-h-[44px] rounded-xl px-3 text-sm font-bold flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-50';
  const ghost = `${btn} border ${dk ? 'bg-slate-800 border-slate-600 text-slate-100' : 'bg-white border-gray-300 text-gray-800'}`;
  const label = `text-[11px] font-bold ${dk ? 'text-slate-400' : 'text-gray-500'}`;
  const seg2 = (on: boolean) => `${btn} flex-1 min-h-[40px] text-xs ${on ? 'bg-indigo-600 text-white' : dk ? 'bg-slate-900 text-slate-300 border border-slate-600' : 'bg-white text-gray-700 border border-gray-300'}`;
  const cache = mode === 'chunk' ? cChunk.current : cSeg.current;
  const pct = pg.t ? Math.min(100, Math.round((pg.d / pg.t) * 100)) : 0;
  const nFail = flags.filter((f) => f.fail).length, nOver = flags.filter((f) => f.over).length;
  const badge = { ok: 'bg-emerald-500/15 text-emerald-500', short: 'bg-amber-500/15 text-amber-500', long: 'bg-red-500/15 text-red-500', none: 'bg-slate-500/15 text-slate-400' } as const;

  return (
    <div className="fixed inset-0 z-[300] bg-black/60 flex items-stretch justify-center" dir="rtl">
      <div className={`w-full sm:max-w-2xl h-[100dvh] flex flex-col border-x overflow-hidden ${dk ? 'bg-slate-900 text-slate-100 border-slate-700' : 'bg-white text-gray-900 border-gray-200'}`}>
        <div style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 8px)' }} className={`flex items-center justify-between px-4 pb-2 border-b ${dk ? 'border-slate-700' : 'border-gray-200'}`}>
          <div className="text-base font-black truncate whitespace-nowrap">🎙️ الدبلجة</div>
          <button type="button" onClick={closeAsk} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-500/20" aria-label="إغلاق"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-3" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
          {projects.length > 0 && (
            <details className={card}>
              <summary className="cursor-pointer text-sm font-bold">📁 مشاريعي ({projects.length})</summary>
              <div className="space-y-1.5 pt-1">
                {projects.map((p) => (
                  <div key={p.id} className={`flex items-center gap-2 rounded-xl border p-1.5 ${p.id === pid ? 'border-emerald-500' : dk ? 'border-slate-700' : 'border-gray-200'}`}>
                    <button type="button" onClick={() => open(p)} className="flex-1 min-w-0 text-right text-xs truncate py-1.5 px-1">{p.title} · {p.segs.length} مقطع</button>
                    <button type="button" onClick={() => exportProj(p)} className="w-9 h-9 rounded-lg hover:bg-indigo-500/10" aria-label="تصدير">⬇</button>
                    <button type="button" onClick={() => del(p.id)} className="w-9 h-9 rounded-lg text-red-500 hover:bg-red-500/10" aria-label="حذف">🗑</button>
                  </div>
                ))}
              </div>
            </details>
          )}

          <section className={card}>
            <div className="text-sm font-black">١ · المصدر والترجمة</div>
            <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={3} dir="ltr" placeholder="رابط يوتيوب، أو الصق ملف SRT/VTT" className={`${field} min-h-[84px] resize-none`} />
            <input ref={fileRef} type="file" accept=".srt,.vtt,.txt,.json,application/json,text/plain" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
            <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className={`${ghost} w-full text-xs`}>📂 استيراد ترجمة جاهزة (SRT / VTT / مشروع)</button>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <select value={target} onChange={(e) => setTarget(e.target.value)} className={field}>
                {LANGS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </select>
              <button type="button" onClick={() => run()} disabled={busy || !input.trim()} className={`${btn} bg-emerald-600 text-white px-5`}>
                {translating ? <><Loader2 className="w-4 h-4 animate-spin" />جارٍ العمل</> : 'ترجمة'}
              </button>
            </div>
            {translating && (
              <div className="flex items-center justify-between gap-2">
                <div className={label}>استخراج النص ثم الترجمة: قد يستغرق بضع دقائق.</div>
                <button type="button" onClick={() => abortRef.current?.abort()} className={`${btn} min-h-[40px] bg-red-600 text-white px-4 shrink-0`}>إلغاء</button>
              </div>
            )}
            {err && !translating && (
              <div className="rounded-xl bg-red-500/10 p-2.5 space-y-2">
                <div className="text-xs font-bold text-red-500 break-words">{err}</div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => run()} disabled={busy || !input.trim()} className={`${ghost} text-xs flex-1`}>🔁 إعادة المحاولة</button>
                  <button type="button" onClick={() => setErr('')} className={`${ghost} text-xs w-11 shrink-0 px-0`} aria-label="إخفاء الرسالة" title="إخفاء الرسالة">✕</button>
                </div>
              </div>
            )}
          </section>

          {segs.length > 0 && (
            <>
              <section className={card}>
                <div className="flex items-center justify-between">
                  <div className="text-sm font-black">٢ · النتيجة</div>
                  <div className="flex gap-1.5 flex-wrap justify-end">
                    <span className="text-[11px] font-bold px-2 py-1 rounded-full bg-slate-500/15">{segs.length} مقطع</span>
                    <span className={`text-[11px] font-bold px-2 py-1 rounded-full ${bad ? 'bg-red-500/15 text-red-500' : 'bg-emerald-500/15 text-emerald-500'}`}>{bad ? `${bad} خارج المدة` : 'كلها ضمن المدة'}</span>
                    {approx && <span className="text-[11px] font-bold px-2 py-1 rounded-full bg-amber-500/15 text-amber-500">توقيت تقريبي</span>}
                  </div>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  <button type="button" onClick={() => copy(segs.map((s) => s.tr).join('\n'))} title="نسخ النص" aria-label="نسخ النص" className={`${ghost} !min-h-[38px] text-[11px] px-0`}>📋 نص</button>
                  <button type="button" onClick={() => copy(srt)} title="نسخ SRT" aria-label="نسخ SRT" className={`${ghost} !min-h-[38px] text-[11px] px-0`}>📋 SRT</button>
                  <button type="button" onClick={() => { onInsert?.(segs.map((s) => s.tr).join('\n')); showToast?.('أُدرجت الترجمة في صندوق النص'); }} title="إدراج الترجمة في صندوق النص" aria-label="إدراج" className={`${ghost} !min-h-[38px] text-[11px] px-0`}>⤵ إدراج</button>
                  <button type="button" onClick={() => run(true)} disabled={busy} title="ترجم للغة المختارة (مجاني أولاً، Gemini عند الفشل فقط)" aria-label="ترجم للغة المختارة" className={`${ghost} !min-h-[38px] text-[11px] px-0`}>🔁 ترجم</button>
                  <button type="button" onClick={() => exportProj({ title, url: input, target, voice, segs })} title="نسخة احتياطية" aria-label="نسخة احتياطية" className={`${ghost} !min-h-[38px] text-[11px] px-0`}>⬇ نسخة</button>
                </div>
                <div className="text-[10px] font-bold text-slate-400">تُحفظ التعديلات تلقائياً.</div>
              </section>

              <section className={card}>
                <div className="text-sm font-black">٣ · الصوت</div>
                <div className="flex gap-2">
                  <select value={voice} onChange={(e) => setVoice(e.target.value)} className={`${field} flex-1`}>
                    {engine === 'edge'
                      ? voices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)
                      : ['Charon', 'Fenrir', 'Puck', 'Kore', 'Aoede'].map((v) => <option key={v} value={v}>{v}</option>)}
                  </select>
                  <button type="button" onClick={() => preview(firstIdx())} disabled={busy || pvIdx >= 0} title="جرّب الصوت على مقطع" aria-label="جرّب الصوت على مقطع" className={`${ghost} w-12 shrink-0 px-0`}>
                    {pvIdx >= 0 ? <Loader2 className="w-4 h-4 animate-spin" /> : '🔊'}
                  </button>
                </div>
                {pvUrl && (
                  <div className="space-y-1">
                    <audio key={pvUrl} src={pvUrl} controls autoPlay className="w-full" />
                    <div className={label}>{pvInfo}</div>
                  </div>
                )}
                <details className={`rounded-xl border p-2 ${dk ? 'border-slate-700' : 'border-gray-200'}`}>
                  <summary className="cursor-pointer text-xs font-bold">⚙ إعدادات متقدمة <span className={label}>({engine === 'edge' ? 'مجاني' : 'Gemini'} · {mode === 'seg' ? 'لكل جملة' : 'مقاطع كبيرة'}{pace !== 'off' ? ' · إيقاع موحّد' : ''})</span></summary>
                  <div className="space-y-2.5 pt-2">
                    <div className="space-y-1">
                      <div className={label}>مصدر الصوت</div>
                      <div className="flex gap-2">
                        <button type="button" className={seg2(engine === 'edge')} onClick={() => { setEngine('edge'); setMode('seg'); }}>مجاني (خادم الصوت المختار)</button>
                        <button type="button" className={seg2(engine === 'gemini')} onClick={() => { setEngine('gemini'); setMode('chunk'); setVoice('Charon'); }}>Gemini · يستهلك الحصة</button>
                      </div>
                      <div className={label}>المجاني يستعمل خادم الصوت الذي اخترته في نافذة «خوادم الصوت» (Google أو Cloudflare…).</div>
                    </div>
                    <div className="space-y-1">
                      <div className={label}>طريقة التوليد</div>
                      <div className="flex gap-2">
                        <button type="button" className={seg2(mode === 'seg')} onClick={() => setMode('seg')}>لكل جملة · أدق</button>
                        <button type="button" className={seg2(mode === 'chunk')} onClick={() => setMode('chunk')}>مقاطع كبيرة · أقل طلبات</button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className={label}>إيقاع الصوت</div>
                      <select value={pace} onChange={(e) => setPace(e.target.value as Pace)} className={field}>
                        <option value="off">كل جملة بسرعتها لتناسب وقتها (الافتراضي)</option>
                        <option value="auto">سرعة موحّدة ثابتة بين الجمل</option>
                        <option value="slow">سرعة موحّدة أبطأ</option>
                        <option value="fast">سرعة موحّدة أسرع</option>
                      </select>
                      {pace !== 'off' && <div className={label}>يُطبَّق عند التجميع دون طلبات جديدة. غيّره وأعد الضغط على زر التوليد.</div>}
                    </div>
                  </div>
                </details>
                {busy && pg.t > 0 ? (
                  <div className="space-y-2">
                    <div className={`h-2.5 rounded-full overflow-hidden ${dk ? 'bg-slate-700' : 'bg-gray-200'}`}><div className="h-full bg-indigo-500 transition-all" style={{ width: pct + '%' }} /></div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>جارٍ التوليد {pg.d}/{pg.t} ({pct}%)</span>
                      <button type="button" onClick={() => { ctl.current.stop = true; }} className="px-3 py-1.5 rounded-lg bg-red-600 text-white">⏹ إيقاف</button>
                    </div>
                    {live && <div className="text-[11px] text-amber-500 break-words" dir="ltr">{live}</div>}
                  </div>
                ) : (
                  <button type="button" onClick={gen} disabled={busy} className={`${btn} w-full bg-indigo-600 text-white text-base min-h-[50px]`}>
                    {cache.some(Boolean) ? '🎙️ تجميع الدبلجة (الناجح محفوظ)' : '🎙️ توليد الدبلجة'}
                  </button>
                )}

                {audio && (
                  <div className={`rounded-xl border p-2.5 space-y-2 ${dk ? 'border-emerald-700 bg-emerald-900/10' : 'border-emerald-300 bg-emerald-50'}`}>
                    <div className="text-sm font-black text-emerald-500">✅ الدبلجة جاهزة</div>
                    <audio src={audio} controls className="w-full" />
                    <a href={audio} download="dub.wav" className={`${btn} bg-emerald-600 text-white w-full`}>⬇ تنزيل الصوت (WAV)</a>
                    {(nFail > 0 || nOver > 0) && <div className={label}>{nFail > 0 && `${nFail} مقطع فشل توليده · `}{nOver > 0 && `${nOver} قُصّ لطوله (اختصر نصه)`}</div>}
                    {lastErr && <div className="text-[11px] text-red-500 break-words" dir="ltr">{lastErr}</div>}
                  </div>
                )}
              </section>

              <section className="space-y-2">
                <div className="text-sm font-black px-1">٤ · المقاطع</div>
                {segs.map((s, i) => {
                  const k = kind(s);
                  return (
                    <div key={i} className={`rounded-2xl border p-2.5 space-y-1.5 ${dk ? 'bg-slate-800/40' : 'bg-white'} ${k === 'long' || flags[i]?.fail ? 'border-red-500/70' : k === 'short' ? 'border-amber-500/60' : dk ? 'border-slate-700' : 'border-gray-200'}`}>
                      <div className="flex items-center justify-between gap-2" dir="ltr">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`text-[11px] font-bold ${dk ? 'text-slate-400' : 'text-gray-500'}`}>#{i + 1}</span>
                          <span className="text-[11px] font-mono">{ts(s.start).slice(3, 8)} → {ts(s.end).slice(3, 8)}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {flags[i]?.fail && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-500/15 text-red-500">فشل</span>}
                          {flags[i]?.over && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500">قُصّ</span>}
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${badge[k]}`}>{s.words}/{s.max}</span>
                          <button type="button" onClick={() => preview(i)} disabled={busy || pvIdx >= 0 || !s.tr.trim()} className="w-9 h-9 rounded-full bg-indigo-600 text-white text-xs disabled:opacity-40" aria-label="معاينة">{pvIdx === i ? '…' : '▶'}</button>
                        </div>
                      </div>
                      <div className={`text-xs leading-relaxed ${dk ? 'text-slate-400' : 'text-gray-500'}`} dir="auto" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{s.src}</div>
                      <textarea value={s.tr} onChange={(e) => edit(i, e.target.value)} rows={Math.max(2, Math.ceil(s.tr.length / 40))} dir="auto" className={`${field} font-semibold leading-relaxed resize-none`} />
                    </div>
                  );
                })}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
