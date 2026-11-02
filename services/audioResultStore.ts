/**
 * Audio Result Store Service
 * Persists and restores generated voice results using IndexedDB (HFD_Audio_DB)
 */

import { GeneratedVoiceResult } from './androidVoiceEngine';
import { makeUrl } from './blobUrls';

interface StoredAudioData {
  audioBlob: Blob;
  mp3Blob?: Blob;
  duration: number;
  waveformPoints: number[];
  srtContent: string;
  srtSynthetic?: boolean;
  txtContent: string;
  detectedDialect?: string;
  chunkCount?: number;
  savedAt: number;
}

const DB_NAME = 'HFD_Audio_DB';
const STORE_NAME = 'results';
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      request.onupgradeneeded = (event: any) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
    } catch (err) {
      reject(err);
    }
  });
}

export async function saveAudioResult(result: GeneratedVoiceResult): Promise<void> {
  try {
    if (!result || !result.audioBlobUrl) return;

    // Fetch wav blob
    const wavRes = await fetch(result.audioBlobUrl);
    const wavBlob = await wavRes.blob();

    // Check size limit (80MB)
    if (wavBlob.size > 80 * 1024 * 1024) {
      console.warn('Audio result too large to store in IndexedDB (>80MB)');
      return;
    }

    let mp3Blob: Blob | undefined;
    if (result.mp3BlobUrl && result.mp3BlobUrl !== result.audioBlobUrl) {
      try {
        const mp3Res = await fetch(result.mp3BlobUrl);
        mp3Blob = await mp3Res.blob();
      } catch {}
    }

    const dataToStore: StoredAudioData = {
      audioBlob: wavBlob,
      mp3Blob: mp3Blob || wavBlob,
      duration: result.duration,
      waveformPoints: result.waveformPoints,
      srtContent: result.srtContent,
      srtSynthetic: result.srtSynthetic,
      txtContent: result.txtContent,
      detectedDialect: result.detectedDialect,
      chunkCount: result.chunkCount,
      savedAt: Date.now()
    };

    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const req = store.put(dataToStore, 'last');
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch (err) {
    console.warn('Failed to save audio result to IndexedDB:', err);
  }
}

export async function loadAudioResult(): Promise<GeneratedVoiceResult | null> {
  try {
    const db = await openDB();
    const data: StoredAudioData | undefined = await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const req = store.get('last');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();

    if (!data || !data.audioBlob) return null;

    const audioBlobUrl = makeUrl(data.audioBlob);
    const mp3BlobUrl = data.mp3Blob ? makeUrl(data.mp3Blob) : audioBlobUrl;

    return {
      audioBlobUrl,
      mp3BlobUrl,
      duration: data.duration,
      waveformPoints: data.waveformPoints,
      srtContent: data.srtContent,
      srtSynthetic: data.srtSynthetic,
      txtContent: data.txtContent,
      detectedDialect: data.detectedDialect,
      chunkCount: data.chunkCount
    };
  } catch (err) {
    console.warn('Failed to load audio result from IndexedDB:', err);
    return null;
  }
}

export async function clearAudioResult(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const req = store.delete('last');
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch (err) {
    console.warn('Failed to clear audio result from IndexedDB:', err);
  }
}
