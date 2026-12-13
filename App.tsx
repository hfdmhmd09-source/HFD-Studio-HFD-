import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, Camera, Globe, Sliders, Volume2, Wand2, 
  Download, FileText, Subtitles, Play, Pause, RotateCcw, 
  Trash2, Copy, ClipboardPaste, RefreshCw, AlertCircle, CheckCircle2, Music, 
  Zap, Info, Share2, Layers, Mic, Moon, Sun, Paperclip, 
  FileUp, Check, Video, Film, VolumeX, CheckCircle, Languages, Image as ImageIcon,
  ChevronRight, ChevronLeft, Images, Eye, CloudCheck, Link, User, GraduationCap, BookOpen,
  AlertTriangle, Activity, X, Minus, Plus, Loader2, Hourglass
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { androidVoiceEngine, GeneratedVoiceResult, VoicePersona, FullLiteralTranslateResult } from './services/androidVoiceEngine';
import { MUSIC_SHORT } from './services/musicRecipes';
import { cloudAudioLibrary } from './services/cloudAudioLibraryService';
import { videoExportService } from './services/videoExportService';
import { timedSrtFromAudio } from './services/subtitleSync';
import { fileSaveService, saveFile, FileKind } from './services/fileSaveService';
import { sceneImageService, SceneItem, SceneDiagnosticLog } from './services/sceneImageService';
import {
  resolveEffectiveDuration,
  resolveDurationDetails,
  calculateSceneCount,
  calibrateSpeechRate,
  synchronizeScenesTiming,
  parseSrtTimedEntries,
  getLastSrtTimestamp,
  formatTimestampRange,
  formatSecondsToMMSS,
  getDynamicSceneInterval
} from './services/storyboardTimingService';
import { clearAllCachedSceneImages, getCachedSceneImage, saveCachedSceneImage } from './services/indexedDbCache';
import { splitSmart } from './services/safeSplit';
import { multiPlatformAudioService } from './services/multiPlatformAudioService';
import { cleanUniversalTranscript } from './services/youtubeTranscriberService';
import { localOcrService } from './services/localOcrService';
import { educationDetector, EducationValueType, EDUCATION_CATEGORIES } from './services/educationDetector';
import { sfxContextEngine, SfxMoodCategory, SfxCue } from './services/sfxContextEngine';
import { saveAudioResult, loadAudioResult, clearAudioResult } from './services/audioResultStore';
import { makeUrl, releaseUrls } from './services/blobUrls';
import { putLocalVideo, deleteLocalVideo, restoreLocalVideos, lvState } from './services/localVideoStore';
import { detectNatureSearchQuery, fetchNatureStockImage, detectMotionQuery, fetchStockVideo, restoreStockVideos } from './services/stockNatureService';
import ImageGenSheet from './components/ImageGenSheet';
import StoryboardPreviewModal from './components/StoryboardPreviewModal';
import { sbParts, sbApply } from './services/visualStyles';
import { startQuotaMirror } from './services/quotaMirror';
import { loadSbDraft, saveSbDraft, SbDraft } from './services/storyboardService';
import { faithGuard } from './services/faithGuard';
import { getMotion, setMotion, subscribeMotion, nextMotion, motionLabel, type MotionMode } from './services/motionPref';
import { openImageZoom } from './services/imageZoom';
import { ImageZoomHost } from './components/ImageZoomHost';
import OccasionSheet from './components/OccasionSheet';
import { generateIslamicBackground, IslamicStyle } from './services/islamicBackgrounds';
import { stripTimestamps } from './services/textCleanService';
import { sceneKindLabel, summarizeSceneKinds } from './services/sceneKindLabel';
import TextEditToolbar from './components/TextEditToolbar';
import { InputTextArea } from './components/InputTextArea';
import { SceneCard } from './components/SceneCard';
import { KeysButton } from './components/KeysModal';
import { AndroidWaveformPlayer } from './components/AndroidWaveformPlayer';
import { DialogueComposerModal } from './components/DialogueComposerModal';
import { MultiPlatformImportModal } from './components/MultiPlatformImportModal';
import { DubbingModal } from './components/DubbingModal';
import { VoiceCloneModal, ClonedVoiceData } from './components/VoiceCloneModal';
import { VideoPreviewOverlayModal } from './components/VideoPreviewOverlayModal';
import { ManualImagesModal } from './components/ManualImagesModal';
import { SnapshotModal } from './components/SnapshotModal';
import { ConfirmHost } from './components/ConfirmHost';
import { askConfirm } from './services/confirmDialog';
import { SpeakersPanel } from './components/SpeakersPanel';
import { SceneLayoutPanel } from './components/SceneLayoutPanel';
import { SceneVideoPanel } from './components/SceneVideoPanel';
import { friendlyError, errText } from './services/friendlyError';
import { fetchT } from './services/safeSignal';
import { AiVideoPanel } from './components/AiVideoPanel';
import { generateAiVideo } from './services/aiVideoService';
import { layoutScenes, makeNarration } from './services/sceneLayout';
import { readSpkMode, readSpkVoices, readSpkQuotes, readSpkDuo, duoEligible, parseSpeakers, syncActiveSpeakers, countTurnRequests } from './services/speakers';
import { HelpModal } from './components/HelpModal';
import { QuotaStatusModal } from './components/QuotaStatusModal';
import { getImgEngine, setLastImgEngine } from './services/imageEngine';
import { AlbumStatusBar } from './components/AlbumStatusBar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CommitSlider } from './components/CommitSlider';
import { translateTranscript, translateSegments, looksLike, LANG_NAME_AR } from './services/transcriptTranslateService';
import { TrEngineChips } from './components/TrEngineChips';
import { TranslateModal } from './components/TranslateModal';
import { buildSrt, TimedChunk, ImportData, ExportKind, loadExportOpts, makeExport } from './services/srtService';
import { VoiceEngineRow, VoiceEngineMode, readVoiceEngine, saveVoiceEngine, importVoiceFile } from './components/VoiceEnginePlus';
import { VoiceExtras, EdgePick, readEdgePick, saveEdgePick, speechHooks } from './components/VoiceExtras';
import { readTtsServer, saveTtsServer } from './components/TtsServerSheet';
import { VoiceSliderRow, PersonaLabels, VoiceQuickPresets, templateVoiceFor, templateVoiceById, AdvancedFold, VoiceSampleButton, VoiceUndoBar } from './components/VoicePanelPlus';
import { AuditionTour } from './components/AuditionTour';
import { SocialMetaBox } from './components/SocialMetaBox';
import { TemplatesBar } from './components/TemplatesBar';
import { NatureLayer } from './components/NatureLayer';
import { ProduceBar, type ProduceApi } from './components/ProduceBar';
import { PublishExtras } from './components/PublishExtras';
import { useAwake } from './services/keepAwake';
import { loadIntro, saveIntro, autoIntroTitle, type IntroPref } from './services/introCard';
import { loadOutro, saveOutro, OUTRO_DEFAULT, type OutroPref } from './services/outroCard';
import { UnifiedImage, type UniMode } from './components/UnifiedImage';
import { HookBox } from './components/HookBox';
import { StepCard } from './components/StepCard';
import { VTabBar, VPane } from './components/VTabs';
import { Fold } from './components/Fold';
import { CtaBox } from './components/CtaBox';
import { readUiState, writeUiState } from './services/uiState';
import { openStep } from './services/steps';
import { loadHook, saveHook, localQuotes, type HookPref } from './services/hook';
import { checkNewText, onTextReset } from './services/textReset';
import { FieldBox } from './components/FieldBox';
import { SUB_STYLES, getSubStyle, setSubStyle } from './services/subStyles';
import { ASPECTS, getAspectId, setAspectId } from './services/aspects';
import { getLoudOn, setLoudOn, LOUD_TARGET } from './services/loudness';
import { installTextDir, setUiDir } from './services/textDir';
import { composeSceneImage, IMG_TEXT_Y } from './services/imageText';
import { ImageTextEditor } from './components/ImageTextEditor';
import { wavBlobToMp3 } from './services/mp3Encode';
import { loadSubLangs, saveSubLangs, type SubLang } from './services/subLangs';
import { EffectsPackGrid, PackMasterSwitch, MixFold, MixPresetsBar, MusicStylePicker, SfxVolumeRow, SfxMoodChips, sfxCountAr, MixSummary } from './components/MixPlus';
import {
  Icon3DPaste,
  Icon3DCopy,
  Icon3DTranslate,
  Icon3DGenerate,
  Icon3DClear,
  Icon3DLink,
  Icon3DImport,
  Icon3DGlobe,
  Icon3DCamera,
  Icon3DDialogue,
  Icon3DDub,
  Icon3DAutoPersona,
  Icon3DManPersona,
  Icon3DWomanPersona,
  Icon3DChildPersona,
  Icon3DCartoonPersona,
  Icon3DVoiceClone,
  Icon3DJson
} from './components/ThreeDIcons';
import { translations, Language } from './services/translations';
import * as snapshotStore from './services/snapshotStore';
import { compressImageUrl } from './services/imageUtils';

const slimScenesForStorage = (items: any[]) =>
  (items || []).map((s) => ({
    ...s,
    isLoading: false,
    imageUrl: s.imageUrl && /^(data|blob):/.test(s.imageUrl) ? '' : s.imageUrl,
    localVideoKey: s.localVideoKey && s.genSource === 'video' && !s.stockId && (s.videoUrl || !lvState.ready) ? s.localVideoKey : undefined,
  }));

const lsRead = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const lsWrite = (k: string, v: string): boolean => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
const lsDrop = (k: string): boolean => { try { localStorage.removeItem(k); return true; } catch { return false; } };

export default function App() {
  // =========================================================================
  // 1. LANGUAGE / LOCALIZATION (i18n) STATE (ar, fr, en)
  // =========================================================================
  const [lang, setLang] = useState<Language>(() => {
    const saved = lsRead('hfd_lang') as Language;
    return saved === 'fr' || saved === 'en' ? saved : 'ar';
  });

  const t = translations[lang] || translations.ar;

  useEffect(() => {
    lsWrite('hfd_lang', lang);
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  // =========================================================================
  // 2. THEME & EDUCATION MODE STATE: النمط الليلي ووضع التعليم والتوجيه التربوي
  // =========================================================================
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = lsRead('hfd_theme');
    return saved === 'dark';
  });

  const toggleTheme = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      lsWrite('hfd_theme', next ? 'dark' : 'light');
      return next;
    });
  };

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const [isEducationMode, setIsEducationMode] = useState<boolean>(() => {
    return lsRead('hfd_edu_mode') === 'true';
  });

  const [educationValueType, setEducationValueType] = useState<EducationValueType>(() => {
    return (lsRead('hfd_edu_value_type') as EducationValueType) || 'all';
  });

  const handleEducationValueTypeChange = (newVal: EducationValueType) => {
    setEducationValueType(newVal);
    lsWrite('hfd_edu_value_type', newVal);
    const cat = EDUCATION_CATEGORIES.find((c) => c.id === newVal);
    if (cat) {
      showToast(
        lang === 'ar'
          ? `🎯 تم ضبط تصنيف القيمة التربوية للمشاهد: ${cat.labelAr}`
          : `🎯 Educational Category set to: ${cat.labelEn}`
      );
    }
  };

  const toggleEducationMode = () => {
    setIsEducationMode((prev) => {
      const next = !prev;
      lsWrite('hfd_edu_mode', String(next));
      if (next) {
        showToast(lang === 'ar' ? '🎓 تم تفعيل وضع التعليم وتخصيص التلميحات والأيقونات للمشاهد' : '🎓 Education Mode activated');
      } else {
        showToast(lang === 'ar' ? 'تم إلغاء تفعيل وضع التعليم' : 'Education Mode deactivated');
      }
      return next;
    });
  };

  // =========================================================================
  // SECTION 1 STATES: المدخلات الذكية وتوليد المشاهد المتزامنة
  // =========================================================================
  const [inputText, setInputText] = useState<string>(() => {
    if (lang === 'fr') {
      return 'Bienvenue sur HFD Studio. Nous vous offrons une expérience audio interactive ultra-rapide, propulsée par l\'intelligence artificielle.';
    }
    if (lang === 'en') {
      return 'Welcome to HFD Studio. We bring you an ultra-fast interactive voiceover experience, powered by state-of-the-art AI sound engineering.';
    }
    return 'مرحباً بكم في HFD Studio. نقدم لكم اليوم تجربة صوتية تفاعلية فائقة السرعة، مدعومة بأحدث تقنيات الذكاء الاصطناعي مع تحكم هندسي رشيق ومكتبة صوتيات سحابية.';
  });

  const [selectedDialect, setSelectedDialect] = useState<'ar_standard' | 'ar_morocco' | 'ar_egypt' | 'ar_saudi' | 'fr' | 'en' | 'nl_be' | 'ai_auto'>('ar_standard');
  const [isDialogueModalOpen, setIsDialogueModalOpen] = useState<boolean>(false);
  const [isMultiPlatformModalOpen, setIsMultiPlatformModalOpen] = useState<boolean>(false);
  const [isDubOpen, setIsDubOpen] = useState<boolean>(false);
  const [importSrt, setImportSrt] = useState<{ chunks: TimedChunk[]; lang: string } | null>(null);
  const [importData, setImportData] = useState<ImportData | null>(null);
  const [moreStatus, setMoreStatus] = useState<string>('');
  const [isMultiPlatformTranscribing, setIsMultiPlatformTranscribing] = useState<boolean>(false);
  const [multiPlatformStatusMsg, setMultiPlatformStatusMsg] = useState<string>('');
  const [isOcrProcessing, setIsOcrProcessing] = useState<boolean>(false);
  const [isFileImporting, setIsFileImporting] = useState<boolean>(false);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [translateProgressMsg, setTranslateProgressMsg] = useState<string>('');
  const [translateMode, setTranslateMode] = useState<'full_literal' | 'instant'>('full_literal');
  const [literalTranslateResult, setLiteralTranslateResult] = useState<FullLiteralTranslateResult | null>(null);
  const [showTranslateOptions, setShowTranslateOptions] = useState<boolean>(false);
  const [isGeneratingScenes, setIsGeneratingScenes] = useState<boolean>(false);
  const [isQueuePaused, setIsQueuePaused] = useState<boolean>(false);
  const [confirmIncompleteClear, setConfirmIncompleteClear] = useState<boolean>(false);
  const [isSceneGenSuccess, setIsSceneGenSuccess] = useState<boolean>(false);
  const [sceneProgressInfo, setSceneProgressInfo] = useState<string>('');
  const [sceneCooldownSeconds, setSceneCooldownSeconds] = useState<number | null>(null);
  const [sceneItems, setSceneItems] = useState<SceneItem[]>([]);
  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(0);
  const currentScene = sceneItems[activeSceneIndex];
  const [showDiagnostics, setShowDiagnostics] = useState<boolean>(false);
  const [sceneGenSummary, setSceneGenSummary] = useState<string>('');
  const [copiedSuccess, setCopiedSuccess] = useState<boolean>(false);
  const [showAutoSavedBadge, setShowAutoSavedBadge] = useState<boolean>(false);
  const [autosaveFailed, setAutosaveFailed] = useState<boolean>(false);
  const autosaveFailedRef = useRef<boolean>(false);
  const [isMagicMenuOpen, setIsMagicMenuOpen] = useState<boolean>(false);
  const [isRocketMenuOpen, setIsRocketMenuOpen] = useState<boolean>(false);
  const [showManualImagesModal, setShowManualImagesModal] = useState<boolean>(false);
  const [showCurrentGenOptions, setShowCurrentGenOptions] = useState<boolean>(true);
  const [showImageGenSheet, setShowImageGenSheet] = useState<boolean>(false);
  const [sbDraft, setSbDraft] = useState<SbDraft | null>(() => loadSbDraft());
  useEffect(() => { startQuotaMirror(); }, []);
  const [showOccasionSheet, setShowOccasionSheet] = useState<boolean>(false);
  const [showIslamicModal, setShowIslamicModal] = useState<boolean>(false);
  const [islamicStyle, setIslamicStyle] = useState<IslamicStyle | 'random'>('random');
  const [islamicPalette, setIslamicPalette] = useState<number | 'auto'>('auto');
  const [islamicShowText, setIslamicShowText] = useState<boolean>(true);
  const [isGeneratingIslamic, setIsGeneratingIslamic] = useState<boolean>(false);
  const [islamicProgress, setIslamicProgress] = useState<string>('');
  const [snapshots, setSnapshots] = useState<any[]>([]);
  const [isSnapshotModalOpen, setIsSnapshotModalOpen] = useState<boolean>(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState<boolean>(false);
  const [isReordering, setIsReordering] = useState<boolean>(false);
  const [quotaStatus, setQuotaStatus] = useState<any[]>([]);
  const [isQuotaModalOpen, setIsQuotaModalOpen] = useState<boolean>(false);
  const [last429ToastAt, setLast429ToastAt] = useState<number>(0);
  const magicMenuRef = useRef<HTMLDivElement | null>(null);
  const pressTimer = useRef<NodeJS.Timeout | null>(null);
  const sceneH = useRef<any>({});

  const getTargetSceneDuration = (totalDuration: number): number => {
    return getDynamicSceneInterval(totalDuration);
  };

  const decomposeTextIntoScenes = (
    text: string,
    totalAudioDuration?: number,
    maxScenes?: number
  ) => {
    const cleaned = (text || '').replace(/\[[\s\S]*?\]/g, ' ').replace(/\s{2,}/g, ' ').trim();
    if (!cleaned) return [];

    const totalDuration = resolveEffectiveDuration(
      totalAudioDuration,
      voiceResult?.srtContent,
      text,
      speed,
      calibratedWordsPerSec
    );
    
    const targetDuration = Math.max(getDynamicSceneInterval(totalDuration), maxScenes ? Math.ceil(totalDuration / maxScenes) : 0);
    const numScenes = Math.ceil(totalDuration / targetDuration);
    
    const allWords = cleaned.split(/\s+/).filter(Boolean);
    const totalWords = allWords.length;
    
    const scenes: { text: string, wordCount: number }[] = [];
    const wordsPerScene = Math.max(1, Math.ceil(totalWords / numScenes));
    
    for (let i = 0; i < numScenes; i++) {
        const startIdx = i * wordsPerScene;
        const endIdx = (i === numScenes - 1) ? totalWords : Math.min(totalWords, (i + 1) * wordsPerScene);
        
        // Find chunk
        let chunk = allWords.slice(startIdx, endIdx).join(' ');
        scenes.push({ text: chunk, wordCount: endIdx - startIdx });
    }

    let currentTime = 0;
    let sumOfDurations = 0;
    
    const result = scenes.map((scene, idx) => {
      // Proportional duration, min 3s
      let duration = Math.max(3, Math.round(totalDuration * (scene.wordCount / totalWords)));
      
      // Last scene fix to reach totalDuration
      if (idx === scenes.length - 1) {
          duration = Math.max(3, totalDuration - currentTime);
      }
      
      const startSec = currentTime;
      const endSec = currentTime + duration;
      currentTime = endSec;
      sumOfDurations += duration;

      const pad = (n: number) => Math.floor(n).toString().padStart(2, '0');
      return {
        sceneIndex: idx + 1,
        sentenceText: scene.text,
        startSec,
        endSec,
        timeRange: `${pad(Math.floor(startSec / 60))}:${pad(Math.floor(startSec % 60))} - ${pad(Math.floor(endSec / 60))}:${pad(Math.floor(endSec % 60))}`
      };
    });
    
    console.log(`[Storyboard] numScenes: ${numScenes}, totalDuration: ${totalDuration}, sumOfDurations: ${sumOfDurations}`);
    
    return result;
  };

  const handleGenerateIslamicScenes = async () => {
    await handleSaveSnapshot("قبل التوليد " + new Date().toLocaleTimeString());
    let scenesToGenerate: SceneItem[] = [];
    if (sceneItems.length === 0) {
      if (!inputText.trim()) {
        showToast(lang === 'ar' ? 'يرجى كتابة نص أولاً لتوليد المشاهد.' : t.toastEmptyClipboard);
        return;
      }
      const dyn = decomposeTextIntoScenes(inputText, voiceResult?.duration);
      scenesToGenerate = dyn.map((ds) => ({
        id: `islamic_scene_${Date.now()}_${ds.sceneIndex}`,
        sentenceText: ds.sentenceText,
        imageUrl: '',
        sceneIndex: ds.sceneIndex,
        timeRange: ds.timeRange,
        startSec: ds.startSec,
        endSec: ds.endSec,
        isLoading: true,
        cinematicPrompt: ds.sentenceText,
        isFailed: false,
        retryCount: 0,
        bgKind: 'islamic-draw'
      }));
      setSceneItems(scenesToGenerate);
      setActiveSceneIndex(0);
    } else {
      scenesToGenerate = sceneItems;
    }

    setIsGeneratingIslamic(true);
    setShowIslamicModal(false);
    showToast(lang === 'ar' ? '🕌 جارٍ توليد الخلفيات الإسلامية المرسومة لكل المشاهد...' : 'Generating Islamic backgrounds for all scenes...');

    const styles: IslamicStyle[] = ['mihrab', 'stars', 'medallion', 'arabesque', 'night'];
    const currentScenes = scenesToGenerate;
    
    // Choose consistent style and palette for the whole run
    const consistentStyle = islamicStyle === 'random' 
      ? styles[Math.floor(Math.random() * styles.length)] 
      : islamicStyle;
    const consistentPalette = islamicPalette === 'auto' 
      ? Math.floor(Math.random() * 8) 
      : Number(islamicPalette);
    const runId = Math.floor(Math.random() * 1000000);
    
    for (let i = 0; i < currentScenes.length; i++) {
      setIslamicProgress(`${i + 1}/${currentScenes.length}`);
      const scene = currentScenes[i];
      
      const seed = Math.floor(Math.random() * 1000000) + (i * 31);

      try {
        const dataUrl = await generateIslamicBackground({
          style: consistentStyle,
          paletteId: consistentPalette,
          seed,
          text: scene.sentenceText,
          showText: islamicShowText
        });

        setSceneItems(prev => prev.map(s => s.sceneIndex === scene.sceneIndex ? {
          ...s,
          imageUrl: dataUrl,
          videoUrl: undefined,
          isLoading: false,
          isFailed: false,
          credit: undefined,
          stockId: undefined,
          bgKind: 'islamic-draw',
          bgStyle: consistentStyle,
          bgPalette: consistentPalette
        } : s));

        await saveCachedSceneImage(
          scene.sceneIndex,
          scene.sentenceText,
          dataUrl,
          scene.cinematicPrompt,
          scene.timeRange
        );
        
        console.log(`[IslamicGen] Scene #${scene.sceneIndex} saved. DataURL length: ${dataUrl.length}. Cached: true`);
        await new Promise(r => setTimeout(r, 150));
      } catch (err) {
        console.warn(`[IslamicGen] Error scene #${scene.sceneIndex}:`, err);
        setSceneItems(prev => prev.map(s => s.sceneIndex === scene.sceneIndex ? {
          ...s,
          isLoading: false,
          isFailed: true,
          bgKind: 'islamic-draw',
          bgStyle: consistentStyle,
          bgPalette: consistentPalette
        } : s));
      }
    }

    setIsGeneratingIslamic(false);
    setIslamicProgress('');
    showToast(lang === 'ar' ? '✨ اكتمل توليد الخلفيات الإسلامية بنجاح! ✓' : 'Islamic backgrounds generated successfully! ✓');
    try {
      confetti({ particleCount: 50, spread: 70, origin: { y: 0.5 } });
    } catch {}
    saveCurrentStateToLocalStorage();
  };

  const ISLAMIC_STOCK_QUERIES = [
    'mosque architecture',
    'islamic geometric pattern',
    'mosque interior light',
    'mosque dome sunset',
    'islamic arch ornament',
    'mosque courtyard',
    'minaret sky',
    'mosque ceiling',
    'mihrab',
    'islamic tiles mosaic',
    'arabesque wall',
    'mosque door',
    'mosque chandelier',
    'mosque prayer hall empty',
    'quran stand',
    'mosque lantern',
    'islamic window pattern',
    'mosque at night',
    'mosque reflection water',
    'mosque columns'
  ];

  const handleRegenerateSingleIslamicScene = async (sceneIndex: number, forceDraw: boolean = false) => {
    const idx = sceneItems.findIndex(s => s.sceneIndex === sceneIndex);
    if (idx === -1) return;
    const scene = sceneItems[idx];
    const isStock = !forceDraw && (scene.bgKind ? scene.bgKind === 'islamic-stock' : !!scene.stockId);

    try {
      showToast(lang === 'ar' ? `🔄 جارٍ تبديل المشهد #${sceneIndex}...` : `Swapping scene #${sceneIndex}...`);
      
      let dataUrl: string;
      let credit: string | undefined;
      let stockId: string | undefined;
      let chosenStyle: string | undefined = scene.bgStyle;
      let chosenPalette: number | undefined = scene.bgPalette;

      if (isStock) {
         // Attempt to fetch another stock image using a random query and excluding all currently used stock IDs
         const randomQuery = ISLAMIC_STOCK_QUERIES[Math.floor(Math.random() * ISLAMIC_STOCK_QUERIES.length)];
         const allExcludedIds = sceneItems.map(s => s.stockId).filter(Boolean) as string[];
         const response = await fetch('/api/stock-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
              query: randomQuery, 
              excludeIds: allExcludedIds, 
              category: 'islamic' 
          })
         });
         
         if (!response.ok) throw new Error('Stock fetch failed');
         const stock = await response.json();
         dataUrl = stock.dataUrl;
         credit = stock.credit;
         stockId = stock.id;
      } else {
         // Fallback to drawing: use scene.bgStyle and scene.bgPalette if available, otherwise random
         const styles: IslamicStyle[] = ['mihrab', 'stars', 'medallion', 'arabesque', 'night'];
         const styleToUse: IslamicStyle = (scene.bgStyle && styles.includes(scene.bgStyle as IslamicStyle))
           ? (scene.bgStyle as IslamicStyle)
           : styles[Math.floor(Math.random() * styles.length)];
         const paletteToUse = (typeof scene.bgPalette === 'number' && scene.bgPalette >= 0)
           ? scene.bgPalette
           : Math.floor(Math.random() * 8);
         chosenStyle = styleToUse;
         chosenPalette = paletteToUse;
         const seed = Math.floor(Math.random() * 1000000);
         dataUrl = await generateIslamicBackground({
           style: styleToUse,
           paletteId: paletteToUse,
           seed,
           text: scene.sentenceText,
           showText: islamicShowText
         });
         credit = undefined;
         stockId = undefined;
      }

      const finalBgKind: 'islamic-stock' | 'islamic-draw' = isStock ? 'islamic-stock' : 'islamic-draw';
      setSceneItems((prev) =>
        prev.map((s) =>
          s.sceneIndex === sceneIndex
            ? {
                ...s,
                imageUrl: dataUrl,
                videoUrl: undefined,
                genSource: undefined,
                isLoading: false,
                isFailed: false,
                credit,
                stockId,
                bgKind: finalBgKind,
                bgStyle: isStock ? undefined : chosenStyle,
                bgPalette: isStock ? undefined : chosenPalette
              }
            : s
        )
      );
      saveCachedSceneImage(sceneIndex, scene.sentenceText, dataUrl, scene.cinematicPrompt, scene.timeRange).catch(() => {});
      showToast(lang === 'ar' ? `✓ تم تحديث المشهد #${sceneIndex} بنجاح` : `Scene #${sceneIndex} updated`);
    } catch (err) {
      console.warn('Single Islamic scene error:', err);
      if (isStock) return handleRegenerateSingleIslamicScene(sceneIndex, true); // بديل مرسوم مرة واحدة فقط
      showToast(lang === 'ar' ? `تعذّر تحديث المشهد #${sceneIndex}` : `Could not update scene #${sceneIndex}`);
    }
  };

  const handleSaveSnapshot = async (label: string) => {
    try {
      const scenesWithImages = await Promise.all(
        sceneItems.map(async (s) => ({ ...s, imageUrl: (await compressImageUrl(s.imageUrl || '', 1080, 0.88)) || s.imageUrl || '' }))
      );
      const data = {
        inputText,
        sceneItems: scenesWithImages,
        settings: { selectedDialect, speed, enthusiasm, voiceDepth, bgMusicEnabled, bgMusic, enableStudioReverb, enableBassBoost, enableVocalClarity, enableEloquenceEnhancer }
      };
      await snapshotStore.saveSnapshot(label, data);
      if (!label.startsWith('قبل')) showToast(lang === 'ar' ? '💾 تم حفظ النسخة بنجاح' : 'Snapshot saved successfully');
      setSnapshots(await snapshotStore.listSnapshots());
    } catch (e) {
      showToast(lang === 'ar' ? '⚠️ فشل حفظ النسخة (الحجم كبير أو التخزين ممتلئ)' : 'Failed to save snapshot');
    }
  };

  const handleApplyUnifiedImage = async (dataUrl: string, mode: UniMode, sel: number[]) => {
    await handleSaveSnapshot((lang === 'ar' ? 'قبل صورة موحّدة ' : 'Before unified image ') + new Date().toLocaleTimeString());
    setSceneItems((prev: SceneItem[]) => prev.map((s: SceneItem, i: number) => {
      const hit = mode === 'all' || (mode === 'missing' && (!s.imageUrl || !!s.isFailed)) || (mode === 'selected' && sel.includes(i));
      if (!hit) return s;
      return { ...s, imageUrl: dataUrl, videoUrl: undefined, isCustom: true, isLoading: false, isFailed: false, isFallback: false };
    }));
    showToast(lang === 'ar' ? 'طُبّقت الصورة على المشاهد المحددة ✓' : 'Image applied ✓');
  };

  const handleRestoreSnapshot = async (id: string) => {
    if (!(await askConfirm(lang === 'ar' ? 'هل أنت متأكد من استرجاع النسخة؟ سيتم مسح التعديلات الحالية.' : 'Are you sure you want to restore this snapshot? Current changes will be lost.'))) return;
    try {
      const snapshot = await snapshotStore.restoreSnapshot(id);
      if (snapshot) {
        const st = snapshot.data.settings || {};
        setInputText(snapshot.data.inputText);
        setSceneItems(snapshot.data.sceneItems);
        setActiveSceneIndex(0);
        if (st.selectedDialect !== undefined) setSelectedDialect(st.selectedDialect);
        if (st.speed !== undefined) setSpeed(st.speed);
        if (st.enthusiasm !== undefined) setEnthusiasm(st.enthusiasm);
        if (st.voiceDepth !== undefined) setVoiceDepth(st.voiceDepth);
        setActiveTpl(null); // يعود الصوت لمطابقة القيم المستردّة
        if (st.bgMusicEnabled !== undefined) setBgMusicEnabled(st.bgMusicEnabled);
        if (st.bgMusic !== undefined) setBgMusic(st.bgMusic);
        if (st.enableStudioReverb !== undefined) setEnableStudioReverb(st.enableStudioReverb);
        if (st.enableBassBoost !== undefined) setEnableBassBoost(st.enableBassBoost);
        if (st.enableVocalClarity !== undefined) setEnableVocalClarity(st.enableVocalClarity);
        if (st.enableEloquenceEnhancer !== undefined) setEnableEloquenceEnhancer(st.enableEloquenceEnhancer);
        showToast(lang === 'ar' ? '↩ تم استرجاع النسخة بنجاح' : 'Snapshot restored successfully');
      }
    } catch (e) {
      showToast(lang === 'ar' ? '⚠️ فشل استرجاع النسخة' : 'Failed to restore snapshot');
    }
  };


  // Speech rate calibration from last generated audio (words / (duration * speed))
  const [calibratedWordsPerSec, setCalibratedWordsPerSec] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('hfd_calibrated_wps');
      const val = saved ? parseFloat(saved) : 2.3;
      return val >= 0.5 && val <= 6.0 ? val : 2.3;
    } catch {
      return 2.3;
    }
  });

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const sceneImageInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);
  const textAreaRef = useRef<HTMLTextAreaElement | null>(null);

  // =========================================================================
  // SECTION 2 STATES: التحكم الرشيق ونظام الموسيقى الذكي والتأثيرات الصوتية
  // =========================================================================
  const [selectedVoicePersona, setSelectedVoicePersona] = useState<VoicePersona>('auto');
  const [isVoiceCloneModalOpen, setIsVoiceCloneModalOpen] = useState<boolean>(false);
  const [clonedVoiceSample, setClonedVoiceSample] = useState<ClonedVoiceData | null>(null);
  const [speed, setSpeed] = useState<number>(1.0);
  const [enthusiasm, setEnthusiasm] = useState<number>(50);
  const [voiceDepth, setVoiceDepth] = useState<number>(50);
  const [activeTpl, setActiveTpl] = useState<string | null>(null); // القالب المطبَّق: يبقى صوته عند تحريك الشرائح
  const [bgMusicEnabled, setBgMusicEnabled] = useState<boolean>(false); // Smart Toggle
  const [bgMusic, setBgMusic] = useState<'auto' | 'none' | 'documentary' | 'promo' | 'story' | 'sacred'>('auto');
  const [enableAutoSfx, setEnableAutoSfx] = useState<boolean>(true); // Smart Auto Contextual SFX Toggle
  const [sfxVolumeScale, setSfxVolumeScale] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('hfd_sfx_volume_v2');
      const val = saved ? parseFloat(saved) : 1.0;
      return !isNaN(val) && val >= 0.25 && val <= 1.5 ? val : 1.0;
    } catch {
      return 1.0;
    }
  });
  const [disabledSfxMoods, setDisabledSfxMoods] = useState<SfxMoodCategory[]>(() => {
    try {
      const saved = localStorage.getItem('hfd_sfx_disabled_moods');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const previewAudioCtxRef = useRef<AudioContext | null>(null);
  const currentSfxSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const currentMusicSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const [previewingMusicStyle, setPreviewingMusicStyle] = useState<string | null>(null);
  const [loadingMusicStyle, setLoadingMusicStyle] = useState<string | null>(null);

  const handleSfxVolumeChange = (v: number) => {
    setSfxVolumeScale(v);
    try {
      localStorage.setItem('hfd_sfx_volume_v2', v.toString());
    } catch {}
  };

  // Close magic wand menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (magicMenuRef.current && !magicMenuRef.current.contains(event.target as Node)) {
        setIsMagicMenuOpen(false);
        setIsRocketMenuOpen(false);
      }
    }
    if (isMagicMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isMagicMenuOpen]);

  useEffect(() => {
    const fetchQuota = async () => {
      try {
        const res = await fetch('/api/quota-status');
        if (!res.ok) return;
        const list = await res.json();
        if (Array.isArray(list)) setQuotaStatus(list.filter(Boolean));
      } catch {}
    };
    fetchQuota();
    const interval = setInterval(fetchQuota, 60000);
    return () => clearInterval(interval);
  }, []);

  const getQuotaSummary = () => {
    const total = quotaStatus.length;
    const ok = quotaStatus.filter(s => s.rateLimited === 0).length;
    const partial = quotaStatus.filter(s => s.rateLimited > 0 && s.ok > 0).length;
    return { ok, total, partial };
  };

  const { ok, total, partial } = getQuotaSummary();
  const indicatorColor = ok === total ? 'bg-emerald-500' : partial > 0 ? 'bg-amber-500' : 'bg-rose-500';

  const show429Toast = () => {
    const now = Date.now();
    if (now - last429ToastAt > 60000) {
      showToast(lang === 'ar' ? 'نفدت الحصة المجانية مؤقتاً. سيُستأنف التوليد تلقائياً عند توفر نموذج، أو جرّب لاحقاً.' : 'Free quota exhausted temporarily. Generation will resume automatically when a model is available, or try later.');
      setLast429ToastAt(now);
    }
  };

  const handleUpdateSceneImage = (sceneIndex: number, dataUrl: string, prompt?: string) => {
    if (!dataUrl) return; // لا نحفظ صورة فارغة في الكاش
    const target = sceneItems.find((s) => s.sceneIndex === sceneIndex);
    setSceneItems((prev) =>
      prev.map((s) =>
        s.sceneIndex === sceneIndex
          ? {
              ...s,
              imageUrl: dataUrl,
              videoUrl: undefined,
              // الصورة الجديدة ليست من المخزون: لا تبقى بيانات الصورة/الفيديو القديم
              stockId: undefined,
              credit: undefined,
              cinematicPrompt: prompt !== undefined ? prompt : s.cinematicPrompt,
              isLoading: false,
              isFailed: false
            }
          : s
      )
    );
    // الحفظ في الكاش خارج دالة تحديث الحالة (لا آثار جانبية داخلها)
    if (target && target.sentenceText) {
      saveCachedSceneImage(target.sceneIndex, target.sentenceText, dataUrl, prompt !== undefined ? prompt : target.cinematicPrompt, target.timeRange).catch(console.warn);
    }
    showToast(lang === 'ar' ? `✓ تم حفظ صورة المشهد #${sceneIndex} بنجاح` : `Scene #${sceneIndex} image saved`);
  };

  const handleUpdateScenePrompt = (sceneIndex: number, prompt: string) => {
    setSceneItems((prev) =>
      prev.map((s) => (s.sceneIndex === sceneIndex ? { ...s, cinematicPrompt: prompt } : s))
    );
  };

  const handleOpenManualModal = () => {
    if (sceneItems.length === 0 && inputText.trim()) {
      const words = inputText.split(/[\s،.]+/).filter((w: string) => w.length > 2);
      const chunks: string[] = [];
      for (let i = 0; i < words.length; i += 15) {
        chunks.push(words.slice(i, i + 15).join(' '));
      }
      const skeletonList: SceneItem[] = chunks.map((chunk: string, idx: number) => {
        const sceneIndex = idx + 1;
        const prompt = sceneImageService.synthesizeVisualPromptFromArabic(chunk, sceneIndex);
        return {
          id: `manual_scene_${Date.now()}_${sceneIndex}`,
          sentenceText: chunk,
          imageUrl: '',
          sceneIndex,
          timeRange: `${Math.floor((idx * 15) / 60).toString().padStart(2, '0')}:${((idx * 15) % 60).toString().padStart(2, '0')} - ${Math.floor(((idx + 1) * 15) / 60).toString().padStart(2, '0')}:${(((idx + 1) * 15) % 60).toString().padStart(2, '0')}`,
          isLoading: false,
          cinematicPrompt: prompt,
          isFailed: false
        };
      });
      setSceneItems(skeletonList);
      setActiveSceneIndex(0);
    }
    setIsMagicMenuOpen(false);
    setIsRocketMenuOpen(false);
    setShowManualImagesModal(true);
  };

  const handleGenerateNatureScenes = async () => {
    await handleSaveSnapshot("قبل التوليد " + new Date().toLocaleTimeString());
    setIsMagicMenuOpen(false);
    setIsRocketMenuOpen(false);

    const text = inputText;
    if (!text.trim()) {
      showToast(lang === 'ar' ? 'يرجى كتابة نص أولاً لجلب صور الطبيعة.' : t.toastEmptyClipboard);
      return;
    }

    let currentScenes = sceneItems;
    if (currentScenes.length === 0) {
      const sceneSentences = decomposeTextIntoScenes(text, voiceResult?.duration);
      currentScenes = sceneSentences.map((s, idx) => ({
        id: `nature_scene_${Date.now()}_${idx + 1}`,
        sentenceText: s.sentenceText,
        imageUrl: '',
        sceneIndex: idx + 1,
        timeRange: s.timeRange,
        startSec: s.startSec,
        endSec: s.endSec,
        isLoading: true,
        cinematicPrompt: detectNatureSearchQuery(s.sentenceText),
        isFailed: false,
        bgKind: 'nature'
      }));
      setSceneItems(currentScenes);
      setActiveSceneIndex(0);
    } else {
      currentScenes = currentScenes.map((s) => ({ ...s, isLoading: true, isFailed: false }));
      setSceneItems(currentScenes);
    }

    setIsGeneratingScenes(true);
    setSceneProgressInfo(lang === 'ar' ? '🌿 جارٍ جلب صور الطبيعة الحقيقية...' : 'Fetching nature scenes...');

    const usedStockIds: string[] = [];
    const updatedScenes = [...currentScenes];
    let failedCount = 0;

    for (let idx = 0; idx < updatedScenes.length; idx++) {
      const scene = updatedScenes[idx];
      const query = detectNatureSearchQuery(scene.sentenceText);
      setSceneProgressInfo(
        lang === 'ar'
          ? `🌿 جلب صورة الطبيعة (${idx + 1} من ${updatedScenes.length})...`
          : `Fetching nature image ${idx + 1}/${updatedScenes.length}...`
      );

      try {
        const stock = await fetchNatureStockImage(query, usedStockIds);
        usedStockIds.push(stock.id);

        updatedScenes[idx] = {
          ...updatedScenes[idx],
          imageUrl: stock.dataUrl,
          videoUrl: undefined,
          isLoading: false,
          isFailed: false,
          credit: stock.credit,
          stockId: stock.id,
          cinematicPrompt: query,
          bgKind: 'nature'
        };

        saveCachedSceneImage(
          scene.sceneIndex,
          scene.sentenceText,
          stock.dataUrl,
          query,
          scene.timeRange
        ).catch(() => {});

        setSceneItems([...updatedScenes]);
      } catch (err: any) {
        console.warn(`[Nature Stock Error Scene #${scene.sceneIndex}]:`, err);
        failedCount++;
        updatedScenes[idx] = {
          ...updatedScenes[idx],
          isLoading: false,
          isFailed: true,
          bgKind: 'nature'
        };
        setSceneItems([...updatedScenes]);
      }
    }

    setIsGeneratingScenes(false);
    setSceneProgressInfo('');

    if (failedCount === updatedScenes.length) {
      showToast(lang === 'ar' ? 'تعذّر جلب صور الطبيعة، استعمل الوضع اليدوي' : 'Failed to fetch nature photos, please use Manual mode');
    } else if (failedCount > 0) {
      showToast(lang === 'ar' ? `اكتمل جلب الطبيعة مع تعذر ${failedCount} مشاهد` : `Nature photos fetched with ${failedCount} failures`);
    } else {
      showToast(lang === 'ar' ? '✓ تم جلب صور الطبيعة الحقيقية بنجاح 🌿' : '✓ Real nature photos fetched successfully 🌿');
      confetti({ particleCount: 40, spread: 60, origin: { y: 0.6 } });
    }
  };

  // v89: توليد سريع موحّد (Picsum عشوائي أو Flux) بأبعاد 9:16 على توقيت الصوت
  const handleQuickScenes = async (kind: 'picsum' | 'flux', islamic: boolean = false) => {
    const text = inputText;
    if (!text.trim()) {
      showToast(lang === 'ar' ? 'يرجى كتابة نص أولاً لتوليد المشاهد.' : 'Please write text to generate scenes.');
      return;
    }
    const dyn = decomposeTextIntoScenes(text, voiceResult?.duration);
    const list: SceneItem[] = dyn.map((s, idx) => {
      const sceneIndex = s.sceneIndex ?? (idx + 1);
      return {
        id: `quick_scene_${Date.now()}_${sceneIndex}`,
        sentenceText: s.sentenceText,
        imageUrl: '',
        sceneIndex,
        timeRange: s.timeRange,
        startSec: s.startSec,
        endSec: s.endSec,
        isLoading: true,
        cinematicPrompt: kind === 'flux' ? sceneImageService.synthesizeVisualPromptFromArabic(s.sentenceText, sceneIndex, undefined, islamic ? 'islamic' : 'cinematic') : '',
        isFailed: false,
        retryCount: 0
      };
    });
    setSceneItems(list);
    setActiveSceneIndex(0);

    const updated = [...list];
    for (let idx = 0; idx < updated.length; idx++) {
      const sceneIndex = updated[idx].sceneIndex;
      const seed = Math.floor(Math.random() * 900000) + (sceneIndex * 137);
      const url = kind === 'picsum'
        ? `https://picsum.photos/seed/${seed}/720/1280?sig=${sceneIndex}&t=${Date.now()}`
        : `https://image.pollinations.ai/prompt/${encodeURIComponent((updated[idx].cinematicPrompt || 'Cinematic documentary scene') + (islamic ? ', Islamic art and architecture, mosque or geometric ornament, no people, no faces, no text, vertical composition' : ', vertical composition, no text'))}?width=720&height=1280&model=flux&seed=${seed}&nologo=true`;
      updated[idx] = { ...updated[idx], imageUrl: url, isLoading: false, isFailed: false, genSource: kind };
      setSceneItems([...updated]);
      await new Promise(res => setTimeout(res, 200));
    }
  };

  const captureVideoPoster = (url: string): Promise<string> =>
    new Promise<string>((resolve) => {
      const el = document.createElement('video');
      el.muted = true;
      el.preload = 'metadata';
      el.src = url;
      const done = (val: string) => resolve(val);
      const t = setTimeout(() => done(''), 8000);
      el.onloadedmetadata = () => {
        try { el.currentTime = 0.1; } catch {}
      };
      el.onseeked = () => {
        clearTimeout(t);
        try {
          const c = document.createElement('canvas');
          c.width = 540;
          c.height = 960;
          const cx = c.getContext('2d');
          if (!cx) return done('');
          const sc2 = Math.max(c.width / el.videoWidth, c.height / el.videoHeight);
          const dw = el.videoWidth * sc2;
          const dh = el.videoHeight * sc2;
          cx.drawImage(el, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
          done(c.toDataURL('image/jpeg', 0.85));
        } catch { done(''); }
      };
      el.onerror = () => { clearTimeout(t); done(''); };
    });

  // v91: خلفيات متحركة (فيديو قصير من Pixabay يتكرر على كل مشهد)
  const handleMotionScenes = async (category: 'nature' | 'islamic') => {
    const text = inputText;
    if (!text.trim()) {
      showToast(lang === 'ar' ? 'يرجى كتابة نص أولاً لتوليد المشاهد.' : 'Please write text to generate scenes.');
      return;
    }
    const dyn = decomposeTextIntoScenes(text, voiceResult?.duration);
    const list: SceneItem[] = dyn.map((s, idx) => {
      const sceneIndex = s.sceneIndex ?? (idx + 1);
      return {
        id: `motion_scene_${Date.now()}_${sceneIndex}`,
        sentenceText: s.sentenceText,
        imageUrl: '',
        sceneIndex,
        timeRange: s.timeRange,
        startSec: s.startSec,
        endSec: s.endSec,
        isLoading: true,
        cinematicPrompt: '',
        isFailed: false,
        retryCount: 0,
        genSource: 'video',
        motionCategory: category
      };
    });
    setSceneItems(list);
    setActiveSceneIndex(0);
    showToast(lang === 'ar' ? '🎞️ جارٍ جلب الخلفيات المتحركة...' : 'Fetching motion backgrounds...');

    const used: string[] = [];
    let okCount = 0;
    for (let idx = 0; idx < list.length; idx++) {
      const sc = list[idx];
      try {
        const v = await fetchStockVideo(detectMotionQuery(sc.sentenceText, category), used);
        used.push(v.id);
        // لقطة أولى من الفيديو كصورة ثابتة (للألبوم والاحتياط)
        const poster = await captureVideoPoster(v.url);
        setSceneItems(prev => prev.map(s => s.sceneIndex === sc.sceneIndex ? {
          ...s,
          imageUrl: poster || s.imageUrl,
          videoUrl: v.url,
          credit: v.credit,
          isLoading: false,
          isFailed: false,
          genSource: 'video',
          motionCategory: category,
          stockId: v.id
        } : s));
        if (poster) saveCachedSceneImage(sc.sceneIndex, sc.sentenceText, poster, '', sc.timeRange).catch(() => {});
        okCount++;
      } catch (e: any) {
        setSceneItems(prev => prev.map(s => s.sceneIndex === sc.sceneIndex ? { ...s, isLoading: false, isFailed: true } : s));
        if (idx === 0) {
          showToast(lang === 'ar' ? '⚠️ تعذر جلب الفيديو: ' + String(e?.message || e).slice(0, 80) : 'Video fetch failed');
        }
      }
    }
    showToast(lang === 'ar' ? `🎞️ اكتمل: ${okCount} من ${list.length}` : `Done: ${okCount} of ${list.length}`);
  };

  // v98: Flux المجاني (Pollinations) يسمح بصورة كل ~45 ثانية → توليد متسلسل عبر الخادم مع انتظار ظاهر
  const fluxStopRef = useRef<boolean>(false);
  const [fluxStatus, setFluxStatus] = useState<string>('');

  const fluxWait = async (ms: number, label: string) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (fluxStopRef.current) throw new Error('stopped');
      setFluxStatus(`${label} (${Math.ceil((end - Date.now()) / 1000)}${lang === 'ar' ? ' ث' : 's'})`);
      await new Promise((r) => setTimeout(r, 1000));
    }
  };

  const fetchFluxImage = async (prompt: string, seed: number): Promise<{ dataUrl: string; gapMs: number }> => {
    for (let attempt = 0; attempt < 14; attempt++) {
      if (fluxStopRef.current) throw new Error('stopped');
      const res = await fetchT('/api/flux-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, seed, engine: getImgEngine() })
      }, 120000);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.dataUrl) { setLastImgEngine(String(data.engine || 'pollinations')); return { dataUrl: data.dataUrl, gapMs: Number(data.gapMs) || 46000 }; }
      if (data?.cfFailed) showToast(String(data.error));
      if (res.status === 429 || data?.limited) {
        await fluxWait(Math.min(Number(data?.retryAfterMs) || 8000, 15000), (lang === 'ar' ? '⏳ Flux مشغول، إعادة المحاولة' : 'Flux busy, retrying') + (data?.why ? ' [' + data.why + ']' : '') + ` ${attempt + 1}/14`);
        continue;
      }
      throw Object.assign(new Error(errText(data?.error) || 'flux'), { status: res.status });
    }
    throw new Error('429 flux limit');
  };

  const handleFluxScenes = async (islamic: boolean = false) => {
    const text = inputText;
    if (!text.trim()) {
      showToast(lang === 'ar' ? 'يرجى كتابة نص أولاً لتوليد المشاهد.' : 'Please write text to generate scenes.');
      return;
    }
    let info: any = {};
    try { info = await (await fetch('/api/flux-info?engine=' + getImgEngine())).json(); } catch {}
    const dyn = decomposeTextIntoScenes(text, voiceResult?.duration, info?.hasKey ? 20 : 8);
    const list: SceneItem[] = dyn.map((s, idx) => {
      const sceneIndex = s.sceneIndex ?? (idx + 1);
      return {
        id: `flux_scene_${Date.now()}_${sceneIndex}`,
        sentenceText: s.sentenceText,
        imageUrl: '',
        sceneIndex,
        timeRange: s.timeRange,
        startSec: s.startSec,
        endSec: s.endSec,
        isLoading: true,
        cinematicPrompt: sceneImageService.synthesizeVisualPromptFromArabic(s.sentenceText, sceneIndex, undefined, islamic ? 'islamic' : 'cinematic'),
        isFailed: false,
        retryCount: 0,
        genSource: 'flux'
      };
    });
    setSceneItems(list);
    setActiveSceneIndex(0);
    fluxStopRef.current = false;
    // v99: وصف مختلف لكل مشهد بالمعنى (أي لغة) عبر الخادم؛ عند الفشل نبقى على الوصف المحلي
    let aiPrompts = false;
    try {
      const pr = await fetchT('/api/scene-prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenes: list.map((x) => x.sentenceText), style: islamic ? 'islamic' : 'cinematic' })
      }, 60000);
      const pj = pr.ok ? await pr.json() : null;
      if (Array.isArray(pj?.prompts) && pj.prompts.length === list.length) {
        list.forEach((x, i) => { x.cinematicPrompt = String(pj.prompts[i]); });
        aiPrompts = true;
        setSceneItems([...list]);
      }
    } catch {}
    const suffix = aiPrompts
      ? ', realistic photograph, natural lighting, 35mm lens, highly detailed, no people, no text, vertical composition'
      : islamic
        ? ', Islamic art and architecture, mosque or geometric ornament, no people, no faces, no text, vertical composition'
        : ', vertical composition, no text';
    if (info?.hasKey) showToast(lang === 'ar' ? '🔑 Flux بمفتاح API: توليد سريع' : 'Flux with API key: fast');
    if (!info?.hasKey) {
      showToast(lang === 'ar'
        ? `⏳ Flux المجاني: صورة كل 45 ثانية — ${list.length} مشاهد ≈ ${Math.ceil((list.length * 46) / 60)} دقيقة`
        : `Free Flux: 1 image / 45s - about ${Math.ceil((list.length * 46) / 60)} min`);
    }

    let gapMs = Number(info?.gapMs) || 46000;
    let lastDone = 0;
    let ok = 0;
    let why = '';
    try {
      for (let idx = 0; idx < list.length; idx++) {
        const sc = list[idx];
        try {
          const remain = gapMs - (Date.now() - lastDone);
          if (idx > 0 && remain > 0) await fluxWait(remain, `⏳ Flux ${idx + 1}/${list.length}`);
          setFluxStatus(`🎨 Flux ${idx + 1}/${list.length}...`);
          const seed = Math.floor(Math.random() * 900000) + sc.sceneIndex * 137;
          const r = await fetchFluxImage((sc.cinematicPrompt || 'Cinematic documentary scene') + suffix, seed);
          gapMs = r.gapMs;
          lastDone = Date.now();
          setSceneItems((prev) => prev.map((s) => s.sceneIndex === sc.sceneIndex ? { ...s, imageUrl: r.dataUrl, isLoading: false, isFailed: false, genSource: 'flux' } : s));
          saveCachedSceneImage(sc.sceneIndex, sc.sentenceText, r.dataUrl, sc.cinematicPrompt, sc.timeRange).catch(() => {});
          ok++;
        } catch (e: any) {
          if (fluxStopRef.current || e?.message === 'stopped') break;
          why = friendlyError(e, lang);
          setSceneItems((prev) => prev.map((s) => s.sceneIndex === sc.sceneIndex ? { ...s, isLoading: false, isFailed: true } : s));
        }
      }
    } finally {
      setSceneItems((prev) => prev.map((s) => (s.isLoading && !s.imageUrl ? { ...s, isLoading: false, isFailed: true } : s)));
      setFluxStatus('');
      showToast((lang === 'ar' ? `🎨 Flux: اكتمل ${ok} من ${list.length}` : `Flux: ${ok} of ${list.length} done`) + (why ? ` — ${why}` : ''));
    }
  };

  // إعادة مشهد Flux واحد
  const handleFluxSingle = async (targetIndex: number) => {
    const sc = sceneItems[targetIndex];
    if (!sc) return;
    if (genBusyRef.current) {
      showToast(lang === 'ar' ? 'جارٍ التوليد، انتظر انتهاءه' : 'Generation in progress');
      return;
    }
    genBusyRef.current = true;
    fluxStopRef.current = false;
    setSceneItems((prev) => prev.map((s, i) => (i === targetIndex ? { ...s, isLoading: true, isFailed: false } : s)));
    try {
      setFluxStatus(`🎨 Flux #${sc.sceneIndex}...`);
      const seed = Math.floor(Math.random() * 900000) + sc.sceneIndex * 137;
      const r = await fetchFluxImage((sc.cinematicPrompt || 'Cinematic documentary scene') + ', vertical composition, no text', seed);
      setSceneItems((prev) => prev.map((s, i) => (i === targetIndex ? { ...s, imageUrl: r.dataUrl, isLoading: false, isFailed: false } : s)));
      saveCachedSceneImage(sc.sceneIndex, sc.sentenceText, r.dataUrl, sc.cinematicPrompt, sc.timeRange).catch(() => {});
    } catch (e: any) {
      setSceneItems((prev) => prev.map((s, i) => (i === targetIndex ? { ...s, isLoading: false, isFailed: true } : s)));
      if (e?.message !== 'stopped') showToast('⚠️ Flux — ' + friendlyError(e, lang));
    } finally {
      genBusyRef.current = false;
      setFluxStatus('');
    }
  };

  const genBusyRef = useRef<boolean>(false);
  // قفل موحّد لأزرار التوليد المباشرة (لا تشغيل متوازٍ يطمس نتائج بعضه)
  const guardedGen = async (fn: () => Promise<void> | void) => {
    if (genBusyRef.current || isGeneratingScenes || isGeneratingIslamic) {
      showToast(lang === 'ar' ? 'جارٍ التوليد، انتظر انتهاءه' : 'Generation in progress');
      return;
    }
    genBusyRef.current = true;
    try { await fn(); } finally { genBusyRef.current = false; }
  };
  const runImageGen = async (type: string, style: string) => {
    setShowImageGenSheet(false);
    if (type === 'manual') { handleOpenManualModal(); return; }
    if (type === 'islamic' && style === 'draw') { setShowIslamicModal(true); return; }
    if (genBusyRef.current || isGeneratingScenes || isGeneratingIslamic) {
      showToast(lang === 'ar' ? 'جارٍ التوليد، انتظر انتهاءه' : 'Generation in progress');
      return;
    }
    genBusyRef.current = true;
    try {
      if (inputText.trim() && sceneItems.some((s) => s.imageUrl) && !(type === 'nature' && style === 'text')) {
        await handleSaveSnapshot((lang === 'ar' ? 'قبل التوليد ' : 'Before generation ') + new Date().toLocaleTimeString());
      }
      if (type === 'nature') {
        if (style === 'text') await handleGenerateNatureScenes();
        else await handleQuickScenes('picsum');
      } else if (type === 'islamic') {
        if (style === 'stock') await handleGenerateIslamicStockScenes();
        else await handleFluxScenes(true);
      } else if (type === 'ai') {
        if (style === 'fast') await handleFluxScenes(false);
        else if (!inputText.trim()) showToast(lang === 'ar' ? 'يرجى كتابة نص أولاً لتوليد المشاهد.' : 'Please write text to generate scenes.');
        else await handleGenerateSceneSequence();
      } else if (type === 'storyboard') {
        await handleStoryboardPro(style === 'islamic');
      } else if (type === 'motion') {
        await handleMotionScenes(style === 'islamic' ? 'islamic' : 'nature');
      }
    } finally {
      genBusyRef.current = false;
    }
  };

  // مشاهد 4: ستوري بورد احترافي — مسار مستقل تماماً (لا يعدّل أي مسار توليد قائم)
  const handleStoryboardPro = async (islamic: boolean) => {
    const text = inputText;
    if (!text.trim()) {
      showToast(lang === 'ar' ? 'يرجى كتابة نص أولاً لتوليد المشاهد.' : 'Please write text to generate scenes.');
      return;
    }
    let info: any = {};
    try { info = await (await fetch('/api/flux-info?engine=' + getImgEngine())).json(); } catch {}
    const dyn = decomposeTextIntoScenes(text, voiceResult?.duration, info?.hasKey ? 20 : 8);
    if (dyn.length === 0) return;
    // تفتح المعاينة فوراً بأوصاف محلية؛ والمعاينة نفسها تشغّل المخرج وتعرض حالته
    setSbDraft({
      guide: '',
      islamic,
      needsAnalysis: true,
      items: dyn.map((s, i) => {
        const sceneIndex = s.sceneIndex ?? (i + 1);
        return {
          sceneIndex,
          sentenceText: s.sentenceText,
          timeRange: s.timeRange,
          startSec: s.startSec,
          endSec: s.endSec,
          shot: '',
          subject: '',
          prompt: sceneImageService.synthesizeVisualPromptFromArabic(s.sentenceText, sceneIndex, undefined, islamic ? 'islamic' : 'cinematic'),
          alt: []
        };
      })
    });
  };

  const handleStoryboardGenerate = async (d: SbDraft) => {
    if (genBusyRef.current || isGeneratingScenes || isGeneratingIslamic) {
      showToast(lang === 'ar' ? 'جارٍ التوليد، انتظر انتهاءه' : 'Generation in progress');
      return;
    }
    setSbDraft(null);
    genBusyRef.current = true;
    fluxStopRef.current = false;
    const sbp = sbParts(d.guide, d.style, d.noPeople !== false);
    // كل مشهد يصير لقطة أو أكثر يقتسم زمنه بالتساوي، ويُرقَّم الناتج تسلسلياً (التصدير يختار الصورة بالزمن)
    let seq = 0;
    const list: SceneItem[] = d.items.flatMap((it) => {
      const prompts = [it.prompt, ...(it.more || [])];
      const cnt = prompts.length;
      const hasT = typeof it.startSec === 'number' && typeof it.endSec === 'number' && it.endSec > it.startSec;
      const step = hasT ? ((it.endSec as number) - (it.startSec as number)) / cnt : 0;
      return prompts.map((p, k) => {
        seq++;
        const s0 = hasT ? (it.startSec as number) + k * step : it.startSec;
        const e0 = hasT ? (it.startSec as number) + (k + 1) * step : it.endSec;
        return {
          id: `sb_scene_${Date.now()}_${seq}`,
          sentenceText: it.sentenceText,
          imageUrl: '',
          sceneIndex: seq,
          timeRange: cnt > 1 && hasT ? formatTimestampRange(s0 as number, e0 as number) : it.timeRange,
          startSec: s0,
          endSec: e0,
          isLoading: true,
          cinematicPrompt: faithGuard(sbApply(p, sbp.pre, sbp.suf), d.islamic),
          isFailed: false,
          retryCount: 0,
          genSource: 'flux'
        } as SceneItem;
      });
    });
    setSceneItems(list);
    setActiveSceneIndex(0);
    let info: any = {};
    try { info = await (await fetch('/api/flux-info?engine=' + getImgEngine())).json(); } catch {}
    let gapMs = Number(info?.gapMs) || 46000;
    let lastDone = 0;
    let ok = 0;
    let why = '';
    try {
      for (let idx = 0; idx < list.length; idx++) {
        const sc = list[idx];
        try {
          const remain = gapMs - (Date.now() - lastDone);
          if (idx > 0 && remain > 0) await fluxWait(remain, `⏳ Flux ${idx + 1}/${list.length}`);
          setFluxStatus(`🎨 Flux ${idx + 1}/${list.length}...`);
          const seed = Math.floor(Math.random() * 900000) + sc.sceneIndex * 137;
          const r = await fetchFluxImage(sc.cinematicPrompt || 'Cinematic documentary scene', seed);
          gapMs = r.gapMs;
          lastDone = Date.now();
          setSceneItems((prev) => prev.map((s) => s.sceneIndex === sc.sceneIndex ? { ...s, imageUrl: r.dataUrl, isLoading: false, isFailed: false, genSource: 'flux' } : s));
          saveCachedSceneImage(sc.sceneIndex, sc.sentenceText, r.dataUrl, sc.cinematicPrompt, sc.timeRange).catch(() => {});
          ok++;
        } catch (e: any) {
          if (fluxStopRef.current || e?.message === 'stopped') break;
          why = friendlyError(e, lang);
          setSceneItems((prev) => prev.map((s) => s.sceneIndex === sc.sceneIndex ? { ...s, isLoading: false, isFailed: true } : s));
        }
      }
    } finally {
      setSceneItems((prev) => prev.map((s) => (s.isLoading && !s.imageUrl ? { ...s, isLoading: false, isFailed: true } : s)));
      setFluxStatus('');
      genBusyRef.current = false;
      showToast((lang === 'ar' ? `🎬 الستوري بورد: اكتمل ${ok} من ${list.length}` : `Storyboard: ${ok} of ${list.length} done`) + (why ? ` — ${why}` : ''));
    }
  };

  // v96: تطبيق صورة مناسبة مختارة على المشهد الحالي
  const handleOccasionPick = async (photo: { id: string; full: string; credit: string }) => {
    const target = sceneItems[activeSceneIndex];
    if (!target) return;
    try {
      const response = await fetchT('/api/occasion-pick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: photo.full })
      }, 60000);
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.dataUrl) throw new Error(data?.error || 'pick');
      setSceneItems((prev) => prev.map((s) => s.sceneIndex === target.sceneIndex ? {
        ...s,
        imageUrl: data.dataUrl,
        videoUrl: undefined,
        credit: photo.credit,
        stockId: photo.id,
        isLoading: false,
        isFailed: false,
        bgKind: 'islamic-stock',
        bgStyle: undefined,
        bgPalette: undefined
      } : s));
      saveCachedSceneImage(target.sceneIndex, target.sentenceText, data.dataUrl, target.cinematicPrompt, target.timeRange).catch(() => {});
      setShowOccasionSheet(false);
      showToast(lang === 'ar' ? `✅ طُبّقت الصورة على المشهد #${target.sceneIndex}` : `Applied to scene #${target.sceneIndex}`);
    } catch {
      showToast(lang === 'ar' ? 'تعذر تطبيق الصورة، جرّب أخرى' : 'Could not apply image, try another');
    }
  };

  const handleGenerateIslamicStockScenes = async () => {
    setIsMagicMenuOpen(false);
    setIsRocketMenuOpen(false);

    const text = inputText;
    if (!text.trim()) {
      showToast(lang === 'ar' ? 'يرجى كتابة نص أولاً لتوليد المشاهد.' : 'Please write text to generate scenes.');
      return;
    }

    // لقطة أمان قبل استبدال الصور
    if (sceneItems.some((s) => s.imageUrl)) {
      try { await handleSaveSnapshot((lang === 'ar' ? 'قبل التوليد ' : 'Before generation ') + new Date().toLocaleTimeString()); } catch {}
    }

    let currentScenes = sceneItems;
    if (currentScenes.length === 0) {
      const dyn = decomposeTextIntoScenes(text, voiceResult?.duration);
      currentScenes = dyn.map((s, idx) => ({
        id: `islamic_stock_scene_${Date.now()}_${idx + 1}`,
        sentenceText: s.sentenceText,
        imageUrl: '',
        sceneIndex: idx + 1,
        timeRange: s.timeRange,
        startSec: s.startSec,
        endSec: s.endSec,
        isLoading: true,
        cinematicPrompt: '',
        isFailed: false,
        bgKind: 'islamic-stock'
      }));
      setSceneItems(currentScenes);
      setActiveSceneIndex(0);
    } else {
      currentScenes = currentScenes.map((s) => ({ ...s, isLoading: true, isFailed: false }));
      setSceneItems(currentScenes);
    }

    setIsGeneratingIslamic(true);
    setSceneProgressInfo(lang === 'ar' ? '🕌 جارٍ جلب صور إسلامية من المواقع...' : 'Fetching Islamic stock images...');

    const usedStockIds: string[] = [];
    const updatedScenes = [...currentScenes];
    
    // Shuffle queries using Fisher-Yates
    const shuffledQueries = [...ISLAMIC_STOCK_QUERIES];
    for (let i = shuffledQueries.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledQueries[i], shuffledQueries[j]] = [shuffledQueries[j], shuffledQueries[i]];
    }

    for (let idx = 0; idx < updatedScenes.length; idx++) {
      const scene = updatedScenes[idx];
      const query = shuffledQueries[idx % shuffledQueries.length];
      setSceneProgressInfo(
        lang === 'ar'
          ? `🕌 جلب صورة إسلامية (${idx + 1} من ${updatedScenes.length})...`
          : `Fetching Islamic image ${idx + 1}/${updatedScenes.length}...`
      );

      try {
        const response = await fetch('/api/stock-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query, excludeIds: usedStockIds, category: 'islamic' })
        });
        
        if (!response.ok) throw new Error('Failed to fetch stock image');
        const stock = await response.json();
        usedStockIds.push(stock.id);

        updatedScenes[idx] = {
          ...updatedScenes[idx],
          imageUrl: stock.dataUrl,
          videoUrl: undefined,
          isLoading: false,
          isFailed: false,
          credit: stock.credit,
          stockId: stock.id,
          bgKind: 'islamic-stock'
        };

        saveCachedSceneImage(
          scene.sceneIndex,
          scene.sentenceText,
          stock.dataUrl,
          query,
          scene.timeRange
        ).catch(() => {});

        setSceneItems([...updatedScenes]);
      } catch (err: any) {
        console.warn(`[Islamic Stock Error Scene #${scene.sceneIndex} - Attempting fallback drawing]:`, err);
        
        // Fallback to drawing (فشله لا يترك الحالة «جارٍ التوليد» معلّقة)
        try {
          const fallbackStyle: IslamicStyle = (islamicStyle !== 'random' ? islamicStyle : 'mihrab') as IslamicStyle;
          const fallbackPalette = islamicPalette !== 'auto' ? Number(islamicPalette) : 0;
          const drawnUrl = await generateIslamicBackground({
             style: fallbackStyle,
             paletteId: fallbackPalette,
             showText: islamicShowText,
             text: scene.sentenceText
          });

          updatedScenes[idx] = {
            ...updatedScenes[idx],
            imageUrl: drawnUrl,
            videoUrl: undefined,
            isLoading: false,
            isFailed: false,
            credit: undefined, // No credit for drawn images
            stockId: undefined,
            bgKind: 'islamic-draw',
            bgStyle: fallbackStyle,
            bgPalette: fallbackPalette
          };
        } catch (drawErr) {
          console.warn('[Islamic fallback drawing failed]', drawErr);
          updatedScenes[idx] = { ...updatedScenes[idx], isLoading: false, isFailed: true };
        }

        setSceneItems([...updatedScenes]);
      }
    }

    setIsGeneratingIslamic(false);
    setSceneProgressInfo('');
    const islamicFailed = updatedScenes.filter((s) => s.isFailed).length;
    showToast(islamicFailed > 0
      ? (lang === 'ar' ? `🕌 اكتمل مع ${islamicFailed} مشهد تعذّر توليده` : `Done with ${islamicFailed} failed scene(s)`)
      : (lang === 'ar' ? '🕌 اكتمل توليد الصور الإسلامية بنجاح!' : 'Islamic images generated successfully!'));
  };

  const swapNatureScene = async (sceneIndex: number) => {
    const scene = sceneItems.find((s) => s.sceneIndex === sceneIndex);
    if (!scene) return;

    if (scene.bgKind === 'islamic-draw' || scene.bgKind === 'islamic-stock') {
      return handleRegenerateSingleIslamicScene(sceneIndex);
    }

    const query = detectNatureSearchQuery(scene.sentenceText);
    const excludeIds = sceneItems.map((s) => s.stockId).filter(Boolean) as string[];

    setSceneItems((prev) =>
      prev.map((s) => (s.sceneIndex === sceneIndex ? { ...s, isLoading: true } : s))
    );

    try {
      const stock = await fetchNatureStockImage(query, excludeIds);
      setSceneItems((prev) =>
        prev.map((s) =>
          s.sceneIndex === sceneIndex
            ? { ...s, imageUrl: stock.dataUrl, videoUrl: undefined, genSource: undefined, isLoading: false, isFailed: false, credit: stock.credit, stockId: stock.id, bgKind: 'nature' as const }
            : s
        )
      );
      saveCachedSceneImage(sceneIndex, scene.sentenceText, stock.dataUrl, scene.cinematicPrompt, scene.timeRange).catch(() => {});
      showToast(lang === 'ar' ? `✓ تم تبديل صورة المشهد #${sceneIndex}` : `Swapped scene #${sceneIndex} image`);
    } catch (err: any) {
      console.warn(`[Swap Image Error Scene #${sceneIndex}]:`, err);
      setSceneItems((prev) =>
        prev.map((s) => (s.sceneIndex === sceneIndex ? { ...s, isLoading: false } : s))
      );
      showToast(lang === 'ar' ? 'تعذّر جلب صور الطبيعة، استعمل الوضع اليدوي' : 'Failed to fetch nature photos, please use Manual mode');
    }
  };

  const handleToggleSfxMood = (mood: SfxMoodCategory) => {
    setDisabledSfxMoods((prev) => {
      const next = prev.includes(mood) ? prev.filter(m => m !== mood) : [...prev, mood];
      try {
        localStorage.setItem('hfd_sfx_disabled_moods', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // إيقاف معاينة الموسيقى/المؤثرات كي لا تتداخلا
  const stopMusicPreview = () => {
    if (currentMusicSourceRef.current) {
      try {
        currentMusicSourceRef.current.stop();
        currentMusicSourceRef.current.disconnect();
      } catch {}
      currentMusicSourceRef.current = null;
    }
    setPreviewingMusicStyle(null);
  };
  const stopSfxPreview = () => {
    if (currentSfxSourceRef.current) {
      try {
        currentSfxSourceRef.current.stop();
        currentSfxSourceRef.current.disconnect();
      } catch {}
      currentSfxSourceRef.current = null;
    }
  };

  const handlePreviewSfx = async (cue: SfxCue) => {
    stopMusicPreview();
    try {
      if (!previewAudioCtxRef.current) {
        const AudioCtxClass = (window as any).AudioContext || (window as any).webkitAudioContext;
        previewAudioCtxRef.current = new AudioCtxClass();
      }
      const ctx = previewAudioCtxRef.current!;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      if (currentSfxSourceRef.current) {
        try {
          currentSfxSourceRef.current.stop();
          currentSfxSourceRef.current.disconnect();
        } catch {}
        currentSfxSourceRef.current = null;
      }

      const buffer = sfxContextEngine.generateSfxAudioBuffer(cue.type, ctx, 24000, cue.candidateSoundIndex);
      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const gain = ctx.createGain();
      const baseVol = 0.5;
      gain.gain.value = Math.min(0.9, baseVol * sfxVolumeScale);

      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);

      currentSfxSourceRef.current = source;
      source.onended = () => {
        if (currentSfxSourceRef.current === source) {
          currentSfxSourceRef.current = null;
        }
      };
    } catch (err) {
      console.warn('SFX preview error:', err);
    }
  };

  const handlePreviewMoodCategory = async (mood: SfxMoodCategory, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    stopMusicPreview();
    try {
      if (!previewAudioCtxRef.current) {
        const AudioCtxClass = (window as any).AudioContext || (window as any).webkitAudioContext;
        previewAudioCtxRef.current = new AudioCtxClass();
      }
      const ctx = previewAudioCtxRef.current!;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      if (currentSfxSourceRef.current) {
        try {
          currentSfxSourceRef.current.stop();
          currentSfxSourceRef.current.disconnect();
        } catch {}
        currentSfxSourceRef.current = null;
      }

      const soundType = sfxContextEngine.MOOD_LIBRARY[mood]?.soundTypes?.[0] || 'whoosh';
      const buffer = sfxContextEngine.generateSfxAudioBuffer(soundType, ctx, 24000, 0);
      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const gain = ctx.createGain();
      const baseVol = 0.5;
      gain.gain.value = Math.min(0.9, baseVol * sfxVolumeScale);

      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);

      currentSfxSourceRef.current = source;
      source.onended = () => {
        if (currentSfxSourceRef.current === source) {
          currentSfxSourceRef.current = null;
        }
      };
    } catch (err) {
      console.warn('SFX mood preview error:', err);
    }
  };

  const handleCopyDiagnosticLogs = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(sceneImageService.getDiagnosticLogs(), null, 2));
      showToast(lang === 'ar' ? 'تم نسخ سجل التشخيص' : 'Log copied');
    } catch {
      showToast(lang === 'ar' ? 'تعذّر النسخ' : 'Copy failed');
    }
  };

  const handleToggleMusicPreview = async (
    style: 'auto' | 'story' | 'promo' | 'documentary' | 'sacred',
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    stopSfxPreview();

    let targetStyle: 'story' | 'promo' | 'documentary' | 'sacred' = style as any;
    if (style === 'auto') {
      targetStyle = androidVoiceEngine.detectAmbientMusicStyle(inputText || '');
      const styleNamesAr: Record<string, string> = {
        sacred: 'موسيقى روحانية هادئة',
        story: 'موسيقى سينمائية ودرامية',
        promo: 'موسيقى إعلانية حماسية',
        documentary: 'موسيقى وثائقية وتأملية'
      };
      showToast(
        lang === 'ar'
          ? `✨ تم اكتشاف النمط الذكي: ${styleNamesAr[targetStyle] || targetStyle}`
          : `✨ Detected smart style: ${targetStyle}`
      );
    }

    // If currently playing this style, stop it
    if (previewingMusicStyle === targetStyle) {
      if (currentMusicSourceRef.current) {
        try {
          currentMusicSourceRef.current.stop();
          currentMusicSourceRef.current.disconnect();
        } catch {}
        currentMusicSourceRef.current = null;
      }
      setPreviewingMusicStyle(null);
      return;
    }

    // Stop any previously playing music preview
    if (currentMusicSourceRef.current) {
      try {
        currentMusicSourceRef.current.stop();
        currentMusicSourceRef.current.disconnect();
      } catch {}
      currentMusicSourceRef.current = null;
      setPreviewingMusicStyle(null);
    }

    setLoadingMusicStyle(style);
    try {
      if (!previewAudioCtxRef.current) {
        const AudioCtxClass = (window as any).AudioContext || (window as any).webkitAudioContext;
        previewAudioCtxRef.current = new AudioCtxClass();
      }
      const ctx = previewAudioCtxRef.current!;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const buffer = await cloudAudioLibrary.fetchCloudAudioBuffer(targetStyle, 15, 24000);

      // Verify that another request or stop didn't intervene
      if (currentMusicSourceRef.current) {
        try {
          currentMusicSourceRef.current.stop();
          currentMusicSourceRef.current.disconnect();
        } catch {}
        currentMusicSourceRef.current = null;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const gain = ctx.createGain();
      gain.gain.value = 0.5; // 15 seconds preview at 0.5 volume

      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);

      currentMusicSourceRef.current = source;
      setPreviewingMusicStyle(targetStyle);
      setLoadingMusicStyle(null);

      source.onended = () => {
        if (currentMusicSourceRef.current === source) {
          currentMusicSourceRef.current = null;
          setPreviewingMusicStyle(null);
        }
      };
    } catch (err) {
      console.warn('Music preview failed:', err);
      setLoadingMusicStyle(null);
      setPreviewingMusicStyle(null);
      showToast(
        lang === 'ar'
          ? 'تعذر تحميل معاينة الموسيقى، تحقق من الاتصال'
          : 'Failed to load music preview, please check connection'
      );
    }
  };

  useEffect(() => {
    return () => {
      if (currentMusicSourceRef.current) {
        try { currentMusicSourceRef.current.stop(); } catch {}
      }
      if (currentSfxSourceRef.current) {
        try { currentSfxSourceRef.current.stop(); } catch {}
      }
    };
  }, []);

  useEffect(() => {
    if (!bgMusicEnabled && currentMusicSourceRef.current) {
      try {
        currentMusicSourceRef.current.stop();
        currentMusicSourceRef.current.disconnect();
      } catch {}
      currentMusicSourceRef.current = null;
      setPreviewingMusicStyle(null);
    }
  }, [bgMusicEnabled]);

  // Audio Effects Suite States (صدى الاستوديو، تضخيم الباس، نقاء الصوت، تحسين الفصاحة بالذكاء الاصطناعي)
  const [enableStudioReverb, setEnableStudioReverb] = useState<boolean>(false);
  const [enableBassBoost, setEnableBassBoost] = useState<boolean>(false);
  const [enableVocalClarity, setEnableVocalClarity] = useState<boolean>(false);
  const [enableEloquenceEnhancer, setEnableEloquenceEnhancer] = useState<boolean>(false);

  // Live Microphone Input Recording States (MediaRecorder API)
  const [isRecordingMic, setIsRecordingMic] = useState<boolean>(false);
  const [isTranscribingMic, setIsTranscribingMic] = useState<boolean>(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const speechRecognitionRef = useRef<any>(null);

  // =========================================================================
  // SECTION 3 STATES: المخرجات الذكية وإدارة الأخطاء
  // =========================================================================
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isExportingVideo, setIsExportingVideo] = useState<boolean>(false);
  useAwake(isGenerating || isGeneratingScenes || isGeneratingIslamic || isTranslating || isMultiPlatformTranscribing || isOcrProcessing || isFileImporting || isTranscribingMic || isExportingVideo);
  const [showVideoSubtitles, setShowVideoSubtitles] = useState<boolean>(true);
  const [subLangs, setSubLangs] = useState<SubLang[]>(loadSubLangs);
  const [audioExp, setAudioExp] = useState<{ pct: number; t0: number; kind: string } | null>(null);
  const [, setAudioTick] = useState(0);
  const [intro, setIntro] = useState<IntroPref>(loadIntro);
  const [outro, setOutro] = useState<OutroPref>(loadOutro);
  const [hook, setHook] = useState<HookPref>(loadHook);
  // نص جديد: تصفير كل ما يخص النص القديم (الهوك يُملأ باقتباس محلي من الجديد؛ المقدمة/الختام فارغان = تلقائي؛ نص الصور يُمسح)
  useEffect(() => onTextReset((txt: string) => {
    setHook((h: HookPref) => { const n = { ...h, title: h.on && h.mode === 'quote' ? (localQuotes(txt, 1, 14, h.voice && h.place === 'pre')[0] || '') : '' }; saveHook(n); return n; });
    setIntro((i: IntroPref) => { const n = { ...i, title: '' }; saveIntro(n); return n; });
    setOutro((o: OutroPref) => { const n = { ...o, title: '' }; saveOutro(n); return n; });
    setSceneItems((prev: SceneItem[]) => prev.map((s: SceneItem) => (s.overlay ? { ...s, overlay: undefined } : s)));
  }), []);
  const [subStyleId, setSubStyleId] = useState<string>(() => getSubStyle().id);
  const [aspectSel, setAspectSel] = useState<string>(() => getAspectId());
  // مقاس كل صورة مولَّدة (ختم عام): يُسجَّل مقاس الفيديو لحظة وصول الصورة، ويُقارَن عند تغيير المقاس
  const aspStamps = useRef<Record<string, [string, string]>>((() => { try { return JSON.parse(localStorage.getItem('hfd_img_asp') || '{}'); } catch { return {}; } })());
  const aspStop = useRef(false);
  const [aspRev, setAspRev] = useState(0);
  const [aspBusy, setAspBusy] = useState('');
  const aspElig = (s: SceneItem) => !!s.imageUrl && !s.isLoading && !s.isCustom && !s.videoUrl && !s.stockId && !s.bgKind && (!s.genSource || s.genSource === 'flux');
  useEffect(() => {
    let ch = false;
    const m = aspStamps.current;
    for (const s of sceneItems) {
      if (!aspElig(s)) continue;
      const sig = s.imageUrl.length + ':' + s.imageUrl.slice(-24);
      if (!m[s.id] || m[s.id][0] !== sig) { m[s.id] = [sig, aspectSel]; ch = true; }
    }
    if (ch) {
      const ks = Object.keys(m);
      if (ks.length > 400) ks.slice(0, ks.length - 400).forEach((k) => { delete m[k]; });
      try { localStorage.setItem('hfd_img_asp', JSON.stringify(m)); } catch {}
      setAspRev((v: number) => v + 1);
    }
  }, [sceneItems, aspectSel]);
  const [loudSel, setLoudSel] = useState<boolean>(() => getLoudOn());
  useEffect(() => { installTextDir(); }, []);
  useEffect(() => { setUiDir(lang === 'ar' ? 'rtl' : 'ltr'); }, [lang]);
  const [showImgText, setShowImgText] = useState<boolean>(false);
  useEffect(() => {
    if (!audioExp) return;
    const id = window.setInterval(() => setAudioTick((t: number) => t + 1), 500);
    return () => window.clearInterval(id);
  }, [!!audioExp]);
  const [subtitleSize, setSubtitleSize] = useState<'normal' | 'large' | 'xl'>(() => {
    try { const v = localStorage.getItem('hfd_sub_size'); return v === 'normal' || v === 'large' || v === 'xl' ? v : 'large'; } catch { return 'large'; }
  });
  const [showWaveform, setShowWaveform] = useState<boolean>(() => { try { return localStorage.getItem('hfd_show_wave') !== '0'; } catch { return true; } });
  const [showTimer, setShowTimer] = useState<boolean>(() => { try { return localStorage.getItem('hfd_show_timer') !== '0'; } catch { return true; } });
  const [motionMode, setMotionMode] = useState<MotionMode>(() => getMotion());
  useEffect(() => subscribeMotion(setMotionMode), []);
  const [showVideoPreviewModal, setShowVideoPreviewModal] = useState<boolean>(false);
  const [videoProgress, setVideoProgress] = useState<number>(0);
  const [exportElapsedSec, setExportElapsedSec] = useState<number>(0);
  const exportTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const videoExportAbortControllerRef = useRef<AbortController | null>(null);
  const [currentStepName, setCurrentStepName] = useState<string>('');
  const [currentStepNum, setCurrentStepNum] = useState<number>(1);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [voiceEngine, setVoiceEngineState] = useState<VoiceEngineMode>(readVoiceEngine);
  const setVoiceEngine = (v: VoiceEngineMode) => { setVoiceEngineState(v); saveVoiceEngine(v); };
  const genRef = useRef<{ id: number; ctl: AbortController | null }>({ id: 0, ctl: null });
  const engineOverrideRef = useRef<VoiceEngineMode | null>(null);
  const [edgePick, setEdgePickState] = useState<EdgePick | null>(readEdgePick);
  // عناوين المتكلمين تُحذف من الترجمة والتصدير فقط عند تفعيل «حوار متعدد المتكلمين»
  useEffect(() => { syncActiveSpeakers(inputText); }, [inputText]);
  const setEdgePick = (p: EdgePick | null) => { setEdgePickState(p); saveEdgePick(p); };
  const [ttsServer, setTtsServerState] = useState<string>(readTtsServer);
  const setTtsServer = (s: string) => { saveTtsServer(s); setTtsServerState(s); setEdgePickState(readEdgePick()); };
  const [voiceResult, setVoiceResult] = useState<GeneratedVoiceResult | null>(null);

  // Load saved audio result on startup
  useEffect(() => {
    let isMounted = true;
    loadAudioResult().then((loaded) => {
      if (isMounted && loaded && loaded.audioBlobUrl) {
        setVoiceResult(loaded);
        showToast(lang === 'ar' ? 'تمت استعادة آخر ملف صوتي ✓' : 'Last audio result restored ✓');
      }
    });
    return () => { isMounted = false; };
  }, []);

  // Debounced save audio result when voiceResult changes
  useEffect(() => {
    if (!voiceResult || !voiceResult.audioBlobUrl) return;
    const timer = setTimeout(() => {
      saveAudioResult(voiceResult);
    }, 1500);
    const onVis = () => { if (document.visibilityState === 'hidden') { clearTimeout(timer); saveAudioResult(voiceResult); } };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onVis); };
  }, [voiceResult]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 5000);
  };
  const autosaveCtxRef = useRef({ lang, showToast });
  autosaveCtxRef.current = { lang, showToast };

  // =========================================================================
  // SILENT AUTO-SAVE & RESTORATION (كل 30 ثانية محلياً)
  // =========================================================================
  // 1. Restore on first mount
  useEffect(() => {
    try {
      const savedRaw = localStorage.getItem('hfd_autosave_state');
      if (savedRaw) {
        const saved = JSON.parse(savedRaw);
        if (saved.inputText && typeof saved.inputText === 'string' && saved.inputText.trim()) {
          setInputText(saved.inputText);
        }
        if (saved.selectedDialect) setSelectedDialect(saved.selectedDialect);
        if (typeof saved.speed === 'number') setSpeed(saved.speed);
        if (typeof saved.enthusiasm === 'number') setEnthusiasm(saved.enthusiasm);
        if (typeof saved.voiceDepth === 'number') setVoiceDepth(saved.voiceDepth);
        if (typeof saved.bgMusicEnabled === 'boolean') setBgMusicEnabled(saved.bgMusicEnabled);
        if (saved.bgMusic) setBgMusic(saved.bgMusic);
        if (typeof saved.enableStudioReverb === 'boolean') setEnableStudioReverb(saved.enableStudioReverb);
        if (typeof saved.enableBassBoost === 'boolean') setEnableBassBoost(saved.enableBassBoost);
        if (typeof saved.enableVocalClarity === 'boolean') setEnableVocalClarity(saved.enableVocalClarity);
        if (typeof saved.enableEloquenceEnhancer === 'boolean') setEnableEloquenceEnhancer(saved.enableEloquenceEnhancer);
        if (Array.isArray(saved.sceneItems) && saved.sceneItems.length > 0) {
          setSceneItems(restoreStockVideos(saved.sceneItems.map((s: any) => ({ ...s, isLoading: false }))));
          restoreLocalVideos(saved.sceneItems, setSceneItems as any).then((n) => { if (n) showToast(lang === 'ar' ? `استُعيد ${n} فيديو من ذاكرة الجهاز` : `${n} video(s) restored from device`); }).catch(() => {});
          saved.sceneItems.forEach((sc: any) => {
            if (sc && !sc.imageUrl && sc.sentenceText) {
              getCachedSceneImage(sc.sceneIndex, sc.sentenceText).then((img) => {
                if (img) setSceneItems((prev) => prev.map((x) => (x.id === sc.id && !x.imageUrl ? { ...x, imageUrl: img, isFailed: false } : x)));
              }).catch(() => {});
            }
          });
        }
      }
    } catch (e) {
      console.warn('Auto-save restore warning:', e);
    }
  }, []);

  useEffect(() => {
    if (confirmIncompleteClear) {
      const timer = setTimeout(() => {
        setConfirmIncompleteClear(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [confirmIncompleteClear]);

  const savedImageKeysRef = useRef<Set<string>>(new Set());
  const hadDataRef = useRef(false);

  // استعادة حالة الواجهة بعد إعادة التحميل (نوع الصوت، ملف الترجمة المستورد، المشهد النشط، خيارات الستوري الإسلامي، وضع الترجمة)
  const uiReadyRef = useRef(false);
  useEffect(() => {
    try {
      const u: any = readUiState();
      const okNum = (x: any) => typeof x === 'number' && isFinite(x);
      if (['auto', 'man', 'woman', 'child', 'cartoon'].includes(u.persona)) setSelectedVoicePersona(u.persona);
      if (u.translateMode === 'full_literal' || u.translateMode === 'instant') setTranslateMode(u.translateMode);
      if (typeof u.islamicStyle === 'string') setIslamicStyle(u.islamicStyle as any);
      if (okNum(u.islamicPalette) || u.islamicPalette === 'auto') setIslamicPalette(u.islamicPalette);
      if (typeof u.islamicShowText === 'boolean') setIslamicShowText(u.islamicShowText);
      if (u.importSrt && Array.isArray(u.importSrt.chunks) && typeof u.importSrt.lang === 'string') setImportSrt(u.importSrt);
      if (u.importData && Array.isArray(u.importData.orig) && u.importData.byLang && typeof u.importData.byLang === 'object') setImportData(u.importData);
      if (okNum(u.activeScene) && u.activeScene > 0) {
        let n = 0;
        try { n = (JSON.parse(localStorage.getItem('hfd_autosave_state') || '{}').sceneItems || []).length; } catch {}
        if (n > 0) setActiveSceneIndex(Math.min(u.activeScene, n - 1));
      }
    } catch (e) { console.warn('UI state restore notice:', e); }
    setTimeout(() => { uiReadyRef.current = true; }, 0);
  }, []);

  // حفظ حالة الواجهة (يتأخر ثانيتين، ويُحفظ فوراً عند إخفاء التطبيق)
  useEffect(() => {
    if (!uiReadyRef.current) return;
    const save = () => writeUiState({
      persona: selectedVoicePersona, translateMode, islamicStyle, islamicPalette, islamicShowText,
      importSrt, importData, activeScene: activeSceneIndex
    }, !!inputText.trim() || sceneItems.length > 0);
    const timer = setTimeout(save, 2000);
    const onHide = () => { clearTimeout(timer); save(); };
    const onVis = () => { if (document.visibilityState === 'hidden') onHide(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', onHide);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', onHide); };
  }, [selectedVoicePersona, translateMode, islamicStyle, islamicPalette, islamicShowText, importSrt, importData, activeSceneIndex, inputText, sceneItems.length]);

  // 2. Debounced auto-save (at least 2s debounce, only when data actually changes)
  useEffect(() => {
    if (!inputText.trim() && sceneItems.length === 0) {
      if (hadDataRef.current) { try { localStorage.removeItem('hfd_autosave_state'); } catch {} }
      return;
    }
    hadDataRef.current = true;
    const doSave = () => {
      try {
        const payload = {
          inputText,
          selectedDialect,
          speed,
          enthusiasm,
          voiceDepth,
          bgMusicEnabled,
          bgMusic,
          enableStudioReverb,
          enableBassBoost,
          enableVocalClarity,
          enableEloquenceEnhancer,
          sceneItems: slimScenesForStorage(sceneItems).map(({ diagnosticLogs, videoUrl, isLoading, retryCount, ...rest }: any) => rest),
          savedAt: Date.now()
        };
        let lsOk = true;
        try { localStorage.setItem('hfd_autosave_state', JSON.stringify(payload)); } catch (e) { lsOk = false; console.warn('autosave localStorage notice:', e); }
        sceneItems.forEach((s) => {
          if (s.imageUrl && s.imageUrl.startsWith('data:') && s.sentenceText) {
            const k = `${s.sceneIndex}_${s.imageUrl.length}_${s.sentenceText.length}`;
            if (!savedImageKeysRef.current.has(k)) {
              savedImageKeysRef.current.add(k);
              saveCachedSceneImage(s.sceneIndex, s.sentenceText, s.imageUrl, s.cinematicPrompt, s.timeRange).catch(() => {});
            }
          }
        });
        if (!lsOk) {
          if (!autosaveFailedRef.current) {
            autosaveFailedRef.current = true;
            setAutosaveFailed(true);
            const ctx = autosaveCtxRef.current;
            ctx.showToast(ctx.lang === 'ar' ? '⚠️ تعذّر الحفظ التلقائي (التخزين ممتلئ أو غير متاح). صدّر نسخة JSON الآن حتى لا يضيع عملك.' : ctx.lang === 'fr' ? '⚠️ Échec de la sauvegarde automatique (stockage plein ou indisponible). Exportez dès maintenant une copie JSON pour ne pas perdre votre travail.' : '⚠️ Auto-save failed (storage full or unavailable). Export a JSON backup now.');
          }
        } else if (autosaveFailedRef.current) { autosaveFailedRef.current = false; setAutosaveFailed(false); }
        if (lsOk) {
          setShowAutoSavedBadge(true);
          setTimeout(() => setShowAutoSavedBadge(false), 2000);
        }
      } catch (e) {
        console.warn('Debounced auto-save notice:', e);
      }
    };
    const timer = setTimeout(doSave, 4000);
    const onHide = () => { clearTimeout(timer); doSave(); };
    const onVis = () => { if (document.visibilityState === 'hidden') onHide(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', onHide);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', onHide); };
  }, [inputText, selectedDialect, speed, enthusiasm, voiceDepth, bgMusicEnabled, bgMusic, enableStudioReverb, enableBassBoost, enableVocalClarity, enableEloquenceEnhancer, sceneItems]);

  // =========================================================================
  // STORYBOARD SCENE TIMING AUTO-SYNC & SAFETY INTEGRITY VERIFICATION
  // Auto-recalculates scenes count and timings on:
  // 1) Voice generation completion (voiceResult.duration)
  // 2) Speech speed change (speed)
  // 3) Audio/SRT file upload
  // 4) Text modification (inputText)
  // Enforces Safety Check: Every scene 15s, last scene ends at exact audio duration.
  // =========================================================================
  useEffect(() => {
    if (sceneItems.length === 0 || isGeneratingScenes || isGeneratingIslamic || sceneItems.some(s => s.isLoading)) return;

    const targetDuration = resolveEffectiveDuration(
      voiceResult?.duration,
      voiceResult?.srtContent,
      inputText,
      speed,
      calibratedWordsPerSec
    );

    const targetCount = calculateSceneCount(targetDuration);
    const lastScene = sceneItems[sceneItems.length - 1];
    const durationMismatch = voiceResult?.duration && voiceResult.duration > 1
      ? Math.abs(lastScene.endSec - voiceResult.duration) > 1
      : Math.abs(lastScene.endSec - targetDuration) > 1;

    // v98: ألبوم Flux له مشاهد أطول عمداً؛ لا نعيد تقسيمه، فقط نعدّل توقيته نسبياً عند اختلاف مدة الصوت
    if (sceneItems[0]?.manual || sceneItems.some((s) => s.genSource === 'flux')) {
      if (durationMismatch && lastScene.endSec > 0) {
        const goal = voiceResult?.duration && voiceResult.duration > 1 ? voiceResult.duration : targetDuration;
        const k = goal / lastScene.endSec;
        setSceneItems(sceneItems.map((s, i, arr) => {
          const st = Math.round((s.startSec ?? 0) * k);
          const en = i === arr.length - 1 ? Math.round(goal) : Math.round((s.endSec ?? 0) * k);
          return { ...s, startSec: st, endSec: en, timeRange: formatTimestampRange(st, en) };
        }));
      }
      return;
    }

    if (sceneItems.length !== targetCount || durationMismatch) {
      if (durationMismatch) {
        console.warn(`[Storyboard Safety Check Warning]: Scene timing mismatch detected! Last scene endSec: ${lastScene.endSec}s, Target duration: ${targetDuration}s (diff: ${Math.abs(lastScene.endSec - targetDuration).toFixed(1)}s > 1s). Auto-correcting...`);
      }
      const updated = synchronizeScenesTiming(sceneItems, targetDuration, (idx, startSec, endSec, timeRange) => ({
        id: `nano_scene_auto_${Date.now()}_${idx}`,
        sentenceText: `مشهد ${idx} (${timeRange})`,
        imageUrl: '',
        sceneIndex: idx,
        timeRange,
        startSec,
        endSec,
        cinematicPrompt: '',
        visualTheme: `Scene ${idx} (${timeRange})`,
        isLoading: false,
        isFailed: false,
        retryCount: 0
      }));
      
      // حماية: لا نحذف مشاهد فيها صور بناءً على تقدير نصّي للمدة (يتغيّر مع كل تعديل للنص/السرعة)؛ الحذف فقط عند مدة صوت/SRT حقيقية ومع تنبيه
      const dropped = sceneItems.slice(updated.length);
      const realDur = (voiceResult?.duration || 0) > 1 || !!voiceResult?.srtContent?.includes('-->');
      if (dropped.some((s) => s.imageUrl) && !realDur) return;
      if (dropped.length) showToast(lang === 'ar' ? (dropped.length === 1 ? 'قُصّرت المشاهد: حُذف مشهد واحد زائد عن مدة الصوت' : dropped.length === 2 ? 'قُصّرت المشاهد: حُذف مشهدان زائدان عن مدة الصوت' : dropped.length <= 10 ? `قُصّرت المشاهد: حُذفت ${dropped.length} مشاهد زائدة عن مدة الصوت` : `قُصّرت المشاهد: حُذف ${dropped.length} مشهداً زائداً عن مدة الصوت`) : `Scenes trimmed: ${dropped.length} extra scene(s) removed`);

      // Preserve existing valid images
      const preserved = updated.map(up => {
        const existing = sceneItems.find(ex => ex.sceneIndex === up.sceneIndex);
        if (existing && existing.imageUrl && !existing.isFailed) {
          return { ...up, imageUrl: existing.imageUrl, cinematicPrompt: existing.cinematicPrompt };
        }
        return up;
      });

      setSceneItems(preserved);
      setActiveSceneIndex((prev) => Math.min(prev, Math.max(0, updated.length - 1)));
    }
  }, [voiceResult?.duration, voiceResult?.srtContent, speed, inputText, calibratedWordsPerSec]);

  // Immediate LocalStorage protection before any file or image import action
  const saveCurrentStateToLocalStorage = () => {
    try {
      if (inputText && inputText.trim()) {
        const payload = {
          inputText,
          selectedDialect,
          speed,
          enthusiasm,
          voiceDepth,
          bgMusicEnabled,
          bgMusic,
          enableStudioReverb,
          enableBassBoost,
          enableVocalClarity,
          enableEloquenceEnhancer,
          sceneItems: slimScenesForStorage(sceneItems),
          savedAt: Date.now()
        };
        const json = JSON.stringify(payload);
        localStorage.setItem('hfd_autosave_state', json);
        try { localStorage.setItem('hfd_backup_before_import', json); }
        catch { showToast('⚠️ تعذّر حفظ نسخة احتياطية قبل الاستيراد (مساحة التخزين ممتلئة)'); }
        setShowAutoSavedBadge(true);
        setTimeout(() => setShowAutoSavedBadge(false), 2000);
      }
    } catch (err) {
      console.warn('Backup save before import error:', err);
    }
  };

  // Live Microphone Input: Speech-to-Text Recording Handler
  const toggleMicRecording = async () => {
    if (isRecordingMic) {
      // Stop recording
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch (stopErr) {
        console.warn('MediaRecorder stop notice:', stopErr);
      }
      if (speechRecognitionRef.current) {
        try { speechRecognitionRef.current.stop(); } catch {}
      }
      setIsRecordingMic(false);
      return;
    }

    // Start recording
    try {
      if (typeof window === 'undefined' || !navigator?.mediaDevices?.getUserMedia) {
        showToast(
          lang === 'ar'
            ? 'الميكروفون غير مدعوم في هذا المتصفح - يمكنك لصق أو كتابة النص يدوياً 📝'
            : lang === 'fr'
            ? 'Microphone non pris en charge dans ce navigateur - vous pouvez coller le texte 📝'
            : 'Microphone not supported in this browser - you can paste text directly 📝'
        );
        return;
      }

      // Check permission query if supported by browser
      if (navigator.permissions && (navigator.permissions as any).query) {
        try {
          const micPerm = await (navigator.permissions as any).query({ name: 'microphone' as any });
          if (micPerm && micPerm.state === 'denied') {
            showToast(
              lang === 'ar'
                ? 'إذن الميكروفون محظور في المتصفح. يمكنك لصق النص يدوياً في الصندوق 📝'
                : lang === 'fr'
                ? 'Permission microphone refusée. Vous pouvez coller le texte directement 📝'
                : 'Microphone permission denied. You can paste text directly 📝'
            );
            return;
          }
        } catch {
          // Permissions query not supported or failed - proceed safely
        }
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (userMediaErr: any) {
        console.warn('Microphone permission / getUserMedia notice:', userMediaErr?.name, userMediaErr?.message);
        setIsRecordingMic(false);
        showToast(
          lang === 'ar'
            ? 'صلاحية الميكروفون غير مفعلة في هذا المتصفح/الإطار - يرجى كتابة أو لصق النص مباشرة 📝'
            : lang === 'fr'
            ? 'Accès micro non autorisé dans ce contexte - vous pouvez saisir ou coller le texte 📝'
            : 'Microphone access is not allowed in this context - please paste or enter text directly 📝'
        );
        return;
      }

      audioChunksRef.current = [];

      let mimeType = 'audio/webm';
      if (typeof MediaRecorder !== 'undefined') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        }
      }

      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, { mimeType });
      } catch (recErr) {
        // لا يبقى الميكروفون مفتوحاً إن تعذّر إنشاء المسجّل
        try { stream.getTracks().forEach((tr) => tr.stop()); } catch {}
        setIsRecordingMic(false);
        showToast(lang === 'ar' ? 'تعذّر بدء التسجيل في هذا المتصفح' : 'Recording is not available');
        return;
      }
      mediaRecorderRef.current = recorder;

      let recognizedSpeechBuffer = '';

      // Optional browser native SpeechRecognition for immediate text capture
      const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognitionClass) {
        try {
          const recognition = new SpeechRecognitionClass();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = lang === 'ar' ? 'ar-SA' : lang === 'fr' ? 'fr-FR' : 'en-US';
          recognition.onresult = (event: any) => {
            let current = '';
            for (let i = 0; i < event.results.length; i++) {
              current += event.results[i][0].transcript + ' ';
            }
            if (current.trim()) {
              recognizedSpeechBuffer = current.trim();
            }
          };
          recognition.onerror = (e: any) => {
            console.warn('SpeechRecognition notice:', e?.error);
          };
          recognition.start();
          speechRecognitionRef.current = recognition;
        } catch (speechErr) {
          console.warn('Speech recognition init notice:', speechErr);
        }
      }

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        // Stop audio tracks
        try {
          stream.getTracks().forEach(track => track.stop());
        } catch {}

        setIsTranscribingMic(true);
        showToast(t.micTranscribing);

        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
          let finalTranscription = '';

          // 1. Primary AI model speech transcription
          if (audioBlob.size > 200) {
            try {
              finalTranscription = await androidVoiceEngine.transcribeAudioBlob(audioBlob);
            } catch (aiErr) {
              console.warn('AI audio transcription notice:', aiErr);
            }
          }

          // 2. Fallback to Web Speech recognition buffer if AI transcription was empty
          if (!finalTranscription && recognizedSpeechBuffer.trim()) {
            finalTranscription = recognizedSpeechBuffer.trim();
          }

          if (finalTranscription && finalTranscription.trim()) {
            const cleanText = finalTranscription.trim();
            setInputText(prev => prev.trim() ? `${prev.trim()}\n${cleanText}` : cleanText);
            saveCurrentStateToLocalStorage();
            showToast(t.toastMicSuccess);
            confetti({ particleCount: 35, spread: 60, origin: { y: 0.3 } });
          } else {
            showToast(t.toastMicError);
          }
        } catch (err) {
          console.warn('Mic recording processing notice:', err);
          showToast(t.toastMicError);
        } finally {
          setIsTranscribingMic(false);
        }
      };

      recorder.start(250);
      setIsRecordingMic(true);
      showToast(t.toastMicStart);
    } catch (err: any) {
      console.warn('Microphone start notice:', err?.message || err);
      showToast(t.toastMicError);
      setIsRecordingMic(false);
    }
  };

  // 1. Text Utilities: Paste, Copy, Clear
  const handlePaste = async () => {
    // Permission request check
    if (navigator.permissions && (navigator.permissions as any).query) {
      try {
        const perm = await (navigator.permissions as any).query({ name: 'clipboard-read' as any });
        if (perm && perm.state === 'denied') {
          if (textAreaRef.current) {
            textAreaRef.current.focus();
            textAreaRef.current.select();
          }
          showToast(lang === 'ar' ? 'تم تفعيل الحقل - يمكنك اللصق بنقرة واحدة من لوحة المفاتيح 📱' : 'Field focused - paste from keyboard');
          return;
        }
      } catch {}
    }

    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setInputText(text.trim());
          showToast(t.toastPasted);
          return;
        }
      }
      throw new Error('Clipboard empty or blocked');
    } catch {
      if (textAreaRef.current) {
        textAreaRef.current.focus();
        textAreaRef.current.select();
      }
      showToast(lang === 'ar' ? 'تم تفعيل الحقل - يمكنك اللصق بنقرة واحدة من لوحة المفاتيح 📱' : 'Field focused - paste from keyboard');
    }
  };

  const handleCopy = async () => {
    if (!inputText.trim()) {
      showToast(t.toastEmptyClipboard);
      return;
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(inputText);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = inputText;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedSuccess(true);
      showToast(t.toastCopied);
      setTimeout(() => setCopiedSuccess(false), 2000);
    } catch {
      setCopiedSuccess(true);
      showToast(t.toastCopied);
      setTimeout(() => setCopiedSuccess(false), 2000);
    }
  };

  const handleClear = async () => {
    if (inputText.trim() || sceneItems.length > 0 || voiceResult) {
      if (!(await askConfirm(lang === 'ar' ? 'سيتم مسح النص والمشاهد والصوت. متابعة؟ (تُحفظ نسخة احتياطية للنص)' : 'Effacer texte, scènes et audio ? (sauvegarde du texte conservée)'))) return;
      try { await import('./services/textBackupStore').then((m) => m.saveText(inputText, 'auto', lang === 'ar' ? 'قبل المسح' : 'Avant effacement')); } catch {}
      try { if (sceneItems.some((s) => s.imageUrl)) await handleSaveSnapshot((lang === 'ar' ? 'قبل المسح ' : 'Avant effacement ') + new Date().toLocaleTimeString()); } catch {}
    }
    setInputText('');
    setSceneItems([]);
    setActiveSceneIndex(0);
    if (voiceResult) {
      releaseUrls([voiceResult.audioBlobUrl, voiceResult.mp3BlobUrl]);
    }
    setVoiceResult(null);
    clearAudioResult();
    if (lsDrop('hfd_autosave_state')) showToast(t.toastCleared);
    else showToast(lang === 'ar' ? '⚠️ مُسحت الشاشة لكن تعذّر حذف الحفظ التلقائي من ذاكرة الجهاز، وقد يعود المحتوى عند إعادة فتح التطبيق.' : lang === 'fr' ? '⚠️ L’écran a été effacé, mais la sauvegarde automatique n’a pas pu être supprimée de la mémoire de l’appareil ; le contenu peut réapparaître à la réouverture de l’application.' : '⚠️ Screen cleared, but the auto-save could not be deleted from device storage; content may come back when you reopen the app.');
  };

  // 2. Full Literal Translation Handler (ترجمة كاملة حرفية بدون أي اختصار)
  const handleFullLiteralTranslate = async (targetLang: 'ar_standard' | 'ar_morocco' | 'ar_egypt' | 'ar_saudi' | 'fr' | 'en' | 'nl_be') => {
    if (!inputText.trim()) {
      showToast(t.toastEmptyClipboard);
      return;
    }
    import('./services/textBackupStore').then((m) => m.saveText(inputText, 'auto', lang === 'ar' ? 'النص الأصلي قبل الترجمة' : 'Original before translation')).catch(() => {});
    setIsTranslating(true);
    setTranslateProgressMsg(lang === 'ar' ? 'بدء الترجمة الحرفية الكاملة السريعة (12,000 حرف/دفعة)...' : 'Starting high-speed full literal translation...');
    showToast(lang === 'ar' ? '📜 جاري الترجمة الحرفية الكاملة وفائقة السرعة...' : 'High-speed full literal translation in progress...');

    // Screen WakeLock to prevent mobile screen sleep during translation
    let wakeLockSentinel: any = null;
    try {
      if (typeof navigator !== 'undefined' && 'wakeLock' in navigator && (navigator as any).wakeLock?.request) {
        wakeLockSentinel = await (navigator as any).wakeLock.request('screen');
      }
    } catch {
      // Screen WakeLock not supported or denied, non-fatal
    }

    try {
      const result = await androidVoiceEngine.translateFullLiteralText({
        text: inputText,
        targetLanguage: targetLang,
        onProgress: (msg) => setTranslateProgressMsg(msg)
      });

      if (result && result.translatedText) {
        setInputText(result.translatedText);
        setLiteralTranslateResult(result);

        // Immediate LocalStorage backup update
        try {
          const currentAutosave = localStorage.getItem('hfd_autosave_state');
          const parsed = currentAutosave ? JSON.parse(currentAutosave) : {};
          parsed.inputText = result.translatedText;
          parsed.savedAt = Date.now();
          localStorage.setItem('hfd_autosave_state', JSON.stringify(parsed));
        } catch (storageErr) {
          console.warn('Immediate translation autosave cache error:', storageErr);
        }

        if (targetLang === 'fr') setSelectedDialect('fr');
        else if (targetLang === 'ar_morocco') setSelectedDialect('ar_morocco');
        else if (targetLang === 'ar_egypt') setSelectedDialect('ar_egypt');
        else if (targetLang === 'ar_saudi') setSelectedDialect('ar_saudi');
        else if (targetLang === 'ar_standard') setSelectedDialect('ar_standard');

        if (result.isPotentiallyIncomplete) {
          showToast(result.warningMessage || (lang === 'ar' ? '⚠️ تنبيه: قد تكون الترجمة غير مكتملة' : '⚠️ Warning: Translation may be incomplete'));
        } else {
          showToast(lang === 'ar' ? `✓ تمت الترجمة الكاملة بنجاح (${result.translatedCharCount} حرفاً)` : `✓ Full translation completed (${result.translatedCharCount} chars)`);
          confetti({ particleCount: 40, spread: 60, origin: { y: 0.4 } });
        }
      }
    } catch (err: any) {
      alert(err?.message || 'Translation error');
    } finally {
      if (wakeLockSentinel) {
        try {
          await wakeLockSentinel.release();
        } catch {}
      }
      setIsTranslating(false);
      setTranslateProgressMsg('');
    }
  };

  // 2. Instant Translation Handler (الترجمة الفورية للمدخلات)
  const handleInstantTranslate = async (targetLang: 'ar_standard' | 'ar_morocco' | 'ar_egypt' | 'ar_saudi' | 'fr' | 'en' | 'nl_be') => {
    if (!inputText.trim()) {
      showToast(t.toastEmptyClipboard);
      return;
    }
    import('./services/textBackupStore').then((m) => m.saveText(inputText, 'auto', lang === 'ar' ? 'النص الأصلي قبل الترجمة' : 'Original before translation')).catch(() => {});
    setIsTranslating(true);
    setShowTranslateOptions(false);
    showToast(t.toastTranslating);

    try {
      const translated = await androidVoiceEngine.translateText(inputText, targetLang);
      if (translated) {
        setInputText(translated);
        if (targetLang === 'fr') setSelectedDialect('fr');
        else if (targetLang === 'ar_morocco') setSelectedDialect('ar_morocco');
        else if (targetLang === 'ar_egypt') setSelectedDialect('ar_egypt');
        else if (targetLang === 'ar_saudi') setSelectedDialect('ar_saudi');
        else if (targetLang === 'ar_standard') setSelectedDialect('ar_standard');
        
        showToast(t.toastTranslated);
        confetti({ particleCount: 35, spread: 55, origin: { y: 0.4 } });
      }
    } catch (err: any) {
      alert(err?.message || 'Translation error');
    } finally {
      setIsTranslating(false);
    }
  };

  // 2.5 Multi-Platform URL Audio & Transcript Extractor with Progressive Text Injection
  const handleTranscribeMultiPlatform = async (url: string, targetLang: string = 'auto', autoSrt: boolean = false) => {
    setIsMultiPlatformTranscribing(true);
    setMultiPlatformStatusMsg('');
    showToast(t.toastYoutubeStart);
    try {
      const result = await multiPlatformAudioService.transcribePlatformUrl(
        url,
        (status) => setMultiPlatformStatusMsg(status),
        (_chunkText, cumulativeText, currentIdx, totalChunks) => {
          if (targetLang !== 'auto') {
            setMultiPlatformStatusMsg(lang === 'ar' ? `جاري استخراج النص الأصلي: ${currentIdx}/${totalChunks}...` : `Extracting original text: ${currentIdx}/${totalChunks}...`);
            return;
          }
          // 3. Progressive Real-time Text Injection directly into the main text editor
          const cleanCumulative = stripTimestamps(cumulativeText);
          setInputText(cleanCumulative);
          setMultiPlatformStatusMsg(
            lang === 'ar'
              ? `جاري الحقن اللحظي: تم استخراج ${currentIdx} من ${totalChunks} أجزاء (${cleanCumulative.trim().split(/\s+/).length} كلمة)...`
              : `Progressive Injection: ${currentIdx}/${totalChunks} chunks (${cleanCumulative.trim().split(/\s+/).length} words)...`
          );
        },
        targetLang === 'auto' ? 'ar' : targetLang
      );
      if (result && result.transcript) {
        const cleanedTranscript = cleanUniversalTranscript(result.transcript);
        let finalCleaned = stripTimestamps(cleanedTranscript);
        let srtChunks: TimedChunk[] = (result.chunks || []).map((c) => ({ startTime: c.startTime, endTime: c.endTime, text: c.text }));
        if (targetLang !== 'auto') {
          const langName = LANG_NAME_AR[targetLang] || targetLang;
          if (looksLike(finalCleaned, targetLang)) {
            showToast(lang === 'ar' ? `النص بـ${langName} أصلاً، لم تلزم ترجمة` : 'Text is already in the target language');
          } else {
            const original = finalCleaned;
            import('./services/textBackupStore').then((m) => m.saveText(original, 'auto', lang === 'ar' ? 'النص الأصلي قبل الترجمة' : 'Original before translation')).catch(() => {});
            if (srtChunks.length > 0) {
              const tr = await translateSegments(srtChunks.map((c) => c.text), targetLang as any, (done, total, partial) => {
                setInputText(stripTimestamps(partial.join('\n\n')));
                setMultiPlatformStatusMsg(lang === 'ar' ? `جارٍ الترجمة إلى ${langName}: ${done}/${total}...` : `Translating: ${done}/${total}...`);
              });
              srtChunks = srtChunks.map((c, k) => ({ ...c, text: tr.segments[k] }));
              finalCleaned = stripTimestamps(tr.segments.join('\n\n'));
              if (tr.stopped || tr.skipped > 0) {
                showToast(lang === 'ar' ? `⚠️ تعذّرت ترجمة ${tr.skipped} جزء وبقي بلغته الأصلية` : `⚠️ ${tr.skipped} part(s) could not be translated`);
              }
            } else {
              const tr = await translateTranscript(original, targetLang as any, (done, total, partial) => {
                setInputText(partial);
                setMultiPlatformStatusMsg(lang === 'ar' ? `جارٍ الترجمة إلى ${langName}: ${done}/${total}...` : `Translating: ${done}/${total}...`);
              });
              finalCleaned = tr.text;
              if (tr.stopped || tr.skipped > 0) {
                showToast(lang === 'ar' ? `⚠️ تعذّرت ترجمة ${tr.skipped} جزء وبقي بلغته الأصلية` : `⚠️ ${tr.skipped} part(s) could not be translated`);
              }
            }
          }
        }
        setInputText(finalCleaned);
        if (srtChunks.length > 0) {
          setImportSrt({ chunks: srtChunks, lang: targetLang });
          const origChunks: TimedChunk[] = (result.chunks || []).map((c) => ({ startTime: c.startTime, endTime: c.endTime, text: c.text }));
          const data: ImportData = { orig: origChunks, byLang: { orig: origChunks.map((c) => c.text), ...(targetLang !== 'auto' ? { [targetLang]: srtChunks.map((c) => c.text) } : {}) } };
          setImportData(data);
          if (autoSrt) {
            const eo = loadExportOpts();
            const ex = makeExport(data, eo.format, targetLang === 'auto' ? 'orig' : targetLang, eo);
            handleDownloadFile(ex.content, ex.name, ex.mime);
          }
        }
        showToast(t.toastYoutubeSuccess);
        confetti({ particleCount: 40, spread: 60, origin: { y: 0.4 } });

        // Save state locally immediately with zero memory leak
        try {
          const payload = {
            inputText: finalCleaned,
            selectedDialect,
            speed,
            enthusiasm,
            voiceDepth,
            bgMusicEnabled,
            bgMusic,
            sceneItems: slimScenesForStorage(sceneItems),
            savedAt: Date.now()
          };
          localStorage.setItem('hfd_autosave_state', JSON.stringify(payload));
          setShowAutoSavedBadge(true);
          setTimeout(() => setShowAutoSavedBadge(false), 2500);
        } catch (e) {
          console.warn('Auto save error:', e);
        }
      }
    } catch (err: any) {
      console.warn('MultiPlatform transcribe notice:', err);
      showToast(err?.message || t.toastYoutubeError);
      throw err;
    } finally {
      setIsMultiPlatformTranscribing(false);
      setMultiPlatformStatusMsg('');
    }
  };

  // 3. Storyboard Engine: 15-Second Sequential Scene Generation
  const handleGenerateSceneSequence = async () => {
    if (!inputText.trim()) {
      showToast(lang === 'ar' ? 'يرجى كتابة نص أولاً لتوليد المشاهد.' : t.toastEmptyClipboard);
      return;
    }

    // 0. لقطة أمان قبل المسح (الكاش يُمسح عمداً كي لا تُعاد الصور القديمة لنفس النص، فاللقطة هي طريق الرجوع)
    if (sceneItems.some((s) => s.imageUrl)) {
      try { await handleSaveSnapshot((lang === 'ar' ? 'قبل التوليد ' : 'Before generation ') + new Date().toLocaleTimeString()); } catch {}
    }

    // 1. Purge previous scene matrix and wipe stale cache
    setSceneItems([]);
    setActiveSceneIndex(0);
    setSceneGenSummary('');
    try {
      localStorage.removeItem('hfd_scene_cache');
      clearAllCachedSceneImages().catch(() => {});
    } catch {}

    setIsGeneratingScenes(true);
    setSceneProgressInfo('1/?');
    showToast(lang === 'ar' ? '🎬 منصة نانو بانانا (Nanobana AI): جارٍ تفكيك النص وتوليد المشاهد بطابور الأمان...' : t.toastImageGenStart);

    try {
      const effectiveDuration = resolveEffectiveDuration(
        voiceResult?.duration,
        voiceResult?.srtContent,
        inputText,
        speed,
        calibratedWordsPerSec
      );

      const scenes = await sceneImageService.generateSceneSequenceProgressive(
        inputText,
        [], // Force fresh dynamic scenes generation with unique prompts & random seeds
        (readyScene, idx, currentList) => {
          // Instant real-time card reveal: As each scene finishes, it appears immediately in the album!
          setSceneItems([...currentList]);
          if (idx === 0 && !readyScene.imageUrl) setActiveSceneIndex(0); // أول ظهور فقط يحرّك التحديد؛ لا نقفز بالمستخدم أثناء التصفح

          // Direct DOM Node Injection: update img src immediately on completion
          try {
            const cardImg = document.getElementById(`scene-card-img-${idx}`) as HTMLImageElement | null;
            if (cardImg && readyScene.imageUrl) {
              cardImg.src = readyScene.imageUrl;
            }
          } catch {}
        },
        (current, total, sentence) => {
          if (total > 0 && current > 0) {
            setSceneProgressInfo(sentence || `${current}/${total}`);
          }
        },
        undefined, // Let Storyboard Engine decompose text into 15-second fixed visual scenes
        effectiveDuration,
        voiceResult?.srtContent,
        speed,
        calibratedWordsPerSec,
        () => {
          // On auto-pause after 3 consecutive failures
          setIsQueuePaused(true);
          showToast(lang === 'ar' ? '⚠️ توقف التوليد بعد إخفاقات متتالية — اضغط متابعة أو إيقاف' : 'Queue paused after consecutive failures — click Resume or Stop');
        },
        () => {
          // On 60-minute timeout auto-pause
          setIsQueuePaused(true);
          showToast(lang === 'ar' ? '⏱️ انتهت مهلة الـ 60 دقيقة وتوقف التوليد مؤقتاً' : '60-minute timeout reached. Queue paused.');
        }
      );
      if (scenes && scenes.length > 0) {
        setSceneItems(scenes);
        setActiveSceneIndex(0);
        setIsSceneGenSuccess(true);
        setTimeout(() => setIsSceneGenSuccess(false), 4500);

        const successCount = scenes.filter(s => s.imageUrl && !s.isFailed).length;
        const summaryMsg = lang === 'ar'
          ? `نجح ${successCount} من ${scenes.length}`
          : `${successCount} of ${scenes.length} succeeded`;
        setSceneGenSummary(summaryMsg);

        showToast(
          lang === 'ar'
            ? `✨ اكتمل التوليد: ${summaryMsg} ✓`
            : `✨ Generated: ${summaryMsg}! ✓`
        );
        confetti({ particleCount: 50, spread: 70, origin: { y: 0.5 } });
      }
    } catch (err: any) {
      console.warn('Scene Sequence Generation notice:', err);
      showToast(lang === 'ar' ? '⚠️ تعذر إكمال توليد الصور: ' + String(err?.message || err).slice(0, 80) : 'Image generation failed');
    } finally {
      setIsGeneratingScenes(false);
      setSceneCooldownSeconds(null);
      setSceneProgressInfo('');
      sceneImageService.finishSession();
    }
  };

  // 3.8 Full Queue Management Suite: [Pause / Resume], [Stop], [Cancel & Clear], [Cancel Single Scene]
  const handlePauseResumeQueue = async () => {
    if (isQueuePaused) {
      sceneImageService.resumeGeneration();
      setIsQueuePaused(false);
      showToast(lang === 'ar' ? '▶ تم استئناف طابور التوليد' : 'Queue resumed');
      // Resume generating missing scenes
      handleGenerateMissingScenes();
    } else {
      sceneImageService.pauseGeneration();
      setIsQueuePaused(true);
      showToast(lang === 'ar' ? '⏸ تم إيقاف طابور التوليد مؤقتاً' : 'Queue paused');
    }
  };

  const handleStopQueue = () => {
    sceneImageService.stopGeneration();
    setIsGeneratingScenes(false);
    setIsQueuePaused(false);
    setSceneCooldownSeconds(null);
    setSceneProgressInfo('');
    // Set incomplete scenes to stopped / failed state so they show [Retry]
    setSceneItems(prev => prev.map(s => (!s.imageUrl ? { ...s, isLoading: false, isFailed: true } : s)));
    showToast(lang === 'ar' ? '⏹ تم إيقاف التوليد فوراً' : 'Generation stopped immediately');
  };

  const handleCancelAndClearQueue = () => {
    // 1. Immediate full stop with zero ghost leak
    sceneImageService.stopGeneration();
    setIsGeneratingScenes(false);
    setIsQueuePaused(false);
    setSceneProgressInfo('');
    setSceneCooldownSeconds(null);
    setSceneGenSummary('');
    sceneImageService.clearDiagnosticLogs();

    // 2. Wipe album & cache
    handleClearSceneAlbum();
    showToast(lang === 'ar' ? 'تم الإيقاف والمسح' : 'Stopped and cleared');
  };

  const handleCancelSingleScene = (sceneIndex: number) => {
    sceneImageService.cancelScene(sceneIndex);
    setSceneItems(prev => prev.map(s => s.sceneIndex === sceneIndex ? { ...s, isLoading: false, isFailed: true } : s));
    showToast(lang === 'ar' ? `✕ تم إلغاء المشهد #${sceneIndex} من الطابور` : `Scene #${sceneIndex} cancelled from queue`);
  };

  // 3.4 Generate ONLY missing or failed scenes without touching already successful scenes
  const handleGenerateMissingScenes = async () => {
    if (sceneItems.length === 0 || isGeneratingScenes) return;

    setIsGeneratingScenes(true);
    setIsQueuePaused(false);
    showToast(lang === 'ar' ? '🔁 جارٍ توليد المشاهد المفقودة فقط...' : 'Generating missing scenes only...');

    try {
      const updated = await sceneImageService.generateMissingScenesOnly(
        sceneItems,
        (readyScene, idx, currentList) => {
          setSceneItems([...currentList]);
        },
        (current, total, sentence) => {
          setSceneProgressInfo(sentence || `${current}/${total}`);
        },
        () => {
          // On auto-pause after 3 consecutive failures
          setIsQueuePaused(true);
          showToast(lang === 'ar' ? '⚠️ توقف التوليد بعد إخفاقات متتالية — اضغط متابعة أو إيقاف' : 'Queue paused after consecutive failures — click Resume or Stop');
        },
        () => {
          // On 60-minute timeout auto-pause
          setIsQueuePaused(true);
          showToast(lang === 'ar' ? '⏱️ انتهت مهلة الـ 60 دقيقة وتوقف التوليد مؤقتاً' : '60-minute timeout reached. Queue paused.');
        }
      );

      setSceneItems(updated);
      // لا نعلن «اكتمل» إن كان التوقف مؤقتاً أو يدوياً
      if (!sceneImageService.isPaused() && !sceneImageService.isStopped()) {
        const successCount = updated.filter(s => s.imageUrl && !s.isFailed).length;
        const summaryMsg = lang === 'ar'
          ? `نجح ${successCount} من ${updated.length}`
          : `${successCount} of ${updated.length} succeeded`;
        setSceneGenSummary(summaryMsg);
        showToast(lang === 'ar' ? `✨ اكتمل: ${summaryMsg}` : `✨ Complete: ${summaryMsg}`);
      }
    } catch (err: any) {
      console.warn('Generate missing scenes error:', err);
    } finally {
      setIsGeneratingScenes(false);
      // حالة «متوقف مؤقتاً» تبقى ظاهرة ليظهر زر المتابعة (كانت تُمسح فيبدو التوقف كالانتهاء)
      setIsQueuePaused(sceneImageService.isPaused() && !sceneImageService.isStopped());
      setSceneProgressInfo('');
      sceneImageService.finishSession();
    }
  };

  // 3.5 Reset/Clear Scene Album Matrix with clean memory cache wipe
  const handleClearSceneAlbum = () => {
    setSceneItems([]);
    setActiveSceneIndex(0);
    setSceneProgressInfo('');
    setSceneGenSummary('');
    try {
      localStorage.removeItem('hfd_scene_cache');
      clearAllCachedSceneImages().catch(() => {});
      const rawAutosave = localStorage.getItem('hfd_autosave_state');
      if (rawAutosave) {
        const parsed = JSON.parse(rawAutosave);
        parsed.sceneItems = [];
        localStorage.setItem('hfd_autosave_state', JSON.stringify(parsed));
      }
    } catch {}
    showToast(t.toastScenesCleared);
  };

  // 3.6 Retry a single failed scene without restarting the entire storyboard
  const regenerateWithAi = async (targetIndex: number) => {
    const targetScene = sceneItems[targetIndex];
    if (!targetScene) return;

    setSceneItems(prev => prev.map((s, idx) => idx === targetIndex ? { ...s, isLoading: true, isFailed: false, retryCount: (s.retryCount || 0) + 1 } : s));
    
    try {
      const regenerated = await sceneImageService.generateSingleScene(
        targetScene.sentenceText,
        targetScene.sceneIndex,
        targetScene.cinematicPrompt,
        targetScene.timeRange,
        targetScene.startSec,
        targetScene.endSec,
        targetScene.visualTheme,
        targetScene.isFallback,
        undefined,
        1,
        undefined,
        true
      );
      regenerated.isLoading = false;
      regenerated.isFailed = false;
      regenerated.videoUrl = undefined;
      regenerated.retryCount = 0;
      setSceneItems(prev => prev.map((s, idx) => idx === targetIndex ? { ...regenerated, id: s.id, motionCategory: s.motionCategory, bgStyle: s.bgStyle, bgPalette: s.bgPalette, isCustom: s.isCustom } : s));
      showToast(lang === 'ar' ? `✨ تم إعادة توليد المشهد #${targetScene.sceneIndex} بنجاح!` : `Scene #${targetScene.sceneIndex} refreshed!`);
    } catch (err) {
      console.warn('Retry scene error:', err);
      setSceneItems(prev => prev.map((s, idx) => idx === targetIndex ? { ...s, isLoading: false, isFailed: true } : s));
      showToast(lang === 'ar' ? 'تعذر إعادة توليد المشهد، يرجى المحاولة لاحقاً' : 'Could not refresh scene');
    }
  };

  const handleMotionSingle = async (i: number, typedQuery?: string) => {
    const sc = sceneItems[i];
    if (!sc || sc.isLoading) return;
    setSceneItems((prev) => prev.map((s, k) => (k === i ? { ...s, isLoading: true } : s)));
    try {
      const used = sceneItems.map((s) => s.stockId).filter(Boolean) as string[];
      const v = await fetchStockVideo(typedQuery || detectMotionQuery(sc.sentenceText, sc.motionCategory || 'nature'), used);
      const poster = await captureVideoPoster(v.url);
      setSceneItems((prev) => prev.map((s, k) => (k === i ? { ...s, imageUrl: poster || s.imageUrl, videoUrl: v.url, videoStart: 0, credit: v.credit, stockId: v.id, genSource: 'video', motionCategory: s.motionCategory || 'nature', isLoading: false, isFailed: false } : s)));
      if (poster) saveCachedSceneImage(sc.sceneIndex, sc.sentenceText, poster, '', sc.timeRange).catch(() => {});
    } catch (e: any) {
      setSceneItems((prev) => prev.map((s, k) => (k === i ? { ...s, isLoading: false } : s)));
      showToast(lang === 'ar' ? '⚠️ تعذر جلب فيديو: ' + String(e?.message || e).slice(0, 80) : 'Video fetch failed');
    }
  };

  // فيديو من الهاتف لمشهد (يبقى ما دامت الصفحة مفتوحة فقط؛ الصورة المصغّرة تُحفظ)
  const handleSceneVideoFile = async (i: number, file: File) => {
    const sc = sceneItems[i];
    if (!sc || sc.isLoading) return;
    if (!file.type.startsWith('video/')) { showToast(lang === 'ar' ? 'اختر ملف فيديو (MP4 أو MOV).' : 'Please choose a video file.'); return; }
    if (file.size > 150 * 1024 * 1024) { showToast(lang === 'ar' ? 'الفيديو كبير (أكثر من 150 ميغابايت).' : 'Video too large (max 150MB).'); return; }
    // نسخة في الذاكرة فوراً: ملف منتقي الهاتف قد يتغير أو يُمسح بعد اختيار ملف آخر أو تغيير التطبيق
    let blob: Blob;
    try { blob = new Blob([await file.arrayBuffer()], { type: file.type }); }
    catch { showToast(lang === 'ar' ? 'تعذّر قراءة الملف. اخترْه من جديد.' : 'Could not read the file. Pick it again.'); return; }
    const url = URL.createObjectURL(blob);
    const poster = await captureVideoPoster(url);
    if (!poster) { URL.revokeObjectURL(url); showToast(lang === 'ar' ? 'تعذّر قراءة هذا الفيديو على المتصفح. جرّب MP4.' : 'Cannot read this video. Try MP4.'); return; }
    lvState.ready = true;
    const lk = await putLocalVideo(blob);
    if (sc.localVideoKey) deleteLocalVideo(sc.localVideoKey).catch(() => {});
    setSceneItems((prev) => prev.map((s, k) => {
      if (k !== i) return s;
      if (s.videoUrl && s.videoUrl.startsWith('blob:')) { try { URL.revokeObjectURL(s.videoUrl); } catch {} }
      return { ...s, imageUrl: poster, videoUrl: url, videoStart: 0, credit: undefined, stockId: undefined, genSource: 'video', localVideoKey: lk || undefined, isLoading: false, isFailed: false };
    }));
    saveCachedSceneImage(sc.sceneIndex, sc.sentenceText, poster, '', sc.timeRange).catch(() => {});
    showToast(lang === 'ar' ? '🎬 أُضيف الفيديو للمشهد' : '🎬 Video added to scene');
  };

  // توليد مقطع بالذكاء لمشهد (اختياري، طلب واحد لكل ضغطة بعد تأكيد المستخدم داخل اللوحة)
  const handleAiVideo = async (i: number, p: { prompt: string; duration: number; model: string }) => {
    const sc = sceneItems[i];
    if (!sc || sc.isLoading) return;
    setSceneItems((prev) => prev.map((s, k) => (k === i ? { ...s, isLoading: true } : s)));
    try {
      const v = await generateAiVideo({ ...p, aspect: aspectSel });
      const poster = await captureVideoPoster(v.url);
      setSceneItems((prev) => prev.map((s, k) => (k === i ? { ...s, imageUrl: poster || s.imageUrl, videoUrl: v.url, videoStart: 0, credit: 'AI video · Pollinations', stockId: v.id, genSource: 'video', isLoading: false, isFailed: false } : s)));
      if (poster) saveCachedSceneImage(sc.sceneIndex, sc.sentenceText, poster, '', sc.timeRange).catch(() => {});
      showToast(lang === 'ar' ? '🎬 تم توليد المقطع' : '🎬 Clip generated');
    } catch (e: any) {
      setSceneItems((prev) => prev.map((s, k) => (k === i ? { ...s, isLoading: false } : s)));
      showToast('⚠️ ' + friendlyError(e, lang).slice(0, 140));
    }
  };

  // سجل مصادر المشاهد: لكل مصدر دالة تعيد توليد المشهد بنوعه نفسه.
  // مصدر جديد لاحقاً = سطر واحد هنا، دون تعديل التبديل ولا الإعادة.
  const sceneSourceOf = (sc: SceneItem): string =>
    sc.genSource || (sc.bgKind === 'islamic-draw' || sc.bgKind === 'islamic-stock' ? 'islamic' : (sc.bgKind === 'nature' || sc.stockId) ? 'nature' : 'ai');
  const sceneRegenerators: Record<string, (i: number) => Promise<void> | void> = {
    flux: (i) => handleFluxSingle(i),
    picsum: (i) => {
      const sc = sceneItems[i];
      const seed = Math.floor(Math.random() * 900000) + sc.sceneIndex * 137;
      const url = `https://picsum.photos/seed/${seed}/720/1280?t=${Date.now()}`;
      setSceneItems((prev) => prev.map((x, k) => (k === i ? { ...x, imageUrl: url, isLoading: false, isFailed: false } : x)));
    },
    islamic: (i) => handleRegenerateSingleIslamicScene(sceneItems[i].sceneIndex),
    nature: (i) => swapNatureScene(sceneItems[i].sceneIndex),
    video: (i) => handleMotionSingle(i),
    ai: (i) => regenerateWithAi(i)
  };
  const regenerateScene = (i: number) => {
    const sc = sceneItems[i];
    if (!sc) return;
    return (sceneRegenerators[sceneSourceOf(sc)] || sceneRegenerators.ai)(i);
  };
  // «إعادة» و«تبديل» يمرّان من هنا فقط
  const handleRetrySingleScene = (targetIndex: number) => regenerateScene(targetIndex);
  const handleSwapSceneImage = (sceneIndex: number) => regenerateScene(sceneItems.findIndex((x) => x.sceneIndex === sceneIndex));
  // صور بمقاس يخالف مقاس الفيديو الحالي (القديمة بلا ختم تُعدّ سليمة)
  const aspMis: number[] = aspRev >= 0 ? sceneItems.map((s: SceneItem, i: number) => (aspElig(s) && aspStamps.current[s.id] && aspStamps.current[s.id][1] !== aspectSel ? i : -1)).filter((i: number) => i >= 0) : [];
  const regenMismatch = async () => {
    if (aspBusy) { aspStop.current = true; return; }
    aspStop.current = false;
    const ids = aspMis.map((i: number) => sceneItems[i].id);
    try {
      for (let n = 0; n < ids.length; n++) {
        if (aspStop.current) break;
        setAspBusy(`${n + 1}/${ids.length}`);
        const i = sceneItems.findIndex((x: SceneItem) => x.id === ids[n]);
        if (i >= 0) await regenerateScene(i);
      }
    } finally { setAspBusy(''); aspStop.current = false; }
  };

  // 3.65 استيراد صورة مخصصة من استوديو أو ملفات الهاتف للمشهد الحالي
  const handleSceneCustomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast(lang === 'ar' ? 'يرجى اختيار ملف صورة صالح (JPG, PNG, WebP).' : 'Please select a valid image file.');
      if (sceneImageInputRef.current) sceneImageInputRef.current.value = '';
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      showToast(lang === 'ar' ? 'حجم الصورة كبير جداً، يرجى اختيار صورة أقل من 15 ميجابايت.' : 'Image size too large (max 15MB).');
      if (sceneImageInputRef.current) sceneImageInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const resultDataUrl = event.target?.result as string;
      if (resultDataUrl) {
        setSceneItems(prev => {
          if (prev.length === 0) {
            return [{
              id: `custom_scene_${Date.now()}_1`,
              sentenceText: inputText.trim() || (lang === 'ar' ? 'مشهد مخصص من الاستوديو' : 'Custom scene from gallery'),
              imageUrl: resultDataUrl,
              isCustom: true,
              sceneIndex: 1,
              timeRange: '00:00 - 00:15',
              startSec: 0,
              endSec: 15,
              isLoading: false,
              isFailed: false,
              isFallback: false
            }];
          }
          return prev.map((item, idx) => {
            if (idx === activeSceneIndex) {
              return {
                ...item,
                imageUrl: resultDataUrl,
                videoUrl: undefined,
                isCustom: true,
                isLoading: false,
                isFailed: false,
                isFallback: false
              };
            }
            return item;
          });
        });
        showToast(lang === 'ar' ? 'تم استيراد الصورة بنجاح للمشهد! 🖼️✨' : 'Custom image imported successfully for scene! 🖼️✨');
        try {
          confetti({ particleCount: 35, spread: 60, origin: { y: 0.7 } });
        } catch {}
      }
      if (sceneImageInputRef.current) sceneImageInputRef.current.value = '';
    };
    reader.onerror = () => {
      showToast(lang === 'ar' ? 'حدث خطأ أثناء قراءة الصورة.' : 'Error reading image file.');
      if (sceneImageInputRef.current) sceneImageInputRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };

  // Utility: Swap image content between two scenes
  const swapSceneImages = (idx1: number, idx2: number) => {
    if (idx1 < 0 || idx1 >= sceneItems.length || idx2 < 0 || idx2 >= sceneItems.length) return;
    
    const newItems = [...sceneItems];
    const s1 = { ...newItems[idx1] };
    const s2 = { ...newItems[idx2] };
    
    // Swap fields
    const fields: Array<keyof typeof s1> = ['imageUrl', 'credit', 'stockId', 'cinematicPrompt', 'isFailed', 'isLoading', 'bgKind', 'bgStyle', 'bgPalette', 'isCustom', 'genSource', 'videoUrl', 'videoStart', 'localVideoKey'];
    fields.forEach(f => {
      (newItems[idx1] as any)[f] = s2[f];
      (newItems[idx2] as any)[f] = s1[f];
    });
    
    setSceneItems(newItems);
    // Persist
    const item1 = newItems[idx1];
    const item2 = newItems[idx2];
    saveCachedSceneImage(
      item1.sceneIndex,
      item1.sentenceText,
      item1.imageUrl,
      item1.cinematicPrompt,
      item1.timeRange
    ).catch(() => {});
    saveCachedSceneImage(
      item2.sceneIndex,
      item2.sentenceText,
      item2.imageUrl,
      item2.cinematicPrompt,
      item2.timeRange
    ).catch(() => {});
  };

  // 4. OCR Camera/Image Handler with zero-error silent local Tesseract fallback & zero data loss
  const handleOcrFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const file = e.target.files?.[0];
    if (!file) return;

    // 1. Immediately secure existing text and settings in LocalStorage before processing
    saveCurrentStateToLocalStorage();

    setIsOcrProcessing(true);
    showToast(t.toastOcrStart);
    try {
      let cleanText = '';
      const extracted = await androidVoiceEngine.extractTextFromImage(file);
      if (extracted && extracted.trim()) {
        cleanText = extracted.trim();
      } else {
        const localExtracted = await localOcrService.extractText(file);
        if (localExtracted && localExtracted.trim()) {
          cleanText = localExtracted.trim();
        }
      }

      if (cleanText) {
        setInputText(cleanText);
        // Instantly sync newly imported text into localStorage
        try {
          const payload = {
            inputText: cleanText,
            selectedDialect,
            speed,
            enthusiasm,
            voiceDepth,
            bgMusicEnabled,
            bgMusic,
            sceneItems: slimScenesForStorage(sceneItems),
            savedAt: Date.now()
          };
          localStorage.setItem('hfd_autosave_state', JSON.stringify(payload));
          setShowAutoSavedBadge(true);
          setTimeout(() => setShowAutoSavedBadge(false), 2000);
        } catch {}
        showToast(t.toastOcrSuccess);
        confetti({ particleCount: 30, spread: 50, origin: { y: 0.4 } });
      } else {
        // If image contained no recognizable text, silently inform user without any error popup
        showToast(lang === 'ar' ? 'لم يتم العثور على نص واضح في الصورة' : lang === 'fr' ? 'Aucun texte net détecté' : 'No clear text detected');
      }
    } catch (err: any) {
      console.warn('OCR silent failover:', err);
      try {
        const localExtracted = await localOcrService.extractText(file);
        if (localExtracted && localExtracted.trim()) {
          const cleanText = localExtracted.trim();
          setInputText(cleanText);
          try {
            const payload = {
              inputText: cleanText,
              selectedDialect,
              speed,
              enthusiasm,
              voiceDepth,
              bgMusicEnabled,
              bgMusic,
              sceneItems: slimScenesForStorage(sceneItems),
              savedAt: Date.now()
            };
            localStorage.setItem('hfd_autosave_state', JSON.stringify(payload));
            setShowAutoSavedBadge(true);
            setTimeout(() => setShowAutoSavedBadge(false), 2000);
          } catch {}
          showToast(t.toastOcrSuccess);
        }
      } catch {}
    } finally {
      setIsOcrProcessing(false);
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  };

  // 5. Document & JSON Project File Import Handler (JSON Backup, PDF, TXT, DOCX) with instant restoration
  const handleDocFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const file = e.target.files?.[0];
    if (!file) return;
    try { await importDocFile(file); } finally {
      setIsFileImporting(false);
      if (docInputRef.current) docInputRef.current.value = '';
    }
  };

  const importDocFile = async (file: File) => {
    // 1. Immediately secure existing text and settings in LocalStorage before processing
    saveCurrentStateToLocalStorage();

    setIsFileImporting(true);

    // Check if uploaded file is a JSON Project Backup
    if (file.name.toLowerCase().endsWith('.json') || file.type === 'application/json') {
      try {
        const textContent = await file.text();
        const project = JSON.parse(textContent);

        // Validate and deserialize project backup
        if (project && (project.version || project.inputText !== undefined || project.selectedDialect)) {
          if (typeof project.inputText === 'string') setInputText(project.inputText);
          if (project.selectedDialect) setSelectedDialect(project.selectedDialect);
          if (typeof project.speed === 'number') setSpeed(project.speed);
          if (typeof project.enthusiasm === 'number') setEnthusiasm(project.enthusiasm);
          if (typeof project.voiceDepth === 'number') setVoiceDepth(project.voiceDepth);
          setActiveTpl(null);
          if (project.selectedVoicePersona) setSelectedVoicePersona(project.selectedVoicePersona);
          if (project.clonedVoiceSample) setClonedVoiceSample(project.clonedVoiceSample);
          if (typeof project.bgMusicEnabled === 'boolean') setBgMusicEnabled(project.bgMusicEnabled);
          if (project.bgMusic) setBgMusic(project.bgMusic);
          if (typeof project.enableStudioReverb === 'boolean') setEnableStudioReverb(project.enableStudioReverb);
          if (typeof project.enableBassBoost === 'boolean') setEnableBassBoost(project.enableBassBoost);
          if (typeof project.enableVocalClarity === 'boolean') setEnableVocalClarity(project.enableVocalClarity);
          if (typeof project.enableEloquenceEnhancer === 'boolean') setEnableEloquenceEnhancer(project.enableEloquenceEnhancer);
          if (Array.isArray(project.sceneItems)) { setSceneItems(restoreStockVideos(project.sceneItems.map((s: any) => ({ ...s, isLoading: false })))); restoreLocalVideos(project.sceneItems, setSceneItems as any).then((n) => { if (n) showToast(lang === 'ar' ? `استُعيد ${n} فيديو من ذاكرة الجهاز` : `${n} video(s) restored from device`); }).catch(() => {}); }
          if (project.sbDraft && Array.isArray(project.sbDraft.items) && project.sbDraft.items.length > 0) {
            try { saveSbDraft(project.sbDraft); const d = loadSbDraft(); if (d) setSbDraft(d); } catch {}
          }

          // Instantly sync restored state into LocalStorage
          try {
            const payload = {
              inputText: project.inputText ?? inputText,
              selectedDialect: project.selectedDialect ?? selectedDialect,
              speed: project.speed ?? speed,
              enthusiasm: project.enthusiasm ?? enthusiasm,
              voiceDepth: project.voiceDepth ?? voiceDepth,
              bgMusicEnabled: project.bgMusicEnabled ?? bgMusicEnabled,
              bgMusic: project.bgMusic ?? bgMusic,
              sceneItems: slimScenesForStorage(project.sceneItems ?? sceneItems),
              savedAt: Date.now()
            };
            localStorage.setItem('hfd_autosave_state', JSON.stringify(payload));
            setShowAutoSavedBadge(true);
            setTimeout(() => setShowAutoSavedBadge(false), 2500);
          } catch {}

          showToast(lang === 'ar' ? 'تم استيراد واستعادة كامل المشروع وضبط الإعدادات بنجاح! 🚀✨' : 'Project backup restored completely! 🚀✨');
          confetti({ particleCount: 50, spread: 70, origin: { y: 0.4 } });
          return;
        } else if (typeof project === 'string') {
          setInputText(project);
          showToast(t.toastFileSuccess);
          return;
        } else if (project && typeof project.text === 'string') {
          setInputText(project.text);
          showToast(t.toastFileSuccess);
          return;
        }
      } catch (jsonErr) {
        console.warn('JSON project import fallback:', jsonErr);
        showToast(lang === 'ar' ? 'تعذّر استيراد هذا الملف؛ لم يتغيّر نصّك' : 'Could not import this file; your text is unchanged');
        return;
      }
    }

    const lowerName = file.name.toLowerCase();

    // Check if uploaded file is an SRT or VTT subtitle file
    if (lowerName.endsWith('.srt') || lowerName.endsWith('.vtt')) {
      try {
        const srtText = await file.text();
        const srtEntries = parseSrtTimedEntries(srtText);
        const extractedText = srtEntries.map((e) => e.text).join('\n').trim();
        const srtDuration = srtEntries.length > 0 ? Math.ceil(srtEntries[srtEntries.length - 1].end) : undefined;
        if (extractedText) {
          setInputText(extractedText);
        }
        if (srtDuration && srtDuration > 1) {
          setVoiceResult((prev) => ({
            audioBlobUrl: prev?.audioBlobUrl || '',
            mp3BlobUrl: prev?.mp3BlobUrl || '',
            duration: srtDuration,
            waveformPoints: prev?.waveformPoints || Array(40).fill(0.35),
            srtContent: srtText,
            txtContent: extractedText || srtText
          }));
        }
        showToast(lang === 'ar' ? `تم استيراد ملف الترجمة SRT بنجاح (${srtDuration || 0}ث)! ✓` : 'SRT subtitles imported successfully! ✓');
        confetti({ particleCount: 35, spread: 55, origin: { y: 0.4 } });
        return;
      } catch (srtErr) {
        console.warn('SRT import fallback:', srtErr);
        showToast(lang === 'ar' ? 'تعذّر استيراد هذا الملف؛ لم يتغيّر نصّك' : 'Could not import this file; your text is unchanged');
        return;
      }
    }

    // Check if uploaded file is an Audio file (MP3, WAV, OGG, M4A, etc.)
    if (file.type.startsWith('audio/') || lowerName.match(/\.(mp3|wav|ogg|m4a|aac|flac)$/i)) {
      try {
        const blobUrl = makeUrl(file);
        const tempAudio = new Audio(blobUrl);
        const audioDuration = await new Promise<number>((resolve) => {
          tempAudio.onloadedmetadata = () => resolve(tempAudio.duration || 0);
          tempAudio.onerror = () => resolve(0);
          setTimeout(() => resolve(tempAudio.duration || 0), 2000);
        });

        if (audioDuration && audioDuration > 1) {
          const rounded = Math.ceil(audioDuration);
          if (voiceResult) {
            releaseUrls([voiceResult.audioBlobUrl, voiceResult.mp3BlobUrl]);
          }
          setVoiceResult((prev) => ({
            audioBlobUrl: blobUrl,
            mp3BlobUrl: blobUrl,
            duration: rounded,
            // ترجمة SRT مستوردة قبل الصوت (بلا صوت سابق) تبقى؛ وإن وُجد صوت سابق فترجمته وموجته لا تخصّان الصوت الجديد
            waveformPoints: prev && !prev.audioBlobUrl ? prev.waveformPoints : Array(40).fill(0.4),
            srtContent: prev && !prev.audioBlobUrl ? prev.srtContent || '' : '',
            txtContent: prev?.txtContent || inputText
          }));
          showToast(lang === 'ar' ? `تم استيراد ملف الصوت بنجاح (المدة: ${rounded}ث)! ✓` : `Audio file imported successfully (${rounded}s)! ✓`);
          confetti({ particleCount: 35, spread: 55, origin: { y: 0.4 } });
          return;
        }
        showToast(lang === 'ar' ? 'تعذّر استيراد هذا الملف؛ لم يتغيّر نصّك' : 'Could not import this file; your text is unchanged');
        return;
      } catch (audioErr) {
        console.warn('Audio file import fallback:', audioErr);
        showToast(lang === 'ar' ? 'تعذّر استيراد هذا الملف؛ لم يتغيّر نصّك' : 'Could not import this file; your text is unchanged');
        return;
      }
    }

    showToast(t.toastFileStart);
    try {
      const extracted = await androidVoiceEngine.extractTextFromFile(file);
      if (extracted && extracted.trim()) {
        const cleanText = extracted.trim();
        setInputText(cleanText);
        // Instantly sync newly imported text into localStorage
        try {
          const payload = {
            inputText: cleanText,
            selectedDialect,
            speed,
            enthusiasm,
            voiceDepth,
            bgMusicEnabled,
            bgMusic,
            sceneItems: slimScenesForStorage(sceneItems),
            savedAt: Date.now()
          };
          localStorage.setItem('hfd_autosave_state', JSON.stringify(payload));
          setShowAutoSavedBadge(true);
          setTimeout(() => setShowAutoSavedBadge(false), 2000);
        } catch {}
      }
      if (!extracted || !extracted.trim()) throw new Error('لم أجد نصاً في الملف.');
      showToast(t.toastFileSuccess);
      confetti({ particleCount: 35, spread: 55, origin: { y: 0.4 } });
    } catch (err: any) {
      console.warn('File Import notice:', err);
      showToast(err?.message || 'تعذر استخراج النص من هذا الملف.');
    }
  };

  const handleStopGenerate = () => {
    genRef.current.id++;
    genRef.current.ctl?.abort();
    genRef.current.ctl = null;
    setIsGenerating(false);
    setGenerationError(null);
    showToast(lang === 'ar' ? 'تم إيقاف التوليد' : 'Generation stopped');
  };

  const handleImportVoice = async (file: File) => {
    setGenerationError(null);
    try {
      const r = await importVoiceFile(file, lang === 'ar');
      if (voiceResult) releaseUrls([voiceResult.audioBlobUrl, voiceResult.mp3BlobUrl]);
      setVoiceResult(r);
      showToast(lang === 'ar' ? 'تم استيراد الملف الصوتي' : 'Audio imported');
    } catch (e: any) {
      setGenerationError(friendlyError(e, lang));
    }
  };

  // أول جملة من النص (للعيّنة الصوتية ومفتاحها)
  const sampleFirst = () => (splitSmart(stripTimestamps(inputText).replace(/\s+/g, ' ').trim(), { spaced: '.!?؟…' })[0] || '').slice(0, 140);

  // عيّنة صوتية قصيرة: أول جملة فقط، بلا موسيقى ولا مؤثرات، ولا تلمس voiceResult ولا السجل
  const handleVoiceSample = async (): Promise<string> => {
    const first = sampleFirst();
    if (!first) throw new Error(lang === 'ar' ? 'اكتب نصاً أولاً' : 'Enter text first');
    try {
      const r = await androidVoiceEngine.generateFullVoiceMaster(
        {
          text: first,
          dialect: selectedDialect,
          persona: selectedVoicePersona,
          voicePref: templateVoiceFor(speed, enthusiasm, voiceDepth) ?? templateVoiceById(activeTpl),
          clonedVoice: clonedVoiceSample ? {
            id: clonedVoiceSample.id,
            name: clonedVoiceSample.name,
            pitchShift: clonedVoiceSample.profile.pitchShift,
            recommendedBaseVoice: clonedVoiceSample.profile.recommendedBaseVoice,
            timbreDescription: clonedVoiceSample.profile.timbreDescription,
            eqProfile: clonedVoiceSample.profile.eqProfile
          } : undefined,
          speed,
          enthusiasm,
          voiceDepth,
          bgMusicEnabled: false,
          bgMusic: 'none',
          engine: voiceEngine === 'gemini' ? 'gemini' : 'edge',
          edgeTarget: edgePick?.target,
          edgeVoice: edgePick?.voice,
          edgeProvider: ttsServer === 'auto' ? undefined : ttsServer,
          ...speechHooks(),
          enableAutoSfx: false,
          effects: {
            reverb: false,
            bassBoost: false,
            vocalClarity: false,
            eloquenceEnhancer: false
          }
        }
      );
      return r.audioBlobUrl;
    } catch (e: any) {
      throw e;
    }
  };

  const handleGenerateVoice = async () => {
    if (!inputText.trim()) {
      setGenerationError(lang === 'ar' ? 'يرجى كتابة نص أو استيراد ملف أولاً.' : 'Please enter text or import a file first.');
      return;
    }

    // حوار متعدد المتكلمين مع Gemini: طلب لكل تبديل متكلم، فيُسأل المستخدم قبل الاستهلاك
    {
      const sm = readSpkMode(), sq = readSpkQuotes();
      if ((sm !== 'off' || sq.ayah || sq.hadith) && (engineOverrideRef.current || voiceEngine) !== 'edge') {
        const pk = parseSpeakers(stripTimestamps(inputText), sm, sq);
        const dz = readSpkDuo() && duoEligible(pk);
        const n = pk.active ? countTurnRequests(pk, dz) : 0;
        if (n > 1 && !(await askConfirm(lang === 'ar'
          ? `حوار متعدد المتكلمين: سيستهلك حتى ≈ ${n} طلب صوت من حصة Gemini (${dz ? 'صوتان في طلب واحد' : 'طلب لكل تبديل متكلم'}؛ ما سبق توليده بنفس النص والصوت يُعاد من الذاكرة بلا طلب). إن كانت حصتك 3 طلبات في الدقيقة فسيستغرق عدة دقائق (ننتظر تلقائياً). للتوليد المجاني اختر «مجاني». متابعة؟`
          : `Multi-speaker dialogue: up to ≈ ${n} Gemini voice requests (${dz ? 'two voices per request' : 'one per speaker change'}; already-generated turns are reused). With a 3/min limit it takes several minutes (auto-wait). Choose Free for no quota. Continue?`))) return;
      }
    }
    // نص طويل بمحرك Gemini أو «تلقائي»: طلب لكل ≈4500 حرف، فيُسأل المستخدم عند 3 طلبات أو أكثر (الحوار له سؤاله أعلاه)
    {
      const e0 = engineOverrideRef.current || voiceEngine;
      const sq0 = readSpkQuotes();
      if (e0 !== 'edge' && readSpkMode() === 'off' && !sq0.ayah && !sq0.hadith) {
        const nCh = androidVoiceEngine.splitTextIntoSmartChunks(stripTimestamps(inputText), 4500).length;
        if (nCh >= 3 && !(await askConfirm(lang === 'ar'
          ? `النص طويل: سيستهلك حتى ≈ ${nCh} طلب صوت من حصة Gemini (طلب لكل ≈4500 حرف). إن كانت حصتك 3 طلبات في الدقيقة فسيستغرق عدة دقائق، وإن نفدت الحصة يكمل المجاني تلقائياً في وضع «تلقائي». للتوليد المجاني بلا استهلاك اختر «مجاني». متابعة؟`
          : `Long text: up to ≈ ${nCh} Gemini voice requests (one per ≈4500 characters). With a 3/min limit it takes several minutes; in Auto mode it continues free if quota runs out. Choose Free for no quota. Continue?`))) return;
      }
    }
    const runId = ++genRef.current.id;
    const ctl = new AbortController();
    genRef.current.ctl = ctl;
    const eng = engineOverrideRef.current || voiceEngine;
    engineOverrideRef.current = null;
    setIsGenerating(true);
    setGenerationError(null);
    setCurrentStepNum(1);
    setCurrentStepName(t.stepAnalysis);

    try {
      const cleanedVoiceText = stripTimestamps(inputText);
      const result = await androidVoiceEngine.generateFullVoiceMaster(
        {
          text: cleanedVoiceText,
          dialect: selectedDialect,
          persona: selectedVoicePersona,
          voicePref: templateVoiceFor(speed, enthusiasm, voiceDepth) ?? templateVoiceById(activeTpl),
          clonedVoice: clonedVoiceSample ? {
            id: clonedVoiceSample.id,
            name: clonedVoiceSample.name,
            pitchShift: clonedVoiceSample.profile.pitchShift,
            recommendedBaseVoice: clonedVoiceSample.profile.recommendedBaseVoice,
            timbreDescription: clonedVoiceSample.profile.timbreDescription,
            eqProfile: clonedVoiceSample.profile.eqProfile
          } : undefined,
          speed,
          enthusiasm,
          voiceDepth,
          bgMusicEnabled,
          bgMusic,
          engine: eng,
          signal: ctl.signal,
          edgeTarget: edgePick?.target,
          edgeVoice: edgePick?.voice,
          edgeProvider: ttsServer === 'auto' ? undefined : ttsServer,
          ...speechHooks(ctl.signal),
          speakers: { mode: readSpkMode(), voices: readSpkVoices(), quotes: readSpkQuotes(), duo: readSpkDuo() },
          enableAutoSfx,
          sfxVolumeScale,
          disabledSfxMoods,
          effects: {
            reverb: enableStudioReverb,
            bassBoost: enableBassBoost,
            vocalClarity: enableVocalClarity,
            eloquenceEnhancer: enableEloquenceEnhancer
          }
        },
        (stepName, stepNum) => {
          setCurrentStepName(stepName);
          setCurrentStepNum(stepNum);
        }
      );

      if (genRef.current.id !== runId) { releaseUrls([result.audioBlobUrl, result.mp3BlobUrl]); return; }
      if (voiceResult) {
        releaseUrls([voiceResult.audioBlobUrl, voiceResult.mp3BlobUrl]);
      }
      setVoiceResult(result);
      checkNewText(result.txtContent || inputText);

      // Calibrate speech rate from the newly generated voice
      if (result.duration > 1 && inputText.trim()) {
        const calibrated = calibrateSpeechRate(result.duration, result.txtContent || inputText, speed);
        if (calibrated) {
          setCalibratedWordsPerSec(calibrated);
          try {
            localStorage.setItem('hfd_calibrated_wps', calibrated.toString());
          } catch {}
        }
      }

      showToast(result.chunkCount && result.chunkCount > 1 
        ? t.toastGenChunksSuccess 
        : t.toastGenSuccess
      );
      confetti({ particleCount: 45, spread: 60, origin: { y: 0.7 } });
      return result;
    } catch (err: any) {
      if (genRef.current.id !== runId || err?.name === 'AbortError') return;
      console.warn('Generation notice:', err);
      if (err?.message?.includes('429')) show429Toast();
      setGenerationError(friendlyError(err, lang));
    } finally {
      if (genRef.current.id === runId) setIsGenerating(false);
    }
  };

  // 7. Export Handlers
  const handleDownloadFile = async (content: Blob | string, fileName: string, mimeType: string) => {
    // الامتداد الحقيقي يصححه fileSaveService بفحص أول بايتات الملف (لا نفرض .mp4 على WebM)
    const safeName = fileName;

    const parts = safeName.split('.');
    const ext = parts.length > 1 ? parts.pop()?.toLowerCase() : undefined;
    const baseName = parts.join('.');

    let kind: FileKind | undefined;
    if (mimeType.includes('audio') || ext === 'wav' || ext === 'mp3') kind = 'audio';
    else if (mimeType.includes('video') || ext === 'mp4') kind = 'video';
    else if (mimeType.includes('image') || ext === 'jpg' || ext === 'jpeg' || ext === 'png' || ext === 'webp') kind = 'image';
    else if (ext === 'txt') kind = 'text';
    else if (ext === 'srt') kind = 'subtitles';
    else if (ext === 'json') kind = 'backup';

    try {
      await fileSaveService.saveFile({
        blob: content,
        baseName: baseName || 'hfd_export',
        kind,
        ext,
        mimeType,
        onNotice: (msg) => showToast(msg)
      });
    } catch (err: any) {
      console.warn('[handleDownloadFile] Falling back to standard browser link:', err);
      try {
        let url: string;
        if (typeof content === 'string') {
          if (content.startsWith('data:')) {
            url = content;
          } else {
            const blob = new Blob([content], { type: mimeType });
            url = URL.createObjectURL(blob);
          }
        } else {
          const blob = content.type === mimeType ? content : new Blob([content], { type: mimeType });
          url = URL.createObjectURL(blob);
        }

        const a = document.createElement('a');
        a.href = url;
        a.download = safeName;
        a.setAttribute('download', safeName);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        if (!content.toString().startsWith('data:')) {
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        }
      } catch (fallbackErr) {
        console.error('Fallback download failed:', fallbackErr);
      }
    }
  };

  const handleDownloadWav = async () => {
    if (!voiceResult) return;
    try {
      const res = await fetch(voiceResult.audioBlobUrl);
      const blob = await res.blob();
      handleDownloadFile(blob, `hfd_master_${Date.now()}.wav`, 'audio/wav');
    } catch {
      showToast('Audio download error');
    }
  };

  // MP3 حقيقي: ترميز داخل التطبيق (128k)، ثم الخادم احتياطاً، وإلا تنبيه واضح (لا يُحفظ WAV باسم MP3)
  const handleDownloadMp3 = async () => {
    if (!voiceResult) return;
    try {
      const blob = await (await fetch(voiceResult.audioBlobUrl)).blob();
      let out: Blob | null = null, ext = 'mp3', mime = 'audio/mpeg';
      setAudioExp({ pct: 0, t0: Date.now(), kind: 'MP3' });
      try { out = await wavBlobToMp3(blob, 128, (p: number) => setAudioExp((a: { pct: number; t0: number; kind: string } | null) => (a ? { ...a, pct: p } : a))); } catch (e) { console.warn('local mp3 failed', e); }
      if (!out) {
        try {
          const r = await fetch('/api/convert-to-audio', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: blob });
          const ct = (r.headers.get('content-type') || '').split(';')[0];
          if (r.ok && ct.startsWith('audio/')) { const b = await r.blob(); if (b.size > 1000) { out = b; ext = r.headers.get('x-audio-ext') || 'mp3'; mime = ct; } }
        } catch {}
      }
      if (!out) { showToast(lang === 'ar' ? 'تعذّر إنشاء MP3، استعمل زر WAV' : 'MP3 failed, use WAV'); return; }
      handleDownloadFile(out, `hfd_master_${Date.now()}.${ext}`, mime);
    } catch {
      showToast('Audio download error');
    } finally {
      setAudioExp(null);
    }
  };

  const downloadScene = async (sc: SceneItem) => {
    const nm = `hfd_scene_${sc.sceneIndex}.jpg`;
    if (sc.overlay?.text?.trim()) {
      const b = await composeSceneImage(sc.imageUrl, sc.overlay).catch(() => null);
      if (b) { handleDownloadFile(b, nm, 'image/jpeg'); return; }
      showToast(lang === 'ar' ? 'تعذّر دمج النص، حُفظت الصورة بدونه' : 'Could not merge text, saved without it');
    }
    handleDownloadFile(sc.imageUrl, nm, 'image/jpeg');
  };

  const handleDownloadTxt = () => {
    if (!voiceResult) return;
    handleDownloadFile(voiceResult.txtContent, `hfd_script_${Date.now()}.txt`, 'text/plain;charset=utf-8');
  };

  const handleDownloadImportSrt = () => {
    if (!importSrt) return;
    handleDownloadFile(buildSrt(importSrt.chunks), `hfd_${importSrt.lang === 'auto' ? 'original' : importSrt.lang}_${Date.now()}.srt`, 'text/plain;charset=utf-8');
  };

  const handleExportImport = (kind: ExportKind, lang2: string) => {
    if (!importData) return;
    const ex = makeExport(importData, kind, lang2, loadExportOpts());
    handleDownloadFile(ex.content, ex.name, ex.mime);
  };

  const handleTranslateMore = async (lang2: string) => {
    if (!importData || moreStatus) return;
    const name = LANG_NAME_AR[lang2] || lang2;
    setMoreStatus(lang === 'ar' ? `جارٍ الترجمة إلى ${name}...` : 'Translating...');
    try {
      const tr = await translateSegments(importData.orig.map((c) => c.text), lang2 as any, (done, total) => {
        setMoreStatus(lang === 'ar' ? `جارٍ الترجمة إلى ${name}: ${done}/${total}` : `Translating: ${done}/${total}`);
      });
      setImportData((d) => (d ? { ...d, byLang: { ...d.byLang, [lang2]: tr.segments } } : d));
      showToast(lang === 'ar' ? `✅ جاهزة بـ${name}${tr.skipped ? ` (تعذّرت ${tr.skipped} أجزاء)` : ''}` : 'Translation ready');
    } catch {
      showToast(lang === 'ar' ? 'تعذّرت الترجمة' : 'Translation failed');
    } finally {
      setMoreStatus('');
    }
  };

  const handleDownloadSrt = async () => {
    if (!voiceResult) return;
    let content = voiceResult.srtContent;
    // SRT التقديري (بعدد الحروف) يُستبدل بتوقيت الصوت الفعلي ليطابق الفيديو
    if (voiceResult.srtSynthetic && voiceResult.audioBlobUrl) {
      try {
        const s = await timedSrtFromAudio({ text: voiceResult.txtContent, audioUrl: voiceResult.audioBlobUrl, total: voiceResult.duration });
        if (s.trim()) content = s;
      } catch { /* نبقى على التقديري */ }
    }
    handleDownloadFile(content, `hfd_subtitles_${Date.now()}.srt`, 'text/plain;charset=utf-8');
  };

  // Synchronized Waveform Video Export (MP4) with Multi-Image Scene Sequence Timeline Sync
  const handleDownloadVideo = async (opt?: any) => {
    const noSave = !!(opt && opt.noSave === true);
    if (!voiceResult) return;
    if (!voiceResult.audioBlobUrl) {
      showToast(lang === 'ar' ? 'أضف ملفاً صوتياً أولاً لتصدير الفيديو' : 'Add an audio file first to export video');
      return;
    }
    setIsExportingVideo(true);
    setVideoProgress(0);
    setExportElapsedSec(0);
    showToast(t.toastVideoStart);

    if (exportTimerRef.current) clearInterval(exportTimerRef.current);
    exportTimerRef.current = setInterval(() => {
      setExportElapsedSec((prev) => prev + 1);
    }, 1000);

    const abortController = new AbortController();
    videoExportAbortControllerRef.current = abortController;

    // تنبيه: مغادرة التطبيق أثناء التصدير قد تجمّد الفيديو (المتصفح يوقف الرسم في الخلفية)
    let hid = false, warned = false;
    const warnTxt = 'غادرتَ التطبيق أثناء التصدير: قد يحتوي الفيديو على توقف أو تجمّد؛ الأفضل إبقاء الشاشة مفتوحة وإعادة التصدير.';
    const onVisX = () => {
      if (document.hidden) { hid = true; return; }
      if (hid && !warned) { warned = true; showToast(warnTxt); }
    };
    document.addEventListener('visibilitychange', onVisX);

    try {
      const videoBlob = await videoExportService.exportWaveformVideo({
        audioUrl: voiceResult.audioBlobUrl,
        duration: voiceResult.duration,
        text: voiceResult.txtContent,
        waveformPoints: voiceResult.waveformPoints,
        srtContent: voiceResult.srtSynthetic ? undefined : voiceResult.srtContent,
        sceneImages: sceneItems.length > 0 ? sceneItems : null,
        aspectRatio: aspectSel,
        loudness: loudSel,
        showSubtitles: showVideoSubtitles,
        isEducationMode: isEducationMode,
        educationValueType: educationValueType,
        sceneBgKinds: sceneItems.map(item => item.bgKind),
        islamicShowText: islamicShowText,
        subtitleSize,
        showWaveform,
        showTimer,
        introTitle: intro.on && !(hook.on && hook.title.trim()) ? (intro.title.trim() || autoIntroTitle(voiceResult.txtContent)) : null,
        hookTitle: hook.on ? (hook.title.trim() || null) : null,
        hookSec: hook.sec,
        hookCold: hook.on && hook.cold,
        onNotice: (m: string) => showToast(m),
        outroTitle: outro.on ? (outro.title.trim() || OUTRO_DEFAULT) : null,
        signal: abortController.signal,
        onProgress: (pct) => setVideoProgress(pct)
      });

      if (!noSave) handleDownloadFile(videoBlob, `hfd_short_${Date.now()}.mp4`, 'video/mp4');
      showToast(hid ? warnTxt : t.toastVideoSuccess);
      confetti({ particleCount: 50, spread: 70, origin: { y: 0.8 } });
      return videoBlob;
    } catch (err: any) {
      if (abortController.signal.aborted) {
        console.log('Video export aborted by user');
        return;
      }
      console.warn('Video Render notice:', err);
      showToast(t.toastVideoError);
    } finally {
      document.removeEventListener('visibilitychange', onVisX);
      if (exportTimerRef.current) {
        clearInterval(exportTimerRef.current);
        exportTimerRef.current = null;
      }
      videoExportAbortControllerRef.current = null;
      setIsExportingVideo(false);
      setVideoProgress(0);
    }
  };

  const handleCancelExportVideo = () => {
    if (videoExportAbortControllerRef.current) {
      videoExportAbortControllerRef.current.abort();
      videoExportAbortControllerRef.current = null;
    }
    if (exportTimerRef.current) {
      clearInterval(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    setIsExportingVideo(false);
    setVideoProgress(0);
    showToast(lang === 'ar' ? 'تم إلغاء تصدير الفيديو بأمان' : 'Video export cancelled safely');
  };

  // إنتاج وإرسال: يعيد استعمال المعالجات القائمة؛ المرجع يحمل آخر نسخة منها بعد كل رسم (لا حالة قديمة بين الخطوات)
  const prodLatest = useRef<any>(null);
  prodLatest.current = { voiceResult, sceneItems, genVoice: handleGenerateVoice, genScenes: handleGenerateSceneSequence, genMissing: handleGenerateMissingScenes, video: handleDownloadVideo };
  const prodFlush = () => new Promise<void>((r) => setTimeout(r, 120));
  const produceApi: ProduceApi = {
    stats: () => {
      const L = prodLatest.current;
      const sc: SceneItem[] = L.sceneItems;
      return { voice: !!L.voiceResult, scenes: sc.length, missing: sc.filter((s: SceneItem) => !s.imageUrl && !s.videoUrl).length };
    },
    scenes: async () => {
      const L = prodLatest.current;
      if (L.sceneItems.length > 0) await L.genMissing(); else await L.genScenes();
      await prodFlush();
    },
    voice: async () => { await prodLatest.current.genVoice(); await prodFlush(); },
    video: async () => { await prodFlush(); const b = await prodLatest.current.video({ noSave: true }); return b || null; },
    stop: () => {
      try { handleStopGenerate(); } catch { /* ignore */ }
      try { sceneImageService.stopGeneration(); } catch { /* ignore */ }
      try { handleCancelExportVideo(); } catch { /* ignore */ }
    }
  };

  // 7. Full Project JSON Backup Export Handler (Text, Sliders, Persona, DSP Filters, Music)
  const handleExportJsonProject = async () => {
    try {
      // المشاهد بصورها المضغوطة (بلا videoUrl/سجلات مؤقتة) كي تعود النسخة كاملة عند الاستيراد
      const scenesOut = await Promise.all(sceneItems.map(async ({ diagnosticLogs, videoUrl, isLoading, isFailed, retryCount, ...rest }: any) => ({
        ...rest,
        imageUrl: rest.imageUrl ? await compressImageUrl(rest.imageUrl, 640, 0.72) : rest.imageUrl
      })));
      const projectData = {
        version: 'HFD-Studio-Project-v1',
        createdAt: new Date().toISOString(),
        timestamp: Date.now(),
        lang,
        inputText,
        selectedDialect,
        speed,
        enthusiasm,
        voiceDepth,
        selectedVoicePersona,
        clonedVoiceSample: clonedVoiceSample ? {
          id: clonedVoiceSample.id,
          name: clonedVoiceSample.name,
          duration: clonedVoiceSample.duration,
          recordedAt: clonedVoiceSample.recordedAt,
          profile: clonedVoiceSample.profile
        } : null,
        bgMusicEnabled,
        bgMusic,
        enableStudioReverb,
        enableBassBoost,
        enableVocalClarity,
        enableEloquenceEnhancer,
        sceneItemsCount: sceneItems.length,
        sceneItems: scenesOut,
        sbDraft: sbDraft || loadSbDraft() || null,
        hasAudioResult: Boolean(voiceResult)
      };

      const jsonString = JSON.stringify(projectData);
      const mb = Math.round(jsonString.length / 1048576 * 10) / 10;
      handleDownloadFile(jsonString, `hfd_project_${Date.now()}.json`, 'application/json;charset=utf-8');
      if (mb >= 15) showToast(lang === 'ar' ? `حجم النسخة ${mb} MB، قد يكون الاستيراد بطيئاً` : `Backup size ${mb} MB, import may be slow`);
      showToast(lang === 'ar' ? 'تم تصدير ملف النسخة الاحتياطية للمشروع (JSON) بنجاح! 💾📦' : 'Project backup (JSON) exported successfully! 💾📦');
      confetti({ particleCount: 35, spread: 55, origin: { y: 0.8 } });
    } catch (err: any) {
      console.warn('Error exporting project JSON:', err);
      showToast(lang === 'ar' ? 'حدث خطأ أثناء تصدير ملف المشروع.' : 'Error exporting project JSON.');
    }
  };

  // Helper Labels for sliders
  const getEnthusiasmLabel = (val: number) => {
    if (val < 35) return t.enthusiasmCalm;
    if (val > 65) return t.enthusiasmHigh;
    return t.enthusiasmBalanced;
  };

  const getVoiceDepthLabel = (val: number) => {
    if (val < 35) return t.depthNatural;
    if (val > 65) return t.depthCinematic;
    return t.depthBalanced;
  };

  const getSpeedLabel = (val: number) => {
    const formatted = Number(val.toFixed(2));
    const numStr = Number.isInteger(formatted) ? `${formatted}x` : `${formatted}x`;
    if (val <= 0.75) return `${numStr} ${t.speedSlow}`;
    if (val === 1.0) return `${numStr} ${t.speedNormal}`;
    if (val <= 1.5) return `${numStr} ${t.speedFast}`;
    return `${numStr} ${t.speedDynamic}`;
  };

  const lbl = (ar: string, fr: string, en: string) => (lang === 'ar' ? ar : lang === 'fr' ? fr : en);

  const dialectShortNames: Record<string, [string, string, string]> = {
    ar_standard: ['فصحى', 'Arabe', 'Arabic'],
    ar_morocco: ['مغربية', 'Marocain', 'Moroccan'],
    ar_egypt: ['مصرية', 'Égyptien', 'Egyptian'],
    ar_saudi: ['سعودية', 'Saoudien', 'Saudi'],
    fr: ['فرنسية', 'Français', 'French'],
    en: ['إنجليزية', 'Anglais', 'English'],
    nl_be: ['هولندية', 'Néerlandais', 'Dutch'],
    ai_auto: ['تلقائي', 'Auto', 'Auto'],
  };
  const currentDialectLabel = (() => {
    const d = dialectShortNames[selectedDialect] || dialectShortNames.ar_standard;
    return lang === 'ar' ? d[0] : lang === 'fr' ? d[1] : d[2];
  })();

  const stripEmoji = (s: string) => s.replace(/\p{Extended_Pictographic}|️/gu, '').trim();
  sceneH.current = { pressTimer, handleSaveSnapshot, setIsReordering, setActiveSceneIndex, isReordering, swapSceneImages, handleRetrySingleScene, handleCancelSingleScene, handleSwapSceneImage, focusViewer: () => document.getElementById('hfd-scene-viewer')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) };

  return (
    <div className={`min-h-screen transition-colors duration-200 pb-12 select-none flex justify-center relative ${
      isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* Main Single-Screen Android Container (Optimized for mobile & tablet) */}
      <div className="w-full max-w-2xl px-3 sm:px-5 py-3.5 sm:py-5 space-y-3.5 sm:space-y-4">
        
        {/* ========================================================================= */}
        {/* TOP BAR: RESPONSIVE FLEXBOX HEADER IMMUNE TO MOBILE OVERFLOW              */}
        {/* ========================================================================= */}
        <header
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '6px' }}
          className={`w-full px-2.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl border transition-colors shadow-sm select-none ${
            isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
          }`}
          dir="ltr"
        >
          {/* 1. أقصى اليسار: [زر النمط المظلم] و [أيقونة الميكروفون العلوي] */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Dark / Light Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-xs font-bold transition-all border active:scale-95 flex items-center gap-1 shrink-0 ${
                isDarkMode
                  ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-750'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
              title={isDarkMode ? t.lightMode : t.darkMode}
            >
              {isDarkMode ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-[11px] hidden md:inline">{t.lightMode}</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-600 shrink-0" />
                  <span className="text-[11px] hidden md:inline">{t.darkMode}</span>
                </>
              )}
            </button>

            <KeysButton isDarkMode={isDarkMode} />
          </div>

          {/* 2. المنتصف: دائرة HFD وتحتها Studio */}
          <div className="flex flex-col items-center justify-center text-center flex-1 min-w-0 px-1" dir="ltr">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-blue-500/30 ring-2 ring-cyan-300/30">
              <span className="text-[13px] font-black tracking-tight leading-none">HFD</span>
            </div>
            <span className="text-[13px] font-black tracking-tight leading-none mt-1" style={{ whiteSpace: 'nowrap' }}>Studio</span>
          </div>

          {/* 3. أقصى اليمين: زر وضع التعليم التفاعلي [أيقونة فقط] وقائمة اللغات المدمجة */}
          <div className="flex items-center gap-1.5 sm:gap-2 justify-end shrink-0">


            {/* زر الحصة والاستهلاك (يفتح نافذة الحصة وفيها مفتاح صور Gemini) */}
            <button
              type="button"
              onClick={() => setIsQuotaModalOpen(true)}
              className={`py-1 px-1.5 sm:px-2 rounded-xl text-xs sm:text-[13px] font-bold border transition-all active:scale-95 flex items-center gap-1 shrink-0 shadow-xs cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:text-white hover:bg-slate-750'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-200'
              }`}
              title={lang === 'ar' ? 'الحصة والاستهلاك' : 'Quota & usage'}
            >
              <span className={`w-2 h-2 rounded-full ${indicatorColor}`} />
              <span>📊</span>
            </button>

            {/* Help Button */}
            <button
              type="button"
              onClick={() => setIsHelpModalOpen(true)}
              className={`py-1 px-1.5 sm:px-2 rounded-xl text-xs sm:text-[13px] font-bold border transition-all active:scale-95 flex items-center gap-1 shrink-0 shadow-xs cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:text-white hover:bg-slate-750'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-200'
              }`}
              title={lang === 'ar' ? 'حول HFD Studio وطريقة الاستخدام' : lang === 'fr' ? "À propos de HFD Studio et mode d'emploi" : 'About HFD Studio and how to use it'}
            >
              <span>❓</span>
              <span className="text-[11px] hidden sm:inline">{lang === 'ar' ? 'المساعدة' : lang === 'fr' ? 'Aide' : 'Help'}</span>
            </button>

            {/* Language Selector */}
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
              className={`w-[52px] text-center py-1 px-1.5 sm:px-2 rounded-xl text-xs sm:text-[13px] font-bold border transition-all cursor-pointer outline-none shadow-xs leading-none shrink-0 ${
                isDarkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-750'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
              title="Change Language / تغيير اللغة"
            >
              <option value="ar">AR</option>
              <option value="fr">FR</option>
              <option value="en">EN</option>
            </select>
          </div>
        </header>

        {/* Global Toast Notification */}
        {toastMessage && (
          <div className="fixed top-1 inset-x-3 z-[60] flex justify-center pointer-events-none">
            <div className={`pointer-events-auto max-w-sm w-full px-2.5 py-1 rounded-lg text-[11px] font-bold shadow-md opacity-95 flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-200 ${
              isDarkMode ? 'bg-blue-600 text-white' : 'bg-slate-900 text-white'
            }`}>
              <span className="flex-1 leading-snug">{toastMessage}</span>
              <button type="button" onClick={() => setToastMessage(null)} aria-label="close" className="w-6 h-6 shrink-0 rounded-md bg-white/15 hover:bg-white/25 flex items-center justify-center text-white text-[11px]">✕</button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 1. SECTION 1: المدخلات الذكية وتوليد تسلسل المشاهد (Smart Inputs)          */}
        {/* ========================================================================= */}
        <section className="space-y-3">
          <StepCard id="text" icon="✍️" isDarkMode={isDarkMode} title={lang === 'ar' ? 'النص' : 'Text'}
            summary={inputText.trim() ? `${inputText.length.toLocaleString()} ${lang === 'ar' ? 'حرف' : 'chars'}` : (lang === 'ar' ? 'فارغ' : 'empty')}>
          <div className="flex flex-wrap items-center justify-end gap-2">

            {/* Smart Chunking badge for large texts */}
            {inputText.length > 5000 && (
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border animate-pulse whitespace-nowrap ${
                isDarkMode ? 'bg-indigo-950 text-indigo-300 border-indigo-800' : 'bg-indigo-50 text-indigo-700 border-indigo-200'
              }`}>
                {t.sec1LongTextBadge}
              </span>
            )}

            {/* 🎙️ زر الإملاء الصوتي */}
            <button
              type="button"
              onClick={toggleMicRecording}
              disabled={isTranscribingMic}
              className={`p-1.5 sm:px-2 rounded-xl text-xs font-bold border transition-all active:scale-95 flex items-center gap-1 shrink-0 relative ${
                isRecordingMic
                  ? 'bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-500/40 animate-pulse ring-2 ring-rose-400/60'
                  : isTranscribingMic
                  ? 'bg-amber-600 text-white border-amber-500 shadow-amber-500/30 ring-2 ring-amber-400/50'
                  : isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-750 text-slate-200 border-slate-700'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              }`}
              title={isRecordingMic ? t.micRecordStopTitle : t.micRecordBtnTitle}
            >
              {isTranscribingMic ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : isRecordingMic ? (
                <>
                  <Mic className="w-3.5 h-3.5 text-white animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                </>
              ) : (
                <Mic className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              )}
            </button>
          </div>

          {/* Flexible Ergonomic Textarea with Contained Bottom Word Counter */}
          <div className={`relative rounded-2xl border transition-all overflow-hidden flex flex-col ${
            isDarkMode ? 'bg-slate-950 border-slate-800 focus-within:border-cyan-500 focus-within:ring-2 focus-within:ring-cyan-500/20' : 'bg-slate-50/70 border-slate-200 focus-within:bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15'
          }`}>
            <InputTextArea
              ref={textAreaRef}
              value={inputText}
              onCommit={setInputText}
              placeholder={t.placeholderText}
              textClass={isDarkMode ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-800 placeholder:text-slate-400'}
              barClass={isDarkMode ? 'bg-slate-900/90 border-slate-800/80 text-slate-400' : 'bg-white/90 border-slate-200/80 text-slate-500'}
              wordLabel={t.wordCount}
              charLabel={t.charCount}
            />
          </div>

          {/* Full Literal Translation Integrity & Character Comparison Card */}
          {literalTranslateResult && (
            <div className={`p-3 rounded-2xl border transition-all animate-in fade-in slide-in-from-top-1 space-y-2 select-none ${
              literalTranslateResult.isPotentiallyIncomplete
                ? isDarkMode
                  ? 'bg-amber-950/40 border-amber-500/50 text-amber-200 shadow-md shadow-amber-950/30'
                  : 'bg-amber-50 border-amber-300 text-amber-900 shadow-sm'
                : isDarkMode
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200 shadow-sm'
                : 'bg-emerald-50/80 border-emerald-300 text-emerald-900 shadow-sm'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-base">📜</span>
                  <span className="text-xs font-black">
                    {lang === 'ar' ? 'تقرير المطابقة والترجمة الكاملة (بدون اختصار):' : 'Full Literal Translation Integrity Report:'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLiteralTranslateResult(null)}
                  className="text-xs opacity-75 hover:opacity-100 font-bold p-1"
                  title="إغلاق التقرير"
                >
                  ✕
                </button>
              </div>

              {/* Side-by-side Counters Comparison */}
              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono font-extrabold">
                <div className={`p-2.5 rounded-xl border flex flex-col ${
                  isDarkMode ? 'bg-slate-900/80 border-slate-800 text-slate-300' : 'bg-white/90 border-slate-200 text-slate-700'
                }`}>
                  <span className="text-[11px] text-gray-600 dark:text-slate-300 font-sans font-bold">📄 {lang === 'ar' ? 'النص الأصلي (المصدر):' : 'Original Text:'}</span>
                  <span className="mt-0.5">{literalTranslateResult.originalCharCount} {t.charCount} ({literalTranslateResult.originalWordCount} {t.wordCount})</span>
                </div>
                <div className={`p-2.5 rounded-xl border flex flex-col ${
                  isDarkMode ? 'bg-slate-900/80 border-slate-800 text-emerald-300' : 'bg-white/90 border-emerald-200 text-emerald-800'
                }`}>
                  <span className="text-[11px] text-gray-600 dark:text-slate-300 font-sans font-bold">🌐 {lang === 'ar' ? 'النص المترجم (النهائي):' : 'Translated Text:'}</span>
                  <span className="mt-0.5">{literalTranslateResult.translatedCharCount} {t.charCount} ({literalTranslateResult.translatedWordCount} {t.wordCount})</span>
                </div>
              </div>

              {/* Incomplete Warning if text length decreased by > 50% */}
              {literalTranslateResult.isPotentiallyIncomplete ? (
                <div className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 flex items-start gap-2 text-[11px] font-bold">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="leading-snug">{literalTranslateResult.warningMessage || (lang === 'ar' ? 'قد تكون الترجمة غير مكتملة بسبب فرق الطول الكبير مقارنة بالأصل.' : 'Translation may be incomplete due to significant length reduction.')}</p>
                    <p className="text-[10px] opacity-80 mt-0.5 font-normal">
                      {lang === 'ar' ? 'تمت معالجة النص على ' + literalTranslateResult.chunkCount + ' أجزاء لمنع أي اختصار.' : 'Processed in ' + literalTranslateResult.chunkCount + ' safe chunks.'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between text-[10px] text-emerald-600 dark:text-emerald-400 font-bold px-1">
                  <span>✓ {lang === 'ar' ? `ترجمة كاملة معتمدة بنسبة 100% (${literalTranslateResult.chunkCount} أجزاء آمنة)` : `100% Complete literal translation (${literalTranslateResult.chunkCount} chunks)`}</span>
                  <span className="font-mono">Δ {Math.round(literalTranslateResult.charDifferenceRatio * 100)}%</span>
                </div>
              )}
            </div>
          )}

          {/* Education Mode Real-time Analysis Card (عند تفعيل وضع التعليم) */}
          {isEducationMode && (
            <div className={`p-3.5 rounded-2xl border transition-all animate-in fade-in slide-in-from-top-2 space-y-3 select-none ${
              isDarkMode
                ? 'bg-gradient-to-br from-amber-950/50 via-emerald-950/30 to-slate-900 border-amber-500/50 text-slate-200 shadow-lg shadow-amber-950/20'
                : 'bg-gradient-to-br from-amber-50 via-emerald-50/70 to-slate-50 border-amber-300 text-slate-800 shadow-sm'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-xl bg-amber-500/20 text-amber-500 border border-amber-500/40 shadow-xs">
                    <GraduationCap className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="text-xs font-black block text-amber-400 dark:text-amber-300">
                      {lang === 'ar' ? 'محلل وضع التعليم والتوجيه التربوي المتقدم' : 'Advanced Educational & Hadith Engine'}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      {lang === 'ar' ? 'تخصيص التلميحات البصرية والأيقونات لجميع المشاهد' : 'Dynamic visual hints & icons customizer for scenes'}
                    </span>
                  </div>
                </div>

                <span className="self-start sm:self-auto text-[10px] font-bold px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{lang === 'ar' ? 'شارات الفيديو والتلميحات نشطة' : 'Scene Hints Active'}</span>
                </span>
              </div>

              {/* Dropdown Selector: اختيار 'نوع القيمة التربوية' (أخلاق، أحاديث، قصص...) */}
              <div className={`p-2.5 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-2.5 ${
                isDarkMode ? 'bg-slate-900/90 border-amber-500/30' : 'bg-white/90 border-amber-200 shadow-xs'
              }`}>
                <div className="flex items-center gap-2 flex-wrap">
                  <label htmlFor="hfd-edu-value-type-dropdown" className="text-xs font-black text-amber-400 dark:text-amber-300 flex items-center gap-1.5 shrink-0">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>{lang === 'ar' ? 'نوع القيمة التربوية للمشاهد:' : 'Educational Value Type:'}</span>
                  </label>

                  <div className="relative inline-block max-w-full">
                    <select
                      id="hfd-edu-value-type-dropdown"
                      value={educationValueType}
                      onChange={(e) => handleEducationValueTypeChange(e.target.value as EducationValueType)}
                      className={`max-w-full py-1.5 px-3 rounded-xl text-xs font-extrabold border transition-all cursor-pointer outline-none shadow-sm ${
                        isDarkMode
                          ? 'bg-slate-950 border-amber-500/60 text-amber-300 hover:border-amber-400 focus:ring-2 focus:ring-amber-500/30'
                          : 'bg-amber-50/50 border-amber-400 text-amber-950 hover:border-amber-500 focus:ring-2 focus:ring-amber-500/30'
                      }`}
                      title={lang === 'ar' ? 'تغيير نوع القيمة التربوية لتعديل التلميحات البصرية والأيقونات' : 'Change Educational Value Category'}
                    >
                      {EDUCATION_CATEGORIES.map((cat) => (
                        <option
                          key={cat.id}
                          value={cat.id}
                          className={isDarkMode ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-900'}
                        >
                          {lang === 'ar' ? cat.labelAr : cat.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="text-[11px] font-medium text-slate-400 dark:text-slate-300 flex items-center gap-1.5">
                  <span className="text-sm shrink-0">
                    {EDUCATION_CATEGORIES.find((c) => c.id === educationValueType)?.icon}
                  </span>
                  <span className="truncate">
                    {EDUCATION_CATEGORIES.find((c) => c.id === educationValueType)?.[lang === 'ar' ? 'descriptionAr' : 'descriptionEn']}
                  </span>
                </div>
              </div>

              {/* Dynamic Detection Tags & Scene Stats */}
              {(() => {
                const scan = educationDetector.scanFullScript(inputText, educationValueType);
                const hasFindings = scan.hadithsCount > 0 || scan.quranCount > 0 || scan.storiesCount > 0 || scan.wisdomCount > 0 || scan.valuesFound.length > 0;
                return (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {scan.hadithsCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-extrabold bg-amber-500/15 border border-amber-500/40 text-amber-400 shadow-xs">
                        📜 {scan.hadithsCount} {lang === 'ar' ? 'أحاديث وهدي نبوي' : 'Prophetic Hadiths'}
                      </span>
                    )}
                    {scan.storiesCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-extrabold bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 shadow-xs">
                        🏰 {scan.storiesCount} {lang === 'ar' ? 'قصص وعبر' : 'Stories & Parables'}
                      </span>
                    )}
                    {scan.wisdomCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-extrabold bg-purple-500/15 border border-purple-500/40 text-purple-400 shadow-xs">
                        🦉 {scan.wisdomCount} {lang === 'ar' ? 'حكم ومواعظ' : 'Wisdom & Maxims'}
                      </span>
                    )}
                    {scan.quranCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-extrabold bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 shadow-xs">
                        📖 {scan.quranCount} {lang === 'ar' ? 'شواهد قرآنية' : 'Quranic citations'}
                      </span>
                    )}
                    {scan.valuesFound.map((val, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xl text-[10px] font-bold bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 shadow-xs">
                        💎 {val}
                      </span>
                    ))}
                    {!hasFindings && (
                      <span className="text-[11px] text-slate-400 font-medium">
                        {lang === 'ar'
                          ? `التصنيف النشط: [${EDUCATION_CATEGORIES.find((c) => c.id === educationValueType)?.labelAr}] — يقوم النظام بتوليد وتعديل التلميحات البصرية والأيقونات لجميع المشاهد بناءً على هذا التصنيف.`
                          : `Active Mode: [${EDUCATION_CATEGORIES.find((c) => c.id === educationValueType)?.labelEn}] — System dynamically adjusts visual hints and icons for all scenes.`}
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          <TextEditToolbar value={inputText} onChange={setInputText} isDarkMode={isDarkMode} lang={lang} isEducationMode={isEducationMode} onToggleEducation={toggleEducationMode}>
          {/* الأزرار مرتبة حسب الوظيفة: تحرير(1-6) · إدخال(7-12) · تحويل(13-18) · تنفيذ(19-22) عبر style order داخل شبكة الشريط */}
          <div className="contents">
            {/* 1. لصق (3D Paste) */}
            <button
              type="button"
              style={{ order: 7 }} data-r="in"
              onClick={handlePaste}
              className={`min-h-[54px] sm:min-h-[58px] py-1 gap-0.5 rounded-2xl border flex flex-col items-center justify-center transition-all active:scale-95 shadow-sm ${
                isDarkMode
                  ? 'bg-slate-800/90 hover:bg-slate-750 border-slate-700'
                  : 'bg-slate-100 hover:bg-slate-200/90 border-slate-200'
              }`}
              title={lang === 'ar' ? 'لصق النص من الحافظة' : 'Paste from clipboard'}
            >
              <Icon3DPaste />
              <span className="text-[10px] font-bold leading-none">{lbl('لصق', 'Coller', 'Paste')}</span>
            </button>

            {/* 2. نسخ (3D Copy) */}
            <button
              type="button"
              style={{ order: 9 }} data-r="in"
              onClick={handleCopy}
              className={`min-h-[54px] sm:min-h-[58px] py-1 gap-0.5 rounded-2xl border flex flex-col items-center justify-center transition-all active:scale-95 shadow-sm ${
                isDarkMode
                  ? 'bg-slate-800/90 hover:bg-slate-750 border-slate-700'
                  : 'bg-slate-100 hover:bg-slate-200/90 border-slate-200'
              }`}
              title={lang === 'ar' ? 'نسخ النص الحالي' : 'Copy current text'}
            >
              <Icon3DCopy isCopied={copiedSuccess} />
              <span className="text-[10px] font-bold leading-none">{lbl('نسخ', 'Copier', 'Copy')}</span>
            </button>

            {/* 3. ترجمة (3D Translate) */}
            <button
              type="button"
              style={{ order: 13 }} data-r="tr"
              onClick={() => setShowTranslateOptions(!showTranslateOptions)}
              disabled={isTranslating}
              className={`min-h-[54px] sm:min-h-[58px] py-1 gap-0.5 rounded-2xl border flex flex-col items-center justify-center transition-all active:scale-95 shadow-sm disabled:opacity-50 ${
                showTranslateOptions
                  ? 'bg-emerald-600 border-emerald-500 ring-2 ring-emerald-500/50'
                  : isDarkMode
                  ? 'bg-emerald-950/60 hover:bg-emerald-900/60 border-emerald-800/60'
                  : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200/80'
              }`}
              title={lang === 'ar' ? 'الترجمة الفورية' : 'Instant Translation'}
            >
              {isTranslating ? (
                <div className="w-5 h-5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin shrink-0" />
              ) : (
                <Icon3DTranslate />
              )}
              <span className="text-[10px] font-bold leading-none">{lbl('ترجمة', 'Traduire', 'Translate')}</span>
            </button>

            {/* 4. توليد المشاهد (3D Generate Scenes) */}
            <button
              type="button"
              onClick={() => {
                openStep('scenes');
                if (isGeneratingScenes || sceneItems.length > 0) {
                  setTimeout(() => document.getElementById('hfd-scene-album')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
                } else {
                  setShowImageGenSheet(true);
                }
              }}
              disabled={sceneItems.length === 0 && !isGeneratingScenes && !inputText.trim()}
              style={{
                order: 20,
                gridColumn: 'span 2',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                ...(isGeneratingScenes
                  ? {
                      background: 'rgba(168, 85, 247, 0.25)',
                      border: '1px solid rgba(192, 132, 252, 0.9)',
                      boxShadow: '0 0 18px rgba(168, 85, 247, 0.55), inset 0 2px 4px rgba(255, 255, 255, 0.6)'
                    }
                  : isSceneGenSuccess
                  ? {
                      background: 'rgba(16, 185, 129, 0.28)',
                      border: '1px solid rgba(52, 211, 153, 0.95)',
                      boxShadow: '0 0 18px rgba(16, 185, 129, 0.55), inset 0 2px 4px rgba(255, 255, 255, 0.7)'
                    }
                  : sceneItems.length > 0
                  ? {
                      background: 'rgba(6, 182, 212, 0.22)',
                      border: '1px solid rgba(34, 211, 238, 0.85)',
                      boxShadow: '0 0 16px rgba(6, 182, 212, 0.45), inset 0 2px 4px rgba(255, 255, 255, 0.5)'
                    }
                  : {})
              }}
              className={`min-h-[54px] sm:min-h-[58px] py-1 gap-0.5 rounded-2xl border flex flex-col items-center justify-center transition-all active:scale-95 shadow-sm disabled:opacity-50 relative ${
                isGeneratingScenes
                  ? 'ring-2 ring-purple-400 animate-pulse'
                  : isSceneGenSuccess
                  ? 'ring-2 ring-emerald-400 bg-emerald-950/80 border-emerald-400 text-emerald-300'
                  : sceneItems.length > 0
                  ? isDarkMode ? 'bg-cyan-950/80 border-cyan-500' : 'bg-cyan-50 border-cyan-300 text-cyan-900'
                  : isDarkMode
                  ? 'bg-purple-950/60 hover:bg-purple-900/60 border-purple-800/60'
                  : 'bg-purple-50 hover:bg-purple-100 border-purple-200/80'
              }`}
              title={
                isGeneratingScenes 
                  ? (lang === 'ar' ? `جارٍ التوليد والمزامنة... (${sceneProgressInfo || '1/?'})` : `Generating & Syncing... (${sceneProgressInfo})`)
                  : isSceneGenSuccess
                  ? (lang === 'ar' ? 'تم التوليد والمزامنة بنجاح! ✓' : 'Generated & Synced Successfully! ✓')
                  : (lang === 'ar' ? 'توليد مشاهد متزامنة (15 ثانية لكل مشهد)' : 'Generate Scene Sequence (15s)')
              }
            >
              {isGeneratingScenes ? (
                <div className="flex items-center gap-1">
                  <div className="w-5 h-5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin shrink-0" />
                  {sceneProgressInfo && (
                    <span className="text-[9px] font-black text-purple-300 font-mono hidden xs:inline">{sceneProgressInfo}</span>
                  )}
                </div>
              ) : isSceneGenSuccess ? (
                <div className="flex items-center justify-center animate-in zoom-in duration-200">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                </div>
              ) : (
                <Icon3DGenerate />
              )}
              <span className="text-[10px] font-bold leading-none">{lbl('توليد', 'Générer', 'Generate')}</span>
            </button>

            {/* 5. مسح (3D Clear) */}
            <button
              type="button"
              style={{ order: 10 }} data-r="in"
              onClick={handleClear}
              className={`min-h-[54px] sm:min-h-[58px] py-1 gap-0.5 rounded-2xl border flex flex-col items-center justify-center transition-all active:scale-95 shadow-sm ${
                isDarkMode
                  ? 'bg-rose-950/40 hover:bg-rose-900/50 border-rose-800/60'
                  : 'bg-rose-50 hover:bg-rose-100 border-rose-200/80'
              }`}
              title={lang === 'ar' ? 'مسح وتفريغ الصندوق' : 'Clear input text'}
            >
              <Icon3DClear />
              <span className="text-[10px] font-bold leading-none">{lbl('مسح', 'Effacer', 'Clear')}</span>
            </button>
          </div>

          {/* 3D Glassmorphism Cooldown Countdown Banner */}
          {sceneCooldownSeconds !== null && (
            <div 
              style={{
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                boxShadow: '0 8px 24px rgba(245, 158, 11, 0.15), inset 0 2px 4px rgba(255, 255, 255, 0.3)'
              }}
              className="p-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 text-amber-200 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-1"
            >
              <div className="flex items-center gap-2">
                <span className="text-base animate-bounce">⏳</span>
                <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                  {lang === 'ar' 
                    ? `السيرفر مشغول، سيتم استكمال توليد بقية المشاهد تلقائياً خلال ${sceneCooldownSeconds} ثوانٍ...`
                    : `Server busy, resuming remaining scene generation in ${sceneCooldownSeconds}s...`}
                </p>
              </div>
              <div className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center shrink-0 shadow-sm animate-pulse">
                {sceneCooldownSeconds}
              </div>
            </div>
          )}

          {/* نافذة الترجمة المستقلة (اختيار المحرك، فورية/كاملة، إيقاف، مقارنة) */}
          <TranslateModal
            isOpen={showTranslateOptions}
            onClose={() => setShowTranslateOptions(false)}
            lang={lang}
            isDarkMode={isDarkMode}
            getText={() => inputText}
            onApply={(txt, target) => {
              setInputText(txt);
              if (target === 'fr') setSelectedDialect('fr');
              else if (target === 'ar_morocco') setSelectedDialect('ar_morocco');
              else if (target === 'ar_egypt') setSelectedDialect('ar_egypt');
              else if (target === 'ar_saudi') setSelectedDialect('ar_saudi');
              else if (target === 'ar_standard') setSelectedDialect('ar_standard');
              try {
                const cur = localStorage.getItem('hfd_autosave_state');
                const parsed = cur ? JSON.parse(cur) : {};
                parsed.inputText = txt;
                parsed.savedAt = Date.now();
                localStorage.setItem('hfd_autosave_state', JSON.stringify(parsed));
              } catch { /* ignore */ }
            }}
          />

          {/* Advanced 3D Features Grid (رابط ذكي، استيراد، لهجة/لغة، كاميرا OCR، تأليف حوار) */}
          <div className={`contents ${
            isDarkMode ? 'border-slate-800/80' : 'border-slate-200/80'
          }`}>
            {/* 1. رابط ذكي (3D Multi-Platform Link) */}
            <button
              type="button"
              style={{ order: 17 }} data-r="tr"
              onClick={() => setIsMultiPlatformModalOpen(true)}
              disabled={isMultiPlatformTranscribing}
              className={`min-h-[54px] sm:min-h-[58px] py-1 gap-0.5 rounded-2xl border flex flex-col items-center justify-center transition-all active:scale-95 shadow-sm disabled:opacity-60 ${
                isDarkMode
                  ? 'bg-rose-950/60 hover:bg-rose-900/60 border-rose-800/60'
                  : 'bg-rose-50 hover:bg-rose-100 border-rose-200/80'
              }`}
              title={lang === 'ar' ? 'استيراد من الروابط الذكية (YouTube, TikTok, Reels, Facebook, Spotify)' : 'Multi-Platform Smart Import'}
            >
              {isMultiPlatformTranscribing ? (
                <div className="w-5 h-5 border-2 border-rose-400 border-t-transparent rounded-full animate-spin shrink-0" />
              ) : (
                <Icon3DLink />
              )}
              <span className="text-[10px] font-bold leading-none">{lbl('روابط', 'Liens', 'Links')}</span>
            </button>

            {/* 2. استيراد ملف (3D Import PDF/TXT) */}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                saveCurrentStateToLocalStorage();
                docInputRef.current?.click();
              }}
              style={{ order: 8 }} data-r="in"
              disabled={isFileImporting}
              className={`min-h-[54px] sm:min-h-[58px] py-1 gap-0.5 rounded-2xl border flex flex-col items-center justify-center transition-all active:scale-95 shadow-sm disabled:opacity-60 ${
                isDarkMode
                  ? 'bg-cyan-950/60 hover:bg-cyan-900/60 border-cyan-800/60'
                  : 'bg-cyan-50 hover:bg-cyan-100 border-cyan-200/80'
              }`}
              title={lang === 'ar' ? 'استيراد مستند (PDF / TXT / DOCX)' : 'Import Document File'}
            >
              {isFileImporting ? (
                <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin shrink-0" />
              ) : (
                <Icon3DImport />
              )}
              <span className="text-[10px] font-bold leading-none">{lbl('استيراد', 'Importer', 'Import')}</span>
            </button>

            {/* 3. لغة ولهجة النطق (3D Globe Selector) */}
            <div style={{ order: 16 }} data-r="tr" className={`relative min-h-[54px] sm:min-h-[58px] py-1 gap-0.5 rounded-2xl border flex flex-col items-center justify-center transition-all shadow-sm cursor-pointer overflow-hidden ${
              isDarkMode
                ? 'bg-blue-950/60 hover:bg-blue-900/60 border-blue-800/60'
                : 'bg-blue-50 hover:bg-blue-100 border-blue-200/80'
            }`}>
              <Icon3DGlobe />
              <span className="text-[10px] font-bold font-extrabold leading-none truncate max-w-full px-0.5">{String(currentDialectLabel).split(/[\s(·\-–]/)[0]}</span>
              <select
                value={selectedDialect}
                onChange={(e) => setSelectedDialect(e.target.value as any)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base"
                title={lang === 'ar' ? 'تغيير لغة ولهجة النطق' : 'Select Dialect / Language'}
              >
                <option value="ar_standard">{t.dialects.ar_standard}</option>
                <option value="ar_morocco">{t.dialects.ar_morocco}</option>
                <option value="ar_egypt">{t.dialects.ar_egypt}</option>
                <option value="ar_saudi">{t.dialects.ar_saudi}</option>
                <option value="fr">{t.dialects.fr}</option>
                <option value="en">{t.dialects.en}</option>
                <option value="nl_be">{t.dialects.nl_be}</option>
                <option value="ai_auto">{t.dialects.ai_auto}</option>
              </select>
            </div>

            {/* 4. كاميرا OCR (3D Camera OCR) */}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                saveCurrentStateToLocalStorage();
                imageInputRef.current?.click();
              }}
              style={{ order: 18 }} data-r="tr"
              disabled={isOcrProcessing}
              className={`min-h-[54px] sm:min-h-[58px] py-1 gap-0.5 rounded-2xl border flex flex-col items-center justify-center transition-all active:scale-95 shadow-sm disabled:opacity-60 ${
                isDarkMode
                  ? 'bg-indigo-950/60 hover:bg-indigo-900/60 border-indigo-800/60'
                  : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200/80'
              }`}
              title={lang === 'ar' ? 'قراءة واستخراج النص بالكاميرا (OCR)' : 'Camera OCR Scanner'}
            >
              {isOcrProcessing ? (
                <div className="w-5 h-5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin shrink-0" />
              ) : (
                <Icon3DCamera />
              )}
              <span className="text-[10px] font-bold leading-none">{lbl('كاميرا', 'Caméra', 'Camera')}</span>
            </button>

            {/* 5. تأليف حوار (3D Dialogue Composer) */}
            <button
              type="button"
              style={{ order: 14 }} data-r="tr"
              onClick={() => setIsDialogueModalOpen(true)}
              className={`min-h-[54px] sm:min-h-[58px] py-1 gap-0.5 rounded-2xl border flex flex-col items-center justify-center transition-all active:scale-95 shadow-sm ${
                isDarkMode
                  ? 'bg-purple-950/60 hover:bg-purple-900/60 border-purple-800/60'
                  : 'bg-purple-50 hover:bg-purple-100 border-purple-200/80'
              }`}
              title={lang === 'ar' ? 'تأليف وسيناريو حوار صوتي ذكي' : 'Compose Dialogue Script'}
            >
              <Icon3DDialogue />
              <span className="text-[10px] font-bold leading-none">{lbl('حوار', 'Dialogue', 'Dialogue')}</span>
            </button>

            {/* 6. الدبلجة (نافذة مستقلة) */}
            <button
              type="button"
              style={{ order: 15 }} data-r="tr"
              onClick={() => setIsDubOpen(true)}
              className={`min-h-[54px] sm:min-h-[58px] py-1 gap-0.5 rounded-2xl border flex flex-col items-center justify-center transition-all active:scale-95 shadow-sm ${
                isDarkMode
                  ? 'bg-orange-950/60 hover:bg-orange-900/60 border-orange-800/60'
                  : 'bg-orange-50 hover:bg-orange-100 border-orange-200/80'
              }`}
              title={lang === 'ar' ? 'الدبلجة: ترجمة بنفس المدة وصوت مطابق للتوقيت' : 'Dubbing'}
            >
              <Icon3DDub />
              <span className="text-[10px] font-bold leading-none">{lbl('دبلجة', 'Doublage', 'Dubbing')}</span>
            </button>

            {/* توليد الصوت: ينقلنا إلى القسم ٢ (شخصية المعلق وإعدادات التوليد) دون أي طلب */}
            <button
              type="button"
              style={{ order: 19, gridColumn: 'span 2' }} data-r="ex"
              onClick={() => { openStep('voice'); setTimeout(() => document.getElementById('hfd-voice-engine')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); }}
              className={`min-h-[54px] sm:min-h-[58px] py-1 gap-0.5 rounded-2xl border flex flex-col items-center justify-center transition-all active:scale-95 shadow-sm ${
                isDarkMode
                  ? 'bg-amber-950/60 hover:bg-amber-900/60 border-amber-700/60'
                  : 'bg-amber-50 hover:bg-amber-100 border-amber-300/80'
              }`}
              title={lang === 'ar' ? 'محرك الصوت: تلقائي / مجاني / Gemini + توليد الصوت' : 'Voice engine & generation'}
            >
              <span className="text-2xl leading-none">🎵</span>
              <span className="text-[10px] font-bold leading-none">{lbl('توليد الصوت', 'Générer la voix', 'Generate voice')}</span>
            </button>
          </div>
          </TextEditToolbar>

          {/* Hidden File Inputs for Camera OCR and Document Import with Explicit Prevent-Default */}
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            style={{ display: 'none' }}
            onChange={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleOcrFileChange(e);
            }}
          />
          <input
            ref={docInputRef}
            type="file"
            accept=".json,.pdf,.txt,.docx,.doc,.srt,.vtt,.mp3,.wav,.ogg,.m4a,.aac,audio/*,application/json,text/plain,application/pdf"
            className="hidden"
            style={{ display: 'none' }}
            onChange={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleDocFileChange(e);
            }}
          />
          </StepCard>
        </section>

        {/* ========================================================================= */}
        {/* 2. SECTION 2: التحكم الرشيق ونظام الموسيقى الذكي الاختياري                  */}
        {/* ========================================================================= */}
        <section className="space-y-3">
          <StepCard id="voice" icon="🎙️" anchor="hfd-voice-sec" isDarkMode={isDarkMode} title={lang === 'ar' ? 'الصوت' : 'Voice'}
            summary={voiceResult ? (lang === 'ar' ? '✓ الصوت جاهز' : '✓ Voice ready') : (lang === 'ar' ? 'لم يُولَّد بعد' : 'not generated')}>

          <VTabBar group="voice" isDarkMode={isDarkMode} tabs={[
            ['v', lang === 'ar' ? '🎙 الصوت' : '🎙 Voice', (clonedVoiceSample ? (lang === 'ar' ? 'استنساخ' : 'Clone') : ({ auto: lang === 'ar' ? 'آلي' : 'Auto', man: lang === 'ar' ? 'رجل' : 'Man', woman: lang === 'ar' ? 'امرأة' : 'Woman', child: lang === 'ar' ? 'طفل' : 'Child', cartoon: lang === 'ar' ? 'كرتون' : 'Cartoon' } as Record<string, string>)[selectedVoicePersona] || '') + ' · ' + (voiceEngine === 'gemini' ? 'Gemini' : voiceEngine === 'auto' ? (lang === 'ar' ? 'تلقائي' : 'Auto') : (lang === 'ar' ? 'مجاني' : 'Free'))],
            ['p', lang === 'ar' ? '🎛 الأداء' : '🎛 Delivery', speed + 'x · ' + enthusiasm + ' · ' + voiceDepth],
            ['a', lang === 'ar' ? '🎼 الأجواء' : '🎼 Ambience', (bgMusicEnabled ? '🎵' : '') + (enableAutoSfx ? '🔔' : '') || (lang === 'ar' ? 'بلا' : 'None')],
            ['m', lang === 'ar' ? '🔊 المزيج' : '🔊 Mix', '✨ ' + [enableVocalClarity, enableBassBoost, enableStudioReverb, enableEloquenceEnhancer].filter(Boolean).length + '/4']
          ]} />
          <VPane group="voice" id="v" className="space-y-3.5">
          {/* 3D Glassmorphism Persona & Voice Cloning Suite */}
          <div className="space-y-2 select-none">
            <div className="flex items-center justify-between px-1">
              <span className={`text-[13px] sm:text-sm font-black flex items-center gap-1.5 ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                <span className="text-xs">🎙️</span>
                <span>{lang === 'ar' ? 'شخصية المعلق واستنساخ الصوت:' : 'Speaker Persona & Voice Cloning:'}</span>
              </span>
              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${isDarkMode ? 'text-cyan-300 bg-cyan-950/60 border-cyan-800/50' : 'text-blue-700 bg-blue-50 border-blue-200'}`}>
                {clonedVoiceSample
                  ? (lang === 'ar' ? '⚡ بصمة مخصصة' : '⚡ Cloned Voice')
                  : selectedVoicePersona === 'auto'
                  ? (lang === 'ar' ? '🤖 تلقائي' : '🤖 Auto')
                  : selectedVoicePersona === 'man'
                  ? (lang === 'ar' ? '👨 رجل' : '👨 Man')
                  : selectedVoicePersona === 'woman'
                  ? (lang === 'ar' ? '👩 امرأة' : '👩 Woman')
                  : selectedVoicePersona === 'child'
                  ? (lang === 'ar' ? '👶 طفل' : '👶 Child')
                  : (lang === 'ar' ? '🦊 كرتوني' : '🦊 Cartoon')}
              </span>
            </div>

            {/* 6 Glassmorphic 3D Persona & Voice Cloning Buttons in a Single Row */}
            <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
              {/* 1. Auto */}
              <button
                type="button"
                onClick={() => {
                  setSelectedVoicePersona('auto');
                  setClonedVoiceSample(null);
                }}
                style={{
                  width: '100%',
                  height: '44px',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  ...(selectedVoicePersona === 'auto' && !clonedVoiceSample
                    ? {
                        background: 'rgba(59, 130, 246, 0.22)',
                        border: '1px solid rgba(96, 165, 250, 0.9)',
                        boxShadow: '0 0 16px rgba(59, 130, 246, 0.65), 0 8px 32px 0 rgba(31, 38, 135, 0.2), inset 0 2px 5px rgba(255, 255, 255, 0.8)'
                      }
                    : isDarkMode
                    ? {
                        background: 'rgba(15, 23, 42, 0.65)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.4), inset 0 1.5px 3px rgba(255, 255, 255, 0.15)'
                      }
                    : {
                        background: 'rgba(255, 255, 255, 0.45)',
                        border: '1px solid rgba(255, 255, 255, 0.65)',
                        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.12), inset 0 2px 4px rgba(255, 255, 255, 0.6)'
                      })
                }}
                className={`rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-95 ${
                  selectedVoicePersona === 'auto' && !clonedVoiceSample ? 'scale-105 ring-2 ring-blue-400/60' : 'hover:scale-102'
                }`}
                title={lang === 'ar' ? 'تلقائي (حسب سياق النص)' : 'Auto (Context-Aware)'}
              >
                <Icon3DAutoPersona />
              </button>

              {/* 2. Man */}
              <button
                type="button"
                onClick={() => {
                  setSelectedVoicePersona('man');
                  setClonedVoiceSample(null);
                }}
                style={{
                  width: '100%',
                  height: '44px',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  ...(selectedVoicePersona === 'man' && !clonedVoiceSample
                    ? {
                        background: 'rgba(59, 130, 246, 0.22)',
                        border: '1px solid rgba(96, 165, 250, 0.9)',
                        boxShadow: '0 0 16px rgba(59, 130, 246, 0.65), 0 8px 32px 0 rgba(31, 38, 135, 0.2), inset 0 2px 5px rgba(255, 255, 255, 0.8)'
                      }
                    : isDarkMode
                    ? {
                        background: 'rgba(15, 23, 42, 0.65)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.4), inset 0 1.5px 3px rgba(255, 255, 255, 0.15)'
                      }
                    : {
                        background: 'rgba(255, 255, 255, 0.45)',
                        border: '1px solid rgba(255, 255, 255, 0.65)',
                        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.12), inset 0 2px 4px rgba(255, 255, 255, 0.6)'
                      })
                }}
                className={`rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-95 ${
                  selectedVoicePersona === 'man' && !clonedVoiceSample ? 'scale-105 ring-2 ring-blue-400/60' : 'hover:scale-102'
                }`}
                title={lang === 'ar' ? 'معلق رجل (نبرة عميقة وإذاعية)' : 'Male Narrator'}
              >
                <Icon3DManPersona />
              </button>

              {/* 3. Woman */}
              <button
                type="button"
                onClick={() => {
                  setSelectedVoicePersona('woman');
                  setClonedVoiceSample(null);
                }}
                style={{
                  width: '100%',
                  height: '44px',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  ...(selectedVoicePersona === 'woman' && !clonedVoiceSample
                    ? {
                        background: 'rgba(236, 72, 153, 0.22)',
                        border: '1px solid rgba(244, 114, 182, 0.9)',
                        boxShadow: '0 0 16px rgba(236, 72, 153, 0.65), 0 8px 32px 0 rgba(190, 24, 93, 0.2), inset 0 2px 5px rgba(255, 255, 255, 0.8)'
                      }
                    : isDarkMode
                    ? {
                        background: 'rgba(15, 23, 42, 0.65)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.4), inset 0 1.5px 3px rgba(255, 255, 255, 0.15)'
                      }
                    : {
                        background: 'rgba(255, 255, 255, 0.45)',
                        border: '1px solid rgba(255, 255, 255, 0.65)',
                        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.12), inset 0 2px 4px rgba(255, 255, 255, 0.6)'
                      })
                }}
                className={`rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-95 ${
                  selectedVoicePersona === 'woman' && !clonedVoiceSample ? 'scale-105 ring-2 ring-pink-400/60' : 'hover:scale-102'
                }`}
                title={lang === 'ar' ? 'معلقة امرأة (نبرة واضحة ونقية)' : 'Female Narrator'}
              >
                <Icon3DWomanPersona />
              </button>

              {/* 4. Child */}
              <button
                type="button"
                onClick={() => {
                  setSelectedVoicePersona('child');
                  setClonedVoiceSample(null);
                }}
                style={{
                  width: '100%',
                  height: '44px',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  ...(selectedVoicePersona === 'child' && !clonedVoiceSample
                    ? {
                        background: 'rgba(245, 158, 11, 0.22)',
                        border: '1px solid rgba(251, 191, 36, 0.9)',
                        boxShadow: '0 0 16px rgba(245, 158, 11, 0.65), 0 8px 32px 0 rgba(180, 83, 9, 0.2), inset 0 2px 5px rgba(255, 255, 255, 0.8)'
                      }
                    : isDarkMode
                    ? {
                        background: 'rgba(15, 23, 42, 0.65)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.4), inset 0 1.5px 3px rgba(255, 255, 255, 0.15)'
                      }
                    : {
                        background: 'rgba(255, 255, 255, 0.45)',
                        border: '1px solid rgba(255, 255, 255, 0.65)',
                        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.12), inset 0 2px 4px rgba(255, 255, 255, 0.6)'
                      })
                }}
                className={`rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-95 ${
                  selectedVoicePersona === 'child' && !clonedVoiceSample ? 'scale-105 ring-2 ring-amber-400/60' : 'hover:scale-102'
                }`}
                title={lang === 'ar' ? 'صوت طفل (نبرة مرحة وحيوية)' : 'Child Voice'}
              >
                <Icon3DChildPersona />
              </button>

              {/* 5. Cartoon */}
              <button
                type="button"
                onClick={() => {
                  setSelectedVoicePersona('cartoon');
                  setClonedVoiceSample(null);
                }}
                style={{
                  width: '100%',
                  height: '44px',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  ...(selectedVoicePersona === 'cartoon' && !clonedVoiceSample
                    ? {
                        background: 'rgba(249, 115, 22, 0.22)',
                        border: '1px solid rgba(251, 146, 60, 0.9)',
                        boxShadow: '0 0 16px rgba(249, 115, 22, 0.65), 0 8px 32px 0 rgba(194, 65, 12, 0.2), inset 0 2px 5px rgba(255, 255, 255, 0.8)'
                      }
                    : isDarkMode
                    ? {
                        background: 'rgba(15, 23, 42, 0.65)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.4), inset 0 1.5px 3px rgba(255, 255, 255, 0.15)'
                      }
                    : {
                        background: 'rgba(255, 255, 255, 0.45)',
                        border: '1px solid rgba(255, 255, 255, 0.65)',
                        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.12), inset 0 2px 4px rgba(255, 255, 255, 0.6)'
                      })
                }}
                className={`rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-95 ${
                  selectedVoicePersona === 'cartoon' && !clonedVoiceSample ? 'scale-105 ring-2 ring-orange-400/60' : 'hover:scale-102'
                }`}
                title={lang === 'ar' ? 'صوت كرتوني (نبرة درامية مبهجة)' : 'Cartoon Voice'}
              >
                <Icon3DCartoonPersona />
              </button>

              {/* 6. Voice Clone */}
              <button
                type="button"
                onClick={() => setIsVoiceCloneModalOpen(true)}
                style={{
                  width: '100%',
                  height: '44px',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  ...(clonedVoiceSample
                    ? {
                        background: 'rgba(16, 185, 129, 0.25)',
                        border: '1px solid rgba(52, 211, 153, 0.9)',
                        boxShadow: '0 0 16px rgba(16, 185, 129, 0.65), 0 8px 32px 0 rgba(4, 120, 87, 0.2), inset 0 2px 5px rgba(255, 255, 255, 0.8)'
                      }
                    : isDarkMode
                    ? {
                        background: 'rgba(15, 23, 42, 0.65)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.4), inset 0 1.5px 3px rgba(255, 255, 255, 0.15)'
                      }
                    : {
                        background: 'rgba(255, 255, 255, 0.45)',
                        border: '1px solid rgba(255, 255, 255, 0.65)',
                        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.12), inset 0 2px 4px rgba(255, 255, 255, 0.6)'
                      })
                }}
                className={`rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-95 ${
                  clonedVoiceSample ? 'scale-105 ring-2 ring-emerald-400/60' : 'hover:scale-102'
                }`}
                title={lang === 'ar' ? 'استنساخ الصوت عبر عينة صوتية أو ميكروفون' : 'AI Voice Cloning'}
              >
                <Icon3DVoiceClone isCloned={!!clonedVoiceSample} />
              </button>
            </div>

            <PersonaLabels selected={selectedVoicePersona} cloned={!!clonedVoiceSample} ar={lang === 'ar'} isDarkMode={isDarkMode} />
            {/* Active Cloned Voice Info Pill */}
            {clonedVoiceSample && (
              <div
                style={{
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  background: isDarkMode ? 'rgba(6, 78, 59, 0.4)' : 'rgba(209, 250, 229, 0.8)',
                  border: '1px solid rgba(52, 211, 153, 0.4)'
                }}
                className="px-3 py-1.5 rounded-xl flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 animate-in fade-in shadow-xs"
              >
                <span className="truncate">
                  🎙️ {lang === 'ar' ? `بصمة الصوت النشطة: ${clonedVoiceSample.name} (${clonedVoiceSample.profile.timbreDescription})` : `Active Clone: ${clonedVoiceSample.name}`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setClonedVoiceSample(null);
                    showToast(lang === 'ar' ? 'تم إلغاء بصمة الصوت والرجوع للمعلق الافتراضي' : 'Reverted to default voice persona');
                  }}
                  className="text-rose-400 hover:text-rose-600 dark:hover:text-rose-300 text-xs px-1 font-bold"
                  title="Remove Clone"
                >
                  ✕
                </button>
              </div>
            )}
          </div>

          <VoiceEngineRow engine={voiceEngine} setEngine={setVoiceEngine} onImport={handleImportVoice} onStop={handleStopGenerate} generating={isGenerating} server={ttsServer} setServer={setTtsServer} ar={lang === 'ar'} isDarkMode={isDarkMode} />
          <VoiceExtras engine={voiceEngine} pick={edgePick} setPick={setEdgePick} ar={lang === 'ar'} isDarkMode={isDarkMode} server={ttsServer} />
          <SpeakersPanel text={inputText} server={ttsServer} engine={voiceEngine} target={edgePick?.target || (selectedDialect === 'ai_auto' ? 'ar_standard' : selectedDialect)} ar={lang === 'ar'} isDarkMode={isDarkMode} />

          </VPane>
          <VPane group="voice" id="p" className="space-y-3.5">
          <VoiceQuickPresets speed={speed} enthusiasm={enthusiasm} depth={voiceDepth} setSpeed={setSpeed} setEnthusiasm={setEnthusiasm} setDepth={setVoiceDepth} setPersona={setSelectedVoicePersona} onTemplate={setActiveTpl} inputText={inputText} ar={lang === 'ar'} isDarkMode={isDarkMode} />
          <div className="text-[11px] font-black opacity-80 px-0.5">{lang === 'ar' ? '🎛️ ضبط الأداء الصوتي (السرعة · الحماس · العمق)' : '🎛️ Voice Adjustment Settings'}</div>
          {/* 3 Smooth Sliders */}
          <div className={`space-y-4 p-3.5 sm:p-4 rounded-2xl border transition-colors ${
            isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50/70 border-slate-100'
          }`}>
            
            {/* Slider 1: Speaking Speed (سرعة الإلقاء) */}
            <div className="space-y-1.5">
              <div className={`flex flex-wrap gap-y-1.5 gap-x-2 justify-between items-center text-xs font-bold ${
                isDarkMode ? 'text-slate-300' : 'text-slate-700'
              }`}>
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <Zap className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span>{t.speedLabel}</span>
                </span>
                <span className={`font-mono font-extrabold px-2.5 py-0.5 rounded-lg text-[11px] shadow-xs border whitespace-nowrap ${
                  isDarkMode ? 'text-cyan-400 bg-cyan-950/80 border-cyan-800/40' : 'text-blue-600 bg-blue-50 border-blue-200/80'
                }`}>
                  <span className="inline-block min-w-[88px] text-center tabular-nums">{getSpeedLabel(speed)}</span>
                </span>
              </div>
              <VoiceSliderRow value={speed} onSet={setSpeed} min={0.5} max={2} sliderStep={0.05} btnStep={0.05} chips={[0.75, 1, 1.25, 1.5]} defaultValue={1} color="blue" fill="#3b82f6" isDarkMode={isDarkMode} ar={lang === 'ar'} name={lang === 'ar' ? 'السرعة' : 'speed'} fmt={(v) => `${v}x`} />
              <div className={`flex justify-between items-center text-[11px] font-bold select-none px-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                <span>0.5x {t.speedSlow}</span>
                <span>2.0x {t.speedDynamic}</span>
              </div>
            </div>

            <AdvancedFold ar={lang === 'ar'} isDarkMode={isDarkMode} summary={`${enthusiasm}% · ${voiceDepth}%`}>
            {/* Slider 2: Energy & Enthusiasm (نبرة الحماس والشغف) */}
            <div className={`space-y-1.5 pt-2 border-t ${
              isDarkMode ? 'border-slate-800' : 'border-slate-200/60'
            }`}>
              <div className={`flex flex-wrap gap-y-1.5 gap-x-2 justify-between items-center text-xs font-bold ${
                isDarkMode ? 'text-slate-300' : 'text-slate-700'
              }`}>
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <Sliders className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span>{t.enthusiasmLabel}</span>
                </span>
                <span className={`font-bold px-2.5 py-0.5 rounded-lg text-[11px] shadow-xs border whitespace-nowrap ${
                  isDarkMode ? 'text-indigo-300 bg-indigo-950/80 border-indigo-800/40' : 'text-indigo-700 bg-indigo-50 border-indigo-200/80'
                }`}>
                  <span className="inline-block min-w-[110px] text-center tabular-nums">{enthusiasm}% {getEnthusiasmLabel(enthusiasm)}</span>
                </span>
              </div>
              <VoiceSliderRow value={enthusiasm} onSet={setEnthusiasm} min={0} max={100} sliderStep={1} btnStep={5} chips={[0, 25, 50, 75, 100]} defaultValue={50} color="indigo" fill="#6366f1" isDarkMode={isDarkMode} ar={lang === 'ar'} name={lang === 'ar' ? 'الحماس' : 'enthusiasm'} fmt={(v) => `${v}%`} />
              <div className={`flex justify-between items-center text-[11px] font-bold select-none px-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                <span className="whitespace-nowrap">0% {stripEmoji(t.enthusiasmCalm)}</span>
                <span className="whitespace-nowrap">100% {stripEmoji(t.enthusiasmHigh)}</span>
              </div>
            </div>

            {/* Slider 3: Voice Depth & Resonance (ضخامة الصوت والعمق) */}
            <div className={`space-y-1.5 pt-2 border-t ${
              isDarkMode ? 'border-slate-800' : 'border-slate-200/60'
            }`}>
              <div className={`flex flex-wrap gap-y-1.5 gap-x-2 justify-between items-center text-xs font-bold ${
                isDarkMode ? 'text-slate-300' : 'text-slate-700'
              }`}>
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <Volume2 className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                  <span>{t.voiceDepthLabel}</span>
                </span>
                <span className={`font-bold px-2.5 py-0.5 rounded-lg text-[11px] shadow-xs border whitespace-nowrap ${
                  isDarkMode ? 'text-cyan-300 bg-cyan-950/80 border-cyan-800/40' : 'text-cyan-700 bg-cyan-50 border-cyan-200/80'
                }`}>
                  <span className="inline-block min-w-[110px] text-center tabular-nums">{voiceDepth}% {getVoiceDepthLabel(voiceDepth)}</span>
                </span>
              </div>
              <VoiceSliderRow value={voiceDepth} onSet={setVoiceDepth} min={0} max={100} sliderStep={1} btnStep={5} chips={[0, 25, 50, 75, 100]} defaultValue={50} color="cyan" fill="#06b6d4" isDarkMode={isDarkMode} ar={lang === 'ar'} name={lang === 'ar' ? 'العمق' : 'depth'} fmt={(v) => `${v}%`} />
              <div className={`flex justify-between items-center text-[11px] font-bold select-none px-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                <span>0% {t.depthNatural}</span>
                <span>100% {t.depthCinematic}</span>
              </div>
            </div>
            </AdvancedFold>

            <VoiceSampleButton
              onSample={handleVoiceSample}
              cacheKey={`${selectedVoicePersona}:${selectedDialect}:${speed}:${enthusiasm}:${voiceDepth}:${activeTpl || ''}:${voiceEngine}:${edgePick?.target || ''}:${edgePick?.voice || ''}:${ttsServer}:${clonedVoiceSample?.id || ''}:${sampleFirst()}`}
              ar={lang === 'ar'}
              isDarkMode={isDarkMode}
            />
          </div>
          <VoiceUndoBar speed={speed} enthusiasm={enthusiasm} depth={voiceDepth} setSpeed={setSpeed} setEnthusiasm={setEnthusiasm} setDepth={setVoiceDepth} ar={lang === 'ar'} tpl={activeTpl} setTpl={setActiveTpl} />

          </VPane>
          <div className="sticky bottom-1 z-20">
          {/* Master Generation CTA Button with 3D Soft Shadow, 14px border radius and neon shine */}
          <button
            type="button"
            onClick={handleGenerateVoice}
            disabled={isGenerating || isExportingVideo || !inputText.trim()}
            style={{
              borderRadius: '14px',
              boxShadow: '0 8px 25px rgba(37, 99, 235, 0.35), inset 0 1.5px 3px rgba(255, 255, 255, 0.4)'
            }}
            className="w-full py-3.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed select-none"
          >
            {isGenerating ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Zap className="w-5 h-5 fill-current" />
            )}
            <span>{isGenerating ? t.generatingVoiceBtn : t.generateVoiceBtn}</span>
          </button>
          </div>

          <VPane group="voice" id="a" className="space-y-4">
          <MixPresetsBar
            music={bgMusic} musicOn={bgMusicEnabled} setMusicOn={setBgMusicEnabled} setMusic={setBgMusic}
            sfxOn={enableAutoSfx} setSfxOn={setEnableAutoSfx} sfxVol={sfxVolumeScale} setSfxVol={handleSfxVolumeChange}
            pack={[{ on: enableVocalClarity, set: setEnableVocalClarity }, { on: enableBassBoost, set: setEnableBassBoost }, { on: enableStudioReverb, set: setEnableStudioReverb }, { on: enableEloquenceEnhancer, set: setEnableEloquenceEnhancer }]}
            ar={lang === 'ar'} isDarkMode={isDarkMode}
          />
          {/* Smart Cloud Audio Library in Pure 3D Glassmorphism (سحب موسيقى سحابية مرخصة) */}
          <div 
            style={{
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              boxShadow: '0 6px 20px rgba(0, 0, 0, 0.04), inset 0 2px 4px rgba(255, 255, 255, 0.25)'
            }}
            className={`p-3.5 rounded-2xl border transition-all space-y-3 select-none ${
              isDarkMode ? 'bg-slate-950/80 border-slate-800/90' : 'bg-white/80 border-slate-200/90'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shadow-sm ${
                  bgMusicEnabled 
                    ? 'bg-gradient-to-tr from-blue-600 to-cyan-500 text-white shadow-blue-500/25' 
                    : isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-500'
                }`}>
                  <Music className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900 dark:text-slate-100">
                    {lang === 'ar' ? 'سحب موسيقى سحابية مرخصة' : t.autoMusicToggleTitle}
                  </h4>
                  <p className={`text-[11px] font-medium leading-snug ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    {lang === 'ar' ? 'خفت ذكي تلقائي بنسبة 85% أثناء نطق المعلق مع عودة الموسيقى في فترات السكون' : t.autoMusicToggleDesc}
                  </p>
                </div>
              </div>

              {/* iOS / Android Style Toggle Switch */}
              <button
                type="button"
                onClick={() => setBgMusicEnabled(!bgMusicEnabled)}
                className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 focus:outline-none shrink-0 ${
                  bgMusicEnabled ? 'bg-blue-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                }`}
                title={lang === 'ar' ? 'تفعيل/إلغاء سحب الموسيقى السحابية' : 'Toggle Cloud Music'}
              >
                <div className="bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200" />
              </button>
            </div>

            <MixFold id="music" ar={lang === 'ar'} isDarkMode={isDarkMode} hidden={!bgMusicEnabled}
              summary={`🎵 ${lang === 'ar' ? ({ auto: 'ذكية تلقائية', story: 'سينمائية', promo: 'إعلانية', documentary: 'وثائقية', sacred: 'روحانية', none: 'بلا', ...MUSIC_SHORT } as Record<string, string>)[bgMusic] : bgMusic} · ${lang === 'ar' ? 'خفت 85%' : 'Ducking 85%'}`}>
            {/* Cloud Music Style Selection Cards with Circular Radio Selectors (No English in parentheses) */}
            {bgMusicEnabled && (
              <MusicStylePicker selected={bgMusic} onSelect={(id) => setBgMusic(id as any)} previewing={previewingMusicStyle as any} loading={loadingMusicStyle as any} detectedAuto={androidVoiceEngine.detectAmbientMusicStyle(inputText || '') as any} onPreview={(id, e) => handleToggleMusicPreview(id as any, e)} ar={lang === 'ar'} isDarkMode={isDarkMode} />
            )}
            </MixFold>
          </div>

          {/* Subsection: [المؤثرات الصوتية (Master SFX)] */}
          <div className={`py-5 sm:py-6 px-4 sm:px-5 rounded-2xl border transition-colors space-y-4 select-none ${
            isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50/70 border-slate-100'
          }`}>
            {/* Header Row: Icon + Title + Toggle Switch with Status */}
            <div className="flex items-center justify-between gap-2.5 mb-4">
              <div className="flex items-center gap-2 min-w-0">
                <Volume2 className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                  {lang === 'ar' ? 'المؤثرات الصوتية' : 'Sound Effects'}
                </h4>
              </div>

              {/* Connected Toggle Switch */}
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-[11px] font-black ${enableAutoSfx ? (isDarkMode ? 'text-purple-300' : 'text-purple-700') : (isDarkMode ? 'text-slate-400' : 'text-slate-500')}`}>
                  {enableAutoSfx ? lbl('مفعّل', 'Activé', 'On') : lbl('متوقف', 'Désactivé', 'Off')}
                </span>
                <button
                  type="button"
                  onClick={() => setEnableAutoSfx(!enableAutoSfx)}
                  className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-colors duration-200 focus:outline-none shrink-0 cursor-pointer ${
                    enableAutoSfx 
                      ? 'bg-purple-600 justify-end' 
                      : 'bg-slate-300 dark:bg-slate-700 justify-start'
                  }`}
                  title={lang === 'ar' ? 'تضمين المؤثرات الصوتية في التصدير النهائي' : 'Toggle Master SFX'}
                  role="switch"
                  aria-checked={enableAutoSfx}
                >
                  <div className="bg-white w-5 h-5 rounded-full shadow-sm transform transition-transform duration-200" />
                </button>
              </div>
            </div>

            <MixFold id="sfx" ar={lang === 'ar'} isDarkMode={isDarkMode}
              summary={`🔔 ${Math.round(sfxVolumeScale * 100)}% · ${disabledSfxMoods.length ? `${disabledSfxMoods.length} ${lang === 'ar' ? 'فئة معطّلة' : 'disabled'}` : (lang === 'ar' ? 'كل الفئات' : 'all categories')}`}>
            {/* Explanatory Description */}
            <p 
              style={{ color: isDarkMode ? '#e2e8f0' : '#0f172a' }}
              className={`text-xs font-bold leading-relaxed px-0.5 ${
                isDarkMode ? '!text-slate-200 text-slate-200' : '!text-slate-900 text-slate-900 !opacity-100'
              }`}
            >
              {lang === 'ar'
                ? 'تُدمج مؤثرات مثل الأجراس والتصفيق داخل الصوت والفيديو النهائي.'
                : 'Chimes, applause and similar effects are mixed into the final audio and video.'}
            </p>

            {/* Live Detected Sound Effect Triggers */}
            {enableAutoSfx && (
              <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-3.5">
                {/* 1. SFX Volume Slider */}
                <div className="space-y-1.5">
                  <div className={`flex flex-wrap gap-y-1.5 gap-x-2 justify-between items-center text-xs font-bold ${
                    isDarkMode ? 'text-slate-300' : 'text-slate-700'
                  }`}>
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      <Volume2 className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                      <span>{lang === 'ar' ? 'مستوى صوت المؤثرات' : 'SFX Volume Level'}</span>
                    </span>
                    <span className={`font-mono font-extrabold px-2.5 py-0.5 rounded-lg text-[11px] shadow-xs border whitespace-nowrap ${
                      isDarkMode ? 'text-purple-300 bg-purple-950/80 border-purple-800/40' : 'text-purple-700 bg-purple-50 border-purple-200/80'
                    }`}>
                      {Math.round(sfxVolumeScale * 100)}%
                    </span>
                  </div>
                  <SfxVolumeRow value={sfxVolumeScale} commit={handleSfxVolumeChange} isDarkMode={isDarkMode} ar={lang === 'ar'} />
                  <div className={`flex justify-between items-center text-[11px] font-bold select-none px-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span>25% {lang === 'ar' ? 'خافت' : 'Subtle'}</span>
                    <span>150% {lang === 'ar' ? 'بارز' : 'Prominent'}</span>
                  </div>
                </div>

                {/* 2. Category Toggle Chips */}
                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
                  <SfxMoodChips
                    moods={(Object.entries(sfxContextEngine.MOOD_LIBRARY) as [SfxMoodCategory, { titleAr: string; emoji: string }][]).map(([k, d]) => ({ key: k, emoji: d.emoji, title: d.titleAr, active: !disabledSfxMoods.includes(k) }))}
                    onToggle={(k) => handleToggleSfxMood(k as SfxMoodCategory)}
                    onPreview={(k, e) => handlePreviewMoodCategory(k as SfxMoodCategory, e)}
                    onSetAll={(on) => {
                      const next = on ? [] : (Object.keys(sfxContextEngine.MOOD_LIBRARY) as SfxMoodCategory[]);
                      setDisabledSfxMoods(next);
                      try { localStorage.setItem('hfd_sfx_disabled_moods', JSON.stringify(next)); } catch {}
                    }}
                    ar={lang === 'ar'}
                    isDarkMode={isDarkMode}
                  />
                </div>

                {/* 3. Live Detected Cues with Preview Play Buttons */}
                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2">
                  {(() => {
                    const detected = sfxContextEngine.detectCuesHeuristic(inputText)
                      .filter(c => !disabledSfxMoods.includes(c.moodCategory));

                    if (detected.length === 0) {
                      return (
                        <p 
                          style={{ color: isDarkMode ? '#e2e8f0' : '#0f172a' }}
                          className={`text-xs font-bold leading-relaxed px-0.5 ${
                            isDarkMode ? '!text-slate-200 text-slate-200' : '!text-slate-900 text-slate-900 !opacity-100'
                          }`}
                        >
                          {lang === 'ar' 
                            ? '✨ يكتشف الذكاء الاصطناعي المشاعر والمشاهد في النص ويضع المؤثرات في أماكنها تلقائياً.'
                            : 'AI detects moods and scenes in your text and places effects automatically.'}
                        </p>
                      );
                    }

                    return (
                      <div className="space-y-2 px-0.5">
                        <div className="flex flex-wrap gap-y-1.5 gap-x-2 items-center justify-between">
                          <span 
                            style={{ color: isDarkMode ? '#e2e8f0' : '#0f172a' }}
                            className={`text-xs font-black block ${
                              isDarkMode ? '!text-slate-200 text-slate-200' : '!text-slate-900 text-slate-900 !opacity-100'
                            }`}
                          >
                            {lang === 'ar' ? 'المؤثرات المكتشفة:' : 'Detected effects:'}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60 font-mono">
                            ✓ {lang === 'ar' ? sfxCountAr(detected.length) : `${detected.length} Active`}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {detected.map((cue) => (
                            <span
                              key={cue.id}
                              className={`flex items-center gap-1 px-1.5 py-1 rounded-xl text-[11px] font-bold border shadow-2xs min-w-0 ${
                                isDarkMode 
                                  ? 'bg-purple-950/60 border-purple-800/80 text-purple-200' 
                                  : 'bg-purple-50 border-purple-200 text-purple-900'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePreviewSfx(cue);
                                }}
                                className="w-6 h-6 rounded-full bg-purple-600 hover:bg-purple-500 text-white flex items-center justify-center shrink-0 transition-all active:scale-90 cursor-pointer shadow-xs"
                                title={lang === 'ar' ? 'معاينة المؤثر فوراً' : 'Preview sound effect'}
                              >
                                <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                              </button>
                              <span className="shrink-0">{cue.emoji}</span>
                              <span className="min-w-0 flex-1 leading-tight" title={cue.title}>
                                <span className="block">{cue.title}</span>
                                {cue.triggerWord && (
                                  <span className="block truncate text-[10px] text-slate-600 dark:text-purple-300 font-medium">«{cue.triggerWord}»</span>
                                )}
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
            </MixFold>
          </div>

          </VPane>
          <VPane group="voice" id="m" className="space-y-4">
          {/* Optional Audio Effects Suite (نقاء الصوت، تضخيم الباس، صدى الاستوديو، تحسين الفصاحة بالذكاء الاصطناعي) */}
          <div className={`p-3.5 rounded-2xl border transition-all space-y-2.5 ${
            isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-50 border-slate-200/80'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{t.effectsSuiteTitle}</span>
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                  {t.effectsSuiteDesc}
                </p>
              </div>
              <PackMasterSwitch ar={lang === 'ar'} isDarkMode={isDarkMode} flags={[{ on: enableVocalClarity, set: setEnableVocalClarity }, { on: enableBassBoost, set: setEnableBassBoost }, { on: enableStudioReverb, set: setEnableStudioReverb }, { on: enableEloquenceEnhancer, set: setEnableEloquenceEnhancer }]} />
            </div>

            <EffectsPackGrid
              isDarkMode={isDarkMode}
              items={[
                { id: 'clarity', on: enableVocalClarity, set: setEnableVocalClarity, icon: '✨', label: lang === 'ar' ? 'نقاء' : 'Clarity', sub: lang === 'ar' ? 'صوت أنقى' : undefined, tone: 'emerald', title: t.effectVocalClarityDesc },
                { id: 'bass', on: enableBassBoost, set: setEnableBassBoost, icon: '🔊', label: lang === 'ar' ? 'تضخيم' : 'Bass', sub: lang === 'ar' ? 'باس أعمق' : undefined, tone: 'cyan', title: t.effectBassBoostDesc },
                { id: 'reverb', on: enableStudioReverb, set: setEnableStudioReverb, icon: '🏛️', label: lang === 'ar' ? 'صدى' : 'Reverb', sub: lang === 'ar' ? 'إحساس استوديو' : undefined, tone: 'indigo', title: t.effectReverbDesc },
                { id: 'eloq', on: enableEloquenceEnhancer, set: setEnableEloquenceEnhancer, icon: '🗣️', label: lang === 'ar' ? 'فصاحة' : lang === 'fr' ? 'Éloquence' : 'Eloquence', sub: lang === 'ar' ? 'وضوح الحروف' : undefined, tone: 'purple', ai: true, title: t.effectEloquenceEnhancerDesc }
              ]}
            />
          </div>

          <MixSummary persona={clonedVoiceSample ? 'clone' : selectedVoicePersona} speed={speed} musicOn={bgMusicEnabled} music={bgMusic} sfxOn={enableAutoSfx} sfxVol={sfxVolumeScale} pack={[enableVocalClarity, enableBassBoost, enableStudioReverb, enableEloquenceEnhancer].filter(Boolean).length} ar={lang === 'ar'} isDarkMode={isDarkMode} />
          </VPane>
          <VPane group="voice" id="a" className="space-y-4">
          <NatureLayer ar={lang === 'ar'} isDarkMode={isDarkMode} />
          </VPane>
          <VPane group="voice" id="m" className="space-y-4">
          <TemplatesBar
            onApply={() => setActiveTpl(null)}
            ar={lang === 'ar'}
            isDarkMode={isDarkMode}
            onToast={showToast}
            fields={[
              { k: 'persona', get: () => selectedVoicePersona, set: (v: any) => setSelectedVoicePersona(v) },
              { k: 'speed', get: () => speed, set: (v: any) => setSpeed(v) },
              { k: 'enthusiasm', get: () => enthusiasm, set: (v: any) => setEnthusiasm(v) },
              { k: 'depth', get: () => voiceDepth, set: (v: any) => setVoiceDepth(v) },
              { k: 'voiceEngine', get: () => voiceEngine, set: (v: any) => setVoiceEngine(v) },
              { k: 'musicOn', get: () => bgMusicEnabled, set: (v: any) => setBgMusicEnabled(v) },
              { k: 'music', get: () => bgMusic, set: (v: any) => setBgMusic(v) },
              { k: 'sfxOn', get: () => enableAutoSfx, set: (v: any) => setEnableAutoSfx(v) },
              { k: 'sfxVol', get: () => sfxVolumeScale, set: (v: any) => { setSfxVolumeScale(v); try { localStorage.setItem('hfd_sfx_volume_v2', String(v)); } catch {} } },
              { k: 'sfxOff', get: () => disabledSfxMoods, set: (v: any) => { setDisabledSfxMoods(v); try { localStorage.setItem('hfd_sfx_disabled_moods', JSON.stringify(v)); } catch {} } },
              { k: 'reverb', get: () => enableStudioReverb, set: (v: any) => setEnableStudioReverb(v) },
              { k: 'bass', get: () => enableBassBoost, set: (v: any) => setEnableBassBoost(v) },
              { k: 'clarity', get: () => enableVocalClarity, set: (v: any) => setEnableVocalClarity(v) },
              { k: 'eloquence', get: () => enableEloquenceEnhancer, set: (v: any) => setEnableEloquenceEnhancer(v) },
              { k: 'subsOn', get: () => showVideoSubtitles, set: (v: any) => setShowVideoSubtitles(v) },
              { k: 'subSize', get: () => subtitleSize, set: (v: any) => { setSubtitleSize(v); try { localStorage.setItem('hfd_sub_size', v); } catch {} } },
              { k: 'subLangs', get: () => subLangs, set: (v: any) => { setSubLangs(v); saveSubLangs(v); } },
              { k: 'wave', get: () => showWaveform, set: (v: any) => { setShowWaveform(v); try { localStorage.setItem('hfd_show_wave', v ? '1' : '0'); } catch {} } },
              { k: 'timer', get: () => showTimer, set: (v: any) => { setShowTimer(v); try { localStorage.setItem('hfd_show_timer', v ? '1' : '0'); } catch {} } },
              { k: 'motion', get: () => motionMode, set: (v: any) => setMotion(v) }
            ]}
          />
          <AuditionTour ar={lang === 'ar'} isDarkMode={isDarkMode} />
          </VPane>
          </StepCard>
        </section>

        {/* ========================================================================= */}
        {/* 3. SECTION 3: المخرجات الذكية والتصدير (Smart Outputs)                    */}
        {/* ========================================================================= */}
        <section className="space-y-3">

          {/* Error Alert with Retry */}
          {generationError && (
            <div className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 animate-in fade-in duration-200 ${
              isDarkMode ? 'bg-rose-950/60 border-rose-800 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{generationError}</span>
              </div>
              <button
                type="button"
                onClick={handleGenerateVoice}
                className="px-3 py-1 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 transition-all shrink-0"
              >
                {t.retryBtn}
              </button>
              {voiceEngine !== 'edge' && (
                <button
                  type="button"
                  onClick={() => { engineOverrideRef.current = 'edge'; handleGenerateVoice(); }}
                  className="px-3 py-1 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all shrink-0"
                >
                  {lang === 'ar' ? 'Edge مجاني' : 'Free Edge'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setGenerationError(null)}
                aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                className="w-7 h-7 rounded-full flex items-center justify-center text-base font-black shrink-0 opacity-70 hover:opacity-100"
              >
                ✕
              </button>
            </div>
          )}

          {/* Video Export Progress Banner (Fixed at top of screen for mobile/desktop awareness) */}
          {isExportingVideo && (
            <div className="fixed top-0 left-0 right-0 z-[9999] bg-slate-950/95 border-b border-indigo-500/60 shadow-2xl backdrop-blur-md px-3.5 sm:px-6 py-2.5 sm:py-3.5 animate-in slide-in-from-top-2 duration-200">
              <div className="max-w-3xl mx-auto flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-white gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Film className="w-4 h-4 text-indigo-400 animate-pulse shrink-0" />
                    <span className="truncate text-xs sm:text-sm font-extrabold text-indigo-200">
                      {videoProgress < 10
                        ? (lang === 'ar' ? '1/3 تحضير الصور والمؤثرات...' : '1/3 Preparing scenes...')
                        : videoProgress < 95
                        ? (lang === 'ar' ? '2/3 تسجيل الفيديو والإطارات...' : '2/3 Recording video frames...')
                        : (lang === 'ar' ? '3/3 التحويل إلى MP4 فائق الدقة...' : '3/3 Converting to MP4...')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <span className="text-zinc-400 font-mono text-[11px] sm:text-xs bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                      ⏱️ {Math.floor(exportElapsedSec / 60).toString().padStart(2, '0')}:{(exportElapsedSec % 60).toString().padStart(2, '0')}
                    </span>
                    <span className="font-mono text-indigo-300 font-black text-xs sm:text-sm min-w-[36px] text-left">
                      {videoProgress}%
                    </span>
                    <button
                      type="button"
                      onClick={handleCancelExportVideo}
                      className="px-2.5 py-1 bg-rose-600/90 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition-all active:scale-95 shadow-sm cursor-pointer"
                    >
                      {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                </div>
                <div className="w-full bg-slate-800/90 h-2.5 rounded-full overflow-hidden border border-slate-700/60 shadow-inner">
                  <div 
                    className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 h-full transition-all duration-200 rounded-full"
                    style={{ width: `${Math.max(2, Math.min(100, videoProgress))}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Visual Loading State & Spinner with Multi-step Progress */}
          {isGenerating && (
            <div className={`p-4 rounded-2xl border space-y-3 animate-in fade-in duration-150 ${
              isDarkMode
                ? 'bg-blue-950/40 border-blue-800/60'
                : 'bg-blue-50/80 border-blue-200/80'
            }`}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full border-3 border-blue-500 border-t-transparent animate-spin shrink-0" />
                <div>
                  <h4 className={`text-xs font-extrabold ${isDarkMode ? 'text-blue-300' : 'text-blue-900'}`}>
                    {t.loadingTitle}
                  </h4>
                  <p className={`text-[11px] mt-0.5 font-bold ${isDarkMode ? 'text-blue-400' : 'text-blue-700'}`}>
                    {currentStepName}
                  </p>
                </div>
              </div>

              {/* Progress Steps Indicators */}
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {[t.stepAnalysis, t.stepVoice, t.stepDSP, t.stepMusic].map((step, idx) => {
                  const stepIndex = idx + 1;
                  const isDone = currentStepNum > stepIndex;
                  const isCurrent = currentStepNum === stepIndex;
                  return (
                    <div
                      key={idx}
                      className={`py-1.5 px-1 rounded-xl text-center text-[10px] font-bold border transition-all ${
                        isDone
                          ? 'bg-emerald-500 text-white border-emerald-500'
                          : isCurrent
                          ? 'bg-blue-600 text-white border-blue-600 animate-pulse'
                          : isDarkMode
                          ? 'bg-slate-900 text-slate-500 border-slate-800'
                          : 'bg-white/80 text-slate-400 border-slate-200'
                      }`}
                    >
                      {step}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Audio Waveform Player */}
          {voiceResult && (
            <Fold icon="🎧" isDarkMode={isDarkMode} title={lang === 'ar' ? 'المشغّل' : 'Player'}
              summary={`${Math.floor((voiceResult.duration || 0) / 60)}:${String(Math.floor((voiceResult.duration || 0) % 60)).padStart(2, '0')}`}>
              <AndroidWaveformPlayer
                audioUrl={voiceResult.audioBlobUrl}
                duration={voiceResult.duration}
                waveformPoints={voiceResult.waveformPoints}
                isDarkMode={isDarkMode}
              />
            </Fold>
          )}

          {/* AI Multi-Image Scene Sequence Album & Horizontal Swipe Gallery */}
          <StepCard id="scenes" icon="🖼️" isDarkMode={isDarkMode} title={lang === 'ar' ? 'المشاهد' : 'Scenes'}
            summary={sceneItems.length ? `${sceneItems.length} ${lang === 'ar' ? 'مشهد' : 'scenes'}` : (lang === 'ar' ? 'بلا مشاهد' : 'no scenes')}>
          <SceneLayoutPanel
            lang={lang}
            isDarkMode={isDarkMode}
            scenes={sceneItems}
            total={resolveEffectiveDuration(voiceResult?.duration, voiceResult?.srtContent, inputText, speed, calibratedWordsPerSec)}
            estimated={!((voiceResult?.duration || 0) > 1 || !!voiceResult?.srtContent?.includes('-->'))}
            locked={sceneItems[0]?.manual === true}
            onApply={(durs) => {
              const T = Math.max(1, Math.round(resolveEffectiveDuration(voiceResult?.duration, voiceResult?.srtContent, inputText, speed, calibratedWordsPerSec)));
              const next = layoutScenes(sceneItems, durs, T, makeNarration(voiceResult?.srtContent, inputText, T));
              setSceneItems(next);
              setActiveSceneIndex((p) => Math.min(p, Math.max(0, next.length - 1)));
              showToast(lang === 'ar' ? `✅ طُبّق التخطيط: ${next.length} مشهد` : `✅ Layout applied: ${next.length} scenes`);
            }}
            onUnlock={() => {
              setSceneItems(sceneItems.map(({ manual, ...rest }) => rest as SceneItem));
              showToast(lang === 'ar' ? 'عاد التوزيع التلقائي (يعمل عند تغيّر الصوت أو النص)' : 'Auto split restored');
            }}
          />
          <ErrorBoundary scope="StoryboardAlbum">
            <div id="hfd-scene-album" className={`p-3.5 sm:p-4 rounded-3xl border transition-all space-y-3 animate-in fade-in slide-in-from-bottom-2 ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-50/90 border-slate-200'
            }`}>
              {sceneItems.length > 0 && (
                <>
              <div className="space-y-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm mt-0.5 ${
                    isDarkMode ? 'bg-purple-950 text-purple-400 border border-purple-800/40' : 'bg-purple-100 text-purple-600'
                  }`}>
                    <Images className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                        {isReordering ? (
                          <button onClick={() => setIsReordering(false)} className="px-2 py-0.5 bg-emerald-600 text-white rounded-md text-[10px]">تم (Done)</button>
                        ) : `${t.sceneCardTitle} (${sceneItems.length})`}
                      </h4>
                      {sceneGenSummary && !isGeneratingScenes && (
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                          ✓ {sceneGenSummary}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] sm:text-[11px] text-purple-600 dark:text-purple-400 font-bold block line-clamp-2 leading-tight">
                      {isGeneratingScenes
                        ? (sceneProgressInfo || (lang === 'ar' ? '⏳ جارٍ التوليد بطابور الأمان...' : 'Generating...'))
                        : t.sceneCardBadge}
                    </span>
                  </div>
                </div>


              </div>

              {/* شريط موحّد: المدة + التقدّم + التحكم (متابعة/مؤقت/إيقاف) + قائمة ⋯ (حفظ/استرجاع/تشخيص/مسح) */}
              {(() => {
                const info = resolveDurationDetails(
                  voiceResult?.duration,
                  voiceResult?.srtContent,
                  inputText,
                  speed,
                  calibratedWordsPerSec
                );
                return (
                  <AlbumStatusBar
                    completed={sceneItems.filter(s => s.imageUrl && !s.isFailed).length}
                    total={sceneItems.length}
                    running={isGeneratingScenes}
                    paused={isQueuePaused}
                    statusText={isGeneratingScenes ? sceneProgressInfo : undefined}
                    durationText={info.formattedDuration}
                    perScene={getDynamicSceneInterval(voiceResult?.duration || 0)}
                    source={info.source}
                    onPauseResume={handlePauseResumeQueue}
                    onStop={handleStopQueue}
                    onGenerateMissing={handleGenerateMissingScenes}
                    onClear={handleCancelAndClearQueue}
                    onSave={() => handleSaveSnapshot("نسخة يدوية " + new Date().toLocaleTimeString())}
                    onRestore={() => setIsSnapshotModalOpen(true)}
                    onDiag={() => setShowDiagnostics(prev => !prev)}
                    lang={lang}
                  />
                );
              })()}

              {/* Collapsible Diagnostics Panel via <details> (only shown when toggled and logs > 0) */}
              {showDiagnostics && sceneImageService.getDiagnosticLogs().length > 0 && (
                <details open className={`p-2.5 rounded-2xl border transition-all text-xs space-y-2 group ${
                  isDarkMode ? 'bg-slate-950 border-purple-900/40 text-slate-300' : 'bg-purple-50/50 border-purple-200 text-slate-700'
                }`}>
                  <summary className="flex items-center justify-between gap-2 cursor-pointer list-none select-none font-bold text-[11px] text-purple-600 dark:text-purple-300">
                    <div className="flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? `سجل التشخيص (${sceneImageService.getDiagnosticLogs().length})` : `Diagnostic Log (${sceneImageService.getDiagnosticLogs().length})`}</span>
                    </div>
                    <span className="text-[10px] opacity-75 font-normal">{lang === 'ar' ? '▼ اضغط للعرض / الطي' : '▼ Toggle'}</span>
                  </summary>

                  <div className="pt-2 border-t border-purple-200 dark:border-purple-900/30 space-y-2">
                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={handleCopyDiagnosticLogs}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold bg-purple-600 hover:bg-purple-500 text-white flex items-center gap-1 active:scale-95 shadow-sm min-h-[32px]"
                        title={lang === 'ar' ? 'نسخ كامل سجل التشخيص إلى الحافظة' : 'Copy log to clipboard'}
                      >
                        <Copy className="w-3 h-3" />
                        <span>{lang === 'ar' ? 'نسخ السجل' : 'Copy Log'}</span>
                      </button>
                    </div>

                    <div className="max-h-48 overflow-y-auto space-y-1.5 font-mono text-[10px] scrollbar-thin">
                      {sceneImageService.getDiagnosticLogs().slice().reverse().map((log) => (
                        <div
                          key={log.id}
                          className={`p-1.5 rounded-lg flex items-center justify-between gap-2 border ${
                            log.status === 'success'
                              ? isDarkMode ? 'bg-emerald-950/30 border-emerald-900/40 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : log.status === 'cached'
                              ? isDarkMode ? 'bg-blue-950/30 border-blue-900/40 text-blue-300' : 'bg-blue-50 border-blue-200 text-blue-800'
                              : isDarkMode ? 'bg-rose-950/30 border-rose-900/40 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-800'
                          }`}
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold">مشهد #{log.sceneIndex}</span>
                            <span className="opacity-75">محاولة {log.attempt}/{log.maxAttempts}</span>
                            <span className="opacity-90 px-1 rounded bg-black/20">{log.model}</span>
                            <span className="opacity-75">{log.durationSec}ث</span>
                          </div>

                          <div className="flex items-center gap-1 font-sans font-bold">
                            {log.status === 'success' && <span className="text-emerald-500">نجاح ✓</span>}
                            {log.status === 'cached' && <span className="text-blue-500">كاش دائم ⚡</span>}
                            {log.status === 'failed' && <span className="text-rose-500">فشل ({log.error?.slice(0, 20) || 'خطأ'}) ✗</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </details>
              )}

                </>
              )}

              {/* التحديث الهيكلي المنظم: تنسيق أزرار التحكم، تصغير كادر المعاينة ليناسب الموبايل، وبناء معرض رباعي الكروت */}
              <div className="w-full flex flex-col gap-3 p-2 bg-zinc-950 rounded-2xl border border-zinc-900 shadow-xl">

                  {/* v96: صف 1 — توليد الصور + المناسبات */}
                  <div className={`grid gap-2 w-full grid-cols-2`}>
                    <button
                      type="button"
                      onClick={() => setShowImageGenSheet(true)}
                      className="min-h-[46px] px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 bg-purple-900/50 hover:bg-purple-800/60 text-purple-100 border border-purple-600/60 shadow-sm active:scale-95 transition-all"
                      title="خيارات التوليد السحرية"
                    >
                      <Wand2 className="w-4 h-4" />
                      <span>{lang === 'ar' ? 'توليد الصور' : 'Generate images'}</span>
                    </button>
                    {sceneItems.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowOccasionSheet(true)}
                        className="min-h-[46px] px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 bg-amber-900/40 hover:bg-amber-800/50 text-amber-100 border border-amber-600/60 shadow-sm active:scale-95 transition-all"
                      >
                        <span className="text-base">🌙</span>
                        <span>{lang === 'ar' ? 'مناسبات' : 'Occasions'}</span>
                      </button>
                    )}
                    {sceneItems.length === 0 && (
                      <button
                        type="button"
                        onClick={() => setIsSnapshotModalOpen(true)}
                        className="min-h-[46px] px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 bg-zinc-800/90 hover:bg-zinc-700 text-zinc-100 border border-zinc-600/60 active:scale-95"
                      >
                        <span className="text-base">↩</span>
                        <span>{lang === 'ar' ? 'استرجاع نسخة' : 'Restore'}</span>
                      </button>
                    )}
                  </div>

                  {sceneItems.length > 0 && (
                    <>
                      <input
                        ref={sceneImageInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        style={{ display: 'none' }}
                        onChange={handleSceneCustomImageUpload}
                      />
                      {/* صف 2 — أدوات الصورة */}
                      <div className="grid grid-cols-5 gap-1.5 w-full" dir="rtl">
                        {[
                          { key: 'studio', icon: '🖼️', label: lang === 'ar' ? 'استوديو' : 'Gallery', cls: 'text-zinc-200 border-zinc-700/60', on: () => sceneImageInputRef.current?.click() },
                          { key: 'swap', icon: '🔄', label: lang === 'ar' ? 'تبديل' : 'Swap', cls: 'text-emerald-300 border-emerald-700/50', on: () => handleSwapSceneImage(sceneItems[activeSceneIndex]?.sceneIndex || activeSceneIndex + 1) },
                          { key: 'retry', icon: '↻', label: lang === 'ar' ? 'إعادة' : 'Retry', cls: 'text-sky-300 border-sky-700/50', on: () => handleRetrySingleScene(activeSceneIndex) },
                          { key: 'download', icon: '📥', label: lang === 'ar' ? `تنزيل ${currentScene?.sceneIndex || 1}` : `Save #${currentScene?.sceneIndex || 1}`, cls: 'text-purple-200 border-purple-700/50', on: () => currentScene?.imageUrl && downloadScene(currentScene) },
                          { key: 'text', icon: '✍️', label: lang === 'ar' ? 'نص' : 'Text', cls: 'text-amber-300 border-amber-700/50', on: () => setShowImgText((x: boolean) => !x) }
                        ].map((b) => (
                          <button
                            key={b.key}
                            type="button"
                            onClick={b.on}
                            className={`min-h-[52px] rounded-xl bg-zinc-800/90 hover:bg-zinc-700 border ${b.cls} flex flex-col items-center justify-center gap-0.5 shadow-sm transition-all active:scale-95`}
                          >
                            <span className="text-base leading-none">{b.icon}</span>
                            <span className="text-[10px] font-bold leading-none">{b.label}</span>
                          </button>
                        ))}
                      </div>

                      {currentScene && (
                        <SceneVideoPanel
                          lang={lang}
                          isDarkMode={isDarkMode}
                          scene={currentScene}
                          busy={!!currentScene.isLoading}
                          onPhone={(f) => handleSceneVideoFile(activeSceneIndex, f)}
                          onStock={(q) => handleMotionSingle(activeSceneIndex, q)}
                          onStart={(n) => setSceneItems((prev) => prev.map((s, k) => (k === activeSceneIndex ? { ...s, videoStart: n } : s)))}
                          onRemove={() => setSceneItems((prev) => prev.map((s, k) => (k === activeSceneIndex ? { ...s, videoUrl: undefined, videoStart: undefined, stockId: undefined, genSource: undefined, localVideoKey: undefined } : s)))}
                        />
                      )}
                      {currentScene && (
                        <AiVideoPanel
                          lang={lang}
                          isDarkMode={isDarkMode}
                          scene={currentScene}
                          busy={!!currentScene.isLoading}
                          onGenerate={(p) => handleAiVideo(activeSceneIndex, p)}
                        />
                      )}
                      <UnifiedImage
                        ar={lang === 'ar'}
                        isDarkMode={isDarkMode}
                        scenes={sceneItems}
                        activeIndex={activeSceneIndex}
                        onApply={handleApplyUnifiedImage}
                        onToast={showToast}
                      />

                      {showImgText && currentScene && (
                        <ImageTextEditor
                          value={currentScene.overlay}
                          ar={lang === 'ar'}
                          isDarkMode={isDarkMode}
                          onChange={(v) => setSceneItems((prev: SceneItem[]) => prev.map((s: SceneItem, i: number) => (i === activeSceneIndex ? { ...s, overlay: v } : s)))}
                          onApplyAll={(v) => { setSceneItems((prev: SceneItem[]) => prev.map((s: SceneItem) => ({ ...s, overlay: { ...v } }))); showToast(lang === 'ar' ? 'طُبّق على كل المشاهد ✓' : 'Applied to all scenes ✓'); }}
                        />
                      )}

                      {/* صف 3 — التنقل بين المشاهد + العدّاد + المفقود */}
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 w-full" dir="rtl">
                        <button
                          type="button"
                          disabled={activeSceneIndex === 0}
                          onClick={() => setActiveSceneIndex(activeSceneIndex - 1)}
                          className="min-h-[42px] rounded-xl bg-zinc-800/90 border border-slate-700/60 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <span>▶</span>
                          <span>{lang === 'ar' ? 'السابق' : 'Prev'}</span>
                        </button>
                        <div className="flex flex-col items-center gap-1 min-w-[64px]">
                          <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-zinc-800 text-zinc-200 border border-zinc-700" dir="ltr">
                            {activeSceneIndex + 1} / {sceneItems.length}
                          </span>

                        </div>
                        <button
                          type="button"
                          disabled={activeSceneIndex === sceneItems.length - 1}
                          onClick={() => setActiveSceneIndex(activeSceneIndex + 1)}
                          className="min-h-[42px] rounded-xl bg-zinc-800/90 border border-slate-700/60 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <span>{lang === 'ar' ? 'التالي' : 'Next'}</span>
                          <span>◀</span>
                        </button>
                      </div>
                    </>
                  )}

                  {/* صف زر وقائمة خيارات التوليد السحرية (تم حذف زر المسح المكرر وإبقاء الزر الأصلي بالألبوم) */}
                  <div ref={magicMenuRef} className="flex flex-col gap-2 w-full">
                    <OccasionSheet isOpen={showOccasionSheet} onClose={() => setShowOccasionSheet(false)} onPick={handleOccasionPick} lang={lang} />
                    <ImageGenSheet isOpen={showImageGenSheet} onClose={() => setShowImageGenSheet(false)} onRun={runImageGen} lang={lang} />
                    <StoryboardPreviewModal draft={sbDraft} onClose={() => setSbDraft(null)} onGenerate={handleStoryboardGenerate} lang={lang} />

                    {/* القائمة الثابتة - تدفع المحتوى للأسفل طبيعياً بدون تراكب */}
                    {isMagicMenuOpen && (
                      <div className="w-full flex flex-col gap-2.5 bg-zinc-900/95 border border-zinc-800 p-2.5 rounded-xl animate-in fade-in duration-150">
                        {/* خيارات القائمة المنبثقة الخمسة */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 w-full">
                          {/* 1) ✍️ يدوي */}
                          <button
                            type="button"
                            onClick={handleOpenManualModal}
                            className="min-h-[42px] px-3 py-2 bg-purple-900/40 hover:bg-purple-800/60 border border-purple-500/40 hover:border-purple-400 text-purple-200 hover:text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs active:scale-95 cursor-pointer"
                            title="عرض وتعديل البرومبتات ورفع صور 9:16 يدوياً"
                          >
                            <span className="text-base">✍️</span>
                            <span>{lang === 'ar' ? 'يدوي' : 'Manual'}</span>
                          </button>

                          {/* 2) 🔁 التوليد الحالي */}
                          <button
                            type="button"
                            onClick={() => setShowCurrentGenOptions((prev) => !prev)}
                            className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs active:scale-95 border cursor-pointer ${
                              showCurrentGenOptions
                                ? 'bg-purple-600 text-white border-purple-400 ring-1 ring-purple-300'
                                : 'bg-zinc-800 hover:bg-zinc-750 text-zinc-200 hover:text-white border-zinc-700/60'
                            }`}
                            title="خيارات التوليد التلقائي الحالية"
                          >
                            <span className="text-base">🔁</span>
                            <span>{lang === 'ar' ? 'التوليد الحالي' : 'Current Gen'}</span>
                          </button>

                          {/* 3) 🌿 طبيعة (صور طبيعية حقيقية مجانية) */}
                          <button
                            type="button"
                            onClick={() => guardedGen(handleGenerateNatureScenes)}
                            className="min-h-[42px] px-3 py-2 bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-500/40 hover:border-emerald-400 text-emerald-200 hover:text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs active:scale-95 cursor-pointer"
                            title="جلب صور طبيعية حقيقية مجانية (Pexels / ويكيميديا)"
                          >
                            <span className="text-base">🌿</span>
                            <span>{lang === 'ar' ? 'طبيعة' : 'Nature'}</span>
                          </button>

                          {/* 4) 🕌 إسلامي (خلفيات إسلامية مرسومة بالكود) */}
                          <button
                            type="button"
                            onClick={() => setShowIslamicModal(true)}
                            className="min-h-[42px] px-3 py-2 bg-amber-950/40 hover:bg-amber-900/60 border border-amber-500/40 hover:border-amber-400 text-amber-200 hover:text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs active:scale-95 cursor-pointer"
                            title="خلفيات إسلامية مرسومة بالكود مع كتابة النص عليها"
                          >
                            <span className="text-base">🕌</span>
                            <span>{lang === 'ar' ? 'إسلامي' : 'Islamic'}</span>
                          </button>

                          {/* 5) 🕌 صور إسلامية من المواقع */}
                          <button
                            type="button"
                            onClick={() => guardedGen(handleGenerateIslamicStockScenes)}
                            className="min-h-[42px] px-3 py-2 bg-amber-900/40 hover:bg-amber-800/60 border border-amber-500/40 hover:border-amber-400 text-amber-200 hover:text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs active:scale-95 cursor-pointer"
                            title="صور إسلامية من المواقع والخلفيات المرسومة"
                          >
                            <span className="text-base">🕌</span>
                            <span>{lang === 'ar' ? 'صور إسلامية' : 'Islamic Stock'}</span>
                          </button>
                        </div>

                        {/* عند النقر على التوليد الحالي: تظهر خياراته الأصلية كما هي */}
                        {showCurrentGenOptions && (
                          <div className="flex flex-col gap-2 pt-2 border-t border-zinc-800/80 animate-in fade-in duration-150">
                            <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-2 w-full">
                              {/* 🧠 المسار 1: ذكاء جيميناي السينمائي المتقدم */}
                              <button
                                type="button"
                                onClick={() => {
                                  setIsMagicMenuOpen(false);
                                  setIsRocketMenuOpen(false);
                                  const text = inputText;
                                  if (!text.trim()) {
                                    showToast(lang === 'ar' ? 'يرجى كتابة نص أولاً لتوليد المشاهد.' : t.toastEmptyClipboard);
                                    return;
                                  }
                                  if (typeof (sceneImageService as any).generateSceneSequenceProgressive === "function") {
                                    guardedGen(handleGenerateSceneSequence);
                                  }
                                }}
                                className="flex-1 min-h-[42px] px-3 py-2 bg-zinc-800 hover:bg-purple-900/60 border border-zinc-700/60 hover:border-purple-500/50 text-zinc-200 hover:text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs active:scale-95"
                                title="مخرج سينمائي متقدم عبر Gemini API"
                              >
                                <span className="text-base">🧠</span>
                                <span>{lang === 'ar' ? 'جودة أعلى (أبطأ)' : 'Higher Quality (Gemini)'}</span>
                              </button>

                              {/* 🚀 المسار 2: التوليد السريع */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setIsRocketMenuOpen(!isRocketMenuOpen);
                                }}
                                className={`flex-1 min-h-[42px] px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs active:scale-95 border ${
                                  isRocketMenuOpen
                                    ? 'bg-purple-900 text-white border-purple-400 ring-1 ring-purple-400'
                                    : 'bg-zinc-800 hover:bg-purple-900/60 text-zinc-200 hover:text-white border-zinc-700/60 hover:border-purple-500/50'
                                }`}
                                title="توليد فوري ومجاني مستقل"
                              >
                                <span className="text-base">🚀</span>
                                <span>{lang === 'ar' ? 'سريع' : 'Fast'}</span>
                              </button>
                            </div>

                            {/* قائمة خيارات التوليد السريع الموسعة داخل التدفق الطبيعي */}
                            {isRocketMenuOpen && (
                              <div className="w-full flex flex-col gap-1.5 bg-zinc-950/90 border border-zinc-800/80 p-2 rounded-lg animate-in fade-in duration-150">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setIsMagicMenuOpen(false);
                                    setIsRocketMenuOpen(false);
                                    const text = inputText;
                                    if (!text.trim()) {
                                      showToast(lang === 'ar' ? 'يرجى كتابة نص أولاً لتوليد المشاهد.' : t.toastEmptyClipboard);
                                      return;
                                    }

                                    const dyn = decomposeTextIntoScenes(text, voiceResult?.duration);

                                    const skeletonList: SceneItem[] = dyn.map((s, idx) => {
                                      const sceneIndex = s.sceneIndex ?? (idx + 1);
                                      const prompt = sceneImageService.synthesizeVisualPromptFromArabic(s.sentenceText, sceneIndex);

                                      return {
                                        id: `rocket_scene_${Date.now()}_${sceneIndex}`,
                                        sentenceText: s.sentenceText,
                                        imageUrl: '',
                                        sceneIndex,
                                        timeRange: s.timeRange,
                                        startSec: s.startSec,
                                        endSec: s.endSec,
                                        isLoading: true,
                                        cinematicPrompt: prompt,
                                        isFailed: false,
                                        retryCount: 0
                                      };
                                    });

                                    setSceneItems(skeletonList);
                                    setActiveSceneIndex(0);

                                    const updated = [...skeletonList];
                                    for (let idx = 0; idx < dyn.length; idx++) {
                                      const sceneIndex = updated[idx].sceneIndex;
                                      const seed = Math.floor(Math.random() * 900000) + (sceneIndex * 137);
                                      const fallbackUrl = `https://picsum.photos/seed/${seed}/1280/720?sig=${sceneIndex}&t=${Date.now()}`;

                                      updated[idx] = {
                                        ...updated[idx],
                                        imageUrl: fallbackUrl,
                                        genSource: 'picsum',
                                        isLoading: false,
                                        isFailed: false,
                                      };

                                      setSceneItems([...updated]);
                                      await new Promise(res => setTimeout(res, 200));
                                    }
                                  }}
                                  className="w-full text-right p-2 hover:bg-zinc-800 rounded-md text-xs flex items-center justify-between text-zinc-200 transition-colors"
                                >
                                  <span>⚡ فوري وخاطف (Picsum)</span>
                                  <span className="text-[10px] text-zinc-500 font-mono">0s</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={async () => {
                                    setIsMagicMenuOpen(false);
                                    setIsRocketMenuOpen(false);
                                    const text = inputText;
                                    if (!text.trim()) {
                                      showToast(lang === 'ar' ? 'يرجى كتابة نص أولاً لتوليد المشاهد.' : t.toastEmptyClipboard);
                                      return;
                                    }

                                    const words = text.split(/[\s،.]+/).filter((w: string) => w.length > 2);
                                    const chunks: string[] = [];
                                    for (let i = 0; i < words.length; i += 15) {
                                      chunks.push(words.slice(i, i + 15).join(" "));
                                    }

                                    const skeletonList: SceneItem[] = chunks.map((chunk: string, idx: number) => {
                                      const sceneIndex = idx + 1;
                                      const prompt = sceneImageService.synthesizeVisualPromptFromArabic(chunk, sceneIndex);

                                      return {
                                        id: `rocket_scene_${Date.now()}_${sceneIndex}`,
                                        sentenceText: chunk,
                                        imageUrl: '',
                                        sceneIndex,
                                        timeRange: `${Math.floor((idx * 15) / 60).toString().padStart(2, '0')}:${((idx * 15) % 60).toString().padStart(2, '0')} - ${Math.floor(((idx + 1) * 15) / 60).toString().padStart(2, '0')}:${(((idx + 1) * 15) % 60).toString().padStart(2, '0')}`,
                                        isLoading: true,
                                        cinematicPrompt: prompt,
                                        isFailed: false,
                                        retryCount: 0
                                      };
                                    });

                                    setSceneItems(skeletonList);
                                    setActiveSceneIndex(0);

                                    const updated = [...skeletonList];
                                    for (let idx = 0; idx < chunks.length; idx++) {
                                      const sceneIndex = idx + 1;
                                      const prompt = updated[idx].cinematicPrompt || 'Cinematic documentary scene';
                                      const seed = Math.floor(Math.random() * 900000) + (sceneIndex * 137);
                                      const fluxUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1280&height=720&model=flux&seed=${seed}&nologo=true`;

                                      updated[idx] = {
                                        ...updated[idx],
                                        imageUrl: fluxUrl,
                                        genSource: 'flux',
                                        isLoading: false,
                                        isFailed: false,
                                      };

                                      setSceneItems([...updated]);
                                      await new Promise(res => setTimeout(res, 200));
                                    }
                                  }}
                                  className="w-full text-right p-2 hover:bg-zinc-800 rounded-md text-xs flex items-center justify-between text-purple-300 transition-colors"
                                >
                                  <span>🎨 ذكي متناسق (Flux AI)</span>
                                  <span className="text-[10px] text-zinc-500 font-mono">HD</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* صندوق المعاينة العلوي المتزن والمحجم بدقة لمنع الخروج عن حدود شاشة الموبايل */}
                {sceneItems[activeSceneIndex] ? (
                  <div id="hfd-scene-viewer" className="w-full flex flex-col gap-2 bg-zinc-900/40 p-2.5 rounded-xl border border-zinc-800/80 min-w-0 max-w-full overflow-hidden">
                    
                    {/* شاشة العرض البصرية - تم تصغير الارتفاع وتثبيته هندسياً بنسبة 16:10 لراحة العين */}
                    <div className="w-full aspect-[16/10] min-h-[190px] max-h-[250px] bg-zinc-950 rounded-lg overflow-hidden relative border border-purple-500/30 shadow-inner flex items-center justify-center">
                      {sceneItems[activeSceneIndex].isFailed ? (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-rose-950/40 text-rose-400 p-2 text-center">
                          <AlertCircle className="w-6 h-6 mb-1" />
                          <span className="text-xs font-bold mb-2">{lang === 'ar' ? 'فشل توليد المشهد' : 'Failed'}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRetrySingleScene(activeSceneIndex);
                            }}
                            className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold flex items-center gap-1 active:scale-95 transition-all shadow-xs"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{lang === 'ar' ? 'إعادة المحاولة' : 'Retry'}</span>
                          </button>
                        </div>
                      ) : sceneItems[activeSceneIndex].imageUrl && !sceneItems[activeSceneIndex].isLoading ? (
                        <img 
                          id="scene-card-spotlight-img"
                          key={`${sceneItems[activeSceneIndex].id}_${sceneItems[activeSceneIndex].imageUrl}`}
                          src={sceneItems[activeSceneIndex].imageUrl} 
                          alt="المعاينة" 
                          className="w-full h-full object-cover animate-in fade-in duration-300 cursor-zoom-in"
                          onClick={() => openImageZoom(sceneItems[activeSceneIndex].imageUrl)}
                        />
                      ) : (
                        <div className="text-zinc-600 text-xs flex flex-col items-center gap-1.5 p-2 text-center">
                          <span className="text-xl animate-pulse">🎬</span>
                          <span>{sceneItems[activeSceneIndex].isLoading ? (lang === 'ar' ? 'جارٍ رسم وتوليد المشهد...' : 'Generating Scene...') : 'في انتظار بدء التوليد المجاني...'}</span>
                        </div>
                      )}
                      
                      {sceneItems[activeSceneIndex]?.videoUrl && !sceneItems[activeSceneIndex].isLoading && (
                        <video key={sceneItems[activeSceneIndex].videoUrl} src={sceneItems[activeSceneIndex].videoUrl} onError={() => { setSceneItems((prev) => prev.map((x, k) => (k === activeSceneIndex ? { ...x, videoUrl: undefined } : x))); showToast(lang === 'ar' ? 'تعذّر تحميل فيديو المشهد، عُرضت صورته الثابتة' : 'Scene video unavailable, showing its still image'); }} onLoadedMetadata={(e) => { const st = sceneItems[activeSceneIndex]?.videoStart || 0; if (st > 0) { try { (e.currentTarget as HTMLVideoElement).currentTime = st; } catch {} } }} autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover" />
                      )}
                      
                      {/* شارة التوقيت البنفسجية المصلحة - تظهر تدفق الوقت الصحيح (بداية -> نهاية) */}
                      <span className="absolute top-2 right-2 bg-purple-950/90 backdrop-blur-md text-purple-300 font-mono text-[11px] px-2.5 py-0.5 rounded-full border border-purple-500/40 shadow-md flex items-center gap-1">
                        #{sceneItems[activeSceneIndex]?.sceneIndex || activeSceneIndex + 1} ⏱️ <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="inline-block font-mono">{sceneItems[activeSceneIndex]?.timeRange ? sceneItems[activeSceneIndex].timeRange : (sceneItems[activeSceneIndex]?.startSec !== undefined ? `${String(Math.floor(sceneItems[activeSceneIndex].startSec/60)).padStart(2,'0')}:${String(sceneItems[activeSceneIndex].startSec%60).padStart(2,'0')} - ${String(Math.floor((sceneItems[activeSceneIndex].endSec || 15)/60)).padStart(2,'0')}:${String((sceneItems[activeSceneIndex].endSec || 15)%60).padStart(2,'0')}` : "00:00 - 00:15")}</span>
                      </span>

                      {sceneItems[activeSceneIndex]?.overlay?.text?.trim() && (
                        <div className="absolute inset-x-2 flex justify-center pointer-events-none" style={{ top: `${(IMG_TEXT_Y[sceneItems[activeSceneIndex].overlay!.pos as keyof typeof IMG_TEXT_Y] ?? 0.58) * 100}%`, transform: 'translateY(-50%)' }}>
                          <span
                            className={`text-center font-bold leading-snug px-2 py-0.5 rounded-lg whitespace-pre-wrap ${sceneItems[activeSceneIndex].overlay!.band ? 'bg-slate-950/60' : ''} ${sceneItems[activeSceneIndex].overlay!.size === 'L' ? 'text-lg' : sceneItems[activeSceneIndex].overlay!.size === 'S' ? 'text-[11px]' : 'text-sm'}`}
                            dir="auto"
                            style={{ color: sceneItems[activeSceneIndex].overlay!.color, textShadow: '0 1px 3px #000, 0 0 2px #000' }}
                          >{sceneItems[activeSceneIndex].overlay!.text}</span>
                        </div>
                      )}
                      {sceneItems[activeSceneIndex]?.imageUrl && !sceneItems[activeSceneIndex].isLoading && (
                        <button type="button" onClick={() => openImageZoom(sceneItems[activeSceneIndex].imageUrl)} title={lang === 'ar' ? 'تكبير الصورة' : 'Zoom image'} className="absolute bottom-2 left-2 w-9 h-9 rounded-full bg-black/60 border border-white/30 text-white text-base active:scale-90 flex items-center justify-center">🔍</button>
                      )}
                      {/* شارة المشهد الاحتياطي إن وجدت */}
                      {sceneItems[activeSceneIndex].isFallback && (
                        <span className="absolute top-2 left-2 bg-amber-950/85 text-amber-300 border border-amber-500/40 text-[9px] font-bold px-2 py-0.5 rounded-md shadow-xs">
                          ⚠️ احتياطي
                        </span>
                      )}

                      <span className="absolute bottom-2 right-2 bg-black/80 text-zinc-100 text-[9px] font-bold px-2 py-0.5 rounded-md border border-zinc-700/60 z-10">
                        {sceneKindLabel(sceneItems[activeSceneIndex]?.bgKind, lang, sceneItems[activeSceneIndex]?.isCustom, sceneItems[activeSceneIndex]?.genSource).icon} {sceneKindLabel(sceneItems[activeSceneIndex]?.bgKind, lang, sceneItems[activeSceneIndex]?.isCustom, sceneItems[activeSceneIndex]?.genSource).text}
                      </span>

                      {/* شارة مصدر الصورة وحقوقها إن وجدت (تظهر فقط لصور المواقع الحقيقية لا الخلفيات المرسومة) */}
                      {sceneItems[activeSceneIndex]?.credit && !sceneItems[activeSceneIndex]?.imageUrl?.startsWith('data:image') && (
                        <span className="absolute bottom-2 left-2 bg-black/85 backdrop-blur-xs text-zinc-300 font-sans text-[9px] px-2 py-0.5 rounded-md border border-zinc-700/60 shadow-xs z-10">
                          📷 {sceneItems[activeSceneIndex].credit}
                        </span>
                      )}
                    </div>

                    {/* بيانات نص المشهد الحالي المنظمة أسفل الكادر */}
                    <div className="w-full flex flex-col gap-1.5">
                      <p className="text-[11px] text-zinc-300 leading-relaxed bg-zinc-950/80 p-2 rounded-lg border border-zinc-800/60 max-h-[65px] overflow-y-auto font-sans">
                        "{sceneItems[activeSceneIndex]?.sentenceText || "المشهد جاهز بانتظار إطلاق التوليد الصاروخي..."}"
                      </p>
                      
                      {/* تلميح وضع التعليم إن كان مفعلاً */}
                      {isEducationMode && (() => {
                        const eduHint = educationDetector.getSceneVisualHint(sceneItems[activeSceneIndex].sentenceText, activeSceneIndex + 1, educationValueType);
                        return (
                          <div className="p-1.5 px-2.5 rounded-lg border text-[10px] flex items-center gap-2 bg-amber-950/30 border-amber-500/30 text-amber-200">
                            <span className="text-sm shrink-0">{eduHint.icon}</span>
                            <span className="font-bold text-amber-300 truncate">{eduHint.badge}:</span>
                            <span className="text-zinc-300 truncate">{eduHint.visualHint}</span>
                          </div>
                        );
                      })()}
                    </div>

                  </div>
                ) : (
                  <div className="w-full aspect-[16/10] min-h-[190px] max-h-[250px] bg-zinc-950 rounded-lg overflow-hidden relative border border-purple-500/30 shadow-inner flex flex-col items-center justify-center p-4 text-center">
                    <span className="text-2xl mb-1.5 animate-pulse">🎬</span>
                    <span className="text-xs font-bold text-zinc-300">{lang === 'ar' ? 'كادر المعاينة الذكية جاهز' : 'Smart Preview Ready'}</span>
                    <span className="text-[11px] text-zinc-500 mt-1 max-w-xs">{lang === 'ar' ? 'اكتب نصك أعلاه ثم اضغط على العصا السحرية (🪄) في الشريط العلوي لتوليد المشاهد فوراً' : 'Enter text above then click 🪄 in top bar to generate scenes'}</span>
                  </div>
                )}

                {/* معرض الكروت المطور: مصفوفة رباعية (4 كروت بالسطر) لتقليص المساحة وملء الشاشة بانتظام */}
                {sceneItems.length > 0 && (
                  <div className="w-full flex flex-col gap-1.5 mt-1 border-t border-zinc-900 pt-2 min-w-0">
                    {/* شارة صغيرة فوق الألبوم: "جارٍ توليد 3 من 8" */}
                    <div className="flex items-center justify-between px-1 text-[10px]">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-zinc-300 flex items-center gap-1">
                          <Images className="w-3.5 h-3.5 text-purple-400" />
                          <span>{t.sceneCardTitle} ({sceneItems.length})</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-zinc-800 text-zinc-200 border border-zinc-700">
                          {summarizeSceneKinds(sceneItems, lang)}
                        </span>
                        {(isGeneratingScenes || isGeneratingIslamic || sceneItems.some(s => s.isLoading)) && (
                          <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 border border-purple-500/40 rounded-full text-[9px] font-bold animate-pulse flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-ping" />
                            {lang === 'ar'
                              ? `جارٍ توليد ${Math.min(sceneItems.length, sceneItems.filter(s => s.imageUrl && !s.isFailed).length + 1)} من ${sceneItems.length}`
                              : `Generating ${Math.min(sceneItems.length, sceneItems.filter(s => s.imageUrl && !s.isFailed).length + 1)} of ${sceneItems.length}`}
                          </span>
                        )}
                      </div>
                      {isReordering && (
                        <button
                          type="button"
                          onClick={() => setIsReordering(false)}
                          className="px-2 py-0.5 bg-emerald-600 text-white rounded-md text-[10px] font-bold cursor-pointer"
                        >
                          تم
                        </button>
                      )}
                    </div>

                    {fluxStatus && (
                      <div className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-purple-950/40 border border-purple-700/40 text-[11px] text-purple-200" dir="rtl">
                        <span className="font-bold">{fluxStatus}</span>
                        <button
                          type="button"
                          onClick={() => { fluxStopRef.current = true; }}
                          className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold active:scale-95"
                        >
                          {lang === 'ar' ? 'إيقاف' : 'Stop'}
                        </button>
                      </div>
                    )}

                    <div className="w-full grid grid-cols-4 gap-1.5 p-1 max-h-[220px] overflow-y-auto min-w-0">
                    {(() => {
                      const isAnyGen = isGeneratingScenes || isGeneratingIslamic || sceneItems.some(s => s.isLoading);
                      const firstUnreadyIdx = sceneItems.findIndex(s => !s.imageUrl && !s.isFailed);
                      return sceneItems.map((scene, idx) => (
                        <SceneCard
                          key={scene.id || idx}
                          scene={scene}
                          idx={idx}
                          total={sceneItems.length}
                          isActive={idx === activeSceneIndex}
                          isReordering={isReordering}
                          isCurrentlyGenerating={isAnyGen && (idx === firstUnreadyIdx || (scene.isLoading && !scene.imageUrl))}
                          isGeneratingScenes={isGeneratingScenes}
                          lang={lang}
                          h={sceneH}
                        />
                      ));
                    })()}
                    </div>
                  </div>
                )}

            </div>
          </ErrorBoundary>
          </StepCard>

          {/* Placeholder when no audio yet */}
          {!voiceResult && !isGenerating && (
            <div className={`py-8 text-center border border-dashed rounded-2xl space-y-2 ${
              isDarkMode
                ? 'bg-slate-950 border-slate-800 text-slate-400'
                : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}>
              <div className={`w-10 h-10 rounded-2xl mx-auto flex items-center justify-center ${
                isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-400'
              }`}>
                <Play className="w-5 h-5 ml-0.5" />
              </div>
              <p className="text-xs font-bold">
                {t.emptyPlayerText}
              </p>
            </div>
          )}

          {/* بطاقة الفيديو: ثلاثة تبويبات */}
          <StepCard id="video" icon="🎬" isDarkMode={isDarkMode} title={lang === 'ar' ? 'الفيديو' : 'Video'}
            summary={[aspectSel, subLangs.join('+'), hook.on ? '🪝' : '', intro.on && !hook.on ? '🎞' : '', outro.on ? '🔚' : ''].filter(Boolean).join(' · ')}>
          <VTabBar isDarkMode={isDarkMode} tabs={[['look', lang === 'ar' ? '🎨 الشكل' : '🎨 Look'], ['open', lang === 'ar' ? '🎞 الافتتاح' : '🎞 Open'], ['brand', lang === 'ar' ? '💧 العلامة' : '💧 Brand']]} />
          {(() => {
              const cls = (span: number, on: boolean, tone: string) =>
                `${span === 6 ? 'col-span-6' : span === 4 ? 'col-span-4' : span === 3 ? 'col-span-3' : 'col-span-2'} w-full min-h-[34px] justify-center px-1 rounded-lg text-[10px] font-black whitespace-nowrap overflow-hidden transition-all active:scale-95 flex items-center gap-1 border ${
                  on ? (tone === 'amber' ? 'bg-amber-500/20 border-amber-400/70 text-amber-600 dark:text-amber-300' : tone === 'emerald' ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-600 dark:text-emerald-300' : 'bg-blue-500/20 border-blue-400/70 text-blue-600 dark:text-cyan-300')
                      : 'bg-slate-500/10 border-slate-400/30 text-slate-500 dark:text-slate-400'
                }`;
              const sizeLbl = subtitleSize === 'normal' ? (lang === 'ar' ? 'عادي' : 'Normal') : subtitleSize === 'large' ? (lang === 'ar' ? 'كبير' : 'Large') : (lang === 'ar' ? 'ضخم' : 'XL');
              const toggles = [
                { k: 'subs', span: 2, on: showVideoSubtitles, icon: '💬', label: lang === 'ar' ? 'إظهار الترجمة' : 'Show subs', title: lang === 'ar' ? 'طباعة الترجمة على الفيديو' : 'Burn subtitles on video', act: () => setShowVideoSubtitles(!showVideoSubtitles) },
                { k: 'size', span: 2, on: true, icon: '🔠', label: sizeLbl, title: lang === 'ar' ? 'حجم الترجمة' : 'Subtitle size', act: () => { const n = subtitleSize === 'normal' ? 'large' : subtitleSize === 'large' ? 'xl' : 'normal'; setSubtitleSize(n); try { localStorage.setItem('hfd_sub_size', n); } catch {} } },
                { k: 'wave', span: 2, on: showWaveform, icon: '🎚️', label: lang === 'ar' ? (showWaveform ? 'الموجات' : 'بلا موجات') : (showWaveform ? 'Waves' : 'No waves'), title: lang === 'ar' ? 'إظهار الموجات الصوتية' : 'Show waveform', act: () => { const n = !showWaveform; setShowWaveform(n); try { localStorage.setItem('hfd_show_wave', n ? '1' : '0'); } catch {} } },
                { k: 'timer', span: 2, on: showTimer, icon: '⏱️', label: lang === 'ar' ? (showTimer ? 'العدّاد' : 'بلا عدّاد') : (showTimer ? 'Timer' : 'No timer'), title: lang === 'ar' ? 'إظهار العدّاد' : 'Show timer', act: () => { const n = !showTimer; setShowTimer(n); try { localStorage.setItem('hfd_show_timer', n ? '1' : '0'); } catch {} } },
                { k: 'motion', span: 4, on: motionMode !== 'off', icon: '🎬', label: (lang === 'ar' ? 'الحركة: ' : 'Motion: ') + motionLabel(motionMode, lang === 'ar'), title: lang === 'ar' ? 'حركة الصور في الفيديو المصدَّر (تقريب وتحريك)، لا تظهر في المعاينة' : 'Image motion in exported video', act: () => setMotion(nextMotion(motionMode)) }
              ];
              const langNames: Record<string, string> = { ar: lang === 'ar' ? 'أصلي' : 'Orig', fr: 'FR', en: 'EN', ta: lang === 'ar' ? 'عربي' : 'AR' };
              return (
                <>
                  <VPane id="look" className={`p-1.5 rounded-2xl border grid grid-cols-6 gap-1 select-none ${
            isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200/80'
          }`}>
                  <div className="col-span-6"><VTabBar group="look" isDarkMode={isDarkMode} tabs={[['t', lang === 'ar' ? '🔤\nالترجمة' : '🔤\nSubs'], ['v', lang === 'ar' ? '📐\nالعرض' : '📐\nView']]} /></div>
                  <VPane group="look" id="t" className="col-span-6 grid grid-cols-6 gap-1">
                  {toggles.filter((b) => b.k === 'subs' || b.k === 'size').map((b) => (
                    <button key={b.k} type="button" title={b.title} onClick={b.act} className={cls(3, b.on, 'blue')}>
                      <span>{b.icon}</span><span className="truncate">{b.label}</span>
                    </button>
                  ))}
                  <div className="col-span-6 text-[10px] font-black opacity-70 px-1 pt-0.5">{lang === 'ar' ? '🌐 لغات الترجمة المطبوعة (أي دمج)' : '🌐 Printed subtitle languages'}</div>
                  <div className="col-span-6 flex gap-1">
                  {(['ar', 'fr', 'en', 'ta'] as SubLang[]).map((l) => {
                    const on = subLangs.includes(l);
                    return (
                      <button
                        key={l}
                        type="button"
                        title={lang === 'ar' ? 'تُترجم عند المعاينة أو التصدير مجاناً وتُحفظ' : 'Translated on preview/export, cached'}
                        onClick={() => {
                          const n = on ? subLangs.filter((x: SubLang) => x !== l) : [...subLangs, l];
                          if (!n.length) return;
                          const o = (['ar', 'fr', 'en', 'ta'] as SubLang[]).filter((x: SubLang) => n.includes(x));
                          setSubLangs(o);
                          saveSubLangs(o);
                        }}
                        className={cls(2, on, 'emerald')}
                      >
                        <span className="truncate">{langNames[l]}</span>
                      </button>
                    );
                  })}
                  </div>
                  <div className="col-span-6 text-[10px] font-black opacity-70 px-1 pt-0.5">{lang === 'ar' ? '🎨 شكل الترجمة (المعاينة والتصدير)' : '🎨 Subtitle style'}</div>
                  {SUB_STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => { setSubStyle(st.id); setSubStyleId(st.id); }}
                      style={{ background: st.fill || '#1e293b', color: st.color, textShadow: st.fill ? 'none' : '0 0 3px #000, 0 0 3px #000' }}
                      className={`col-span-2 min-h-[34px] rounded-lg border-2 px-1 text-[11px] font-black truncate active:scale-95 ${subStyleId === st.id ? 'border-emerald-400' : 'border-transparent'}`}
                    >{st.label}</button>
                  ))}
                  </VPane>
                  <VPane group="look" id="v" className="col-span-6 grid grid-cols-6 gap-1">
                  {toggles.filter((b) => b.k !== 'subs' && b.k !== 'size').map((b) => (
                    <button key={b.k} type="button" title={b.title} onClick={b.act} className={cls(b.k === 'motion' ? 6 : 3, b.on, 'blue')}>
                      <span>{b.icon}</span><span className="truncate">{b.label}</span>
                    </button>
                  ))}
                  <div className="col-span-6 text-[10px] font-black opacity-70 px-1 pt-0.5">{lang === 'ar' ? '📐 مقاس الفيديو · 🔊 الصوت' : '📐 Aspect · 🔊 Audio'}</div>
                  <div className="col-span-6 grid grid-cols-6 gap-1.5">
                    {ASPECTS.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => { setAspectId(a.id); setAspectSel(a.id); }}
                        className={`col-span-1 min-h-[34px] rounded-lg border-2 text-[10px] font-black active:scale-95 ${aspectSel === a.id ? 'border-emerald-400 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300' : 'border-slate-400/30 bg-slate-500/10 text-slate-500 dark:text-slate-400'}`}
                      >{a.label}</button>
                    ))}
                    <button
                      type="button"
                      title={lang === 'ar' ? 'تثبيت مستوى الصوت عند ' + LOUD_TARGET + ' LUFS داخل تصدير MP4' : 'Normalize loudness in MP4 export'}
                      onClick={() => { const n = !loudSel; setLoudOn(n); setLoudSel(n); }}
                      className={`col-span-2 min-h-[34px] rounded-lg border-2 text-[10px] font-black active:scale-95 truncate px-1 ${loudSel ? 'border-emerald-400 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300' : 'border-slate-400/30 bg-slate-500/10 text-slate-500 dark:text-slate-400'}`}
                    >🔊 {loudSel ? (lang === 'ar' ? 'مثبّت' : 'Norm') : (lang === 'ar' ? 'بلا تثبيت' : 'Off')}</button>
                  </div>
                  {aspMis.length > 0 && (
                    <div className="col-span-6 rounded-lg border border-amber-500/50 bg-amber-500/10 p-1.5 space-y-1">
                      <div className="text-[10px] font-black text-amber-400 leading-snug">{lang === 'ar' ? `⚠ ${aspMis.length} صورة مولَّدة بمقاس غير ${aspectSel}؛ قد تُقصّ أو تتمدد في الفيديو.` : `⚠ ${aspMis.length} image(s) were made for another aspect than ${aspectSel}.`}</div>
                      <button type="button" onClick={regenMismatch} className="w-full min-h-[34px] rounded-lg bg-amber-600 text-white text-[11px] font-black active:scale-95">
                        {aspBusy ? (lang === 'ar' ? `⏳ ${aspBusy} (اضغط للإيقاف)` : `⏳ ${aspBusy} (tap to stop)`) : (lang === 'ar' ? `🔄 أعيد توليدها بمقاس ${aspectSel} (${aspMis.length} طلب مجاني)` : `🔄 Regenerate for ${aspectSel} (${aspMis.length} free requests)`)}
                      </button>
                    </div>
                  )}
                  </VPane>
                  </VPane>
                  <VPane id="open">
                  <VTabBar group="open" isDarkMode={isDarkMode} tabs={[['hook', lang === 'ar' ? '🪝 الهوك' : '🪝 Hook'], ['io', lang === 'ar' ? '🎞 مقدمة وختام' : '🎞 Intro/Outro']]} />
                  <VPane group="open" id="hook"><HookBox ar={lang === 'ar'} isDarkMode={isDarkMode} text={inputText} hook={hook} onChange={setHook} sceneImgs={sceneItems.map((s: any) => s.imageUrl).filter(Boolean)} /></VPane>
                  <VPane group="open" id="io" className={`p-1.5 rounded-2xl border grid grid-cols-6 gap-1 select-none ${
            isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200/80'
          }`}>
                  {hook.on ? (
                    <div className="col-span-6 text-[10px] opacity-70 px-1 leading-snug">{lang === 'ar' ? '🎞 المقدمة معطّلة تلقائياً لأن الهوك مفعّل.' : '🎞 Intro is off while the hook is on.'}</div>
                  ) : (
                    <>
                  <div className="col-span-6 text-[10px] font-black opacity-70 px-1 pt-0.5">{lang === 'ar' ? '🎞 مقدمة الفيديو (مشهد 0، تظهر في تصدير MP4)' : '🎞 Video intro (scene 0, MP4 export)'}</div>
                  <button
                    type="button"
                    title={lang === 'ar' ? 'بطاقة افتتاح 3 ثوانٍ قبل الصوت' : '3s title card before audio'}
                    onClick={() => { const n = { ...intro, on: !intro.on }; setIntro(n); saveIntro(n); }}
                    className={cls(4, intro.on, 'amber')}
                  >
                    <span>🎞</span><span className="truncate">{intro.on ? (lang === 'ar' ? 'مفعّلة' : 'On') : (lang === 'ar' ? 'معطّلة' : 'Off')}</span>
                  </button>
                  <FieldBox grid value={intro.title} ar={lang === 'ar'} isDarkMode={isDarkMode} onClear={() => { const n = { ...intro, title: '' }; setIntro(n); saveIntro(n); }}>
                  <input
                    type="text"
                    value={intro.title}
                    maxLength={60}
                    disabled={!intro.on}
                    placeholder={lang === 'ar' ? 'العنوان (فارغ = أول جملة)' : 'Title (empty = first sentence)'}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => { const n = { ...intro, title: e.target.value }; setIntro(n); saveIntro(n); }}
                    className={`w-full min-w-0 min-h-[34px] rounded-lg border px-2 py-1 text-[10px] disabled:opacity-40 ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}
                  />
                  </FieldBox>
                    </>
                  )}
                  <div className="col-span-6 text-[10px] font-black opacity-70 px-1 pt-0.5">{lang === 'ar' ? '🔚 ختام الفيديو (بعد الصوت)' : '🔚 Video outro (after audio)'}</div>
                  <button
                    type="button"
                    title={lang === 'ar' ? 'بطاقة ختام 3 ثوانٍ بعد انتهاء الصوت' : '3s end card after audio'}
                    onClick={() => { const n = { ...outro, on: !outro.on }; setOutro(n); saveOutro(n); }}
                    className={cls(4, outro.on, 'amber')}
                  >
                    <span>🔚</span><span className="truncate">{outro.on ? (lang === 'ar' ? 'مفعّل' : 'On') : (lang === 'ar' ? 'معطّل' : 'Off')}</span>
                  </button>
                  <FieldBox grid value={outro.title} ar={lang === 'ar'} isDarkMode={isDarkMode} onClear={() => { const n = { ...outro, title: '' }; setOutro(n); saveOutro(n); }}>
                  <input
                    type="text"
                    value={outro.title}
                    maxLength={60}
                    disabled={!outro.on}
                    placeholder={lang === 'ar' ? 'مثال: تابعنا ليصلك الجديد' : 'e.g. Follow for more'}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => { const n = { ...outro, title: e.target.value }; setOutro(n); saveOutro(n); }}
                    className={`w-full min-w-0 min-h-[34px] rounded-lg border px-2 py-1 text-[10px] disabled:opacity-40 ${isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}
                  />
                  </FieldBox>
                  </VPane>
                  </VPane>
                </>
              );
            })()}
          <VPane id="brand" className="space-y-1.5">
          <VTabBar group="brand" isDarkMode={isDarkMode} tabs={[['cta', lang === 'ar' ? '🔔\nالاشتراك' : '🔔\nSubscribe'], ['wm', lang === 'ar' ? '💧\nالعلامة' : '💧\nMark'], ['more', lang === 'ar' ? '🎁\nالغلاف\nSRT' : '🎁\nCover\nSRT']]} />
          <VPane group="brand" id="cta"><CtaBox ar={lang === 'ar'} isDarkMode={isDarkMode} /></VPane>
          {(() => {
            const pep = { ar: lang === 'ar', isDarkMode, onToast: showToast, srt: voiceResult?.srtContent || '', coverSrc: sceneItems[0]?.imageUrl || '', coverTitle: intro.title.trim() || autoIntroTitle(inputText) };
            return (
              <>
                <VPane group="brand" id="wm"><PublishExtras {...pep} part="wm" /></VPane>
                <VPane group="brand" id="more"><PublishExtras {...pep} part="more" /></VPane>
              </>
            );
          })()}
          </VPane>
          </StepCard>
          <StepCard id="publish" icon="🚀" isDarkMode={isDarkMode} title={lang === 'ar' ? 'النشر' : 'Publish'}
            summary={isExportingVideo ? (lang === 'ar' ? 'جارٍ التصدير…' : 'exporting…') : voiceResult ? (lang === 'ar' ? 'جاهز للتصدير' : 'ready') : (lang === 'ar' ? 'ولّد الصوت أولاً' : 'make voice first')}>
          <ProduceBar
            ar={lang === 'ar'}
            isDarkMode={isDarkMode}
            busy={isGenerating || isGeneratingScenes || isExportingVideo}
            onToast={showToast}
            text={inputText}
            hasVoice={!!voiceResult}
            sceneTotal={sceneItems.length}
            sceneMissing={sceneItems.filter((s: SceneItem) => !s.imageUrl && !s.videoUrl).length}
            voiceEngine={voiceEngine}
            ttsServer={ttsServer}
            extraSubLangs={subLangs.filter((l: SubLang) => l !== 'ar').length}
            introOn={intro.on && !hook.on}
            estSec={() => resolveEffectiveDuration(voiceResult?.duration, voiceResult?.srtContent, inputText, speed, calibratedWordsPerSec)}
            api={produceApi}
          />
          {/* Enhanced Compact Export Grid (Space-saving responsive 6-button bar without MP3 redundancy) */}
          <div className="grid grid-cols-12 gap-1.5 sm:gap-2 pt-1 select-none [&>*]:col-span-3 [&>*:nth-child(-n+3)]:col-span-4">
            {/* 1. Preview Overlay Button (معاينة الفيديو وتدقيق التزامن) */}
            <button
              type="button"
              onClick={() => setShowVideoPreviewModal(true)}
              disabled={!voiceResult || isGenerating || isExportingVideo}
              style={{
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                ...(voiceResult && !isGenerating && !isExportingVideo
                  ? {
                      boxShadow: '0 4px 14px rgba(168, 85, 247, 0.28), inset 0 1px 2px rgba(255, 255, 255, 0.5)'
                    }
                  : {})
              }}
              className={`py-2.5 sm:py-3 px-1 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs cursor-pointer ${
                isDarkMode
                  ? 'bg-purple-950/70 hover:bg-purple-900/80 text-purple-300 border-purple-800/80 hover:border-purple-600/70'
                  : 'bg-purple-50 hover:bg-purple-100 text-purple-900 border-purple-200 hover:border-purple-300'
              }`}
              title={t.previewBtnDesc || (lang === 'ar' ? 'معاينة سريعة وتدقيق تزامن المشاهد والترجمة' : 'Check alignment of subtitles and 15s scenes')}
            >
              <Eye className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400 shrink-0" />
              <span className="text-xs sm:text-sm font-black tracking-wide leading-none whitespace-nowrap">
                {lang === 'ar' ? 'معاينة' : 'Preview'}
              </span>
            </button>

            {/* 2. MP4 Short (H.264 / AAC 9:16) */}
            <button
              type="button"
              onClick={handleDownloadVideo}
              disabled={!voiceResult || isGenerating || isExportingVideo}
              style={{
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                ...(voiceResult && !isGenerating && !isExportingVideo
                  ? {
                      boxShadow: '0 4px 14px rgba(6, 182, 212, 0.28), inset 0 1px 2px rgba(255, 255, 255, 0.5)'
                    }
                  : {})
              }}
              className={`py-2.5 sm:py-3 px-1 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs cursor-pointer ${
                isDarkMode
                  ? 'bg-cyan-950/60 hover:bg-cyan-900/70 text-cyan-300 border-cyan-800/70 hover:border-cyan-600/70'
                  : 'bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border-cyan-200 hover:border-cyan-300'
              }`}
              title="MP4 Short (H.264 + AAC 9:16 TikTok/Shorts)"
            >
              <Video className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-500 shrink-0" />
              <span className="text-xs sm:text-sm font-black tracking-wide leading-none whitespace-nowrap">
                MP4
              </span>
            </button>

            {/* 3. WAV Master Lossless */}
            <button
              type="button"
              onClick={handleDownloadMp3}
              disabled={!voiceResult || isGenerating || isExportingVideo}
              style={{
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                ...(voiceResult && !isGenerating && !isExportingVideo
                  ? {
                      boxShadow: '0 4px 14px rgba(59, 130, 246, 0.25), inset 0 1px 2px rgba(255, 255, 255, 0.5)'
                    }
                  : {})
              }}
              className={`py-2.5 sm:py-3 px-1 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs cursor-pointer ${
                isDarkMode
                  ? 'bg-blue-950/60 hover:bg-blue-900/70 text-blue-300 border-blue-800/70 hover:border-blue-600/70'
                  : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200 hover:border-blue-300'
              }`}
              title={lang === 'ar' ? 'تصدير الصوت MP3 مضغوطاً (أصغر ≈ 10 مرات)' : 'Export MP3 audio'}
            >
              <Download className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500 shrink-0" />
              <span className="text-xs sm:text-sm font-black tracking-wide leading-none whitespace-nowrap">
                MP3
              </span>
            </button>

            {/* WAV: الصوت الأصلي بلا ضغط */}
            <button
              type="button"
              onClick={handleDownloadWav}
              disabled={!voiceResult || isGenerating || isExportingVideo}
              className={`py-1.5 px-1 rounded-xl border flex flex-row items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs cursor-pointer ${
                isDarkMode
                  ? 'bg-blue-950/60 hover:bg-blue-900/70 text-blue-300 border-blue-800/70 hover:border-blue-600/70'
                  : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200 hover:border-blue-300'
              }`}
              title={lang === 'ar' ? 'تصدير الصوت WAV بجودة كاملة بلا ضغط' : 'Export lossless WAV'}
            >
              <Download className="w-4 h-4 shrink-0" />
              <span className="text-[11px] font-black leading-none whitespace-nowrap">WAV</span>
            </button>

            {/* 4. JSON Project Backup (3D Glassmorphism) */}
            <button
              type="button"
              onClick={handleExportJsonProject}
              disabled={!inputText.trim() || isGenerating || isExportingVideo}
              className={`py-2.5 sm:py-3 px-1 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs cursor-pointer ${
                isDarkMode
                  ? 'bg-amber-950/60 hover:bg-amber-900/70 text-amber-300 border-amber-800/70 hover:border-amber-600/70'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200 hover:border-amber-300'
              }`}
              title={lang === 'ar' ? 'تصدير كامل بيانات المشروع (JSON)' : 'Export Full Project Backup (JSON)'}
            >
              <Icon3DJson className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-xs sm:text-sm font-black tracking-wide leading-none whitespace-nowrap">
                JSON
              </span>
            </button>

            {/* 5. TXT Script */}
            <button
              type="button"
              onClick={handleDownloadTxt}
              disabled={!voiceResult || isGenerating || isExportingVideo}
              className={`py-2.5 sm:py-3 px-1 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-750 text-slate-200 border-slate-700 hover:border-slate-600'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200 hover:border-slate-300'
              }`}
              title="TXT"
            >
              <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 shrink-0" />
              <span className="text-xs sm:text-sm font-black tracking-wide leading-none whitespace-nowrap">
                TXT
              </span>
            </button>

            {/* 6. SRT Subtitles */}
            <button
              type="button"
              onClick={handleDownloadSrt}
              disabled={!voiceResult || isGenerating || isExportingVideo}
              className={`py-2.5 sm:py-3 px-1 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs cursor-pointer ${
                isDarkMode
                  ? 'bg-indigo-950/60 hover:bg-indigo-900/70 text-indigo-300 border-indigo-800/70 hover:border-indigo-600/70'
                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200 hover:border-indigo-300'
              }`}
              title="SRT"
            >
              <Subtitles className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400 shrink-0" />
              <span className="text-xs sm:text-sm font-black tracking-wide leading-none whitespace-nowrap">
                SRT
              </span>
            </button>
          </div>
          {audioExp && (() => {
            const el = Math.max(0, Math.floor((Date.now() - audioExp.t0) / 1000));
            const rem = audioExp.pct >= 10 ? Math.round((el * (100 - audioExp.pct)) / audioExp.pct) : null;
            return (
              <div className={`rounded-lg border px-2 py-1 text-[11px] font-bold flex items-center gap-2 tabular-nums ${isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}>
                <span className="shrink-0">{audioExp.kind} {Math.round(audioExp.pct)}%</span>
                <div className="flex-1 h-1.5 rounded bg-slate-500/30 overflow-hidden"><div className="h-full bg-blue-500 transition-all" style={{ width: `${audioExp.pct}%` }} /></div>
                <span className="shrink-0">⏱ {el}{lang === 'ar' ? 'ث' : 's'}{rem !== null ? ` · ≈${rem}${lang === 'ar' ? 'ث' : 's'}` : ''}</span>
              </div>
            );
          })()}
          {voiceResult && <SocialMetaBox text={voiceResult.txtContent} ar={lang === 'ar'} isDarkMode={isDarkMode} onToast={showToast} />}
          </StepCard>
        </section>

        {/* Bottom Clean System Status Bar (Non-overlapping, dedicated row) */}
        <div className="w-full flex items-center justify-center pt-2 select-none">
          <div className={`px-3.5 py-1.5 rounded-2xl text-[11px] font-extrabold flex items-center gap-2 border transition-all duration-300 ${
            showAutoSavedBadge
              ? (isDarkMode 
                  ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/60 shadow-md shadow-emerald-500/20' 
                  : 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-md shadow-emerald-500/10')
              : (isDarkMode 
                  ? 'bg-slate-900/80 text-slate-400 border-slate-800' 
                  : 'bg-white text-slate-500 border-slate-200/90')
          }`}>
            <span className={`w-2 h-2 rounded-full shrink-0 ${
              autosaveFailed ? 'bg-amber-500' : showAutoSavedBadge ? 'bg-emerald-500 animate-ping' : 'bg-emerald-500'
            }`} />
            <span className="text-xs">🔒☁️</span>
            <span className="tracking-tight">
              {autosaveFailed ? (lang === 'ar' ? '⚠️ الحفظ التلقائي متوقف: صدّر نسخة JSON' : lang === 'fr' ? '⚠️ Sauvegarde auto impossible : exportez le JSON' : '⚠️ Auto-save unavailable: export JSON') : (lang === 'ar' ? 'تم الحفظ تلقائياً في ذاكرة الجهاز' : lang === 'fr' ? 'Sauvegardé automatiquement' : 'Auto-saved locally')}
            </span>
          </div>
        </div>

      </div>

      {/* Dialogue Composer Modal (Mounted on-demand) */}
      {isDialogueModalOpen && (
        <DialogueComposerModal
          isOpen={isDialogueModalOpen}
          onClose={() => setIsDialogueModalOpen(false)}
          defaultDialect={selectedDialect}
          isDarkMode={isDarkMode}
          lang={lang}
          onInsertScript={(script) => {
            setInputText(script);
            showToast(t.toastDialogueInserted);
          }}
        />
      )}

      <DubbingModal isOpen={isDubOpen} onClose={() => setIsDubOpen(false)} isDarkMode={isDarkMode} showToast={showToast} onInsert={(t) => setInputText(t)} />

      {/* Multi-Platform URL Audio & Transcript Extractor Modal (Mounted on-demand) */}
      {isMultiPlatformModalOpen && (
        <MultiPlatformImportModal
          isOpen={isMultiPlatformModalOpen}
          onClose={() => setIsMultiPlatformModalOpen(false)}
          onTranscribe={handleTranscribeMultiPlatform}
          srtReady={!!importSrt}
          onDownloadSrt={handleDownloadImportSrt}
          exportLangs={importData ? Object.keys(importData.byLang) : null}
          onExport={handleExportImport}
          onTranslateMore={handleTranslateMore}
          moreStatus={moreStatus}
          isTranscribing={isMultiPlatformTranscribing}
          statusMessage={multiPlatformStatusMsg}
          isDarkMode={isDarkMode}
          lang={lang}
          t={t}
          showToast={showToast}
        />
      )}

      {/* AI Voice Cloning & Audio Fingerprinting Modal (Mounted on-demand) */}
      {isVoiceCloneModalOpen && (
        <VoiceCloneModal
          isOpen={isVoiceCloneModalOpen}
          onClose={() => setIsVoiceCloneModalOpen(false)}
          onApplyVoiceClone={(cloneData) => {
            setClonedVoiceSample(cloneData);
            showToast(lang === 'ar' ? `تم تفعيل بصمة الصوت (${cloneData.name}) بنجاح 🎙️✨` : `Voice clone (${cloneData.name}) applied! 🎙️✨`);
            confetti({ particleCount: 35, spread: 55, origin: { y: 0.5 } });
          }}
          activeClone={clonedVoiceSample}
          onRemoveActiveClone={() => {
            setClonedVoiceSample(null);
            showToast(lang === 'ar' ? 'تم إلغاء بصمة الصوت والرجوع للمعلق الافتراضي' : 'Reverted to default voice persona');
          }}
          isDarkMode={isDarkMode}
          lang={lang}
          showToast={showToast}
        />
      )}

      {/* Low-Resolution Video Preview & Subtitles Alignment Overlay Modal (Mounted on-demand) */}
      {showVideoPreviewModal && voiceResult && (
        <VideoPreviewOverlayModal
          isOpen={showVideoPreviewModal}
          onClose={() => setShowVideoPreviewModal(false)}
          audioBlobUrl={voiceResult.audioBlobUrl}
          duration={voiceResult.duration}
          text={voiceResult.txtContent}
          srtContent={voiceResult.srtSynthetic ? undefined : voiceResult.srtContent}
          waveformPoints={voiceResult.waveformPoints}
          sceneItems={sceneItems}
          singleImageUrl={sceneItems.length > 0 ? sceneItems[0].imageUrl : null}
          initialShowSubtitles={showVideoSubtitles}
          subtitleSize={subtitleSize}
          showWaveform={showWaveform}
          isDarkMode={isDarkMode}
          isEducationMode={isEducationMode}
          educationValueType={educationValueType}
          onTriggerExport={handleDownloadVideo}
          islamicShowText={islamicShowText}
          isExportingVideo={isExportingVideo}
          videoProgress={videoProgress}
          lang={lang}
          aspectId={aspectSel}
          onSubLangsChange={(l: SubLang[]) => setSubLangs(l)}
        />
      )}

      {/* Islamic Generator Modal */}
      {showIslamicModal && (
        <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setShowIslamicModal(false)}>
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-amber-500/40 rounded-3xl p-6 shadow-2xl space-y-5" onClick={e => e.stopPropagation()} dir="rtl">
            <div className="flex items-center justify-between border-b pb-3 border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">🕌</span>
                <h3 className="text-base font-black text-slate-900 dark:text-slate-100">
                  {lang === 'ar' ? 'توليد الخلفيات الإسلامية' : 'Islamic Backgrounds Generator'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIslamicModal(false)}
                className="w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs font-bold text-slate-800 dark:text-slate-200">
              <div className="space-y-1.5">
                <label className="block text-slate-700 dark:text-slate-300">
                  {lang === 'ar' ? 'النمط المعماري والفني:' : 'Artistic Style:'}
                </label>
                <select
                  value={islamicStyle}
                  onChange={(e) => setIslamicStyle(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs font-bold"
                >
                  <option value="random">{lang === 'ar' ? '✨ متنوع تلقائياً لكل المشاهد (موصى به)' : '✨ Random / Diverse'}</option>
                  <option value="mihrab">{lang === 'ar' ? '🕌 محراب وقوس إسلامي' : 'Mihrab Arch'}</option>
                  <option value="stars">{lang === 'ar' ? '⭐ تبليط النجوم الهندسية' : 'Geometric Stars'}</option>
                  <option value="medallion">{lang === 'ar' ? '🟢 ميدالية مركزية مزخرفة' : 'Central Medallion'}</option>
                  <option value="arabesque">{lang === 'ar' ? '🌿 أرابيسك نباتي متناسق' : 'Arabesque Vines'}</option>
                  <option value="night">{lang === 'ar' ? '🌙 سماء ليلية وقبة ومآذن' : 'Night Mosque Silhouette'}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-slate-700 dark:text-slate-300">
                  {lang === 'ar' ? 'لوحة الألوان:' : 'Color Palette:'}
                </label>
                <select
                  value={islamicPalette}
                  onChange={(e) => setIslamicPalette(e.target.value === 'auto' ? 'auto' : Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs font-bold"
                >
                  <option value="auto">{lang === 'ar' ? '🎨 تلقائي متجدد حسب المشاهد' : '🎨 Auto Diverse'}</option>
                  <option value="0">{lang === 'ar' ? 'أزرق وذهبي (Blue & Gold)' : 'Blue & Gold'}</option>
                  <option value="1">{lang === 'ar' ? 'أخضر وذهبي (Emerald & Gold)' : 'Emerald & Gold'}</option>
                  <option value="2">{lang === 'ar' ? 'أسود وذهبي (Black & Gold)' : 'Black & Gold'}</option>
                  <option value="3">{lang === 'ar' ? 'كريمي وفيروزي (Cream & Turquoise)' : 'Cream & Turquoise'}</option>
                  <option value="4">{lang === 'ar' ? 'عنابي وذهبي (Burgundy & Gold)' : 'Burgundy & Gold'}</option>
                  <option value="5">{lang === 'ar' ? 'رملي وبني (Sandy & Amber)' : 'Sandy & Amber'}</option>
                  <option value="6">{lang === 'ar' ? 'بنفسجي ليلي وفضي (Night Purple & Silver)' : 'Night Purple & Silver'}</option>
                  <option value="7">{lang === 'ar' ? 'فيروزي وأبيض (Turquoise & White)' : 'Turquoise & White'}</option>
                </select>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50">
                <div>
                  <span className="block text-xs font-black text-amber-900 dark:text-amber-200">
                    {lang === 'ar' ? 'كتابة النص على الخلفية' : 'Burn text on background'}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                    {lang === 'ar' ? 'إظهار نص المشهد بخطوط عربية أصيلة داخل لوح نصف شفاف' : 'Render scene text in authentic Arabic fonts'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIslamicShowText(!islamicShowText)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all ${
                    islamicShowText
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {islamicShowText ? (lang === 'ar' ? 'مفعّلة' : 'ON') : (lang === 'ar' ? 'معطّلة' : 'OFF')}
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={isGeneratingIslamic}
              onClick={() => guardedGen(handleGenerateIslamicScenes)}
              className="w-full min-h-[44px] py-3 rounded-2xl text-sm font-black bg-amber-600 hover:bg-amber-700 text-white shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isGeneratingIslamic ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{lang === 'ar' ? `جاري التوليد (${islamicProgress})...` : `Generating (${islamicProgress})...`}</span>
                </>
              ) : (
                <>
                  <span>🕌</span>
                  <span>{lang === 'ar' ? 'توليد لكل المشاهد' : 'Generate For All Scenes'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Manual Scenes Mode Modal (Prompts & Custom Image Uploads) */}
      {showManualImagesModal && (
        <ManualImagesModal
          isOpen={showManualImagesModal}
          onClose={() => setShowManualImagesModal(false)}
          sceneItems={sceneItems}
          onUpdateSceneImage={handleUpdateSceneImage}
          onUpdateScenePrompt={handleUpdateScenePrompt}
          lang={lang}
          isDarkMode={isDarkMode}
        />
      )}
      
      <ConfirmHost lang={lang} />
      <ImageZoomHost lang={lang} />
      <SnapshotModal 
        isOpen={isSnapshotModalOpen} 
        onClose={() => setIsSnapshotModalOpen(false)}
        onRestore={handleRestoreSnapshot}
        lang={lang}
      />

      <QuotaStatusModal
        isOpen={isQuotaModalOpen}
        onClose={() => setIsQuotaModalOpen(false)}
        status={quotaStatus}
        lang={lang}
      />

      <HelpModal
        isOpen={isHelpModalOpen}
        onClose={() => setIsHelpModalOpen(false)}
        isDarkMode={isDarkMode}
        lang={lang}
      />



    </div>
  );
}
