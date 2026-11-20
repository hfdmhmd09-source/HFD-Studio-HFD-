import React, { useEffect, useState } from 'react';
import { Bookmark, Trash2, Copy, FileInput, Eraser, FolderOpen, ArrowRight, Check } from 'lucide-react';
import { DIALOGUE_LANGS, DIALOGUE_WORDS_PER_SEC } from '../services/dialogueLangs';
import { listTexts, deleteText, updateText, SavedText } from '../services/textBackupStore';

const DRAFT_KEY = 'hfd_dlg_draft';
const IDEAS_KEY = 'hfd_dlg_ideas';
const MAX_IDEAS = 20;
const WALLET_PREFIX = 'حوار:';

// ---------- محرّك التأليف والطول المطلوب (سجلات عامة + حفظ الاختيار) ----------
export type DlgEngine = 'auto' | 'pollinations' | 'cloudflare' | 'gemini';
export const DLG_ENGINES: { id: DlgEngine; ar: string; en: string; hint: string; hintEn: string }[] = [
  { id: 'auto', ar: 'تلقائي', en: 'Auto', hint: 'مجاني أولاً، ويبدأ بآخر مصدر نجح', hintEn: 'Free first, starts with the last working source' },
  { id: 'pollinations', ar: 'Pollinations', en: 'Pollinations', hint: 'مجاني فقط', hintEn: 'Free only' },
  { id: 'cloudflare', ar: 'Cloudflare', en: 'Cloudflare', hint: 'مجاني (من حصة Neurons اليومية)', hintEn: 'Free (daily Neurons)' },
  { id: 'gemini', ar: 'Gemini', en: 'Gemini', hint: 'يستهلك حصة Gemini', hintEn: 'Uses Gemini quota' }
];
export const DLG_LENS = [0, 30, 60, 90, 180]; // 0 = بلا تحديد
const ENG_KEY = 'hfd_dlg_engine';
const LEN_KEY = 'hfd_dlg_len';
export const readDlgEngine = (): DlgEngine => {
  try { const v = localStorage.getItem(ENG_KEY); return DLG_ENGINES.some((e) => e.id === v) ? (v as DlgEngine) : 'auto'; } catch { return 'auto'; }
};
export const saveDlgEngine = (v: DlgEngine) => { try { localStorage.setItem(ENG_KEY, v); } catch { /* ignore */ } };
export const readDlgLen = (): number => {
  try { const n = Number(localStorage.getItem(LEN_KEY)); return DLG_LENS.includes(n) ? n : 0; } catch { return 0; }
};
export const saveDlgLen = (v: number) => { try { localStorage.setItem(LEN_KEY, String(v)); } catch { /* ignore */ } };
const SRC_NAME: Record<string, string> = { pollinations: 'Pollinations', cloudflare: 'Cloudflare', gemini: 'Gemini' };

export interface DlgResult { text: string; source: string; ms: number; savedId: string; dirty: boolean }

// ---------- مسودة الفكرة (تحفظ تلقائياً وتعود عند فتح النافذة) ----------
export const readDraft = (): { idea: string; dialect: string } => {
  try {
    const r = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    return { idea: typeof r?.idea === 'string' ? r.idea : '', dialect: typeof r?.dialect === 'string' ? r.dialect : '' };
  } catch { return { idea: '', dialect: '' }; }
};
export const saveDraft = (idea: string, dialect: string) => {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ idea, dialect })); } catch { /* ignore */ }
};

// ---------- أفكاري المحفوظة ----------
interface Idea { id: string; text: string; dialect: string; at: number }
const readIdeas = (): Idea[] => {
  try {
    const r = JSON.parse(localStorage.getItem(IDEAS_KEY) || '[]');
    return Array.isArray(r) ? r.filter((x: any) => x && typeof x.text === 'string' && typeof x.id === 'string') : [];
  } catch { return []; }
};
const writeIdeas = (l: Idea[]) => { try { localStorage.setItem(IDEAS_KEY, JSON.stringify(l)); } catch { /* ignore */ } };
const flagOf = (d: string) => DIALOGUE_LANGS.find((l) => l.id === d)?.flag || '';

const loadDialogues = (): Promise<SavedText[]> =>
  listTexts().then((all) => all.filter((x) => x.kind === 'manual' && x.title.startsWith(WALLET_PREFIX))).catch(() => [] as SavedText[]);

// ---------- صف الأدوات تحت صندوق النص: حفظ الفكرة | مسح | المحفظة ----------
interface ToolbarProps {
  idea: string;
  dialect: string;
  onClear: () => void;
  onOpenWallet: () => void;
  rev: string; // يتغيّر عند الرجوع من المحفظة لتحديث العدّاد
  ar: boolean;
  isDarkMode: boolean;
}

export const ToolbarRow = ({ idea, dialect, onClear, onOpenWallet, rev, ar, isDarkMode }: ToolbarProps) => {
  const [count, setCount] = useState(0);
  const [saved, setSaved] = useState(false);
  useEffect(() => { loadDialogues().then((l) => setCount(l.length)); }, [rev]);

  const btn = `h-8 min-w-[2rem] px-2 rounded-lg border text-[10px] font-black flex items-center justify-center gap-1 active:scale-95 disabled:opacity-40 transition-all ${
    isDarkMode ? 'border-slate-700 bg-slate-800/50 text-slate-100' : 'border-slate-200 bg-white text-slate-700'
  }`;

  const saveIdea = () => {
    const text = idea.trim();
    if (!text) return;
    const next = [{ id: `${Date.now()}`, text, dialect, at: Date.now() }, ...readIdeas().filter((i) => i.text !== text)].slice(0, MAX_IDEAS);
    writeIdeas(next);
    setSaved(true);
    setTimeout(() => setSaved(false), 1400);
  };

  return (
    <div className="flex items-center gap-1 shrink-0">
      <button type="button" onClick={saveIdea} disabled={!idea.trim()} title={ar ? 'حفظ الفكرة' : 'Save idea'} aria-label={ar ? 'حفظ الفكرة' : 'Save idea'} className={`${btn} ${saved ? '!border-emerald-500 !text-emerald-500' : ''}`}>
        {saved ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
      </button>
      <button type="button" onClick={onClear} disabled={!idea} title={ar ? 'مسح' : 'Clear'} aria-label={ar ? 'مسح' : 'Clear'} className={btn}>
        <Eraser className="w-3.5 h-3.5" />
      </button>
      <button type="button" onClick={onOpenWallet} title={ar ? `المحفظة (${count})` : `Wallet (${count})`} aria-label={ar ? 'المحفظة' : 'Wallet'} className={`${btn} !border-indigo-500/60 !text-indigo-400`}>
        <FolderOpen className="w-3.5 h-3.5" /><span>{count}</span>
      </button>
    </div>
  );
};

const copyText = async (t: string) => {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(t); return; }
  } catch { /* نجرب البديل */ }
  const a = document.createElement('textarea');
  a.value = t; document.body.appendChild(a); a.select();
  try { document.execCommand('copy'); } catch { /* ignore */ }
  a.remove();
};

// ---------- لوحة المحفظة (تحلّ محل جسم النافذة): تبويب الحوارات + تبويب الأفكار ----------
interface PanelProps {
  onBack: () => void;
  onInsert: (text: string) => void;
  onClose: () => void;
  onPickIdea: (text: string, dialect: string) => void;
  ar: boolean;
  isDarkMode: boolean;
}

export const WalletPanel = ({ onBack, onInsert, onClose, onPickIdea, ar, isDarkMode }: PanelProps) => {
  const [tab, setTab] = useState<'dlg' | 'ideas'>('dlg');
  const [items, setItems] = useState<SavedText[]>([]);
  const [ideas, setIdeas] = useState<Idea[]>(readIdeas);
  const [confirmId, setConfirmId] = useState('');
  const [copied, setCopied] = useState('');
  const [q, setQ] = useState('');
  const [editId, setEditId] = useState('');
  const [editVal, setEditVal] = useState('');

  const refresh = () => { loadDialogues().then(setItems); };
  useEffect(() => { refresh(); }, []);

  const card = isDarkMode ? 'border-slate-700 bg-slate-900/60' : 'border-slate-200 bg-slate-50';
  const small = `px-2.5 py-1.5 rounded-lg text-[10px] font-black flex items-center gap-1 active:scale-95 ${isDarkMode ? 'bg-slate-700 text-slate-100' : 'bg-slate-200 text-slate-700'}`;
  const tabBtn = (on: boolean) => `py-2 rounded-lg text-[11px] font-black transition-all ${on ? 'bg-indigo-600 text-white shadow' : (isDarkMode ? 'text-slate-300' : 'text-slate-600')}`;

  return (
    <div className="space-y-3">
      <button type="button" onClick={onBack} className={`flex items-center gap-1.5 text-xs font-black ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
        <ArrowRight className={`w-4 h-4 ${ar ? '' : 'rotate-180'}`} />{ar ? 'رجوع' : 'Back'}
      </button>

      <div className={`grid grid-cols-2 gap-1 p-1 rounded-xl ${isDarkMode ? 'bg-slate-950' : 'bg-slate-100'}`}>
        <button type="button" className={tabBtn(tab === 'dlg')} onClick={() => setTab('dlg')}>{ar ? `الحوارات (${items.length})` : `Dialogues (${items.length})`}</button>
        <button type="button" className={tabBtn(tab === 'ideas')} onClick={() => setTab('ideas')}>{ar ? `أفكاري (${ideas.length})` : `My ideas (${ideas.length})`}</button>
      </div>

      {tab === 'dlg' && (
        <div className="space-y-2">
          {items.length === 0 && (
            <div className="text-[11px] opacity-60 text-center py-6">
              {ar ? 'لا توجد حوارات محفوظة بعد. يُحفظ هنا تلقائياً كل حوار تولّده.' : 'No saved dialogues yet. Each generated dialogue is saved here.'}
            </div>
          )}
          {items.length > 0 && (
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={ar ? '🔍 بحث في العناوين والنصوص' : '🔍 Search titles and texts'}
              className={`w-full h-9 px-3 rounded-xl border text-[11px] outline-none ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800 placeholder:text-slate-400'}`}
            />
          )}
          {items.length > 0 && q.trim() && items.filter((it) => `${it.title} ${it.text}`.toLowerCase().includes(q.trim().toLowerCase())).length === 0 && (
            <div className="text-[11px] opacity-60 text-center py-4">{ar ? 'لا نتائج' : 'No results'}</div>
          )}
          {items.filter((it) => !q.trim() || `${it.title} ${it.text}`.toLowerCase().includes(q.trim().toLowerCase())).map((it) => (
            <div key={it.id} className={`rounded-2xl border p-3 space-y-1.5 ${card}`}>
              {editId === it.id ? (
                <div className="flex items-center gap-1.5">
                  <input
                    autoFocus
                    value={editVal}
                    maxLength={80}
                    onChange={(e) => setEditVal(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') (e.currentTarget.nextElementSibling as HTMLButtonElement | null)?.click(); if (e.key === 'Escape') setEditId(''); }}
                    className={`flex-1 min-w-0 h-8 px-2 rounded-lg border text-xs font-black outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-800'}`}
                  />
                  <button type="button" className={`${small} !bg-emerald-600 !text-white shrink-0`} onClick={async () => { await updateText(it.id, { title: `${WALLET_PREFIX} ${editVal.trim() || it.title.slice(WALLET_PREFIX.length).trim()}` }); setEditId(''); refresh(); }}>✓</button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <div className="text-xs font-black truncate flex-1 min-w-0">{it.title.slice(WALLET_PREFIX.length).trim() || it.title}</div>
                  <button type="button" aria-label={ar ? 'إعادة تسمية' : 'Rename'} className={`${small} shrink-0`} onClick={() => { setEditId(it.id); setEditVal(it.title.slice(WALLET_PREFIX.length).trim()); }}>✏</button>
                </div>
              )}
              <div className="text-[10px] opacity-60">{new Date(it.createdAt).toLocaleString()} · {it.words} {ar ? 'كلمة' : 'words'} · ≈{Math.round(it.words / DIALOGUE_WORDS_PER_SEC)}{ar ? ' ث' : 's'}{it.meta?.src && SRC_NAME[it.meta.src] ? ` · ${SRC_NAME[it.meta.src]}` : ''}</div>
              <p className="text-[10px] opacity-70 line-clamp-2 leading-relaxed">{it.text}</p>
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <button type="button" className={`${small} !bg-indigo-600 !text-white`} onClick={() => { onInsert(it.text); onClose(); }}>
                  <FileInput className="w-3 h-3" />{ar ? 'إدراج' : 'Insert'}
                </button>
                {it.meta?.idea && (
                  <button type="button" className={small} onClick={() => onPickIdea(it.meta!.idea, it.meta!.dialect)}>
                    ↻ {ar ? 'فكرتها' : 'Its idea'}
                  </button>
                )}
                <button type="button" className={small} onClick={async () => { await copyText(it.text); setCopied(it.id); setTimeout(() => setCopied(''), 1200); }}>
                  <Copy className="w-3 h-3" />{copied === it.id ? (ar ? 'تم النسخ' : 'Copied') : (ar ? 'نسخ' : 'Copy')}
                </button>
                <button
                  type="button"
                  className={`${small} ${confirmId === it.id ? '!bg-rose-600 !text-white' : ''}`}
                  onClick={async () => {
                    if (confirmId !== it.id) { setConfirmId(it.id); setTimeout(() => setConfirmId(''), 2500); return; }
                    await deleteText(it.id); setConfirmId(''); refresh();
                  }}
                >
                  <Trash2 className="w-3 h-3" />{confirmId === it.id ? (ar ? 'تأكيد الحذف' : 'Confirm') : (ar ? 'حذف' : 'Delete')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'ideas' && (
        <div className="space-y-2">
          {ideas.length === 0 && (
            <div className="text-[11px] opacity-60 text-center py-6">
              {ar ? 'لا توجد أفكار محفوظة. اكتب فكرة واضغط «حفظ الفكرة».' : 'No saved ideas. Write one and press “Save idea”.'}
            </div>
          )}
          {ideas.map((i) => (
            <div key={i.id} className={`rounded-2xl border p-3 flex items-center gap-2 ${card}`}>
              <span className="text-lg shrink-0">{flagOf(i.dialect)}</span>
              <p className="flex-1 min-w-0 text-[11px] font-bold line-clamp-2 leading-relaxed">{i.text}</p>
              <button type="button" className={`${small} !bg-indigo-600 !text-white shrink-0`} onClick={() => onPickIdea(i.text, i.dialect)}>
                {ar ? 'استخدام' : 'Use'}
              </button>
              <button
                type="button"
                aria-label={ar ? 'حذف' : 'Delete'}
                className={`${small} shrink-0 !text-rose-500`}
                onClick={() => { const next = ideas.filter((x) => x.id !== i.id); setIdeas(next); writeIdeas(next); }}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ---------- مرحلة النتيجة: معاينة قابلة للتعديل + إدراج/نسخ/حفظ/إعادة توليد ----------
interface ResultProps {
  ar: boolean;
  isDarkMode: boolean;
  res: DlgResult;
  busy: boolean;
  elapsed: number;
  error: string | null;
  flash: boolean;
  onText: (v: string) => void;
  onInsert: () => void;
  onSave: () => void;
  onRegen: (m: 'again' | 'shorter' | 'longer') => void;
  onStop: () => void;
  onBack: () => void;
}

export const ResultPanel = ({ ar, isDarkMode, res, busy, elapsed, error, flash, onText, onInsert, onSave, onRegen, onStop, onBack }: ResultProps) => {
  const [copied, setCopied] = useState(false);
  const words = res.text.trim() ? res.text.trim().split(/\s+/).length : 0;
  const est = Math.round(words / DIALOGUE_WORDS_PER_SEC);
  const small = `px-2 py-2 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 active:scale-95 disabled:opacity-40 ${isDarkMode ? 'bg-slate-700 text-slate-100' : 'bg-slate-200 text-slate-700'}`;
  const sec = res.ms > 0 ? ` · ${Math.max(1, Math.round(res.ms / 1000))}${ar ? ' ث' : 's'}` : '';
  const src = SRC_NAME[res.source] ? ` · ${SRC_NAME[res.source]}${sec}` : '';
  const saved = res.savedId ? (res.dirty ? (ar ? '● تعديلات غير محفوظة' : '● Unsaved edits') : (ar ? '✓ محفوظ في المحفظة' : '✓ Saved in wallet')) : (ar ? 'لم يُحفظ' : 'Not saved');

  return (
    <div className="space-y-3">
      <button type="button" onClick={onBack} disabled={busy} className={`flex items-center gap-1.5 text-xs font-black disabled:opacity-40 ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
        <ArrowRight className={`w-4 h-4 ${ar ? '' : 'rotate-180'}`} />{ar ? 'رجوع للفكرة' : 'Back to idea'}
      </button>

      <div className={`text-[10px] font-bold flex flex-wrap items-center gap-x-2 ${res.dirty || !res.savedId ? 'text-amber-500' : 'text-emerald-500'}`}>
        <span>{flash ? '✓' : ''} {saved}</span>
        <span className="opacity-70">{words} {ar ? 'كلمة' : 'words'} ≈ {est}{ar ? ' ث' : 's'}{src}</span>
      </div>

      <textarea
        value={res.text}
        onChange={(e) => onText(e.target.value)}
        disabled={busy}
        className={`w-full h-64 p-3 rounded-2xl border text-xs sm:text-sm leading-relaxed outline-none resize-y transition-all disabled:opacity-60 ${
          isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-100 focus:border-cyan-500' : 'bg-slate-50 border-slate-200 text-slate-800 focus:bg-white focus:border-blue-500'
        }`}
      />

      {error && (
        <div className={`p-3 rounded-xl text-xs font-bold border ${isDarkMode ? 'bg-rose-950/60 border-rose-800 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>{error}</div>
      )}

      {busy ? (
        <button type="button" onClick={onStop} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white text-xs font-black flex items-center justify-center gap-2 active:scale-95">
          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          <span>{ar ? `إيقاف · ${elapsed}ث` : `Stop · ${elapsed}s`}</span>
        </button>
      ) : (
        <>
          <button type="button" onClick={onInsert} disabled={!res.text.trim()} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white text-xs font-black flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 active:scale-95 disabled:opacity-50">
            <FileInput className="w-3.5 h-3.5" />{ar ? 'إدراج في النص' : 'Insert into text'}
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" className={small} onClick={async () => { await copyText(res.text); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>
              <Copy className="w-3 h-3" />{copied ? (ar ? 'تم النسخ' : 'Copied') : (ar ? 'نسخ' : 'Copy')}
            </button>
            <button type="button" className={small} onClick={onSave} disabled={!res.text.trim() || (!!res.savedId && !res.dirty)}>💾 {ar ? 'حفظ التعديل' : 'Save edit'}</button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button type="button" className={small} onClick={() => onRegen('again')}>🔄 {ar ? 'أخرى' : 'Another'}</button>
            <button type="button" className={small} onClick={() => onRegen('shorter')}>✂ {ar ? 'أقصر' : 'Shorter'}</button>
            <button type="button" className={small} onClick={() => onRegen('longer')}>➕ {ar ? 'أطول' : 'Longer'}</button>
          </div>
          <div className="text-[10px] opacity-60 leading-relaxed">{ar ? 'كل ضغطة «أخرى/أقصر/أطول» = طلب جديد بالمحرك المختار، ويُحفظ الناتج نسخة جديدة في المحفظة.' : 'Each Another/Shorter/Longer = one new request; the result is saved as a new wallet item.'}</div>
        </>
      )}
    </div>
  );
};
