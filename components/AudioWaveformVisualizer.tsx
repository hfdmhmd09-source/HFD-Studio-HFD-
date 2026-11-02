import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  Activity, 
  BarChart2, 
  Disc, 
  Sliders, 
  Maximize2, 
  Minimize2, 
  Volume2, 
  VolumeX, 
  Sparkles,
  Zap,
  Gauge
} from 'lucide-react';

export type VisualizerMode = 'bars' | 'wave' | 'mirror' | 'radial';
export type VisualizerTheme = 'gold' | 'cyan' | 'crimson' | 'emerald';

interface AudioWaveformVisualizerProps {
  audioElement: HTMLAudioElement | null;
  isPlaying: boolean;
  currentTime?: number;
  duration?: number;
  onSeek?: (time: number) => void;
  language?: 'ar' | 'fr';
  className?: string;
}

// Global WeakMap to prevent multiple MediaElementSourceNode creation on the same HTMLAudioElement
const audioSourceMap = new WeakMap<
  HTMLAudioElement, 
  { ctx: AudioContext; analyser: AnalyserNode; source: MediaElementAudioSourceNode }
>();

export const AudioWaveformVisualizer: React.FC<AudioWaveformVisualizerProps> = ({
  audioElement,
  isPlaying,
  currentTime = 0,
  duration = 0,
  onSeek,
  language = 'fr',
  className = ''
}) => {
  const isAr = language === 'ar';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // User Interactive Settings
  const [mode, setMode] = useState<VisualizerMode>('bars');
  const [theme, setTheme] = useState<VisualizerTheme>('gold');
  const [sensitivity, setSensitivity] = useState<number>(1.2);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Live Audio Telemetry
  const [rmsLevel, setRmsLevel] = useState<number>(0);
  const [peakDb, setPeakDb] = useState<number>(-60);
  const [bandEnergy, setBandEnergy] = useState<{ low: number; mid: number; high: number }>({
    low: 0,
    mid: 0,
    high: 0
  });

  // Physics for peak hold indicators
  const peaksRef = useRef<number[]>([]);
  const peakDecayRef = useRef<number[]>([]);

  // Setup Web Audio API Analyser safely
  const getOrCreateAnalyser = useCallback((): { analyser: AnalyserNode | null; ctx: AudioContext | null } => {
    if (!audioElement) return { analyser: null, ctx: null };

    try {
      if (audioSourceMap.has(audioElement)) {
        const cached = audioSourceMap.get(audioElement)!;
        if (cached.ctx.state === 'suspended' && isPlaying) {
          cached.ctx.resume();
        }
        return { analyser: cached.analyser, ctx: cached.ctx };
      }

      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtxClass) return { analyser: null, ctx: null };

      const ctx = new AudioCtxClass();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256; // 128 frequency bins
      analyser.smoothingTimeConstant = 0.82;
      analyser.minDecibels = -90;
      analyser.maxDecibels = -10;

      const source = ctx.createMediaElementSource(audioElement);
      source.connect(analyser);
      analyser.connect(ctx.destination);

      audioSourceMap.set(audioElement, { ctx, analyser, source });

      if (ctx.state === 'suspended' && isPlaying) {
        ctx.resume();
      }

      return { analyser, ctx };
    } catch (err) {
      console.warn('Web Audio API Analyser connection warning:', err);
      return { analyser: null, ctx: null };
    }
  }, [audioElement, isPlaying]);

  // Color Palettes
  const getThemeColors = useCallback((t: VisualizerTheme) => {
    switch (t) {
      case 'cyan':
        return {
          primary: '#06b6d4',
          secondary: '#3b82f6',
          accent: '#67e8f9',
          glow: 'rgba(6, 182, 212, 0.4)',
          bgGradientStart: 'rgba(6, 182, 212, 0.15)',
          cap: '#ffffff'
        };
      case 'crimson':
        return {
          primary: '#f43f5e',
          secondary: '#e11d48',
          accent: '#fda4af',
          glow: 'rgba(244, 63, 94, 0.4)',
          bgGradientStart: 'rgba(244, 63, 94, 0.15)',
          cap: '#ffffff'
        };
      case 'emerald':
        return {
          primary: '#10b981',
          secondary: '#059669',
          accent: '#6ee7b7',
          glow: 'rgba(16, 185, 129, 0.4)',
          bgGradientStart: 'rgba(16, 185, 129, 0.15)',
          cap: '#ffffff'
        };
      case 'gold':
      default:
        return {
          primary: '#f59e0b',
          secondary: '#d97706',
          accent: '#fbbf24',
          glow: 'rgba(245, 158, 11, 0.4)',
          bgGradientStart: 'rgba(245, 158, 11, 0.15)',
          cap: '#fffbeb'
        };
    }
  }, []);

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { analyser, ctx: audioCtx } = getOrCreateAnalyser();

    // Ensure AudioContext is active on play
    if (audioCtx && audioCtx.state === 'suspended' && isPlaying) {
      audioCtx.resume();
    }

    const bufferLength = analyser ? analyser.frequencyBinCount : 64;
    const freqData = new Uint8Array(bufferLength);
    const timeData = new Uint8Array(bufferLength);

    // Initialize peaks array if needed
    const barCount = 48;
    if (peaksRef.current.length !== barCount) {
      peaksRef.current = new Array(barCount).fill(0);
      peakDecayRef.current = new Array(barCount).fill(0);
    }

    let telemetryCounter = 0;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;

      // Clear Canvas with subtle high-tech vignette
      ctx.clearRect(0, 0, width, height);

      // Dark background with subtle grid
      ctx.fillStyle = 'rgba(10, 10, 12, 0.95)';
      ctx.fillRect(0, 0, width, height);

      // Subtle horizontal gridlines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      const gridSteps = 4;
      for (let i = 1; i < gridSteps; i++) {
        const y = (height / gridSteps) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Fetch audio data or generate fallback if not connected
      let hasRealAudio = false;
      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);
        hasRealAudio = freqData.some(val => val > 0);
      }

      // If playing but no real frequency data yet, generate realistic synthetic pulse
      if (isPlaying && !hasRealAudio) {
        const t = performance.now() / 1000;
        for (let i = 0; i < bufferLength; i++) {
          const harmonic = Math.sin(t * 3.5 + i * 0.15) * 0.5 + 0.5;
          const bass = Math.sin(t * 1.8) * 0.4 + 0.6;
          freqData[i] = Math.min(255, Math.floor((harmonic * 120 + bass * 80) * (1 - i / bufferLength * 0.6)));
          timeData[i] = Math.floor(128 + Math.sin(t * 8 + i * 0.2) * 50);
        }
      } else if (!isPlaying) {
        // Idle baseline state
        freqData.fill(0);
        timeData.fill(128);
      }

      const colors = getThemeColors(theme);

      // Calculate telemetry periodically (every 4 frames for performance)
      telemetryCounter++;
      if (telemetryCounter % 4 === 0) {
        let sum = 0;
        let peak = 0;
        let lowSum = 0;
        let midSum = 0;
        let highSum = 0;

        const lowBound = Math.floor(bufferLength * 0.15);
        const midBound = Math.floor(bufferLength * 0.5);

        for (let i = 0; i < bufferLength; i++) {
          const val = freqData[i];
          sum += val * val;
          if (val > peak) peak = val;

          if (i < lowBound) lowSum += val;
          else if (i < midBound) midSum += val;
          else highSum += val;
        }

        const rms = Math.sqrt(sum / bufferLength) / 255;
        const normalizedPeak = peak / 255;
        const db = normalizedPeak > 0 ? 20 * Math.log10(normalizedPeak) : -60;

        setRmsLevel(rms);
        setPeakDb(Math.max(-60, Math.round(db)));
        setBandEnergy({
          low: Math.min(100, Math.round((lowSum / (lowBound || 1) / 255) * 100)),
          mid: Math.min(100, Math.round((midSum / ((midBound - lowBound) || 1) / 255) * 100)),
          high: Math.min(100, Math.round((highSum / ((bufferLength - midBound) || 1) / 255) * 100))
        });
      }

      // --- RENDERING MODES ---

      if (mode === 'bars') {
        // Frequency Spectrum Bars
        const padding = 2;
        const totalBarWidth = width / barCount;
        const barWidth = Math.max(2, totalBarWidth - padding);

        for (let i = 0; i < barCount; i++) {
          // Logarithmic bin sampling
          const binIndex = Math.min(
            bufferLength - 1,
            Math.floor(Math.pow(i / barCount, 1.4) * bufferLength)
          );
          const rawVal = freqData[binIndex] || 0;
          const scaledVal = Math.min(height - 12, (rawVal / 255) * height * sensitivity);
          const finalHeight = isPlaying ? Math.max(4, scaledVal) : 4;

          const x = i * totalBarWidth + padding / 2;
          const y = height - finalHeight;

          // Physics for floating peak hold caps
          if (finalHeight >= peaksRef.current[i]) {
            peaksRef.current[i] = finalHeight;
            peakDecayRef.current[i] = 0;
          } else {
            peakDecayRef.current[i] += 0.25;
            peaksRef.current[i] = Math.max(0, peaksRef.current[i] - peakDecayRef.current[i]);
          }

          // Gradient for bar
          const gradient = ctx.createLinearGradient(0, height, 0, y);
          gradient.addColorStop(0, colors.secondary);
          gradient.addColorStop(0.65, colors.primary);
          gradient.addColorStop(1, colors.accent);

          ctx.fillStyle = gradient;
          ctx.shadowBlur = isPlaying ? 10 : 0;
          ctx.shadowColor = colors.glow;

          // Draw rounded top bar
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(x, y, barWidth, finalHeight, [4, 4, 0, 0]);
          } else {
            ctx.rect(x, y, barWidth, finalHeight);
          }
          ctx.fill();

          // Draw Peak Hold Cap
          if (isPlaying && peaksRef.current[i] > 6) {
            const peakY = Math.max(2, height - peaksRef.current[i] - 2);
            ctx.fillStyle = colors.cap;
            ctx.shadowBlur = 6;
            ctx.shadowColor = '#ffffff';
            ctx.fillRect(x, peakY, barWidth, 2);
          }
        }
      } else if (mode === 'wave') {
        // Oscilloscope Smooth Waveform
        ctx.beginPath();
        const sliceWidth = width / (bufferLength - 1);
        let x = 0;

        ctx.shadowBlur = isPlaying ? 15 : 0;
        ctx.shadowColor = colors.glow;
        ctx.lineWidth = 3;
        ctx.strokeStyle = colors.accent;

        for (let i = 0; i < bufferLength; i++) {
          const v = (timeData[i] / 128.0) - 1.0;
          const y = (height / 2) + v * (height / 2.2) * sensitivity;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            const prevX = (i - 1) * sliceWidth;
            const prevV = (timeData[i - 1] / 128.0) - 1.0;
            const prevY = (height / 2) + prevV * (height / 2.2) * sensitivity;
            const xc = (prevX + x) / 2;
            const yc = (prevY + y) / 2;
            ctx.quadraticCurveTo(prevX, prevY, xc, yc);
          }
          x += sliceWidth;
        }
        ctx.stroke();

        // Ambient Fill Under Wave
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        const areaGradient = ctx.createLinearGradient(0, height / 2, 0, height);
        areaGradient.addColorStop(0, colors.bgGradientStart);
        areaGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = areaGradient;
        ctx.fill();

        // Center zero-line glow
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (mode === 'mirror') {
        // Symmetric Stereo Mastering Waveform
        const centerY = height / 2;
        const totalBarWidth = width / barCount;
        const barWidth = Math.max(2, totalBarWidth - 2);

        for (let i = 0; i < barCount; i++) {
          const binIndex = Math.min(
            bufferLength - 1,
            Math.floor((i / barCount) * bufferLength)
          );
          const rawVal = freqData[binIndex] || 0;
          const halfHeight = isPlaying 
            ? Math.max(3, (rawVal / 255) * (centerY * 0.9) * sensitivity)
            : 3;

          const x = i * totalBarWidth + 1;

          const gradient = ctx.createLinearGradient(0, centerY - halfHeight, 0, centerY + halfHeight);
          gradient.addColorStop(0, colors.accent);
          gradient.addColorStop(0.5, colors.primary);
          gradient.addColorStop(1, colors.accent);

          ctx.fillStyle = gradient;
          ctx.shadowBlur = isPlaying ? 8 : 0;
          ctx.shadowColor = colors.glow;

          // Upper & lower mirrored rect
          ctx.fillRect(x, centerY - halfHeight, barWidth, halfHeight * 2);
        }

        // Center line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, centerY);
        ctx.lineTo(width, centerY);
        ctx.stroke();
      } else if (mode === 'radial') {
        // Circular / Radar Pulse
        const centerX = width / 2;
        const centerY = height / 2;
        const baseRadius = Math.min(centerX, centerY) * 0.45;
        const maxRadius = Math.min(centerX, centerY) * 0.85;

        // Core pulsating circle
        ctx.beginPath();
        ctx.arc(centerX, centerY, baseRadius * 0.85, 0, 2 * Math.PI);
        ctx.fillStyle = isPlaying ? colors.bgGradientStart : 'rgba(255, 255, 255, 0.03)';
        ctx.fill();
        ctx.strokeStyle = colors.primary;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Frequency rays
        const step = (Math.PI * 2) / barCount;
        for (let i = 0; i < barCount; i++) {
          const binIndex = Math.min(bufferLength - 1, Math.floor((i / barCount) * bufferLength));
          const val = (freqData[binIndex] || 0) / 255;
          const rayLen = isPlaying 
            ? baseRadius + val * (maxRadius - baseRadius) * sensitivity 
            : baseRadius + 4;

          const angle = i * step - Math.PI / 2;
          const x1 = centerX + Math.cos(angle) * baseRadius;
          const y1 = centerY + Math.sin(angle) * baseRadius;
          const x2 = centerX + Math.cos(angle) * rayLen;
          const y2 = centerY + Math.sin(angle) * rayLen;

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.strokeStyle = colors.accent;
          ctx.lineWidth = 2.5;
          ctx.shadowBlur = isPlaying ? 8 : 0;
          ctx.shadowColor = colors.glow;
          ctx.stroke();
        }
      }

      // --- PLAYHEAD SCRUB OVERLAY ---
      if (duration > 0) {
        const progress = Math.min(1, Math.max(0, currentTime / duration));
        const playheadX = progress * width;

        // Glowing playhead vertical needle
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#ffffff';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(playheadX, 0);
        ctx.lineTo(playheadX, height);
        ctx.stroke();

        // Head indicator badge
        ctx.fillStyle = colors.accent;
        ctx.beginPath();
        ctx.arc(playheadX, 6, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, mode, theme, sensitivity, currentTime, duration, getOrCreateAnalyser, getThemeColors]);

  // Handle Canvas Resize Observer for Crisp High-DPI Display
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const displayWidth = Math.max(280, Math.floor(rect.width));
      const displayHeight = isExpanded ? 240 : 130;

      canvas.width = displayWidth * dpr;
      canvas.height = displayHeight * dpr;
      canvas.style.width = `${displayWidth}px`;
      canvas.style.height = `${displayHeight}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
      }
    };

    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, [isExpanded]);

  // Click or drag to seek on canvas
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onSeek || !duration || duration <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    onSeek(ratio * duration);
  };

  return (
    <div 
      ref={containerRef} 
      className={`w-full rounded-2xl border border-white/10 bg-neutral-950/90 overflow-hidden shadow-2xl relative transition-all duration-300 ${className}`}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Top Header Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-neutral-900/90 border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-mono font-bold text-amber-400">
            <Activity className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span>{isAr ? 'محلل الطيف الصوتي الحي' : 'Real-Time Audio Spectrum'}</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono text-neutral-400">
            <span className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-emerald-400 animate-ping' : 'bg-neutral-600'}`} />
            <span>{isPlaying ? (isAr ? 'بث مباشر' : 'LIVE') : (isAr ? 'استعداد' : 'STANDBY')}</span>
          </div>
        </div>

        {/* Visualizer Modes & Theme Switcher */}
        <div className="flex items-center gap-2">
          {/* Mode Selector */}
          <div className="inline-flex rounded-lg bg-neutral-950 p-0.5 border border-white/10">
            <button
              onClick={() => setMode('bars')}
              title={isAr ? 'أعمدة الترددات' : 'Spectre'}
              className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all ${
                mode === 'bars' ? 'bg-amber-500 text-black shadow' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <BarChart2 className="w-3 h-3" />
              <span className="hidden md:inline">{isAr ? 'أعمدة' : 'Bars'}</span>
            </button>

            <button
              onClick={() => setMode('wave')}
              title={isAr ? 'موجة متصلة' : 'Oscilloscope'}
              className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all ${
                mode === 'wave' ? 'bg-amber-500 text-black shadow' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Activity className="w-3 h-3" />
              <span className="hidden md:inline">{isAr ? 'أوسيلوسكوب' : 'Wave'}</span>
            </button>

            <button
              onClick={() => setMode('mirror')}
              title={isAr ? 'طيف ستيريو متناظر' : 'Stéréo Miroir'}
              className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all ${
                mode === 'mirror' ? 'bg-amber-500 text-black shadow' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Sliders className="w-3 h-3" />
              <span className="hidden md:inline">{isAr ? 'ستيريو' : 'Mirror'}</span>
            </button>

            <button
              onClick={() => setMode('radial')}
              title={isAr ? 'رادار دائري' : 'Radial'}
              className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all ${
                mode === 'radial' ? 'bg-amber-500 text-black shadow' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Disc className="w-3 h-3" />
              <span className="hidden md:inline">{isAr ? 'دائري' : 'Radial'}</span>
            </button>
          </div>

          {/* Theme Color Dots */}
          <div className="hidden sm:flex items-center gap-1 bg-neutral-950 px-2 py-1 rounded-lg border border-white/10">
            {(['gold', 'cyan', 'crimson', 'emerald'] as VisualizerTheme[]).map(t => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={`w-3 h-3 rounded-full transition-transform ${
                  t === 'gold' ? 'bg-amber-400' :
                  t === 'cyan' ? 'bg-cyan-400' :
                  t === 'crimson' ? 'bg-rose-500' : 'bg-emerald-400'
                } ${theme === t ? 'scale-125 ring-2 ring-white/60' : 'opacity-40 hover:opacity-80'}`}
                title={`Theme ${t}`}
              />
            ))}
          </div>

          {/* Sensitivity Boost */}
          <button
            onClick={() => setSensitivity(prev => prev === 1 ? 1.5 : prev === 1.5 ? 2.2 : 1)}
            title={isAr ? 'حساسية الالتقاط' : 'Sensibilité / Gain'}
            className="px-2 py-1 rounded-lg bg-neutral-950 border border-white/10 text-[10px] font-mono text-neutral-300 hover:text-amber-300 transition-colors"
          >
            x{sensitivity}
          </button>

          {/* Expand Canvas Button */}
          <button
            onClick={() => setIsExpanded(prev => !prev)}
            title={isExpanded ? (isAr ? 'تصغير' : 'Réduire') : (isAr ? 'توسيع الشاشة' : 'Agrandir')}
            className="p-1.5 rounded-lg bg-neutral-950 border border-white/10 text-neutral-400 hover:text-white transition-colors"
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Interactive Canvas Area */}
      <div className="relative group cursor-crosshair">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="w-full block select-none"
        />

        {/* Frequency Band Labels (Bottom HUD) */}
        {mode === 'bars' && (
          <div className="absolute bottom-1 left-0 right-0 px-4 flex justify-between text-[9px] font-mono text-neutral-400 pointer-events-none select-none">
            <span>60Hz (Sub)</span>
            <span>250Hz (Bass)</span>
            <span>1kHz (Mid)</span>
            <span>4kHz (Pres)</span>
            <span>16kHz (Air)</span>
          </div>
        )}

        {/* Floating Playhead Time Indicator on Hover / Play */}
        {duration > 0 && (
          <div className="absolute top-2 right-3 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-mono text-neutral-300 pointer-events-none">
            <span>{Math.floor(currentTime / 60)}:{String(Math.floor(currentTime % 60)).padStart(2, '0')}</span>
            <span className="text-neutral-400"> / </span>
            <span>{Math.floor(duration / 60)}:{String(Math.floor(duration % 60)).padStart(2, '0')}</span>
          </div>
        )}
      </div>

      {/* Bottom Telemetry HUD Meter */}
      <div className="px-4 py-2 bg-neutral-950/80 border-t border-white/5 flex flex-wrap items-center justify-between gap-3 text-[10px] font-mono text-neutral-400">
        <div className="flex items-center gap-4">
          {/* Peak Level dB Meter */}
          <div className="flex items-center gap-1.5">
            <span className="text-neutral-400 uppercase">Peak:</span>
            <span className={`font-bold ${peakDb > -3 ? 'text-rose-400 animate-pulse' : peakDb > -12 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {peakDb} dB
            </span>
          </div>

          {/* RMS Meter Bar */}
          <div className="flex items-center gap-1.5">
            <span className="text-neutral-400 uppercase">RMS:</span>
            <div className="w-16 h-1.5 rounded-full bg-neutral-800 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 transition-all duration-75"
                style={{ width: `${Math.min(100, rmsLevel * 140)}%` }}
              />
            </div>
          </div>
        </div>

        {/* 3-Band Live Equalizer Energy Meter */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <span className="text-neutral-400">LOW</span>
            <div className="w-8 h-1 rounded-full bg-neutral-800 overflow-hidden">
              <div className="h-full bg-amber-400 transition-all duration-75" style={{ width: `${bandEnergy.low}%` }} />
            </div>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-neutral-400">MID</span>
            <div className="w-8 h-1 rounded-full bg-neutral-800 overflow-hidden">
              <div className="h-full bg-cyan-400 transition-all duration-75" style={{ width: `${bandEnergy.mid}%` }} />
            </div>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-neutral-400">HIGH</span>
            <div className="w-8 h-1 rounded-full bg-neutral-800 overflow-hidden">
              <div className="h-full bg-rose-400 transition-all duration-75" style={{ width: `${bandEnergy.high}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
