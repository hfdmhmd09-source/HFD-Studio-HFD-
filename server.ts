import { createHash } from 'node:crypto';
import express, { Request, Response } from 'express';
import http from 'http';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { processUrlTranscription } from './server/transcriptionEngine';
import { freeTranslate, isAllowedTarget } from './server/freeTranslate';
import { imageProxyEngine } from './server/imageProxyEngine';
import { videoConversionEngine, convertAudioCompressed } from './server/videoConversionEngine';
import { stockImageEngine } from './server/stockImageEngine';
import { registerStockVideoRoutes } from './server/stockVideoEngine';
import { registerAiVideoRoutes } from './server/aiVideoEngine';
import { registerOccasionRoutes } from './server/occasionEngine';
import { userKeys, requireGemini, getKey, needKey } from './server/userKeys';
import { registerFluxRoutes } from './server/fluxEngine';
import { cfUsage, cfRestore } from './server/cfImage';
import { registerStoryboardRoutes } from './server/storyboardDirector';
import { registerDubRoutes } from './server/dubEngine';
import { registerEdgeTtsRoutes } from './server/ttsEdge';
import { registerDialogueRoutes } from './server/dialogueCompose';
import { registerTranslateLlmRoutes } from './server/translateLlm';
import { registerSocialMetaRoutes } from './server/socialMeta';
import { registerHookRoutes } from './server/hookSuggest';
import { registerCfCheck } from './server/cfCheck';
import { registerAsrRoutes } from './server/asrWords';
import { registerSrvCheck } from './server/srvCheck';
import { TEXT_MODEL_CHAIN } from './services/models';
import { gatedAI, geminiUsage, blockedUntil, quotaMessage } from './server/geminiGate';
import { ensureYtDlp } from './server/ytDlpSetup';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MAX_URL_LEN = 2000;
const ALLOWED_MEDIA_HOSTS = ['youtube.com', 'youtu.be', 'tiktok.com', 'instagram.com', 'instagr.am', 'facebook.com', 'fb.watch', 'fb.com', 'spotify.com'];
const INVALID_URL_MSG = 'الرابط غير صالح، يرجى إدخال رابط من المنصات المدعومة (YouTube, TikTok, Instagram, Facebook, Spotify).';

function validateMediaUrl(raw: unknown): { ok: true; url: string; error?: string } | { ok: false; error: string; url?: string } {
  if (typeof raw !== 'string') return { ok: false, error: INVALID_URL_MSG };
  const m = raw.trim().match(/https?:\/\/[^\s'"<>]+/i);
  const s = m ? m[0] : '';
  if (!s || s.length > MAX_URL_LEN) return { ok: false, error: INVALID_URL_MSG };
  let u: URL;
  try { u = new URL(s); } catch { return { ok: false, error: INVALID_URL_MSG }; }
  const host = u.hostname.toLowerCase();
  if (!ALLOWED_MEDIA_HOSTS.some(h => host === h || host.endsWith('.' + h))) return { ok: false, error: INVALID_URL_MSG };
  return { ok: true, url: s };
}

const ALLOWED_MODEL = /^gemini-[0-9.]+-flash(-lite)?(-preview)?(-tts|-image)?$|^gemini-flash-latest$/;

const rlHits = new Map<string, number[]>();
function rateLimit(max: number, windowMs: number) {
  return (req: Request, res: Response, next: () => void) => {
    const key = (req.ip || 'x') + '|' + req.originalUrl.split('?')[0];
    const now = Date.now();
    const arr = (rlHits.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= max) {
      console.log(`[rl] blocked ip=${req.ip} xff=${String(req.headers['x-forwarded-for'] || '-').slice(0, 80)} path=${req.originalUrl.split('?')[0]}`);
      res.setHeader('Retry-After', String(Math.ceil(windowMs / 1000)));
      return res.status(429).json({ error: 'طلبات كثيرة في وقت قصير، انتظر قليلاً ثم حاول', exhausted: true });
    }
    arr.push(now);
    rlHits.set(key, arr);
    if (rlHits.size > 2000) {
      for (const [k, v] of rlHits) {
        if (!v.length || now - v[v.length - 1] > windowMs) rlHits.delete(k);
      }
    }
    next();
  };
}

// سقف التحويلات الثقيلة المتزامنة (ffmpeg): عند الامتلاء يُرفض الطلب فوراً بدل إرهاق المعالج
const heavyActive = new Map<string, number>();
function limitConcurrent(group: string, max: number) {
  return (_req: Request, res: Response, next: () => void) => {
    const n = heavyActive.get(group) || 0;
    if (n >= max) {
      res.setHeader('Retry-After', '10');
      return res.status(503).json({ success: false, error: 'الخادم مشغول بتحويلات أخرى الآن، أعد المحاولة بعد لحظات', busy: true });
    }
    heavyActive.set(group, n + 1);
    let freed = false;
    const free = () => { if (!freed) { freed = true; heavyActive.set(group, Math.max(0, (heavyActive.get(group) || 1) - 1)); } };
    res.on('close', free);
    res.on('finish', free);
    next();
  };
}

async function startServer() {
  const app = express();
  const gem = () => gatedAI(getKey('gemini'));

  // Extract port from process.argv if passed like --port 3000
  const portArgIndex = process.argv.indexOf('--port');
  const portFromArg = portArgIndex !== -1 ? parseInt(process.argv[portArgIndex + 1], 10) : null;
  const PORT = portFromArg || parseInt(process.env.PORT || '3000', 10) || 3000;

  app.use((_req: Request, res: Response, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '20mb' }));
  app.use(express.raw({ type: ['video/*', 'application/octet-stream'], limit: '150mb' }));
  app.use(userKeys);
  app.use(['/api/gemini', '/api/storyboard-decompose', '/api/storyboard-reanalyze'], requireGemini);

  app.set('trust proxy', 1);
  app.use('/api/gemini', rateLimit(240, 60000));
  app.use('/api/transcribe-url', rateLimit(15, 60000));
  app.use('/api/translate-free', rateLimit(90, 60000));
  app.use('/api/stock-image', rateLimit(60, 60000));
  app.use('/api/storyboard-decompose', rateLimit(30, 60000));
  app.use('/api/storyboard-reanalyze', rateLimit(30, 60000));
  app.use('/api/convert-to-mp4', rateLimit(10, 60000));
  app.use('/api/video-part', rateLimit(300, 60000));
  app.use('/api/video-out', rateLimit(300, 60000));
  app.use('/api/convert-to-audio', rateLimit(20, 60000));
  app.use(['/api/convert-to-mp4', '/api/convert-to-audio'], limitConcurrent('convert', 2));

  // Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'HFD Studio Cloud Transcription Backend',
      timestamp: Date.now()
    });
  });

  // In-memory cooldown map for rate-limited models (429): model -> expire timestamp
  const modelCooldownMap = new Map<string, number>();
  const COOLDOWN_DURATION_MS = 60 * 1000; // قصير؛ الحجب الفعلي الدائم في server/geminiGate.ts
  const cdKey = (m: string) => createHash('sha256').update(getKey('gemini')).digest('hex').slice(0, 12) + '|' + m;
  setInterval(() => { const t = Date.now(); for (const [k, v] of modelCooldownMap) if (v <= t) modelCooldownMap.delete(k); }, 10 * 60 * 1000).unref();

  // Quota status tracking
  const quotaStats: Record<string, { ok: number, rateLimited: number, lastLimitAt?: number }> = {};
  TEXT_MODEL_CHAIN.forEach(m => quotaStats[m] = { ok: 0, rateLimited: 0 });
  // نماذج خارج السلسلة (صوت/صور) بلا سجل مسبق كانت ترمي TypeError بعد نجاح الطلب
  const stat = (m: string) => (quotaStats[m] ||= { ok: 0, rateLimited: 0 });

  app.get('/api/quota-status', (_req: Request, res: Response) => {
    const status = TEXT_MODEL_CHAIN.map(model => ({
      model,
      ok: quotaStats[model].ok,
      rateLimited: quotaStats[model].rateLimited,
      lastLimitAt: quotaStats[model].lastLimitAt
    }));
    res.json(status);
  });

  // طلبات اليوم والنماذج المحجوبة وموعد التجدد
  const STARTED_AT = Date.now();
  app.get('/api/quota-usage', (_req: Request, res: Response) => res.json({ ...geminiUsage(getKey('gemini')), cf: cfUsage(), startedAt: STARTED_AT }));
  // استعادة عدّاد Cloudflare من نسخة المتصفح بعد تصفير الخادم (قيم محدودة، ولا تُنقص الموجود)
  app.post('/api/quota-restore', (req: Request, res: Response) => {
    const b: any = req.body || {};
    const n = (v: any, max: number) => Math.max(0, Math.min(max, Number(v) || 0));
    const ok = typeof b.id === 'string' && typeof b.day === 'string' && cfRestore({ id: b.id, day: b.day, images: n(b.images, 2000), voiceSec: n(b.voiceSec, 86400), failed: n(b.failed, 5000) });
    res.json({ ok });
  });

  // Ordered fallback candidate chain for standard text queries
  const FALLBACK_CHAIN = TEXT_MODEL_CHAIN;

  // Helper to detect if contents contain fileData (e.g. YouTube video or media file)
  function containsFileData(contents: any): boolean {
    if (!contents) return false;
    const str = typeof contents === 'string' ? contents : JSON.stringify(contents);
    return str.includes('"fileData"');
  }

  // Secure Gemini API generation endpoint
  app.post('/api/gemini/generate', async (req: Request, res: Response) => {
    try {
      const { model, contents, config } = req.body || {};
      if (typeof model !== 'string' || !ALLOWED_MODEL.test(model) || !contents) {
        return res.status(400).json({ error: 'طلب غير صالح' });
      }

      // Check if candidate qualifies for fallback rotation:
      // text model matching ^gemini-[0-9.]+-flash(-lite)?$ or gemini-flash-latest,
      // without tts or image, and without fileData (e.g. YouTube videos stay on requested model).
      const isEligiblePattern = /^gemini-[0-9.]+-flash(-lite)?$/.test(model) || model === 'gemini-flash-latest';
      const isNotSpecial = !model.includes('tts') && !model.includes('image');
      const hasNoFileData = !containsFileData(contents);

      if (!isEligiblePattern || !isNotSpecial || !hasNoFileData) {
        // Direct call without fallback (TTS, image models, video fileData requests)
        const r = await gem().models.generateContent({ model, contents, config });
        return res.json({ candidates: r.candidates, text: r.text, usedModel: model });
      }

      // Build sequence starting with requested model followed by fallback chain
      const candidateList: string[] = [model];
      for (const m of FALLBACK_CHAIN) {
        if (!candidateList.includes(m)) {
          candidateList.push(m);
        }
      }

      // نجرّب نموذجين حيّين فقط (غير المحجوبين)؛ وإن لم يبقَ نموذج نردّ فوراً بلا أي طلب
      const keyNow = getKey('gemini');
      const live = candidateList.filter((m) => !blockedUntil(keyNow, m)).slice(0, 2);
      if (live.length === 0) {
        return res.status(429).json({ error: quotaMessage(keyNow, model), exhausted: true });
      }
      candidateList.splice(0, candidateList.length, ...live);

      const now = Date.now();
      let lastError: any = null;

      for (let i = 0; i < candidateList.length; i++) {
        const candidate = candidateList[i];

        // Skip models currently in 30-minute 429 cooldown
        const cooldownExpiry = modelCooldownMap.get(cdKey(candidate));
        if (cooldownExpiry && cooldownExpiry > now) {
          continue;
        }

        try {
          const r = await gem().models.generateContent({ model: candidate, contents, config });
          // Clear cooldown if it previously succeeded
          if (modelCooldownMap.has(cdKey(candidate))) {
            modelCooldownMap.delete(cdKey(candidate));
          }
          stat(candidate).ok++;
          return res.json({ candidates: r.candidates, text: r.text, usedModel: candidate });
        } catch (err: any) {
          lastError = err;
          const status = err?.status || err?.statusCode || (err?.response && err.response.status);
          const msg = String(err?.message || err || '');
          const is429 = status === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
          const is503 = status === 503 || msg.includes('503');
          const is404 = status === 404 || msg.includes('404');

          if (is429) {
            // Set 30-minute cooldown
            modelCooldownMap.set(cdKey(candidate), Date.now() + COOLDOWN_DURATION_MS);
            stat(candidate).rateLimited++;
            stat(candidate).lastLimitAt = Date.now();
          }

          if (is429 || is503 || is404) {
            // Find next available candidate for fallback log
            let nextCandidate: string | null = null;
            for (let j = i + 1; j < candidateList.length; j++) {
              const testCandidate = candidateList[j];
              const testCooldown = modelCooldownMap.get(cdKey(testCandidate));
              if (!testCooldown || testCooldown <= Date.now()) {
                nextCandidate = testCandidate;
                break;
              }
            }

            const reason = is429 ? '429 RESOURCE_EXHAUSTED' : (is503 ? '503 Service Unavailable' : '404 Not Found');
            if (nextCandidate) {
              console.log(`[Gemini fallback] ${candidate} -> ${nextCandidate} (${reason})`);
            }
            continue;
          }

          // Non-retryable error (e.g. invalid arguments) - throw or return
          break;
        }
      }

      // If all candidates failed or non-retryable error encountered, return last error
      const lastStatus = lastError?.status || lastError?.statusCode;
      const lastMsg = String(lastError?.message || lastError || '');
      const exhausted = !lastError || lastStatus === 429 || lastStatus === 503 || lastStatus === 404 || lastMsg.includes('RESOURCE_EXHAUSTED');
      if (exhausted) {
        return res.status(429).json({ error: quotaMessage(getKey('gemini'), model), exhausted: true });
      }
      if (/API key not valid|API_KEY_INVALID/i.test(lastMsg)) return needKey(res, 'gemini', true);
      return res.status(lastStatus || 500).json({ error: (lastMsg || 'Gemini error').slice(0, 300) });
    } catch (e: any) {
      return res.status(e?.status || 500).json({ error: String(e?.message || e).slice(0, 300), exhausted: !!e?.exhausted });
    }
  });

  // Master Cloud Transcription API endpoint (YouTube, TikTok, Instagram, Facebook, Spotify, yt-dlp)
  // ترجمة مجانية لأجزاء النص (بديل Gemini لتوفير الحصة)
  app.post('/api/translate-free', async (req: Request, res: Response) => {
    const { text, target } = req.body || {};
    if (typeof text !== 'string' || !text.trim() || text.length > 6000 || !isAllowedTarget(target)) {
      return res.status(400).json({ success: false, error: 'طلب غير صالح' });
    }
    try {
      const out = await freeTranslate(text, target);
      return res.json({ success: true, text: out, engine: 'free' });
    } catch (err: any) {
      console.warn('[Free Translate Notice]:', err?.message || err);
      // 200 لا 502: وسيط AI Studio يحوّل 5xx إلى صفحة HTML فيضيع السبب
      return res.json({ success: false, error: 'تعذرت الترجمة المجانية', detail: String(err?.message || err).slice(0, 80) });
    }
  });

  app.post('/api/transcribe-url', async (req: Request, res: Response) => {
    try {
      const { url, preferredLang } = req.body || {};

      const check = validateMediaUrl(url);
      if (!check.ok) {
        return res.status(400).json({ success: false, error: check.error });
      }
      const cleanUrl = check.url;

      // 2. حظر صريح لروابط البث المباشر (Live Streams) لأنها تسبب تعليق السيرفر بشكل لانهائي
      const isLiveStream = (!/youtu/i.test(cleanUrl) && /\/live(\/|\?|$)/i.test(cleanUrl)) || cleanUrl.toLowerCase().includes('live_stream');
      if (isLiveStream) {
        return res.status(400).json({
          success: false,
          error: 'عذراً، روابط البث المباشر غير مدعومة لأنها تسبب تعليق السيرفر بشكل لانهائي.'
        });
      }

      console.log(`[Cloud Transcription] Processing Media URL: ${cleanUrl}`);
      const result = await processUrlTranscription(cleanUrl, preferredLang || 'ar');
      return res.json(result);
    } catch (err: any) {
      console.warn('[Cloud Transcription Error Notice]:', err?.message || err);
      const rawMsg = String(err?.message || '');
      return res.status(500).json({
        success: false,
        error: rawMsg.startsWith('خطأ:')
          ? rawMsg
          : 'خطأ: تعذر استخراج التفريغ الحرفي التلقائي، يرجى نسخ النص ولصقه يدوياً في صندوق المدخلات الذكية'
      });
    }
  });

  // Storyboard Engine: Decompose full text into 15-second fixed visual scenes with AI
  app.post('/api/storyboard-decompose', async (req: Request, res: Response) => {
    try {
      const { fullText, totalDuration, srtContent, speed, calibratedWordsPerSec } = req.body || {};
      if (!fullText || typeof fullText !== 'string' || !fullText.trim()) {
        return res.status(400).json({
          success: false,
          error: 'يرجى تقديم النص الكامل لتفكيكه إلى مشاهد ستوري بورد.'
        });
      }

      const duration = typeof totalDuration === 'number' && !isNaN(totalDuration) && totalDuration > 0 ? totalDuration : undefined;
      const durationLog = typeof duration === 'number' ? `${duration}s` : 'auto';
      console.log(`[Storyboard Engine] Decomposing text (${fullText.length} chars, duration: ${durationLog}) into 15s fixed scenes...`);
      const result = await imageProxyEngine.decomposeInto15sStoryboard(fullText, duration, srtContent, speed, calibratedWordsPerSec);
      return res.json({
        success: true,
        scenes: result.scenes,
        isFallbackContext: result.isFallbackContext,
        totalScenes: result.scenes.length,
        sceneDuration: result.scenes[0] && result.scenes[0].endSec != null && result.scenes[0].startSec != null ? Math.round(result.scenes[0].endSec - result.scenes[0].startSec) : 15
      });
    } catch (err: any) {
      console.warn('[Storyboard Decompose Error]:', err?.message || err);
      return res.status(500).json({
        success: false,
        error: 'تعذر تفكيك السيناريو عبر مخرج الستوري بورد الذكي'
      });
    }
  });

  // Re-analyze existing scene prompts via Gemini AI without re-decomposing timeline
  app.post('/api/storyboard-reanalyze', async (req: Request, res: Response) => {
    try {
      const { fullText, scenes } = req.body || {};
      if (!fullText || !Array.isArray(scenes) || scenes.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'يرجى تقديم النص والمشاهد لإعادة فهم السياق.'
        });
      }

      console.log(`[Storyboard Engine] Re-analyzing context for ${scenes.length} scenes via Gemini AI...`);
      const result = await imageProxyEngine.reanalyzeContextWithAI(fullText, scenes);
      return res.json({
        success: true,
        scenes: result.scenes,
        isFallbackContext: result.isFallbackContext
      });
    } catch (err: any) {
      console.warn('[Storyboard Reanalyze Error]:', err?.message || err);
      return res.status(500).json({
        success: false,
        error: 'تعذر إعادة فهم السياق عبر الذكاء الاصطناعي'
      });
    }
  });

  app.use('/api/stock-video', rateLimit(60, 60000));
  app.use('/api/occasion-images', rateLimit(60, 60000));
  app.use('/api/img-proxy', rateLimit(120, 60000));
  app.use('/api/ai-video', rateLimit(6, 60000));
  registerAiVideoRoutes(app);
  registerStockVideoRoutes(app);
  registerOccasionRoutes(app);
  registerFluxRoutes(app);
  app.use('/api/storyboard-director', rateLimit(10, 60000));
  registerStoryboardRoutes(app);
  app.use('/api/dub-segments', rateLimit(10, 60000));
  registerDubRoutes(app);
  app.use('/api/tts-edge', rateLimit(300, 60000));
  app.use('/api/diacritize', rateLimit(120, 60000));
  registerEdgeTtsRoutes(app);
  app.use('/api/dialogue-compose', rateLimit(20, 60000));
  registerDialogueRoutes(app);
  app.use('/api/translate-llm', rateLimit(60, 60000));
  registerTranslateLlmRoutes(app);
  app.use('/api/social-meta', rateLimit(20, 60000));
  registerSocialMetaRoutes(app);
  app.use('/api/hook-suggest', rateLimit(20, 60000));
  registerHookRoutes(app);
  registerCfCheck(app);
  app.use('/api/asr-words', rateLimit(30, 60000));
  registerAsrRoutes(app);
  registerSrvCheck(app);

  // Stock Nature Image Endpoint (Pexels + Wikimedia Commons Fallback)
  app.post('/api/stock-image', async (req: Request, res: Response) => {
    try {
      const { query, excludeIds, category } = req.body || {};
      const cleanQuery = typeof query === 'string' && query.trim() ? query.trim() : 'peaceful nature landscape';
      const cleanExcludeIds = Array.isArray(excludeIds) ? excludeIds.map(String) : [];
      const cleanCategory = category === 'islamic' ? 'islamic' : 'nature';

      console.log(`[Stock Image API] Fetching ${cleanCategory} image for query: "${cleanQuery}" (excluding ${cleanExcludeIds.length} ids)...`);
      const result = await stockImageEngine.getStockImage(cleanQuery, cleanExcludeIds, cleanCategory);

      if (!result) {
        return res.status(502).json({
          error: `تعذر جلب صور ${cleanCategory === 'islamic' ? 'إسلامية' : 'الطبيعة'} من Pexels أو ويكيميديا`
        });
      }

      console.log(`[Stock Image API] Success! Source: ${result.source}, ID: ${result.id}`);
      return res.json({
        dataUrl: result.dataUrl,
        source: result.source,
        credit: result.credit,
        id: result.id
      });
    } catch (err: any) {
      console.warn('[Stock Image API Error]:', err?.message || err);
      return res.status(502).json({
        error: 'تعذر جلب صور الطبيعة من Pexels أو ويكيميديا'
      });
    }
  });

  // رفع تسجيل الفيديو على أجزاء: وسيط AI Studio (nginx) يرفض أي طلب أكبر من 32MB بـ413، فتُرفع الأجزاء (≤8MB) ثم يُطلب التحويل بمعرّف الرفع
  const UP_ROOT = path.join(os.tmpdir(), 'hfd_up');
  const UP_ID = /^[a-z0-9]{8,40}$/;
  const OUT_CH = 8 * 1024 * 1024;
  const upSweep = () => {
    try {
      for (const d of fs.readdirSync(UP_ROOT)) {
        const p = path.join(UP_ROOT, d);
        if (Date.now() - fs.statSync(p).mtimeMs > 30 * 60000) fs.rmSync(p, { recursive: true, force: true });
      }
    } catch {}
  };
  app.post('/api/video-part', async (req: Request, res: Response) => {
    try {
      const id = String(req.query.id || '');
      const i = Number(req.query.i);
      const buf = Buffer.isBuffer(req.body) ? req.body : null;
      if (!UP_ID.test(id) || !Number.isInteger(i) || i < 0 || i > 39 || !buf || buf.length === 0) return res.status(200).json({ ok: false, error: 'جزء غير صالح' });
      upSweep();
      await fs.promises.mkdir(path.join(UP_ROOT, id), { recursive: true });
      await fs.promises.writeFile(path.join(UP_ROOT, id, `p${i}`), buf);
      return res.status(200).json({ ok: true });
    } catch (e: any) {
      return res.status(200).json({ ok: false, error: String(e?.message || e).slice(0, 200) });
    }
  });

  // تنزيل الفيديو الناتج على أجزاء ≤8MB: وسيط AI Studio يرفض ردّاً أكبر من 32MB (فيرجع 500)
  app.get('/api/video-out', async (req: Request, res: Response) => {
    try {
      const id = String(req.query.id || '');
      const i = Number(req.query.i);
      if (!UP_ID.test(id) || !Number.isInteger(i) || i < 0) return res.status(200).json({ ok: false, error: 'طلب غير صالح' });
      const fh = await fs.promises.open(path.join(UP_ROOT, id, 'out.mp4'), 'r').catch(() => null);
      if (!fh) return res.status(200).json({ ok: false, error: 'الملف الناتج غير موجود (انتهت صلاحيته؟)' });
      try {
        const size = (await fh.stat()).size;
        const start = i * OUT_CH;
        if (start >= size) return res.status(200).json({ ok: false, error: 'جزء خارج النطاق' });
        const len = Math.min(OUT_CH, size - start);
        const b = Buffer.alloc(len);
        await fh.read(b, 0, len, start);
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Length', String(len));
        return res.end(b);
      } finally { await fh.close(); }
    } catch (e: any) {
      return res.status(200).json({ ok: false, error: String(e?.message || e).slice(0, 200) });
    }
  });

  // True MP4 H.264/AAC Transcoding Endpoint
  app.post('/api/convert-to-mp4', async (req: Request, res: Response) => {
    try {
      // تحويل من أجزاء مرفوعة سابقاً (?id=…&n=…): تُجمَّع الأجزاء ثم تُحوَّل كما لو وصلت في طلب واحد
      if (req.query.id) {
        const upId = String(req.query.id);
        const n = Number(req.query.n);
        if (!UP_ID.test(upId) || !Number.isInteger(n) || n < 1 || n > 40) throw new Error('معرّف الرفع غير صالح');
        const parts: Buffer[] = [];
        let total = 0;
        for (let k = 0; k < n; k++) {
          const b = await fs.promises.readFile(path.join(UP_ROOT, upId, `p${k}`)).catch(() => null);
          if (!b) throw new Error(`الجزء ${k + 1} من ${n} مفقود على الخادم`);
          total += b.length;
          if (total > 200 * 1048576) throw new Error('حجم التسجيل كبير جداً');
          parts.push(b);
        }
        fs.promises.rm(path.join(UP_ROOT, upId), { recursive: true, force: true }).catch(() => {});
        const joined = Buffer.concat(parts);
        console.log(`[Video Transcoding] Converting ${n} uploaded parts (${(joined.length / 1024 / 1024).toFixed(2)} MB) to True MP4 H.264/AAC...`);
        const outJoined = await videoConversionEngine.convertToTrueMp4(joined);
        console.log(`[Video Transcoding] Success! Output MP4 size: ${(outJoined.length / 1024 / 1024).toFixed(2)} MB`);
        // الناتج يُحفظ مؤقتاً ويُنزَّل على أجزاء (/api/video-out) لأن ردّاً أكبر من 32MB يرفضه الوسيط
        await fs.promises.mkdir(path.join(UP_ROOT, upId), { recursive: true });
        await fs.promises.writeFile(path.join(UP_ROOT, upId, 'out.mp4'), outJoined);
        return res.status(200).json({ ok: true, size: outJoined.length, parts: Math.ceil(outJoined.length / OUT_CH) });
      }
      const buffer = req.body instanceof Buffer 
        ? req.body 
        : Buffer.isBuffer(req.body) 
          ? req.body 
          : null;

      if (!buffer || buffer.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'لم يتم استلام ملف الفيديو للتحويل.'
        });
      }

      console.log(`[Video Transcoding] Converting video buffer (${(buffer.length / 1024 / 1024).toFixed(2)} MB) to True MP4 H.264/AAC...`);
      const mp4Buffer = await videoConversionEngine.convertToTrueMp4(buffer);
      console.log(`[Video Transcoding] Success! Output MP4 size: ${(mp4Buffer.length / 1024 / 1024).toFixed(2)} MB`);

      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Disposition', `attachment; filename="hfd_short_${Date.now()}.mp4"`);
      res.setHeader('Content-Length', mp4Buffer.length.toString());
      return res.end(mp4Buffer);
    } catch (err: any) {
      console.warn('[Video Transcoding Notice]:', err?.message || err);
      // الخطأ يُعاد 200 + {error} (وسيط AI Studio يحوّل 5xx إلى HTML فيضيع السبب)
      return res.status(200).json({
        success: false,
        error: 'تعذر تحويل الفيديو إلى MP4: ' + String(err?.message || err).slice(0, 300)
      });
    }
  });

  // ضغط الصوت (WAV ← MP3/AAC) لتصدير «صوت فقط». الخطأ يُعاد 200 + {error} (وسيط AI Studio يحوّل 5xx إلى HTML)
  app.post('/api/convert-to-audio', async (req: Request, res: Response) => {
    try {
      const buffer = Buffer.isBuffer(req.body) ? req.body : null;
      if (!buffer || buffer.length === 0) return res.json({ error: 'لم يُستلم ملف الصوت' });
      const r = await convertAudioCompressed(buffer);
      res.setHeader('Content-Type', r.mime);
      res.setHeader('X-Audio-Ext', r.ext);
      res.setHeader('Content-Length', r.buffer.length.toString());
      return res.end(r.buffer);
    } catch (err: any) {
      console.warn('[convert-to-audio]', err?.message || err);
      return res.json({ error: 'تعذر ضغط الصوت' });
    }
  });

  const httpServer = http.createServer(app);

  // Production mode: Serve static assets & SPA fallback
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer }
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  ensureYtDlp().then((p) => console.log('yt-dlp:', p || 'غير متاح')).catch(() => {});

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 HFD Studio Engine running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal Server Startup Error:', err);
  process.exit(1);
});
