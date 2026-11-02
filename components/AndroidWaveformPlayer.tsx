import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, FastForward, Rewind } from 'lucide-react';

interface AndroidWaveformPlayerProps {
  audioUrl: string;
  duration: number;
  waveformPoints?: number[];
  onEnded?: () => void;
  isDarkMode?: boolean;
}

export const AndroidWaveformPlayer: React.FC<AndroidWaveformPlayerProps> = ({
  audioUrl,
  duration,
  waveformPoints = [],
  onEnded,
  isDarkMode = false
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [audioDuration, setAudioDuration] = useState<number>(duration || 0);
  const [volume, setVolume] = useState<number>(1.0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);

  // Sync audio source
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.src = audioUrl;
      audioRef.current.load();
      setCurrentTime(0);
      setIsPlaying(false);
    }
  }, [audioUrl]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      if (audioRef.current.duration && !isNaN(audioRef.current.duration)) {
        setAudioDuration(audioRef.current.duration);
      }
    }
  };

  const handleSeekByWaveform = (index: number, totalBars: number) => {
    if (!audioRef.current || !audioDuration) return;
    const targetTime = (index / totalBars) * audioDuration;
    audioRef.current.currentTime = targetTime;
    setCurrentTime(targetTime);
  };

  const handleSkip = (seconds: number) => {
    if (!audioRef.current) return;
    const newTime = Math.max(0, Math.min(audioDuration, audioRef.current.currentTime + seconds));
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    if (audioRef.current) {
      audioRef.current.volume = newVol;
      audioRef.current.muted = newVol === 0;
      setIsMuted(newVol === 0);
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    audioRef.current.muted = nextMuted;
  };

  const cycleSpeed = () => {
    const speeds = [1.0, 1.25, 1.5, 2.0, 0.75];
    const currentIndex = speeds.indexOf(playbackSpeed);
    const nextSpeed = speeds[(currentIndex + 1) % speeds.length];
    setPlaybackSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '00:00';
    const rounded = Math.round(secs);
    const m = Math.floor(rounded / 60);
    const s = Math.floor(rounded % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Fallback synthetic waveform bars if none passed
  const bars = waveformPoints.length > 0
    ? waveformPoints
    : Array.from({ length: 50 }, (_, i) => Math.max(0.15, Math.sin(i * 0.25) * 0.5 + 0.5));

  const progressPercent = audioDuration > 0 ? (currentTime / audioDuration) * 100 : 0;
  const activeBarIndex = Math.floor((progressPercent / 100) * bars.length);

  return (
    <div className={`w-full max-w-full rounded-3xl p-3.5 sm:p-5 border transition-colors duration-200 shadow-sm space-y-3.5 overflow-hidden box-border ${
      isDarkMode
        ? 'bg-slate-900 border-slate-800 text-slate-100'
        : 'bg-white border-slate-200/90 text-slate-900'
    }`}>
      {/* Hidden Native Audio Element */}
      <audio
        ref={audioRef}
        src={audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleTimeUpdate}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
          onEnded?.();
        }}
      />

      {/* Waveform Visualization Strip */}
      <div className={`rounded-2xl p-3 sm:p-4 border transition-colors ${
        isDarkMode
          ? 'bg-slate-950 border-slate-800'
          : 'bg-slate-50 border-slate-100'
      }`}>
        <div className="flex items-center justify-between text-xs font-mono font-bold mb-2">
          <span className={`px-2 py-0.5 rounded-md font-semibold ${
            isDarkMode
              ? 'text-cyan-400 bg-cyan-950/60 border border-cyan-800/40'
              : 'text-blue-600 bg-blue-50'
          }`}>
            {formatTime(currentTime)}
          </span>
          <span className={isDarkMode ? 'text-slate-500' : 'text-slate-400'}>
            {formatTime(audioDuration || duration)}
          </span>
        </div>

        {/* Interactive Bar Chart */}
        <div className="h-16 flex items-end justify-between gap-[2px] sm:gap-1 cursor-pointer select-none group py-1"
             title="اضغط على أي جزء للتخطي المباشر">
          {bars.map((barHeight, idx) => {
            const isPlayed = idx <= activeBarIndex;
            const barColor = isPlayed
              ? (isDarkMode ? '#38bdf8' : '#2563eb')
              : (isDarkMode ? '#334155' : '#cbd5e1');
            return (
              <div
                key={idx}
                onClick={() => handleSeekByWaveform(idx, bars.length)}
                className="flex-1 rounded-full transition-all duration-75 group-hover:opacity-90"
                style={{
                  height: `${Math.max(12, barHeight * 100)}%`,
                  backgroundColor: barColor,
                  transform: isPlayed && isPlaying ? 'scaleY(1.08)' : 'scaleY(1)'
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Modern Android Playback Controls - Flexbox Contained & Responsive Wrap */}
      <div className="w-full max-w-full flex flex-wrap items-center justify-center sm:justify-between gap-3 pt-1 min-w-0 box-border">
        {/* Speed button */}
        <button
          type="button"
          onClick={cycleSpeed}
          className={`shrink-0 px-2 sm:px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold font-mono transition-all active:scale-95 ${
            isDarkMode
              ? 'bg-slate-800 hover:bg-slate-700 text-cyan-300'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          }`}
          title="تغيير سرعة الاستماع"
        >
          {playbackSpeed}x
        </button>

        {/* Main Center Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSkip(-5)}
            className={`p-1.5 sm:p-2 rounded-full transition-all active:scale-90 ${
              isDarkMode
                ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
            }`}
            title="رجوع 5 ثوانٍ"
          >
            <Rewind className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shadow-md shadow-blue-500/25 transition-all active:scale-95 shrink-0"
            title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
            ) : (
              <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current translate-x-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleSkip(5)}
            className={`p-1.5 sm:p-2 rounded-full transition-all active:scale-90 ${
              isDarkMode
                ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
            }`}
            title="تقديم 5 ثوانٍ"
          >
            <FastForward className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Flexbox Integrated Volume Slider - Fully bound with min-w-[120px] */}
        <div className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border shrink-0 min-w-[120px] sm:min-w-[130px] ${
          isDarkMode 
            ? 'bg-slate-800/90 border-slate-700/80 text-slate-300' 
            : 'bg-slate-100/90 border-slate-200/80 text-slate-700'
        }`}>
          <button
            type="button"
            onClick={toggleMute}
            className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0"
            title={isMuted ? 'إلغاء الكتم' : 'كتم الصوت'}
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-500" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />
            )}
          </button>
          <div className="flex-1 min-w-[60px] flex items-center">
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              aria-label="مستوى الصوت"
              className={`w-full h-1.5 rounded-full cursor-pointer appearance-none accent-blue-600 dark:accent-cyan-400 transition-all ${
                isDarkMode ? 'bg-slate-700' : 'bg-slate-300'
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
