import React, { memo } from 'react';
import { AlertCircle, RotateCcw, X, Hourglass } from 'lucide-react';
import type { SceneItem } from '../services/sceneImageService';

type Props = {
  scene: SceneItem;
  idx: number;
  total: number;
  isActive: boolean;
  isReordering: boolean;
  isCurrentlyGenerating: boolean;
  isGeneratingScenes: boolean;
  lang: string;
  // مرجع ثابت لأحدث الدوال (يُحدَّث في كل رسم للتطبيق) حتى لا تتغير خصائص البطاقة بلا داعٍ
  h: React.MutableRefObject<any>;
};

// بطاقة مشهد: لا تُعاد إلا إذا تغيّرت بياناتها هي
export const SceneCard = memo(({ scene, idx, total, isActive, isReordering, isCurrentlyGenerating, isGeneratingScenes, lang, h }: Props) => {
  return (
    <div
      onPointerDown={() => {
        h.current.pressTimer.current = setTimeout(() => {
          h.current.handleSaveSnapshot("قبل الترتيب");
          h.current.setIsReordering(true);
        }, 500);
      }}
      onPointerUp={() => {
        if (h.current.pressTimer.current) clearTimeout(h.current.pressTimer.current);
      }}
      onPointerCancel={() => {
        if (h.current.pressTimer.current) clearTimeout(h.current.pressTimer.current);
      }}
      onClick={() => {
        if (h.current.isReordering) return;
        h.current.setActiveSceneIndex(idx);
        h.current.focusViewer?.();
      }}
      onPointerLeave={() => {
        if (h.current.pressTimer.current) clearTimeout(h.current.pressTimer.current);
      }}
      className={`rounded-xl border p-1 cursor-pointer transition-all active:scale-95 flex flex-col gap-1 relative ${
        isActive
          ? 'ring-2 ring-purple-500 border-purple-500 bg-purple-950/40 shadow-xs'
          : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
      }`}
    >
      {isReordering && (
        <div className="absolute inset-0 z-20 bg-black/50 flex items-center justify-center gap-1 backdrop-blur-sm rounded-lg">
          <button
            disabled={idx === 0}
            onClick={(e) => { e.stopPropagation(); h.current.swapSceneImages(idx, idx - 1); }}
            className="p-1 rounded bg-slate-700 text-white disabled:opacity-30"
          >◀</button>
          <button
            disabled={idx === total - 1}
            onClick={(e) => { e.stopPropagation(); h.current.swapSceneImages(idx, idx + 1); }}
            className="p-1 rounded bg-slate-700 text-white disabled:opacity-30"
          >▶</button>
        </div>
      )}
      <div className="w-full aspect-[9/16] rounded-lg overflow-hidden bg-zinc-950 relative flex items-center justify-center">
        {scene.isFailed ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-rose-950/40 text-rose-400 p-0.5 text-center gap-0.5">
            <AlertCircle className="w-3 h-3 text-rose-500 shrink-0" />
            <span className="text-[7px] font-bold text-rose-300">{lang === 'ar' ? 'فشل' : 'Failed'}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                h.current.handleRetrySingleScene(idx);
              }}
              className="mt-0.5 p-1 rounded-full bg-rose-600/90 hover:bg-rose-500 text-white active:scale-90 transition-all shadow-xs"
              title={lang === 'ar' ? 'إعادة المحاولة ↻' : 'Retry ↻'}
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
          </div>
        ) : scene.imageUrl && !scene.isLoading ? (
          <img
            id={`scene-card-img-${idx}`}
            key={`${scene.id}_${scene.imageUrl}`}
            src={scene.imageUrl}
            alt={`Scene ${idx + 1}`}
            className="w-full h-full object-cover origin-top animate-in fade-in duration-200"
            loading="lazy"
          />
        ) : isCurrentlyGenerating ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-purple-950/30 text-purple-400 animate-pulse p-0.5 text-center gap-1">
            <div className="w-3.5 h-3.5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin shrink-0" />
            <span className="text-[7px] font-bold text-purple-300 leading-tight">{lang === 'ar' ? 'جارٍ التوليد' : 'Generating'}</span>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-900/60 text-zinc-400 p-0.5 text-center gap-1">
            <Hourglass className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <span className="text-[7px] font-bold text-zinc-400 leading-tight">{lang === 'ar' ? 'في الانتظار' : 'Pending'}</span>
          </div>
        )}

        {isGeneratingScenes && !scene.imageUrl && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              h.current.handleCancelSingleScene(scene.sceneIndex);
            }}
            className="absolute top-0.5 left-0.5 z-10 w-3.5 h-3.5 rounded-full bg-rose-600/90 text-white flex items-center justify-center active:scale-90"
            title={`إلغاء مشهد #${idx + 1}`}
          >
            <X className="w-2 h-2" />
          </button>
        )}

        {scene.imageUrl && !isGeneratingScenes && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              h.current.handleSwapSceneImage(scene.sceneIndex);
            }}
            className="absolute top-0.5 right-0.5 z-10 w-4 h-4 rounded-full bg-black/85 hover:bg-emerald-600 text-white flex items-center justify-center active:scale-90 transition-colors shadow-xs"
            title={lang === 'ar' ? `تبديل صورة مشهد #${idx + 1} 🔄` : `Swap image #${idx + 1} 🔄`}
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
        )}

        <span className="absolute bottom-0.5 right-0.5 bg-black/85 text-white text-[7px] font-bold px-1 py-0.2 rounded">
          #{idx + 1}
        </span>
      </div>
      <p className="text-[8px] text-zinc-400 truncate text-center font-medium leading-none px-0.5">
        {scene.sentenceText}
      </p>
    </div>
  );
});
