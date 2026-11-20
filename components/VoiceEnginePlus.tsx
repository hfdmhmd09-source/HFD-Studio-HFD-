import React, { useRef, useState } from 'react';
import { Upload, Square } from 'lucide-react';
import { audioBufferToWavBlob, GeneratedVoiceResult } from '../services/androidVoiceEngine';
import { makeUrl } from '../services/blobUrls';
import { TtsServerSheet, SERVER_SHORT } from './TtsServerSheet';

export type VoiceEngineMode = 'auto' | 'edge' | 'gemini';
const KEY = 'hfd_voice_engine';

export const readVoiceEngine = (): VoiceEngineMode => {
  try { const v = localStorage.getItem(KEY); return v === 'edge' || v === 'gemini' ? v : 'auto'; } catch { return 'auto'; }
};
export const saveVoiceEngine = (v: VoiceEngineMode) => { try { localStorage.setItem(KEY, v); } catch { /* ignore */ } };

const MAX_BYTES = 40 * 1024 * 1024;
const MAX_SECONDS = 15 * 60;

/** استيراد ملف صوتي كنتيجة صوت جاهزة (بلا أي طلب API) */
export async function importVoiceFile(file: File, ar: boolean): Promise<GeneratedVoiceResult> {
  if (!/^audio\//.test(file.type) && !/\.(mp3|wav|m4a|aac|ogg|opus|flac|webm)$/i.test(file.name)) {
    throw new Error(ar ? 'الملف ليس صوتياً' : 'Not an audio file');
  }
  if (file.size > MAX_BYTES) throw new Error(ar ? 'الملف كبير (الحد 40MB)' : 'File too large (40MB max)');
  const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
  const ctx = new Ctx({ sampleRate: 24000 });
  let buf: AudioBuffer;
  try {
    buf = await ctx.decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new Error(ar ? 'تعذّرت قراءة الملف (صيغة غير مدعومة)' : 'Cannot decode this file');
  } finally {
    ctx.close().catch(() => {});
  }
  if (buf.duration > MAX_SECONDS) throw new Error(ar ? 'الملف أطول من 15 دقيقة' : 'Longer than 15 minutes');

  const wav = audioBufferToWavBlob(buf);
  const data = buf.getChannelData(0);
  const n = 80;
  const block = Math.floor(data.length / n) || 1;
  const peaks: number[] = [];
  for (let i = 0; i < n; i++) {
    let max = 0;
    const end = Math.min((i + 1) * block, data.length);
    for (let j = i * block; j < end; j += 4) { const v = Math.abs(data[j]); if (v > max) max = v; }
    peaks.push(Math.min(1, Math.max(0.08, max * 1.6)));
  }
  const isMp3 = /mp3|mpeg/i.test(file.type) || /\.mp3$/i.test(file.name);
  return {
    audioBlobUrl: makeUrl(wav),
    mp3BlobUrl: makeUrl(isMp3 ? file : new Blob([wav], { type: 'audio/mp3' })),
    duration: buf.duration,
    waveformPoints: peaks,
    srtContent: '',
    txtContent: '',
    chunkCount: 1,
    engineUsed: 'imported'
  };
}

interface RowProps {
  engine: VoiceEngineMode;
  setEngine: (v: VoiceEngineMode) => void;
  onImport: (f: File) => void;
  onStop: () => void;
  generating: boolean;
  server?: string;
  setServer?: (s: string) => void;
  ar: boolean;
  isDarkMode: boolean;
}

export const VoiceEngineRow = (p: RowProps) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [sheet, setSheet] = useState(false);
  const srvName = p.server && p.server !== 'auto' ? (SERVER_SHORT[p.server] || p.server) : '';
  const opts: { id: VoiceEngineMode; label: string; icon: string }[] = [
    { id: 'auto', label: p.ar ? 'تلقائي' : 'Auto', icon: '✨' },
    { id: 'edge', label: (p.ar ? 'مجاني' : 'Free') + (srvName ? ` · ${srvName}` : '') + (p.setServer && p.engine === 'edge' ? ' ▾' : ''), icon: '🆓' },
    { id: 'gemini', label: 'Gemini', icon: '💎' }
  ];
  const hint = p.engine === 'auto'
    ? (p.ar ? 'Gemini أولاً، وعند نفاد الحصة أو الفشل ينتقل إلى Edge المجاني تلقائياً.' : 'Gemini first, falls back to free Edge when quota is out or it fails.')
    : p.engine === 'edge'
    ? (p.ar ? 'صوت مجاني فقط (لا يستهلك حصة Gemini). اضغط الزر مرة ثانية لاختيار الخادم.' : 'Free voice only (no Gemini quota). Tap again to choose the server.')
    : (p.ar ? 'Gemini فقط (أعلى جودة) ويستهلك الحصة.' : 'Gemini only (best quality), uses quota.');
  const box = p.isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50/70 border-slate-100';
  return (
    <div id="hfd-voice-engine" className={`rounded-2xl border p-2.5 space-y-2 scroll-mt-2 ${box}`} dir={p.ar ? 'rtl' : 'ltr'}>
      <div className="text-[11px] font-extrabold opacity-70">{p.ar ? 'محرك الصوت' : 'Voice engine'}</div>
      <div className={`grid grid-cols-3 gap-1 p-1 rounded-xl ${p.isDarkMode ? 'bg-slate-900' : 'bg-white'}`}>
        {opts.map((o) => (
          <button
            key={o.id}
            type="button"
            disabled={p.generating}
            onClick={() => { if (o.id === 'edge' && p.engine === 'edge' && p.setServer) setSheet(true); else p.setEngine(o.id); }}
            className={`py-2 rounded-lg text-[11px] font-black transition-all active:scale-95 disabled:opacity-60 ${
              p.engine === o.id ? 'bg-indigo-600 text-white shadow' : (p.isDarkMode ? 'text-slate-300' : 'text-slate-600')
            }`}
          >
            <span className="me-1">{o.icon}</span>{o.label}
          </button>
        ))}
      </div>
      <div className="text-[10px] leading-snug opacity-70">{hint}</div>
      {p.generating ? (
        <button
          type="button"
          onClick={p.onStop}
          className="w-full py-2.5 rounded-xl bg-rose-600 text-white text-xs font-black flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
          {p.ar ? 'إيقاف التوليد' : 'Stop generation'}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className={`w-full py-2.5 rounded-xl border border-dashed text-xs font-black flex items-center justify-center gap-2 active:scale-[0.98] ${
            p.isDarkMode ? 'border-slate-600 text-slate-200' : 'border-slate-300 text-slate-700'
          }`}
        >
          <Upload className="w-4 h-4" />
          <span className="flex flex-col items-center leading-tight">
            <span>{p.ar ? 'استيراد ملف صوت' : 'Import audio file'}</span>
            <span dir="ltr" className="text-[10px] font-medium opacity-70">mp3 / wav / m4a</span>
          </span>
        </button>
      )}
      {p.setServer && <TtsServerSheet open={sheet} onClose={() => setSheet(false)} server={p.server || 'auto'} setServer={p.setServer} ar={p.ar} isDarkMode={p.isDarkMode} />}
      <input
        ref={fileRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac"
        className="hidden"
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) p.onImport(f);
        }}
      />
    </div>
  );
};
