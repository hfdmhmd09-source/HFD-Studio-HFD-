import React, { useState, useRef, useEffect, useCallback } from 'react';
import { loadImageCors } from '../services/imageUtils';
import { getMotion, subscribeMotion, motionPose, MOTION_STILL, type MotionMode, type Pose } from '../services/motionPref';
import { getFx, setFx, subscribeFx, drawTransition, drawLook, activeWordIndex, drawLineHighlight, FX_DEFAULT, TRANS_LIST, GRADE_LIST, SUBHL_LIST, TRANS_LABEL, GRADE_LABEL, SUBHL_LABEL, type FxSettings, type TransKind, type GradeKind, type SubHl } from '../services/sceneFx';
import { getSceneIndexAtTime, getDynamicInterval } from '../services/storyboardTimingService';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  Download,
  Film,
  Subtitles,
  Sparkles,
  Layers,
  Clock,
  Eye,
  CheckCircle2,
  Maximize2
} from 'lucide-react';
import { SceneItem } from '../services/sceneImageService';
import { educationDetector, EducationValueType } from '../services/educationDetector';
import { loadSubLangs, saveSubLangs, ensureSubTranslations, subTracks, fitTracks, fitPaged, fitChunk, type SubLang } from '../services/subLangs';
import { drawImageText, IMG_TEXT_Y } from '../services/imageText';
import { drawWatermark } from '../services/watermark';
import { drawHook, drawHookBg, hookPreviewText, loadHook } from '../services/hook';
import { ensureHookImage } from '../services/hookImage';
import { drawCta, ctaLine, loadCta } from '../services/ctaCard';
import { canvasDir } from '../services/canvasText';
import { getSubStyle } from '../services/subStyles';
import { findAspect } from '../services/aspects';
import { buildTimedSubtitles, splitSentences, getSubOffset, setSubOffset, shiftSubs, pickSubtitle, getSyncInfo, subFrac, getSubChunk, setSubChunk, wordChunk } from '../services/subtitleSync';
import { transcribeWords, registerWordTimes, getWordTimes } from '../services/wordTimes';
import { saveWordTimes } from '../services/audioResultStore';
import { detectLang } from '../services/langDetect';
import { stripCues } from '../services/cueStrip';

interface VideoPreviewOverlayModalProps {
  isOpen: boolean;
  onClose: () => void;
  audioBlobUrl: string;
  duration: number;
  text: string;
  srtContent?: string;
  waveformPoints?: number[];
  sceneItems?: SceneItem[];
  singleImageUrl?: string | null;
  initialShowSubtitles?: boolean;
  subtitleSize?: 'normal' | 'large' | 'xl';
  showWaveform?: boolean;
  isDarkMode?: boolean;
  isEducationMode?: boolean;
  educationValueType?: EducationValueType;
  onTriggerExport: () => void;
  isExportingVideo?: boolean;
  videoProgress?: number;
  lang?: 'ar' | 'fr' | 'en';
  aspectId?: string;
  islamicShowText?: boolean;
  onSubLangsChange?: (l: SubLang[]) => void;
}

interface TimedSubtitleEntry {
  text: string;
  start: number;
  end: number;
  index: number;
}

export const VideoPreviewOverlayModal: React.FC<VideoPreviewOverlayModalProps> = ({
  isOpen,
  onClose,
  audioBlobUrl,
  duration,
  text,
  srtContent,
  waveformPoints = [],
  sceneItems = [],
  singleImageUrl,
  initialShowSubtitles = true,
  subtitleSize = 'large',
  showWaveform = true,
  isDarkMode = true,
  isEducationMode = false,
  educationValueType = 'all',
  onTriggerExport,
  isExportingVideo = false,
  videoProgress = 0,
  lang = 'ar',
  aspectId,
  islamicShowText = false,
  onSubLangsChange
}) => {
  const isAr = lang === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const preloadedImagesRef = useRef<(HTMLImageElement | null)[]>([]);

  // Playback & inspection states
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(initialShowSubtitles);
  const [motionMode, setMotionMode] = useState<MotionMode>(() => getMotion());
  useEffect(() => subscribeMotion(setMotionMode), []);
  const [fx, setFxState] = useState<FxSettings>(() => getFx());
  useEffect(() => subscribeFx(setFxState), []);
  const [showFx, setShowFx] = useState(false);
  const [imagesLoaded, setImagesLoaded] = useState(false);
  const [showScenesList, setShowScenesList] = useState(false);

  // Lock body scroll and collapse scene list whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setShowScenesList(false);
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  // Low-resolution 9:16 canvas settings (360x640 for lightweight, silky-smooth 60fps preview)
  const asp = findAspect(aspectId);
  const CANVAS_WIDTH = Math.round(asp.w / 2);
  const CANVAS_HEIGHT = Math.round(asp.h / 2);
  const totalDuration = Math.max(duration || 1, 1);

  // ترجمة موقَّتة من الصوت الفعلي (تحليل محلي)؛ حتى اكتمال التحليل يُستعمل التقدير
  const [synced, setSynced] = useState<{ key: string; subs: TimedSubtitleEntry[] } | null>(null);
  const [subOff, setSubOff] = useState<number>(getSubOffset);
  const [wtBusy, setWtBusy] = useState(false);
  const [wtMsg, setWtMsg] = useState('');
  const [wtVer, setWtVer] = useState(0);
  const [chunkN, setChunkN] = useState<number>(getSubChunk);
  const hasWt = !!synced && synced.subs.some((s: any) => s.wt);
  const [panel, setPanelS] = useState<'' | 't' | 'v'>(() => { try { const v = localStorage.getItem('hfd_prev_panel'); return v === 't' || v === 'v' ? v : ''; } catch { return ''; } });
  const setPanel = (p: '' | 't' | 'v') => { setPanelS(p); try { localStorage.setItem('hfd_prev_panel', p); } catch { /* تجاهل */ } };

  // توقيت دقيق لكل كلمة: طلب واحد لكل 50 ث من الصوت (Whisper على Cloudflare)، يُحفظ مع النتيجة
  const runWt = async () => {
    if (wtBusy || !audioBlobUrl) return;
    setWtBusy(true); setWtMsg(isAr ? 'جارٍ التفريغ…' : 'Transcribing…');
    try {
      const words = splitSentences(text).join(' ').split(' ').filter(Boolean);
      const wt = await transcribeWords(audioBlobUrl, words, detectLang(text) || undefined, (i, n) => setWtMsg((isAr ? 'جارٍ التفريغ ' : 'Transcribing ') + i + '/' + n));
      registerWordTimes(audioBlobUrl, wt);
      saveWordTimes(wt);
      setWtVer((v) => v + 1);

      setWtMsg('');
    } catch (e: any) {
      setWtMsg(String(e?.message || e).slice(0, 120));
    } finally {
      setWtBusy(false);
    }
  };
  const syncKey = `${audioBlobUrl}|${text}|${totalDuration}`;
  useEffect(() => {
    if (!isOpen || !audioBlobUrl || (srtContent && srtContent.includes('-->'))) return;
    let alive = true;
    buildTimedSubtitles(splitSentences(text), audioBlobUrl, totalDuration).then((subs) => { if (alive) setSynced({ key: syncKey, subs }); }).catch(() => {});
    return () => { alive = false; };
  }, [isOpen, audioBlobUrl, text, totalDuration, srtContent, wtVer]);

  // Compute timed subtitles matching video export engine
  const baseSubtitles: TimedSubtitleEntry[] = React.useMemo(() => {
    // If SRT is available, parse standard timestamps
    if (srtContent && srtContent.includes('-->')) {
      const blocks = srtContent.trim().split(/\n\s*\n/);
      const entries: TimedSubtitleEntry[] = [];
      let idx = 0;

      for (const block of blocks) {
        const lines = block.trim().split('\n');
        if (lines.length >= 2) {
          const timeMatch = lines[1].match(
            /(\d{2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[,.](\d{3})/
          );
          if (timeMatch) {
            const startSec =
              parseInt(timeMatch[1], 10) * 3600 +
              parseInt(timeMatch[2], 10) * 60 +
              parseInt(timeMatch[3], 10) +
              parseInt(timeMatch[4], 10) / 1000;
            const endSec =
              parseInt(timeMatch[5], 10) * 3600 +
              parseInt(timeMatch[6], 10) * 60 +
              parseInt(timeMatch[7], 10) +
              parseInt(timeMatch[8], 10) / 1000;
            const subTxt = lines.slice(2).join(' ').trim();
            if (subTxt) {
              entries.push({ text: subTxt, start: startSec, end: endSec, index: idx++ });
            }
          }
        }
      }
      if (entries.length > 0) return entries;
    }

    if (synced && synced.key === syncKey) return synced.subs;
    // Fallback: Sentence-based timing proportionally distributed
    const cleanText = stripCues(text).trim();
    const sentences = splitSentences(cleanText);

    const totalChars = sentences.reduce((sum, s) => sum + s.length, 0) || 1;
    let accumulated = 0;

    return sentences.map((sentence, idx) => {
      const sentDuration = Math.max(1.2, (sentence.length / totalChars) * totalDuration);
      const start = accumulated;
      const end = Math.min(totalDuration, start + sentDuration);
      accumulated = end;
      return { text: sentence, start, end, index: idx };
    });
  }, [text, srtContent, totalDuration, synced, syncKey]);
  const timedSubtitles: TimedSubtitleEntry[] = React.useMemo(() => shiftSubs(baseSubtitles, subOff), [baseSubtitles, subOff]);
  const [subLangs, setSubLangsLocal] = React.useState<SubLang[]>(() => loadSubLangs());
  React.useEffect(() => { if (isOpen) setSubLangsLocal(loadSubLangs()); }, [isOpen]);
  // تبديل لغة الترجمة من داخل المعاينة: نفس إعداد التطبيق (يُحفظ ويسري على التصدير)، وتبقى لغة واحدة على الأقل
  const toggleSubLang = (l: SubLang) => {
    const n = subLangs.includes(l) ? subLangs.filter((x: SubLang) => x !== l) : [...subLangs, l];
    if (!n.length) return;
    const o = (['ar', 'fr', 'en', 'ta'] as SubLang[]).filter((x: SubLang) => n.includes(x));
    setSubLangsLocal(o);
    saveSubLangs(o);
    onSubLangsChange?.(o);
  };
  // تكبير شاشة المعاينة (يُحفظ لكل جهاز)
  const [big, setBig] = React.useState<boolean>(() => { try { return localStorage.getItem('hfd_prev_big') === '1'; } catch { return false; } });
  const toggleBig = () => setBig((b: boolean) => { const v = !b; try { localStorage.setItem('hfd_prev_big', v ? '1' : '0'); } catch { /* ignore */ } return v; });
  const [trVer, setTrVer] = React.useState(0);
  React.useEffect(() => {
    if (!isOpen || subLangs.every((l: SubLang) => l === 'ar')) return;
    let on = true;
    ensureSubTranslations(baseSubtitles.map((s) => s.text), subLangs).then(() => { if (on) setTrVer((v: number) => v + 1); });
    return () => { on = false; };
  }, [isOpen, baseSubtitles, subLangs]);
  React.useEffect(() => {
    const h = loadHook();
    if (!isOpen || !h.on || !h.title.trim() || subLangs.every((l: SubLang) => l === 'ar')) return;
    let on = true;
    ensureSubTranslations([h.title.trim()], subLangs).then(() => { if (on) setTrVer((v: number) => v + 1); });
    return () => { on = false; };
  }, [isOpen, subLangs]);
  React.useEffect(() => {
    if (!isOpen) return;
    let on = true;
    ensureHookImage(loadHook().img).then(() => { if (on) setTrVer((v: number) => v + 1); }).catch(() => {});
    return () => { on = false; };
  }, [isOpen]);

  // Determine current scene index based on fixed 15-second Storyboard interval
  const SCENE_DURATION = getDynamicInterval(totalDuration); // للمشاهد بلا توقيت فقط (مثل التصدير)
  const sceneItemsRef = useRef(sceneItems);
  sceneItemsRef.current = sceneItems;
  const currentSceneIndex = getSceneIndexAtTime(currentTime, sceneItems as any, totalDuration);

  const activeSceneItem = sceneItems[currentSceneIndex] || null;

  // Find active subtitle
  const activeSubtitle = React.useMemo(() => pickSubtitle(timedSubtitles, currentTime), [currentTime, timedSubtitles]);
  const subsRef = useRef<TimedSubtitleEntry[]>([]);
  subsRef.current = timedSubtitles; // الحلقة تقرأ الترجمة الحالية بلا إعادة اشتراك عند كل تغيّر

  // Format seconds to mm:ss.ms
  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Preload scene images into memory for zero-lag rendering
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    preloadedImagesRef.current = [];
    setImagesLoaded(false);

    const loadImages = async () => {
      const imagesToLoad: string[] = [];
      if (sceneItems.length > 0) {
        sceneItems.forEach((item) => imagesToLoad.push(item.imageUrl));
      } else if (singleImageUrl) {
        imagesToLoad.push(singleImageUrl);
      }

      const promises = imagesToLoad.map((src) => loadImageCors(src));

      const loaded = await Promise.all(promises);
      if (isMounted) {
        preloadedImagesRef.current = loaded;
        setImagesLoaded(true);
      }
    };

    loadImages();

    return () => {
      isMounted = false;
    };
  }, [isOpen, sceneItems, singleImageUrl]);

  // Draw frame on canvas (low-res preview overlay: 360x640)
  const drawFrame = useCallback(
    (time: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = CANVAS_WIDTH;
      const height = CANVAS_HEIGHT;
      const progress = Math.min(1.0, time / totalDuration);

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      // 1. Determine active scene and previous scene for smooth cross-dissolve
      const sceneIndex = Math.min(
        getSceneIndexAtTime(time, sceneItemsRef.current as any, totalDuration),
        Math.max(0, preloadedImagesRef.current.length - 1)
      );
      const scIt: any = sceneItemsRef.current[sceneIndex];
      const scStart: number = scIt?.startSec ?? sceneIndex * SCENE_DURATION;
      const scEnd: number = scIt?.endSec ?? (sceneIndex + 1) * SCENE_DURATION;

      const activeImg = preloadedImagesRef.current[sceneIndex] || preloadedImagesRef.current[0] || null;
      let prevImg: HTMLImageElement | null = null;
      let transitionAlpha = 1.0;

      if (sceneIndex > 0 && preloadedImagesRef.current.length > 1) {
        prevImg = preloadedImagesRef.current[sceneIndex - 1] || null;
        const elapsedInScene = time - scStart;
        const crossFadeDuration = 0.45;
        if (elapsedInScene < crossFadeDuration && prevImg && prevImg !== activeImg) {
          transitionAlpha = Math.min(1.0, elapsedInScene / crossFadeDuration);
        }
      }

      // Helper to draw image cover
      const poseFor = (idx: number, t: number): Pose => {
        const it: any = sceneItemsRef.current[idx];
        const el: any = preloadedImagesRef.current[idx];
        if (!it || typeof it.startSec !== 'number' || typeof it.endSec !== 'number' || !(it.endSec > it.startSec) || !el || el.tagName === 'VIDEO') return MOTION_STILL;
        return motionPose(idx, (t - it.startSec) / (it.endSec - it.startSec), motionMode, it.endSec - it.startSec);
      };
      const drawCover = (img: HTMLImageElement, alpha: number, pose: Pose = MOTION_STILL) => {
        if (!img || !img.complete || img.naturalWidth === 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        const srcW = img.naturalWidth;
        const srcH = img.naturalHeight * 0.94; // نفس قصّ التصدير (آخر 6%)
        const scale = Math.max(width / srcW, height / srcH) * pose.z;
        const sw = srcW * scale;
        const sh = srcH * scale;
        const sx = (width - sw) / 2 + pose.ox * (sw - width) / 2;
        const sy = (height - sh) / 2 + pose.oy * (sh - height) / 2;
        ctx.drawImage(img, 0, 0, srcW, srcH, sx, sy, sw, sh);
        ctx.restore();
      };

      // Draw background
      if (activeImg && activeImg.complete && activeImg.naturalWidth > 0) {
        if (prevImg && transitionAlpha < 1.0) {
          const pI = prevImg, aI = activeImg;
          drawTransition(ctx, width, height, fx.trans, transitionAlpha, sceneIndex, (al) => drawCover(pI, al, poseFor(sceneIndex - 1, Infinity)), (al) => drawCover(aI, al, poseFor(sceneIndex, time)));
        } else {
          drawCover(activeImg, 1.0, poseFor(sceneIndex, time));
        }
        drawLook(ctx, width, height, fx, time);

        // Cinematic Top & Bottom Vignette for text clarity
        const overlay = ctx.createLinearGradient(0, 0, 0, height);
        overlay.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
        overlay.addColorStop(0.3, 'rgba(15, 23, 42, 0.15)');
        overlay.addColorStop(0.65, 'rgba(15, 23, 42, 0.35)');
        overlay.addColorStop(0.85, 'rgba(2, 6, 23, 0.88)');
        overlay.addColorStop(1, 'rgba(2, 6, 23, 0.98)');
        ctx.fillStyle = overlay;
        ctx.fillRect(0, 0, width, height);
      } else {
        // Fallback procedural backdrop
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(0.5, '#1e1b4b');
        grad.addColorStop(1, '#020617');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        const radial = ctx.createRadialGradient(width / 2, height * 0.45, 10, width / 2, height * 0.45, width * 0.6);
        radial.addColorStop(0, 'rgba(56, 189, 248, 0.2)');
        radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = radial;
        ctx.fillRect(0, 0, width, height);
      }

      { const hp = loadHook(); if (hp.place === 'in' && time < hp.sec && hookPreviewText(subLangs)) drawHookBg(ctx, width, height, time, hp.sec); }
      // 2. شريط التطبيق العلوي (اختياري، مطفأ افتراضياً)
      ctx.fillStyle = loadCta().brand ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0)';
      ctx.font = 'bold 13px "Cairo", "Tajawal", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🎙️ HFD Studio', width / 2, 32);

      // Active 15s Scene Tag at Top Right / Center
      const totalScenes = Math.max(1, sceneItems.length || Math.ceil(totalDuration / 15));
      const sceneBadgeText = isAr
        ? `مشهد ${sceneIndex + 1}/${totalScenes} • ⏱️ ${Math.round(scEnd - scStart)}ث`
        : `Scene ${sceneIndex + 1}/${totalScenes} • ⏱️ ${Math.round(scEnd - scStart)}s`;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      const badgeW = 120;
      const badgeH = 22;
      const badgeX = (width - badgeW) / 2;
      const badgeY = 42;
      if (ctx.roundRect) {
        ctx.beginPath();
        ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 11);
        ctx.fill();
      } else {
        ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
      }
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#d8b4fe';
      ctx.font = 'bold 10px "Cairo", "Tajawal", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(sceneBadgeText, width / 2, badgeY + 15);

      // Education Tag if enabled
      const subNow = pickSubtitle(subsRef.current, time);
      const currentSubText = subNow ? subNow.text : text.slice(0, 60);
      const eduTag = isEducationMode
        ? (educationDetector.detectEducationTag(currentSubText, educationValueType) || educationDetector.getSceneVisualHint(currentSubText, sceneIndex + 1, educationValueType))
        : null;
      if (eduTag) {
        const eduY = 70;
        const displayBadge = `${eduTag.icon ? eduTag.icon + ' ' : ''}${eduTag.badge}`;
        const eduW = Math.min(width - 40, Math.max(190, displayBadge.length * 9.5));
        const eduH = 22;
        const eduX = (width - eduW) / 2;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        if (ctx.roundRect) {
          ctx.beginPath();
          ctx.roundRect(eduX, eduY, eduW, eduH, 9);
          ctx.fill();
        } else {
          ctx.fillRect(eduX, eduY, eduW, eduH);
        }
        ctx.strokeStyle = eduTag.themeColor;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = eduTag.type === 'hadith' ? '#fef08a' : eduTag.type === 'quran' ? '#a7f3d0' : eduTag.type === 'story' ? '#6ee7b7' : eduTag.type === 'wisdom' ? '#c4b5fd' : '#67e8f9';
        ctx.font = 'bold 10px "Cairo", "Tajawal", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(displayBadge, width / 2, eduY + 15);
      }

      // نص مكتوب على صورة المشهد (إن وُجد)
      drawImageText(ctx, width, height, (sceneItemsRef.current[sceneIndex] as any)?.overlay);
      { const hp0 = loadHook(); const hs = hp0.sec; if (hp0.place !== 'pre' && time < hs) { const hk = hookPreviewText(subLangs); if (hk) drawHook(ctx, width, height, hk, time, hs); } }
      drawCta(ctx, width, height, loadCta().on ? ctaLine(text) : '', time, totalDuration, loadHook().on && loadHook().place !== 'pre' ? loadHook().sec : 0, ((sceneItemsRef.current[sceneIndex] as any)?.overlay?.text ? IMG_TEXT_Y[(sceneItemsRef.current[sceneIndex] as any).overlay.pos as 'top'] : undefined));
      drawWatermark(ctx, width, height, undefined, time, false, { hookSec: loadHook().on && loadHook().place !== 'pre' ? loadHook().sec : 0, total: totalDuration });

      // 3. BURN-IN SUBTITLES (Lower third of 9:16 frame)
      if (showSubtitles && !(islamicShowText && (sceneItemsRef.current[sceneIndex] as any)?.bgKind === 'islamic-draw')) {
        // v94: نفس منطق التصدير (حجم الترجمة + ضبط تلقائي) بمقياس المعاينة
        const k = Math.min(width, height) / 1080;
        const subBoxWidth = width - 36;
        const subBoxX = 18;
        const ss = getSubStyle();
        const baseSize = (subtitleSize === 'xl' ? 46 : subtitleSize === 'large' ? 38 : 27) * k * ss.scale;
        const minSize = 27 * k;
        const maxTextW = subBoxWidth - 36 * k;
        const tracks = subTracks(currentSubText, subLangs);
        const ch = chunkN ? wordChunk(subNow, time, chunkN) : null;
        const fit: ReturnType<typeof fitPaged> & { fonts?: number[] } = ch ? fitChunk(ctx, currentSubText, subLangs, ch.text, maxTextW, baseSize, subFrac(subNow, time)) : fitPaged(ctx, tracks, maxTextW, baseSize, subFrac(subNow, time));
        const fontPx = fit.fontPx;
        const lines = fit.lines;
        const displayLines = lines.slice(0, ch || tracks.length > 1 ? 6 : 4);
        const fonts = displayLines.map((_l, i) => (fit.fonts ? fit.fonts[i] : fontPx));
        const hs = fonts.map((f) => Math.round(f * 1.35));
        const cy: number[] = [];
        hs.forEach((h, i) => cy.push(i ? cy[i - 1] + (hs[i - 1] + h) / 2 : 0));
        const subBoxHeight = Math.max(110 * k, hs.reduce((a, b) => a + b, 0) + 46 * k);
        const subY = showWaveform ? height * Math.min(0.70, ss.y) : height * ss.y;

        if (ss.fill) {
          const bx = ss.full ? 0 : subBoxX, bw = ss.full ? width : subBoxWidth;
          ctx.fillStyle = ss.fill;
          if (ctx.roundRect && ss.radius > 0) {
            ctx.beginPath();
            ctx.roundRect(bx, subY, bw, subBoxHeight, ss.radius * k);
            ctx.fill();
          } else {
            ctx.fillRect(bx, subY, bw, subBoxHeight);
          }
          if (ss.border) { ctx.strokeStyle = ss.border; ctx.lineWidth = 1.2; ctx.stroke(); }
        }

        const startLineY = subY + (subBoxHeight - (cy.length ? cy[cy.length - 1] : 0)) / 2;
        const hlWord = ch ? (chunkN > 1 && fx.subHl !== 'off' ? ch.local : -1) : tracks.length === 1 && fx.subHl !== 'off' && subNow && subNow.end > subNow.start
          ? activeWordIndex(currentSubText, subFrac(subNow, time))
          : -1;
        let wordsBefore = fit.wordOffset;
        displayLines.forEach((line, lIdx) => {
          const lineY = startLineY + cy[lIdx] + fonts[lIdx] * 0.3;
          ctx.font = `bold ${fonts[lIdx]}px "Cairo", "Tajawal", sans-serif`;
          ctx.textAlign = 'center';
          ctx.direction = canvasDir(line);
          ctx.strokeStyle = ss.stroke;
          ctx.lineWidth = ss.strokeW * k * 1.5;
          if (ss.strokeW > 0) ctx.strokeText(line, width / 2, lineY);
          ctx.fillStyle = fit.tIdx[lIdx] ? ss.color2 : ss.color;
          ctx.shadowColor = ss.glow || 'transparent'; ctx.shadowBlur = ss.glow ? 14 * k : 0;
          ctx.fillText(line, width / 2, lineY);
          ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
          if (hlWord >= 0 && !(ch && fit.tIdx[lIdx])) drawLineHighlight(ctx, line, hlWord - wordsBefore, width / 2, lineY, fx.subHl);
          wordsBefore += line.split(' ').length;
          ctx.direction = 'inherit';
        });
      }

      // 4. Reactive Waveform visualizer
      const waveCenterY = height * 0.89;
      const waveWidth = width - 60;
      const barsCount = 36;
      const barWidth = (waveWidth / barsCount) * 0.65;
      const barGap = (waveWidth / barsCount) * 0.35;
      const startX = 30;

      if (showWaveform)
      for (let i = 0; i < barsCount; i++) {
        const pointIdx = Math.floor((i / barsCount) * (waveformPoints.length || 1));
        const rawPeak = waveformPoints[pointIdx] || 0.25;

        const timePhase = time * 4.5 + i * 0.35;
        const livePulse = isPlaying ? Math.sin(timePhase) * 0.2 + Math.cos(timePhase * 1.6) * 0.12 : 0.05;
        const isPlayed = i / barsCount <= progress;

        const barHeight = Math.max(7, (rawPeak + livePulse) * 75);
        const bx = startX + i * (barWidth + barGap);
        const by = waveCenterY - barHeight / 2;

        if (isPlayed) {
          const barGrad = ctx.createLinearGradient(0, by, 0, by + barHeight);
          barGrad.addColorStop(0, '#38bdf8');
          barGrad.addColorStop(0.5, '#818cf8');
          barGrad.addColorStop(1, '#c084fc');
          ctx.fillStyle = barGrad;
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        }

        if (ctx.roundRect) {
          ctx.beginPath();
          ctx.roundRect(bx, by, barWidth, barHeight, 2);
          ctx.fill();
        } else {
          ctx.fillRect(bx, by, barWidth, barHeight);
        }
      }
    },
    [fx, motionMode, CANVAS_WIDTH, CANVAS_HEIGHT, totalDuration, SCENE_DURATION, isAr, isEducationMode, educationValueType, text, showSubtitles, waveformPoints, isPlaying, sceneItems.length, subtitleSize, showWaveform, subLangs, trVer, chunkN, islamicShowText]
  );

  // Audio animation frame synchronization loop
  useEffect(() => {
    if (!isOpen) return;

    const audio = audioRef.current;
    if (!audio) return;

    const updateLoop = () => {
      if (audio && !audio.paused) {
        const t = audio.currentTime;
        drawFrame(t);
        setCurrentTime((prev) => (Math.abs(prev - t) >= 0.1 ? t : prev));
      }
      animFrameRef.current = requestAnimationFrame(updateLoop);
    };

    animFrameRef.current = requestAnimationFrame(updateLoop);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [isOpen, drawFrame]);

  // Initial frame render when opened or images load
  useEffect(() => {
    if (isOpen && !isPlaying) {
      drawFrame(currentTime);
    }
  }, [isOpen, imagesLoaded, currentTime, drawFrame, isPlaying]);

  // Handle Play/Pause
  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      audio.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  // Handle Slider Seek
  const handleSeek = (newSec: number) => {
    const audio = audioRef.current;
    setCurrentTime(newSec);
    if (audio) {
      audio.currentTime = newSec;
    }
    drawFrame(newSec);
  };

  // Handle Scene Jump (Jump directly to scene start: 0s, 15s, 30s...)
  const handleJumpToScene = (sceneIdx: number) => {
    const it: any = sceneItems[sceneIdx];
    const targetSec = Math.min(it?.startSec ?? sceneIdx * SCENE_DURATION, Math.max(0, totalDuration - 0.5));
    handleSeek(targetSec);
  };

  // Keyboard shortcut listener
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(Math.max(0, currentTime - 2));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSeek(Math.min(totalDuration, currentTime + 2));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentTime, totalDuration]);

  if (!isOpen) return null;

  const totalScenesCount = Math.max(1, sceneItems.length || Math.ceil(totalDuration / 15));

  return (
    <div
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
      className="fixed inset-0 z-50 flex items-center justify-center p-1 sm:p-4 select-none animate-in fade-in duration-200"
    >
      {/* Hidden audio element for synchronous playback */}
      <audio
        ref={audioRef}
        src={audioBlobUrl}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
          if (audioRef.current) audioRef.current.currentTime = 0;
          drawFrame(0);
        }}
        muted={isMuted}
        preload="auto"
      />

      {/* Main Solid Modal Container (opacity: 1, 100% solid color, z-index 51, rounded 20px, max-height 92dvh) */}
      <div
        style={{
          opacity: 1,
          backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
          borderRadius: '20px',
          maxHeight: '98dvh',
          zIndex: 51
        }}
        className="w-full max-w-md sm:max-w-lg md:max-w-xl border border-slate-700/60 flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200"
      >
        {/* Header Bar: Height <= 52px, Title 16px, Badge 11px, Close button 40px, Subtitle 12px gray single line */}
        <div
          style={{ height: '52px', maxHeight: '52px' }}
          className="px-3 sm:px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-100 dark:bg-slate-900"
        >
          <div className="min-w-0 flex-1 pr-2">
            <div className="flex items-center gap-2">
              <h3 className="text-[16px] font-bold text-slate-900 dark:text-slate-100 leading-tight">
                {isAr ? 'معاينة سريعة' : 'Quick Preview'}
              </h3>
              <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 border border-purple-500/30">
                {asp.id}
              </span>
              <button
                type="button"
                onClick={toggleBig}
                className="text-[10px] font-bold px-1.5 py-0.5 rounded border border-slate-500/50 text-slate-300 hover:bg-slate-700/40 active:scale-95 transition-all"
                title={isAr ? 'تكبير أو تصغير شاشة المعاينة' : 'Enlarge or shrink the preview'}
              >
                {big ? (isAr ? '⤡ تصغير' : '⤡ Shrink') : (isAr ? '⤢ تكبير' : '⤢ Enlarge')}
              </button>
            </div>
            <p className="text-[12px] text-slate-400 truncate leading-tight mt-0.5">
              {isAr ? 'تدقيق تطابق النصوص والتوقيت...' : 'Check text & timing synchronization...'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{ width: '40px', height: '40px' }}
            className="rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 transition-all shrink-0 cursor-pointer"
            title={isAr ? 'إغلاق' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 flex flex-col items-center">
          {/* Optional Scenes Collapsible Button & List */}
          <div className="w-full max-w-[340px] mt-2 order-2">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowScenesList(prev => !prev)}
                className="px-2 py-0.5 rounded-lg text-[10px] font-bold border border-slate-300 dark:border-slate-750 bg-slate-100 dark:bg-slate-850 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <span>📋 {isAr ? `المشاهد (${totalScenesCount})` : `Scenes (${totalScenesCount})`}</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => setShowFx((v) => !v)} className="px-2 py-0.5 rounded-lg text-[10px] font-bold border border-transparent bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  🎞 {isAr ? 'المؤثرات' : 'Effects'} {showFx ? '▲' : '▼'}
                </button>
                <button
                  type="button"
                  onClick={() => { onClose(); onTriggerExport(); }}
                  disabled={isExportingVideo}
                  title={isAr ? 'تنزيل MP4' : 'Download MP4'}
                  aria-label={isAr ? 'تنزيل MP4' : 'Download MP4'}
                  className="px-2 py-0.5 rounded-lg bg-blue-600 text-white disabled:opacity-50 flex items-center active:scale-95"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* صف واحد: التوقيت والعرض (لوحتان مطويتان، تُحفظ آخر حالة) */}
            <div className="mt-1.5 flex items-center gap-1.5 text-[10px]" dir={isAr ? 'rtl' : 'ltr'}>
              <button type="button" onClick={() => setPanel(panel === 't' ? '' : 't')} className={'flex-1 min-w-0 px-2 py-1 rounded-lg font-bold truncate border ' + (panel === 't' ? 'bg-sky-600 border-sky-500 text-white' : 'bg-slate-200 dark:bg-slate-800 border-transparent text-slate-600 dark:text-slate-300')}>
                ⏱ {isAr ? 'التوقيت' : 'Timing'} <span className="font-mono" dir="ltr">{subOff > 0 ? '+' : ''}{subOff.toFixed(2)}s</span>{!!audioBlobUrl && !hasWt && <span className="text-amber-400"> ●</span>} {panel === 't' ? '▲' : '▼'}
              </button>
              <button type="button" onClick={() => setPanel(panel === 'v' ? '' : 'v')} className={'flex-1 min-w-0 px-2 py-1 rounded-lg font-bold truncate border ' + (panel === 'v' ? 'bg-sky-600 border-sky-500 text-white' : 'bg-slate-200 dark:bg-slate-800 border-transparent text-slate-600 dark:text-slate-300')}>
                💬 {isAr ? 'العرض: ' : 'Show: '}{chunkN === 0 ? (isAr ? 'جملة' : 'Sentence') : chunkN === 1 ? (isAr ? 'كلمة' : '1 word') : chunkN === 2 ? (isAr ? 'كلمتان' : '2 words') : (isAr ? '3 كلمات' : '3 words')} {panel === 'v' ? '▲' : '▼'}
              </button>
            </div>
            {panel === 't' && (
              <div className="mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 space-y-1">
              <div className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-400" dir="ltr">
                <span className="shrink-0 font-bold">{isAr ? 'تأخير الترجمة' : 'Sub delay'}</span>
                <input
                  type="range" min={-1.5} max={1.5} step={0.05} value={subOff}
                  onChange={(e) => { const v = parseFloat(e.target.value); setSubOff(v); setSubOffset(v); }}
                  className="flex-1 min-w-0"
                />
                <span className="shrink-0 w-11 text-center font-mono">{subOff > 0 ? '+' : ''}{subOff.toFixed(2)}s</span>
                <button type="button" onClick={() => { setSubOff(0); setSubOffset(0); }} className="shrink-0 px-1.5 rounded bg-slate-200 dark:bg-slate-800" aria-label="reset">↺</button>
              </div>
              {(() => {
                const si = getSyncInfo();
                if (si.src === 'none' || !synced) return null;
                const srcAr = si.src === 'words' ? 'أزمنة الكلمات' : si.src === 'dry' ? 'صوت بشري' : si.src === 'mix' ? 'الدمج' : 'تقدير';
                return (
                  <div className="mt-0.5 text-[9px] text-slate-500 leading-snug" dir={isAr ? 'rtl' : 'ltr'}>
                    {(isAr ? 'التوقيت: ' : 'Timing: ') + srcAr + (si.src === 'words' ? '' : ' · ' + (isAr ? 'وقفات ' : 'pauses ') + si.pauses + '/' + si.need + ' · ' + (si.dp ? (isAr ? 'ديناميكي' : 'dynamic') : (isAr ? 'تناسبي' : 'proportional')) + ' · ' + si.gap + 's')}
                  </div>
                );
              })()}
              {isOpen && !!audioBlobUrl && (
                <div className="mt-0.5 flex items-center gap-1.5 text-[9px]" dir={isAr ? 'rtl' : 'ltr'}>
                  <button type="button" disabled={wtBusy} onClick={runWt} className="shrink-0 px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 disabled:opacity-50">{wtBusy ? '…' : (isAr ? '🎯 توقيت دقيق' : '🎯 Exact timing')}</button>
                  <span className="min-w-0 text-slate-500 leading-snug">{wtMsg || (() => { const w = getWordTimes(audioBlobUrl); return w ? (isAr ? 'كلمات: ' : 'Words: ') + w.m + '/' + w.n + (w.g === 'segment' ? (isAr ? ' (بدقة المقطع)' : ' (segment-level)') : '') : ''; })()}</span>
                </div>
              )}
                {isOpen && !!audioBlobUrl && !hasWt && !wtBusy && (
                  <div className="text-[10px] font-bold text-amber-500 leading-snug" dir={isAr ? 'rtl' : 'ltr'}>
                    {isAr ? '⚠ التوقيت الدقيق لم يُطبَّق بعد: التوقيت الحالي تقديري. اضغط «🎯 توقيت دقيق» (≈ ' : '⚠ Exact timing not applied yet: current timing is an estimate. Tap "🎯 Exact timing" (≈ '}{Math.max(1, Math.ceil(totalDuration / 50))}{isAr ? ' طلب Cloudflare مجاني، ويُحفظ بعدها).' : ' free Cloudflare requests, then saved).'}
                  </div>
                )}
              </div>
            )}
            {panel === 'v' && isOpen && !!audioBlobUrl && (
              <div className="mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 space-y-1">
              <div className="flex items-center gap-1 text-[10px]" dir={isAr ? 'rtl' : 'ltr'}>
                <span className="shrink-0 text-slate-500">{isAr ? 'العرض' : 'Show'}</span>
                {[0, 1, 2, 3].map((n) => (
                  <button key={n} type="button" disabled={n > 0 && !hasWt} onClick={() => { setChunkN(n); setSubChunk(n); }} className={'px-2 py-0.5 rounded disabled:opacity-40 ' + (chunkN === n ? 'bg-sky-600 text-white' : 'bg-slate-200 dark:bg-slate-800')}>{n === 0 ? (isAr ? 'جملة' : 'Sentence') : n === 1 ? (isAr ? 'كلمة' : '1 word') : n === 2 ? (isAr ? 'كلمتان' : '2 words') : (isAr ? '3 كلمات' : '3 words')}</button>
                ))}
              </div>
                {!hasWt && (
                  <div className="text-[10px] font-bold text-amber-500 leading-snug" dir={isAr ? 'rtl' : 'ltr'}>{isAr ? '⚠ «كلمة/كلمتان/3 كلمات» تتطلب «🎯 توقيت دقيق» ولم يُطبَّق بعد (افتح ⏱ التوقيت).' : '⚠ Word modes need "🎯 Exact timing", not applied yet (open ⏱ Timing).'}</div>
                )}
              </div>
            )}

            <div className="mt-1.5 text-[10px]">
              {showFx && (
                <div className="mt-1.5 p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 space-y-1 text-slate-600 dark:text-slate-300">
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="flex items-center gap-1 min-w-0">
                      <span className="shrink-0 font-bold">{isAr ? 'الانتقال' : 'Trans.'}</span>
                      <select value={fx.trans} onChange={(e) => setFx({ trans: e.target.value as TransKind })} className="flex-1 min-w-0 rounded bg-slate-200 dark:bg-slate-800 px-1 py-0.5">
                        {TRANS_LIST.map((k) => (<option key={k} value={k}>{TRANS_LABEL[k][isAr ? 0 : 1]}</option>))}
                      </select>
                    </label>
                    <label className="flex items-center gap-1 min-w-0">
                      <span className="shrink-0 font-bold">{isAr ? 'الألوان' : 'Color'}</span>
                      <select value={fx.grade} onChange={(e) => setFx({ grade: e.target.value as GradeKind })} className="flex-1 min-w-0 rounded bg-slate-200 dark:bg-slate-800 px-1 py-0.5">
                        {GRADE_LIST.map((k) => (<option key={k} value={k}>{GRADE_LABEL[k][isAr ? 0 : 1]}</option>))}
                      </select>
                    </label>
                  </div>
                  <div className="flex items-center gap-1.5" dir="ltr">
                    <span className="w-14 shrink-0 font-bold" dir="auto">{isAr ? 'شدة اللون' : 'Color amt'}</span>
                    <input type="range" min={0} max={1} step={0.05} value={fx.gradeAmt} disabled={fx.grade === 'none'} onChange={(e) => setFx({ gradeAmt: parseFloat(e.target.value) })} className="flex-1 min-w-0 h-4" />
                    <span className="w-8 text-center font-mono">{Math.round(fx.gradeAmt * 100)}%</span>
                  </div>
                  <div className="flex items-center gap-1.5" dir="ltr">
                    <span className="w-14 shrink-0 font-bold" dir="auto">{isAr ? 'حبيبات' : 'Grain'}</span>
                    <input type="range" min={0} max={1} step={0.05} value={fx.grain} onChange={(e) => setFx({ grain: parseFloat(e.target.value) })} className="flex-1 min-w-0 h-4" />
                    <span className="w-8 text-center font-mono">{Math.round(fx.grain * 100)}%</span>
                  </div>
                  <div className="flex items-center gap-1.5" dir="ltr">
                    <span className="w-14 shrink-0 font-bold" dir="auto">{isAr ? 'تعتيم' : 'Vignette'}</span>
                    <input type="range" min={0} max={1} step={0.05} value={fx.vignette} onChange={(e) => setFx({ vignette: parseFloat(e.target.value) })} className="flex-1 min-w-0 h-4" />
                    <span className="w-8 text-center font-mono">{Math.round(fx.vignette * 100)}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="shrink-0 font-bold">{isAr ? 'إبراز' : 'Glow'}</span>
                    <select value={fx.subHl} onChange={(e) => setFx({ subHl: e.target.value as SubHl })} className="flex-1 min-w-0 rounded bg-slate-200 dark:bg-slate-800 px-1 py-0.5">
                      {SUBHL_LIST.map((k) => (<option key={k} value={k}>{SUBHL_LABEL[k][isAr ? 0 : 1]}</option>))}
                    </select>
                    <button type="button" onClick={() => setFx({ ...FX_DEFAULT })} className="shrink-0 px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-bold" title={isAr ? 'إعادة الضبط (بلا مؤثرات)' : 'Reset (no effects)'}>↺</button>
                    <button type="button" onClick={() => setShowFx(false)} className="shrink-0 px-2 py-0.5 rounded bg-cyan-600 text-white font-bold">{isAr ? 'تم ✓' : 'Done ✓'}</button>
                  </div>
                </div>
              )}
            </div>

            {/* Collapsed/Expanded Simple Scene Rows List (No images, single row per scene) */}
            {showScenesList && (
              <div className="mt-2 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 max-h-36 overflow-y-auto space-y-1 scrollbar-thin animate-in fade-in">
                {Array.from({ length: totalScenesCount }).map((_, sIdx) => {
                  const isActive = sIdx === currentSceneIndex;
                  const item = sceneItems[sIdx];
                  const startSec = (item as any)?.startSec ?? sIdx * SCENE_DURATION;
                  const endSec = (item as any)?.endSec ?? Math.min(totalDuration, (sIdx + 1) * SCENE_DURATION);
                  return (
                    <div
                      key={sIdx}
                      onClick={() => handleJumpToScene(sIdx)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer transition-all ${
                        isActive
                          ? 'bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30'
                          : 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[10px] shrink-0 font-bold">#{sIdx + 1}</span>
                        <span className="truncate text-[11px]">
                          {item?.sentenceText || (isAr ? `مشهد #${sIdx + 1}` : `Scene #${sIdx + 1}`)}
                        </span>
                      </div>
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="font-mono text-[9px] shrink-0 text-slate-400 inline-block">
                        {formatTime(startSec)} - {formatTime(endSec)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 4) In the Center: 9:16 Video Preview Board with max-height 50dvh */}
          <div
            style={{ backgroundColor: isDarkMode ? '#0f172a' : '#ffffff' }}
            className={`flex flex-col items-center justify-center order-1 self-stretch -mx-3 sm:-mx-4 -mt-3 sm:-mt-4 px-3 pt-3 pb-2 ${showFx ? 'sticky top-0 z-10' : ''}`}
          >
            <div
              style={{ aspectRatio: `${asp.w} / ${asp.h}`, maxHeight: big ? (showFx ? '52dvh' : '72dvh') : (showFx ? '38dvh' : '50dvh'), maxWidth: '100%', ...(asp.w > asp.h ? { width: '100%', height: 'auto' } : { height: big ? (showFx ? '52dvh' : '72dvh') : (showFx ? '38dvh' : '50dvh') }) }}
              className={`relative rounded-2xl overflow-hidden border-2 border-slate-700 bg-black shadow-xl group flex items-center justify-center shrink-0`}
            >
              {/* Canvas Preview */}
              <canvas
                ref={canvasRef}
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                onClick={togglePlay}
                className="w-full h-full object-contain cursor-pointer"
              />

              {/* Play Overlay Button */}
              {!isPlaying && (
                <button
                  type="button"
                  onClick={togglePlay}
                  className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-xl cursor-pointer"
                  title={isAr ? 'تشغيل' : 'Play'}
                >
                  <Play className="w-6 h-6 ml-0.5 fill-white text-white" />
                </button>
              )}


              {/* Scene Badge */}
              <div className="absolute bottom-2 right-2 bg-purple-950/80 text-purple-300 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border border-purple-700/50 pointer-events-none">
                #{currentSceneIndex + 1}
              </div>
            </div>

            {/* لغة الترجمة المطبوعة (تبديل فوري؛ «الأصل» وحده = نص الفيديو بلغته بلا ترجمة) */}
            <div className="w-full max-w-[300px] sm:max-w-[320px] mt-2 flex items-center justify-center gap-1 flex-nowrap">
              <span className="text-sm shrink-0" title={isAr ? 'لغة الترجمة' : 'Subtitle language'}>🌐</span>
              {(['ar', 'fr', 'en', 'ta'] as SubLang[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => toggleSubLang(l)}
                  className={`flex-1 min-w-0 px-1 py-0.5 rounded-lg text-[11px] font-bold border transition-all active:scale-95 truncate ${subLangs.includes(l) ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}
                >
                  {l === 'ar' ? (isAr ? 'الأصل' : 'Orig') : l === 'fr' ? 'FR' : l === 'ta' ? (isAr ? 'عربي' : 'AR') : 'EN'}
                </button>
              ))}
            </div>

            {/* Controls Bar underneath canvas */}
            <div className="w-full max-w-[300px] sm:max-w-[320px] mt-2.5 space-y-1.5">
              {/* Progress Bar (Scrubber) */}
              <input
                type="range"
                min={0}
                max={totalDuration}
                step={0.1}
                value={currentTime}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer h-1.5 bg-slate-300 dark:bg-slate-700 rounded-lg appearance-none"
              />

              {/* Play / Restart / Mute / Time */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="px-3 py-1 rounded-xl bg-purple-600 hover:bg-purple-700 text-white transition-all active:scale-95 flex items-center gap-1.5 text-xs font-bold shadow-sm cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? (isAr ? 'إيقاف' : 'Pause') : (isAr ? 'تشغيل' : 'Play')}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSeek(0)}
                    className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all active:scale-95 cursor-pointer"
                    title={isAr ? 'إعادة للبداية' : 'Restart'}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsMuted(!isMuted)}
                    className={`p-1.5 rounded-lg border transition-all active:scale-95 cursor-pointer ${
                      isMuted
                        ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-transparent'
                    }`}
                    title={isMuted ? (isAr ? 'تشغيل الصوت' : 'Unmute') : (isAr ? 'كتم الصوت' : 'Mute')}
                  >
                    {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>

                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="font-mono text-xs text-slate-500 dark:text-slate-400 font-bold ml-1">
                    {formatTime(currentTime)} / {formatTime(totalDuration)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* (الفوتر حُذف: التحميل صار أيقونة في صف المشاهد، والإغلاق في أعلى النافذة) */}
      </div>
    </div>
  );
};
