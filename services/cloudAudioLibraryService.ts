/**
 * Cloud Audio Library Service
 * Synthesizes high-fidelity offline ambient soundscapes and musical pads
 * with peak normalization (0.5) and smooth envelope shaping.
 */

import { getRecipe, synthRecipe, MusicRecipeId } from './musicRecipes';
import { isNatureId, synthNature, NatureId } from './natureSounds';
import { buildCustomBuffer } from './customMusic';

export type CloudMusicType = 'documentary' | 'promo' | 'story' | 'sacred' | 'custom' | MusicRecipeId | NatureId;

export class CloudAudioLibraryService {
  private audioCache = new Map<string, AudioBuffer>();

  /**
   * Fetches or synthesizes an audio buffer for cloud music preview or background mixing
   */
  async fetchCloudAudioBuffer(
    type: CloudMusicType,
    targetDuration: number,
    sampleRate: number = 24000
  ): Promise<AudioBuffer> {
    if (type === 'custom') return buildCustomBuffer(targetDuration, sampleRate);
    const cacheKey = `${type}_${targetDuration}_${sampleRate}`;
    if (this.audioCache.has(cacheKey)) {
      return this.audioCache.get(cacheKey)!;
    }

    const buffer = this.synthesizeAtmosphericPads(type, targetDuration, sampleRate);
    this.audioCache.set(cacheKey, buffer);
    return buffer;
  }

  /**
   * Generative algorithmic synthesis matching studio aesthetics with peak normalization (0.5)
   */
  private synthesizeAtmosphericPads(
    type: CloudMusicType,
    durationSeconds: number,
    sampleRate: number
  ): AudioBuffer {
    const AudioCtxClass = (window as any).AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioCtxClass();
    const numSamples = Math.floor(sampleRate * durationSeconds);
    const buffer = ctx.createBuffer(2, numSamples, sampleRate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    if (type === 'story') {
      // Am - F - C - G chord progression, each chord 4 seconds
      const chords = [
        [110.0, 130.81, 164.81], // Am (A2, C3, E3)
        [87.31, 130.81, 220.0],  // F (F2, C3, A3)
        [130.81, 164.81, 196.0], // C (C3, E3, G3)
        [98.0, 123.47, 146.83]   // G (G2, B2, D3)
      ];

      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const chordIdx = Math.floor(t / 4) % chords.length;
        const freqs = chords[chordIdx];
        let sum = 0;

        freqs.forEach(f => {
          [-0.3, 0, 0.3].forEach(detune => {
            const actualF = f + detune;
            sum += Math.sin(2 * Math.PI * actualF * t) * 0.03;
            sum += Math.sin(2 * Math.PI * (actualF * 2) * t) * 0.012;
            sum += Math.sin(2 * Math.PI * (actualF * 3) * t) * 0.006;
          });
          sum += Math.sin(2 * Math.PI * (f * 0.5) * t) * 0.02;
        });

        const fadeIn = Math.min(1, t / 1.5);
        const fadeOut = Math.min(1, (durationSeconds - t) / 2.0);
        const env = fadeIn * fadeOut;

        left[i] = sum * env;
        right[i] = sum * env * 0.95;
      }
    } else if (type === 'promo') {
      const root = 130.81;
      const am7Intervals = [1, 1.25, 1.5, 1.875];
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const beatTime = t % 0.6;
        const halfBeatTime = t % 0.3;

        const pulseEnv = Math.exp(-beatTime * 6.0);
        const pulse = Math.sin(2 * Math.PI * 60 * t) * pulseEnv * 0.12 + (beatTime < 0.03 ? (Math.random() * 2 - 1) * 0.1 : 0);

        const pluckEnv = Math.exp(-(halfBeatTime / 0.3) * 8.0);
        let arp = 0;
        const noteIndex = Math.floor((t % 1.2) / 0.3) % am7Intervals.length;
        const arpFreq = root * am7Intervals[noteIndex] * 2;
        arp += Math.sin(2 * Math.PI * arpFreq * t) * pluckEnv * 0.08;

        let pad = 0;
        am7Intervals.forEach(int => {
          pad += Math.sin(2 * Math.PI * root * int * t) * 0.02;
        });

        const fadeIn = Math.min(1, t / 1.5);
        const fadeOut = Math.min(1, (durationSeconds - t) / 2.0);
        const env = fadeIn * fadeOut;

        const val = (pulse + arp + pad) * env;
        left[i] = val;
        right[i] = val * 0.9;
      }
    } else if (type === 'documentary') {
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const isGmaj7 = Math.floor(t / 8) % 2 === 1;
        const freqs = isGmaj7 ? [98.0, 123.47, 146.83, 185.0] : [146.83, 185.0, 220.0, 277.18];
        let sum = 0;

        freqs.forEach((f, idx) => {
          const lfo = Math.sin(t * (0.2 + idx * 0.05)) * 0.3;
          sum += Math.sin(2 * Math.PI * f * t + lfo) * 0.035;
        });

        const bellPhase = t % 6.0;
        if (bellPhase < 0.8) {
          const bellEnv = Math.exp(-bellPhase * 4.0);
          sum += Math.sin(2 * Math.PI * 1760 * t) * bellEnv * 0.04;
        }

        const fadeIn = Math.min(1, t / 1.5);
        const fadeOut = Math.min(1, (durationSeconds - t) / 2.0);
        const env = fadeIn * fadeOut;

        left[i] = sum * env;
        right[i] = sum * env * 0.95;
      }
    } else if (type === 'sacred') {
      const rootD2 = 73.42;
      const fifthA2 = 110.0;

      const chordD = [146.83, 220.0, 293.66, 369.99]; // D3, A3, D4, F#4
      const chordBm = [123.47, 185.0, 246.94, 293.66]; // B2, F#3, B3, D4

      const pentatonicOctave5 = [587.33, 659.25, 739.99, 880.0, 987.77];

      let filterL = 0;
      let filterR = 0;

      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;

        // Bottom layer: D2 & A2 pure sine, amplitude 0.06 & 0.04
        const bottom = Math.sin(2 * Math.PI * rootD2 * t) * 0.06 + Math.sin(2 * Math.PI * fifthA2 * t) * 0.04;

        // Pad chords alternating every 10s with 3s crossfade
        const segment = Math.floor(t / 10.0);
        const localT = t % 10.0;
        const activeChord1 = segment % 2 === 0 ? chordD : chordBm;
        const activeChord2 = segment % 2 === 0 ? chordBm : chordD;

        const baseWeight = 1.0 / 4;
        let chordVal1 = 0;
        activeChord1.forEach(f => {
          chordVal1 += (Math.sin(2 * Math.PI * f * t) + Math.sin(2 * Math.PI * (f * 2) * t) * 0.25) * baseWeight;
        });

        let chordVal2 = 0;
        activeChord2.forEach(f => {
          chordVal2 += (Math.sin(2 * Math.PI * f * t) + Math.sin(2 * Math.PI * (f * 2) * t) * 0.25) * baseWeight;
        });

        let chordSignal = chordVal1;
        if (localT >= 7.0) {
          const u = (localT - 7.0) / 3.0; // 0 to 1
          const smoothU = u * u * (3 - 2 * u); // smoothstep
          chordSignal = chordVal1 * (1 - smoothU) + chordVal2 * smoothU;
        } else if (localT < 3.0 && segment > 0) {
          const prevSegmentChord = (segment - 1) % 2 === 0 ? chordD : chordBm;
          let prevChordVal = 0;
          prevSegmentChord.forEach(f => {
            prevChordVal += (Math.sin(2 * Math.PI * f * t) + Math.sin(2 * Math.PI * (f * 2) * t) * 0.25) * baseWeight;
          });
          const u = localT / 3.0;
          const smoothU = u * u * (3 - 2 * u);
          chordSignal = prevChordVal * (1 - smoothU) + chordVal1 * smoothU;
        }
        chordSignal *= 0.10;

        // Touch every 7 seconds: soft bell tone from pentatonic scale (orderly)
        const bellInterval = 7.0;
        const bellTrigger = t % bellInterval;
        let bellVal = 0;
        if (bellTrigger < 2.5) {
          const bellIndex = Math.floor(t / bellInterval) % pentatonicOctave5.length;
          const bellFreq = pentatonicOctave5[bellIndex];
          bellVal = Math.sin(2 * Math.PI * bellFreq * t) * Math.exp(-bellTrigger * 2.5) * 0.05;
        }

        // Slow amplitude modulation (LFO frequency 0.07Hz, depth 12%)
        const lfo = 1.0 - 0.12 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.07 * t));

        // Attack 3 seconds and slow release
        const attackEnv = Math.min(1.0, t / 3.0);
        const releaseEnv = Math.min(1.0, (durationSeconds - t) / 2.0);
        const globalEnv = attackEnv * releaseEnv * lfo;

        const rawSample = (bottom + chordSignal + bellVal) * globalEnv;

        // Simple low-pass filter (y += 0.25 * (x - y))
        filterL += 0.25 * (rawSample - filterL);
        filterR += 0.25 * (rawSample - filterR);

        left[i] = filterL;
        right[i] = filterR;
      }
    } else if (isNatureId(type)) {
      synthNature(type, left, right, sampleRate, durationSeconds);
    } else if (getRecipe(type)) {
      synthRecipe(getRecipe(type)!, left, right, sampleRate, durationSeconds);
    } else {
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const val = Math.sin(2 * Math.PI * 110 * t) * 0.03 * Math.min(1, t / 1.5) * Math.min(1, (durationSeconds - t) / 2.0);
        left[i] = val;
        right[i] = val;
      }
    }

    // Peak Normalization to 0.5
    let maxPeak = 0;
    for (let i = 0; i < numSamples; i++) {
      const absL = Math.abs(left[i]);
      const absR = Math.abs(right[i]);
      if (absL > maxPeak) maxPeak = absL;
      if (absR > maxPeak) maxPeak = absR;
    }

    if (maxPeak > 0.001) {
      const scale = 0.5 / maxPeak;
      for (let i = 0; i < numSamples; i++) {
        left[i] *= scale;
        right[i] *= scale;
      }
    }

    ctx.close();
    return buffer;
  }
}

export const cloudAudioLibrary = new CloudAudioLibraryService();
