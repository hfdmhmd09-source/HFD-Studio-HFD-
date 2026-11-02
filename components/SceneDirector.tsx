import React, { useState, useEffect } from 'react';
import { ScriptScene, VoiceControls } from '../types';
import { splitSmart } from '../services/safeSplit';
import { askConfirm } from '../services/confirmDialog';
import { savioService } from '../services/geminiService';
import { 
  Split, Film, Play, Pause, Trash2, Plus, 
  RotateCcw, Sliders, Sparkles, Volume2, 
  ChevronDown, ChevronUp, Layers, Check, ArrowRight,
  Maximize2, Volume1, Shuffle, AlertCircle, Image as ImageIcon,
  Download, RefreshCw, X
} from 'lucide-react';

interface SceneDirectorProps {
  sourceText: string;
  onUpdateSourceText: (text: string) => void;
  baseVoiceControls: VoiceControls;
  baseVoiceName: string;
  language?: 'ar' | 'fr';
  onGenerateSceneAudio?: (scene: ScriptScene) => Promise<string>;
  onApplyScenesToScript?: (consolidatedText: string) => void;
  scenes?: ScriptScene[];
  onUpdateScenes?: (scenes: ScriptScene[]) => void;
  onOpenImageStudio?: () => void;
}

export const SceneDirector: React.FC<SceneDirectorProps> = ({
  sourceText,
  onUpdateSourceText,
  baseVoiceControls,
  baseVoiceName,
  language = 'ar',
  onGenerateSceneAudio,
  onApplyScenesToScript,
  scenes: externalScenes,
  onUpdateScenes: externalUpdateScenes,
  onOpenImageStudio
}) => {
  const isAr = language === 'ar';
  const [internalScenes, setInternalScenes] = useState<ScriptScene[]>([]);
  const scenes = externalScenes !== undefined ? externalScenes : internalScenes;

  const setScenes = (newScenesOrFn: ScriptScene[] | ((prev: ScriptScene[]) => ScriptScene[])) => {
    if (typeof newScenesOrFn === 'function') {
      const updated = newScenesOrFn(scenes);
      if (externalUpdateScenes) externalUpdateScenes(updated);
      setInternalScenes(updated);
    } else {
      if (externalUpdateScenes) externalUpdateScenes(newScenesOrFn);
      setInternalScenes(newScenesOrFn);
    }
  };

  const [activeSceneId, setActiveSceneId] = useState<string | null>(null);
  const [playingSceneId, setPlayingSceneId] = useState<string | null>(null);
  const [audioElements, setAudioElements] = useState<Record<string, HTMLAudioElement>>({});
  const [splitMethod, setSplitMethod] = useState<'paragraphs' | 'sentences' | 'dialogue'>('paragraphs');
  const [appliedFeedback, setAppliedFeedback] = useState<string | null>(null);
  const [generatingImageSceneId, setGeneratingImageSceneId] = useState<string | null>(null);
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);
  const [zoomImageTitle, setZoomImageTitle] = useState<string>('');

  // Available tones and emotional profiles for scenes
  const SCENE_TONES = [
    { id: 'درامي', labelAr: '🎭 درامي مشحون', labelFr: '🎭 Dramatique', color: 'from-rose-500/20 to-purple-500/20 border-rose-500/40 text-rose-300' },
    { id: 'ساخر', labelAr: '😏 ساخر / تهكمي', labelFr: '😏 Ironique / Sarcastique', color: 'from-yellow-500/20 to-amber-500/20 border-yellow-500/40 text-yellow-300' },
    { id: 'حماسي', labelAr: '🔥 حماسي متصاعد', labelFr: '🔥 Énergique / Épique', color: 'from-orange-500/20 to-red-500/20 border-orange-500/40 text-orange-300' },
    { id: 'هادئ', labelAr: '🌿 هادئ / تأملي', labelFr: '🌿 Calme / Poétique', color: 'from-emerald-500/20 to-teal-500/20 border-emerald-500/40 text-emerald-300' },
    { id: 'قوي', labelAr: '⚡ قوي / رسمي', labelFr: '⚡ Solennel / Autoritaire', color: 'from-blue-500/20 to-indigo-500/20 border-blue-500/40 text-blue-300' },
    { id: 'همس', labelAr: '🤫 همس حميم', labelFr: '🤫 Murmure / Confidentiel', color: 'from-cyan-500/20 to-sky-500/20 border-cyan-500/40 text-cyan-300' },
    { id: 'استنكار', labelAr: '❓ استنكار مدهوش', labelFr: '❓ Indigné / Interrogatif', color: 'from-violet-500/20 to-pink-500/20 border-violet-500/40 text-violet-300' },
    { id: 'شديد', labelAr: '💥 ذروة انفعالية', labelFr: '💥 Climax Intense', color: 'from-red-600/20 to-rose-600/20 border-red-500/40 text-red-300' }
  ];

  const SCENE_SPEEDS = [
    { id: 'بطيئة', labelAr: 'بطيئة (تمهل)', labelFr: 'Lente (Solennelle)' },
    { id: 'متوسطة', labelAr: 'متوسطة (طبيعي)', labelFr: 'Moyenne (Naturelle)' },
    { id: 'سريعة', labelAr: 'سريعة (إعلاني/عاجل)', labelFr: 'Rapide (Dynamique)' }
  ];

  const SCENE_PITCHES = [
    { id: 'منخفضة', labelAr: 'منخفضة (رخيمة)', labelFr: 'Grave' },
    { id: 'متوسطة', labelAr: 'متوسطة', labelFr: 'Médium' },
    { id: 'عالية', labelAr: 'عالية (مشرقة/متوترة)', labelFr: 'Aiguë' }
  ];

  // Heuristic Tone Detector based on punctuation and keywords
  const detectSceneTone = (text: string): { emotion: string; speed: string; pitch: string } => {
    const trimmed = text.trim();
    if (trimmed.includes('؟!') || trimmed.includes('؟!؟') || trimmed.includes('أهكذا') || trimmed.includes('كيف يعقل')) {
      return { emotion: 'استنكار', speed: 'متوسطة', pitch: 'عالية' };
    }
    if (trimmed.includes('!') || trimmed.includes('حذار') || trimmed.includes('عاجل') || trimmed.includes('انتبه')) {
      return { emotion: 'حماسي', speed: 'سريعة', pitch: 'متوسطة' };
    }
    if (trimmed.includes('...') || trimmed.includes('همس') || trimmed.includes('بصوت خافت') || trimmed.includes('سراً')) {
      return { emotion: 'همس', speed: 'بطيئة', pitch: 'منخفضة' };
    }
    if (trimmed.includes('سخر') || trimmed.includes('ضحك') || trimmed.includes('يا للعجب') || trimmed.includes('حقاً؟')) {
      return { emotion: 'ساخر', speed: 'سريعة', pitch: 'متوسطة' };
    }
    if (trimmed.includes('قال') && trimmed.includes(':') && trimmed.length < 90) {
      return { emotion: 'درامي', speed: 'متوسطة', pitch: 'متوسطة' };
    }
    return { emotion: baseVoiceControls.emotion || 'متوسط', speed: baseVoiceControls.speed || 'متوسطة', pitch: baseVoiceControls.pitch || 'متوسطة' };
  };

  // Perform Automatic Split on the sourceText
  const handleAutoSplit = (method: 'paragraphs' | 'sentences' | 'dialogue' = splitMethod) => {
    const raw = sourceText.trim();
    if (!raw) return;

    let parts: string[] = [];

    if (method === 'paragraphs') {
      // Split by double newline or single newline
      parts = raw.split(/\n+/).map(p => p.trim()).filter(Boolean);
    } else if (method === 'sentences') {
      // Split by sentence terminators: . or ! or ? or ؟ or ؛ followed by space or newline
      parts = splitSmart(raw, { spaced: '.!?؟؛', lines: true }).map(p => p.trim()).filter(Boolean);
    } else if (method === 'dialogue') {
      // Split by quotes, dashes (—), or colon markers (اسم:)
      // لا يُحذف أي سطر قصير («نعم!»، «لا.»)
      parts = splitSmart(raw, { after: '\n"»', before: '\n', spaced: '—–' }).map(p => p.trim()).filter(Boolean);
    }

    // Fallback if splitting yielded 1 or no parts
    if (parts.length <= 1) {
      // Split by commas or fullstops
      parts = splitSmart(raw, { spaced: '،,.;!?؟' }).map(p => p.trim()).filter(Boolean);
    }

    if (parts.length === 0) {
      parts = [raw];
    }

    const generatedScenes: ScriptScene[] = parts.map((chunk, index) => {
      const tone = detectSceneTone(chunk);
      return {
        id: `scene_${Date.now()}_${index}`,
        title: isAr ? `المشهد ${index + 1}` : `Scène ${index + 1}`,
        text: chunk,
        emotion: tone.emotion,
        speed: tone.speed,
        pitch: tone.pitch,
        speaker: chunk.startsWith('قال') || chunk.includes(':') 
          ? (isAr ? 'حوار' : 'Dialogue') 
          : (isAr ? 'الراوي' : 'Narrateur')
      };
    });

    setScenes(generatedScenes);
    if (generatedScenes.length > 0) {
      setActiveSceneId(generatedScenes[0].id);
    }

    setAppliedFeedback(
      isAr 
        ? `تم تقسيم النص تلقائياً إلى ${generatedScenes.length} مشاهد مع نبرات موجهة لكل مشهد!` 
        : `Texte découpé en ${generatedScenes.length} scènes avec directions d'intonation !`
    );
    setTimeout(() => setAppliedFeedback(null), 3500);
  };

  // Consolidate scenes with directorial tags back into the performance script
  const handleConsolidateToScript = async () => {
    if (scenes.length === 0) return;
    if (!(await askConfirm(isAr ? 'سيُستبدل نص المخطوطة الرئيسية بنص المشاهد مع وسوم النبرة. متابعة؟' : 'Remplacer le script principal par les scènes ?'))) return;

    // Transform each scene into text with explicit directorial bracket hints
    const consolidated = scenes.map((sc, idx) => {
      const toneTag = `[مشهد ${idx + 1}: نبرة ${sc.emotion}، سرعة ${sc.speed}]`;
      return `${toneTag}\n${sc.text}`;
    }).join('\n\n');

    if (onApplyScenesToScript) {
      onApplyScenesToScript(consolidated);
    } else {
      onUpdateSourceText(consolidated);
    }

    setAppliedFeedback(
      isAr 
        ? 'تم دمج توجيهات نبرات المشاهد في المخطوطة الرئيسية بنجاح!' 
        : 'Directives des scènes injectées dans le script principal !'
    );
    setTimeout(() => setAppliedFeedback(null), 3000);
  };

  const handleUpdateScene = (id: string, updates: Partial<ScriptScene>) => {
    setScenes(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const handleDeleteScene = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setScenes(prev => {
      const filtered = prev.filter(s => s.id !== id);
      return filtered.map((s, idx) => ({
        ...s,
        title: isAr ? `المشهد ${idx + 1}` : `Scène ${idx + 1}`
      }));
    });
  };

  const handleAddSceneAfter = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const index = scenes.findIndex(s => s.id === id);
    if (index === -1) return;

    const newScene: ScriptScene = {
      id: `scene_${Date.now()}_new`,
      title: isAr ? `المشهد ${index + 2}` : `Scène ${index + 2}`,
      text: isAr ? 'اكتب نص المشهد الجديد هنا...' : 'Nouveau dialogue / texte de scène...',
      emotion: 'درامي',
      speed: 'متوسطة',
      pitch: 'متوسطة',
      speaker: isAr ? 'الراوي' : 'Narrateur'
    };

    const updated = [...scenes];
    updated.splice(index + 1, 0, newScene);
    const reindexed = updated.map((s, idx) => ({
      ...s,
      title: isAr ? `المشهد ${idx + 1}` : `Scène ${idx + 1}`
    }));
    setScenes(reindexed);
    setActiveSceneId(newScene.id);
  };

  // Preview play scene audio if available
  const handleToggleScenePlay = (scene: ScriptScene, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!scene.audioBlobUrl) return;

    if (playingSceneId === scene.id) {
      audioElements[scene.id]?.pause();
      setPlayingSceneId(null);
    } else {
      // Pause any other playing audio
      Object.values(audioElements).forEach((a: HTMLAudioElement) => a.pause());

      let audio = audioElements[scene.id];
      if (!audio) {
        audio = new Audio(scene.audioBlobUrl);
        audio.onended = () => setPlayingSceneId(null);
        setAudioElements(prev => ({ ...prev, [scene.id]: audio }));
      }
      audio.currentTime = 0;
      audio.play();
      setPlayingSceneId(scene.id);
    }
  };

  const handleGenerateIndividualScene = async (scene: ScriptScene, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onGenerateSceneAudio) return;

    handleUpdateScene(scene.id, { isGenerating: true });
    try {
      const audioUrl = await onGenerateSceneAudio(scene);
      handleUpdateScene(scene.id, { audioBlobUrl: audioUrl, isGenerating: false });
    } catch (err) {
      handleUpdateScene(scene.id, { isGenerating: false });
    }
  };

  // Generate visual artwork image for a scene
  const handleGenerateSceneImage = async (scene: ScriptScene, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setGeneratingImageSceneId(scene.id);
    try {
      const prompt = await savioService.generateSceneVisualPrompt(
        scene.text,
        scene.title,
        scene.emotion,
        'cinematic',
        sourceText.slice(0, 300)
      );

      const imageUrl = await savioService.generateScenarioImage(
        prompt,
        '16:9',
        {
          title: scene.title,
          text: scene.text,
          emotion: scene.emotion,
          style: 'cinematic'
        }
      );

      handleUpdateScene(scene.id, { imageUrl, imagePrompt: prompt });
      setAppliedFeedback(isAr ? `تم رسم وتوليد صورة "${scene.title}" بنجاح!` : `Image de "${scene.title}" générée !`);
      setTimeout(() => setAppliedFeedback(null), 3000);
    } catch (err) {
      console.error('Error generating scene image:', err);
    } finally {
      setGeneratingImageSceneId(null);
    }
  };

  return (
    <div className="rounded-3xl border border-amber-500/20 bg-gradient-to-b from-neutral-900/90 to-black/90 p-5 md:p-6 space-y-6 shadow-2xl relative">
      {/* Lightbox Modal */}
      {zoomImageUrl && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-4 backdrop-blur-md"
          onClick={() => setZoomImageUrl(null)}
        >
          <div className="relative max-w-4xl max-h-[85vh] flex flex-col items-center">
            <img 
              src={zoomImageUrl} 
              alt={zoomImageTitle} 
              referrerPolicy="no-referrer"
              className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl border border-white/20"
            />
            <div className="flex items-center justify-between w-full mt-3 px-2">
              <span className="text-sm font-bold text-white">{zoomImageTitle}</span>
              <button
                type="button"
                onClick={() => setZoomImageUrl(null)}
                className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold"
              >
                ✕ {isAr ? 'إغلاق' : 'Fermer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {appliedFeedback && (
        <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-between animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 animate-spin" />
            <span>{appliedFeedback}</span>
          </div>
          <button 
            type="button" 
            onClick={() => setAppliedFeedback(null)} 
            className="text-neutral-400 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Header: Title & Auto-Split Trigger Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center font-bold">
              <Film className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-extrabold text-white">
              {isAr ? 'مخرج المشاهد والنبرات المتعددة (Multi-Scene Director)' : 'Régie & Découpage Scénique'}
            </h4>
          </div>
          <p className="text-xs text-neutral-400 mt-1">
            {isAr 
              ? 'قسّم النص إلى مشاهد بناءً على الفواصل والسطور، وخصص نبرة وسرعة وطبقة كل مشهد على حدة.' 
              : 'Découpez votre texte en scènes distinctes et réglez l\'intonation, la vitesse et le ton pour chacune.'}
          </p>
        </div>

        {/* Split Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Method selector */}
          <div className="flex items-center bg-black/60 p-1 rounded-xl border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => { setSplitMethod('paragraphs'); handleAutoSplit('paragraphs'); }}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                splitMethod === 'paragraphs' ? 'bg-amber-400 text-black shadow' : 'text-neutral-400 hover:text-white'
              }`}
              title={isAr ? 'تقسيم عند كل سطر جديد أو فقرة' : 'Couper par paragraphe'}
            >
              {isAr ? 'بالسطور / الفقرات' : 'Lignes / Paragraphes'}
            </button>
            <button
              type="button"
              onClick={() => { setSplitMethod('sentences'); handleAutoSplit('sentences'); }}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                splitMethod === 'sentences' ? 'bg-amber-400 text-black shadow' : 'text-neutral-400 hover:text-white'
              }`}
              title={isAr ? 'تقسيم عند الفواصل وعلامات الترقيم' : 'Couper par ponctuation'}
            >
              {isAr ? 'بالفواصل وعلامات الوقف' : 'Ponctuation'}
            </button>
          </div>

          {/* Trigger Split Button */}
          <button
            type="button"
            onClick={() => handleAutoSplit()}
            disabled={!sourceText.trim()}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-extrabold text-xs shadow-md shadow-amber-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-1.5 disabled:opacity-40"
          >
            <Split className="w-3.5 h-3.5" />
            <span>{isAr ? 'تقسيم النص تلقائياً' : 'Découper le texte'}</span>
          </button>

          {/* Visual Storyboard Studio Trigger */}
          {onOpenImageStudio && (
            <button
              type="button"
              onClick={onOpenImageStudio}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-500/20 to-amber-500/20 hover:from-rose-500 hover:to-amber-500 text-amber-300 hover:text-black font-extrabold text-xs border border-amber-500/40 transition-all flex items-center gap-1.5 shadow-sm"
              title={isAr ? 'توليد صور فنية احترافية للسيناريو والستوري بورد' : 'Studio Storyboard IA'}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{isAr ? '🎨 صور السيناريو (AI Storyboard)' : '🎨 Storyboard IA'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Scenes Layout */}
      {scenes.length === 0 ? (
        <div className="p-8 text-center rounded-2xl border border-dashed border-white/10 bg-white/5 space-y-3">
          <Film className="w-8 h-8 text-neutral-500 mx-auto" />
          <div className="space-y-1">
            <h5 className="text-xs font-bold text-neutral-300">
              {isAr ? 'لم يتم تقسيم النص إلى مشاهد بعد' : 'Aucune scène générée'}
            </h5>
            <p className="text-[11px] text-neutral-500 max-w-md mx-auto">
              {isAr 
                ? 'انقر على "تقسيم النص تلقائياً" لاكتشاف المشاهد من السطور والفواصل وتوزيع النبرات الدرامية والساخرة والهادئة عليها تلقائياً.' 
                : 'Cliquez sur "Découper le texte" pour extraire automatiquement les scènes et moduler les tons.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleAutoSplit()}
            disabled={!sourceText.trim()}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 text-xs font-bold border border-amber-500/30 transition-all inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? 'ابدأ التقسيم الذكي الآن' : 'Démarrer le découpage'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Scenes Count Summary & Batch Actions Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-black/40 p-3 rounded-2xl border border-white/5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-amber-400">
                {scenes.length} {isAr ? 'مشاهد مفصولة' : 'scènes détectées'}
              </span>
              <span className="text-neutral-500">•</span>
              <span className="text-[11px] text-neutral-400">
                {scenes.reduce((acc, s) => acc + s.text.trim().split(/\s+/).filter(Boolean).length, 0)} {isAr ? 'كلمة إجمالية' : 'mots'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Consolidate to Master Script Button */}
              <button
                type="button"
                onClick={handleConsolidateToScript}
                className="px-3 py-1.5 rounded-xl bg-amber-400/20 hover:bg-amber-400 text-amber-300 hover:text-black font-extrabold text-xs border border-amber-400/40 transition-all flex items-center gap-1.5 shadow-sm"
                title={isAr ? 'تطبيق هذه المشاهد ونبراتها كعلامات توجيهية داخل المحرر' : 'Injecter les scènes dans l\'éditeur'}
              >
                <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                <span>{isAr ? 'تطبيق المشاهد ونبراتها على المخطوطة' : 'Appliquer au script principal'}</span>
              </button>

              {/* Reset / Clear */}
              <button
                type="button"
                onClick={() => setScenes([])}
                className="p-1.5 rounded-lg text-neutral-500 hover:text-red-400 transition-colors"
                title={isAr ? 'إلغاء المشاهد' : 'Réinitialiser'}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Scenes Cards List */}
          <div className="space-y-3.5 max-h-[520px] overflow-y-auto p-1 scrollbar-thin scrollbar-thumb-white/20">
            {scenes.map((scene, idx) => {
              const isActive = activeSceneId === scene.id;
              const currentToneObj = SCENE_TONES.find(t => t.id === scene.emotion) || SCENE_TONES[0];
              const isPlayingThis = playingSceneId === scene.id;

              return (
                <div
                  key={scene.id}
                  onClick={() => setActiveSceneId(scene.id)}
                  className={`rounded-2xl border transition-all p-4 space-y-3 ${
                    isActive 
                      ? 'bg-neutral-900 border-amber-400/60 shadow-lg shadow-amber-500/10 ring-1 ring-amber-400/30' 
                      : 'bg-neutral-900/60 hover:bg-neutral-900/90 border-white/5 hover:border-white/15'
                  }`}
                >
                  {/* Scene Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-white/10 text-amber-400 flex items-center justify-center font-bold text-xs font-mono">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={scene.title}
                        onChange={(e) => handleUpdateScene(scene.id, { title: e.target.value })}
                        className="bg-transparent text-xs font-extrabold text-white border-b border-transparent focus:border-amber-400 focus:outline-none px-1"
                      />
                      <span className="text-[10px] text-neutral-500 font-mono">
                        ({scene.text.trim().split(/\s+/).filter(Boolean).length} {isAr ? 'كلمة' : 'mots'})
                      </span>
                    </div>

                    {/* Scene Action Buttons */}
                    <div className="flex items-center gap-1.5">
                      {/* Individual Scene Audio Generation / Test */}
                      {onGenerateSceneAudio && (
                        <button
                          type="button"
                          onClick={(e) => handleGenerateIndividualScene(scene, e)}
                          disabled={scene.isGenerating}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 text-[11px] font-bold border border-amber-500/30 flex items-center gap-1 transition-all disabled:opacity-40"
                          title={isAr ? 'توليد واستماع صوت هذا المشهد بمفرده' : 'Générer l\'audio de cette scène'}
                        >
                          {scene.isGenerating ? (
                            <div className="w-3 h-3 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Volume1 className="w-3.5 h-3.5" />
                          )}
                          <span>{scene.isGenerating ? (isAr ? 'جاري...' : 'Génération...') : (isAr ? 'تسجيل المشهد' : 'Enregistrer')}</span>
                        </button>
                      )}

                      {/* Individual Scene Image Generator */}
                      <button
                        type="button"
                        onClick={(e) => handleGenerateSceneImage(scene, e)}
                        disabled={generatingImageSceneId === scene.id}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 transition-all ${
                          scene.imageUrl
                            ? 'bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border-rose-500/30'
                            : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
                        } disabled:opacity-40`}
                        title={isAr ? 'توليد رسم وصورة بصرية معبرة عن هذا المشهد' : 'Générer l\'image visuelle de cette scène'}
                      >
                        {generatingImageSceneId === scene.id ? (
                          <div className="w-3 h-3 border-2 border-rose-400 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <ImageIcon className="w-3.5 h-3.5 text-rose-400" />
                        )}
                        <span>
                          {generatingImageSceneId === scene.id 
                            ? (isAr ? 'جاري الرسم...' : 'Dessin...') 
                            : scene.imageUrl 
                              ? (isAr ? 'إعادة رسم' : 'Refaire image')
                              : (isAr ? 'صورة المشهد' : 'Image')}
                        </span>
                      </button>

                      {/* Play Scene Audio if exists */}
                      {scene.audioBlobUrl && (
                        <button
                          type="button"
                          onClick={(e) => handleToggleScenePlay(scene, e)}
                          className="p-1 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30"
                          title={isAr ? 'استماع لصوت المشهد' : 'Écouter'}
                        >
                          {isPlayingThis ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                        </button>
                      )}

                      {/* Add Scene After */}
                      <button
                        type="button"
                        onClick={(e) => handleAddSceneAfter(scene.id, e)}
                        className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10"
                        title={isAr ? 'إضافة مشهد جديد بعد هذا المشهد' : 'Ajouter après'}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete Scene */}
                      <button
                        type="button"
                        onClick={(e) => handleDeleteScene(scene.id, e)}
                        className="p-1 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-red-500/10"
                        title={isAr ? 'حذف هذا المشهد' : 'Supprimer'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Scene Text Editor */}
                  <textarea
                    rows={2}
                    value={scene.text}
                    onChange={(e) => handleUpdateScene(scene.id, { text: e.target.value })}
                    className="w-full bg-black/50 border border-white/5 focus:border-amber-400/50 rounded-xl p-3 text-xs text-neutral-200 focus:outline-none resize-y leading-relaxed font-sans"
                    placeholder={isAr ? 'نص المشهد...' : 'Texte de la scène...'}
                  />

                  {/* Scene Image Preview if exists */}
                  {scene.imageUrl && (
                    <div className="relative rounded-xl overflow-hidden bg-black/80 border border-amber-500/30 group max-h-36 flex items-center justify-center">
                      <img
                        src={scene.imageUrl}
                        alt={scene.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-36 object-cover object-center group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end justify-between p-2.5">
                        <span className="text-[10px] text-amber-300 font-bold bg-black/60 px-2 py-0.5 rounded-md border border-white/10">
                          🎨 {isAr ? 'صورة المشهد المولدة' : 'Image Scénique'}
                        </span>
                        <div className="flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setZoomImageUrl(scene.imageUrl!);
                              setZoomImageTitle(scene.title);
                            }}
                            className="p-1.5 rounded-lg bg-black/70 hover:bg-black text-white border border-white/20"
                            title={isAr ? 'تكبير الصورة' : 'Agrandir'}
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                          </button>
                          <a
                            href={scene.imageUrl}
                            download={`${scene.title.replace(/\s+/g, '_')}_scenario.png`}
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold"
                            title={isAr ? 'تحميل الصورة' : 'Télécharger'}
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Scene Directorial Controls: Tone / Speed / Pitch */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                    {/* Tone Selection */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-neutral-400 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        <span>{isAr ? 'نبرة المشهد:' : 'Tonalité :'}</span>
                      </label>
                      <select
                        value={scene.emotion}
                        onChange={(e) => handleUpdateScene(scene.id, { emotion: e.target.value })}
                        className="w-full bg-black/60 border border-white/10 hover:border-amber-400/40 rounded-xl px-2.5 py-1.5 text-xs font-bold text-amber-300 focus:outline-none cursor-pointer"
                      >
                        {SCENE_TONES.map(t => (
                          <option key={t.id} value={t.id} className="bg-neutral-900 text-white">
                            {isAr ? t.labelAr : t.labelFr}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Speed Selection */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-neutral-400">
                        {isAr ? 'سرعة الإلقاء:' : 'Débit vocal :'}
                      </label>
                      <select
                        value={scene.speed}
                        onChange={(e) => handleUpdateScene(scene.id, { speed: e.target.value })}
                        className="w-full bg-black/60 border border-white/10 hover:border-amber-400/40 rounded-xl px-2.5 py-1.5 text-xs text-neutral-200 focus:outline-none cursor-pointer"
                      >
                        {SCENE_SPEEDS.map(s => (
                          <option key={s.id} value={s.id} className="bg-neutral-900 text-white">
                            {isAr ? s.labelAr : s.labelFr}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Pitch Selection */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-neutral-400">
                        {isAr ? 'طبقة الصوت:' : 'Hauteur :'}
                      </label>
                      <select
                        value={scene.pitch}
                        onChange={(e) => handleUpdateScene(scene.id, { pitch: e.target.value })}
                        className="w-full bg-black/60 border border-white/10 hover:border-amber-400/40 rounded-xl px-2.5 py-1.5 text-xs text-neutral-200 focus:outline-none cursor-pointer"
                      >
                        {SCENE_PITCHES.map(p => (
                          <option key={p.id} value={p.id} className="bg-neutral-900 text-white">
                            {isAr ? p.labelAr : p.labelFr}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
