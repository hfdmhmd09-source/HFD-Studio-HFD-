import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

export interface Occasion { id: string; icon: string; ar: string; en: string; queries: string[]; must: string[]; }
export interface OccasionPhoto { id: string; thumb: string; full: string; credit: string; }

export const OCCASIONS: Occasion[] = [
  { id: 'ramadan', icon: '🌙', ar: 'رمضان', en: 'Ramadan', queries: ['ramadan lantern', 'ramadan kareem', 'iftar dates'], must: ['ramadan', 'lantern', 'fanous', 'iftar', 'dates'] },
  { id: 'eid_fitr', icon: '🎉', ar: 'عيد الفطر', en: 'Eid al-Fitr', queries: ['eid mubarak', 'eid al fitr'], must: ['eid', 'mubarak', 'fitr', 'ramadan'] },
  { id: 'eid_adha', icon: '🐑', ar: 'عيد الأضحى', en: 'Eid al-Adha', queries: ['eid al adha', 'eid mubarak mosque'], must: ['adha', 'eid', 'mubarak', 'sacrifice'] },
  { id: 'hajj', icon: '🕋', ar: 'الحج والعمرة', en: 'Hajj & Umrah', queries: ['kaaba mecca', 'masjid al haram', 'hajj'], must: ['kaaba', 'mecca', 'makkah', 'hajj', 'umrah', 'haram'] },
  { id: 'jumuah', icon: '🕌', ar: 'يوم الجمعة', en: 'Friday', queries: ['mosque interior', 'mosque prayer hall'], must: ['mosque', 'masjid', 'prayer'] },
  { id: 'mawlid', icon: '🌿', ar: 'المولد النبوي', en: 'Mawlid', queries: ['prophet mosque medina', 'green dome medina'], must: ['medina', 'madinah', 'nabawi', 'prophet', 'dome'] },
  { id: 'qadr', icon: '✨', ar: 'ليلة القدر', en: 'Laylat al-Qadr', queries: ['mosque night', 'mosque stars night'], must: ['mosque', 'masjid', 'minaret', 'ramadan'] },
  { id: 'hijra', icon: '🐪', ar: 'الهجرة', en: 'Hijra', queries: ['medina madinah', 'camel desert caravan'], must: ['medina', 'madinah', 'camel', 'desert', 'caravan'] },
  { id: 'isra', icon: '🌠', ar: 'الإسراء والمعراج', en: 'Isra & Miraj', queries: ['al aqsa mosque', 'dome of the rock jerusalem'], must: ['aqsa', 'jerusalem', 'dome', 'rock', 'palestine'] },
  { id: 'quran', icon: '📖', ar: 'القرآن', en: 'Quran', queries: ['quran', 'holy quran book'], must: ['quran', 'koran', 'islam'] },
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onPick: (photo: OccasionPhoto) => Promise<void> | void;
  lang: string;
}

export default function OccasionSheet({ isOpen, onClose, onPick, lang }: Props) {
  const ar = lang === 'ar';
  const [occId, setOccId] = useState<string>(OCCASIONS[0].id);
  const [photos, setPhotos] = useState<OccasionPhoto[]>([]);
  const [seen, setSeen] = useState<string[]>([]);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [picking, setPicking] = useState<string>('');
  const [error, setError] = useState<string>('');

  const load = useCallback(async (id: string, nextPage: number, exclude: string[]) => {
    const occ = OCCASIONS.find((o) => o.id === id);
    if (!occ) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/occasion-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ queries: occ.queries, must: occ.must, excludeIds: exclude, page: nextPage, count: 8 })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'error');
      const items: OccasionPhoto[] = Array.isArray(data?.items) ? data.items : [];
      if (items.length === 0 && nextPage > 1) {
        setPage(1);
        setSeen([]);
        setError(ar ? 'لا مزيد من الصور، اضغط تغيير للبدء من جديد' : 'No more images, tap refresh to restart');
      } else {
        setPhotos(items);
        setSeen((prev) => [...prev, ...items.map((i) => i.id)]);
        setPage(nextPage);
        if (items.length === 0) setError(ar ? 'لا نتائج مناسبة لهذه المناسبة' : 'No matching images');
      }
    } catch (e: any) {
      setPhotos([]);
      setError(String(e?.message || (ar ? 'تعذر جلب الصور' : 'Failed to load')));
    } finally {
      setLoading(false);
    }
  }, [ar]);

  useEffect(() => {
    if (isOpen) {
      setPhotos([]);
      setSeen([]);
      load(occId, 1, []);
    }
  }, [isOpen, occId, load]);

  if (!isOpen || typeof document === 'undefined') return null;

  const choose = async (p: OccasionPhoto) => {
    if (picking) return;
    setPicking(p.id);
    try {
      await onPick(p);
    } finally {
      setPicking('');
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/70" onClick={onClose} dir={ar ? 'rtl' : 'ltr'}>
      <div
        className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-t-3xl sm:rounded-3xl p-4 flex flex-col gap-3 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-white font-bold text-base">
            <span>🌙</span>
            <span>{ar ? 'صور المناسبات' : 'Occasion images'}</span>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-full bg-zinc-800 text-zinc-300 text-lg active:scale-95" aria-label="close">✕</button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          {OCCASIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setOccId(o.id)}
              className={`shrink-0 min-h-[40px] px-3 rounded-full border text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all ${
                occId === o.id ? 'bg-purple-600 border-purple-300 text-white' : 'bg-zinc-900 border-zinc-700 text-zinc-300'
              }`}
            >
              <span>{o.icon}</span>
              <span>{ar ? o.ar : o.en}</span>
            </button>
          ))}
        </div>

        <div className="text-[11px] text-zinc-400">{ar ? 'اضغط على الصورة لتطبيقها على المشهد الحالي' : 'Tap an image to apply it to the current scene'}</div>

        <div className="grid grid-cols-4 gap-1.5 min-h-[200px]">
          {loading && photos.length === 0
            ? Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-[9/16] rounded-lg bg-zinc-900 animate-pulse" />)
            : photos.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => choose(p)}
                  className="relative aspect-[9/16] rounded-lg overflow-hidden border border-zinc-700 active:scale-95 transition-all"
                >
                  <img src={p.thumb} alt="" loading="lazy" className="w-full h-full object-cover" />
                  {picking === p.id && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-lg animate-pulse">⏳</div>
                  )}
                </button>
              ))}
        </div>

        {error && <div className="text-xs text-amber-300 text-center">{error}</div>}

        <button
          type="button"
          disabled={loading}
          onClick={() => load(occId, page + 1, seen)}
          className="w-full min-h-[46px] rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white font-bold text-sm active:scale-95 transition-all disabled:opacity-50"
        >
          {loading ? '⏳' : ar ? '🔄 غيّر الصور' : '🔄 Refresh'}
        </button>
      </div>
    </div>,
    document.body
  );
}
