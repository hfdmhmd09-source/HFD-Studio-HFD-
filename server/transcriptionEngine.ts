import { getKey } from './userKeys';
import { YoutubeTranscript } from 'youtube-transcript';
import { GoogleGenAI } from '@google/genai';
import { gatedAI } from './geminiGate';
import { TEXT_MODEL_CHAIN } from '../services/models';
import { execFile } from 'child_process';
import path from 'path';
import fs from 'fs';
import { ensureYtDlp, findYtDlpSync, updateYtDlp, diag, formatDiag } from './ytDlpSetup';
import { fetchAltSubtitlePayload } from './altSubtitleSources';
import { parseSubs } from './subtitleParser';
import { getYtInfo, captionsFromInfo, fetchViaWatchPage, fetchViaTimedText, fetchViaApi } from './youtubeCaptionEngine';

export type SupportedPlatform = 'youtube' | 'tiktok' | 'instagram' | 'facebook' | 'spotify' | 'unknown';

export interface ChunkItem {
  startTime: string;
  endTime: string;
  text: string;
  approx?: boolean; // توقيت تقديري (30 ث لكل فقرة) لا حقيقي
}

export interface TranscribeEngineResult {
  success: boolean;
  platform: SupportedPlatform;
  title?: string;
  author?: string;
  transcript: string;
  chunks?: ChunkItem[];
  isSubtitles: boolean;
  sourceUrl: string;
  durationMinutes?: number;
  totalChunksCount?: number;
  warning?: string;
  error?: string;
}

/**
 * Get yt-dlp executable path and ensure execute permissions
 */
export function getYtDlpPath(): string {
  return findYtDlpSync();
}

/**
 * Execute yt-dlp binary safely with timeout
 */
export function runYtDlpJson(targetUrl: string, timeoutMs: number = 15000): Promise<any> {
  return new Promise((resolve) => {
    const binPath = getYtDlpPath();
    execFile(
      binPath,
      ['--dump-single-json', '--no-warnings', '--skip-download', '--', targetUrl],
      { timeout: timeoutMs, maxBuffer: 25 * 1024 * 1024 },
      (error, stdout) => {
        if (error || !stdout) {
          return resolve(null);
        }
        try {
          const parsed = JSON.parse(stdout);
          resolve(parsed);
        } catch {
          resolve(null);
        }
      }
    );
  });
}

/**
 * Parses json3 / srv3 / xml / vtt subtitle body into uniform rawItems array
 */
export function parseSubtitlePayload(
  payload: string
): { text: string; offset: number; duration: number }[] {
  const fast = parseSubs(payload);
  if (fast.length) return fast;
  const items: { text: string; offset: number; duration: number }[] = [];
  if (!payload || typeof payload !== 'string') return items;

  // 1. Check if JSON3 format
  if (payload.trim().startsWith('{')) {
    try {
      const data = JSON.parse(payload);
      if (Array.isArray(data.events)) {
        for (const ev of data.events) {
          if (Array.isArray(ev.segs)) {
            const joined = ev.segs.map((s: any) => s.utf8 || '').join('').trim();
            const cleaned = cleanSubtitleText(joined);
            if (cleaned) {
              items.push({
                text: cleaned,
                offset: ev.tStartMs || 0,
                duration: ev.dDurationMs || 2000
              });
            }
          }
        }
        if (items.length > 0) return items;
      }
    } catch {}
  }

  // 2. XML / srv3 / timedtext format
  if (payload.includes('<text')) {
    const textRegex = /<text\s+start="([\d.]+)"(?:\s+dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/gi;
    let m: RegExpExecArray | null;
    while ((m = textRegex.exec(payload)) !== null) {
      const startSec = parseFloat(m[1]) || 0;
      const durSec = parseFloat(m[2]) || 2;
      const textContent = cleanSubtitleText(m[3]);
      if (textContent) {
        items.push({
          text: textContent,
          offset: startSec * 1000,
          duration: durSec * 1000,
        });
      }
    }
    if (items.length > 0) return items;
  }

  // 3. VTT format
  if (payload.includes('-->')) {
    const vttBlocks = payload.split(/\n\s*\n/);
    for (const block of vttBlocks) {
      const match = block.match(/(\d{2}:)?(\d{2}):(\d{2})[.,](\d{3})\s*-->\s*(\d{2}:)?(\d{2}):(\d{2})[.,](\d{3})/);
      if (match) {
        const textLines = block.split('\n').filter(l => !l.includes('-->') && !/^\d+$/.test(l.trim())).join(' ');
        const cleaned = cleanSubtitleText(textLines);
        if (cleaned) {
          const mins = parseInt(match[2], 10) || 0;
          const secs = parseInt(match[3], 10) || 0;
          const ms = parseInt(match[4], 10) || 0;
          items.push({
            text: cleaned,
            offset: (mins * 60 + secs) * 1000 + ms,
            duration: 2500
          });
        }
      }
    }
    if (items.length > 0) return items;
  }

  return items;
}

/**
 * Download clean audio stream using yt-dlp to /tmp
 */
export function extractAudioFileWithYtDlp(targetUrl: string, filePrefix: string): Promise<string | null> {
  return new Promise((resolve) => {
    const binPath = getYtDlpPath();
    const outPath = path.resolve('/tmp', `${filePrefix}.mp3`);
    execFile(
      binPath,
      [
        '-x',
        '--audio-format',
        'mp3',
        '--audio-quality',
        '5',
        '--max-filesize',
        '10M',
        '--no-playlist',
        '--no-warnings',
        '-o',
        outPath,
        '--',
        targetUrl
      ],
      { timeout: 60000 },
      (error) => {
        if (!error && fs.existsSync(outPath)) {
          resolve(outPath);
        } else {
          if (error) {
            console.warn('[extractAudioFileWithYtDlp notice]:', error.message);
          }
          resolve(null);
        }
      }
    );
  });
}

/**
 * Universal Audio Speech-To-Text Transcription via Gemini
 * Enforces 100% strict verbatim speech-to-text with zero creative summarization.
 */
export async function transcribeAudioFileWithGemini(
  audioFilePath: string,
  preferredLang: string = 'ar'
): Promise<{ transcript: string; chunks: ChunkItem[] } | null> {
  const apiKey = getKey('gemini');
  if (!apiKey || !fs.existsSync(audioFilePath)) {
    try { fs.unlinkSync(audioFilePath); } catch {}
    return null;
  }

  try {
    const audioBuf = fs.readFileSync(audioFilePath);
    const base64Audio = audioBuf.toString('base64');
    const ai = gatedAI(apiKey);

    const prompt = `CRITICAL MANDATE: You are a strict literal audio transcriber.
Transcribe all spoken words in this audio recording accurately and completely, word-for-word, 100% verbatim in the original spoken language (Arabic, English, French, etc.).
- Accuracy requirement: 100% literal verbatim speech-to-text.
- Do NOT summarize or rephrase.
- Do NOT translate into another language.
- Do NOT omit any spoken sentences or words.
- Do NOT add any introductory text, disclaimers, explanations, comments, or markdown headers (e.g. do NOT write "Here is the transcription:").
- Output ONLY the literal spoken words verbatim.`;

    const response = await ai.models.generateContent({
      model: TEXT_MODEL_CHAIN[0],
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: 'audio/mp3',
                data: base64Audio
              }
            },
            {
              text: prompt
            }
          ]
        }
      ],
      config: {
        systemInstruction: "You are a verbatim speech-to-text engine. Output only the literal spoken words from the audio without any summary, introduction, translation, or editorial additions."
      }
    });

    const transcribed = response.text?.trim() || '';
    if (transcribed) {
      const cleanText = cleanSubtitleText(transcribed);
      const paragraphs = cleanText.split('\n\n').filter(p => p.trim().length > 5);
      const chunks: ChunkItem[] = paragraphs.map((p, idx) => ({
        approx: true,
        startTime: formatTime(idx * 30),
        endTime: formatTime((idx + 1) * 30),
        text: p.trim()
      }));

      return {
        transcript: cleanText,
        chunks: chunks.length > 0 ? chunks : [{ startTime: '00:00', endTime: '00:30', text: cleanText }]
      };
    }
  } catch (err) {
    console.warn('Gemini Audio STT notice:', err);
  } finally {
    try {
      if (fs.existsSync(audioFilePath)) {
        fs.unlinkSync(audioFilePath);
      }
    } catch {}
  }

  return null;
}

/**
 * Clean and decode HTML entities and symbols from subtitle strings
 * Strictly preserves all numbers (Arabic-Indic and Western) by correctly decoding
 * numeric and hexadecimal HTML entities (e.g. &#1632; -> ٠, &#48; -> 0) without any distortion or fallback zeros.
 */
export function cleanSubtitleText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#10;/g, ' ')
    .replace(/&#13;/g, ' ')
    // Properly decode decimal HTML character entities (e.g. &#1632; -> ٠, &#48; -> 0)
    .replace(/&#(\d+);/g, (match, dec) => {
      try {
        const code = parseInt(dec, 10);
        return code ? String.fromCodePoint(code) : match;
      } catch {
        return match;
      }
    })
    // Properly decode hexadecimal HTML character entities (e.g. &#x660; -> ٠, &#x30; -> 0)
    .replace(/&#x([0-9a-fA-F]+);/g, (match, hex) => {
      try {
        const code = parseInt(hex, 16);
        return code ? String.fromCodePoint(code) : match;
      } catch {
        return match;
      }
    })
    // Remove music notes and common non-speech tags
    .replace(/[♪♫#]/g, '')
    .replace(/\[(?:موسيقى|ضحك|تصفيق|هتاف|Music|Applause|Laughter|Silence)\]/gi, '')
    .replace(/\((?:موسيقى|ضحك|تصفيق|Music|Applause)\)/gi, '')
    .replace(/\[\s*\]/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Format seconds into mm:ss
 */
export function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

/**
 * Extract YouTube 11-char video ID from various formats (standard, shorts, youtu.be, embed, live, clip)
 */
export function extractYouTubeVideoId(urlOrId: string): string | null {
  if (!urlOrId) return null;
  const clean = urlOrId.trim();

  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) {
    return clean;
  }

  const patterns = [
    /(?:youtu\.be\/|v\/|u\/\w\/|embed\/|shorts\/|live\/)([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/clip\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)([a-zA-Z0-9_-]{11})/
  ];

  for (const pattern of patterns) {
    const match = clean.match(pattern);
    if (match && match[1] && match[1].length === 11) {
      return match[1];
    }
  }

  try {
    const parsed = new URL(clean.startsWith('http') ? clean : `https://${clean}`);
    if (parsed.searchParams.has('v')) {
      const v = parsed.searchParams.get('v');
      if (v && v.length === 11) return v;
    }
    const pathSegments = parsed.pathname.split('/').filter(Boolean);
    for (const seg of pathSegments) {
      if (seg.length === 11 && /^[a-zA-Z0-9_-]{11}$/.test(seg)) {
        return seg;
      }
    }
  } catch {}

  return null;
}

/**
 * Fetch raw transcript directly from developer endpoint: https://youtube-transcript.ai/transcript/[VIDEO_ID].txt
 * Provides 100% literal verbatim transcript free of CORS/captcha restrictions.
 */
export async function fetchYouTubeTranscriptAi(
  videoId: string,
  preferredLang: string = 'ar'
): Promise<{ title: string; author: string; transcript: string; chunks: ChunkItem[]; durationMinutes: number } | null> {
  try {
    const targetUrl = preferredLang && preferredLang !== 'ar' && preferredLang !== 'auto'
      ? `https://youtube-transcript.ai/transcript/${videoId}.txt?lang=${encodeURIComponent(preferredLang)}`
      : `https://youtube-transcript.ai/transcript/${videoId}.txt`;

    const res = await fetch(targetUrl, {
      signal: AbortSignal.timeout(6000),
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/plain, text/markdown, */*'
      }
    });

    if (!res.ok) {
      return null;
    }

    const rawText = await res.text();
    if (!rawText || rawText.trim().length === 0) {
      return null;
    }

    if (/no (auto-generated )?captions|cannot be extracted server-side|transcript (is )?(not|un)available/i.test(rawText.slice(0, 800))) {
      return null;
    }

    // Extract Title if present
    let title = '';
    const titleMatch = rawText.match(/^#\s*Transcript:\s*(.+)$/m);
    if (titleMatch && titleMatch[1]) {
      title = titleMatch[1].trim();
    }

    // Extract pure transcript section (between ## Transcript and footer ---)
    let transcriptSection = rawText;
    const transcriptHeaderIdx = rawText.indexOf('## Transcript');
    if (transcriptHeaderIdx !== -1) {
      transcriptSection = rawText.substring(transcriptHeaderIdx + '## Transcript'.length);
    }
    const footerIdx = transcriptSection.indexOf('\n---');
    if (footerIdx !== -1) {
      transcriptSection = transcriptSection.substring(0, footerIdx);
    }

    const rawItems: { text: string; offset: number }[] = [];
    const blocks = transcriptSection.split(/(?=\[\d{1,3}:\d{2}(?::\d{2})?\])/g);
    for (const block of blocks) {
      const match = block.match(/^\[(?:(\d{1,2}):)?(\d{1,3}):(\d{2})\]\s*([\s\S]*)/);
      if (match) {
        const hrs = match[1] ? parseInt(match[1].replace(':', ''), 10) : 0;
        const mins = parseInt(match[2], 10) || 0;
        const secs = parseInt(match[3], 10) || 0;
        const offsetMs = (hrs * 3600 + mins * 60 + secs) * 1000;
        const cleanedText = cleanSubtitleText(match[4] || '');
        if (cleanedText) {
          rawItems.push({ text: cleanedText, offset: offsetMs });
        }
      } else {
        const cleaned = cleanSubtitleText(block);
        if (cleaned) {
          rawItems.push({ text: cleaned, offset: 0 });
        }
      }
    }

    if (rawItems.length > 0) {
      const { transcript, chunks, durationMinutes } = processChunkedTimeline(rawItems, 30);
      if (transcript.trim()) {
        return {
          title: title || 'YouTube Video',
          author: '',
          transcript: transcript.trim(),
          chunks,
          durationMinutes
        };
      }
    }

    const fallbackClean = cleanSubtitleText(transcriptSection.replace(/\[(?:\d{1,2}:)?\d{1,3}:\d{2}\]/g, ' '));
    if (transcriptHeaderIdx !== -1 && fallbackClean.trim()) {
      return {
        title: title || 'YouTube Video',
        author: '',
        transcript: fallbackClean.trim(),
        chunks: [{ startTime: '00:00', endTime: '00:30', text: fallbackClean.trim() }],
        durationMinutes: 1
      };
    }
  } catch (err) {
    console.warn('[youtube-transcript.ai request notice]:', err);
  }

  return null;
}

/**
 * Detect platform from URL
 */
export function detectPlatform(url: string): SupportedPlatform {
  if (!url) return 'unknown';
  const lower = url.toLowerCase().trim();

  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('tiktok.com')) return 'tiktok';
  if (lower.includes('instagram.com') || lower.includes('instagr.am')) return 'instagram';
  if (lower.includes('facebook.com') || lower.includes('fb.watch') || lower.includes('fb.com')) return 'facebook';
  if (lower.includes('spotify.com')) return 'spotify';

  return 'unknown';
}

function withTimeout<T>(promise: Promise<T>, ms: number = 3000): Promise<T> {
  let timer: any;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Fetch timeout')), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

/**
 * 1. Chunked Stream Timeline Processor (Dynamic Adaptive 30-Second Batch Segmentation)
 * Takes raw subtitle/speech events across any duration (from seconds to hours),
 * dynamically determines the total runtime, partitions into sequential 30-second batch slots,
 * deduplicates within slots, and merges sequentially without any duration or word limits.
 */
export function processChunkedTimeline(
  rawItems: { text: string; offset: number; duration?: number }[],
  slotDurationSeconds: number = 30
): { transcript: string; chunks: ChunkItem[]; durationMinutes: number; totalSeconds: number } {
  if (!rawItems || rawItems.length === 0) {
    return { transcript: '', chunks: [], durationMinutes: 0, totalSeconds: 0 };
  }

  // 1. Sort chronologically by offset
  const sorted = [...rawItems].sort((a, b) => (a.offset || 0) - (b.offset || 0));

  const slotDurationMs = slotDurationSeconds * 1000;
  const chunkMap = new Map<number, string[]>();
  let maxEndTimeMs = 0;

  // 2. Adaptive Continuous Loop: Process 100% of events until the very end
  for (const item of sorted) {
    const text = cleanSubtitleText(item.text);
    if (!text) continue;

    const startOffsetMs = Math.max(0, item.offset || 0);
    const itemDurationMs = item.duration && item.duration > 0 ? item.duration : 2000;
    const endOffsetMs = startOffsetMs + itemDurationMs;

    if (endOffsetMs > maxEndTimeMs) {
      maxEndTimeMs = endOffsetMs;
    }

    const slotIndex = Math.floor(startOffsetMs / slotDurationMs);

    if (!chunkMap.has(slotIndex)) {
      chunkMap.set(slotIndex, []);
    }
    chunkMap.get(slotIndex)!.push(text);
  }

  // 3. Dynamic Video Duration calculation based on true media stream length
  const totalSeconds = Math.max(1, Math.ceil(maxEndTimeMs / 1000));
  const durationMinutes = Math.max(1, Math.ceil(totalSeconds / 60));

  // 4. Sequential Stream Merging across all time slots
  const sortedSlotKeys = Array.from(chunkMap.keys()).sort((a, b) => a - b);
  const chunks: ChunkItem[] = [];
  const allOrderedParagraphs: string[] = [];

  for (const slotIdx of sortedSlotKeys) {
    const startSec = slotIdx * slotDurationSeconds;
    const endSec = Math.min((slotIdx + 1) * slotDurationSeconds, totalSeconds);
    const rawLines = chunkMap.get(slotIdx) || [];

    // Deduplicate consecutive identical phrases inside the slot
    const deduplicatedLines: string[] = [];
    for (const line of rawLines) {
      if (deduplicatedLines.length === 0 || deduplicatedLines[deduplicatedLines.length - 1] !== line) {
        deduplicatedLines.push(line);
      }
    }

    const chunkText = deduplicatedLines.join(' ');
    if (chunkText.trim()) {
      chunks.push({
        startTime: formatTime(startSec),
        endTime: formatTime(endSec),
        text: chunkText.trim(),
      });

      allOrderedParagraphs.push(chunkText.trim());
    }
  }

  // 5. Full 100% sequential narrative transcript without any truncation or word caps
  const fullTranscript = allOrderedParagraphs.join('\n\n');

  return {
    transcript: fullTranscript,
    chunks,
    durationMinutes,
    totalSeconds
  };
}

async function transcribeYouTubeWithGeminiUrl(
  videoId: string,
  preferredLang: string = 'ar'
): Promise<{ transcript: string; chunks: ChunkItem[] } | null> {
  const apiKey = getKey('gemini');
  if (!apiKey) return null;
  try {
    const ai = gatedAI(apiKey);
    const reqParams: any = {
      contents: [
        {
          role: 'user',
          parts: [
            { fileData: { fileUri: `https://www.youtube.com/watch?v=${videoId}`, mimeType: 'video/mp4' } },
            { text: 'Transcribe all spoken words in this video accurately and completely, word-for-word, verbatim, in the original spoken language. Do NOT translate, summarize, rephrase or omit anything. Start EVERY paragraph (about every 20-30 seconds of speech) with its start time in the format [MM:SS] (use [H:MM:SS] after one hour), then the literal spoken words. No introduction, no comments, no markdown.' }
          ]
        }
      ],
      config: {
        systemInstruction: 'You are a verbatim speech-to-text engine. Output only timestamped paragraphs of the literal spoken words, with no summary, no translation, no additions.',
        mediaResolution: 'MEDIA_RESOLUTION_LOW' as any
      }
    };
    let response: any = null;
    for (const model of TEXT_MODEL_CHAIN) {
      try {
        response = await ai.models.generateContent({ ...reqParams, model, config: { ...((reqParams as any).config || {}), abortSignal: AbortSignal.timeout(90000) } });
        if ((response?.text || '').trim()) break;
        diag['Gemini'] = 'رد فارغ';
      } catch (e: any) {
        diag['Gemini'] = String(e?.status || e?.message || e).slice(0, 60);
        console.warn('Gemini URL STT model failed:', model, diag['Gemini']);
      }
    }
    const text = (response?.text || '').trim();
    if (!text) return null;

    const rawItems: { text: string; offset: number }[] = [];
    const blocks = text.split(/(?=\[\d{1,3}:\d{2}(?::\d{2})?\])/g);
    for (const block of blocks) {
      const m = block.match(/^\[(?:(\d{1,2}):)?(\d{1,3}):(\d{2})\]\s*([\s\S]*)/);
      if (m) {
        const h = m[1] ? parseInt(m[1], 10) : 0;
        const mi = parseInt(m[2], 10) || 0;
        const s = parseInt(m[3], 10) || 0;
        const clean = cleanSubtitleText(m[4] || '');
        if (clean) rawItems.push({ text: clean, offset: (h * 3600 + mi * 60 + s) * 1000 });
      }
    }
    if (rawItems.length > 0) {
      const { transcript, chunks } = processChunkedTimeline(rawItems, 30);
      if (transcript.trim()) return { transcript: transcript.trim(), chunks };
    }

    // احتياطي: لا توقيتات في الرد
    const cleanText = cleanSubtitleText(text.replace(/\[(?:\d{1,2}:)?\d{1,2}:\d{2}\]/g, ' '));
    const paragraphs = cleanText.split('\n\n').filter((p: string) => p.trim().length > 5);
    const chunks: ChunkItem[] = paragraphs.map((p: string, idx: number) => ({
      approx: true,
      startTime: formatTime(idx * 30),
      endTime: formatTime((idx + 1) * 30),
      text: p.trim()
    }));
    return { transcript: cleanText, chunks: chunks.length > 0 ? chunks : [{ startTime: '00:00', endTime: '00:30', text: cleanText }] };
  } catch (err) {
    console.warn('Gemini YouTube URL STT notice:', err);
    return null;
  }
}

/**
 * Fetch YouTube subtitles using YoutubeTranscript with multi-language & direct HTML timedtext fallbacks
 * Employs Chunked Stream Processing for complete 1-30 min video coverage without early truncation.
 */
async function transcribeYouTubeLegacy(
  videoId: string,
  preferredLang: string = 'ar'
): Promise<{ title: string; author: string; transcript: string; chunks: ChunkItem[]; durationMinutes: number }> {
  for (const k of Object.keys(diag)) { if (k !== 'yt-dlp') delete diag[k]; }
  // Strategy 1 (Priority): Open Developer API (https://youtube-transcript.ai/transcript/[VIDEO_ID].txt)
  try {
    const aiTranscriptRes = await fetchYouTubeTranscriptAi(videoId, preferredLang);
    if (aiTranscriptRes && aiTranscriptRes.transcript && aiTranscriptRes.transcript.trim().length > 0) {
      return aiTranscriptRes;
    }
  } catch (err) {
    console.warn('Strategy 1 youtube-transcript.ai notice:', err);
  }

  // 1. Fetch metadata in parallel
  let title = '';
  let author = '';
  try {
    const metaRes = await fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${videoId}`, {
      signal: AbortSignal.timeout(2500)
    });
    if (metaRes.ok) {
      const data = await metaRes.json();
      title = data.title || '';
      author = data.author_name || '';
    }
  } catch {
    // Ignore metadata fetch error
  }

  let rawItems: { text: string; duration: number; offset: number }[] = [];

  // 2. Strategy 2: YoutubeTranscript npm package with parallel language queries
  try {
    const ytPromises = [
      withTimeout(YoutubeTranscript.fetchTranscript(videoId), 5000),
      withTimeout(YoutubeTranscript.fetchTranscript(videoId, { lang: preferredLang }), 5000),
      withTimeout(YoutubeTranscript.fetchTranscript(videoId, { lang: 'ar' }), 5000),
      withTimeout(YoutubeTranscript.fetchTranscript(videoId, { lang: 'en' }), 5000),
      withTimeout(YoutubeTranscript.fetchTranscript(videoId, { lang: 'fr' }), 5000),
    ];
    const ytResults = await Promise.allSettled(ytPromises);
    for (const res of ytResults) {
      if (res.status === 'fulfilled' && res.value && res.value.length > 0) {
        rawItems = res.value;
        break;
      }
    }
  } catch {}

  // 3. Strategy 2: Direct timedtext API endpoints in parallel
  if (rawItems.length === 0) {
    const timedTextUrls = [
      `https://www.youtube.com/api/timedtext?v=${videoId}&lang=${preferredLang}&fmt=srv3`,
      `https://www.youtube.com/api/timedtext?v=${videoId}&lang=ar&fmt=srv3`,
      `https://www.youtube.com/api/timedtext?v=${videoId}&lang=en&fmt=srv3`,
      `https://www.youtube.com/api/timedtext?v=${videoId}&kind=asr&lang=${preferredLang}&fmt=srv3`,
      `https://www.youtube.com/api/timedtext?v=${videoId}&kind=asr&lang=ar&fmt=srv3`,
      `https://www.youtube.com/api/timedtext?v=${videoId}&kind=asr&lang=en&fmt=srv3`,
    ];

    const results = await Promise.allSettled(
      timedTextUrls.map(async (tUrl) => {
        const res = await fetch(tUrl, {
          signal: AbortSignal.timeout(2000),
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          },
        });
        if (res.ok) {
          const xml = await res.text();
          if (xml && xml.includes('<text')) {
            const items: { text: string; duration: number; offset: number }[] = [];
            const textRegex = /<text\s+start="([\d.]+)"(?:\s+dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/gi;
            let m: RegExpExecArray | null;
            while ((m = textRegex.exec(xml)) !== null) {
              const startSec = parseFloat(m[1]) || 0;
              const durSec = parseFloat(m[2]) || 2;
              const textContent = cleanSubtitleText(m[3]);
              if (textContent) {
                items.push({
                  text: textContent,
                  offset: startSec * 1000,
                  duration: durSec * 1000,
                });
              }
            }
            if (items.length > 0) return items;
          }
        }
        throw new Error('No items');
      })
    );

    for (const r of results) {
      if (r.status === 'fulfilled' && r.value && r.value.length > 0) {
        rawItems = r.value;
        break;
      }
    }
  }

  // 4. Strategy 3: Direct HTML captionTracks scraping fallback
  if (rawItems.length === 0) {
    try {
      const pageRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
        signal: AbortSignal.timeout(3000),
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept-Language': 'ar,en-US,en;q=0.9,fr;q=0.8',
        },
      });
      const html = await pageRes.text();
      const match = html.match(/"captionTracks":\s*(\[.*?\])/);
      if (match) {
        const tracks = JSON.parse(match[1]);
        if (tracks && tracks.length > 0) {
          const track =
            tracks.find((t: any) => t.languageCode === preferredLang) ||
            tracks.find((t: any) => t.languageCode?.startsWith('ar')) ||
            tracks.find((t: any) => t.languageCode?.startsWith('en')) ||
            tracks[0];

          if (track && track.baseUrl) {
            const trackRes = await fetch(track.baseUrl, { signal: AbortSignal.timeout(2500) });
            const xml = await trackRes.text();
            const textRegex = /<text\s+start="([\d.]+)"(?:\s+dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/gi;
            let m: RegExpExecArray | null;
            while ((m = textRegex.exec(xml)) !== null) {
              const startSec = parseFloat(m[1]) || 0;
              const durSec = parseFloat(m[2]) || 2;
              const textContent = cleanSubtitleText(m[3]);
              if (textContent) {
                rawItems.push({
                  text: textContent,
                  offset: startSec * 1000,
                  duration: durSec * 1000,
                });
              }
            }
          }
        }
      }
    } catch (scrapeErr) {
      console.warn('Direct HTML subtitle scraping notice:', scrapeErr);
    }
  }

  // مصادر بديلة مستقلة (Piped / Invidious)
  if (rawItems.length === 0) {
    try {
      const altPayload = await fetchAltSubtitlePayload(videoId, preferredLang);
      if (altPayload) {
        const altParsed = parseSubtitlePayload(altPayload);
        if (altParsed.length > 0) rawItems = altParsed;
      }
    } catch {}
  }

  // 5. Strategy 4: Direct yt-dlp deep multi-track subtitle extractor
  if (rawItems.length === 0) {
    try {
      const ytUrl = `https://www.youtube.com/watch?v=${videoId}`;
      let ytdlData = await runYtDlpJson(ytUrl, 30000);
      if (!ytdlData && (await updateYtDlp(true))) {
        ytdlData = await runYtDlpJson(ytUrl, 30000);
      }
      if (ytdlData) {
        if (!title && ytdlData.title) title = ytdlData.title;
        if (!author && ytdlData.uploader) author = ytdlData.uploader;

        const subsMap = { ...(ytdlData.subtitles || {}), ...(ytdlData.automatic_captions || {}) };
        const langKeys = Object.keys(subsMap);
        const targetLang =
          langKeys.find((k) => k === preferredLang) ||
          langKeys.find((k) => k.startsWith('ar')) ||
          langKeys.find((k) => k.startsWith('en')) ||
          langKeys[0];

        if (targetLang && subsMap[targetLang]) {
          const formats = subsMap[targetLang];
          const chosen =
            formats.find((f: any) => f.ext === 'json3' || f.ext === 'srv3' || f.ext === 'vtt') || formats[0];
          if (chosen && chosen.url) {
            const subRes = await fetch(chosen.url, { signal: AbortSignal.timeout(8000) });
            if (subRes.ok) {
              const subText = await subRes.text();
              const parsed = parseSubtitlePayload(subText);
              if (parsed.length > 0) {
                rawItems = parsed;
              }
            }
          }
        }
      }
    } catch (ytDlpErr) {
      console.warn('yt-dlp subtitle notice:', ytDlpErr);
    }
  }

  // 6. Verification & Processing: If raw subtitle items found, run 30-Second Batch Chunked Stream Processing
  if (rawItems && rawItems.length > 0) {
    const { transcript, chunks, durationMinutes } = processChunkedTimeline(rawItems, 30);
    if (transcript.trim()) {
      return {
        title: title || 'YouTube Video',
        author: author || '',
        transcript: transcript.trim(),
        chunks,
        durationMinutes
      };
    }
  }

  try {
    const gUrl = await transcribeYouTubeWithGeminiUrl(videoId, preferredLang);
    if (gUrl && gUrl.transcript.trim()) {
      return {
        title: title || 'YouTube Video',
        author: author || '',
        transcript: gUrl.transcript.trim(),
        chunks: gUrl.chunks,
        durationMinutes: Math.max(1, Math.ceil(gUrl.chunks.length * 0.5))
      };
    }
  } catch (e) {
    console.warn('Gemini URL fallback notice:', e);
  }

  // 7. Universal Speech-To-Text Audio Extraction (yt-dlp Audio Stream + Gemini AI STT)
  try {
    const audioPath = await extractAudioFileWithYtDlp(`https://www.youtube.com/watch?v=${videoId}`, `yt_${videoId}_${Date.now()}`);
    if (audioPath) {
      const sttResult = await transcribeAudioFileWithGemini(audioPath, preferredLang);
      if (sttResult && sttResult.transcript && sttResult.transcript.trim()) {
        return {
          title: title || 'YouTube Video',
          author: author || '',
          transcript: sttResult.transcript.trim(),
          chunks: sttResult.chunks,
          durationMinutes: Math.max(1, Math.ceil(sttResult.chunks.length * 0.5))
        };
      }
    }
  } catch (audioErr) {
    console.warn('Universal Audio STT notice for YouTube:', audioErr);
  }

  // Strict Rule: No creative or synthetic fallback text. Throw strict error if literal extraction is unavailable.
  throw new Error('خطأ: تعذر استخراج التفريغ الحرفي التلقائي، يرجى نسخ النص ولصقه يدوياً في صندوق المدخلات الذكية' + (formatDiag() ? ' [' + formatDiag() + ']' : ''));
}

/**
 * Fetch Spotify lyrics / script via LRCLIB and episode audio stream with Dynamic Timeline Chunking
 */
export async function transcribeSpotify(
  spotifyUrl: string,
  preferredLang: string = 'ar'
): Promise<{ title: string; author: string; transcript: string; chunks: ChunkItem[] }> {
  let title = '';
  let author = '';

  try {
    const oembedRes = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`, {
      signal: AbortSignal.timeout(3000)
    });
    if (oembedRes.ok) {
      const data = await oembedRes.json();
      title = data.title || '';
      author = data.author_name || data.artist_name || '';
    }
  } catch {}

  // 1. Try Spotify Episode / Track audio stream extraction via yt-dlp
  try {
    const audioPath = await extractAudioFileWithYtDlp(spotifyUrl, `spot_${Date.now()}`);
    if (audioPath) {
      const sttResult = await transcribeAudioFileWithGemini(audioPath, preferredLang);
      if (sttResult && sttResult.transcript && sttResult.transcript.trim()) {
        return {
          title: title || 'Spotify Audio',
          author: author || '',
          transcript: sttResult.transcript.trim(),
          chunks: sttResult.chunks
        };
      }
    }
  } catch {}

  // 2. Try LRCLIB lyrics transcription
  let plainLyrics = '';
  let syncedLyrics = '';

  if (title) {
    const queries = [
      author ? `${title} ${author}`.trim() : title.trim(),
      title.trim()
    ].filter((q, idx, arr) => q && arr.indexOf(q) === idx);

    for (const q of queries) {
      try {
        const lrcRes = await fetch(
          `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`,
          { signal: AbortSignal.timeout(3000) }
        );
        if (lrcRes.ok) {
          const lrcList = await lrcRes.json();
          if (Array.isArray(lrcList) && lrcList.length > 0) {
            const found = lrcList.find((item: any) => (item?.syncedLyrics && item.syncedLyrics.trim()) || (item?.plainLyrics && item.plainLyrics.trim()));
            if (found) {
              plainLyrics = found.plainLyrics || '';
              syncedLyrics = found.syncedLyrics || '';
              break;
            }
          }
        }
      } catch {}
    }
  }

  // If synced lyrics available, build timed chunks across complete duration
  const rawItems: { text: string; offset: number }[] = [];
  if (syncedLyrics) {
    const lines = syncedLyrics.split('\n');
    for (const line of lines) {
      const match = line.match(/\[(\d{2}:)(\d{2})\.(\d{2,3})\](.*)/);
      if (match) {
        const mins = parseInt(match[1], 10) || 0;
        const secs = parseInt(match[2], 10) || 0;
        const text = match[4]?.trim();
        if (text) {
          rawItems.push({
            text,
            offset: (mins * 60 + secs) * 1000
          });
        }
      }
    }
  }

  if (rawItems.length > 0) {
    const { transcript, chunks } = processChunkedTimeline(rawItems, 30);
    if (transcript.trim()) {
      return {
        title: title || 'Spotify Track',
        author: author || '',
        transcript: transcript.trim(),
        chunks
      };
    }
  }

  if (plainLyrics && plainLyrics.trim()) {
    const cleanLyrics = plainLyrics.trim();
    return {
      title: title || 'Spotify Track',
      author: author || '',
      transcript: cleanLyrics,
      chunks: [{ startTime: '00:00', endTime: '00:30', text: cleanLyrics }]
    };
  }

  throw new Error('خطأ: تعذر استخراج التفريغ الحرفي التلقائي، يرجى نسخ النص ولصقه يدوياً في صندوق المدخلات الذكية');
}

/**
 * Fast TikTok Audio Stream Isolation (Videos & Slides)
 */
export async function extractTikTokAudioStream(tiktokUrl: string, filePrefix: string): Promise<string | null> {
  const binPath = getYtDlpPath();
  const outPath = path.resolve('/tmp', `${filePrefix}.mp3`);

  // Follow redirect for short links (vt.tiktok.com, vm.tiktok.com)
  let targetUrl = tiktokUrl;
  try {
    const headRes = await fetch(tiktokUrl, {
      method: 'HEAD',
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Mobile/15E148 Safari/604.1'
      },
      signal: AbortSignal.timeout(4000)
    });
    if (headRes.url && headRes.url.includes('tiktok.com')) {
      targetUrl = headRes.url;
    }
  } catch {}

  return new Promise((resolve) => {
    execFile(
      binPath,
      [
        '-f',
        'ba/b',
        '-x',
        '--audio-format',
        'mp3',
        '--audio-quality',
        '5',
        '--max-filesize',
        '25M',
        '--no-playlist',
        '--no-warnings',
        '--user-agent',
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        '-o',
        outPath,
        '--',
        targetUrl
      ],
      { timeout: 35000 },
      (error) => {
        if (!error && fs.existsSync(outPath) && fs.statSync(outPath).size > 1000) {
          resolve(outPath);
        } else {
          if (error) {
            console.warn('[extractTikTokAudioStream notice]:', error.message);
          }
          resolve(null);
        }
      }
    );
  });
}

/**
 * Fetch TikTok audio transcription & literal speech
 */
export async function transcribeTikTok(
  tiktokUrl: string,
  preferredLang: string = 'ar'
): Promise<{ title: string; author: string; transcript: string; chunks: ChunkItem[] }> {
  let title = '';
  let author = '';

  try {
    const oembedRes = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(tiktokUrl)}`, {
      signal: AbortSignal.timeout(3000)
    });
    if (oembedRes.ok) {
      const data = await oembedRes.json();
      title = data.title || '';
      author = data.author_name || '';
    }
  } catch {}

  // 1. Fast Clean Audio Isolation from TikTok & Gemini Verbatim STT
  try {
    const audioPath = await extractTikTokAudioStream(tiktokUrl, `tiktok_${Date.now()}`);
    if (audioPath) {
      const sttResult = await transcribeAudioFileWithGemini(audioPath, preferredLang);
      if (sttResult && sttResult.transcript && sttResult.transcript.trim()) {
        return {
          title: title || 'TikTok Video',
          author: author || '',
          transcript: sttResult.transcript.trim(),
          chunks: sttResult.chunks
        };
      }
    }
  } catch (err) {
    console.warn('[TikTok audio STT notice]:', err);
  }

  throw new Error('خطأ: تعذر استخراج التفريغ الحرفي التلقائي، يرجى نسخ النص ولصقه يدوياً في صندوق المدخلات الذكية');
}

/**
 * Fast Instagram Audio Stream Isolation (Reels & Videos)
 */
export async function extractInstagramAudioStream(instagramUrl: string, filePrefix: string): Promise<string | null> {
  const binPath = getYtDlpPath();
  const outPath = path.resolve('/tmp', `${filePrefix}.mp3`);

  return new Promise((resolve) => {
    execFile(
      binPath,
      [
        '-f',
        'ba/b',
        '-x',
        '--audio-format',
        'mp3',
        '--audio-quality',
        '5',
        '--max-filesize',
        '25M',
        '--no-playlist',
        '--no-warnings',
        '--user-agent',
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        '-o',
        outPath,
        '--',
        instagramUrl
      ],
      { timeout: 35000 },
      (error) => {
        if (!error && fs.existsSync(outPath) && fs.statSync(outPath).size > 1000) {
          resolve(outPath);
        } else {
          if (error) {
            console.warn('[extractInstagramAudioStream notice]:', error.message);
          }
          resolve(null);
        }
      }
    );
  });
}

/**
 * Fetch Instagram audio transcription & literal speech
 */
export async function transcribeInstagram(
  instagramUrl: string,
  preferredLang: string = 'ar'
): Promise<{ title: string; author: string; transcript: string; chunks: ChunkItem[] }> {
  let title = '';
  let author = '';

  try {
    const oembedRes = await fetch(`https://api.instagram.com/oembed/?url=${encodeURIComponent(instagramUrl)}`, {
      signal: AbortSignal.timeout(3000)
    });
    if (oembedRes.ok) {
      const data = await oembedRes.json();
      title = data.title || '';
      author = data.author_name || '';
    }
  } catch {}

  // 1. Fast Clean Audio Isolation from Instagram & Gemini Verbatim STT
  try {
    const audioPath = await extractInstagramAudioStream(instagramUrl, `ig_${Date.now()}`);
    if (audioPath) {
      const sttResult = await transcribeAudioFileWithGemini(audioPath, preferredLang);
      if (sttResult && sttResult.transcript && sttResult.transcript.trim()) {
        return {
          title: title || 'Instagram Reel',
          author: author || '',
          transcript: sttResult.transcript.trim(),
          chunks: sttResult.chunks
        };
      }
    }
  } catch (err) {
    console.warn('[Instagram audio STT notice]:', err);
  }

  throw new Error('خطأ: تعذر استخراج التفريغ الحرفي التلقائي، يرجى نسخ النص ولصقه يدوياً في صندوق المدخلات الذكية');
}

/**
 * Fast Facebook Audio Stream Isolation (Videos, Reels, Watch, Shares)
 * Isolates and downloads ONLY the audio stream directly without pulling full video frames,
 * optimizing server speed and stability.
 */
export async function extractFacebookAudioStream(fbUrl: string, filePrefix: string): Promise<string | null> {
  const binPath = getYtDlpPath();
  const outPath = path.resolve('/tmp', `${filePrefix}.mp3`);

  // 1. Resolve redirect if short URL (e.g. fb.watch or facebook.com/share/...)
  let targetUrl = fbUrl;
  try {
    const headRes = await fetch(fbUrl, {
      method: 'HEAD',
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
      },
      signal: AbortSignal.timeout(4000)
    });
    if (headRes.url && (headRes.url.includes('facebook.com') || headRes.url.includes('fb.watch')) && !/\/(login|checkpoint|recover)|[?&]next=/i.test(headRes.url)) {
      targetUrl = headRes.url;
    }
  } catch {}

  const run = (urlToRun: string): Promise<string | null> => {
    return new Promise((resolve) => {
      execFile(
        binPath,
        [
          '-f',
          'ba/b', // strictly bestaudio/best to prevent heavy video download
          '-x',
          '--audio-format',
          'mp3',
          '--audio-quality',
          '5',
          '--max-filesize',
          '25M',
          '--no-playlist',
          '--no-warnings',
          '--user-agent',
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          '-o',
          outPath,
          '--',
          urlToRun
        ],
        { timeout: 35000 },
        (error) => {
          if (!error && fs.existsSync(outPath) && fs.statSync(outPath).size > 1000) {
            resolve(outPath);
          } else {
            if (error) {
              console.warn('[extractFacebookAudioStream notice]:', error.message);
            }
            resolve(null);
          }
        }
      );
    });
  };

  const res = await run(targetUrl);
  if (!res && targetUrl !== fbUrl) {
    return await run(fbUrl);
  }
  return res;
}

/**
 * Fetch Facebook audio transcription & literal speech
 */
export async function transcribeFacebook(
  fbUrl: string,
  preferredLang: string = 'ar'
): Promise<{ title: string; author: string; transcript: string; chunks: ChunkItem[] }> {
  let title = '';
  let author = '';

  try {
    const oembedRes = await fetch(`https://www.facebook.com/plugins/post/oembed.json/?url=${encodeURIComponent(fbUrl)}`, {
      signal: AbortSignal.timeout(3000)
    });
    if (oembedRes.ok) {
      const data = await oembedRes.json();
      title = data.title || '';
      author = data.author_name || '';
    }
  } catch {}

  // 1. Fast Clean Audio Isolation from Facebook & Gemini Verbatim STT
  try {
    const audioPath = await extractFacebookAudioStream(fbUrl, `fb_${Date.now()}`);
    if (audioPath) {
      const sttResult = await transcribeAudioFileWithGemini(audioPath, preferredLang);
      if (sttResult && sttResult.transcript && sttResult.transcript.trim()) {
        return {
          title: title || 'Facebook Video',
          author: author || '',
          transcript: sttResult.transcript.trim(),
          chunks: sttResult.chunks
        };
      }
    }
  } catch (err) {
    console.warn('[Facebook audio STT error]:', err);
  }

  throw new Error('خطأ: تعذر استخراج التفريغ الحرفي التلقائي، يرجى نسخ النص ولصقه يدوياً في صندوق المدخلات الذكية');
}

/**
 * Master multi-platform cloud transcription processor
 * Executes Dynamic Adaptive Stream Segmentation with 100% full text reconstruction for videos of any duration.
 */
export async function processUrlTranscription(
  url: string,
  preferredLang: string = 'ar'
): Promise<TranscribeEngineResult> {
  await ensureYtDlp();
  const cleanUrl = url.trim();
  const platform = detectPlatform(cleanUrl);

  if (platform === 'unknown') {
    throw new Error(
      'الرابط غير مدعوم. يرجى إدخال رابط صالح من إحدى المنصات المدعومة: (YouTube, TikTok, Instagram, Facebook, Spotify).'
    );
  }

  if (platform === 'youtube') {
    const videoId = extractYouTubeVideoId(cleanUrl);
    if (!videoId) {
      throw new Error('رابط يوتيوب غير صالح.');
    }
    const res = await transcribeYouTube(videoId, preferredLang);
    return {
      success: true,
      platform: 'youtube',
      title: res.title,
      author: res.author,
      transcript: res.transcript,
      chunks: res.chunks,
      durationMinutes: res.durationMinutes,
      totalChunksCount: res.chunks?.length || 1,
      isSubtitles: true,
      sourceUrl: cleanUrl,
      warning: res.warning,
    };
  }

  if (platform === 'spotify') {
    const res = await transcribeSpotify(cleanUrl, preferredLang);
    return {
      success: true,
      platform: 'spotify',
      title: res.title,
      author: res.author,
      transcript: res.transcript,
      chunks: res.chunks,
      totalChunksCount: res.chunks?.length || 1,
      isSubtitles: true,
      sourceUrl: cleanUrl,
    };
  }

  if (platform === 'tiktok') {
    const res = await transcribeTikTok(cleanUrl, preferredLang);
    return {
      success: true,
      platform: 'tiktok',
      title: res.title,
      author: res.author,
      transcript: res.transcript,
      chunks: res.chunks,
      totalChunksCount: res.chunks?.length || 1,
      isSubtitles: false,
      sourceUrl: cleanUrl,
    };
  }

  if (platform === 'instagram') {
    const res = await transcribeInstagram(cleanUrl, preferredLang);
    return {
      success: true,
      platform: 'instagram',
      title: res.title,
      author: res.author,
      transcript: res.transcript,
      chunks: res.chunks,
      totalChunksCount: res.chunks?.length || 1,
      isSubtitles: false,
      sourceUrl: cleanUrl,
    };
  }

  if (platform === 'facebook') {
    const res = await transcribeFacebook(cleanUrl, preferredLang);
    return {
      success: true,
      platform: 'facebook',
      title: res.title,
      author: res.author,
      transcript: res.transcript,
      chunks: res.chunks,
      totalChunksCount: res.chunks?.length || 1,
      isSubtitles: false,
      sourceUrl: cleanUrl,
    };
  }

  throw new Error('منصة غير مدعومة.');
}

/* ===================== v101: تفريغ يوتيوب سريع ومتوازٍ ===================== */
type SubRow = { text: string; offset: number; duration: number };
type YtCore = { title: string; author: string; transcript: string; chunks: ChunkItem[]; durationMinutes: number; items?: SubRow[]; approx?: boolean; warning?: string };
type FastHit = { items: SubRow[] } | { done: { title: string; author: string; transcript: string; chunks: ChunkItem[]; durationMinutes: number } };
const LIVE_ERR = 'خطأ: هذا بثّ مباشر لم ينتهِ بعد، انتظر انتهاءه ثم أعد المحاولة';
const GEM_PROMPT =
  'Transcribe all spoken words in this video accurately and completely, word-for-word, verbatim, in the original spoken language. Do NOT translate, summarize, rephrase or omit anything. Start EVERY paragraph (about every 20-30 seconds of speech) with its start time in the format [MM:SS] (use [H:MM:SS] after one hour), then the literal spoken words. No introduction, no comments, no markdown.';
const GEM_SYS = 'You are a verbatim speech-to-text engine. Output only timestamped paragraphs of the literal spoken words, with no summary, no translation, no additions.';

/** يفرّغ مقطعاً من الفيديو عبر Gemini (رابط يوتيوب) مع تحويل التوقيتات إلى زمن الفيديو الكامل */
async function geminiSegment(ai: any, videoId: string, from: number, to: number | null): Promise<SubRow[]> {
  const part: any = { fileData: { fileUri: `https://www.youtube.com/watch?v=${videoId}`, mimeType: 'video/mp4' } };
  if (to !== null) part.videoMetadata = { startOffset: `${from}s`, endOffset: `${to}s` };
  const req = { contents: [{ role: 'user', parts: [part, { text: GEM_PROMPT }] }], config: { systemInstruction: GEM_SYS, mediaResolution: 'MEDIA_RESOLUTION_LOW' as any } };
  let last = 'no response';
  for (const model of TEXT_MODEL_CHAIN.slice(0, 3)) {
    try {
      const resp: any = await ai.models.generateContent({ ...req, model, config: { ...((req as any).config || {}), abortSignal: AbortSignal.timeout(75000) } });
      const text = String(resp?.text || '').trim();
      if (!text) { last = 'رد فارغ'; continue; }
      const rows: { text: string; sec: number }[] = [];
      for (const b of text.split(/(?=\[\d{1,2}:\d{2}(?::\d{2})?\])/g)) {
        const m = b.match(/^\[(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\]\s*([\s\S]*)/);
        const t = m ? cleanSubtitleText(m[4] || '') : '';
        if (m && t) rows.push({ text: t, sec: (m[1] ? parseInt(m[1], 10) : 0) * 3600 + parseInt(m[2], 10) * 60 + parseInt(m[3], 10) });
      }
      if (!rows.length) return [{ text: cleanSubtitleText(text), offset: from * 1000, duration: 30000 }];
      const rel = from > 0 && rows[0].sec < from - 5; // التوقيت نسبي لبداية المقطع
      return rows.map((r) => ({ text: r.text, offset: (r.sec + (rel ? from : 0)) * 1000, duration: 30000 }));
    } catch (e: any) {
      last = String(e?.status || e?.message || e).slice(0, 50);
    }
  }
  diag['Gemini'] = last;
  throw new Error(last);
}

/** Gemini عبر الرابط: الفيديو الطويل يُقسَّم لمقاطع ~10 دقائق تُعالج 3 معاً، والمقطع الفاشل يُعاد وحده */
async function geminiYouTube(videoId: string, lengthSec: number): Promise<{ rows: SubRow[]; failed: string[] }> {
  const apiKey = getKey('gemini');
  if (!apiKey) return { rows: [], failed: [] };
  const ai = gatedAI(apiKey);
  const SEG = 600;
  const segs: [number, number | null][] =
    lengthSec > SEG * 1.3
      ? Array.from({ length: Math.ceil(lengthSec / SEG) }, (_, i) => [i * SEG, Math.min((i + 1) * SEG, lengthSec)] as [number, number])
      : [[0, null]];
  const res: SubRow[][] = new Array(segs.length).fill(null).map(() => []);
  const failed: string[] = [];
  let next = 0;
  const worker = async () => {
    while (true) {
      const i = next++;
      if (i >= segs.length) return;
      const [a, b] = segs[i];
      let ok = false;
      for (let attempt = 0; attempt < 2 && !ok; attempt++) {
        try { res[i] = await geminiSegment(ai, videoId, a, b); ok = true; } catch {}
      }
      if (!ok) { res[i] = []; failed.push(`${Math.floor(a / 60)}–${Math.ceil((b ?? lengthSec) / 60)}`); }
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, segs.length) }, worker));
  return { rows: res.flat(), failed };
}

async function transcribeYouTubeCore(
  videoId: string,
  preferredLang: string = 'ar',
  noGemini: boolean = false
): Promise<YtCore> {
  const t0 = Date.now();
  for (const k of Object.keys(diag)) { if (k !== 'yt-dlp') delete diag[k]; }
  let title = '';
  let author = '';
  let lengthSec = 0;
  let isLive = false;
  const infoP = getYtInfo(videoId).then((i) => {
    title = i.title; author = i.author; lengthSec = i.lengthSeconds; isLive = i.isLive;
    return i;
  });
  infoP.catch(() => {});
  const need = (r: SubRow[]) => { if (!r || !r.length) throw new Error('empty'); return { items: r } as FastHit; };
  const langs = Array.from(new Set([preferredLang, 'ar', 'en']));

  // المصادر السريعة كلها معاً: أول نتيجة صالحة تُعتمد (مع سجل [yt] لكل مصدر)
  const run = <T,>(name: string, p: Promise<T>): Promise<T> => {
    const t = Date.now();
    return p.then(
      (v) => { console.log(`[yt] ${name} ok ${Date.now() - t}ms`); return v; },
      (e: any) => { console.log(`[yt] ${name} fail ${Date.now() - t}ms ${String(e?.errors?.[0]?.message || e?.message || e).slice(0, 60)}`); throw e; }
    );
  };
  const sources: Promise<FastHit>[] = [
    run('innertube', infoP.then(async (i) => need(await captionsFromInfo(i, preferredLang)))),
    run('watch-page', fetchViaWatchPage(videoId, preferredLang).then(need)),
    run('timedtext', fetchViaTimedText(videoId, preferredLang).then(need)),
    run('api', fetchViaApi(videoId, preferredLang).then(need)),
    run('npm', Promise.any(langs.map((l) => withTimeout(YoutubeTranscript.fetchTranscript(videoId, { lang: l }) as Promise<any[]>, 10000))).then((r) => need(r as SubRow[]))),
    run('transcript.ai', fetchYouTubeTranscriptAi(videoId, preferredLang).then((r) => {
      if (!r || !r.transcript.trim()) throw new Error('empty');
      return { done: r } as FastHit;
    })),
    run('piped/invidious', fetchAltSubtitlePayload(videoId, preferredLang).then((p) => need(p ? parseSubtitlePayload(p) : [])))
  ];
  const hit = await Promise.any(sources).catch(() => null);
  if (hit && 'done' in hit) return hit.done;

  let rawItems: SubRow[] = hit && 'items' in hit ? hit.items : [];
  if (!rawItems.length) {
    await infoP.catch(() => null);
    if (isLive) throw new Error(LIVE_ERR);
    console.log('[yt] المصادر السريعة فشلت → yt-dlp');
    // yt-dlp: مرة واحدة فقط (بلا تحديث ولا إعادة)
    try {
      const d = await runYtDlpJson(`https://www.youtube.com/watch?v=${videoId}`, 25000);
      if (d) {
        title = title || d.title || '';
        author = author || d.uploader || '';
        if (d.is_live) throw new Error(LIVE_ERR);
        if (!lengthSec && d.duration) lengthSec = Math.round(d.duration);
        const map: Record<string, any[]> = { ...(d.automatic_captions || {}), ...(d.subtitles || {}) };
        const keys = Object.keys(map).filter((k) => !k.endsWith('-live_chat'));
        const code = keys.find((k) => k === preferredLang) || keys.find((k) => k.startsWith(preferredLang)) || keys.find((k) => k.startsWith('ar')) || keys.find((k) => k.startsWith('en')) || keys[0];
        const fmts = (code && map[code]) || [];
        const pick = ['json3', 'srv3', 'vtt'].map((e) => fmts.find((f: any) => f.ext === e)).find(Boolean) || fmts[0];
        if (pick?.url) {
          const sr = await fetch(pick.url, { signal: AbortSignal.timeout(20000) });
          if (sr.ok) rawItems = parseSubtitlePayload(await sr.text());
        }
      }
    } catch (e: any) {
      if (String(e?.message || '').startsWith('خطأ:')) throw e;
    }
  }

  if (!title) {
    try {
      const m = await fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${videoId}`, { signal: AbortSignal.timeout(2500) });
      if (m.ok) { const j = await m.json(); title = j.title || ''; author = author || j.author_name || ''; }
    } catch {}
  } else {
    await Promise.race([infoP.catch(() => null), new Promise((r) => setTimeout(r, 1200))]);
  }

  if (rawItems.length) {
    const { transcript, chunks, durationMinutes } = processChunkedTimeline(rawItems, 30);
    if (transcript.trim()) return { title: title || 'YouTube Video', author, transcript: transcript.trim(), chunks, durationMinutes, items: rawItems, approx: false };
  }

  // لا ترجمة جاهزة: إن لم يُسمح بـGemini نُبلغ المستدعي بتقدير الطلبات ليسأل المستخدم
  if (noGemini && getKey('gemini')) {
    throw Object.assign(new Error('NEEDS_GEMINI'), { needsGemini: true, calls: lengthSec > 780 ? Math.ceil(lengthSec / 600) : 1 });
  }
  // لا ترجمة جاهزة: تفريغ الصوت عبر Gemini (مقاطع متوازية للطويل)
  console.log(`[yt] لا ترجمة جاهزة → Gemini (مدة ${lengthSec}ث)`);
  try {
    const { rows: g, failed } = await geminiYouTube(videoId, lengthSec);
    if (g.length) {
      const { transcript, chunks, durationMinutes } = processChunkedTimeline(g, 30);
      if (transcript.trim()) return { title: title || 'YouTube Video', author, transcript: transcript.trim(), chunks, durationMinutes, items: g, approx: true, warning: failed.length ? 'تعذّر تفريغ الدقائق: ' + failed.join('، ') + ' (النص ناقص هناك)' : undefined };
    }
  } catch (e) {
    console.warn('Gemini YouTube notice:', e);
  }

  // آخر حل: تحميل الصوت (للمقاطع القصيرة فقط، الحد 15MB)
  if (!lengthSec || lengthSec <= 900) {
    try {
      const audioPath = await extractAudioFileWithYtDlp(`https://www.youtube.com/watch?v=${videoId}`, `yt_${videoId}_${Date.now()}`);
      if (audioPath) {
        const s = await transcribeAudioFileWithGemini(audioPath, preferredLang);
        if (s && s.transcript.trim()) {
          return { title: title || 'YouTube Video', author, transcript: s.transcript.trim(), chunks: s.chunks, durationMinutes: Math.max(1, Math.ceil(s.chunks.length * 0.5)) };
        }
      }
    } catch {}
  }
  throw new Error('خطأ: تعذر استخراج التفريغ الحرفي التلقائي، يرجى نسخ النص ولصقه يدوياً في صندوق المدخلات الذكية' + (formatDiag() ? ' [' + formatDiag() + ']' : ''));
}

export async function transcribeYouTube(
  videoId: string,
  preferredLang: string = 'ar',
  opts?: { noGemini?: boolean }
): Promise<YtCore> {
  const t0 = Date.now();
  try {
    const r = await transcribeYouTubeCore(videoId, preferredLang, !!opts?.noGemini);
    console.log(`[yt] تم ms=${Date.now() - t0} chars=${r.transcript.length}`);
    return r;
  } catch (e: any) {
    console.log(`[yt] فشل ms=${Date.now() - t0} ${String(e?.message || e).slice(0, 80)}`);
    throw e;
  }
}
