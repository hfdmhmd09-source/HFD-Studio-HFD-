import React, { useEffect, useRef, useState } from 'react';
import { fetchT } from '../services/safeSignal';
import { Play, Square, BookOpen, X } from 'lucide-react';
import type { VoiceEngineMode } from './VoiceEnginePlus';
import { readTtsServer, SERVER_SHORT } from './TtsServerSheet';
import { splitSmart } from '../services/safeSplit';

export interface EdgePick { target: string; voice: string }
interface CatVoice { id: string; label: string }
interface CatLang { target: string; label: string; sample: string; voices: CatVoice[] }
interface Entry { from: string; to: string }

const PICK_KEY = 'hfd_edge_pick';
const ENGINE_LABEL: Record<string, string> = { edge: 'Edge', polly: 'Amazon Polly', google: 'Google', azure: 'Azure', cloudflare: 'Cloudflare' };
// اختيار الصوت لكل خادم على حدة (تلقائي وEdge يشتركان في المفتاح القديم)
const pickKey = () => { const s = readTtsServer(); return s === 'auto' || s === 'edge' ? PICK_KEY : `${PICK_KEY}_${s}`; };
const DICT_KEY = 'hfd_pron_dict';
const TASH_KEY = 'hfd_auto_tashkeel';

export const readEdgePick = (): EdgePick | null => {
  try {
    const r = JSON.parse(localStorage.getItem(pickKey()) || 'null');
    return r && typeof r.target === 'string' && typeof r.voice === 'string' ? r : null;
  } catch { return null; }
};
export const saveEdgePick = (p: EdgePick | null) => {
  try { if (p) localStorage.setItem(pickKey(), JSON.stringify(p)); else localStorage.removeItem(pickKey()); } catch { /* ignore */ }
};
const readDict = (): Entry[] => {
  try {
    const r = JSON.parse(localStorage.getItem(DICT_KEY) || '[]');
    return Array.isArray(r) ? r.filter((e) => e && typeof e.from === 'string' && typeof e.to === 'string') : [];
  } catch { return []; }
};
const saveDict = (d: Entry[]) => { try { localStorage.setItem(DICT_KEY, JSON.stringify(d)); } catch { /* ignore */ } };
const readTash = (): boolean => { try { return localStorage.getItem(TASH_KEY) === '1'; } catch { return false; } };

// ---------- قاموس النطق: الكلمة كاملة، ويتجاهل التشكيل في الأصل ----------
const TASH = '\\u064B-\\u065F\\u0670\\u0640';
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function applyPronunciation(text: string, dict: Entry[]): string {
  const list = dict.filter((e) => e.from.trim() && e.to.trim()).sort((a, b) => b.from.length - a.from.length);
  let out = text;
  for (const e of list) {
    const base = e.from.trim().replace(new RegExp(`[${TASH}]`, 'g'), '');
    if (!base) continue;
    const body = Array.from(base).map(escRe).join(`[${TASH}]*`);
    try {
      out = out.replace(new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])${body}[${TASH}]*(?![\\p{L}\\p{N}])`, 'giu'), (_m, p) => p + e.to.trim());
    } catch { /* نمط غير صالح: نتخطاه */ }
  }
  return out;
}

// ---------- تشكيل تلقائي مجاني (Pollinations عبر الخادم) ----------
const AR = /[-ۿ]/;
const tashCache = new Map<string, string>();

function pieces(text: string, max = 1000): string[] {
  const out: string[] = [];
  let cur = '';
  for (const s of splitSmart(text, { after: '.!?؟…\n' })) {
    if (cur && cur.length + s.length > max) { out.push(cur); cur = ''; }
    cur += s;
    while (cur.length > max * 1.5) { out.push(cur.slice(0, max)); cur = cur.slice(max); }
  }
  if (cur) out.push(cur);
  return out;
}

async function diacritizeOne(p: string, signal?: AbortSignal): Promise<string> {
  if (!AR.test(p)) return p;
  const hit = tashCache.get(p);
  if (hit) return hit;
  try {
    const r = await fetch('/api/diacritize', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: p }), signal
    });
    const j = await r.json().catch(() => null);
    if (j && typeof j.text === 'string' && j.text.trim()) {
      const res = j.text.trimEnd() + p.slice(p.trimEnd().length);
      tashCache.set(p, res);
      return res;
    }
  } catch (e: any) {
    if (e?.name === 'AbortError') throw e;
  }
  return p;
}

/** خطّافات النطق للمحرك: القاموس (للمحركين) والتشكيل (لـ Edge العربي فقط). تُقرأ طازجة عند كل توليد */
export function speechHooks(signal?: AbortSignal) {
  const dict = readDict();
  const tash = readTash();
  return {
    transform: dict.length ? (t: string) => applyPronunciation(t, dict) : undefined,
    edgePre: tash
      ? async (t: string, target: string) => {
          if (!/^ar/.test(target) || !AR.test(t)) return t;
          const letters = (t.match(/[ء-ي]/g) || []).length;
          const marks = (t.match(/[ً-ْ]/g) || []).length;
          if (letters && marks / letters > 0.3) return t; // مشكَّل أصلاً
          const out: string[] = [];
          for (const p of pieces(t)) out.push(await diacritizeOne(p, signal));
          return out.join('');
        }
      : undefined
  };
}

interface Props {
  engine: VoiceEngineMode;
  pick: EdgePick | null;
  setPick: (p: EdgePick | null) => void;
  ar: boolean;
  isDarkMode: boolean;
  server?: string;
}

export const VoiceExtras = ({ engine, pick, setPick, ar, isDarkMode, server = 'auto' }: Props) => {
  // كل الهوكس قبل أي return مبكر
  const [cat, setCat] = useState<CatLang[] | null>(null);
  const [err, setErr] = useState(false);
  const [playing, setPlaying] = useState('');
  const [note, setNote] = useState('');
  const [dictOpen, setDictOpen] = useState(false);
  const [dict, setDict] = useState<Entry[]>(readDict);
  const [tash, setTash] = useState<boolean>(readTash);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());
  const [last, setLast] = useState<string>(() => { try { return localStorage.getItem('hfd_tts_free_last') || ''; } catch { return ''; } });
  useEffect(() => {
    const h = (e: Event) => setLast(String((e as CustomEvent).detail || ''));
    window.addEventListener('hfd-tts-engine', h);
    return () => window.removeEventListener('hfd-tts-engine', h);
  }, []);

  const load = () => {
    setErr(false);
    fetchT('/api/tts-edge-catalog?server=' + (server === 'auto' ? '' : server), {}, 20000)
      .then((r) => r.json())
      .then((j) => { if (Array.isArray(j) && j.length) setCat(j); else setErr(true); })
      .catch(() => setErr(true));
  };
  useEffect(() => { if (engine !== 'gemini') { setCat(null); load(); } }, [engine, server]);
  // اختيار محفوظ لا يوجد في كتالوج هذا الخادم (لغة/لهجة غير مدعومة): يُمسح
  useEffect(() => { if (cat && pick && !cat.some((l) => l.target === pick.target)) setPick(null); }, [cat]);
  useEffect(() => () => {
    try { audioRef.current?.pause(); } catch { /* ignore */ }
    cacheRef.current.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  if (engine === 'gemini') return null;

  const stop = () => { try { audioRef.current?.pause(); } catch { /* ignore */ } audioRef.current = null; setPlaying(''); };
  const play = async (key: string, text: string, target: string, voice: string) => {
    if (playing === key) { stop(); return; }
    stop();
    setPlaying(key);
    setNote('');
    try {
      const ck = `${server}|${target}|${voice}|${text}`;
      let url = cacheRef.current.get(ck);
      if (!url) {
        const r = await fetch('/api/tts-edge', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, target, voice, provider: server === 'auto' ? undefined : server })
        });
        const ty = r.headers.get('content-type') || '';
        if (!r.ok || !ty.includes('audio')) {
          let m = '';
          try { m = ty.includes('json') ? String((await r.json())?.error || '') : ''; } catch { /* ignore */ }
          throw new Error(m || `(${r.status})`);
        }
        const eg = r.headers.get('x-tts-engine') || '';
        if (eg) {
          setLast(eg);
          try { localStorage.setItem('hfd_tts_free_last', eg); } catch { /* ignore */ }
          if (eg !== 'edge') setNote(ar ? `العيّنة من ${ENGINE_LABEL[eg] || eg}: الصوت تقريبي واللهجة غير مدعومة.` : `Sample from ${ENGINE_LABEL[eg] || eg}: approximate voice, no dialects.`);
        }
        url = URL.createObjectURL(await r.blob());
        cacheRef.current.set(ck, url);
      }
      const a = new Audio(url);
      audioRef.current = a;
      a.onended = () => { if (audioRef.current === a) setPlaying(''); };
      await a.play();
    } catch (e: any) {
      setPlaying('');
      setNote((ar ? 'تعذّر تشغيل العيّنة: ' : 'Sample failed: ') + String(e?.message || e).slice(0, 80));
    }
  };

  const lang = cat?.find((l) => l.target === pick?.target) || null;
  const box = isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50/70 border-slate-100';
  const field = `w-full rounded-xl border px-2.5 py-2 text-xs font-bold ${isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'}`;
  const showTash = !pick || pick.target.startsWith('ar');

  const addEntry = () => {
    const f = from.trim(), t = to.trim();
    if (!f || !t) return;
    const next = [...dict.filter((e) => e.from !== f), { from: f, to: t }];
    setDict(next); saveDict(next); setFrom(''); setTo('');
  };
  const delEntry = (f: string) => { const next = dict.filter((e) => e.from !== f); setDict(next); saveDict(next); };
  const entryTarget = (txt: string) => (AR.test(txt) ? (pick?.target.startsWith('ar') ? pick.target : 'ar_standard') : (pick?.target || 'fr'));

  return (
    <div className={`rounded-2xl border p-2.5 space-y-2 ${box}`} dir={ar ? 'rtl' : 'ltr'}>
      <div className="text-[11px] font-extrabold opacity-70">{ar ? `خيارات الخادم: ${SERVER_SHORT[server] || server}` : `Server options: ${SERVER_SHORT[server] || server}`}</div>
      {last && (
        <div className={`text-[10px] font-bold ${last === 'edge' || last === 'azure' || server !== 'auto' ? 'opacity-60' : 'text-amber-500'}`}>
          {ar ? `آخر محرك: ${ENGINE_LABEL[last] || last}` : `Last engine: ${ENGINE_LABEL[last] || last}`}
          {server === 'auto' && last !== 'edge' && last !== 'azure' && (ar ? ' — احتياطي مجاني: الصوت تقريبي واللهجات غير مدعومة. اختر خادماً من زر «مجاني».' : ' — free fallback: approximate voice, no dialects. Pick a server from the Free button.')}
        </div>
      )}

      {err && (
        <button type="button" onClick={load} className="w-full py-2 rounded-xl bg-amber-500 text-white text-xs font-black">
          {ar ? 'تعذّر تحميل الأصوات — إعادة المحاولة' : 'Could not load voices — retry'}
        </button>
      )}
      {!err && !cat && <div className="text-[11px] opacity-60">{ar ? 'جارٍ تحميل الأصوات…' : 'Loading voices…'}</div>}

      {cat && (
        <>
          <select
            className={field}
            value={pick?.target || ''}
            onChange={(e) => {
              const t = e.target.value;
              const l = cat.find((x) => x.target === t);
              setPick(t && l ? { target: t, voice: l.voices[0]?.id || '' } : null);
            }}
          >
            <option value="">{ar ? 'تلقائي (حسب النص والشخصية)' : 'Auto (by text & persona)'}</option>
            {cat.map((l) => <option key={l.target} value={l.target}>{l.label}</option>)}
          </select>

          {lang && pick && (
            <div className="flex items-center gap-2">
              {lang.voices.length > 0 ? (
                <select className={field} value={pick.voice} onChange={(e) => setPick({ target: pick.target, voice: e.target.value })}>
                  {lang.voices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
                </select>
              ) : (
                <div className={`${field} opacity-70`}>{ar ? 'صوت واحد لهذه اللغة' : 'Single voice for this language'}</div>
              )}
              <button
                type="button"
                onClick={() => play('pick', lang.sample, pick.target, pick.voice)}
                aria-label={ar ? 'عيّنة' : 'Sample'}
                className="shrink-0 w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center active:scale-95"
              >
                {playing === 'pick' ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              </button>
            </div>
          )}
        </>
      )}

      {showTash && (
        <button
          type="button"
          onClick={() => { const n = !tash; setTash(n); try { localStorage.setItem(TASH_KEY, n ? '1' : '0'); } catch { /* ignore */ } }}
          className={`w-full flex items-center justify-between gap-2 rounded-xl p-2.5 text-start ${isDarkMode ? 'bg-slate-900' : 'bg-white'}`}
        >
          <span className="flex flex-col text-xs">
            <span className="font-bold">{ar ? 'تشكيل تلقائي للنص العربي' : 'Auto diacritics for Arabic'}</span>
            <span className="text-[10px] opacity-70">{ar ? 'مجاني، يحسّن نطق Edge، ويبطئ التوليد قليلاً.' : 'Free, improves Edge pronunciation, a bit slower.'}</span>
          </span>
          <span className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-black text-white ${tash ? 'bg-emerald-600' : 'bg-slate-500'}`}>
            {tash ? (ar ? 'يعمل' : 'On') : (ar ? 'متوقف' : 'Off')}
          </span>
        </button>
      )}

      <button
        type="button"
        onClick={() => setDictOpen(true)}
        className={`w-full py-2.5 rounded-xl border text-xs font-black flex items-center justify-center gap-2 active:scale-[0.98] ${isDarkMode ? 'border-slate-700 text-slate-200' : 'border-slate-300 text-slate-700'}`}
      >
        <BookOpen className="w-4 h-4" />
        {ar ? `قاموس النطق (${dict.length})` : `Pronunciation dictionary (${dict.length})`}
      </button>

      {note && <div className="text-[10px] text-rose-500 font-bold">{note}</div>}

      {dictOpen && (
        <div className="fixed inset-0 z-[2000] bg-black/80 flex items-end sm:items-center justify-center p-3" onClick={() => setDictOpen(false)}>
          <div
            className={`w-full max-w-sm max-h-[85vh] overflow-y-auto rounded-3xl p-4 space-y-3 shadow-2xl ${isDarkMode ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-800'}`}
            dir={ar ? 'rtl' : 'ltr'}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">{ar ? 'قاموس النطق' : 'Pronunciation dictionary'}</h3>
              <button type="button" onClick={() => { stop(); setDictOpen(false); }}><X size={18} /></button>
            </div>
            <div className="text-[10px] opacity-70 leading-relaxed">
              {ar
                ? 'اكتب الكلمة كما تظهر في النص، ثم كيف تريدها أن تُنطق (مشكَّلة أو بكتابة صوتية). تُطبَّق على الكلمة كاملة فقط، فأضف الصيغ المختلفة (وبـ، ولـ…) كعناصر منفصلة. التشكيل في الأصل يُتجاهل.'
                : 'Type the word as it appears, then how it should sound (with diacritics or phonetic spelling). Whole words only: add variants as separate entries.'}
            </div>
            <div className="space-y-2">
              <input className={field} placeholder={ar ? 'الكلمة في النص' : 'Word in text'} value={from} onChange={(e) => setFrom(e.target.value)} />
              <input className={field} placeholder={ar ? 'كيف تُنطق' : 'How to pronounce'} value={to} onChange={(e) => setTo(e.target.value)} />
              <button type="button" onClick={addEntry} disabled={!from.trim() || !to.trim()} className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-black disabled:opacity-40">
                {ar ? 'إضافة' : 'Add'}
              </button>
            </div>
            <div className="space-y-1.5">
              {dict.length === 0 && <div className="text-[11px] opacity-60 text-center py-2">{ar ? 'لا توجد كلمات بعد' : 'No entries yet'}</div>}
              {dict.map((e) => (
                <div key={e.from} className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
                  <span className="flex-1 min-w-0 truncate font-bold">{e.from} <span className="opacity-50">→</span> {e.to}</span>
                  <button
                    type="button"
                    onClick={() => play('d:' + e.from, e.to, entryTarget(e.to), pick && pick.target === entryTarget(e.to) ? pick.voice : '')}
                    className="shrink-0 w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center"
                  >
                    {playing === 'd:' + e.from ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  </button>
                  <button type="button" onClick={() => delEntry(e.from)} className="shrink-0 w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center"><X size={14} /></button>
                </div>
              ))}
            </div>
            {note && <div className="text-[10px] text-rose-500 font-bold">{note}</div>}
          </div>
        </div>
      )}
    </div>
  );
};
