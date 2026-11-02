import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { IMG_ENGINES, ImgEngine, getImgEngine, setImgEngine, getLastImgEngine } from '../services/imageEngine';

export type GenType = 'nature' | 'islamic' | 'ai' | 'motion' | 'manual' | 'storyboard';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onRun: (type: GenType, style: string) => void;
  lang: string;
}

interface StyleOpt { id: string; icon: string; ar: string; en: string; descAr: string; descEn: string; }
interface TypeOpt { id: GenType; icon: string; ar: string; en: string; styles: StyleOpt[]; }

const TYPES: TypeOpt[] = [
  {
    id: 'nature', icon: '🌿', ar: 'طبيعة', en: 'Nature',
    styles: [
      { id: 'random', icon: '⚡', ar: 'سريعة عشوائية', en: 'Fast random', descAr: 'فوري: صور متنوعة بلا ربط بالنص', descEn: 'Instant random photos' },
      { id: 'text', icon: '🎯', ar: 'تناسب النص', en: 'Match the text', descAr: 'صور طبيعية حقيقية تُختار حسب كلمات النص', descEn: 'Real nature photos picked from the text' },
    ],
  },
  {
    id: 'islamic', icon: '🕌', ar: 'إسلامي', en: 'Islamic',
    styles: [
      { id: 'stock', icon: '📸', ar: 'صور إسلامية حقيقية', en: 'Real Islamic photos', descAr: 'صور من المواقع مع بديل مرسوم عند الحاجة', descEn: 'Stock photos with drawn fallback' },
      { id: 'draw', icon: '🎨', ar: 'خلفيات وإطارات زخرفية', en: 'Decorative frames', descAr: 'زخارف إسلامية مرسومة مع كتابة النص عليها', descEn: 'Drawn Islamic ornaments with the text' },
      { id: 'meaning', icon: '🎯', ar: 'خلفيات تناسب المعنى', en: 'Meaning-based', descAr: 'ذكاء اصطناعي يرسم خلفية إسلامية تعبّر عن معنى كل مشهد (بلا وجوه)', descEn: 'AI Islamic backgrounds matching each scene meaning' },
    ],
  },
  {
    id: 'ai', icon: '✨', ar: 'ذكاء اصطناعي', en: 'AI',
    styles: [
      { id: 'fast', icon: '🚀', ar: 'سريع (Flux)', en: 'Fast (Flux)', descAr: 'من خوادم خارجية، متناسق مع النص', descEn: 'External servers, matches the text' },
      { id: 'high', icon: '🧠', ar: 'جودة أعلى (أبطأ)', en: 'Higher quality', descAr: 'Gemini؛ يتحول تلقائياً إلى Flux إن نفدت الحصة', descEn: 'Gemini, falls back to Flux if quota ends' },
    ],
  },
  {
    id: 'storyboard', icon: '🎬', ar: 'ستوري بورد', en: 'Storyboard',
    styles: [
      { id: 'pro', icon: '🎬', ar: 'ستوري بورد احترافي', en: 'Pro storyboard', descAr: 'مخرج يحلّل النص كله، دليل بصري موحّد، ومعاينة قابلة للتعديل قبل التوليد', descEn: 'Director analyses the whole text, one visual guide, editable preview' },
      { id: 'islamic', icon: '🕌', ar: 'ستوري بورد إسلامي', en: 'Islamic storyboard', descAr: 'مثله، بصور إسلامية (مساجد، قباب، فوانيس) وبلا أشخاص', descEn: 'Same, with Islamic imagery and no people' },
    ],
  },
  {
    id: 'motion', icon: '🎞️', ar: 'متحركة', en: 'Motion',
    styles: [
      { id: 'nature', icon: '🌊', ar: 'طبيعة متحركة', en: 'Moving nature', descAr: 'نهر، أمواج، سحب... فيديو قصير يناسب النص', descEn: 'River, waves, clouds' },
      { id: 'islamic', icon: '🕌', ar: 'إسلامية متحركة', en: 'Moving Islamic', descAr: 'مسجد، كعبة، فانوس... فيديو قصير يناسب النص', descEn: 'Mosque, Kaaba, lantern' },
    ],
  },
  {
    id: 'manual', icon: '✍️', ar: 'يدوي', en: 'Manual', styles: [
      { id: 'open', icon: '🖼️', ar: 'تعديل ورفع يدوي', en: 'Edit & upload', descAr: 'عرض الأوصاف ورفع صور 9:16 بنفسك', descEn: 'View prompts and upload 9:16 images' },
    ],
  },
];

const LS_KEY = 'hfd_imggen_last';

export default function ImageGenSheet({ isOpen, onClose, onRun, lang }: Props) {
  const ar = lang === 'ar';
  const [type, setType] = useState<GenType>('nature');
  const [style, setStyle] = useState<string>('random');
  const [eng, setEng] = useState<ImgEngine>(getImgEngine);

  useEffect(() => {
    if (!isOpen) return;
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        const t = TYPES.find((x) => x.id === p?.type);
        if (t && t.styles.some((s) => s.id === p?.style)) {
          setType(t.id);
          setStyle(p.style);
        }
      }
    } catch {}
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  const current = TYPES.find((x) => x.id === type)!;

  const pickType = (t: TypeOpt) => {
    setType(t.id);
    setStyle(t.styles[0].id);
  };

  const start = () => {
    try { localStorage.setItem(LS_KEY, JSON.stringify({ type, style })); } catch {}
    onRun(type, style);
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/70" onClick={onClose} dir={ar ? 'rtl' : 'ltr'}>
      <div
        className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-t-3xl sm:rounded-3xl p-4 flex flex-col gap-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-white font-bold text-base">
            <span>🪄</span>
            <span>{ar ? 'توليد الصور' : 'Generate images'}</span>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-full bg-zinc-800 text-zinc-300 text-lg active:scale-95" aria-label="close">✕</button>
        </div>

        <div className="flex flex-col gap-2">
          <div className="text-[11px] text-zinc-500 font-bold">{ar ? '١ — النوع' : '1 — Type'}</div>
          <div className="grid grid-cols-3 gap-2">
            {TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => pickType(t)}
                className={`min-h-[64px] rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                  type === t.id ? 'bg-purple-600 border-purple-300 text-white ring-1 ring-purple-300' : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                }`}
              >
                <span className="text-xl">{t.icon}</span>
                <span>{ar ? t.ar : t.en}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="text-[11px] text-zinc-500 font-bold">{ar ? '٢ — الأسلوب' : '2 — Style'}</div>
          {current.styles.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStyle(s.id)}
              className={`w-full min-h-[56px] px-3 py-2 rounded-xl border flex items-center gap-3 text-start transition-all active:scale-[0.99] ${
                style === s.id ? 'bg-purple-900/50 border-purple-400 text-white' : 'bg-zinc-900 border-zinc-700 text-zinc-300'
              }`}
            >
              <span className="text-xl">{s.icon}</span>
              <span className="flex flex-col min-w-0">
                <span className="text-sm font-bold">{ar ? s.ar : s.en}</span>
                <span className="text-[11px] text-zinc-400 leading-snug">{ar ? s.descAr : s.descEn}</span>
              </span>
            </button>
          ))}
        </div>

        {(type === 'ai' || type === 'storyboard') && (
          <div className="flex flex-col gap-2">
            <div className="text-[11px] text-zinc-500 font-bold">{ar ? '٣ — محرك الصور' : '3 — Image engine'}</div>
            <div className="grid grid-cols-3 gap-2">
              {IMG_ENGINES.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => { setEng(e.id); setImgEngine(e.id); }}
                  className={`min-h-[44px] rounded-xl border text-xs font-bold flex items-center justify-center gap-1 active:scale-95 ${
                    eng === e.id ? 'bg-purple-600 border-purple-300 text-white' : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                  }`}
                >
                  <span>{e.icon}</span><span>{ar ? e.ar : e.en}</span>
                </button>
              ))}
            </div>
            <div className="text-[11px] text-zinc-400 leading-snug">
              {ar ? 'تلقائي: Cloudflare أولاً (أسرع) ثم Pollinations عند الفشل. Cloudflare يحتاج مفاتيح من 🔑 مفاتيحي.' : 'Auto: Cloudflare first, then Pollinations on failure.'}
              {getLastImgEngine() ? (ar ? ` — آخر صورة: ${getLastImgEngine()} ✓` : ` — last: ${getLastImgEngine()} ✓`) : ''}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={start}
          className="w-full min-h-[48px] rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm active:scale-95 transition-all shadow-md"
        >
          {ar ? '▶ ابدأ' : '▶ Start'}
        </button>
      </div>
    </div>,
    document.body
  );
}
