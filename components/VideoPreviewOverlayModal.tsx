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
import { loadSubLangs, ensureSubTranslations, subTracks, fitTracks, type SubLang } from '../services/subLangs';
import { drawImageText } from '../services/imageText';
import { buildTimedSubtitles, splitSentences, getSubOffset, setSubOffset, shiftSubs, pickSubtitle } from '../services/subtitleSync';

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
  lang = 'ar'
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
  const CANVAS_WIDTH = 360;
  const CANVAS_HEIGHT = 640;
  const totalDuration = Math.max(duration || 1, 1);

  // ترجمة موقَّتة من الصوت الفعلي (تحليل محلي)؛ حتى اكتمال التحليل يُستعمل التقدير
  const [synced, setSynced] = useState<{ key: string; subs: TimedSubtitleEntry[] } | null>(null);
  const [subOff, setSubOff] = useState<number>(getSubOffset);
  const syncKey = `${audioBlobUrl}|${text}|${totalDuration}`;
  useEffect(() => {
    if (!isOpen || !audioBlobUrl || (srtContent && srtContent.includes('-->'))) return;
    let alive = true;
    buildTimedSubtitles(splitSentences(text), audioBlobUrl, totalDuration).then((subs) => { if (alive) setSynced({ key: syncKey, subs }); }).catch(() => {});
    return () => { alive = false; };
  }, [isOpen, audioBlobUrl, text, totalDuration, srtContent]);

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
    const cleanText = text.replace(/\[[\s\S]*?\]/g, '').replace(/\([\s\S]*?\)/g, '').trim();
    const sentences = cleanText
      .split(/[.،؛!؟\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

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
  const [subLangs] = React.useState<SubLang[]>(() => loadSubLangs());
  const [trVer, setTrVer] = React.useState(0);
  React.useEffect(() => {
    if (!isOpen || subLangs.every((l: SubLang) => l === 'ar')) return;
    let on = true;
    ensureSubTranslations(baseSubtitles.map((s) => s.text), subLangs).then(() => { if (on) setTrVer((v: number) => v + 1); });
    return () => { on = false; };
  }, [isOpen, baseSubtitles, subLangs]);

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
        const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight) * pose.z;
        const sw = img.naturalWidth * scale;
        const sh = img.naturalHeight * scale;
        const sx = (width - sw) / 2 + pose.ox * (sw - width) / 2;
        const sy = (height - sh) / 2 + pose.oy * (sh - height) / 2;
        ctx.drawImage(img, sx, sy, sw, sh);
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

      // 2. Top Header Branding Badge & 15-Second Scene Indicator
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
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

      // 3. BURN-IN SUBTITLES (Lower third of 9:16 frame)
      if (showSubtitles) {
        // v94: نفس منطق التصدير (حجم الترجمة + ضبط تلقائي) بمقياس المعاينة
        const k = width / 1080;
        const subBoxWidth = width - 36;
        const subBoxX = 18;
        const baseSize = (subtitleSize === 'xl' ? 46 : subtitleSize === 'large' ? 38 : 27) * k;
        const minSize = 27 * k;
        const maxTextW = subBoxWidth - 36 * k;
        const tracks = subTracks(currentSubText, subLangs);
        const fit = fitTracks(ctx, tracks, maxTextW, baseSize, minSize, 3 * k);
        const fontPx = fit.fontPx;
        const lines = fit.lines;
        const displayLines = lines.slice(0, tracks.length > 1 ? 6 : 4);
        const lineHeight = Math.round(fontPx * 1.35);
        const subBoxHeight = Math.max(110 * k, displayLines.length * lineHeight + 46 * k);
        const subY = showWaveform ? height * 0.70 : height * 0.74;

        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
        if (ctx.roundRect) {
          ctx.beginPath();
          ctx.roundRect(subBoxX, subY, subBoxWidth, subBoxHeight, 14);
          ctx.fill();
        } else {
          ctx.fillRect(subBoxX, subY, subBoxWidth, subBoxHeight);
        }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        const startLineY = subY + (subBoxHeight - (displayLines.length - 1) * lineHeight) / 2 + fontPx * 0.3;
        const hlWord = tracks.length === 1 && fx.subHl !== 'off' && subNow && subNow.end > subNow.start
          ? activeWordIndex(currentSubText, (time - subNow.start) / (subNow.end - subNow.start))
          : -1;
        let wordsBefore = 0;
        displayLines.forEach((line, lIdx) => {
          const lineY = startLineY + lIdx * lineHeight;
          ctx.font = `bold ${fontPx}px "Cairo", "Tajawal", sans-serif`;
          ctx.textAlign = 'center';
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.95)';
          ctx.lineWidth = 3;
          ctx.strokeText(line, width / 2, lineY);
          ctx.fillStyle = fit.tIdx[lIdx] ? '#fde68a' : '#ffffff';
          ctx.fillText(line, width / 2, lineY);
          if (hlWord >= 0) drawLineHighlight(ctx, line, hlWord - wordsBefore, width / 2, lineY, fx.subHl);
          wordsBefore += line.split(' ').length;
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
    [fx, motionMode, CANVAS_WIDTH, CANVAS_HEIGHT, totalDuration, SCENE_DURATION, isAr, isEducationMode, educationValueType, text, showSubtitles, waveformPoints, isPlaying, sceneItems.length, subtitleSize, showWaveform, subLangs, trVer]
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
                9:16
              </span>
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
                  title={isAr ? 'تحميل MP4' : 'Download MP4'}
                  aria-label={isAr ? 'تحميل MP4' : 'Download MP4'}
                  className="px-2 py-0.5 rounded-lg bg-blue-600 text-white disabled:opacity-50 flex items-center active:scale-95"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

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
              style={{ maxHeight: showFx ? '38dvh' : '50dvh' }}
              className={`relative aspect-[9/16] ${showFx ? 'h-[38dvh] max-h-[38dvh]' : 'h-[50dvh] max-h-[50dvh]'} rounded-2xl overflow-hidden border-2 border-slate-700 bg-black shadow-xl group flex items-center justify-center shrink-0`}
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
