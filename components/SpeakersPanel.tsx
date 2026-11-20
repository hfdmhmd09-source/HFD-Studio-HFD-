import React, { useEffect, useMemo, useState } from 'react';
import type { VoiceEngineMode } from './VoiceEnginePlus';
import { SpkMode, SpkVoice, SpkQuotes, readSpkMode, saveSpkMode, readSpkVoices, saveSpkVoices, readSpkQuotes, saveSpkQuotes, readSpkDuo, saveSpkDuo, duoEligible, guessKind, SpkKind, parseSpeakers, syncActiveSpeakers, normName, GEM_VOICES, AYAH } from '../services/speakers';

interface Props { text: string; engine: VoiceEngineMode; target: string; ar: boolean; isDarkMode: boolean; server?: string }

const PITCHES: [string, string, string][] = [
  ['', 'الطبقة: تلقائي', 'Pitch: auto'], ['-4', 'أعمق جداً', 'Much lower'], ['-2', 'أعمق', 'Lower'],
  ['0', 'عادي', 'Normal'], ['2', 'أحدّ', 'Higher'], ['4', 'أحدّ جداً', 'Much higher']
];

// حوار متعدد المتكلمين + تمييز الآية والحديث: صوت وطبقة مستقلان لكل اسم
export const SpeakersPanel = ({ text, engine, target, ar, isDarkMode, server }: Props) => {
  // كل الهوكس قبل أي return مبكر
  const [mode, setMode] = useState<SpkMode>(readSpkMode);
  const [quotes, setQuotes] = useState<SpkQuotes>(readSpkQuotes);
  const [saved, setSaved] = useState<Record<string, SpkVoice>>(readSpkVoices);
  const [duo, setDuo] = useState<boolean>(readSpkDuo);
  const [adv, setAdv] = useState(false);
  const [edgeList, setEdgeList] = useState<{ id: string; label: string }[]>([]);
  const p = useMemo(() => parseSpeakers(text, mode, quotes), [text, mode, quotes]);
  const useGem = engine !== 'edge';

  useEffect(() => {
    if (useGem || !p.active) return;
    let dead = false;
    fetch('/api/tts-edge-voices?target=' + encodeURIComponent(target || 'ar_standard'))
      .then((r) => r.json())
      .then((j) => { if (!dead && Array.isArray(j)) setEdgeList(j); })
      .catch(() => { /* القائمة اختيارية */ });
    return () => { dead = true; };
  }, [useGem, p.active, target]);

  const toggleDuo = () => { saveSpkDuo(!duo); setDuo(!duo); };
  const setKind = (name: string, k: SpkKind | '') => patch(name, (c) => { if (k) c.kind = k; else delete c.kind; });
  const change = (m: SpkMode) => { saveSpkMode(m); setMode(m); syncActiveSpeakers(text); };
  const toggleQ = (k: keyof SpkQuotes) => { const q = { ...quotes, [k]: !quotes[k] }; saveSpkQuotes(q); setQuotes(q); syncActiveSpeakers(text); };
  const patch = (name: string, fn: (c: SpkVoice) => void) => {
    const k = normName(name);
    const cur = { ...(saved[k] || {}) };
    fn(cur);
    const next = { ...saved, [k]: cur };
    setSaved(next); saveSpkVoices(next);
  };
  const setVoice = (name: string, v: string) => patch(name, (c) => { const f = useGem ? 'gem' : 'edge'; if (v) c[f] = v; else delete c[f]; });
  const setPitch = (name: string, v: string) => patch(name, (c) => { if (v === '') delete c.pitch; else c.pitch = Number(v); });

  const box = isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50/70 border-slate-100';
  const field = `min-w-0 flex-1 rounded-xl border px-2 py-1.5 text-xs font-bold ${isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'}`;
  const modes: [SpkMode, string][] = [['off', ar ? 'كما هو' : 'Off'], ['auto', ar ? 'تلقائي' : 'Auto'], ['manual', ar ? 'يدوي' : 'Manual']];
  const hint = mode === 'off'
    ? (ar ? 'النص يُقرأ بصوت واحد كالمعتاد.' : 'Text is read with one voice as usual.')
    : mode === 'auto'
      ? (ar ? 'يكتشف الأسماء تلقائياً (كل اسم مرتين على الأقل). للحوار القصير استعمل «يدوي».' : 'Detects names automatically (each at least twice). Use Manual for short dialogues.')
      : (ar ? 'كل «اسم: كلام» في بداية سطر يُعدّ متكلماً.' : 'Every "Name: text" at a line start is a speaker.');
  const qBtn = (on: boolean) => `py-2 rounded-xl text-xs font-black active:scale-95 ${on ? 'bg-emerald-600 text-white' : isDarkMode ? 'bg-slate-900 text-slate-300' : 'bg-white text-slate-600 border border-slate-200'}`;
  const rows = [...p.names, ...p.virt];

  return (
    <div className={`rounded-2xl border p-2.5 space-y-2 ${box}`} dir={ar ? 'rtl' : 'ltr'}>
      <div className="text-[11px] font-extrabold opacity-70">{ar ? '👥 حوار متعدد المتكلمين' : '👥 Multi-speaker dialogue'}</div>
      <div className="grid grid-cols-3 gap-1.5">
        {modes.map(([k, label]) => (
          <button key={k} type="button" onClick={() => change(k)} className={`py-2 rounded-xl text-xs font-black active:scale-95 ${mode === k ? 'bg-indigo-600 text-white' : isDarkMode ? 'bg-slate-900 text-slate-300' : 'bg-white text-slate-600 border border-slate-200'}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="text-[10px] opacity-70 leading-relaxed">{hint}</div>

      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" onClick={() => toggleQ('ayah')} className={qBtn(quotes.ayah)}>{ar ? '📖 صوت للآية ﴿ ﴾' : '📖 Ayah voice ﴿ ﴾'}</button>
        <button type="button" onClick={() => toggleQ('hadith')} className={qBtn(quotes.hadith)}>{ar ? '🕌 صوت للحديث « »' : '🕌 Hadith voice « »'}</button>
      </div>
      {(quotes.ayah || quotes.hadith) && (
        <div className="text-[10px] opacity-70 leading-relaxed">{ar ? 'ما بين ﴿ ﴾ أو « » داخل أي سطر يُقرأ بصوت مختلف ثم يعود الراوي. التمييز بالصوت والطبقة فقط وليس تلاوة بأحكام التجويد.' : 'Text inside ﴿ ﴾ or « » gets its own voice, then the narrator returns. Voice and pitch only, not Tajweed recitation.'}</div>
      )}

      {engine === 'edge' && server === 'cloudflare' && /^ar_/.test(target || '') && (
        <div className="text-[10px] font-bold text-amber-500 leading-relaxed">{ar ? 'خادم Cloudflare لا يدعم العربية. اضغط زر الخادم المجاني (▾) واختر «تلقائي» أو Google.' : 'Cloudflare does not support Arabic. Tap the free-server button (▾) and choose Auto or Google.'}</div>
      )}
      {mode !== 'off' && p.names.length === 0 && (
        <div className="text-[10px] font-bold text-amber-500">
          {ar ? 'لم يُكتشف حوار في النص الحالي. مثال: «أحمد: مرحباً» ثم «سارة: أهلاً».' : 'No dialogue found in the current text. Example: "Ann: Hello" then "Bob: Hi".'}
        </div>
      )}

      {p.active && (
        <div className="space-y-2">
          {p.names.length > 0 && (
            <div className="text-[10px] font-bold text-emerald-500">
              {ar ? `اكتُشف ${p.names.length} متكلمين. الأسطر بلا اسم = الراوي، وسطر فارغ ينهي كلام المتكلم.` : `${p.names.length} speakers found. Unlabeled lines = narrator; a blank line ends a turn.`}
            </div>
          )}
          {rows.map((n) => {
            const cur = saved[normName(n)] || {};
            const isV = n === AYAH || n === 'حديث';
            const label = n === AYAH ? (ar ? '📖 الآية' : '📖 Ayah') : n === 'حديث' ? (ar ? '🕌 الحديث' : '🕌 Hadith') : n;
            const g = !isV && !cur.kind ? guessKind(n) : undefined;
            const KINDS: [SpkKind | '', string, string][] = [['', 'تلقائي', 'Auto'], ['m', 'رجل', 'Man'], ['f', 'امرأة', 'Woman'], ['c', 'طفل', 'Child']];
            return (
              <div key={n} className="space-y-1">
                <div className="text-xs font-bold truncate">{label}{g && <span className="text-[10px] font-normal opacity-60">{' · ' + (ar ? 'يُخمَّن: ' : 'guess: ') + (g === 'm' ? (ar ? 'رجل' : 'man') : g === 'f' ? (ar ? 'امرأة' : 'woman') : (ar ? 'طفل' : 'child'))}</span>}</div>
                {!isV && (
                  <div className="grid grid-cols-4 gap-1">
                    {KINDS.map(([k, a, e]) => <button key={k || 'auto'} type="button" onClick={() => setKind(n, k)} className={qBtn((cur.kind || '') === k)}>{ar ? a : e}</button>)}
                  </div>
                )}
                {adv && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <select className={field} value={(useGem ? cur.gem : cur.edge) || ''} onChange={(e) => setVoice(n, e.target.value)}>
                      <option value="">{ar ? 'الصوت: تلقائي' : 'Voice: auto'}</option>
                      {useGem
                        ? GEM_VOICES.map((v) => <option key={v.id} value={v.id}>{v.id} {v.f ? (ar ? '(امرأة)' : '(F)') : (ar ? '(رجل)' : '(M)')}</option>)
                        : edgeList.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
                    </select>
                    <select className={field} value={cur.pitch === undefined ? '' : String(cur.pitch)} onChange={(e) => setPitch(n, e.target.value)}>
                      {PITCHES.map(([v, a, e]) => <option key={v} value={v}>{ar ? a : e}</option>)}
                    </select>
                  </div>
                )}
              </div>
            );
          })}
          <button type="button" onClick={() => setAdv(!adv)} className={`w-full py-1.5 rounded-xl text-[11px] font-bold active:scale-95 ${isDarkMode ? 'bg-slate-900 text-slate-400' : 'bg-white text-slate-500 border border-slate-200'}`}>
            {adv ? (ar ? '▲ إخفاء الصوت والطبقة' : '▲ Hide voice & pitch') : (ar ? '⚙ اختيار الصوت والطبقة يدوياً' : '⚙ Pick voice & pitch manually')}
          </button>
          {useGem && duoEligible(p) && (
            <div className="space-y-1">
              <button type="button" onClick={toggleDuo} className={qBtn(duo)} style={{ width: '100%' }}>{ar ? '🎙 صوتان في طلب واحد (يوفّر الحصة)' : '🎙 Two voices per request (saves quota)'}</button>
              <div className="text-[10px] opacity-70 leading-relaxed">{ar ? 'تجريبي: الحوار كله (متكلمان فقط) في طلب واحد بدل طلب لكل دور. إن لم يدعمه النموذج نعود تلقائياً للطريقة العادية. لا تُطبَّق الطبقة في هذا الوضع.' : 'Experimental: whole two-speaker dialogue in one request. Falls back automatically if unsupported. Pitch is not applied in this mode.'}</div>
            </div>
          )}
          {useGem && <div className="text-[10px] text-amber-500 font-bold">{ar ? 'Gemini: طلب صوت لكل تبديل متكلم أو اقتباس (قد يستغرق دقائق بسبب حدّ الطلبات)، وسيُسأل عن العدد قبل البدء. للمجاني اختر محرك «مجاني».' : 'Gemini: one request per speaker/quote change (may take minutes due to rate limits); you will be asked first. Pick Free for no quota.'}</div>}
        </div>
      )}
    </div>
  );
};
