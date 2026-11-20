// services/aiVideoModels.ts — سجل نماذج توليد الفيديو (يُشارك بين الخادم والواجهة). نموذج جديد = سطر واحد.
export const AI_VIDEO_MODELS: { id: string; label: string; hint: string }[] = [
  { id: 'wan', label: 'Wan', hint: 'متوازن' },
  { id: 'seedance', label: 'Seedance', hint: 'جودة أعلى' },
  { id: 'ltx-2', label: 'LTX-2', hint: 'أخف' },
  { id: 'veo', label: 'Veo', hint: 'الأغلى غالباً' },
];
export const AI_VIDEO_DURS = [3, 5, 8, 10];
