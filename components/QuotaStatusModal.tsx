import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { geminiImagesOn, setGeminiImages } from '../services/fluxClient';
import { CfCheck } from './CfCheck';

interface QuotaStatus {
  model: string;
  ok: number;
  rateLimited: number;
  lastLimitAt?: number;
}

interface Usage {
  resetAt: number;
  hasKey: boolean;
  counts: { text: number; voice: number; image: number; other: number; rejected: number };
  blocks: { model: string; until: number }[];
  cf?: { hasKey: boolean; images: number; voiceSec: number; neurons: number; failed: number; limit: number; imageCost: number; voiceCostPerMin: number; warn: boolean; resetAt: number; blockedUntil: number };
  startedAt?: number;
}

const AI_SFX_KEY = 'hfd_ai_sfx';
const readAiSfx = (): boolean => {
  try { return localStorage.getItem(AI_SFX_KEY) === '1'; } catch { return false; }
};

const hhmm = (t: number) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export const QuotaStatusModal = ({ isOpen, onClose, status, lang }: { isOpen: boolean; onClose: () => void; status: QuotaStatus[]; lang: string }) => {
  // كل الهوكس قبل أي return مبكر
  const [usage, setUsage] = useState<Usage | null>(null);
  const [aiSfx, setAiSfx] = useState<boolean>(readAiSfx);
  const [gImg, setGImg] = useState<boolean>(geminiImagesOn);

  useEffect(() => {
    if (!isOpen) return;
    let alive = true;
    setAiSfx(readAiSfx());
    fetch('/api/quota-usage')
      .then((r) => r.json())
      .then((u) => { if (alive && u && u.counts) setUsage(u); })
      .catch(() => {});
    return () => { alive = false; };
  }, [isOpen]);

  if (!isOpen) return null;
  const ar = lang === 'ar';
  const c = usage?.counts;

  const toggleSfx = () => {
    const next = !aiSfx;
    setAiSfx(next);
    try { localStorage.setItem(AI_SFX_KEY, next ? '1' : '0'); } catch { /* ignore */ }
  };

  return (
    <div className="fixed inset-0 z-[2000] bg-black/80 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-sm max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-3xl p-4 shadow-2xl space-y-3" dir={ar ? 'rtl' : 'ltr'} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm">{ar ? 'الحصة والاستهلاك' : 'Quota & usage'}</h3>
          <button onClick={onClose}><X size={18} /></button>
        </div>

        <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-3 space-y-2 text-xs">
          <div className="font-bold">{ar ? 'طلبات Gemini اليوم' : "Today's Gemini requests"}</div>
          {c ? (
            <div className="grid grid-cols-4 gap-1.5 text-center">
              {[
                [ar ? 'نص' : 'Text', c.text],
                [ar ? 'صوت' : 'Voice', c.voice],
                [ar ? 'صور' : 'Images', c.image],
                [ar ? 'مرفوض' : 'Rejected', c.rejected]
              ].map(([label, n]) => (
                <div key={String(label)} className="rounded-lg bg-white dark:bg-slate-900 py-1.5">
                  <div className="text-base font-black">{n}</div>
                  <div className="text-[10px] opacity-70">{label}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="opacity-60">{ar ? 'جارٍ التحميل…' : 'Loading…'}</div>
          )}
          {usage && (
            <div className="text-[11px] opacity-80">
              {ar ? `تتجدد الحصة اليومية نحو ${hhmm(usage.resetAt)}` : `Daily quota resets around ${hhmm(usage.resetAt)}`}
            </div>
          )}
          {usage && usage.blocks.length > 0 && (
            <div className="space-y-1">
              {usage.blocks.map((b) => (
                <div key={b.model} className="flex justify-between rounded-lg bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 px-2 py-1 text-[11px]">
                  <span className="font-mono">{b.model}</span>
                  <span className="font-bold">{ar ? `محجوب حتى ${hhmm(b.until)}` : `blocked until ${hhmm(b.until)}`}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <CfCheck ar={ar} />
        <CfCheck ar={ar} url="/api/srv-check" label={ar ? '🔎 فحص Pollinations وGoogle وAzure' : '🔎 Test Pollinations, Google, Azure'} />

        {usage?.cf?.hasKey && (
          <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-3 space-y-1.5 text-xs">
            <div className="font-bold">{ar ? 'استهلاك Cloudflare اليوم' : "Today's Cloudflare usage"}</div>
            <div className="flex justify-between">
              <span>{ar ? `${usage.cf.images} صورة` : `${usage.cf.images} images`}</span>
              <span className="font-mono">{`≈ ${Math.round(usage.cf.images * usage.cf.imageCost)} Neurons`}</span>
            </div>
            <div className="flex justify-between">
              <span>{ar ? `صوت ${(usage.cf.voiceSec / 60).toFixed(1)} د` : `voice ${(usage.cf.voiceSec / 60).toFixed(1)} min`}</span>
              <span className="font-mono">{`≈ ${Math.round((usage.cf.voiceSec / 60) * usage.cf.voiceCostPerMin)} Neurons`}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span>{ar ? `المجموع (المتبقي ≈ ${Math.max(0, Math.floor((usage.cf.limit - usage.cf.neurons) / usage.cf.imageCost))} صورة)` : 'Total'}</span>
              <span className="font-mono">{`≈ ${usage.cf.neurons} / ${usage.cf.limit}`}</span>
            </div>
            {usage.startedAt ? <div className="text-[10px] opacity-60">{ar ? `الخادم يعمل منذ ${hhmm(usage.startedAt)}` : `Server up since ${hhmm(usage.startedAt)}`}</div> : null}
            <div className="text-[11px] opacity-80">{ar ? `تتجدد 00:00 UTC (${hhmm(usage.cf.resetAt)} بتوقيتك). الرقم تقديري.` : `Resets 00:00 UTC (${hhmm(usage.cf.resetAt)} local). Estimate.`}</div>
            {usage.cf.warn && usage.cf.blockedUntil === 0 && (
              <div className="rounded-lg bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 px-2 py-1 text-[11px] font-bold">{ar ? '⚠ اقتربت من الحد اليومي' : '⚠ Near the daily limit'}</div>
            )}
            {usage.cf.blockedUntil > 0 && (
              <div className="rounded-lg bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 px-2 py-1 text-[11px] font-bold">{ar ? `محجوب حتى ${hhmm(usage.cf.blockedUntil)}` : `blocked until ${hhmm(usage.cf.blockedUntil)}`}</div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => { const v = !gImg; setGImg(v); setGeminiImages(v); }}
          className="w-full flex items-center justify-between gap-3 rounded-xl bg-slate-100 dark:bg-slate-800 p-3 text-start active:scale-[0.99]"
        >
          <span className="flex flex-col text-xs">
            <span className="font-bold">{ar ? 'صور Gemini (تستهلك الحصة)' : 'Gemini images (uses quota)'}</span>
            <span className="text-[11px] opacity-70">
              {ar ? 'متوقف = الصور عبر Cloudflare/Pollinations ولا يُرسَل أي طلب صور إلى Gemini.' : 'Off = images via Cloudflare/Pollinations, no Gemini image requests.'}
            </span>
          </span>
          <span className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-black ${gImg ? 'bg-amber-500 text-white' : 'bg-emerald-600 text-white'}`}>
            {gImg ? (ar ? 'يعمل' : 'On') : (ar ? 'متوقف' : 'Off')}
          </span>
        </button>

        <button
          type="button"
          onClick={toggleSfx}
          className="w-full flex items-center justify-between gap-3 rounded-xl bg-slate-100 dark:bg-slate-800 p-3 text-start active:scale-[0.99]"
        >
          <span className="flex flex-col text-xs">
            <span className="font-bold">{ar ? 'تصنيف المؤثرات الصوتية بـ Gemini' : 'Classify sound effects with Gemini'}</span>
            <span className="text-[11px] opacity-70">
              {ar ? 'يستهلك طلباً عند كل توليد صوت. متوقف = كشف محلي مجاني.' : 'Uses 1 request per voice generation. Off = free local detection.'}
            </span>
          </span>
          <span className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-black ${aiSfx ? 'bg-amber-500 text-white' : 'bg-emerald-600 text-white'}`}>
            {aiSfx ? (ar ? 'يعمل' : 'On') : (ar ? 'متوقف' : 'Off')}
          </span>
        </button>

        <div className="space-y-2">
          <div className="text-[11px] font-bold opacity-70">{ar ? 'حالة النماذج' : 'Models Status'}</div>
          {status.map((s) => (
            <div key={s.model} className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
              <span className="font-mono">{s.model.split('-').slice(1).join('-')}</span>
              <span className={`font-bold ${s.rateLimited > 0 ? 'text-amber-500' : 'text-emerald-500'}`}>
                {s.ok} / {s.ok + s.rateLimited}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
