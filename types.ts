
export enum VoiceName {
  Kore = 'Kore',
  Puck = 'Puck',
  Charon = 'Charon',
  Fenrir = 'Fenrir',
  Zephyr = 'Zephyr'
}

export interface VoiceControls {
  temp: string;
  emotion: string;
  speed: string;
  depth: string;
  pitch: string;
  drama: string;
}

export interface VoiceSelection {
  dialect: string;
  type: string;
  field: string;
  controls: VoiceControls;
}

export interface GenerationHistory {
  id: string;
  text: string;
  selection: VoiceSelection;
  timestamp: number;
  audioBlobUrl: string;
}

export interface StudioPreset {
  id: string;
  name: string;
  description: string;
  category: 'satire' | 'news' | 'doc' | 'ads' | 'kids' | 'drama' | 'custom';
  isDefault?: boolean;
  isCustom?: boolean;
  dialectId: string;
  voiceType: string;
  gender: string;
  voiceName: string;
  fieldId: string;
  controls: VoiceControls;
  icon?: string;
  tags?: string[];
  createdAt?: number;
}

export interface SavedStudioProject {
  id: string;
  title: string;
  inputText: string;
  processedText: string;
  dialectId: string;
  voiceType: string;
  gender: string;
  voiceName: string;
  fieldId: string;
  voiceControls: VoiceControls;
  appLang: 'ar' | 'fr';
  createdAt: number;
  updatedAt: number;
  wordCount?: number;
  notes?: string;
  backgroundTrack?: {
    id: string;
    name: string;
    url: string;
    volume: number;
    isLoop: boolean;
  };
  reverbPresetId?: string;
  generationMode?: 'manual' | 'auto';
  audioBlobUrl?: string;
  mergedAudioUrl?: string;
  smartTashkeelEnabled?: boolean;
  scenes?: ScriptScene[];
}

export interface QuickVoicePreset {
  id: string;
  name: string;
  icon?: string;
  dialectId: string;
  voiceName: string;
  voiceType: string;
  gender: string;
  fieldId?: string;
  controls: VoiceControls;
  reverbPresetId?: string;
  createdAt: number;
}

export interface ScriptScene {
  id: string;
  title: string;
  text: string;
  emotion: string; // ساخر، هادئ، حماسي، درامي، قوي، شديد، حكيم، همس، استنكار
  speed: string;   // بطيئة، متوسطة، سريعة
  pitch: string;   // عالية، متوسطة، منخفضة
  speaker?: string; // راوي، شخصية 1، شخصية 2...
  audioBlobUrl?: string;
  isGenerating?: boolean;
  imageUrl?: string;
  imagePrompt?: string;
  isGeneratingImage?: boolean;
}

export interface TimelineVisualCue {
  id: string;
  startTime: number; // in seconds
  endTime: number;   // in seconds
  title: string;
  caption: string;
  imageUrl?: string;
  sfxId?: string;
}

export type EmotionalCategory = 'تعظيم' | 'رفق' | 'استنكار' | 'حماسة' | 'تهكم' | 'رهبة' | 'تأمل' | 'حكمة';

export interface EmotionalKeyword {
  word: string;
  category: EmotionalCategory;
  count: number;
  weight: number; // 1 - 10
  color: string;
  directiveTip: string;
}

export interface ParagraphToneSuggestion {
  paragraphIndex: number;
  text: string;
  dominantTone: EmotionalCategory;
  secondaryTone?: EmotionalCategory;
  detectedKeywords: EmotionalKeyword[];
  suggestedControls: {
    emotion: string;
    speed: string;
    pitch: string;
    temp: string;
    drama: string;
  };
  reasoning: string;
  appliedTag: string;
}

export interface PerformanceTask {
  id: string;
  sceneId?: string; // مشهد مرتبط أو عام
  sceneTitle?: string;
  title: string;
  note?: string;
  category: 'intonation' | 'pacing' | 'breathing' | 'mastering' | 'general';
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  createdAt: number;
}

export interface VoiceProfile {
  id: string;
  name: string;
  dialectId: string;
  voiceName: string;
  voiceType: string;
  gender: string;
  controls: VoiceControls;
}

export interface VoiceLayer {
  id: string;
  name: string;
  type: 'main_voice' | 'human_whisper' | 'human_choir' | 'human_breath' | 'human_shadow' | 'crowd_murmur' | 'custom_sfx';
  audioUrl?: string;
  volume: number; // 0.0 to 1.0 (الشفافية الصوتية ومستوى المزج)
  pan: number; // -1 (يسار) إلى +1 (يمين)
  delayMs: number; // تأخير زمني بالمللي ثانية
  isMuted: boolean;
  isSolo: boolean;
  blendMode: 'natural' | 'shadow' | 'ethereal' | 'doubler' | 'whisper';
  descriptionAr: string;
  color?: string;
}

export interface VoiceLayeringPreset {
  id: string;
  nameAr: string;
  nameFr: string;
  descriptionAr: string;
  icon: string;
  layers: Array<{
    type: VoiceLayer['type'];
    name: string;
    volume: number;
    pan: number;
    delayMs: number;
    blendMode: VoiceLayer['blendMode'];
    descriptionAr: string;
  }>;
}
