import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Upload, Sparkles, CheckCircle2, Trash2 } from 'lucide-react';
import { SceneItem, sceneImageService } from '../services/sceneImageService';

interface ManualImagesModalProps {
  isOpen: boolean;
  onClose: () => void;
  sceneItems: SceneItem[];
  onUpdateSceneImage: (sceneIndex: number, dataUrl: string, prompt?: string) => void;
  onUpdateScenePrompt?: (sceneIndex: number, prompt: string) => void;
  lang?: string;
  isDarkMode?: boolean;
}

const DEFAULT_STYLE_CONSISTENCY =
  'historical cinematic, highly detailed photorealistic masterpiece, dramatic theatrical lighting, volumetric atmosphere, vertical studio composition, 8k resolution, award-winning photography, no text, no watermark, no logos';

export const ManualImagesModal: React.FC<ManualImagesModalProps> = ({
  isOpen,
  onClose,
  sceneItems,
  onUpdateSceneImage,
  onUpdateScenePrompt,
  lang = 'ar',
  isDarkMode = true
}) => {
  const [styleModifier, setStyleModifier] = useState<string>(() => {
    try {
      return localStorage.getItem('hfd_style_modifier') || DEFAULT_STYLE_CONSISTENCY;
    } catch {
      return DEFAULT_STYLE_CONSISTENCY;
    }
  });
  const [promptStyle, setPromptStyle] = useState<'cinematic' | 'islamic' | 'minimalist'>('cinematic');
  const [promptsMap, setPromptsMap] = useState<Record<number, string>>({});
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const [copiedIndices, setCopiedIndices] = useState<Record<number, boolean>>({});
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [showStyleBox, setShowStyleBox] = useState<boolean>(false);
  const [bannerHidden, setBannerHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('hfd_hide_manual_banner') === 'true';
    } catch {
      return false;
    }
  });
  const [regeneratingAll, setRegeneratingAll] = useState<boolean>(false);
  const [regeneratingIndices, setRegeneratingIndices] = useState<Record<number, boolean>>({});
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const defaultQueries = [
    'peaceful nature landscape',
    'night sky stars',
    'calm sea water',
    'mountains landscape',
    'rain forest',
    'desert dunes',
    'sunrise nature',
    'sky clouds',
    'mosque architecture',
    'islamic geometric pattern',
    'mosque interior light',
    'mosque dome sunset',
    'islamic arch ornament',
    'mosque courtyard',
    'minaret sky',
    'an ancient golden lantern burning softly inside a sacred stone sanctuary'
  ];

  const isDefaultQuery = (p: string) => {
    const clean = (p || '').replace(/^\s*\d+\s*[:)]\s*/, '').trim().toLowerCase();
    return defaultQueries.some(dq => clean === dq.toLowerCase());
  };

  const generatePromptForScene = async (scene: SceneItem): Promise<string> => {
    const sentence = scene.sentenceText || '';
    if (!sentence) return `${scene.sceneIndex}: ${sceneImageService.synthesizeVisualPromptFromArabic(sentence, scene.sceneIndex, undefined, promptStyle)}`;

    const modelName = 'gemini-3.5-flash-lite';
    try {
      const res = await fetch('/api/gemini/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modelName,
          contents: `Translate and synthesize the following Arabic scene narration into a rich two-line ${promptStyle} English visual prompt for AI image generation (style: ${promptStyle}, no people, no faces, objects and lighting only, appropriate for vertical 9:16 format): "${sentence}"`,
          config: { temperature: 0.7 }
        })
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.text || (data?.candidates?.[0]?.content?.parts?.[0]?.text);
        if (text && text.trim().length > 10) {
          return `${scene.sceneIndex}: ${text.trim()}`;
        }
      } else {
        const errJson = await res.json().catch(() => ({}));
        console.log(`Prompt generation failed: HTTP ${res.status} (${errJson.error || 'error'}) using model ${modelName}`);
      }
    } catch (err: any) {
      console.log(`Prompt generation failed:`, err?.message || err, `using model ${modelName}`);
    }

    setNoticeMessage(lang === 'ar' ? 'تعذّر التوليد الذكي، استُخدم برومت مبسّط' : 'Smart generation failed, simplified prompt used');
    setTimeout(() => setNoticeMessage(null), 4000);
    return `${scene.sceneIndex}: ${sceneImageService.synthesizeVisualPromptFromArabic(sentence, scene.sceneIndex, undefined, promptStyle)}`;
  };

  const handleRegenerateSingle = async (sceneIndex: number) => {
    const scene = sceneItems.find(s => s.sceneIndex === sceneIndex);
    if (!scene) return;

    setRegeneratingIndices(prev => ({ ...prev, [sceneIndex]: true }));
    try {
      const newPrompt = await generatePromptForScene(scene);
      handlePromptChange(sceneIndex, newPrompt);
    } finally {
      setRegeneratingIndices(prev => ({ ...prev, [sceneIndex]: false }));
    }
  };

  const handleRegenerateAll = async () => {
    if (sceneItems.length === 0 || regeneratingAll) return;
    setRegeneratingAll(true);
    setNoticeMessage(null);

    const queue = [...sceneItems];
    for (let i = 0; i < queue.length; i += 2) {
      const batch = queue.slice(i, i + 2);
      await Promise.all(batch.map(async (scene) => {
        const current = promptsMap[scene.sceneIndex] || scene.cinematicPrompt || '';
        if (!current || isDefaultQuery(current)) {
          setRegeneratingIndices(prev => ({ ...prev, [scene.sceneIndex]: true }));
          try {
            const newPrompt = await generatePromptForScene(scene);
            handlePromptChange(scene.sceneIndex, newPrompt);
          } finally {
            setRegeneratingIndices(prev => ({ ...prev, [scene.sceneIndex]: false }));
          }
        }
      }));
    }
    setRegeneratingAll(false);
  };

  // Initialize or synchronize local prompts for scenes
  useEffect(() => {
    if (!isOpen) return;

    setPromptsMap((prev) => {
      const next = { ...prev };
      sceneItems.forEach((scene) => {
        const existing = next[scene.sceneIndex] || scene.cinematicPrompt || '';
        if (!existing || isDefaultQuery(existing)) {
          const initialPrompt = sceneImageService.synthesizeVisualPromptFromArabic(scene.sentenceText, scene.sceneIndex, undefined, promptStyle);
          next[scene.sceneIndex] = `${scene.sceneIndex}: ${initialPrompt}`;
        } else if (!next[scene.sceneIndex]) {
          next[scene.sceneIndex] = existing;
        }
      });
      return next;
    });
  }, [isOpen, sceneItems]);

  // Persist style modifier in localStorage
  useEffect(() => {
    try {
      localStorage.setItem('hfd_style_modifier', styleModifier);
    } catch {
      // التخزين غير متاح: تبقى القيمة في الذاكرة الحالية
    }
  }, [styleModifier]);

  if (!isOpen) return null;

  const handlePromptChange = (sceneIndex: number, newPrompt: string) => {
    setPromptsMap((prev) => ({ ...prev, [sceneIndex]: newPrompt }));
    onUpdateScenePrompt?.(sceneIndex, newPrompt);
  };

  const buildFullPrompt = (rawPrompt: string) => {
    const cleanPrompt = (rawPrompt || '').replace(/^\s*\d+\s*[:)]\s*/, '').trim().replace(/,+$/, '');
    const cleanMod = (styleModifier || '').trim().replace(/^,+/, '');
    if (cleanMod && cleanPrompt) {
      return `${cleanPrompt}, ${cleanMod}`;
    }
    return cleanPrompt || cleanMod;
  };

  // Copy single prompt (includes style modifier)
  const handleCopySingle = async (sceneIndex: number) => {
    const prompt = promptsMap[sceneIndex] || '';
    const fullPrompt = buildFullPrompt(prompt);
    try {
      await navigator.clipboard.writeText(fullPrompt);
      setCopiedIndices((prev) => ({ ...prev, [sceneIndex]: true }));
      setTimeout(() => {
        setCopiedIndices((prev) => ({ ...prev, [sceneIndex]: false }));
      }, 2000);
    } catch (e) {
      console.warn('Copy failed', e);
    }
  };

  // Copy all prompts formatted: 1) ... 2) ...
  const handleCopyAll = async () => {
    if (sceneItems.length === 0) return;

    const formattedLines = sceneItems.map((scene) => {
      const prompt = promptsMap[scene.sceneIndex] || scene.cinematicPrompt || '';
      const full = buildFullPrompt(prompt);
      return `${scene.sceneIndex}) ${full}`;
    });

    const fullText = formattedLines.join('\n\n');
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2500);
    } catch (e) {
      console.warn('Copy all failed', e);
    }
  };

  // Image Upload with Center-Crop to 1080x1920 (9:16)
  const handleFileChange = async (sceneIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingIndex(sceneIndex);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const targetW = 1080;
            const targetH = 1920; // 9:16
            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');

            if (!ctx) {
              reject(new Error('Canvas context unavailable'));
              return;
            }

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';

            const imgRatio = img.width / img.height;
            const targetRatio = targetW / targetH; // 9/16 = 0.5625

            let sx = 0;
            let sy = 0;
            let sw = img.width;
            let sh = img.height;

            if (imgRatio > targetRatio) {
              sw = img.height * targetRatio;
              sx = (img.width - sw) / 2;
            } else {
              sh = img.width / targetRatio;
              sy = (img.height - sh) / 2;
            }

            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
            const compressed = canvas.toDataURL('image/jpeg', 0.88);
            resolve(compressed);
          };
          img.onerror = () => reject(new Error('Invalid image file'));
          img.src = reader.result as string;
        };
        reader.onerror = () => reject(new Error('File read error'));
        reader.readAsDataURL(file);
      });

      const currentPrompt = promptsMap[sceneIndex];
      onUpdateSceneImage(sceneIndex, dataUrl, currentPrompt);
    } catch (err) {
      console.error('Image processing error:', err);
    } finally {
      setUploadingIndex(null);
      e.target.value = '';
    }
  };

  const handleRemoveImage = (sceneIndex: number) => {
    onUpdateSceneImage(sceneIndex, '', promptsMap[sceneIndex]);
  };

  return (
    <div
      className="fixed inset-0 z-[1000] bg-black/85 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md sm:max-w-2xl h-[100dvh] sm:max-h-[92vh] flex flex-col rounded-none sm:rounded-3xl border shadow-2xl overflow-hidden transition-all bg-white dark:bg-slate-900 ${
          isDarkMode ? 'border-slate-800 text-slate-100' : 'border-slate-200 text-slate-900'
        }`}
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        {/* 2) Sticky Header Bar (h-14, compact) */}
        <div className="shrink-0 h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-lg">✍️</span>
            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 truncate">
              {lang === 'ar' ? 'الإدخال اليدوي للصور' : 'Manual Image Input'}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors shrink-0 cursor-pointer shadow-xs border border-slate-200 dark:border-slate-700"
            aria-label="إغلاق"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* 3) Action Row under header */}
        <div className="shrink-0 px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyAll}
            disabled={sceneItems.length === 0}
            className={`flex-1 min-h-[44px] px-3 py-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shadow-sm active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed ${
              copiedAll
                ? 'bg-emerald-600 text-white'
                : 'bg-purple-600 hover:bg-purple-700 text-white'
            }`}
          >
            {copiedAll ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>
              {copiedAll
                ? lang === 'ar' ? '✓ تم نسخ كل البرومبتات بنجاح!' : 'All Copied!'
                : lang === 'ar' ? `نسخ كل البرومبتات (${sceneItems.length})` : `Copy All (${sceneItems.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleRegenerateAll}
            disabled={sceneItems.length === 0 || regeneratingAll}
            className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            title="إعادة توليد البرومتات لكل المشاهد"
          >
            <span>{regeneratingAll ? '⏳' : '🔄'}</span>
            <span>{regeneratingAll ? (lang === 'ar' ? 'جارٍ التوليد…' : 'Generating…') : (lang === 'ar' ? 'إعادة توليد البرومتات' : 'Regenerate Prompts')}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowStyleBox((prev) => !prev)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-black bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 border border-slate-300 dark:border-slate-700 shrink-0"
          >
            <span>🎨</span>
            <span>{lang === 'ar' ? 'الأسلوب' : 'Style'}</span>
          </button>
        </div>

        {/* 1) Scrollable Main Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4 space-y-4 [&>*]:min-w-0 [&>*]:max-w-full">
          {/* Notice Message Banner if any */}
          {noticeMessage && (
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-[11px] text-amber-900 dark:text-amber-100 border border-amber-300 dark:border-amber-800 box-border w-full animate-in fade-in">
              <span className="font-bold">{noticeMessage}</span>
              <button type="button" onClick={() => setNoticeMessage(null)} className="p-1 rounded hover:bg-amber-200 dark:hover:bg-amber-900">✕</button>
            </div>
          )}

          {/* 4) Instruction Banner (11px, no heavy background, dismissible with X) */}
          {!bannerHidden && (
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-[11px] text-purple-900 dark:text-purple-100 border border-purple-200 dark:border-purple-900/50 box-border w-full">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-purple-700 dark:text-purple-300 shrink-0" />
                <span className="font-bold truncate">
                  {lang === 'ar'
                    ? 'ألصقها في Flow أو Nano Banana ثم ارفع الصور هنا لتندمج تلقائياً.'
                    : 'Paste in Flow or Nano Banana then upload images here.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBannerHidden(true);
                  try {
                    localStorage.setItem('hfd_hide_manual_banner', 'true');
                  } catch {
                    // التخزين غير متاح: يبقى الشريط مخفياً في الجلسة الحالية
                  }
                }}
                className="p-1 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900 text-purple-800 dark:text-purple-200 shrink-0 cursor-pointer"
                aria-label="إخفاء التعليمات"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 5) Style Consistency Box (appears at top of scrollable area when toggled) */}
          {showStyleBox && (
        <div className="p-3.5 rounded-2xl bg-purple-50/80 dark:bg-purple-950/50 border border-purple-300 dark:border-purple-800/70 space-y-4 animate-in fade-in duration-200 shadow-sm box-border w-full">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
              <span>🎨</span>
              <span>{lang === 'ar' ? 'نمط التوليد:' : 'Generation Style:'}</span>
            </label>
            <button
              type="button"
              onClick={() => setShowStyleBox(false)}
              className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 font-bold px-1.5 py-0.5 rounded"
            >
              ✕
            </button>
          </div>
          <div className="flex gap-2">
            {(['cinematic', 'islamic', 'minimalist'] as const).map(s => (
              <button
                key={s}
                type="button"
                onClick={() => setPromptStyle(s)}
                className={`flex-1 px-2 py-1.5 rounded-lg text-[10px] font-bold ${promptStyle === s ? 'bg-purple-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700'}`}
              >
                {s === 'cinematic' ? (lang === 'ar' ? 'سينمائي' : 'Cinematic') : s === 'islamic' ? (lang === 'ar' ? 'إسلامي' : 'Islamic') : (lang === 'ar' ? 'مينيماليست' : 'Minimalist')}
              </button>
            ))}
          </div>
          <label className="text-xs font-black text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
            <span>⚙️</span>
            <span>{lang === 'ar' ? 'شرط ثبات الأسلوب (Style Consistency):' : 'Style Consistency Modifier:'}</span>
          </label>
          <textarea
            value={styleModifier}
            onChange={(e) => setStyleModifier(e.target.value)}
            rows={3}
            className="w-full box-border p-2.5 rounded-xl text-xs font-mono border focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 resize-y shadow-inner"
            placeholder="e.g. historical cinematic, volumetric atmosphere..."
            dir="ltr"
          />
        </div>
      )}

          {sceneItems.length === 0 ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-400 text-xs font-bold">
              {lang === 'ar'
                ? 'لا توجد مشاهد مسجلة بعد. اكتب نصاً في صندوق الإدخال الرئيسي أولاً.'
                : 'No scenes available yet. Enter script in main text box first.'}
            </div>
          ) : (
            sceneItems.map((scene) => {
              const currentPrompt = promptsMap[scene.sceneIndex] ?? scene.cinematicPrompt ?? '';
              const isCopied = !!copiedIndices[scene.sceneIndex];
              const isUploading = uploadingIndex === scene.sceneIndex;
              const hasImage = !!scene.imageUrl;

              return (
                <div
                  key={scene.id || scene.sceneIndex}
                  className={`p-4 rounded-2xl border transition-all space-y-3.5 box-border w-full max-w-full overflow-hidden ${
                    hasImage
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/60 ring-1 ring-emerald-500/20'
                      : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {/* Card Header: Scene info & Text */}
                  <div className="flex flex-wrap items-center gap-2 w-full box-border">
                    <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
                      <span className="px-2.5 py-1 rounded-xl bg-purple-200 dark:bg-purple-950 text-purple-900 dark:text-purple-200 font-mono text-xs font-black shrink-0">
                        #{scene.sceneIndex}
                      </span>
                      {scene.timeRange && (
                        <span className="text-xs text-slate-600 dark:text-slate-400 font-mono font-bold shrink-0">
                          ⏱ <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="inline-block font-mono">{scene.timeRange}</span>
                        </span>
                      )}
                      <span className={`flex items-center gap-1 text-xs font-extrabold whitespace-normal shrink-0 ${hasImage ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
                        {hasImage ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>{lang === 'ar' ? '✓ جاهزة' : '✓ Ready'}</span>
                          </>
                        ) : (
                          <span>{lang === 'ar' ? 'بلا صورة' : 'No image'}</span>
                        )}
                      </span>
                    </div>

                    {/* Arabic Sentence Text Preview */}
                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-bold line-clamp-2 w-full text-right whitespace-normal">
                      {scene.sentenceText}
                    </p>
                  </div>

                  {/* Main Grid: Prompt Field + Action & Upload Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-start w-full box-border">
                    {/* Editable Prompt Area (font-sans) */}
                    <div className="sm:col-span-8 flex flex-col gap-1.5 min-w-0 max-w-full box-border" dir="ltr">
                      <div className="flex items-center justify-between w-full">
                        <label className="text-xs font-black text-slate-700 dark:text-slate-300 text-left">
                          English Visual Prompt:
                        </label>
                        <button
                          type="button"
                          onClick={() => handleRegenerateSingle(scene.sceneIndex)}
                          disabled={regeneratingIndices[scene.sceneIndex]}
                          className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-950 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 flex items-center gap-1 transition-all active:scale-95 disabled:opacity-50"
                          title="إعادة توليد برومته وحده"
                        >
                          <span className={regeneratingIndices[scene.sceneIndex] ? 'animate-spin' : ''}>↻</span>
                          <span>{regeneratingIndices[scene.sceneIndex] ? (lang === 'ar' ? 'جارٍ…' : '…') : (lang === 'ar' ? 'توليد' : 'Regen')}</span>
                        </button>
                      </div>
                      <textarea
                        value={currentPrompt}
                        onChange={(e) => handlePromptChange(scene.sceneIndex, e.target.value)}
                        rows={4}
                        className="w-full box-border min-h-[96px] p-3 rounded-xl text-[13px] font-sans border focus:outline-none focus:ring-2 focus:ring-purple-500 resize-y bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 shadow-inner"
                        placeholder="Enter cinematic visual prompt..."
                        dir="ltr"
                      />
                    </div>

                    {/* Actions: Copy & Upload & Larger Thumbnail Preview */}
                    <div className="sm:col-span-4 flex flex-col gap-2.5 justify-center min-w-0 max-w-full box-border">
                      {/* Copy Single Button */}
                      <button
                        type="button"
                        onClick={() => handleCopySingle(scene.sceneIndex)}
                        className={`w-full box-border min-h-[44px] py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-xs active:scale-95 border ${
                          isCopied
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {isCopied ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
                        <span className="truncate">{isCopied ? (lang === 'ar' ? 'تم النسخ!' : 'Copied!') : (lang === 'ar' ? 'نسخ البرومبت' : 'Copy Prompt')}</span>
                      </button>

                      {/* Image Upload Input */}
                      <label
                        className={`w-full box-border min-h-[44px] py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer active:scale-95 border ${
                          isUploading
                            ? 'bg-purple-900/60 text-purple-200 border-purple-600 animate-pulse'
                            : 'bg-purple-600 hover:bg-purple-700 text-white border-purple-500'
                        }`}
                      >
                        <Upload className="w-4 h-4 shrink-0" />
                        <span className="truncate">
                          {isUploading
                            ? lang === 'ar' ? 'جارٍ الضغط...' : 'Processing...'
                            : hasImage
                            ? lang === 'ar' ? 'استبدال الصورة 📸' : 'Replace Image'
                            : lang === 'ar' ? 'رفع صورة (9:16) 📸' : 'Upload Image'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileChange(scene.sceneIndex, e)}
                          disabled={isUploading}
                        />
                      </label>

                      {/* Larger Thumbnail Preview if Image Exists (h-44, object-cover, 1080x1920) */}
                      {scene.imageUrl && (
                        <div className="w-full box-border flex flex-col gap-1.5 p-2 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 shadow-sm">
                          <div className="w-full h-44 rounded-xl overflow-hidden relative bg-black flex items-center justify-center box-border">
                            <img
                              src={scene.imageUrl}
                              alt={`Scene ${scene.sceneIndex}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(scene.sceneIndex)}
                              className="absolute top-2 left-2 z-10 p-1.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white shadow-md active:scale-90 transition-all cursor-pointer"
                              title={lang === 'ar' ? 'حذف الصورة' : 'Remove image'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="text-[11px] text-slate-600 dark:text-slate-400 font-mono font-bold text-center">
                            1080×1920
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 6) Sticky Footer: Close Button (44px height, padding bottom safe-area) */}
        <div
          className="shrink-0 p-4 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-lg"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] h-11 rounded-2xl text-sm font-black bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white dark:text-slate-950 text-white transition-all shadow-md active:scale-98 cursor-pointer flex items-center justify-center"
          >
            {lang === 'ar' ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
