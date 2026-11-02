/**
 * AudioMergerService: Professional Audio Mixing & Merging Engine
 * Uses Web Audio API OfflineAudioContext to seamlessly mix the primary voice track
 * with background music, acoustic reverb, and sound effects into a single mastered WAV file.
 */

import { audioBufferToWavBlob } from './autoMixerService';
import { makeUrl } from './blobUrls';

export interface AudioMergeOptions {
  voiceAudioUrl: string;
  musicAudioUrl?: string;
  musicVolume?: number; // 0 to 1 (default 0.25)
  musicLoop?: boolean;
  duckingVoice?: boolean; // automatically dip music volume slightly when voice speaks
  fadeInSeconds?: number;
  fadeOutSeconds?: number;
}

class AudioMergerService {
  /**
   * Helper to decode an audio URL into an AudioBuffer using a temporary context
   */
  async decodeAudio(url: string): Promise<AudioBuffer> {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Audio fetch failed: ' + res.status);
    const buf = await res.arrayBuffer();
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new Ctx();
    try { return await ctx.decodeAudioData(buf); }
    finally { ctx.close().catch(() => {}); }
  }

  /**
   * Mixes the voice track with a background music/sfx track into a single WAV Blob URL.
   */
  async mergeVoiceWithBackgroundTrack(options: AudioMergeOptions): Promise<string> {
    const {
      voiceAudioUrl,
      musicAudioUrl,
      musicVolume = 0.22,
      musicLoop = true,
      duckingVoice = true,
      fadeInSeconds = 1.0,
      fadeOutSeconds = 2.0
    } = options;

    // Decode voice buffer
    const voiceBuffer = await this.decodeAudio(voiceAudioUrl);

    // If no music URL provided, return voice directly
    if (!musicAudioUrl) {
      return voiceAudioUrl;
    }

    // Decode music buffer
    let musicBuffer: AudioBuffer;
    try { musicBuffer = await this.decodeAudio(musicAudioUrl); }
    catch (e) { console.warn('Music decode failed, using voice only:', e); return voiceAudioUrl; }

    // Output length matches voice duration plus a subtle 1-second natural release tail
    const sampleRate = voiceBuffer.sampleRate;
    const totalDuration = (voiceBuffer.length / sampleRate) + 1.2;
    const totalFrames = Math.floor(sampleRate * totalDuration);

    const offlineCtx = new OfflineAudioContext(
      2, // stereo output
      totalFrames,
      sampleRate
    );

    // 1. Voice Source Node
    const voiceSource = offlineCtx.createBufferSource();
    voiceSource.buffer = voiceBuffer;

    const voiceGain = offlineCtx.createGain();
    voiceGain.gain.value = 1.0; // Voice remains 100% prominent
    voiceSource.connect(voiceGain);
    voiceGain.connect(offlineCtx.destination);

    // 2. Music Source Node
    const musicSource = offlineCtx.createBufferSource();
    musicSource.buffer = musicBuffer;
    musicSource.loop = musicLoop;

    const musicGain = offlineCtx.createGain();
    
    // Apply gentle fade-in and fade-out to background music
    const now = 0;
    const targetVolume = Math.max(0.01, Math.min(1.0, musicVolume));
    
    musicGain.gain.setValueAtTime(0.001, now);
    musicGain.gain.linearRampToValueAtTime(targetVolume, now + fadeInSeconds);

    // Ducking: if voice is active, keep background subtle
    if (duckingVoice) {
      // خفض حقيقي: الموسيقى أخفض أثناء الصوت، ثم تعلو بعده وتتلاشى في الذيل
      const voiceEnd = voiceBuffer.length / sampleRate;
      const duckVolume = targetVolume * 0.55;
      musicGain.gain.cancelScheduledValues(now + fadeInSeconds);
      musicGain.gain.setValueAtTime(duckVolume, now + fadeInSeconds);
      musicGain.gain.setValueAtTime(duckVolume, Math.max(now + fadeInSeconds, voiceEnd - 0.2));
      musicGain.gain.linearRampToValueAtTime(targetVolume, voiceEnd);
      musicGain.gain.linearRampToValueAtTime(0.001, totalDuration);
    } else {
      musicGain.gain.setValueAtTime(targetVolume, totalDuration - fadeOutSeconds);
      musicGain.gain.linearRampToValueAtTime(0.001, totalDuration);
    }

    musicSource.connect(musicGain);
    musicGain.connect(offlineCtx.destination);

    // Start playback
    voiceSource.start(0);
    musicSource.start(0);

    // Render multi-track mixdown
    const renderedBuffer = await offlineCtx.startRendering();
    const wavBlob = audioBufferToWavBlob(renderedBuffer);

    return makeUrl(wavBlob);
  }
}

export const audioMergerService = new AudioMergerService();
