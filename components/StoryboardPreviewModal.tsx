import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SbDraft, SbLibEntry, fetchStoryboard, guideToText, saveSbDraft, clearSbDraft, sbLibList, sbLibSave, sbLibFind, sbLibDelete, ensureMore, shotCount, SB_SEC_CHOICES, NEURONS_PER_IMAGE, CF_DAILY_NEURONS, normShotsMode } from '../services/storyboardService';
import { VISUAL_STYLES, sbParts, sbApply, sbStrip } from '../services/visualStyles';
import { useAwake } from '../services/keepAwake';
import { friendlyError } from '../services/friendlyError';

interface Props {
  draft: SbDraft | null;
  onClose: () => void;
  onGenerate: (d: SbDraft) => void;
  lang: string;
}

type Status = 'idle' | 'running' | 'done' | 'error';
const CLIENT_TIMEOUT_MS = 75000;

// معاينة الستوري بورد: تفتح فوراً بأوصاف محلية، ثم يستبدلها المخرج (طلب Gemini واحد) ما عدا ما عدّلته أنت
export default function StoryboardPreviewModal({ draft, onClose, onGenerate, lang }: Props) {
  const ar = lang === 'ar';
  const [local, setLocal] = useState<SbDraft | null>(draft);
  const [status, setStatus] = useState<Status>('idle');
  const [msg, setMsg] = useState<string>('');
  const [secs, setSecs] = useState<number>(0);
  const [lib, setLib] = useState<SbLibEntry[]>(() => sbLibList());
  const [showLib, setShowLib] = useState<boolean>(false);
  const [note, setNote] = useState<string>('');
  const edited = useRef<Set<number>>(new Set());
  const guideEdited = useRef<boolean>(false);
  const [styleId, setStyleId] = useState<string>(() => { try { return localStorage.getItem('hfd_sb_style') || 'photo'; } catch { return 'photo'; } });
  const [noPeople, setNoPeople] = useState<boolean>(() => { try { return localStorage.getItem('hfd_sb_nopeople') !== '0'; } catch { return true; } });
  const [shotsMode, setShotsMode] = useState<string>(() => { try { return normShotsMode(localStorage.getItem('hfd_sb_shots')); } catch { return 'auto'; } });
  const [story, setStory] = useState<boolean>(() => { try { return localStorage.getItem('hfd_sb_story') !== '0'; } catch { return true; } });
  const [server, setServer] = useState<string>(() => { try { return localStorage.getItem('hfd_sb_server') || 'auto'; } catch { return 'auto'; } });
  const abortRef = useRef<AbortController | null>(null);
  useAwake(status === 'running');
  const startedFor = useRef<SbDraft | null>(null);

  const analyse = async (items: SbDraft['items'], islamic: boolean) => {
    abortRef.current?.abort();
    const ctl = new AbortController();
    abortRef.current = ctl;
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; ctl.abort(); }, CLIENT_TIMEOUT_MS);
    setStatus('running');
    setMsg('');
    setSecs(0);
    setLocal((p) => (p ? { ...p, restored: false } : p));
    const t0 = Date.now();
    console.log('[sb] analysis started, scenes=' + items.length);
    try {
      const r = await fetchStoryboard(items.map((i) => i.sentenceText), islamic, ctl.signal, { shots: items.map((i) => shotCount(i, shotsMode)), story, people: !noPeople, server });
      if (ctl.signal.aborted) return;
      setLocal((p) => {
        if (!p) return p;
        return {
          ...p,
          guide: guideEdited.current ? p.guide : guideToText(r.guide),
          items: ensureMore(p.items.map((it, k) => {
            const d = r.scenes[k];
            if (!d) return it;
            const keep = edited.current.has(it.sceneIndex);
            const nm = shotCount(it, shotsMode) - 1;
            const more = keep ? it.more : d.prompts && d.prompts.length > 1 ? d.prompts.slice(1, 1 + nm) : undefined;
            return { ...it, shot: d.shot, subject: d.subject, alt: d.alt, prompt: keep ? it.prompt : d.prompt, more };
          }), shotsMode)
        };
      });
      setStatus('done');
      console.log(`[sb] analysis ok in ${Date.now() - t0}ms`);
    } catch (e: any) {
      if (abortRef.current !== ctl) return; // حلّ محلّه تحليل أحدث
      const cancelled = ctl.signal.aborted && !timedOut;
      const m = timedOut
        ? (ar ? 'انتهت المهلة (75 ث)' : 'Timed out (75s)')
        : cancelled
          ? (ar ? 'أُلغي التحليل' : 'Analysis cancelled')
          : friendlyError(e, ar ? 'ar' : 'en');
      setStatus(cancelled ? 'idle' : 'error');
      setMsg(m);
      console.warn(`[sb] analysis failed after ${Date.now() - t0}ms:`, e);
    } finally {
      clearTimeout(timer);
    }
  };

  useEffect(() => {
    setLocal(draft ? { ...draft, items: ensureMore(draft.items, shotsMode) } : draft);
    edited.current = new Set();
    guideEdited.current = false;
    if (!draft) {
      clearSbDraft();
      setStatus('idle');
      setMsg('');
      return;
    }
    if (draft.needsAnalysis && startedFor.current !== draft) {
      startedFor.current = draft;
      const hit = sbLibFind(draft.items, draft.islamic);
      if (hit) {
        // أوصاف محفوظة لنفس النص: نستعيدها بلا أي طلب
        setLocal({ ...draft, guide: hit.draft.guide, items: ensureMore(draft.items.map((it, k) => { const s = hit.draft.items[k]; return s ? { ...it, shot: s.shot, subject: s.subject, alt: s.alt, prompt: s.prompt, more: s.more } : it; }), shotsMode) });
        setStatus('idle');
        setMsg(ar ? '✓ استُرجعت أوصاف محفوظة لهذا النص (بلا طلب جديد)' : '✓ Saved prompts restored (no request)');
      } else {
        analyse(draft.items, draft.islamic);
      }
    }
  }, [draft]);

  useEffect(() => {
    if (draft && local) saveSbDraft(local);
  }, [local, draft]);

  // عند اكتمال التحليل نحفظ الأوصاف تلقائياً
  useEffect(() => {
    if (status === 'done' && local) setLib(sbLibSave(local));
  }, [status]);

  useEffect(() => {
    if (status !== 'running') return;
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [status]);

  if (!draft || !local || typeof document === 'undefined') return null;

  const setPrompt = (i: number, v: string) => {
    edited.current.add(local.items[i].sceneIndex);
    setLocal((p) => (p ? { ...p, items: p.items.map((it, k) => (k === i ? { ...it, prompt: v } : it)) } : p));
  };

  // بديل مخزَّن من التحليل: يبدّل الوصف الحالي بأول بديل ويعيد الحالي إلى آخر القائمة (بلا طلب جديد)
  const cycleAlt = (i: number) => {
    edited.current.add(local.items[i].sceneIndex);
    setLocal((p) => {
      if (!p) return p;
      return {
        ...p,
        items: p.items.map((it, k) => {
          if (k !== i || it.alt.length === 0) return it;
          return { ...it, prompt: it.alt[0], alt: [...it.alt.slice(1), it.prompt] };
        })
      };
    });
  };

  // نحفظ عند الإغلاق/التوليد إن كانت الأوصاف محلَّلة أو معدَّلة (لا نحفظ الأوصاف المحلية الخام)
  const persist = () => {
    if (status === 'running') return;
    if (status === 'done' || edited.current.size > 0 || guideEdited.current) setLib(sbLibSave(local));
  };
  const saveNow = () => {
    setLib(sbLibSave(local));
    setNote(ar ? '💾 تم حفظ الأوصاف ✓' : '💾 Saved ✓');
    setTimeout(() => setNote(''), 2500);
  };
  const openEntry = (e: SbLibEntry) => {
    abortRef.current?.abort();
    edited.current = new Set();
    guideEdited.current = false;
    setLocal({ ...e.draft, items: ensureMore(e.draft.items, shotsMode), needsAnalysis: false, restored: false });
    setStatus('idle');
    setMsg(ar ? '✓ فُتحت مجموعة محفوظة' : '✓ Saved set opened');
    setShowLib(false);
  };

  const close = () => {
    persist();
    abortRef.current?.abort();
    onClose();
  };

  const pickStyle = (v: string) => { setStyleId(v); try { localStorage.setItem('hfd_sb_style', v); } catch { /* ignore */ } };
  const pickShots = (v: string) => {
    setShotsMode(v);
    try { localStorage.setItem('hfd_sb_shots', v); } catch { /* ignore */ }
    setLocal((p) => (p ? { ...p, items: ensureMore(p.items, v) } : p));
  };
  const pickStory = (v: boolean) => { setStory(v); try { localStorage.setItem('hfd_sb_story', v ? '1' : '0'); } catch { /* ignore */ } };
  const setMore = (i: number, k: number, v: string) => {
    edited.current.add(local.items[i].sceneIndex);
    setLocal((p) => (p ? { ...p, items: p.items.map((it, j) => (j === i ? { ...it, more: (it.more || []).map((m, q) => (q === k ? v : m)) } : it)) } : p));
  };
  const pickPeople = (v: boolean) => { setNoPeople(v); try { localStorage.setItem('hfd_sb_nopeople', v ? '1' : '0'); } catch { /* ignore */ } };

  // دمج الدليل والنمط في وصف كل مشهد (آمن للتكرار: يزيل الدمج السابق أولاً)
  const merge = () => {
    const cur = sbParts(local.guide, styleId, noPeople);
    const old = local.merged;
    local.items.forEach((it) => edited.current.add(it.sceneIndex));
    const ap = (t: string) => sbApply(old ? sbStrip(t, old.pre, old.suf) : t, cur.pre, cur.suf);
    setLocal((p) => (p ? {
      ...p,
      merged: cur,
      items: p.items.map((it) => ({ ...it, prompt: ap(it.prompt), more: it.more?.map(ap) }))
    } : p));
    setNote(ar ? `🔗 دُمج الدليل والنمط في ${local.items.length} مشهد ✓` : `🔗 Guide + style merged into ${local.items.length} scenes ✓`);
    setTimeout(() => setNote(''), 2500);
  };

  const generate = () => {
    persist();
    abortRef.current?.abort();
    const cur = sbParts(local.guide, styleId, noPeople);
    const old = local.merged;
    // دمج قديم بدليل/نمط مختلف عن الحالي: نزيله ليُضاف الحالي مرة واحدة عند التوليد
    const items = old && (old.pre !== cur.pre || old.suf !== cur.suf)
      ? local.items.map((it) => ({ ...it, prompt: sbStrip(it.prompt, old.pre, old.suf), more: it.more?.map((t) => sbStrip(t, old.pre, old.suf)) }))
      : local.items;
    onGenerate({ ...local, items, style: styleId, noPeople, merged: undefined });
  };

  const n = local.items.reduce((a, it) => a + 1 + (it.more?.length || 0), 0);
  const running = status === 'running';

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/70" dir={ar ? 'rtl' : 'ltr'}>
      <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-t-3xl sm:rounded-3xl p-4 flex flex-col gap-3 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-white font-bold text-base">
            <span>🎬</span>
            <span>{ar ? 'معاينة الستوري بورد' : 'Storyboard preview'}</span>
          </div>
          <button type="button" onClick={close} className="w-9 h-9 rounded-full bg-zinc-800 text-zinc-300 text-lg active:scale-95" aria-label="close">✕</button>
        </div>

        <div className={`rounded-xl border px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
          running ? 'bg-purple-950/50 border-purple-700/60 text-purple-100'
            : status === 'error' ? 'bg-rose-950/50 border-rose-700/60 text-rose-100'
              : status === 'done' ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-100'
                : 'bg-zinc-900 border-zinc-700 text-zinc-300'
        }`}>
          <span className="font-bold leading-snug min-w-0 flex-1 [overflow-wrap:anywhere]">
            {running
              ? (ar ? `🎬 المخرج يحلّل النص… ${secs} ث` : `🎬 Director is analysing… ${secs}s`)
              : status === 'done'
                ? (ar ? '✓ اكتمل التحليل' : '✓ Analysis complete')
                : status === 'error'
                  ? `⚠️ ${msg} — ${ar ? 'الأوصاف المحلية جاهزة' : 'local prompts are ready'}`
                  : local.restored
                    ? (ar ? '↩ استُرجعت المسودة بعد إعادة تحميل الصفحة' : '↩ Draft restored after page reload')
                    : (msg || (ar ? 'أوصاف محلية جاهزة' : 'Local prompts ready'))}
          </span>
          {running ? (
            <button type="button" onClick={() => abortRef.current?.abort()} className="shrink-0 px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold active:scale-95">
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => analyse(local.items, local.islamic)}
              className="shrink-0 px-2 py-1 rounded-lg bg-zinc-800 border border-zinc-600 text-zinc-100 text-[11px] font-bold active:scale-95"
            >
              {ar ? '🔄 تحليل' : '🔄 Analyse'}
            </button>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <div className="text-[11px] text-zinc-400 font-bold">{ar ? '🖥 خادم التحليل' : '🖥 Analysis server'}</div>
          <div className="grid grid-cols-4 gap-1">
            {[
              { id: 'auto', t: ar ? 'تلقائي' : 'Auto' },
              { id: 'pollinations', t: 'Pollinations' },
              { id: 'cloudflare', t: 'Cloudflare' },
              { id: 'gemini', t: 'Gemini' }
            ].map((s) => (
              <button key={s.id} type="button" aria-pressed={server === s.id} disabled={running}
                onClick={() => { setServer(s.id); try { localStorage.setItem('hfd_sb_server', s.id); } catch { /* ignore */ } }}
                className={`min-h-[34px] px-0.5 rounded-lg border text-[10px] font-bold truncate disabled:opacity-40 active:scale-95 ${server === s.id ? 'bg-sky-700 border-sky-400 text-white' : 'bg-zinc-900 border-zinc-700 text-zinc-300'}`}>
                {s.t}
              </button>
            ))}
          </div>
          <div className="text-[10px] text-zinc-500">{ar ? 'تلقائي: Pollinations ثم Cloudflare ثم Gemini (احتياطي). Gemini يستهلك من حصتك.' : 'Auto: Pollinations → Cloudflare → Gemini (fallback).'}</div>
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={saveNow} disabled={running} className="flex-1 min-h-[40px] rounded-xl bg-emerald-700 text-white text-xs font-bold disabled:opacity-40 active:scale-95">
            {ar ? '💾 حفظ الأوصاف' : '💾 Save prompts'}
          </button>
          <button type="button" onClick={() => setShowLib((v) => !v)} className="flex-1 min-h-[40px] rounded-xl bg-zinc-800 border border-zinc-600 text-zinc-100 text-xs font-bold active:scale-95">
            {ar ? `📂 المحفوظات (${lib.length})` : `📂 Saved (${lib.length})`}
          </button>
        </div>
        {note && <div className="text-[11px] text-emerald-300 font-bold">{note}</div>}
        {showLib && (
          <div className="rounded-xl bg-zinc-900 border border-zinc-700 p-2 flex flex-col gap-1.5">
            {lib.length === 0 && <div className="text-[11px] text-zinc-400">{ar ? 'لا توجد مجموعات محفوظة بعد' : 'Nothing saved yet'}</div>}
            {lib.map((e) => (
              <div key={e.key} className="flex items-center gap-2 rounded-lg bg-zinc-950 border border-zinc-800 p-2">
                <div className="min-w-0 flex-1 text-[11px]">
                  <div className="truncate text-zinc-200 font-bold" dir="auto">{e.title || '—'}</div>
                  <div className="text-zinc-500">{ar ? `المشاهد: ${e.count} · ` : `${e.count} scenes · `}{new Date(e.savedAt).toLocaleString()}</div>
                </div>
                <button type="button" onClick={() => openEntry(e)} className="shrink-0 px-2 py-1 rounded-lg bg-purple-600 text-white text-[11px] font-bold active:scale-95">{ar ? 'فتح' : 'Open'}</button>
                <button type="button" onClick={() => setLib(sbLibDelete(e.key))} className="shrink-0 w-8 h-8 rounded-lg bg-rose-900/60 text-rose-200 active:scale-95" aria-label="delete">🗑</button>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-xl bg-zinc-900 border border-zinc-700 p-2 flex flex-col gap-2">
          <div className="text-[11px] text-zinc-400 font-bold">{ar ? 'النمط البصري' : 'Visual style'}</div>
          <select value={styleId} onChange={(e) => pickStyle(e.target.value)} className="w-full min-h-[40px] rounded-lg bg-zinc-950 border border-zinc-700 text-zinc-100 text-xs px-2">
            {VISUAL_STYLES.map((s) => (<option key={s.id} value={s.id}>{s.icon} {ar ? s.ar : s.fr}</option>))}
          </select>
          <label className="flex items-center gap-2 text-[11px] text-zinc-300">
            <input type="checkbox" checked={noPeople} onChange={(e) => pickPeople(e.target.checked)} />
            {ar ? 'بلا أشخاص في الصور' : 'No people in images'}
          </label>
          {!noPeople && <div className="text-[10px] text-amber-300">{ar ? 'عند السماح بالأشخاص يضع المخرج وصفاً ثابتاً للشخصيات في الدليل (يلزم 🔄 تحليل). في المحتوى الإسلامي: بلا أنبياء أو صحابة، وبلا وجوه واضحة.' : 'With people allowed the director writes fixed character descriptions in the guide (re-analyse needed).'}</div>}
          <label className="flex items-center gap-2 text-[11px] text-zinc-300">
            <input type="checkbox" checked={story} onChange={(e) => pickStory(e.target.checked)} />
            {ar ? 'سرد القصة حرفياً (بدل الصور الرمزية) — يلزم 🔄 تحليل' : 'Literal story shots (re-analyse needed)'}
          </label>
          <select value={shotsMode} onChange={(e) => pickShots(e.target.value)} className="w-full min-h-[36px] rounded-lg bg-zinc-950 border border-zinc-700 text-zinc-100 text-xs px-2">
            <option value="auto">{ar ? '🎞 لقطات تلقائية (≈7.5 ث للقطة، حتى 3)' : '🎞 Auto shots (≈7.5 s each, up to 3)'}</option>
            <option value="1">{ar ? '🖼 لقطة واحدة لكل مشهد' : '🖼 One shot per scene'}</option>
            {SB_SEC_CHOICES.map((n) => (<option key={n} value={`sec:${n}`}>{ar ? `⏱ صورة كل ${n} ث (حتى 6 للمشهد)` : `⏱ One image every ${n} s (up to 6 per scene)`}</option>))}
          </select>
          {local && (() => {
            const n = local.items.reduce((a, it) => a + shotCount(it, shotsMode), 0);
            const cap = Math.floor(CF_DAILY_NEURONS / NEURONS_PER_IMAGE);
            const over = n > cap;
            return (
              <div className={`text-[10px] ${over ? 'text-amber-300' : 'text-zinc-400'}`}>
                {ar ? `≈ ${n} صورة ≈ ${n * NEURONS_PER_IMAGE} Neuron من ${CF_DAILY_NEURONS} يومياً (Cloudflare، تقدير).` : `≈ ${n} images ≈ ${n * NEURONS_PER_IMAGE} of ${CF_DAILY_NEURONS} daily Neurons (Cloudflare, estimate).`}
                {over ? (ar ? ` الزائد عن ≈${cap} صورة يمرّ إلى Pollinations (صورة كل ≈45 ث) في وضع «تلقائي»، ويتوقف في وضع Cloudflare فقط.` : ` Beyond ≈${cap} images falls to Pollinations (≈45 s each) in auto mode, and stops in Cloudflare-only mode.`) : ''}
              </div>
            );
          })()}
          <button type="button" onClick={merge} disabled={running} className="min-h-[40px] rounded-xl bg-sky-700 text-white text-xs font-bold disabled:opacity-40 active:scale-95">
            {ar ? '🔗 دمج الدليل والنمط في كل المشاهد' : '🔗 Merge guide + style into all scenes'}
          </button>
        </div>

        <div className="flex flex-col gap-1">
          <div className="text-[11px] text-zinc-400 font-bold">{ar ? 'الدليل البصري (يُلصق في كل مشهد)' : 'Visual guide (added to every scene)'}</div>
          <textarea
            dir="ltr"
            value={local.guide}
            onChange={(e) => {
              guideEdited.current = true;
              const v = e.target.value;
              setLocal((p) => (p ? { ...p, guide: v } : p));
            }}
            rows={2}
            className="w-full rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs p-2"
          />
        </div>

        {local.items.map((it, i) => (
          <div key={it.sceneIndex} className="rounded-xl bg-zinc-900 border border-zinc-800 p-2 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
              <span className="font-bold text-purple-300">#{it.sceneIndex} {it.timeRange || ''}</span>
              <span className="truncate">{[it.shot, it.subject].filter(Boolean).join(' · ')}</span>
            </div>
            <div className="text-[11px] text-zinc-500 line-clamp-2" dir="auto">{it.sentenceText}</div>
            <textarea
              dir="ltr"
              value={it.prompt}
              onChange={(e) => setPrompt(i, e.target.value)}
              rows={3}
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 text-zinc-100 text-xs p-2"
            />
            {(it.more || []).map((mv, k) => (
              <textarea
                key={k}
                dir="ltr"
                value={mv}
                onChange={(e) => setMore(i, k, e.target.value)}
                rows={2}
                placeholder={ar ? `لقطة ${k + 2}` : `Shot ${k + 2}`}
                className="w-full rounded-lg bg-zinc-950 border border-sky-800 text-zinc-100 text-xs p-2"
              />
            ))}
            <button
              type="button"
              onClick={() => cycleAlt(i)}
              disabled={it.alt.length === 0}
              className="self-end min-h-[32px] px-3 rounded-lg text-[11px] font-bold bg-zinc-800 text-zinc-200 border border-zinc-700 disabled:opacity-40 active:scale-95"
            >
              {ar ? '🔁 وصف بديل' : '🔁 Alt prompt'}
            </button>
          </div>
        ))}

        <div className="text-[11px] text-zinc-500">
          {ar
            ? `${n} صورة عبر Flux. بلا مفتاح Pollinations ≈ ${Math.ceil((n * 46) / 60)} دقيقة. التعديل هنا مجاني.`
            : `${n} Flux images. Without a Pollinations key ≈ ${Math.ceil((n * 46) / 60)} min. Editing here is free.`}
        </div>

        <button
          type="button"
          onClick={generate}
          className="w-full min-h-[48px] rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm active:scale-95 transition-all shadow-md"
        >
          {ar ? '🎨 توليد الصور' : '🎨 Generate images'}
        </button>
      </div>
    </div>,
    document.body
  );
}
