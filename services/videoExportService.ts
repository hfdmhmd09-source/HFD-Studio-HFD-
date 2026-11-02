// ============================================================================
// HFD Studio - True MP4 Cinematic Video Export Engine (H.264 / AAC 9:16)
// Blends Multi-Scene Images, Voice Track with 85% Music Ducking, Live Waveform,
// and Burn-in Subtitles at Bottom Frame into a 100% Compliant ISO Base Media MP4
// Fully compatible with Samsung Android devices, TikTok, Reels & YouTube Shorts
// ============================================================================

import { educationDetector, EducationValueType } from './educationDetector';
import { getDynamicInterval } from './storyboardTimingService';
import { resolveTimedSubtitles, pickSubtitle, getSubOffset, shiftSubs } from './subtitleSync';
import { getMotion, motionPose, MOTION_STILL, type Pose } from './motionPref';
import { getFx, drawTransition, drawLook, activeWordIndex, drawLineHighlight } from './sceneFx';
import { loadImageCors } from './imageUtils';
import { loadSubLangs, ensureSubTranslations, subTracks, fitTracks } from './subLangs';
import { drawIntroCard, INTRO_SEC } from './introCard';
import { drawImageText } from './imageText';

export interface VideoExportOptions {
  audioUrl: string;
  duration: number;
  text: string;
  waveformPoints: number[];
  sceneImageUrl?: string | null;
  sceneImages?: ({ imageUrl: string; sentenceText?: string; startSec?: number; endSec?: number } | string)[] | null;
  srtContent?: string | null; // SRT حقيقي (مستورد) يُفضَّل على تحليل الصوت؛ يُهمل المُولَّد تقديرياً
  aspectRatio?: '9:16' | '16:9' | '1:1';
  showSubtitles?: boolean;
  isEducationMode?: boolean;
  educationValueType?: EducationValueType;
  sceneBgKinds?: ('islamic-draw' | 'islamic-stock' | 'nature' | undefined)[];
  islamicShowText?: boolean;
  subtitleSize?: 'normal' | 'large' | 'xl';
  showWaveform?: boolean;
  showTimer?: boolean;
  introTitle?: string | null; // مشهد 0: عنوان بطاقة الافتتاح (null = بلا مقدمة)
  onProgress?: (progressPercent: number) => void;
  signal?: AbortSignal;
}

export class VideoExportService {
  /**
   * Generates a 100% Genuine ISO Base Media MP4 (H.264 + AAC) with Burn-in Subtitles
   * and Multi-Scene Sequence artwork for TikTok, Reels, and YouTube Shorts.
   */
  async exportWaveformVideo(options: VideoExportOptions): Promise<Blob> {
    const {
      audioUrl,
      duration,
      text,
      waveformPoints,
      sceneImageUrl,
      sceneImages,
      srtContent,
      aspectRatio = '9:16',
      showSubtitles = true,
      isEducationMode = false,
      educationValueType = 'all',
      sceneBgKinds,
      islamicShowText = false,
      subtitleSize = 'large',
      showWaveform = true,
      showTimer = true,
      introTitle = null,
      onProgress,
      signal
    } = options;

    return new Promise(async (resolve, reject) => {
      let audioCtx: AudioContext | null = null;
      let audio: HTMLAudioElement | null = null;
      let animationFrameId: number | null = null;
      let mediaRecorder: MediaRecorder | null = null;
      let singleBgImg: HTMLImageElement | null = null;
      let wakeLock: any = null;
      const preloadedSceneImgs: (HTMLImageElement | null)[] = [];
      let lastVidIdx = -1;

      const cleanup = () => {
        preloadedSceneImgs.forEach((m: any) => { try { m?.pause?.(); } catch {} });
        try { wakeLock?.release(); } catch {}
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        if (audio) {
          audio.pause();
          audio.src = '';
        }
        if (audioCtx && audioCtx.state !== 'closed') {
          audioCtx.close().catch(() => {});
        }
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
          try { mediaRecorder.stop(); } catch {}
        }
      };

      if (signal?.aborted) {
        cleanup();
        return reject(new Error('تم إلغاء تصدير الفيديو'));
      }

      signal?.addEventListener('abort', () => {
        cleanup();
        reject(new Error('تم إلغاء تصدير الفيديو'));
      }, { once: true });

      try {
        // Dimensions (9:16 vertical standard for TikTok/Shorts: 720x1280)
        const width = aspectRatio === '9:16' ? 720 : aspectRatio === '16:9' ? 1280 : 720;
        const height = aspectRatio === '9:16' ? 1280 : aspectRatio === '16:9' ? 720 : 720;

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('تعذر إنشاء سياق الرسم بالفيديو.');

        // 1. Preload Multi-Image Scene Sequence if available
        if (sceneImages && sceneImages.length > 0) {
          for (let i = 0; i < sceneImages.length; i++) {
            const it: any = sceneImages[i];
            const vu = it && typeof it !== 'string' ? it.videoUrl : '';
            if (!vu) continue;
            try {
              const v = document.createElement('video');
              v.crossOrigin = 'anonymous';
              v.muted = true;
              v.loop = true;
              v.playsInline = true;
              v.preload = 'auto';
              v.src = vu;
              await new Promise<void>((r) => {
                const t = setTimeout(r, 8000);
                v.onloadeddata = () => { clearTimeout(t); r(); };
                v.onerror = () => { clearTimeout(t); r(); };
              });
              if (v.videoWidth > 0) {
                Object.defineProperty(v, 'naturalWidth', { get: () => v.videoWidth });
                Object.defineProperty(v, 'naturalHeight', { get: () => v.videoHeight });
                Object.defineProperty(v, 'complete', { get: () => v.readyState >= 2 });
                preloadedSceneImgs[i] = v as any;
              }
            } catch {}
          }

          for (let i = 0; i < sceneImages.length; i++) {
            if (preloadedSceneImgs[i]) continue;
            const item = sceneImages[i];
            const src = typeof item === 'string' ? item : item.imageUrl;
            preloadedSceneImgs[i] = src ? await loadImageCors(src) : null;
          }
        } else if (sceneImageUrl) {
          singleBgImg = await loadImageCors(sceneImageUrl);
        }

        // 2. Load Master Audio Element (Narrator + Cloud Music with 85% Ducking already mixed)
        audio = new Audio();
        audio.crossOrigin = 'anonymous';
        audio.src = audioUrl;

        await new Promise<void>((res, rej) => {
          if (!audio) return rej(new Error('تعذر إنشاء عنصر الصوت.'));
          let settled = false;
          const ok = () => { if (!settled) { settled = true; clearTimeout(tm); res(); } };
          const tm = setTimeout(ok, 15000);          // metadata is enough; don't wait forever
          audio.oncanplay = ok;
          audio.oncanplaythrough = ok;
          audio.onerror = () => {
            if (settled) return;
            settled = true; clearTimeout(tm);
            rej(new Error('فشل تحميل الملف الصوتي لإنتاج الفيديو.'));
          };
          audio.load();
        });

        // 3. Web Audio API destination (silent background routing)
        const AudioCtxClass = (window as any).AudioContext || (window as any).webkitAudioContext;
        audioCtx = new AudioCtxClass();
        const audioSource = audioCtx.createMediaElementSource(audio);
        const streamDest = audioCtx.createMediaStreamDestination();
        audioSource.connect(streamDest);

        // 4. Canvas Video Stream (30 FPS standard)
        const canvasStream = canvas.captureStream(30);
        const combinedStream = new MediaStream([
          ...canvasStream.getVideoTracks(),
          ...streamDest.stream.getAudioTracks()
        ]);

        // Detect supported browser recorder MIME type
        const supportedTypes = [
          'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
          'video/mp4;codecs=h264,aac',
          'video/mp4',
          'video/webm;codecs=h264',
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm'
        ];
        let chosenMime = 'video/webm';
        for (const t of supportedTypes) {
          if (MediaRecorder.isTypeSupported(t)) {
            chosenMime = t;
            break;
          }
        }

        try { wakeLock = await (navigator as any).wakeLock?.request('screen'); } catch {}

        const targetBytes = 100 * 1024 * 1024;
        const realAudioDur = audio && Number.isFinite(audio.duration) ? audio.duration : duration;
        const totalDuration = Math.max(duration, realAudioDur, 1.0);
        const bps = Math.min(4_500_000, Math.floor((targetBytes * 8) / (Math.max(totalDuration, 1) + 10)));

        mediaRecorder = new MediaRecorder(combinedStream, {
          mimeType: chosenMime,
          videoBitsPerSecond: Math.max(800_000, bps)
        });

        const releaseWakeLock = () => {
          try { wakeLock?.release(); } catch {}
          wakeLock = null;
        };

        let watchdog: any = null;
        const chunks: Blob[] = [];
        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        // 5. On Record Stop: Send to Server Transcoder for 100% True H.264/AAC MP4
        mediaRecorder.onstop = async () => {
          if (watchdog) clearTimeout(watchdog);
          try { wakeLock?.release(); } catch {}
          cleanup();
          if (signal?.aborted) return;
          const recordedBlob = new Blob(chunks, { type: chosenMime });
          onProgress?.(95);

          const isAlreadyMp4 = chosenMime.startsWith('video/mp4');

          try {
            // Send to our backend FFmpeg transcoder for true ISO Base Media H.264 / AAC with +faststart moov atom
            const transcodeRes = await fetch('/api/convert-to-mp4', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/octet-stream'
              },
              body: recordedBlob
            });

            if (transcodeRes.ok) {
              const mp4Blob = await transcodeRes.blob();
              if (mp4Blob && mp4Blob.size > 2000) {
                onProgress?.(100);
                return resolve(new Blob([mp4Blob], { type: 'video/mp4' }));
              }
            } else {
              const errJson = await transcodeRes.json().catch(() => null);
              console.warn('[VideoExportService] Server MP4 transcoder non-200:', errJson);
            }
          } catch (transcodeErr) {
            console.warn('[VideoExportService] Server MP4 transcoder notice:', transcodeErr);
          }

          if (isAlreadyMp4) {
            onProgress?.(100);
            return resolve(new Blob([recordedBlob], { type: 'video/mp4' }));
          }

          // Strict ban: Never pass raw webm files when MP4 was requested
          reject(new Error('تعذر معالجة وتحويل الفيديو إلى صيغة MP4 الحقيقية (H.264/AAC). يرجى إعادة المحاولة.'));
        };

        mediaRecorder.onerror = (err) => {
          try { wakeLock?.release(); } catch {}
          cleanup();
          reject(err);
        };

        // 6. Split text into subtitle phrases and compute timing
        const cleanText = text.replace(/\[[\s\S]*?\]/g, '').replace(/\([\s\S]*?\)/g, '').trim();
        const sentences = cleanText
          .split(/[.،؛!؟\n]+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 0);



        // توقيت الترجمة من الصوت الفعلي (تحليل محلي بلا طلبات)؛ عند الفشل يعود التقدير بعدد الحروف
        const timedSubtitles = shiftSubs(await resolveTimedSubtitles({ srtContent, text, audioUrl, total: totalDuration }), getSubOffset());
        const subLangs = loadSubLangs();
        if (subLangs.some((l) => l !== 'ar')) await ensureSubTranslations(timedSubtitles.map((s) => s.text), subLangs);

        // 7. Render Loop (Canvas Animation)
        const motionMode = getMotion();
        const fx = getFx();
        const introSec = introTitle ? INTRO_SEC : 0;
        let introT0 = 0;
        let introPhase = introSec > 0;
        const renderFrame = () => {
          if (!audio) return;
          if (introPhase) {
            if (!introT0) introT0 = performance.now();
            const introEl = (performance.now() - introT0) / 1000;
            if (introEl < introSec) {
              drawIntroCard(ctx, width, height, preloadedSceneImgs[0] as any, introTitle as string, introEl, introSec);
              onProgress?.(0);
              animationFrameId = requestAnimationFrame(renderFrame);
              return;
            }
            introPhase = false;
            audio.play().catch((e) => { cleanup(); reject(e); });
          }
          const currentTime = audio.currentTime || 0;
          const progress = Math.min(1.0, currentTime / totalDuration);
          onProgress?.(Math.min(94, Math.round(progress * 94)));

          // Find current subtitle & active scene image index
          const currentSub = pickSubtitle(timedSubtitles, currentTime);

          // Dynamic Storyboard Visual Timeline (توقيت المشاهد الديناميكي الموحد)
          let activeBgImg: HTMLImageElement | null = null;
          let prevBgImg: HTMLImageElement | null = null;
          let transitionAlpha = 1.0;
          let currentSceneIndex = 0;

          if (preloadedSceneImgs.length > 0) {
            const sceneItems = sceneImages as any[];
            const firstItem = sceneItems[0];
            const hasTiming = typeof firstItem !== 'string' && firstItem.startSec !== undefined;

            if (hasTiming) {
              const foundIdx = sceneItems.findIndex(item => {
                return currentTime >= (item.startSec ?? 0) && currentTime < (item.endSec ?? Infinity);
              });
              currentSceneIndex = foundIdx !== -1 ? foundIdx : sceneItems.length - 1;
              activeBgImg = preloadedSceneImgs[currentSceneIndex] || preloadedSceneImgs[0];

              const currentSceneItem = sceneItems[currentSceneIndex];
              if (currentSceneIndex > 0 && (currentTime - currentSceneItem.startSec) < 0.45) {
                prevBgImg = preloadedSceneImgs[currentSceneIndex - 1] || null;
                transitionAlpha = Math.min(1.0, (currentTime - currentSceneItem.startSec) / 0.45);
              }
            } else {
              const sceneDuration = getDynamicInterval(totalDuration);
              currentSceneIndex = Math.min(
                Math.floor(currentTime / sceneDuration),
                preloadedSceneImgs.length - 1
              );
              activeBgImg = preloadedSceneImgs[currentSceneIndex] || preloadedSceneImgs[0];

              if (currentSceneIndex > 0) {
                const prevSceneIndex = currentSceneIndex - 1;
                prevBgImg = preloadedSceneImgs[prevSceneIndex] || null;
                const elapsedInScene = currentTime - (currentSceneIndex * sceneDuration);
                const crossFadeDuration = 0.45;
                if (elapsedInScene < crossFadeDuration && prevBgImg && prevBgImg !== activeBgImg) {
                  transitionAlpha = Math.min(1.0, elapsedInScene / crossFadeDuration);
                }
              }
            }
          } else if (singleBgImg) {
            activeBgImg = singleBgImg;
          }

          // v91: تشغيل فيديو المشهد الحالي من بدايته وإيقاف السابق
          if (currentSceneIndex !== lastVidIdx) {
            const pv: any = preloadedSceneImgs[lastVidIdx];
            if (pv && pv.tagName === 'VIDEO') setTimeout(() => { try { pv.pause(); } catch {} }, 600);
            const nv: any = preloadedSceneImgs[currentSceneIndex];
            if (nv && nv.tagName === 'VIDEO') {
              try { nv.currentTime = 0; } catch {}
              nv.play().catch(() => {});
            }
            lastVidIdx = currentSceneIndex;
          }

          // حركة الصور الثابتة (Ken Burns) حسب خيار المستخدم؛ مشاهد الفيديو والمشاهد بلا توقيت تبقى ثابتة
          const poseAt = (idx: number, t: number): Pose => {
            const it: any = idx >= 0 && Array.isArray(sceneImages) ? (sceneImages as any[])[idx] : null;
            if (!it || typeof it === 'string' || it.startSec === undefined || it.endSec === undefined) return MOTION_STILL;
            const el: any = preloadedSceneImgs[idx];
            const len = it.endSec - it.startSec;
            if (!el || el.tagName === 'VIDEO' || !(len > 0)) return MOTION_STILL;
            return motionPose(idx, (t - it.startSec) / len, motionMode, len);
          };
          const activeZoom = poseAt(currentSceneIndex, currentTime);
          const prevZoom = poseAt(currentSceneIndex - 1, Infinity);

          // Helper to draw background image scaled 9:16 cover with bottom 6% watermark crop
          const drawCoverImage = (img: HTMLImageElement, alpha: number, pose: Pose = MOTION_STILL) => {
            if (!img.complete || img.naturalWidth === 0) return;
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
            // Crop bottom 6% to eliminate potential watermark without distorting
            const sourceW = img.naturalWidth;
            const sourceH = img.naturalHeight * 0.94;
            const scale = Math.max(width / sourceW, height / sourceH) * pose.z;
            const dw = sourceW * scale;
            const dh = sourceH * scale;
            const dx = (width - dw) / 2 + pose.ox * (dw - width) / 2;
            const dy = (height - dh) / 2 + pose.oy * (dh - height) / 2;
            ctx.drawImage(img, 0, 0, sourceW, sourceH, dx, dy, dw, dh);
            ctx.restore();
          };

          // A. Draw Full 9:16 Background Image with Silky Smooth Crossfade and Cinematic Vignette
          if (activeBgImg && activeBgImg.complete && activeBgImg.naturalWidth > 0) {
            if (prevBgImg && transitionAlpha < 1.0) {
              // انتقال حسب اختيار المستخدم (تلاشٍ/عبر الأسود/انزلاق/تكبير/تناوب)
              const pImg = prevBgImg, aImg = activeBgImg;
              drawTransition(ctx, width, height, fx.trans, transitionAlpha, currentSceneIndex, (al) => drawCoverImage(pImg, al, prevZoom), (al) => drawCoverImage(aImg, al, activeZoom));
            } else {
              drawCoverImage(activeBgImg, 1.0, activeZoom);
            }
            drawLook(ctx, width, height, fx, currentTime);

            // Cinematic Top & Bottom Vignette for maximum text readability
            const overlay = ctx.createLinearGradient(0, 0, 0, height);
            overlay.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
            overlay.addColorStop(0.3, 'rgba(15, 23, 42, 0.15)');
            overlay.addColorStop(0.6, 'rgba(15, 23, 42, 0.35)');
            overlay.addColorStop(0.85, 'rgba(2, 6, 23, 0.85)');
            overlay.addColorStop(1, 'rgba(2, 6, 23, 0.98)');
            ctx.fillStyle = overlay;
            ctx.fillRect(0, 0, width, height);
          } else {
            // Elegant Procedural Gradient if image is loading
            const grad = ctx.createLinearGradient(0, 0, 0, height);
            grad.addColorStop(0, '#0f172a');
            grad.addColorStop(0.5, '#1e1b4b');
            grad.addColorStop(1, '#020617');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, width, height);

            const radial = ctx.createRadialGradient(width / 2, height * 0.5, 20, width / 2, height * 0.5, width * 0.6);
            radial.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
            radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = radial;
            ctx.fillRect(0, 0, width, height);
          }

          // B. Top Header Branding Badge (Minimalist & Aesthetic)
          ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
          ctx.font = 'bold 24px "Cairo", "Tajawal", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🎙️ HFD Studio', width / 2, 65);

          // C. Education / Values Callout Tag (if present)
          const subText = currentSub ? currentSub.text : cleanText.slice(0, 80);
          const eduTag = isEducationMode
            ? (educationDetector.detectEducationTag(subText, educationValueType) || educationDetector.getSceneVisualHint(subText, (currentSceneIndex ?? 0) + 1, educationValueType))
            : null;
          if (eduTag) {
            const badgeY = 95;
            const displayBadge = `${eduTag.icon ? eduTag.icon + ' ' : ''}${eduTag.badge}`;
            const badgeWidth = Math.min(width - 80, Math.max(280, displayBadge.length * 15));
            const badgeHeight = 36;
            const badgeX = (width - badgeWidth) / 2;

            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            if (ctx.roundRect) {
              ctx.beginPath();
              ctx.roundRect(badgeX, badgeY, badgeWidth, badgeHeight, 14);
              ctx.fill();
            } else {
              ctx.fillRect(badgeX, badgeY, badgeWidth, badgeHeight);
            }

            ctx.strokeStyle = eduTag.themeColor;
            ctx.lineWidth = 1.8;
            ctx.stroke();

            ctx.fillStyle = eduTag.type === 'hadith' ? '#fef08a' : eduTag.type === 'quran' ? '#a7f3d0' : eduTag.type === 'story' ? '#6ee7b7' : eduTag.type === 'wisdom' ? '#c4b5fd' : '#67e8f9';
            ctx.font = 'bold 15px "Cairo", "Tajawal", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(displayBadge, width / 2, badgeY + 24);
          }

          // نص مكتوب على صورة المشهد (إن وُجد)
          drawImageText(ctx, width, height, Array.isArray(sceneImages) ? (sceneImages as any[])[currentSceneIndex]?.overlay : null);

          // D. BURN-IN SUBTITLES (أسفل الكادر 9:16 - TikTok & Shorts Standard)
          const currentBgKind = sceneBgKinds?.[currentSceneIndex];
          const isIslamicDrawWithText = currentBgKind === 'islamic-draw' && islamicShowText;

          if (showSubtitles && !isIslamicDrawWithText) {
            // v93: حجم الترجمة (3 مستويات) مع ضبط تلقائي حسب طول الجملة
            const subBoxWidth = width - 70;
            const subBoxX = 35;
            const baseSize = subtitleSize === 'xl' ? 46 : subtitleSize === 'large' ? 38 : 27;
            const maxTextW = subBoxWidth - 70;
            const tracks = subTracks(subText, subLangs);
            const fit = fitTracks(ctx, tracks, maxTextW, baseSize, 27, 3);
            const fontPx = fit.fontPx;
            const lines = fit.lines;
            const displayLines = lines.slice(0, tracks.length > 1 ? 6 : 4);
            const lineHeight = Math.round(fontPx * 1.35);
            const subBoxHeight = Math.max(110, displayLines.length * lineHeight + 46);
            const subY = showWaveform ? height * 0.70 : height * 0.74;

            ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
            if (ctx.roundRect) {
              ctx.beginPath();
              ctx.roundRect(subBoxX, subY, subBoxWidth, subBoxHeight, 22);
              ctx.fill();
            } else {
              ctx.fillRect(subBoxX, subY, subBoxWidth, subBoxHeight);
            }
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            const startLineY = subY + (subBoxHeight - (displayLines.length - 1) * lineHeight) / 2 + fontPx * 0.3;
            // إبراز الكلمة الجارية (تقدير بنصيب الحروف من زمن الجملة)
            const hlWord = tracks.length === 1 && fx.subHl !== 'off' && currentSub && currentSub.end > currentSub.start
              ? activeWordIndex(subText, (currentTime - currentSub.start) / (currentSub.end - currentSub.start))
              : -1;
            let wordsBefore = 0;
            displayLines.forEach((line, lIdx) => {
              const lineY = startLineY + lIdx * lineHeight;
              ctx.font = `bold ${fontPx}px "Cairo", "Tajawal", sans-serif`;
              ctx.textAlign = 'center';
              ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
              ctx.lineWidth = 4;
              ctx.strokeText(line, width / 2, lineY);
              ctx.fillStyle = fit.tIdx[lIdx] ? '#fde68a' : '#ffffff';
              ctx.fillText(line, width / 2, lineY);
              if (hlWord >= 0) drawLineHighlight(ctx, line, hlWord - wordsBefore, width / 2, lineY, fx.subHl);
              wordsBefore += line.split(' ').length;
            });
          }

          // E. Dynamic Reactive Waveform & Audio Visualizer (Below Subtitles)
          const waveCenterY = height * 0.88;
          const waveWidth = width - 110;
          const barsCount = 42;
          const barWidth = (waveWidth / barsCount) * 0.65;
          const barGap = (waveWidth / barsCount) * 0.35;
          const startX = 55;

          if (showWaveform)
          for (let i = 0; i < barsCount; i++) {
            const pointIdx = Math.floor((i / barsCount) * (waveformPoints.length || 1));
            const rawPeak = waveformPoints[pointIdx] || 0.25;

            const timePhase = currentTime * 4.5 + i * 0.35;
            const livePulse = Math.sin(timePhase) * 0.22 + Math.cos(timePhase * 1.6) * 0.14;
            const isPlayed = i / barsCount <= progress;

            const barHeight = Math.max(12, (rawPeak + livePulse) * 140);
            const bx = startX + i * (barWidth + barGap);
            const by = waveCenterY - barHeight / 2;

            if (isPlayed) {
              const barGrad = ctx.createLinearGradient(0, by, 0, by + barHeight);
              barGrad.addColorStop(0, '#38bdf8');
              barGrad.addColorStop(0.5, '#818cf8');
              barGrad.addColorStop(1, '#c084fc');
              ctx.fillStyle = barGrad;
            } else {
              ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
            }

            if (ctx.roundRect) {
              ctx.beginPath();
              ctx.roundRect(bx, by, barWidth, barHeight, 6);
              ctx.fill();
            } else {
              ctx.fillRect(bx, by, barWidth, barHeight);
            }
          }

          // F. Timer Indicator at the bottom edge
          const currentSec = Math.floor(currentTime);
          const totalSec = Math.floor(totalDuration);
          const formatTime = (s: number) => {
            const m = Math.floor(s / 60);
            const remS = s % 60;
            return `${m}:${remS < 10 ? '0' : ''}${remS}`;
          };

          ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
          ctx.font = 'bold 18px "Courier New", monospace';
          ctx.textAlign = 'center';
          if (showTimer) ctx.fillText(`${formatTime(currentSec)} / ${formatTime(totalSec)}`, width / 2, height * 0.96);

          // Continue loop until playback ends
          if (!audio.ended) { // نرسم حتى ينتهي الصوت فعلاً لا حتى المدة التقديرية
            animationFrameId = requestAnimationFrame(renderFrame);
          }
        };

        // 8. Start recording and playback
        mediaRecorder.start(250);
        watchdog = setTimeout(() => {
          if (mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
        }, (totalDuration + 5 + introSec) * 1000);
        if (!introSec) {
          audio.play().catch((playErr) => {
            cleanup();
            reject(playErr);
          });
        }

        renderFrame();

        // 9. When audio naturally ends: finish recording
        audio.onended = () => {
          if (mediaRecorder && mediaRecorder.state === 'recording') {
            setTimeout(() => {
              if (mediaRecorder && mediaRecorder.state === 'recording') {
                mediaRecorder.stop();
              }
            }, 300);
          }
        };
      } catch (err) {
        cleanup();
        reject(err);
      }
    });
  }
}

export const videoExportService = new VideoExportService();
