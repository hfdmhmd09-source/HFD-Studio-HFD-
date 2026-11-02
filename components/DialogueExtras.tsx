import React, { useEffect, useState } from 'react';
import { Bookmark, Trash2, Copy, FileInput, Eraser, FolderOpen, ArrowRight, Check } from 'lucide-react';
import { DIALOGUE_LANGS } from '../services/dialogueLangs';
import { listTexts, deleteText, SavedText } from '../services/textBackupStore';

const DRAFT_KEY = 'hfd_dlg_draft';
const IDEAS_KEY = 'hfd_dlg_ideas';
const MAX_IDEAS = 20;
const WALLET_PREFIX = 'حوار:';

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
          {items.map((it) => (
            <div key={it.id} className={`rounded-2xl border p-3 space-y-1.5 ${card}`}>
              <div className="text-xs font-black truncate">{it.title.slice(WALLET_PREFIX.length).trim() || it.title}</div>
              <div className="text-[10px] opacity-60">{new Date(it.createdAt).toLocaleString()} · {it.words} {ar ? 'كلمة' : 'words'}</div>
              <p className="text-[10px] opacity-70 line-clamp-2 leading-relaxed">{it.text}</p>
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <button type="button" className={`${small} !bg-indigo-600 !text-white`} onClick={() => { onInsert(it.text); onClose(); }}>
                  <FileInput className="w-3 h-3" />{ar ? 'إدراج' : 'Insert'}
                </button>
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
