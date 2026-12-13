import React, { useEffect, useRef, useState } from 'react';
import { X, Languages, Square } from 'lucide-react';
import { useAwake } from '../services/keepAwake';
import { androidVoiceEngine } from '../services/androidVoiceEngine';
import { saveText } from '../services/textBackupStore';
import { TrEngineChips } from './TrEngineChips';
import { TrEngine, loadTrEngine, saveTrEngine, freeTyped, GOOGLE_TARGET, cancelTyped } from '../services/transcriptTranslateService';

type Target = 'ar_standard' | 'ar_morocco' | 'ar_egypt' | 'ar_saudi' | 'fr' | 'en' | 'nl_be';
const TARGETS: { id: Target; ico: string; ar: string; en: string }[] = [
  { id: 'ar_standard', ico: '🇸🇦', ar: 'فصحى', en: 'MSA' },
  { id: 'ar_morocco', ico: '🇲🇦', ar: 'دارجة', en: 'Darija' },
  { id: 'ar_egypt', ico: '🇪🇬', ar: 'مصري', en: 'Egyptian' },
  { id: 'ar_saudi', ico: '🇸🇦', ar: 'خليجي', en: 'Gulf' },
  { id: 'fr', ico: '🇫🇷', ar: 'Français', en: 'Français' },
  { id: 'en', ico: '🇬🇧', ar: 'English', en: 'English' },
  { id: 'nl_be', ico: '🇧🇪', ar: 'Vlaams', en: 'Vlaams' }
];
const ENG_NAME: Record<TrEngine, string> = { auto: 'تلقائي', google: 'Google', poll: 'Pollinations', gemini: 'Gemini' };
const ENG_NOTE: Record<TrEngine, [string, string]> = {
  auto: ['Google المجاني ثم Gemini عند الفشل (اللهجات: Pollinations ثم Gemini)', 'Free Google, then Gemini (dialects: Pollinations)'],
  google: ['Google فقط: فصحى/فرنسية/إنجليزية بلا لهجات', 'Google only: no dialects'],
  poll: ['Pollinations فقط (مجاني، يدعم اللهجات)', 'Pollinations only (free, dialects)'],
  gemini: ['Gemini فقط (يستهلك الحصة)', 'Gemini only (uses quota)']
};
const MODE_KEY = 'hfd_tr_mode';
type CmpRow = { eng: 'google' | 'poll' | 'gemini'; state: 'wait' | 'run' | 'ok' | 'err'; text: string; secs: number };

interface Props {
  isOpen: boolean;
  onClose: () => void;
  lang: string;
  isDarkMode: boolean;
  getText: () => string;
  onApply: (text: string, target: Target | null) => void;
}

export const TranslateModal: React.FC<Props> = ({ isOpen, onClose, lang, isDarkMode, getText, onApply }) => {
  const ar = lang === 'ar';
  const [mode, setMode] = useState<'full' | 'instant'>(() => { try { return localStorage.getItem(MODE_KEY) === 'instant' ? 'instant' : 'full'; } catch { return 'full'; } });
  const [eng, setEng] = useState<TrEngine>(() => loadTrEngine());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [err, setErr] = useState('');
  const [res, setRes] = useState<{ eng: TrEngine; secs: number; from: number; to: number; warn: string } | null>(null);
  const [orig, setOrig] = useState<string | null>(null);
  const [cmpOn, setCmpOn] = useState(false);
  const [cmp, setCmp] = useState<CmpRow[] | null>(null);
  const runRef = useRef(0);

  useEffect(() => {
    const h = () => setEng(loadTrEngine());
    window.addEventListener('hfd_tr_engine', h);
    return () => window.removeEventListener('hfd_tr_engine', h);
  }, []);
  useEffect(() => {
    if (!busy) { setElapsed(0); return; }
    const t0 = Date.now();
    const iv = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(iv);
  }, [busy]);
  useEffect(() => () => { runRef.current++; cancelTyped(); }, []);

  useAwake(busy);
  if (!isOpen) return null;

  const card = isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const sub = isDarkMode ? 'text-slate-400' : 'text-slate-500';
  const box = isDarkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200';

  const pickMode = (m: 'full' | 'instant') => { setMode(m); try { localStorage.setItem(MODE_KEY, m); } catch { /* ignore */ } };
  const stop = () => { runRef.current++; cancelTyped(); setBusy(false); setMsg(''); setErr(ar ? 'أُوقفت الترجمة.' : 'Stopped.'); };
  const close = () => { if (busy) stop(); onClose(); };

  const go = async (target: Target) => {
    const text = getText().trim();
    if (!text) { setErr(ar ? 'اكتب نصاً أولاً.' : 'Write some text first.'); return; }
    const id = ++runRef.current;
    const e0 = loadTrEngine();
    const t0 = Date.now();
    setBusy(true); setErr(''); setRes(null); setCmp(null); setMsg('');
    saveText(text, 'auto', ar ? 'النص الأصلي قبل الترجمة' : 'Original before translation').catch(() => {});
    let wake: any = null;
    try { wake = await (navigator as any).wakeLock?.request('screen'); } catch { /* ignore */ }
    try {
      let out = '';
      let warn = '';
      if (mode === 'full') {
        const r = await androidVoiceEngine.translateFullLiteralText({
          text,
          targetLanguage: target,
          onProgress: (m) => { if (runRef.current === id) setMsg(m); }
        });
        out = r.translatedText;
        if (r.isPotentiallyIncomplete) warn = r.warningMessage || (ar ? 'قد تكون الترجمة غير مكتملة' : 'May be incomplete');
      } else {
        out = await androidVoiceEngine.translateText(text, target);
      }
      if (runRef.current !== id) return;
      if (!out.trim()) throw new Error(ar ? 'رد فارغ من المحرك.' : 'Empty reply.');
      setOrig(text);
      onApply(out, target);
      setRes({ eng: e0, secs: Math.round((Date.now() - t0) / 1000), from: text.length, to: out.length, warn });
    } catch (e: any) {
      if (runRef.current === id) setErr(e?.message || (ar ? 'تعذّرت الترجمة.' : 'Translation failed.'));
    } finally {
      try { wake?.release?.(); } catch { /* ignore */ }
      if (runRef.current === id) setBusy(false);
    }
  };

  // مقارنة بين المحركات على أول فقرة فقط (≤500 حرف): Google + Pollinations + Gemini (طلب واحد لكل منها)
  const compare = async (target: Target) => {
    const full = getText().trim();
    if (!full) { setErr(ar ? 'اكتب نصاً أولاً.' : 'Write some text first.'); return; }
    let sample = full.slice(0, 500);
    if (full.length > 500) { const cut = Math.max(sample.lastIndexOf('\n'), sample.lastIndexOf('.'), sample.lastIndexOf('؟'), sample.lastIndexOf('?')); if (cut > 150) sample = sample.slice(0, cut + 1); }
    const id = ++runRef.current;
    const order: CmpRow['eng'][] = ['google', 'poll', 'gemini'];
    let rows: CmpRow[] = order.map((e) => ({ eng: e, state: 'wait', text: '', secs: 0 }));
    setBusy(true); setErr(''); setRes(null); setCmp(rows); setCmpOn(false);
    const upd = (i: number, p: Partial<CmpRow>) => { rows = rows.map((r, k) => (k === i ? { ...r, ...p } : r)); if (runRef.current === id) setCmp(rows); };
    for (let i = 0; i < order.length; i++) {
      if (runRef.current !== id) return;
      const e = order[i];
      upd(i, { state: 'run' });
      const t0 = Date.now();
      try {
        let out = '';
        if (e === 'gemini') out = await androidVoiceEngine.translateText(sample, target, 'gemini');
        else {
          if (e === 'google' && !GOOGLE_TARGET[target]) throw new Error(ar ? 'لا يدعم هذه اللهجة' : 'No dialect support');
          const r = await freeTyped(sample, target, e);
          if (r.failed) throw new Error(r.reason || (ar ? 'فشل' : 'failed'));
          out = r.text;
        }
        upd(i, { state: 'ok', text: out, secs: Math.round((Date.now() - t0) / 100) / 10 });
      } catch (x: any) {
        upd(i, { state: 'err', text: String(x?.message || x).slice(0, 140), secs: Math.round((Date.now() - t0) / 100) / 10 });
      }
    }
    if (runRef.current === id) setBusy(false);
  };

  const undo = () => { if (orig !== null) { onApply(orig, null); setOrig(null); setRes(null); } };

  const segBtn = (on: boolean) => `flex-1 py-1.5 rounded-lg text-[11px] font-black ${on ? 'bg-emerald-600 text-white' : (isDarkMode ? 'text-slate-300' : 'text-slate-600')}`;

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-slate-950/90">
      <div className={`w-full h-[100dvh] max-w-2xl flex flex-col border-x shadow-2xl overflow-hidden ${card}`}>
        <div style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 8px)' }} className="flex items-center justify-between gap-2 px-3 pb-2 border-b border-slate-700/30 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Languages className="w-4 h-4 text-emerald-500 shrink-0" />
            <h3 className="text-sm font-extrabold truncate whitespace-nowrap">{ar ? 'ترجمة النص' : 'Translate text'}</h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={close} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-500/20" title={ar ? 'إغلاق' : 'Close'}><X className="w-4 h-4" /></button>
          </div>
        </div>

        <div style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }} className="flex-1 overflow-y-auto p-3 space-y-3">
          <TrEngineChips ar={ar} isDarkMode={isDarkMode} />
          <div className={`text-[10px] font-bold ${sub}`}>{ENG_NOTE[eng][ar ? 0 : 1]}</div>

          <div className={`flex items-center gap-1 p-0.5 rounded-lg border ${box}`}>
            <button type="button" className={segBtn(mode === 'full')} onClick={() => pickMode('full')}>📜 {ar ? 'كاملة' : 'Full'}</button>
            <button type="button" className={segBtn(mode === 'instant')} onClick={() => pickMode('instant')}>⚡ {ar ? 'فورية' : 'Instant'}</button>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {TARGETS.map((x) => (
              <button
                key={x.id}
                type="button"
                disabled={busy}
                onClick={() => (cmpOn ? compare(x.id) : go(x.id))}
                className={`py-3 rounded-xl border text-xs font-black leading-tight active:scale-95 disabled:opacity-40 ${box} ${cmpOn ? '!border-amber-500' : ''}`}
              >
                <div className="text-base leading-none">{x.ico}</div>
                <div className="mt-0.5 truncate px-0.5">{ar ? x.ar : x.en}</div>
              </button>
            ))}
            <button
              type="button"
              disabled={busy}
              onClick={() => setCmpOn((v) => !v)}
              title={ar ? 'مقارنة المحركات الثلاثة على أول فقرة' : 'Compare 3 engines on the first paragraph'}
              className={`py-3 rounded-xl border text-xs font-black leading-tight active:scale-95 disabled:opacity-40 ${cmpOn ? 'bg-amber-500 text-slate-950 border-amber-400' : box}`}
            >
              <div className="text-base leading-none">⚖</div>
              <div className="mt-0.5">{ar ? 'مقارنة' : 'Compare'}</div>
            </button>
          </div>
          {cmpOn && <div className="text-[10px] font-bold text-amber-500">{ar ? 'اختر اللغة لمقارنة المحركات على أول فقرة (≤500 حرف؛ 3 طلبات، منها طلب Gemini واحد).' : 'Pick a language to compare on the first paragraph (3 requests, 1 Gemini).'}</div>}

          {busy && (
            <div className={`flex items-center gap-2 p-2 rounded-xl border ${box}`}>
              <div className="w-3.5 h-3.5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin shrink-0" />
              <span className="flex-1 min-w-0 text-[11px] font-bold truncate">{msg || (ar ? `جارٍ الترجمة بمحرك ${ENG_NAME[eng]}...` : 'Translating...')} · {elapsed}{ar ? 'ث' : 's'}</span>
              <button type="button" onClick={stop} className="shrink-0 px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-black flex items-center gap-1 active:scale-95">
                <Square className="w-3 h-3" fill="currentColor" />{ar ? 'إيقاف' : 'Stop'}
              </button>
            </div>
          )}

          {err && <div className={`p-2 rounded-xl border text-[11px] font-bold ${isDarkMode ? 'bg-rose-950/50 border-rose-800 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>{err}</div>}

          {res && (
            <div className={`p-2 rounded-xl border space-y-1.5 ${res.warn ? (isDarkMode ? 'bg-amber-950/40 border-amber-600/50' : 'bg-amber-50 border-amber-300') : (isDarkMode ? 'bg-emerald-950/40 border-emerald-700/50' : 'bg-emerald-50 border-emerald-300')}`}>
              <div className="text-[11px] font-black">{res.warn ? '⚠️' : '✓'} {ENG_NAME[res.eng]} · {res.secs}{ar ? 'ث' : 's'} · {res.from} → {res.to} {ar ? 'حرف' : 'chars'}</div>
              {res.warn && <div className="text-[11px] font-bold text-amber-500">{res.warn.replace(/^⚠️?\s*/, '')}</div>}
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={undo} className={`flex-1 py-1.5 rounded-lg border text-[11px] font-black ${box}`}>↩ {ar ? 'استرجاع الأصل' : 'Restore original'}</button>
                <button type="button" onClick={close} className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black">{ar ? 'تم' : 'Done'}</button>
              </div>
            </div>
          )}

          {cmp && (
            <div className="space-y-1.5">
              {cmp.map((r) => (
                <div key={r.eng} className={`p-2 rounded-xl border ${box}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black">{r.eng === 'google' ? '🌐 Google' : r.eng === 'poll' ? '🌸 Pollinations' : '✨ Gemini'}{r.state === 'ok' || r.state === 'err' ? ` · ${r.secs}${ar ? 'ث' : 's'}` : ''}</span>
                    {r.state === 'ok' && (
                      <button type="button" onClick={() => { saveTrEngine(r.eng); setCmp(null); }} className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-black">{ar ? 'اعتمد' : 'Use'}</button>
                    )}
                  </div>
                  <div dir="auto" className={`mt-1 text-xs leading-relaxed whitespace-pre-wrap max-h-56 overflow-y-auto ${r.state === 'err' ? 'text-rose-400' : ''}`}>
                    {r.state === 'wait' ? '…' : r.state === 'run' ? (ar ? 'جارٍ…' : 'Running…') : r.text}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
