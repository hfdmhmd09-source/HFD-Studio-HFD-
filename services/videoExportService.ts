// ============================================================================
// HFD Studio - True MP4 Cinematic Video Export Engine (H.264 / AAC 9:16)
// Blends Multi-Scene Images, Voice Track with 85% Music Ducking, Live Waveform,
// and Burn-in Subtitles at Bottom Frame into a 100% Compliant ISO Base Media MP4
// Fully compatible with Samsung Android devices, TikTok, Reels & YouTube Shorts
// ============================================================================

import { educationDetector, EducationValueType } from './educationDetector';
import { getDynamicInterval } from './storyboardTimingService';
import { splitSentences, resolveTimedSubtitles, pickSubtitle, getSubOffset, shiftSubs, getSyncInfo, subFrac, getSubChunk, wordChunk } from './subtitleSync';
import { getMotion, motionPose, MOTION_STILL, type Pose } from './motionPref';
import { getFx, drawTransition, drawLook, activeWordIndex, drawLineHighlight } from './sceneFx';
import { loadImageCors } from './imageUtils';
import { loadSubLangs, ensureSubTranslations, subTracks, fitTracks, fitPaged, fitChunk } from './subLangs';
import { drawIntroCard, INTRO_SEC } from './introCard';
import { drawHook, drawHookBg, drawHookHero, findQuoteRange, loadHook } from './hook';
import { ensureHookImage } from './hookImage';
import { getHookVoice } from './hookVoice';
import { drawCta, ctaLine, loadCta } from './ctaCard';
import { canvasDir } from './canvasText';
import { IMG_TEXT_Y } from './imageText';
import { getSubStyle } from './subStyles';
import { drawOutroCard, OUTRO_SEC, OUTRO_LOCAL, multiLangTitle } from './outroCard';
import { drawImageText } from './imageText';
import { drawWatermark } from './watermark';
import { findAspect } from './aspects';
import { computeLoudGain } from './loudness';
import { stripCues } from './cueStrip';
import { friendlyError } from './friendlyError';

export interface VideoExportOptions {
  audioUrl: string;
  duration: number;
  text: string;
  waveformPoints: number[];
  sceneImageUrl?: string | null;
  sceneImages?: ({ imageUrl: string; sentenceText?: string; startSec?: number; endSec?: number } | string)[] | null;
  srtContent?: string | null; // SRT حقيقي (مستورد) يُفضَّل على تحليل الصوت؛ يُهمل المُولَّد تقديرياً
  aspectRatio?: string; // معرّف من سجل ASPECTS (services/aspects.ts)
  loudness?: boolean; // تثبيت مستوى الصوت عند -14 LUFS داخل التصدير
  showSubtitles?: boolean;
  isEducationMode?: boolean;
  educationValueType?: EducationValueType;
  sceneBgKinds?: ('islamic-draw' | 'islamic-stock' | 'nature' | undefined)[];
  islamicShowText?: boolean;
  subtitleSize?: 'normal' | 'large' | 'xl';
  showWaveform?: boolean;
  showTimer?: boolean;
  introTitle?: string | null; // مشهد 0: عنوان بطاقة الافتتاح (null = بلا مقدمة)
  outroTitle?: string | null; // بطاقة ختام بعد الصوت (null = بلا ختام)
  hookTitle?: string | null; // هوك: نص كبير أول ثوانٍ من الصوت (null = بلا هوك)
  hookSec?: number; // مدة الهوك بالثواني (3/5/7)
  hookCold?: boolean; // مقدمة صوتية: مقطع جملة الاقتباس من الصوت نفسه قبل الفيديو
  onNotice?: (msg: string) => void;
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
      loudness = false,
      showSubtitles = true,
      isEducationMode = false,
      educationValueType = 'all',
      sceneBgKinds,
      islamicShowText = false,
      subtitleSize = 'large',
      showWaveform = true,
      showTimer = true,
      introTitle = null,
      outroTitle = null,
      hookTitle = null,
      hookSec = 5,
      hookCold = false,
      onNotice,
      onProgress,
      signal
    } = options;

    return new Promise(async (resolve, rejectRaw) => {
      let failed = false; // بعد أي فشل لا يُرفع التسجيل الناقص للتحويل على الخادم
      const reject = (e?: any) => { failed = true; rejectRaw(e); };
      let audioCtx: AudioContext | null = null;
      let audio: HTMLAudioElement | null = null;
      let animationFrameId: number | null = null;
      let mediaRecorder: MediaRecorder | null = null;
      let singleBgImg: HTMLImageElement | null = null;
      let wakeLock: any = null;
      const preloadedSceneImgs: (HTMLImageElement | null)[] = [];
      let lastVidIdx = -1;
      let tAudio: HTMLAudioElement | null = null; // عنصر صوت المقدمة الصوتية
      let heroAudio: HTMLAudioElement | null = null; // صوت مشهد 0

      const cleanup = () => {
        preloadedSceneImgs.forEach((m: any) => { try { m?.pause?.(); } catch {} });
        try { wakeLock?.release(); } catch {}
        try { tAudio?.pause(); } catch {}
        try { heroAudio?.pause(); if (heroAudio?.src && heroAudio.src.startsWith('blob:')) URL.revokeObjectURL(heroAudio.src); } catch {}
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
        const AS = findAspect(aspectRatio);
        const width = AS.w;
        const height = AS.h;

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
        let chainIn: any = streamDest; // مدخل سلسلة الصوت (يشاركه صوت المقدمة)
        if (loudness) {
          const ac: any = audioCtx;
          // تثبيت المستوى: قياس LUFS محلي ثم كسب ثابت + محدِّد ذروة (سقف -1 dBFS)
          const lr = await computeLoudGain(audioUrl);
          const gainNode = ac.createGain();
          gainNode.gain.value = Math.pow(10, lr.gainDb / 20);
          // محدِّد ناعم (بلا كسب تعويضي): خطي حتى 0.7 ثم يلين نحو سقف -1 dBFS
          const lim = ac.createWaveShaper();
          const cv = new Float32Array(2049);
          for (let i = 0; i < cv.length; i++) { const x = (i / 1024) - 1, a = Math.abs(x); cv[i] = (a < 0.7 ? a : 0.7 + 0.19 * Math.tanh((a - 0.7) / 0.19)) * (x < 0 ? -1 : 1); }
          lim.curve = cv;
          chainIn = gainNode; audioSource.connect(gainNode); gainNode.connect(lim); lim.connect(streamDest);
          try { console.info('[loudness]', Math.round(lr.lufs * 10) / 10, 'LUFS →', Math.round(lr.gainDb * 10) / 10, 'dB'); } catch {}
        } else {
          audioSource.connect(streamDest);
        }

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
          if (signal?.aborted || failed) return;
          const recordedBlob = new Blob(chunks, { type: chosenMime });
          onProgress?.(95);

          let convErr = '';
          try {
            // Send to our backend FFmpeg transcoder for true ISO Base Media H.264 / AAC with +faststart moov atom
            // وسيط AI Studio يرفض الطلب الأكبر من 32MB بـ413: ما فوق 24MB يُرفع على أجزاء 8MB ثم يُطلب التحويل بمعرّف الرفع
            let convUrl = '/api/convert-to-mp4';
            let convId = '';
            let convBody: Blob | undefined = recordedBlob;
            if (recordedBlob.size > 24 * 1024 * 1024) {
              const CH = 8 * 1024 * 1024;
              const upId = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
              const nParts = Math.ceil(recordedBlob.size / CH);
              for (let k = 0; k < nParts; k++) {
                let ok = false;
                let why = '';
                for (let tr = 0; tr < 3 && !ok; tr++) {
                  try {
                    const pr = await fetch(`/api/video-part?id=${upId}&i=${k}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: recordedBlob.slice(k * CH, (k + 1) * CH) });
                    const pj = await pr.json().catch(() => null);
                    ok = !!(pr.ok && pj && pj.ok);
                    why = ok ? '' : String((pj && pj.error) || ('HTTP ' + pr.status));
                  } catch (pe: any) { why = String(pe?.message || pe); }
                }
                if (!ok) throw new Error(`رفع الجزء ${k + 1} من ${nParts} فشل: ${why}`);
                onProgress?.(95 + Math.floor(((k + 1) / nParts) * 3));
              }
              convUrl = `/api/convert-to-mp4?id=${upId}&n=${nParts}`;
              convId = upId;
              convBody = undefined;
            }
            const transcodeRes = await fetch(convUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/octet-stream'
              },
              body: convBody
            });

            if (transcodeRes.ok) {
              const mp4Blob = await transcodeRes.blob();
              // الوسيط قد يحوّل خطأ الخادم إلى صفحة HTML بحالة 200: لا يُقبل إلا ملف MP4 حقيقي (ftyp)
              const head = new Uint8Array(await mp4Blob.slice(0, 12).arrayBuffer());
              const isMp4 = head.length >= 8 && String.fromCharCode(head[4], head[5], head[6], head[7]) === 'ftyp';
              if (!isMp4) {
                const txt = await mp4Blob.slice(0, 1500).text().catch(() => '');
                let pj: any = null;
                try { pj = JSON.parse(txt); } catch { convErr = 'رد غير صالح من الخادم'; }
                if (pj && pj.ok && pj.parts > 0 && convId) {
                  // الناتج يُنزَّل على أجزاء 8MB (وسيط AI Studio لا يمرّر ردّاً أكبر من 32MB)
                  const outParts: Blob[] = [];
                  for (let k = 0; k < pj.parts; k++) {
                    let pb: Blob | null = null;
                    for (let tr = 0; tr < 3 && !pb; tr++) {
                      try {
                        const dr = await fetch(`/api/video-out?id=${convId}&i=${k}`);
                        const db = dr.ok ? await dr.blob() : null;
                        if (db && db.size > 0 && !(dr.headers.get('content-type') || '').includes('json')) pb = db;
                        else convErr = `تنزيل الجزء ${k + 1} من ${pj.parts} فشل`;
                      } catch (de: any) { convErr = String(de?.message || de).slice(0, 200); }
                    }
                    if (!pb) break;
                    outParts.push(pb);
                    onProgress?.(98 + Math.floor(((k + 1) / pj.parts) * 2));
                  }
                  if (outParts.length === pj.parts) {
                    const full = new Blob(outParts, { type: 'video/mp4' });
                    const fh4 = new Uint8Array(await full.slice(0, 12).arrayBuffer());
                    if (full.size === pj.size && String.fromCharCode(fh4[4], fh4[5], fh4[6], fh4[7]) === 'ftyp') {
                      onProgress?.(100);
                      return resolve(full);
                    }
                    convErr = 'الملف المنزَّل غير مكتمل';
                  }
                } else if (pj) {
                  convErr = String(pj.error || '').slice(0, 300);
                }
              }
              if (isMp4 && mp4Blob.size <= 2000) convErr = 'ملف الفيديو الناتج فارغ أو ناقص';
              if (mp4Blob && mp4Blob.size > 2000 && isMp4) {
                onProgress?.(100);
                return resolve(new Blob([mp4Blob], { type: 'video/mp4' }));
              }
            } else {
              const errJson = await transcodeRes.json().catch(() => null);
              console.warn('[VideoExportService] Server MP4 transcoder non-200:', errJson);
              convErr = String((errJson && errJson.error) || ('HTTP ' + transcodeRes.status));
            }
          } catch (transcodeErr) {
            console.warn('[VideoExportService] Server MP4 transcoder notice:', transcodeErr);
            convErr = String((transcodeErr as any)?.message || transcodeErr).slice(0, 300);
          }

          // لا يُسلَّم ملف المتصفح الخام أبداً (مجزّأ وبإطارات متفرقة فيقصّه إنستغرام)؛ نفشل بوضوح
          if (/failed to fetch|networkerror|load failed/i.test(convErr)) convErr = friendlyError(convErr, 'ar');
          reject(new Error('تعذر تحويل الفيديو إلى MP4 قياسي (H.264/AAC) على الخادم، ولم يُسلَّم الملف الخام لأنه قد يُرفض أو يُقصّ في إنستغرام. أعد المحاولة.' + (convErr ? ' — السبب: ' + convErr : '')));
        };

        mediaRecorder.onerror = (err) => {
          try { wakeLock?.release(); } catch {}
          cleanup();
          reject(err);
        };

        // 6. Split text into subtitle phrases and compute timing
        const cleanText = stripCues(text).trim();
        const sentences = splitSentences(cleanText);



        // توقيت الترجمة من الصوت الفعلي (تحليل محلي بلا طلبات)؛ عند الفشل يعود التقدير بعدد الحروف
        const rawSubs = await resolveTimedSubtitles({ srtContent, text, audioUrl, total: totalDuration });
        const timedSubtitles = shiftSubs(rawSubs, getSubOffset());
        const subLangs = loadSubLangs();
        if (subLangs.some((l) => l !== 'ar')) await ensureSubTranslations(timedSubtitles.map((s) => s.text), subLangs);
        const introText = introTitle ? await multiLangTitle(introTitle, subLangs) : '';
        const hookText = hookTitle ? await multiLangTitle(hookTitle, subLangs) : '';
        await ensureHookImage(loadHook().img).catch(() => null);
        const outroText = outroTitle ? await multiLangTitle(outroTitle, subLangs, OUTRO_LOCAL) : '';

        // مقدمة صوتية: مقطع جملة الاقتباس من الصوت الجاهز نفسه قبل الفيديو (توقيت حقيقي فقط، وإلا يبقى الهوك العادي)
        let teaser: { s: number; e: number } | null = null;
        let tGain: any = null;
        if (hookCold && hookTitle && !(hookText && loadHook().place === 'pre')) {
          const si = getSyncInfo();
          const reliable = !!(srtContent && srtContent.includes('-->')) || si.src === 'dry' || si.src === 'words' || (si.src === 'mix' && si.dp);
          const rg = reliable ? findQuoteRange(rawSubs, hookTitle) : null;
          if (rg) {
            try {
              const a2 = new Audio();
              a2.crossOrigin = 'anonymous';
              a2.preload = 'auto';
              a2.src = audioUrl;
              await new Promise<void>((res) => { a2.oncanplay = () => res(); a2.onerror = () => res(); setTimeout(res, 8000); });
              await new Promise<void>((res) => { a2.onseeked = () => res(); a2.currentTime = rg.s; setTimeout(res, 3000); });
              const ac2: any = audioCtx;
              const src2 = ac2.createMediaElementSource(a2);
              tGain = ac2.createGain();
              tGain.gain.value = 0;
              src2.connect(tGain); tGain.connect(chainIn);
              tAudio = a2; teaser = rg;
            } catch { teaser = null; tAudio = null; }
          }
          if (!teaser) onNotice?.(!reliable ? 'المقدمة الصوتية: توقيت الجمل غير دقيق (يلزم صوت مولَّد حديثاً أو ملف SRT)، استُعمل الهوك العادي' : 'المقدمة الصوتية: الاقتباس غير موجود في النص أو أطول من 7 ثوانٍ، استُعمل الهوك العادي');
        }
        const tLen = teaser ? teaser.e - teaser.s : 0;
        let teaserPhase = !!teaser;
        let teaserT0 = 0;

        // 7. Render Loop (Canvas Animation)
        const motionMode = getMotion();
        const fx = getFx();
        const introSec = introTitle ? INTRO_SEC : 0;
        const outroSec = outroTitle ? OUTRO_SEC : 0;
        let introT0 = 0;
        let introPhase = introSec > 0;
        // مشهد 0 قبل الصوت (صورة الهوك + نصه)؛ المدة من إعداد الهوك
        let heroVoiceSec = 0;
        if (hookTitle && hookText && loadHook().place === 'pre' && loadHook().voice) {
          try {
            const hv = await getHookVoice(hookTitle, loadHook().eng);
            try { // الهوك هو أول جملة في النص: سيُسمع مرتين (قبل الصوت الرئيسي وفي أوله)
              const nz = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
              const f0 = nz(stripCues(text).trim().split(/[.!؟?]\s/)[0] || ''), h0 = nz(hookTitle);
              if (h0.length >= 8 && f0.startsWith(h0)) onNotice?.('⚠️ جملة الهوك هي أول جملة في النص فستُسمع مرتين. اختر جملة أخرى للهوك أو عطّل صوت الهوك.');
            } catch { /* ignore */ }
            const ha = new Audio();
            ha.crossOrigin = 'anonymous';
            ha.preload = 'auto';
            ha.src = hv.url;
            ha.playbackRate = hv.rate;
            await new Promise<void>((res) => { ha.oncanplay = () => res(); ha.onerror = () => res(); setTimeout(res, 8000); });
            const hs = (audioCtx as any).createMediaElementSource(ha);
            hs.connect(chainIn);
            heroAudio = ha; heroVoiceSec = hv.dur / hv.rate;
          } catch (e: any) { heroAudio = null; onNotice?.('صوت الهوك: ' + String(e?.message || e).slice(0, 90) + ' — يبقى مشهد 0 صامتاً'); }
        }
        const heroSec = hookText && loadHook().place === 'pre' ? Math.max(loadHook().pre, heroVoiceSec ? heroVoiceSec + 0.4 : 0) : 0;
        let heroT0 = 0;
        let heroPhase = heroSec > 0;
        const renderFrame = () => {
          if (!audio) return;
          if (heroPhase) {
            if (!heroT0) { heroT0 = performance.now(); try { heroAudio?.play().catch(() => {}); } catch {} }
            const hEl = (performance.now() - heroT0) / 1000;
            if (hEl < heroSec) {
              drawHookHero(ctx, width, height, preloadedSceneImgs[0] as any, hookText, hEl, heroSec);
              drawWatermark(ctx, width, height, undefined, 0, false, { hookSec: 0, total: 0, pre: true });
              onProgress?.(0);
              animationFrameId = requestAnimationFrame(renderFrame);
              return;
            }
            heroPhase = false;
            if (!introPhase) audio.play().catch((e) => { cleanup(); reject(e); });
          }
          if (teaserPhase) {
            if (!teaserT0) {
              teaserT0 = performance.now();
              try {
                tAudio!.play().catch(() => {});
                const now = (audioCtx as any).currentTime;
                tGain.gain.setValueAtTime(0, now);
                tGain.gain.linearRampToValueAtTime(1, now + 0.12);
                tGain.gain.setValueAtTime(1, now + Math.max(0.12, tLen - 0.15));
                tGain.gain.linearRampToValueAtTime(0, now + tLen);
              } catch {}
            }
            const tEl = (performance.now() - teaserT0) / 1000;
            const tTot = tLen + 0.3;
            if (tEl < tTot) {
              ctx.fillStyle = '#000'; ctx.fillRect(0, 0, width, height);
              const im: any = preloadedSceneImgs[0];
              const sw = im ? (im.naturalWidth || im.videoWidth || 0) : 0, sh = im ? (im.naturalHeight || im.videoHeight || 0) : 0;
              if (sw && sh) {
                const sc = Math.max(width / sw, height / sh) * (1 + 0.04 * Math.min(1, tEl / tTot));
                ctx.drawImage(im, (width - sw * sc) / 2, (height - sh * sc) / 2, sw * sc, sh * sc);
              }
              const ov = ctx.createLinearGradient(0, 0, 0, height);
              ov.addColorStop(0, 'rgba(0,0,0,0.35)'); ov.addColorStop(1, 'rgba(0,0,0,0.55)');
              ctx.fillStyle = ov; ctx.fillRect(0, 0, width, height);
              if (hookText) drawHook(ctx, width, height, hookText, tEl, tTot);
              drawWatermark(ctx, width, height, undefined, 0, false, { hookSec: 0, total: 0, pre: true });
              onProgress?.(0);
              animationFrameId = requestAnimationFrame(renderFrame);
              return;
            }
            teaserPhase = false;
            try { tAudio!.pause(); } catch {}
            audio.play().catch((e) => { cleanup(); reject(e); });
          }
          if (introPhase) {
            if (!introT0) introT0 = performance.now();
            const introEl = (performance.now() - introT0) / 1000;
            if (introEl < introSec) {
              drawIntroCard(ctx, width, height, preloadedSceneImgs[0] as any, introText || (introTitle as string), introEl, introSec);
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
              try { nv.currentTime = Number(((sceneImages as any[])[currentSceneIndex] || {}).videoStart) || 0; } catch {}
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

          if (hookText && !teaser && !heroSec) drawHookBg(ctx, width, height, currentTime, hookSec);
          // B. شريط التطبيق العلوي (اختياري، مطفأ افتراضياً)
          ctx.fillStyle = loadCta().brand ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0)';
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
          if (hookText && !teaser && !heroSec) drawHook(ctx, width, height, hookText, currentTime, hookSec);
          drawCta(ctx, width, height, loadCta().on ? ctaLine(text) : '', currentTime, totalDuration, hookText && !heroSec ? hookSec : 0, (() => { const o = (sceneImages as any[])?.[currentSceneIndex]?.overlay; return o?.text ? IMG_TEXT_Y[o.pos as 'top'] : undefined; })());
          drawWatermark(ctx, width, height, undefined, currentTime, false, { hookSec: hookText && !heroSec ? hookSec : 0, total: totalDuration });

          // D. BURN-IN SUBTITLES (أسفل الكادر 9:16 - TikTok & Shorts Standard)
          const currentBgKind = sceneBgKinds?.[currentSceneIndex];
          const isIslamicDrawWithText = currentBgKind === 'islamic-draw' && islamicShowText;

          if (showSubtitles && !isIslamicDrawWithText) {
            // v93: حجم الترجمة (3 مستويات) مع ضبط تلقائي حسب طول الجملة
            const subBoxWidth = width - 70;
            const subBoxX = 35;
            const ss = getSubStyle();
            const baseSize = (subtitleSize === 'xl' ? 46 : subtitleSize === 'large' ? 38 : 27) * ss.scale;
            const maxTextW = subBoxWidth - 70;
            const tracks = subTracks(subText, subLangs);
            const chN = getSubChunk();
            const ch = chN ? wordChunk(currentSub, currentTime, chN) : null;
            const fit: ReturnType<typeof fitPaged> & { fonts?: number[] } = ch ? fitChunk(ctx, subText, subLangs, ch.text, maxTextW, baseSize, subFrac(currentSub, currentTime)) : fitPaged(ctx, tracks, maxTextW, baseSize, subFrac(currentSub, currentTime));
            const fontPx = fit.fontPx;
            const lines = fit.lines;
            const displayLines = lines.slice(0, ch || tracks.length > 1 ? 6 : 4);
            const fonts = displayLines.map((_l, i) => (fit.fonts ? fit.fonts[i] : fontPx));
            const hs = fonts.map((f) => Math.round(f * 1.35));
            const cy: number[] = [];
            hs.forEach((h, i) => cy.push(i ? cy[i - 1] + (hs[i - 1] + h) / 2 : 0));
            const subBoxHeight = Math.max(110, hs.reduce((a, b) => a + b, 0) + 46);
            const subY = showWaveform ? height * Math.min(0.70, ss.y) : height * ss.y;

            if (ss.fill) {
              const bx = ss.full ? 0 : subBoxX, bw = ss.full ? width : subBoxWidth;
              ctx.fillStyle = ss.fill;
              if (ctx.roundRect && ss.radius > 0) {
                ctx.beginPath();
                ctx.roundRect(bx, subY, bw, subBoxHeight, ss.radius);
                ctx.fill();
              } else {
                ctx.fillRect(bx, subY, bw, subBoxHeight);
              }
              if (ss.border) { ctx.strokeStyle = ss.border; ctx.lineWidth = 1.5; ctx.stroke(); }
            }

            const startLineY = subY + (subBoxHeight - (cy.length ? cy[cy.length - 1] : 0)) / 2;
            // إبراز الكلمة الجارية (تقدير بنصيب الحروف من زمن الجملة)
            const hlWord = ch ? (chN > 1 && fx.subHl !== 'off' ? ch.local : -1) : tracks.length === 1 && fx.subHl !== 'off' && currentSub && currentSub.end > currentSub.start
              ? activeWordIndex(subText, subFrac(currentSub, currentTime))
              : -1;
            let wordsBefore = fit.wordOffset;
            displayLines.forEach((line, lIdx) => {
              const lineY = startLineY + cy[lIdx] + fonts[lIdx] * 0.3;
              ctx.font = `bold ${fonts[lIdx]}px "Cairo", "Tajawal", sans-serif`;
              ctx.textAlign = 'center';
              ctx.direction = canvasDir(line);
              ctx.strokeStyle = ss.stroke;
              ctx.lineWidth = ss.strokeW;
              if (ss.strokeW > 0) ctx.strokeText(line, width / 2, lineY);
              ctx.fillStyle = fit.tIdx[lIdx] ? ss.color2 : ss.color;
              ctx.shadowColor = ss.glow || 'transparent'; ctx.shadowBlur = ss.glow ? 22 : 0;
              ctx.fillText(line, width / 2, lineY);
              ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
              if (hlWord >= 0 && !(ch && fit.tIdx[lIdx])) drawLineHighlight(ctx, line, hlWord - wordsBefore, width / 2, lineY, fx.subHl);
              wordsBefore += line.split(' ').length;
              ctx.direction = 'inherit';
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
          } else if (outroSec > 0) {
            const oT0 = performance.now();
            const outroLoop = () => {
              const oEl = (performance.now() - oT0) / 1000;
              if (oEl >= outroSec) return;
              drawOutroCard(ctx, width, height, preloadedSceneImgs[preloadedSceneImgs.length - 1] as any, outroText || (outroTitle as string), oEl, outroSec);
              animationFrameId = requestAnimationFrame(outroLoop);
            };
            outroLoop();
          }
        };

        // 8. Start recording and playback
        mediaRecorder.start(250);
        watchdog = setTimeout(() => {
          if (mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
        }, (totalDuration + 5 + introSec + outroSec + heroSec + (teaser ? tLen + 0.3 : 0)) * 1000);
        if (!introSec && !teaser && !heroSec) {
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
            }, 300 + outroSec * 1000);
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
