import React, { useEffect, useState } from 'react';
import { listLinks, saveLink, removeLink, clearLinks, SavedLink } from '../services/savedLinksStore';
import { multiPlatformAudioService } from '../services/multiPlatformAudioService';

interface LinkExtrasProps {
  url: string;
  isDarkMode: boolean;
  lang: string;
  disabled?: boolean;
  onPick: (u: string) => void;
  onToast: (m: string) => void;
}

function youtubeId(u: string): string {
  try {
    const x = new URL(u);
    let h = x.hostname;
    if (h.startsWith('www.')) h = h.slice(4);
    const parts = x.pathname.split('/').filter(Boolean);
    if (h === 'youtu.be') return parts[0] || '';
    const v = x.searchParams.get('v');
    if (v) return v;
    if (['shorts', 'embed', 'live', 'v'].includes(parts[0])) return parts[1] || '';
  } catch {}
  return '';
}

function sitesFor(platform: string, u: string): { name: string; href: string }[] {
  const id = youtubeId(u);
  const enc = encodeURIComponent(u);
  const list: { name: string; href: string }[] = [];
  if (platform === 'youtube') {
    if (id) {
      list.push({ name: 'YouTubeToTranscript', href: `https://youtubetotranscript.com/transcript?v=${id}` });
      list.push({ name: 'YouTube-Transcript.io', href: `https://www.youtube-transcript.io/videos?id=${id}` });
    }
    list.push({ name: 'Tactiq', href: `https://tactiq.io/tools/run/youtube_transcript?yt=${enc}` });
    list.push({ name: 'DownSub', href: `https://downsub.com/?url=${enc}` });
  }
  if (platform === 'tiktok') {
    list.push({ name: 'TokScript', href: 'https://www.tokscript.com/' });
  }
  list.push({ name: 'TurboScribe', href: 'https://turboscribe.ai/' });
  return list;
}

const ICON: Record<string, string> = {
  youtube: '▶️',
  tiktok: '🎵',
  instagram: '📷',
  facebook: '📘',
  spotify: '🎧',
  unknown: '🔗'
};

export const LinkExtras: React.FC<LinkExtrasProps> = ({ url, isDarkMode, lang, disabled, onPick, onToast }) => {
  const ar = lang === 'ar';
  const [links, setLinks] = useState<SavedLink[]>(() => listLinks());
  const [showSaved, setShowSaved] = useState<boolean>(false);

  useEffect(() => {
    const refresh = () => setLinks(listLinks());
    window.addEventListener('hfd-links-changed', refresh);
    return () => window.removeEventListener('hfd-links-changed', refresh);
  }, []);

  const trimmed = (url || '').trim();
  const isUrl = trimmed.startsWith('http://') || trimmed.startsWith('https://');
  const platform = trimmed ? multiPlatformAudioService.detectPlatform(trimmed) : 'unknown';
  const sites = isUrl ? sitesFor(platform, trimmed) : [];

  const box = isDarkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200';
  const btn = isDarkMode
    ? 'bg-slate-700 text-slate-100 border-slate-600 hover:bg-slate-600'
    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100';

  const handleSave = () => {
    if (!isUrl) {
      onToast(ar ? 'ألصق رابطاً صالحاً أولاً' : 'Paste a valid link first');
      return;
    }
    saveLink(trimmed, platform);
    onToast(ar ? 'تم حفظ الرابط ✓' : 'Link saved ✓');
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };

  const openSite = async (href: string) => {
    await copyText(trimmed);
    onToast(
      ar
        ? 'تم نسخ الرابط. ألصقه في الموقع إن لم يُملأ تلقائياً، ثم انسخ النص الناتج وألصقه في المدخلات الذكية'
        : 'Link copied. Paste it on the site if needed, then paste the resulting text into Smart Inputs'
    );
    window.open(href, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={handleSave}
        disabled={disabled || !isUrl}
        className={`w-full py-2 rounded-2xl border text-xs font-bold transition-all active:scale-95 disabled:opacity-40 ${btn}`}
      >
        💾 {ar ? 'حفظ الرابط' : 'Save link'}
      </button>

      <div className={`rounded-2xl border ${box}`}>
        <button
          type="button"
          onClick={() => setShowSaved(!showSaved)}
          className="w-full px-3 py-2 flex items-center justify-between text-xs font-bold"
        >
          <span>🔖 {ar ? 'الروابط المحفوظة' : 'Saved links'} ({links.length})</span>
          <span>{showSaved ? '▲' : '▼'}</span>
        </button>
        {showSaved && (
          <div className="px-2 pb-2 space-y-1.5 max-h-48 overflow-y-auto">
            {links.length === 0 && (
              <div className="text-[11px] text-slate-400 px-1 py-2">{ar ? 'لا توجد روابط محفوظة بعد.' : 'No saved links yet.'}</div>
            )}
            {links.map((l) => (
              <div key={l.url} className={`flex items-center gap-1.5 rounded-xl border px-2 py-1.5 ${box}`}>
                <span className="shrink-0">{ICON[l.platform] || ICON.unknown}</span>
                <button
                  type="button"
                  onClick={() => {
                    onPick(l.url);
                    setShowSaved(false);
                  }}
                  disabled={disabled}
                  className="flex-1 min-w-0 text-left text-[11px] truncate"
                  style={{ direction: 'ltr' }}
                  title={l.url}
                >
                  {l.url}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyText(l.url);
                    onToast(ok ? (ar ? 'تم نسخ الرابط' : 'Link copied') : ar ? 'تعذر النسخ' : 'Copy failed');
                  }}
                  className="shrink-0 px-1.5 text-sm"
                >
                  📋
                </button>
                <button type="button" onClick={() => removeLink(l.url)} className="shrink-0 px-1.5 text-sm">
                  🗑️
                </button>
              </div>
            ))}
            {links.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  clearLinks();
                  onToast(ar ? 'تم مسح كل الروابط المحفوظة' : 'All saved links cleared');
                }}
                className="w-full text-[11px] text-rose-500 font-bold py-1"
              >
                {ar ? 'مسح الكل' : 'Clear all'}
              </button>
            )}
          </div>
        )}
      </div>

      {isUrl && (
        <div className={`rounded-2xl border p-2.5 ${box}`}>
          <div className="text-[11px] font-bold mb-1.5">
            🌐 {ar ? 'التفريغ خارج التطبيق (مواقع مختصة)' : 'Transcribe outside the app (specialized sites)'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {sites.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => openSite(s.href)}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold active:scale-95 ${btn}`}
              >
                {s.name} ↗
              </button>
            ))}
          </div>
          <div className="text-[10px] text-slate-400 mt-1.5 leading-snug">
            {ar
              ? 'يُنسخ الرابط تلقائياً ثم يُفتح الموقع. بعد ظهور النص انسخه وألصقه في «المدخلات الذكية». المواقع الخارجية قد تتغير أو تتوقف.'
              : 'The link is copied, then the site opens. Copy the resulting text into Smart Inputs. External sites may change or stop working.'}
          </div>
        </div>
      )}
    </div>
  );
};

export default LinkExtras;
