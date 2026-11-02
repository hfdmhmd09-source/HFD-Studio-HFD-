import React, { useState } from 'react';

interface Step { step: string; ok: boolean; msg: string }

/** زر فحص مفتاحي Cloudflare (للصور والصوت) مع نتيجة كل خطوة */
export const CfCheck = ({ ar, url = '/api/cf-check', label }: { ar: boolean; url?: string; label?: string }) => {
  const [busy, setBusy] = useState(false);
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [err, setErr] = useState('');
  const run = async () => {
    if (busy) return;
    setBusy(true); setErr(''); setSteps(null);
    try {
      const r = await fetch(url);
      const j = await r.json();
      if (!Array.isArray(j?.steps)) throw new Error('رد غير متوقع');
      setSteps(j.steps);
    } catch (e: any) { setErr(String(e?.message || e).slice(0, 80)); }
    finally { setBusy(false); }
  };
  return (
    <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-3 space-y-2 text-xs">
      <button type="button" onClick={run} disabled={busy} className="w-full py-2 rounded-lg bg-indigo-600 text-white font-black active:scale-95 disabled:opacity-60">
        {busy ? (ar ? 'جارٍ الفحص…' : 'Checking…') : (label || (ar ? '🔎 اختبار مفتاح Cloudflare' : '🔎 Test Cloudflare key'))}
      </button>
      {err && <div className="text-rose-500 font-bold">{err}</div>}
      {steps && (
        <ul className="space-y-1">
          {steps.map((s, i) => (
            <li key={i} className={s.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
              <span className="font-black">{s.ok ? '✓' : '✗'} {s.step}:</span> <span className="opacity-90">{s.msg}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
