import React, { useState, useRef, useEffect } from 'react';
import { 
  Paperclip, Mic, Square, Upload, Play, Pause, Trash2, CheckCircle2, 
  Sparkles, X, Volume2, AlertCircle, RefreshCw, FolderHeart, PlusCircle,
  Save, Check, Music, AudioLines, Bookmark
} from 'lucide-react';
import { Language } from '../services/translations';
import { voiceLibraryDb, HydratedVoiceRecord } from '../services/voiceLibraryDb';
import { estimatePitchHz } from '../services/pitchEstimate';
import confetti from 'canvas-confetti';
import { useAwake } from '../services/keepAwake';

export interface ClonedVoiceData {
  id: string;
  name: string;
  blobUrl: string;
  duration: number;
  recordedAt: number;
  profile: {
    pitchShift: number; // in semitones (-6 to +6)
    speedFactor: number;
    recommendedBaseVoice: 'Puck' | 'Charon' | 'Fenrir' | 'Kore' | 'Aoede';
    timbreDescription: string;
    eqProfile: 'deep_male' | 'clear_female' | 'child_bright' | 'cartoon_punchy' | 'balanced_warm';
  };
}

interface VoiceCloneModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyVoiceClone: (cloneData: ClonedVoiceData) => void;
  activeClone: ClonedVoiceData | null;
  onRemoveActiveClone: () => void;
  isDarkMode: boolean;
  lang: Language;
  showToast?: (message: string) => void;
}

export const VoiceCloneModal: React.FC<VoiceCloneModalProps> = ({
  isOpen,
  onClose,
  onApplyVoiceClone,
  activeClone,
  onRemoveActiveClone,
  isDarkMode,
  lang,
  showToast
}) => {
  // Main view mode: 'new_clone' (➕ استنساخ جديد) vs 'library' (📁 مكتبة أصواتي)
  const [modalMode, setModalMode] = useState<'new_clone' | 'library'>('new_clone');
  
  // Sub-tab for new clone: 'upload' vs 'record'
  const [sourceType, setSourceType] = useState<'upload' | 'record'>('upload');

  // Input states for new clone
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioBlobUrl, setAudioBlobUrl] = useState<string | null>(null);
  // تحرير رابط الصوت المستخرج السابق عند استبداله أو عند إزالة المكوّن
  useEffect(() => {
    return () => {
      if (audioBlobUrl) {
        try { URL.revokeObjectURL(audioBlobUrl); } catch {}
      }
    };
  }, [audioBlobUrl]);
  const [currentAudioBlob, setCurrentAudioBlob] = useState<Blob | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isSavingToLibrary, setIsSavingToLibrary] = useState<boolean>(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [customCloneName, setCustomCloneName] = useState<string>('');
  const [pendingVideo, setPendingVideo] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoStartSec, setVideoStartSec] = useState<number>(0);
  const [isExtractingAudio, setIsExtractingAudio] = useState<boolean>(false);

  // Library states
  const [savedVoices, setSavedVoices] = useState<HydratedVoiceRecord[]>([]);
  const savedVoiceUrlsRef = useRef<string[]>([]);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState<boolean>(false);
  const [playingLibraryId, setPlayingLibraryId] = useState<string | null>(null);

  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const libraryPlayerRef = useRef<HTMLAudioElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Maintain temporary preview URL for pending video
  useEffect(() => {
    if (!pendingVideo || !isOpen) {
      setVideoPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(pendingVideo);
    setVideoPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [pendingVideo, isOpen]);

  // Load saved voices from IndexedDB when modal opens or library tab is chosen
  const loadSavedVoices = async () => {
    setIsLoadingLibrary(true);
    try {
      const list = await voiceLibraryDb.getAllVoices();
      // تحرير روابط القائمة السابقة قبل استبدالها حتى لا تتراكم
      savedVoiceUrlsRef.current.forEach((u: string) => { try { URL.revokeObjectURL(u); } catch {} });
      savedVoiceUrlsRef.current = list.map((v) => v.audioBlobUrl).filter(Boolean);
      setSavedVoices(list);
    } catch (err) {
      console.warn('Could not load voices from IndexedDB:', err);
    } finally {
      setIsLoadingLibrary(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadSavedVoices();
    } else {
      // Clean up players & recording
      if (isPlaying && audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      if (playingLibraryId && libraryPlayerRef.current) {
        libraryPlayerRef.current.pause();
      }
      setIsPlaying(false);
      setPlayingLibraryId(null);
      if (isRecording) {
        stopRecording();
      }
      setAnalysisError(null);
      setIsAnalyzing(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (modalMode === 'library') {
      loadSavedVoices();
    }
  }, [modalMode]);

  useAwake(isAnalyzing || isExtractingAudio);
  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAnalysisError(null);

    const isVideo = file.type.startsWith('video/') || /\.(mp4|mov|webm|mkv)$/i.test(file.name);
    if (isVideo) {
      setPendingVideo(file);
      setVideoStartSec(0);
      setAudioFile(null);
      setCurrentAudioBlob(null);
      setAudioBlobUrl(null);
      setAudioDuration(0);
      setCustomCloneName('');
      return;
    }

    setPendingVideo(null);
    setAudioFile(file);
    setCurrentAudioBlob(file);
    const url = URL.createObjectURL(file);
    setAudioBlobUrl(url);
    setCustomCloneName(file.name.replace(/\.[^/.]+$/, ''));

    const tempAudio = new Audio(url);
    tempAudio.onloadedmetadata = () => {
      setAudioDuration(tempAudio.duration || 0);
    };
  };

  const extractAudioFromVideo = async (file: File, startSec: number, durSec = 20): Promise<Blob> => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'auto';
    video.playsInline = true;

    let ctx: AudioContext | null = null;
    try {
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('Failed to load video metadata'));
        video.src = url;
      });

      const videoDuration = video.duration || 0;
      const target = Math.max(0, Math.min(startSec, Math.max(0, videoDuration - 1)));

      if (Math.abs(video.currentTime - target) > 0.1) {
        await new Promise<void>((resolve) => {
          video.onseeked = () => resolve();
          video.currentTime = target;
        });
      }

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      ctx = new AudioContextClass();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const source = ctx.createMediaElementSource(video);
      const dest = ctx.createMediaStreamDestination();
      source.connect(dest);

      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(dest.stream);
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const recordPromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: 'audio/webm' }));
        };
      });

      recorder.start();
      await video.play();

      const remainingTime = Math.max(1, videoDuration - target);
      const waitDuration = Math.min(durSec, remainingTime);

      await new Promise<void>((resolve) => {
        const timeout = setTimeout(() => {
          video.removeEventListener('ended', onEnded);
          resolve();
        }, waitDuration * 1000);

        const onEnded = () => {
          clearTimeout(timeout);
          resolve();
        };
        video.addEventListener('ended', onEnded, { once: true });
      });

      video.pause();
      if (recorder.state === 'recording') {
        recorder.stop();
      }

      const blob = await recordPromise;
      return blob;
    } finally {
      if (ctx) {
        try { await ctx.close(); } catch {}
      }
      video.src = '';
      URL.revokeObjectURL(url);
    }
  };

  const handleExtractVideoAudio = async () => {
    if (!pendingVideo) return;
    if (previewVideoRef.current) {
      previewVideoRef.current.pause();
    }
    setIsExtractingAudio(true);
    setAnalysisError(null);
    try {
      const blob = await extractAudioFromVideo(pendingVideo, videoStartSec, 20);
      if (!blob || blob.size === 0) throw new Error('Empty blob');
      const baseName = pendingVideo.name.replace(/\.[^/.]+$/, '');
      const blobUrl = URL.createObjectURL(blob);
      setCurrentAudioBlob(blob);
      setAudioBlobUrl(blobUrl);
      setAudioFile(new File([blob], `${baseName}.webm`, { type: 'audio/webm' }));
      setCustomCloneName(baseName);

      const tempAudio = new Audio(blobUrl);
      tempAudio.onloadedmetadata = () => {
        setAudioDuration(tempAudio.duration || 0);
      };

      setPendingVideo(null);
    } catch (err) {
      console.warn('Video extraction error:', err);
      setAnalysisError(lang === 'ar' ? 'تعذر استخراج الصوت من هذا الفيديو، جرّب ملفاً آخر أو ملف صوت.' : 'Could not extract audio from this video. Try another file or an audio track.');
    } finally {
      setIsExtractingAudio(false);
    }
  };

  const startRecording = async () => {
    setAnalysisError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      let mediaRecorder: MediaRecorder;
      try {
        mediaRecorder = new MediaRecorder(stream);
      } catch (recErr) {
        // لا يبقى الميكروفون مفتوحاً إن تعذّر إنشاء المسجّل
        try { stream.getTracks().forEach((tr) => tr.stop()); } catch {}
        throw recErr;
      }
      mediaRecorderRef.current = mediaRecorder;
      recordedChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
        setCurrentAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioBlobUrl(url);
        setAudioFile(null);
        setCustomCloneName(lang === 'ar' ? `تسجيل ميكروفون (${new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })})` : `Voice Sample (${new Date().toLocaleTimeString()})`);
        
        const tempAudio = new Audio(url);
        tempAudio.onloadedmetadata = () => {
          setAudioDuration(tempAudio.duration || 0);
        };

        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);

      // العدّ خارج دالة الـstate (لا آثار جانبية داخل updater)
      let sec = 0;
      recordingTimerRef.current = setInterval(() => {
        sec += 1;
        setRecordingSeconds(Math.min(sec, 30));
        if (sec >= 30) stopRecording();
      }, 1000);
    } catch (err: any) {
      console.warn('Microphone access notice:', err);
      setAnalysisError(lang === 'ar' ? 'تعذر الوصول للميكروفون، يرجى التحقق من الأذونات.' : 'Microphone access denied or not available.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setIsRecording(false);
  };

  const toggleAudioPlay = () => {
    if (!audioBlobUrl) return;
    if (!audioPlayerRef.current) {
      audioPlayerRef.current = new Audio(audioBlobUrl);
      audioPlayerRef.current.onended = () => setIsPlaying(false);
      audioPlayerRef.current.onerror = () => setIsPlaying(false);
    }

    if (isPlaying) {
      audioPlayerRef.current.pause();
      setIsPlaying(false);
    } else {
      audioPlayerRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  };

  const togglePlayLibraryVoice = (voice: HydratedVoiceRecord) => {
    if (playingLibraryId === voice.id) {
      if (libraryPlayerRef.current) {
        libraryPlayerRef.current.pause();
      }
      setPlayingLibraryId(null);
      return;
    }

    if (libraryPlayerRef.current) {
      libraryPlayerRef.current.pause();
    }

    const player = new Audio(voice.audioBlobUrl);
    libraryPlayerRef.current = player;
    player.onended = () => setPlayingLibraryId(null);
    player.onerror = () => setPlayingLibraryId(null);

    player.play().then(() => setPlayingLibraryId(voice.id)).catch(() => setPlayingLibraryId(null));
  };

  const extractVoiceProfile = async () => {
    const AudioCtxClass = (window as any).AudioContext || (window as any).webkitAudioContext;
    const audioCtx = new AudioCtxClass();
    
    let samplePitch = 0;
    let recommendedVoice: 'Puck' | 'Charon' | 'Fenrir' | 'Kore' | 'Aoede' = 'Charon';
    let eqProfile: 'deep_male' | 'clear_female' | 'child_bright' | 'cartoon_punchy' | 'balanced_warm' = 'balanced_warm';
    let timbreDesc = lang === 'ar' ? 'نبرة صوت دافئة ومتزنة' : 'Warm balanced timbre';

    try {
      if (audioBlobUrl) {
        const response = await fetch(audioBlobUrl);
        const arrayBuffer = await response.arrayBuffer();
        const decodedBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        const channelData = decodedBuffer.getChannelData(0);

        // التردد الأساسي (F0) بالارتباط الذاتي؛ -1 = لا نغم واضح (همس/ضجيج) فيبقى البروفايل المتزن
        const f0 = estimatePitchHz(channelData, decodedBuffer.sampleRate);
        const estFrequency = f0 === null ? -1 : f0;

        if (estFrequency < 0) {
          // بلا تغيير
        } else if (estFrequency < 130) {
          recommendedVoice = 'Fenrir';
          eqProfile = 'deep_male';
          samplePitch = -1.5;
          timbreDesc = lang === 'ar' ? 'نبرة صوت رجالية عميقة ورخيمة' : 'Deep resonant male timbre';
        } else if (estFrequency < 175) {
          recommendedVoice = 'Charon';
          eqProfile = 'balanced_warm';
          samplePitch = 0;
          timbreDesc = lang === 'ar' ? 'نبرة صوت طبيعية دافئة وإذاعية' : 'Natural broadcast timbre';
        } else if (estFrequency < 260) {
          recommendedVoice = 'Kore';
          eqProfile = 'clear_female';
          samplePitch = 1.0;
          timbreDesc = lang === 'ar' ? 'نبرة صوت نسائية نقية وواضحة' : 'Clear feminine vocal timbre';
        } else {
          recommendedVoice = 'Puck';
          eqProfile = 'child_bright';
          samplePitch = 2.5;
          timbreDesc = lang === 'ar' ? 'نبرة صوت شابة ومشرقة وحيوية' : 'Youthful energetic timbre';
        }
      }
    } catch (e) {
      console.warn('Audio decoding estimation fallback:', e);
    } finally {
      audioCtx.close();
    }

    return {
      pitchShift: samplePitch,
      speedFactor: 1.0,
      recommendedBaseVoice: recommendedVoice,
      timbreDescription: timbreDesc,
      eqProfile
    };
  };

  // Analyze & Apply Voice Immediately (with option to persist silently)
  const analyzeAndApplyVoice = async (saveToLibraryFirst: boolean = false) => {
    if (!audioBlobUrl) {
      setAnalysisError(lang === 'ar' ? 'يرجى تقديم عينة صوتية أولاً.' : 'Please provide an audio sample first.');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const profile = await extractVoiceProfile();
      const voiceId = `clone_${Date.now()}`;
      const finalName = customCloneName.trim() || (lang === 'ar' ? 'بصمة صوت مخصصة' : 'Custom Cloned Voice');

      // Save to IndexedDB permanent database
      let savedOk = true;
      try {
        await voiceLibraryDb.saveVoice({
          id: voiceId,
          name: finalName,
          duration: audioDuration || 5,
          recordedAt: Date.now(),
          profile,
          blobUrl: audioBlobUrl,
          audioBlob: currentAudioBlob || undefined
        });
      } catch (dbErr) {
        savedOk = false;
        console.warn('IndexedDB save warning:', dbErr);
      }

      const cloneData: ClonedVoiceData = {
        id: voiceId,
        name: finalName,
        blobUrl: audioBlobUrl,
        duration: audioDuration || 5,
        recordedAt: Date.now(),
        profile
      };

      onApplyVoiceClone(cloneData);
      showToast?.(savedOk
        ? (lang === 'ar' ? 'تم استنساخ وحفظ البصمة في مستودع الأصوات بنجاح! 🎙️✨' : 'Voice fingerprint cloned & saved to library! 🎙️✨')
        : (lang === 'ar' ? 'طُبّقت البصمة لكن تعذّر حفظها في المكتبة (العينة فارغة أو التخزين ممتلئ)' : 'Voice applied but could not be saved to the library'));
      confetti({ particleCount: 40, spread: 60, origin: { y: 0.45 } });
      onClose();
    } catch (err: any) {
      console.warn('Voice cloning analysis notice:', err);
      setAnalysisError(lang === 'ar' ? 'حدث خطأ أثناء تحليل بصمة الصوت، يرجى المحاولة مرة أخرى.' : 'Error analyzing voice sample.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Explicit Save to Library Action without immediately applying
  const handleSaveOnlyToLibrary = async () => {
    if (!audioBlobUrl) {
      setAnalysisError(lang === 'ar' ? 'يرجى تقديم عينة صوتية أولاً.' : 'Please provide an audio sample first.');
      return;
    }

    setIsSavingToLibrary(true);
    setAnalysisError(null);

    try {
      const profile = await extractVoiceProfile();
      const voiceId = `clone_${Date.now()}`;
      const finalName = customCloneName.trim() || (lang === 'ar' ? 'بصمة صوت مخصصة' : 'Custom Cloned Voice');

      await voiceLibraryDb.saveVoice({
        id: voiceId,
        name: finalName,
        duration: audioDuration || 5,
        recordedAt: Date.now(),
        profile,
        blobUrl: audioBlobUrl,
        audioBlob: currentAudioBlob || undefined
      });

      showToast?.(lang === 'ar' ? 'تم حفظ الصوت في مكتبتك الدائمة بنجاح! 📁💾' : 'Voice saved to your persistent library! 📁💾');
      await loadSavedVoices();
      setModalMode('library');
    } catch (err: any) {
      console.warn('Error saving to library:', err);
      setAnalysisError(lang === 'ar' ? 'تعذر حفظ الصوت في المكتبة.' : 'Could not save voice to library.');
    } finally {
      setIsSavingToLibrary(false);
    }
  };

  // Select a voice from IndexedDB library to become active
  const handleSelectSavedVoice = (voice: HydratedVoiceRecord) => {
    const cloneData: ClonedVoiceData = {
      id: voice.id,
      name: voice.name,
      blobUrl: voice.audioBlobUrl,
      duration: voice.duration,
      recordedAt: voice.recordedAt,
      profile: voice.profile
    };

    onApplyVoiceClone(cloneData);
    showToast?.(lang === 'ar' ? `تم تفعيل الصوت: "${voice.name}" بنجاح! 🎙️⚡` : `Activated voice: "${voice.name}"! 🎙️⚡`);
    confetti({ particleCount: 35, spread: 55, origin: { y: 0.45 } });
    onClose();
  };

  // Delete a voice from IndexedDB library
  const handleDeleteSavedVoice = async (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (playingLibraryId === id && libraryPlayerRef.current) {
        libraryPlayerRef.current.pause();
        setPlayingLibraryId(null);
      }
      await voiceLibraryDb.deleteVoice(id);
      setSavedVoices((prev) => prev.filter((v) => v.id !== id));
      if (activeClone?.id === id) {
        onRemoveActiveClone();
      }
      showToast?.(lang === 'ar' ? `تم حذف "${name}" من المكتبة 🗑️` : `Deleted "${name}" from library 🗑️`);
    } catch (err) {
      console.warn('Error deleting voice from library:', err);
    }
  };

  const clearCurrentSample = () => {
    if (isPlaying && audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    setIsPlaying(false);
    setAudioFile(null);
    setCurrentAudioBlob(null);
    setAudioBlobUrl(null);
    setAudioDuration(0);
    setCustomCloneName('');
    setPendingVideo(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isAnalyzing && !isSavingToLibrary) onClose();
      }}
    >
      <div
        className={`w-full max-w-lg flex flex-col rounded-3xl border shadow-2xl overflow-hidden transition-all animate-in zoom-in-95 duration-200 my-auto ${
          isDarkMode
            ? 'bg-slate-900/95 border-slate-700/80 text-slate-100 shadow-indigo-950/50'
            : 'bg-white/95 border-slate-200/90 text-slate-900 shadow-slate-300/50'
        }`}
        style={{
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
        }}
      >
        {/* Header with Title & Main Tabs */}
        <div className={`px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between border-b shrink-0 ${
          isDarkMode ? 'border-slate-800 bg-slate-900/90' : 'border-slate-100 bg-slate-50/90'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 shrink-0">
              <Paperclip className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </div>
            <div>
              <h3 className="font-extrabold text-[13px] sm:text-sm leading-tight flex items-center gap-1.5">
                <span>{lang === 'ar' ? 'مستودع ونظام استنساخ الأصوات' : 'Voice Cloning & Library Hub'}</span>
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-indigo-500/15 text-indigo-500 border border-indigo-500/30">
                  IndexedDB
                </span>
              </h3>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-medium">
                {lang === 'ar' ? 'حفظ دائم واستدعاء فوري لبصمات الأصوات المخصصة' : 'Persistent audio library with instant one-touch recall'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isAnalyzing || isSavingToLibrary}
            className="p-1.5 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Clone Banner if present */}
        {activeClone && (
          <div className={`mx-4 mt-3 p-2.5 rounded-2xl border flex items-center justify-between gap-2 text-xs font-bold ${
            isDarkMode ? 'bg-emerald-950/40 border-emerald-800/50 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <div className="truncate">
                <span className="block text-[10px] text-slate-400 font-normal">
                  {lang === 'ar' ? 'البصمة الصوتية النشطة الآن:' : 'Current Active Voice:'}
                </span>
                <span className="font-extrabold text-[12px] truncate">{activeClone.name}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onRemoveActiveClone}
              className="py-1 px-2.5 rounded-xl text-[10px] font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/30 transition-colors shrink-0 active:scale-95"
            >
              {lang === 'ar' ? 'إلغاء البصمة' : 'Deactivate'}
            </button>
          </div>
        )}

        {/* Main 2-Mode Glassmorphism Tab Bar */}
        <div className="px-4 pt-3 shrink-0">
          <div className={`p-1 rounded-2xl border grid grid-cols-2 gap-1.5 text-xs font-black ${
            isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-100/90 border-slate-200'
          }`}>
            {/* Mode 1: New Clone */}
            <button
              type="button"
              onClick={() => { setModalMode('new_clone'); setAnalysisError(null); }}
              className={`py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                modalMode === 'new_clone'
                  ? isDarkMode
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-900/30'
                    : 'bg-white text-indigo-700 shadow-sm border border-indigo-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? '➕ استنساخ صوت جديد' : '➕ New Voice Clone'}</span>
            </button>

            {/* Mode 2: Saved Voices Library */}
            <button
              type="button"
              onClick={() => { setModalMode('library'); setAnalysisError(null); }}
              className={`py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all relative ${
                modalMode === 'library'
                  ? isDarkMode
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-900/30'
                    : 'bg-white text-emerald-700 shadow-sm border border-emerald-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FolderHeart className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? '📁 مكتبة أصواتي المحفوظة' : '📁 Saved Voices'}</span>
              {savedVoices.length > 0 && (
                <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded-full font-black ${
                  modalMode === 'library'
                    ? 'bg-white/20 text-white'
                    : 'bg-emerald-500/20 text-emerald-500'
                }`}>
                  {savedVoices.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Modal Body Content */}
        <div className="p-4 sm:p-5 space-y-3.5 max-h-[60vh] overflow-y-auto scrollbar-thin">
          {/* ========================================================================= */}
          {/* MODE 1: NEW CLONE (➕ استنساخ جديد)                                       */}
          {/* ========================================================================= */}
          {modalMode === 'new_clone' && (
            <div className="space-y-3.5">
              {/* Source Switcher: Upload Audio vs Live Mic */}
              <div className={`p-1 rounded-2xl border grid grid-cols-2 gap-1 text-[11px] font-bold ${
                isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-100 border-slate-200'
              }`}>
                <button
                  type="button"
                  onClick={() => { setSourceType('upload'); setAnalysisError(null); }}
                  className={`py-1.5 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                    sourceType === 'upload'
                      ? isDarkMode
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'رفع ملف (MP3/WAV)' : 'Upload Audio'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setSourceType('record'); setAnalysisError(null); }}
                  className={`py-1.5 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                    sourceType === 'record'
                      ? isDarkMode
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-white text-rose-700 shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'تسجيل مباشر بالميكروفون' : 'Live Mic Record'}</span>
                </button>
              </div>

              {/* Upload Dropzone */}
              {sourceType === 'upload' && (
                <div className="space-y-2">
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-5 rounded-2xl border-2 border-dashed cursor-pointer text-center transition-all flex flex-col items-center justify-center gap-2 hover:border-indigo-500 ${
                      isDarkMode
                        ? 'bg-slate-950/60 border-slate-800 hover:bg-slate-900/80'
                        : 'bg-slate-50 border-slate-300 hover:bg-indigo-50/50'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div className="text-[12px] font-bold">
                      {pendingVideo ? (
                        <span className="text-indigo-500 font-extrabold">{pendingVideo.name}</span>
                      ) : audioFile ? (
                        <span className="text-indigo-500 font-extrabold">{audioFile.name}</span>
                      ) : (
                        <span>{lang === 'ar' ? 'اضغط لرفع ملف صوتي أو فيديو (MP3, WAV, M4A, MP4)' : 'Click to upload audio or video file'}</span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400">
                      {lang === 'ar' ? 'مدة العينة المفضلة: 5 إلى 30 ثانية لتشريح التردد' : 'Recommended: 5 to 30 seconds'}
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*,video/*,.mp3,.wav,.m4a,.ogg,.mp4,.mov,.webm,.mkv"
                    className="hidden"
                    onChange={handleFileUpload}
                  />

                  {/* Video Audio Extraction Panel */}
                  {pendingVideo && (
                    <div className={`p-3.5 rounded-2xl border space-y-2.5 animate-in fade-in duration-150 ${
                      isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
                            <Volume2 className="w-3.5 h-3.5" />
                          </div>
                          <div className="truncate">
                            <span className="text-[10px] text-slate-400 block leading-tight">
                              {lang === 'ar' ? 'ملف الفيديو المحدد:' : 'Selected Video File:'}
                            </span>
                            <span className="text-xs font-bold truncate block text-indigo-400">
                              {pendingVideo.name}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => { setPendingVideo(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                          disabled={isExtractingAudio}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-500 transition-colors"
                          title="Clear Video"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Video Player Preview */}
                      {videoPreviewUrl && (
                        <div className="w-full rounded-xl overflow-hidden bg-black/80 flex items-center justify-center border border-slate-700/50">
                          <video
                            ref={previewVideoRef}
                            src={videoPreviewUrl}
                            controls
                            playsInline
                            preload="metadata"
                            className="w-full max-h-48 rounded-xl object-contain"
                          />
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <div className="flex items-center gap-1.5 shrink-0">
                          <label className="text-[11px] font-bold text-slate-400 whitespace-nowrap">
                            {lang === 'ar' ? 'ابدأ من الثانية:' : 'Start from (s):'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            step={1}
                            value={videoStartSec}
                            onChange={(e) => setVideoStartSec(Math.max(0, parseInt(e.target.value, 10) || 0))}
                            disabled={isExtractingAudio}
                            className={`w-16 px-2 py-1.5 text-xs font-bold rounded-xl border text-center outline-none ${
                              isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-800'
                            }`}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (previewVideoRef.current) {
                              setVideoStartSec(Math.max(0, Math.floor(previewVideoRef.current.currentTime || 0)));
                            }
                          }}
                          disabled={isExtractingAudio}
                          className={`py-1.5 px-2.5 rounded-xl text-[11px] font-bold border transition-all active:scale-95 disabled:opacity-50 shrink-0 ${
                            isDarkMode
                              ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                              : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 shadow-2xs'
                          }`}
                        >
                          {lang === 'ar' ? 'اعتمد الموضع الحالي كبداية' : 'Use current position'}
                        </button>

                        <button
                          type="button"
                          onClick={handleExtractVideoAudio}
                          disabled={isExtractingAudio}
                          className={`flex-1 min-w-[140px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                            isDarkMode
                              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:from-indigo-500 hover:to-purple-500'
                              : 'bg-indigo-600 text-white hover:bg-indigo-700'
                          }`}
                        >
                          {isExtractingAudio ? (
                            <>
                              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                              <span>{lang === 'ar' ? 'جارٍ استخراج الصوت… (20 ثانية)' : 'Extracting audio... (20s)'}</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5 shrink-0" />
                              <span>{lang === 'ar' ? 'استخراج 20 ثانية من الصوت' : 'Extract 20s Audio'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Live Mic Recorder Box */}
              {sourceType === 'record' && (
                <div className={`p-4 rounded-2xl border text-center space-y-3 ${
                  isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="flex flex-col items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={isRecording ? stopRecording : startRecording}
                      className={`w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-lg active:scale-95 ${
                        isRecording
                          ? 'bg-rose-600 text-white animate-pulse ring-4 ring-rose-500/40'
                          : 'bg-gradient-to-tr from-indigo-600 to-rose-600 text-white hover:opacity-95'
                      }`}
                      title={isRecording ? 'Stop Recording' : 'Start Recording'}
                    >
                      {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-6 h-6" />}
                    </button>

                    <div className="text-xs font-bold">
                      {isRecording ? (
                        <span className="text-rose-500 font-mono font-extrabold animate-pulse">
                          ● {lang === 'ar' ? `جاري التسجيل: 00:${String(recordingSeconds).padStart(2, '0')}` : `Recording: 00:${String(recordingSeconds).padStart(2, '0')}`}
                        </span>
                      ) : (
                        <span className="text-slate-400">
                          {lang === 'ar' ? 'اضغط على الميكروفون وتحدث بنبرتك الطبيعية لعدة ثوانٍ' : 'Tap mic and speak naturally for a few seconds'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Audio Sample Preview Card & Custom Name Input */}
              {audioBlobUrl && (
                <div className="space-y-2 animate-in fade-in duration-150">
                  <div className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 ${
                    isDarkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-indigo-50/70 border-indigo-200'
                  }`}>
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={toggleAudioPlay}
                        className="w-8 h-8 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shrink-0 transition-transform active:scale-90"
                      >
                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                      </button>
                      <div className="min-w-0">
                        <div className="text-[12px] font-extrabold truncate text-slate-800 dark:text-slate-100">
                          {customCloneName || (lang === 'ar' ? 'عينة الصوت' : 'Audio Sample')}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Volume2 className="w-3 h-3" />
                          <span>{audioDuration > 0 ? `${Math.round(audioDuration)}s` : 'Ready'}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={clearCurrentSample}
                      className="p-1.5 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                      title="Clear Sample"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Custom Name Field */}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customCloneName}
                      onChange={(e) => setCustomCloneName(e.target.value)}
                      placeholder={lang === 'ar' ? 'اسم البصمة الصوتية (اختياري)...' : 'Custom voice label...'}
                      className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold border outline-none transition-all ${
                        isDarkMode
                          ? 'bg-slate-950 border-slate-800 text-slate-200 focus:border-indigo-500'
                          : 'bg-white border-slate-200 text-slate-800 focus:border-indigo-500'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={handleSaveOnlyToLibrary}
                      disabled={isSavingToLibrary || isAnalyzing}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all active:scale-95 shrink-0 ${
                        isDarkMode
                          ? 'bg-emerald-950/60 border-emerald-800/70 text-emerald-300 hover:bg-emerald-900/80'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                      }`}
                      title={lang === 'ar' ? 'حفظ في مستودع الأصوات فقط' : 'Save to Library'}
                    >
                      {isSavingToLibrary ? (
                        <div className="w-3.5 h-3.5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>{lang === 'ar' ? 'حفظ بالمكتبة' : 'Save'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Error Alert */}
              {analysisError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{analysisError}</span>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* MODE 2: PERSISTENT VOICES LIBRARY (📁 مكتبة أصواتي المحفوظة)               */}
          {/* ========================================================================= */}
          {modalMode === 'library' && (
            <div className="space-y-2.5">
              {isLoadingLibrary ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
                  <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-bold">{lang === 'ar' ? 'جاري تحميل الأصوات المحفوظة...' : 'Loading voice library...'}</span>
                </div>
              ) : savedVoices.length === 0 ? (
                <div className={`p-8 rounded-2xl border border-dashed text-center space-y-2.5 ${
                  isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-300 text-slate-500'
                }`}>
                  <div className="w-12 h-12 rounded-2xl mx-auto bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                    <FolderHeart className="w-6 h-6" />
                  </div>
                  <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    {lang === 'ar' ? 'مكتبة الأصوات فارغة حالياً' : 'Voice Library is Empty'}
                  </h4>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                    {lang === 'ar' 
                      ? 'يمكنك استنساخ أصوات جديدة عبر رفع ملف أو التسجيل بالميكروفون وحفظها هنا لاستخدامها بلمسة واحدة.' 
                      : 'Clone new voices via upload or mic and save them here for one-touch activation.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setModalMode('new_clone')}
                    className="mt-2 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm active:scale-95"
                  >
                    {lang === 'ar' ? '➕ استنساخ صوت الآن' : '➕ Clone a Voice Now'}
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 px-1">
                    <span>{lang === 'ar' ? `الأصوات المخزنة (${savedVoices.length})` : `Stored Voices (${savedVoices.length})`}</span>
                    <span className="text-[10px] font-normal">{lang === 'ar' ? 'اضغط على الصوت لتفعيله فوراً' : 'Click voice to activate'}</span>
                  </div>

                  {savedVoices.map((voice) => {
                    const isActive = activeClone?.id === voice.id;
                    const isVoicePlaying = playingLibraryId === voice.id;

                    return (
                      <div
                        key={voice.id}
                        onClick={() => handleSelectSavedVoice(voice)}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 active:scale-[0.99] ${
                          isActive
                            ? isDarkMode
                              ? 'bg-emerald-950/60 border-emerald-600 ring-1 ring-emerald-500/60 text-emerald-200 shadow-md'
                              : 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-300 text-emerald-950 shadow-md'
                            : isDarkMode
                            ? 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-200'
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800'
                        }`}
                      >
                        {/* Play Preview Button & Info */}
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePlayLibraryVoice(voice);
                            }}
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-90 ${
                              isVoicePlaying
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : isDarkMode
                                ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                                : 'bg-white hover:bg-slate-100 text-slate-700 shadow-xs border border-slate-200'
                            }`}
                            title={isVoicePlaying ? 'Pause' : 'Play Preview'}
                          >
                            {isVoicePlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <h5 className="text-[12px] font-black truncate leading-tight">
                                {voice.name}
                              </h5>
                              {isActive && (
                                <span className="px-1.5 py-0.2 rounded-md bg-emerald-500 text-white text-[9px] font-bold shrink-0">
                                  {lang === 'ar' ? 'نشط' : 'Active'}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5 font-medium">
                              <span>⏱️ {voice.duration}s</span>
                              <span>•</span>
                              <span className="truncate">{voice.profile?.timbreDescription || 'صوت مخصص'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons: Quick Activate + Delete */}
                        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => handleSelectSavedVoice(voice)}
                            className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black transition-all active:scale-95 flex items-center gap-1 ${
                              isActive
                                ? 'bg-emerald-600 text-white'
                                : isDarkMode
                                ? 'bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-300'
                                : 'bg-white hover:bg-emerald-600 hover:text-white text-slate-700 border border-slate-200 shadow-xs'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                            <span>{isActive ? (lang === 'ar' ? 'مفعل' : 'Active') : (lang === 'ar' ? 'تفعيل' : 'Use')}</span>
                          </button>

                          {/* Delete Button */}
                          <button
                            type="button"
                            onClick={(e) => handleDeleteSavedVoice(voice.id, voice.name, e)}
                            className="p-1.5 rounded-xl text-rose-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                            title={lang === 'ar' ? 'حذف من المكتبة' : 'Delete'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className={`px-4 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between border-t shrink-0 ${
          isDarkMode ? 'border-slate-800 bg-slate-900/90' : 'border-slate-100 bg-slate-50/90'
        }`}>
          <div className="text-[10px] text-slate-400 font-medium">
            {modalMode === 'new_clone' 
              ? (lang === 'ar' ? 'يتم حفظ البصمة تلقائياً في مستودعك الدائم' : 'Clones are permanently stored locally')
              : (lang === 'ar' ? 'مستودع HFD_Studio_Voices آمن وسري محلياً' : 'Safe local storage (IndexedDB)')}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isAnalyzing || isSavingToLibrary}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                isDarkMode
                  ? 'border-slate-800 text-slate-400 hover:bg-slate-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {lang === 'ar' ? 'إغلاق' : 'Close'}
            </button>

            {modalMode === 'new_clone' && (
              <button
                type="button"
                onClick={() => analyzeAndApplyVoice(true)}
                disabled={!audioBlobUrl || isAnalyzing || isRecording || isSavingToLibrary}
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:opacity-95 text-white shadow-md shadow-indigo-500/25 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center gap-1.5"
              >
                {isAnalyzing ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>{lang === 'ar' ? 'جاري التحليل والحفظ...' : 'Analyzing & Saving...'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'اعتماد واستخدام الصوت فوراً' : 'Apply Voice Clone'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
