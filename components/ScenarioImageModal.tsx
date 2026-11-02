import React, { useState } from 'react';
import { ScriptScene } from '../types';
import { savioService } from '../services/geminiService';
import { 
  Sparkles, Image as ImageIcon, Download, Maximize2, 
  RotateCcw, Check, RefreshCw, X, Sliders, Film,
  Upload, Eye, Copy, ArrowRight, Layers, FileArchive
} from 'lucide-react';
import JSZip from 'jszip';
import { fileSaveService } from '../services/fileSaveService';

export interface VisualStyleOption {
  id: string;
  labelAr: string;
  labelFr: string;
  descriptionAr: string;
  icon: string;
  promptKeyword: string;
}

export const SCENARIO_VISUAL_STYLES: VisualStyleOption[] = [
  {
    id: 'cinematic',
    labelAr: '🎬 واقعي سينمائي عالي الدقة',
    labelFr: '🎬 Réaliste Cinématographique',
    descriptionAr: 'لقطة سينمائية واقعية 8K، إضاءة درامية حادة، عمق ميداني فائق',
    icon: '🎬',
    promptKeyword: 'cinematic'
  },
  {
    id: '3d-pixar',
    labelAr: '🎨 ثلاثي الأبعاد كرتوني (ديزني وبيكسار)',
    labelFr: '🎨 3D Stylisé Pixar / Disney',
    descriptionAr: 'شخصيات كرتونية معبرة ثلاثية الأبعاد بألوان زاهية ودافئة',
    icon: '🎨',
    promptKeyword: '3d-pixar'
  },
  {
    id: 'anime',
    labelAr: '🌸 أنمي واستوديو جيبلي',
    labelFr: '🌸 Anime Studio Ghibli',
    descriptionAr: 'رسم يدوي شاعري مفعم بالحياة، سماء متوهجة ولمسة فنية دافئة',
    icon: '🌸',
    promptKeyword: 'anime'
  },
  {
    id: 'heritage',
    labelAr: '🕌 تراثي وتاريخي إسلامي',
    labelFr: '🕌 Patrimoine & Historique Oriental',
    descriptionAr: 'عمارة إسلامية عريقة، أزياء تراثية وأجواء ليالي وقناديل دافئة',
    icon: '🕌',
    promptKeyword: 'heritage'
  },
  {
    id: 'satire',
    labelAr: '🎭 كاريكاتير ساخر معبّر',
    labelFr: '🎭 Caricature Satirique',
    descriptionAr: 'رسوم كرتونية تهكمية ورمزية سياسية واجتماعية عميقة',
    icon: '🎭',
    promptKeyword: 'satire'
  },
  {
    id: 'painting',
    labelAr: '🖌️ لوحة زيتية ومائية درامية',
    labelFr: '🖌️ Peinture à l\'Huile & Aquarelle',
    descriptionAr: 'ضربات فرشاة فنية زيتية وألوان مائية عاطفية مؤثرة',
    icon: '🖌️',
    promptKeyword: 'digital-art'
  }
];

interface ScenarioImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  scenes: ScriptScene[];
  onUpdateScenes: (updatedScenes: ScriptScene[]) => void;
  language?: 'ar' | 'fr';
  sourceScript?: string;
  onSelectImageForVideoBackground?: (imageUrl: string) => void;
  targetParagraphText?: string;
  targetParagraphIndex?: number;
}

export const ScenarioImageModal: React.FC<ScenarioImageModalProps> = ({
  isOpen,
  onClose,
  scenes,
  onUpdateScenes,
  language = 'ar',
  sourceScript = '',
  onSelectImageForVideoBackground,
  targetParagraphText,
  targetParagraphIndex
}) => {
  const isAr = language === 'ar';
  const [selectedStyle, setSelectedStyle] = useState<string>('cinematic');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1' | '4:3'>('16:9');
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [generatingSceneId, setGeneratingSceneId] = useState<string | null>(null);
  const [progressIndex, setProgressIndex] = useState<number>(0);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const [lightboxTitle, setLightboxTitle] = useState<string>('');
  const [editingPromptSceneId, setEditingPromptSceneId] = useState<string | null>(null);
  const [tempPrompt, setTempPrompt] = useState<string>('');
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // If targetParagraphText is provided, ensure a matching scene exists
  React.useEffect(() => {
    if (isOpen && targetParagraphText && targetParagraphText.trim()) {
      const trimmed = targetParagraphText.trim();
      const existing = scenes.find(s => s.text.includes(trimmed.slice(0, 40)) || trimmed.includes(s.text.slice(0, 40)));
      if (!existing) {
        const pNum = (targetParagraphIndex ?? 0) + 1;
        const newScene: ScriptScene = {
          id: `scene_para_${Date.now()}`,
          title: isAr ? `مشهد الفقرة ${pNum}` : `Scène Paragraphe ${pNum}`,
          text: trimmed,
          emotion: 'درامي',
          speed: 'متوسطة',
          pitch: 'متوسطة',
          speaker: isAr ? 'الراوي' : 'Narrateur'
        };
        onUpdateScenes([newScene, ...scenes]);
      }
    }
  }, [isOpen, targetParagraphText]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Generate Image for a single scene
  const handleGenerateSingleSceneImage = async (scene: ScriptScene, customPrompt?: string) => {
    setGeneratingSceneId(scene.id);
    try {
      let promptToUse = customPrompt || scene.imagePrompt;

      if (!promptToUse) {
        // Step 1: Craft descriptive English prompt via Gemini
        promptToUse = await savioService.generateSceneVisualPrompt(
          scene.text,
          scene.title,
          scene.emotion,
          selectedStyle,
          sourceScript.slice(0, 300)
        );
      }

      // Step 2: Generate the visual image
      const imageUrl = await savioService.generateScenarioImage(
        promptToUse,
        aspectRatio,
        {
          title: scene.title,
          text: scene.text,
          emotion: scene.emotion,
          style: selectedStyle
        }
      );

      const updated = scenes.map(s => 
        s.id === scene.id 
          ? { ...s, imageUrl, imagePrompt: promptToUse, isGeneratingImage: false } 
          : s
      );
      onUpdateScenes(updated);
      showToast(isAr ? `تم توليد صورة "${scene.title}" بنجاح!` : `Image de "${scene.title}" générée !`);
    } catch (err) {
      console.error('Error generating scene image:', err);
      showToast(isAr ? 'تعذر توليد الصورة، يرجى المحاولة ثانية' : 'Erreur lors de la génération de l\'image');
    } finally {
      setGeneratingSceneId(null);
    }
  };

  // Batch generate images for all scenes sequentially
  const handleGenerateAllImages = async () => {
    if (scenes.length === 0 || isGeneratingAll) return;

    setIsGeneratingAll(true);
    setProgressIndex(0);

    let currentList = [...scenes];

    for (let i = 0; i < currentList.length; i++) {
      const scene = currentList[i];
      setProgressIndex(i + 1);
      setGeneratingSceneId(scene.id);

      try {
        const promptToUse = await savioService.generateSceneVisualPrompt(
          scene.text,
          scene.title,
          scene.emotion,
          selectedStyle,
          sourceScript.slice(0, 300)
        );

        const imageUrl = await savioService.generateScenarioImage(
          promptToUse,
          aspectRatio,
          {
            title: scene.title,
            text: scene.text,
            emotion: scene.emotion,
            style: selectedStyle
          }
        );

        currentList = currentList.map((s, idx) => 
          idx === i ? { ...s, imageUrl, imagePrompt: promptToUse } : s
        );
        onUpdateScenes(currentList);
      } catch (err) {
        console.warn(`Failed scene image ${i + 1}:`, err);
      }
    }

    setGeneratingSceneId(null);
    setIsGeneratingAll(false);
    showToast(isAr ? `اكتمل توليد صور جميع المشاهد (${scenes.length}) بنجاح!` : `Toutes les images ont été générées !`);
  };

  // Download individual image
  const handleDownloadImage = async (imageUrl: string, title: string) => {
    try {
      await fileSaveService.saveFile({
        blob: imageUrl,
        baseName: `${title.replace(/\s+/g, '_')}_scenario`,
        kind: 'image',
        ext: 'png',
        mimeType: 'image/png'
      });
    } catch {
      const a = document.createElement('a');
      a.href = imageUrl;
      a.download = `${title.replace(/\s+/g, '_')}_scenario.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  // Handle local user image upload for a scene
  const handleUploadCustomImage = (sceneId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        const updated = scenes.map(s => s.id === sceneId ? { ...s, imageUrl: result } : s);
        onUpdateScenes(updated);
        showToast(isAr ? 'تم استيراد الصورة بنجاح للمشهد' : 'Image personnalisée importée !');
      }
    };
    reader.readAsDataURL(file);
  };

  // Download all generated scene images bundled in a ZIP file
  const handleDownloadStoryboardZip = async () => {
    const scenesWithImages = scenes.filter(s => s.imageUrl);
    if (scenesWithImages.length === 0) {
      showToast(isAr ? 'يرجى توليد صورة لمشهد واحد على الأقل أولاً' : 'Générez au moins une image d\'abord');
      return;
    }

    setIsDownloadingZip(true);
    try {
      const zip = new JSZip();
      const imgFolder = zip.folder('scenario_images');

      // Add each image to ZIP
      for (let i = 0; i < scenesWithImages.length; i++) {
        const scene = scenesWithImages[i];
        if (!scene.imageUrl) continue;

        // Extract base64 payload
        const base64Data = scene.imageUrl.split(',')[1];
        if (base64Data) {
          imgFolder?.file(`Scene_${i + 1}_${scene.emotion}.png`, base64Data, { base64: true });
        }
      }

      // Add a readable scenario script text file
      const scriptContent = `HFD STUDIO - AI SCENARIO STORYBOARD\n` +
        `Date: ${new Date().toLocaleString()}\n` +
        `Style: ${selectedStyle}\n` +
        `Aspect Ratio: ${aspectRatio}\n` +
        `Total Scenes: ${scenes.length}\n\n` +
        `============================================================\n\n` +
        scenes.map((s, idx) => (
          `[المشهد ${idx + 1}: ${s.title}]\n` +
          `نبرة المشهد: ${s.emotion} | السرعة: ${s.speed} | الطبقة: ${s.pitch}\n` +
          `الوصف الفني للصورة (Prompt): ${s.imagePrompt || 'N/A'}\n` +
          `نص المشهد:\n${s.text}\n\n` +
          `------------------------------------------------------------\n`
        )).join('\n');

      zip.file('script_scenario_storyboard.txt', scriptContent);

      const content = await zip.generateAsync({ type: 'blob' });
      const saved = await fileSaveService.saveFile({
        blob: content,
        baseName: `hfd_scenario_storyboard_${Date.now()}`,
        ext: 'zip',
        kind: 'backup',
        mimeType: 'application/zip'
      });
      if (!saved.success) return;

      showToast(isAr ? 'تم تنزيل حقيبة صور السيناريو (ZIP) بنجاح!' : 'Archive ZIP téléchargée avec succès !');
    } catch (err) {
      console.error('Error generating storyboard ZIP:', err);
      showToast(isAr ? 'حدث خطأ أثناء تجميع ملف ZIP' : 'Erreur lors de la création du ZIP');
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const imagesCount = scenes.filter(s => s.imageUrl).length;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl border border-amber-500/30 bg-neutral-950 shadow-2xl shadow-amber-500/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toast Alert */}
        {toastMessage && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-amber-500 text-black font-extrabold text-xs shadow-xl flex items-center gap-2 animate-in slide-in-from-top duration-200">
            <Sparkles className="w-4 h-4" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10 bg-neutral-900/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-white">
                  {isAr ? 'مولد صور السيناريو والستوري بورد بالذكاء الاصطناعي' : 'Générateur d\'Images de Scénario & Storyboard IA'}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {imagesCount} / {scenes.length} {isAr ? 'صورة جاهزة' : 'images'}
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                {isAr 
                  ? 'توليد صور فوتوغرافية وسينمائية حية لكل مشهد من نصوص السيناريو بأساليب متعددة.'
                  : 'Générez des illustrations visuelles captivantes pour chaque scène de votre scénario.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Download Storyboard ZIP */}
            <button
              type="button"
              onClick={handleDownloadStoryboardZip}
              disabled={isDownloadingZip || imagesCount === 0}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-amber-300 border border-amber-500/20 text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-40"
              title={isAr ? 'تحميل جميع الصور والسيناريو في ملف مضغوط ZIP' : 'Télécharger tout en ZIP'}
            >
              {isDownloadingZip ? (
                <div className="w-3.5 h-3.5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
              ) : (
                <FileArchive className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">{isAr ? 'تحميل كـ ZIP' : 'Télécharger ZIP'}</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* TARGET PARAGRAPH SPECIFIC GENERATION BANNER */}
        {targetParagraphText && (
          <div className="p-3.5 mx-5 mt-4 rounded-2xl bg-gradient-to-r from-rose-500/20 via-amber-500/20 to-purple-500/20 border border-amber-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md animate-in fade-in duration-200">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-400 text-black flex items-center justify-center font-black text-xs shrink-0 shadow-sm">
                🎨
              </div>
              <div>
                <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                  <span>{isAr ? `توليد مشهد تصويري مخصص للفقرة ${(targetParagraphIndex ?? 0) + 1}:` : `Scène Visuelle Paragraphe ${(targetParagraphIndex ?? 0) + 1} :`}</span>
                </span>
                <p className="text-xs text-white/90 line-clamp-1 font-serif mt-0.5">
                  « {targetParagraphText} »
                </p>
              </div>
            </div>
            {(() => {
              const targetScene = scenes.find(s => s.text.includes(targetParagraphText.trim().slice(0, 30))) || scenes[0];
              if (!targetScene) return null;
              return (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      await handleGenerateSingleSceneImage(targetScene);
                      if (onSelectImageForVideoBackground) {
                        setTimeout(() => {
                          const updated = scenes.find(s => s.id === targetScene.id);
                          if (updated?.imageUrl) {
                            onSelectImageForVideoBackground(updated.imageUrl);
                          }
                        }, 500);
                      }
                    }}
                    disabled={generatingSceneId === targetScene.id}
                    className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs transition-all shadow-md flex items-center gap-1.5"
                  >
                    {generatingSceneId === targetScene.id ? (
                      <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 fill-black" />
                    )}
                    <span>{isAr ? 'توليد المشهد وتعيينه كخلفية' : 'Générer & Définir comme fond'}</span>
                  </button>

                  {targetScene.imageUrl && onSelectImageForVideoBackground && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectImageForVideoBackground(targetScene.imageUrl!);
                        showToast(isAr ? 'تم تثبيت صورة هذه الفقرة كخلفية للفيديو المصدّر!' : 'Arrière-plan vidéo mis à jour !');
                      }}
                      className="px-3 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-extrabold text-xs transition-all shadow-md flex items-center gap-1"
                      title={isAr ? 'تثبيت كخلفية لفيديو الـ MP4 المصدّر' : 'Définir comme fond vidéo'}
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تثبيت كخلفية للمشهد' : 'Fond Vidéo'}</span>
                    </button>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* Modal Controls Toolbar (Style & Aspect Ratio & Batch Generate) */}
        <div className="p-4 bg-neutral-900/50 border-b border-white/5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Visual Style Selection */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-neutral-400 flex items-center gap-1">
                <Sliders className="w-3.5 h-3.5 text-amber-400" />
                <span>{isAr ? 'الأسلوب الفني:' : 'Style visuel :'}</span>
              </span>
              <div className="flex items-center gap-1.5 bg-black/60 p-1 rounded-xl border border-white/10 flex-wrap">
                {SCENARIO_VISUAL_STYLES.map(style => (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => setSelectedStyle(style.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                      selectedStyle === style.id
                        ? 'bg-amber-400 text-black shadow-md'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <span>{style.icon}</span>
                    <span>{isAr ? style.labelAr.split(' ')[1] : style.labelFr.split(' ')[1]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Aspect Ratio Selection */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-neutral-400">
                {isAr ? 'الأبعاد:' : 'Format :'}
              </span>
              <div className="flex items-center gap-1 bg-black/60 p-1 rounded-xl border border-white/10 text-xs">
                {(['16:9', '9:16', '1:1', '4:3'] as const).map(ratio => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    className={`px-2 py-0.5 rounded-lg font-bold font-mono text-[11px] transition-all ${
                      aspectRatio === ratio
                        ? 'bg-amber-400 text-black shadow'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                    title={
                      ratio === '16:9' ? (isAr ? 'عريض (يوتيوب وسينما)' : 'Paysage 16:9')
                      : ratio === '9:16' ? (isAr ? 'عمودي (ريلز وتيك توك)' : 'Vertical 9:16')
                      : ratio === '1:1' ? (isAr ? 'مربع (إنستغرام)' : 'Carré 1:1')
                      : (isAr ? 'كلاسيكي 4:3' : 'Standard 4:3')
                    }
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Batch Generate Action Bar */}
          <div className="flex items-center justify-between gap-3 pt-1 border-t border-white/5">
            <div className="text-[11px] text-neutral-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>
                {isAr 
                  ? `النمط الحالي: ${SCENARIO_VISUAL_STYLES.find(s => s.id === selectedStyle)?.labelAr} (${aspectRatio})`
                  : `Style : ${SCENARIO_VISUAL_STYLES.find(s => s.id === selectedStyle)?.labelFr}`}
              </span>
            </div>

            <button
              type="button"
              onClick={handleGenerateAllImages}
              disabled={isGeneratingAll || scenes.length === 0}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-black font-extrabold text-xs shadow-lg shadow-amber-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-2 disabled:opacity-40"
            >
              {isGeneratingAll ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  <span>
                    {isAr 
                      ? `جاري توليد المشهد ${progressIndex} من ${scenes.length}...`
                      : `Génération scène ${progressIndex}/${scenes.length}...`}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 fill-black" />
                  <span>
                    {isAr 
                      ? `✨ توليد صور لجميع المشاهد (${scenes.length}) دفعة واحدة` 
                      : `✨ Générer toutes les scènes (${scenes.length})`}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Scenes Grid Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 scrollbar-thin scrollbar-thumb-white/20">
          {scenes.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-white/10 bg-white/5 space-y-3">
              <Film className="w-10 h-10 text-neutral-500 mx-auto" />
              <h5 className="text-sm font-bold text-neutral-300">
                {isAr ? 'لا توجد مشاهد مسجلة في السيناريو' : 'Aucune scène dans le scénario'}
              </h5>
              <p className="text-xs text-neutral-500 max-w-md mx-auto">
                {isAr 
                  ? 'يرجى كتابة نص في المحرر وتقسيمه إلى مشاهد أولاً من تبويب مخرج المشاهد لتوليد صور معبرة عنه.'
                  : 'Veuillez saisir votre texte et le découper en scènes d\'abord.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {scenes.map((scene, idx) => {
                const isGeneratingThis = generatingSceneId === scene.id;
                const hasImage = !!scene.imageUrl;

                return (
                  <div
                    key={scene.id}
                    className={`rounded-2xl border transition-all p-3.5 flex flex-col justify-between space-y-3 ${
                      hasImage 
                        ? 'bg-neutral-900 border-amber-500/30 shadow-lg' 
                        : 'bg-neutral-900/60 border-white/10'
                    }`}
                  >
                    {/* Scene Header */}
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-amber-400/20 text-amber-400 flex items-center justify-center font-bold text-xs font-mono">
                          {idx + 1}
                        </span>
                        <h4 className="text-xs font-extrabold text-white truncate max-w-[140px]">
                          {scene.title}
                        </h4>
                      </div>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/5 text-amber-300 border border-white/10">
                        {scene.emotion}
                      </span>
                    </div>

                    {/* Image Preview / Placeholder */}
                    <div className="relative rounded-xl overflow-hidden bg-black/70 border border-white/10 aspect-video flex items-center justify-center group">
                      {scene.imageUrl ? (
                        <>
                          <img
                            src={scene.imageUrl}
                            alt={scene.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          {/* Image Action Overlay */}
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2">
                            <button
                              type="button"
                              onClick={() => {
                                setLightboxImageUrl(scene.imageUrl!);
                                setLightboxTitle(scene.title);
                              }}
                              className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm"
                              title={isAr ? 'عرض ملء الشاشة' : 'Plein écran'}
                            >
                              <Maximize2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadImage(scene.imageUrl!, scene.title)}
                              className="p-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black backdrop-blur-sm font-bold"
                              title={isAr ? 'تحميل الصورة (PNG)' : 'Télécharger'}
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            {onSelectImageForVideoBackground && (
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectImageForVideoBackground(scene.imageUrl!);
                                  showToast(isAr ? 'تم تعيين الصورة كخلفية لفيديو الموجة الصوتية!' : 'Définie comme arrière-plan vidéo !');
                                }}
                                className="p-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white backdrop-blur-sm font-bold"
                                title={isAr ? 'استخدام كخلفية للفيديو' : 'Utiliser comme fond vidéo'}
                              >
                                <Film className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="text-center p-3 space-y-1.5">
                          <ImageIcon className="w-8 h-8 text-neutral-600 mx-auto" />
                          <p className="text-[11px] text-neutral-500">
                            {isAr ? 'لم يتم توليد صورة بعد' : 'Pas d\'image générée'}
                          </p>
                        </div>
                      )}

                      {/* Loading Spinner */}
                      {isGeneratingThis && (
                        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center gap-2 p-3 z-10">
                          <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                          <span className="text-[11px] font-bold text-amber-300">
                            {isAr ? 'جاري رسم المشهد...' : 'Génération de l\'image...'}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Scene Text Snippet */}
                    <p className="text-[11px] text-neutral-300 line-clamp-2 leading-relaxed bg-black/40 p-2 rounded-xl border border-white/5 font-sans">
                      « {scene.text} »
                    </p>

                    {/* Prompt View / Edit Accordion */}
                    {editingPromptSceneId === scene.id ? (
                      <div className="space-y-1.5 pt-1">
                        <textarea
                          rows={2}
                          value={tempPrompt}
                          onChange={(e) => setTempPrompt(e.target.value)}
                          placeholder="English descriptive prompt..."
                          className="w-full bg-black/80 border border-amber-400/50 rounded-xl p-2 text-[10px] text-amber-200 focus:outline-none"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              handleGenerateSingleSceneImage(scene, tempPrompt);
                              setEditingPromptSceneId(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-400 text-black font-extrabold text-[10px]"
                          >
                            {isAr ? 'توليد بالوصف' : 'Générer'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPromptSceneId(null)}
                            className="px-2.5 py-1 rounded-lg bg-white/10 text-neutral-400 text-[10px]"
                          >
                            {isAr ? 'إلغاء' : 'Annuler'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      scene.imagePrompt && (
                        <div className="flex items-center justify-between text-[10px] text-neutral-500 bg-white/5 px-2 py-1 rounded-lg">
                          <span className="truncate max-w-[200px]" title={scene.imagePrompt}>
                            🎨 {scene.imagePrompt}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setTempPrompt(scene.imagePrompt || '');
                              setEditingPromptSceneId(scene.id);
                            }}
                            className="text-amber-400 hover:underline shrink-0 text-[10px]"
                          >
                            {isAr ? 'تعديل' : 'Modifier'}
                          </button>
                        </div>
                      )
                    )}

                    {/* Card Actions Footer */}
                    <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/5">
                      {/* Upload custom image */}
                      <label className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white cursor-pointer transition-colors" title={isAr ? 'رفع صورة من جهازك لهذا المشهد' : 'Importer image'}>
                        <Upload className="w-3.5 h-3.5" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadCustomImage(scene.id, e)}
                        />
                      </label>

                      {/* Generate / Regenerate Button */}
                      <button
                        type="button"
                        onClick={() => handleGenerateSingleSceneImage(scene)}
                        disabled={isGeneratingThis || isGeneratingAll}
                        className={`flex-1 py-1.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                          hasImage
                            ? 'bg-white/10 hover:bg-white/20 text-neutral-200 border border-white/10'
                            : 'bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-black border border-amber-500/30'
                        } disabled:opacity-40`}
                      >
                        {isGeneratingThis ? (
                          <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        ) : hasImage ? (
                          <RefreshCw className="w-3 h-3" />
                        ) : (
                          <Sparkles className="w-3 h-3 text-amber-400" />
                        )}
                        <span>
                          {hasImage 
                            ? (isAr ? 'إعادة رسم' : 'Régénérer') 
                            : (isAr ? 'توليد الصورة' : 'Générer l\'image')}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Bottom Footer */}
        <div className="p-4 bg-neutral-900 border-t border-white/10 flex items-center justify-between text-xs text-neutral-400">
          <div className="flex items-center gap-2">
            <span className="font-bold text-amber-400">
              💡 {isAr ? 'ملاحظة إخراجية:' : 'Conseil :'}
            </span>
            <span>
              {isAr 
                ? 'يتم استنباط وصف كل صورة تلقائياً من دلالات النص وحوار الشخصيات ونبرة المشهد.'
                : 'La description visuelle est déduite sémantiquement du dialogue et des émotions.'}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold transition-all"
          >
            {isAr ? 'إغلاق ومتابعة' : 'Fermer'}
          </button>
        </div>
      </div>

      {/* Lightbox Modal for Fullscreen Image Zoom */}
      {lightboxImageUrl && (
        <div 
          className="fixed inset-0 z-60 bg-black/95 flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxImageUrl(null)}
        >
          <div className="relative max-w-4xl max-h-[85vh] flex flex-col items-center">
            <img
              src={lightboxImageUrl}
              alt={lightboxTitle}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[75vh] rounded-2xl object-contain shadow-2xl border border-white/20"
            />
            <div className="flex items-center justify-between w-full mt-3 px-2">
              <span className="text-sm font-bold text-white">
                {lightboxTitle}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadImage(lightboxImageUrl, lightboxTitle)}
                  className="px-4 py-1.5 rounded-xl bg-amber-400 text-black font-extrabold text-xs flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تحميل' : 'Télécharger'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxImageUrl(null)}
                  className="px-4 py-1.5 rounded-xl bg-white/10 text-white text-xs font-bold"
                >
                  {isAr ? 'إغلاق' : 'Fermer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
