import React, { useEffect, useState } from 'react';
import { Fold } from './Fold';
import { askConfirm } from '../services/confirmDialog';
import { aiVideoHasKey } from '../services/aiVideoService';
import { AI_VIDEO_MODELS, AI_VIDEO_DURS } from '../services/aiVideoModels';
import type { SceneItem } from '../services/sceneImageService';

/* توليد مقطع فيديو للمشهد بالذكاء (اختياري): متوقف افتراضياً، طلب واحد لكل ضغطة بعد تأكيد الكلفة. */
interface Props {
  lang: string;
  isDarkMode: boolean;
  scene: SceneItem;
  busy: boolean;
  onGenerate: (p: { prompt: string; duration: number; model: string }) => void;
}

const LS_ON = 'hfd_aivideo_on';
const LS_MODEL = 'hfd_aivideo_model';
const lsGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };

export const AiVideoPanel = ({ lang, isDarkMode, scene, busy, onGenerate }: Props) => {
  const ar = lang === 'ar';
  const dk = isDarkMode;
  const [on, setOn] = useState<boolean>(() => lsGet(LS_ON) === '1');
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [model, setModel] = useState<string>(() => { const m = lsGet(LS_MODEL); return AI_VIDEO_MODELS.some((x) => x.id === m) ? (m as string) : AI_VIDEO_MODELS[0].id; });
  const [dur, setDur] = useState(5);
  const defPrompt = (scene.cinematicPrompt || scene.sentenceText || '').slice(0, 400);
  const [prompt, setPrompt] = useState(defPrompt);

  useEffect(() => { setPrompt((scene.cinematicPrompt || scene.sentenceText || '').slice(0, 400)); }, [scene.id]);
  useEffect(() => { if (on) aiVideoHasKey().then(setHasKey); }, [on]);

  const toggle = () => { const n = !on; setOn(n); lsSet(LS_ON, n ? '1' : '0'); };
  const pick = (id: string) => { setModel(id); lsSet(LS_MODEL, id); };
  const mLabel = AI_VIDEO_MODELS.find((m) => m.id === model)?.label || model;

  const go = async () => {
    if (!prompt.trim() || busy) return;
    const ok = await askConfirm(ar
      ? `سيُرسَل طلب واحد إلى Pollinations لتوليد مقطع ${dur} ث بنموذج ${mLabel}. قد يُخصم من رصيد Pollen لديك (أغلب النماذج مدفوعة) وقد يستغرق دقيقة أو أكثر. متابعة؟`
      : `One request will be sent to Pollinations for a ${dur}s clip (${mLabel}). It may use your Pollen balance (most models are paid) and can take a minute or more. Continue?`,
      ar ? 'توليد' : 'Generate');
    if (!ok) return;
    onGenerate({ prompt: prompt.trim(), duration: dur, model });
  };

  const box = dk ? 'bg-slate-950/60 border-slate-700' : 'bg-white border-slate-200';
  const chip = (a: boolean) => `h-8 px-2.5 rounded-lg border text-xs font-extrabold active:scale-95 ${a ? 'bg-purple-600 border-purple-600 text-white' : (dk ? 'bg-slate-800 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-700')}`;
  const big = `h-10 px-3 rounded-xl border text-xs font-extrabold active:scale-95 disabled:opacity-50 ${dk ? 'bg-slate-800 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-800'}`;
  const s1 = ar ? 'ث' : 's';

  return (
    <Fold icon="✨" isDarkMode={isDarkMode} title={ar ? 'فيديو بالذكاء (اختياري)' : 'AI video (optional)'} summary={on ? (ar ? 'مفعّل' : 'on') : (ar ? 'متوقف' : 'off')}>
      <div className="space-y-2 text-xs">
        <div className={`rounded-xl border p-2 space-y-2 ${box}`}>
          <button type="button" onClick={toggle} role="switch" aria-checked={on} className="flex items-center gap-2 w-full text-start min-h-[36px]">
            <span className={`w-10 h-6 rounded-full shrink-0 flex items-center px-0.5 transition-all ${on ? 'bg-emerald-600 justify-end' : 'bg-slate-500 justify-start'}`}><span className="w-5 h-5 rounded-full bg-white" /></span>
            <span className="font-extrabold leading-snug">{ar ? 'تفعيل توليد الفيديو بالذكاء' : 'Enable AI video'}</span>
          </button>
          <div className="opacity-70 leading-snug">{ar ? 'متوقف افتراضياً. لا يُرسَل أي طلب إلا بضغطك على «جرّب مقطعاً واحداً» وبعد تأكيد الكلفة. يحتاج مفتاح Pollinations ورصيداً.' : 'Off by default. Nothing is sent unless you tap the button and confirm. Needs a Pollinations key and balance.'}</div>
        </div>
        {on && (
          <div className={`rounded-xl border p-2 space-y-2 ${box}`}>
            {hasKey === false && <div className="leading-snug text-amber-500 font-bold">{ar ? 'لا يوجد مفتاح Pollinations. أضفه من «🔑 المفاتيح» ثم أعد فتح هذه اللوحة.' : 'No Pollinations key. Add it in Keys.'}</div>}
            <div className="font-bold">{ar ? 'النموذج' : 'Model'}</div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {AI_VIDEO_MODELS.map((m) => <button key={m.id} type="button" className={chip(model === m.id)} onClick={() => pick(m.id)}>{m.label}</button>)}
            </div>
            <div className="opacity-70 leading-snug">{AI_VIDEO_MODELS.find((m) => m.id === model)?.hint}</div>
            <div className="font-bold">{ar ? `مدة المقطع (مشهدك ${Math.max(1, Math.round((scene.endSec ?? 0) - (scene.startSec ?? 0)))} ${s1})` : 'Clip length'}</div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {AI_VIDEO_DURS.map((d) => <button key={d} type="button" className={chip(dur === d)} onClick={() => setDur(d)}>{d}{s1}</button>)}
            </div>
            <div className="font-bold">{ar ? 'وصف المقطع (الإنجليزية أدق)' : 'Clip prompt'}</div>
            <textarea dir="auto" rows={3} maxLength={400} value={prompt} onChange={(e) => setPrompt(e.target.value)}
              className={`w-full rounded-lg border p-2 text-xs ${dk ? 'bg-slate-900 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-800'}`} />
            <div className="opacity-70 leading-snug">{ar ? '1 طلب · مقطع واحد لهذا المشهد فقط · قد يُخصم من رصيد Pollen.' : '1 request · this scene only · may use Pollen balance.'}</div>
            <button type="button" disabled={busy || !prompt.trim() || hasKey === false} className={big} onClick={go}>
              {busy ? (ar ? '⏳ جارٍ التوليد…' : '⏳ Generating…') : (ar ? '🎬 جرّب مقطعاً واحداً' : '🎬 Try one clip')}
            </button>
          </div>
        )}
      </div>
    </Fold>
  );
};
