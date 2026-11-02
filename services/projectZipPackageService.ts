import JSZip from 'jszip';
import { SavedStudioProject, VoiceControls } from '../types';
import { fileSaveService } from './fileSaveService';

export interface ExportProjectZipPayload {
  title: string;
  inputText: string;
  processedText: string;
  dialectId: string;
  dialectTitle?: string;
  voiceType: string;
  gender: string;
  voiceName: string;
  fieldId: string;
  fieldTitle?: string;
  voiceControls: VoiceControls;
  appLang: 'ar' | 'fr';
  notes?: string;
  backgroundTrack?: {
    id: string;
    name: string;
    url: string;
    volume: number;
    isLoop: boolean;
  } | null;
  reverbPresetId?: string;
  voiceAudioBlobUrl?: string | null;
  mergedAudioBlobUrl?: string | null;
  generationMode?: 'manual' | 'auto';
}

export interface RestoredProjectFromZip {
  projectMeta: SavedStudioProject;
  restoredVoiceAudioUrl?: string;
  restoredBgMusicUrl?: string;
  restoredMergedAudioUrl?: string;
  summary: {
    filesCount: number;
    hasVoiceAudio: boolean;
    hasBgMusic: boolean;
    hasMergedAudio: boolean;
    wordCount: number;
  };
}

class ProjectZipPackageService {
  /**
   * Helper: fetches a blob or URL and returns an ArrayBuffer
   */
  private async fetchAudioBuffer(url: string): Promise<ArrayBuffer | null> {
    try {
      const response = await fetch(url);
      if (!response.ok) return null;
      return await response.arrayBuffer();
    } catch (err) {
      console.warn('Could not fetch audio buffer for zip packaging:', err);
      return null;
    }
  }

  /**
   * Exports full project bundle as a downloadable .zip archive
   */
  async exportProjectToZip(payload: ExportProjectZipPayload): Promise<Blob> {
    const zip = new JSZip();
    const timestamp = Date.now();
    const isAr = payload.appLang === 'ar';
    const dateStr = new Date(timestamp).toISOString().split('T')[0];
    const safeTitle = (payload.title || 'Studio_Project').replace(/[^a-zA-Z0-9_\u0600-\u06FF\-]/g, '_');

    // 1. Prepare structured project JSON
    const wordCount = (payload.processedText || payload.inputText || '').trim().split(/\s+/).filter(Boolean).length;
    
    const projectMetadata: SavedStudioProject = {
      id: `proj_${timestamp}`,
      title: payload.title || (isAr ? 'مشروع استوديو HFD' : 'Projet HFD Studio'),
      inputText: payload.inputText,
      processedText: payload.processedText,
      dialectId: payload.dialectId,
      voiceType: payload.voiceType,
      gender: payload.gender,
      voiceName: payload.voiceName,
      fieldId: payload.fieldId,
      voiceControls: payload.voiceControls,
      appLang: payload.appLang,
      createdAt: timestamp,
      updatedAt: timestamp,
      wordCount,
      notes: payload.notes || '',
      reverbPresetId: payload.reverbPresetId,
      backgroundTrack: payload.backgroundTrack ? {
        id: payload.backgroundTrack.id,
        name: payload.backgroundTrack.name,
        url: '', // will be re-bound from embedded audio file on import
        volume: payload.backgroundTrack.volume,
        isLoop: payload.backgroundTrack.isLoop
      } : undefined,
      generationMode: payload.generationMode || 'manual'
    };

    zip.file('project.json', JSON.stringify(projectMetadata, null, 2));

    // 2. Text documents
    zip.file('draft_source.txt', payload.inputText || '');
    zip.file('script_manuscript.txt', payload.processedText || payload.inputText || '');

    // 3. Audio folder
    const audioFolder = zip.folder('audio');

    // Embed Voice Audio if available
    if (payload.voiceAudioBlobUrl && audioFolder) {
      const voiceBuffer = await this.fetchAudioBuffer(payload.voiceAudioBlobUrl);
      if (voiceBuffer) {
        audioFolder.file('voice_recording.wav', voiceBuffer);
      }
    }

    // Embed Background Music if available
    if (payload.backgroundTrack?.url && audioFolder) {
      const bgBuffer = await this.fetchAudioBuffer(payload.backgroundTrack.url);
      if (bgBuffer) {
        audioFolder.file('background_track.wav', bgBuffer);
      }
    }

    // Embed Merged Master Audio if available
    if (payload.mergedAudioBlobUrl && audioFolder) {
      const mergedBuffer = await this.fetchAudioBuffer(payload.mergedAudioBlobUrl);
      if (mergedBuffer) {
        audioFolder.file('master_production.wav', mergedBuffer);
      }
    }

    // 4. Human-readable README documentation
    const readmeContent = isAr ? `
========================================================================
HFD STUDIO — حزمة تصدير المشروع الكاملة (.ZIP)
========================================================================
عنوان المشروع: ${projectMetadata.title}
تاريخ التصدير: ${new Date(timestamp).toLocaleString('ar-SA')}
عدد الكلمات: ${wordCount} كلمة
المؤدي الصوتي: ${payload.voiceName} (${payload.gender} - ${payload.voiceType})
اللهجة المحددة: ${payload.dialectTitle || payload.dialectId}
المجال الإذاعي: ${payload.fieldTitle || payload.fieldId}
نمط التوليد: ${payload.generationMode === 'auto' ? 'تلقائي ذكي (Auto-Pilot)' : 'يدوي / ذاتي (Manual)'}

معايير هندسة الصوت:
- الدفء الصوتي (Temp): ${payload.voiceControls.temp}
- الشحنة العاطفية (Emotion): ${payload.voiceControls.emotion}
- سرعة الإلقاء (Speed): ${payload.voiceControls.speed}
- الرخامة والعمق (Depth): ${payload.voiceControls.depth}
- طبقة الصوت (Pitch): ${payload.voiceControls.pitch}
- المعالجة الدرامية (Drama): ${payload.voiceControls.drama}
- صدى الغرفة (Reverb): ${payload.reverbPresetId || 'افتراضي'}

محتويات الحزمة:
1. project.json: البيانات الهيكلية الكاملة للمشروع لإعادة رفعه في الاستوديو.
2. draft_source.txt: المسودة الأصلية غير المعالجة.
3. script_manuscript.txt: مخطوطة الأداء النهائية مع علامات الترقيم وتوجيهات النطق.
4. audio/: يحتوي على التسجيل الصوتي، والمؤثرات، والمزيج النهائي (إن وجد).

* يمكنك سحب وإفلات هذا الملف (.zip) أو استيراده في استوديو HFD لاستئناف العمل فوراً بكافة إعداداته وأصواته.
========================================================================
` : `
========================================================================
HFD STUDIO — PACKAGE COMPLET DU PROJET (.ZIP)
========================================================================
Titre du projet : ${projectMetadata.title}
Date d'export : ${new Date(timestamp).toLocaleString()}
Nombre de mots : ${wordCount}
Comédien vocal : ${payload.voiceName} (${payload.gender} - ${payload.voiceType})
Dialecte : ${payload.dialectTitle || payload.dialectId}
Mode de génération : ${payload.generationMode === 'auto' ? 'Automatique (Auto-Pilot)' : 'Manuel'}

Contenu du package :
1. project.json : Configuration complète pour réimportation instantanée.
2. draft_source.txt : Brouillon initial.
3. script_manuscript.txt : Manuscrit de production avec balises.
4. audio/ : Pistes voix, musique de fond et master final.
========================================================================
`;

    zip.file('README.txt', readmeContent.trim());

    // Generate zip blob
    const zipBlob = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });

    // Save through unified file save service
    await fileSaveService.saveFile({
      blob: zipBlob,
      baseName: `HFD_${safeTitle}_${dateStr}`,
      ext: 'zip',
      kind: 'backup',
      mimeType: 'application/zip'
    });

    return zipBlob;
  }

  /**
   * Imports and unpacks a .zip project bundle, restoring all texts, parameters, and audio files
   */
  async importProjectFromZip(file: File): Promise<RestoredProjectFromZip> {
    const zip = await JSZip.loadAsync(file);

    // 1. Read project.json
    const projectJsonFile = zip.file('project.json');
    if (!projectJsonFile) {
      throw new Error('الملف المضغوط لا يحتوي على ملف project.json التابع لاستوديو HFD.');
    }

    const projectJsonText = await projectJsonFile.async('text');
    let projectMeta: SavedStudioProject;
    try {
      projectMeta = JSON.parse(projectJsonText);
    } catch {
      throw new Error('فشل قراءة بيانات project.json في الحزمة المضغوطة.');
    }

    // 2. Read draft & manuscript if not in JSON or as fallback
    const draftFile = zip.file('draft_source.txt');
    if (draftFile && !projectMeta.inputText) {
      projectMeta.inputText = await draftFile.async('text');
    }

    const manuscriptFile = zip.file('script_manuscript.txt');
    if (manuscriptFile && !projectMeta.processedText) {
      projectMeta.processedText = await manuscriptFile.async('text');
    }

    let restoredVoiceAudioUrl: string | undefined;
    let restoredBgMusicUrl: string | undefined;
    let restoredMergedAudioUrl: string | undefined;

    // 3. Extract audio files
    const voiceAudioFile = zip.file('audio/voice_recording.wav') || zip.file('voice_recording.wav');
    if (voiceAudioFile) {
      const voiceArrayBuffer = await voiceAudioFile.async('arraybuffer');
      const blob = new Blob([voiceArrayBuffer], { type: 'audio/wav' });
      restoredVoiceAudioUrl = URL.createObjectURL(blob);
      projectMeta.audioBlobUrl = restoredVoiceAudioUrl;
    }

    const bgMusicFile = zip.file('audio/background_track.wav') || zip.file('background_track.wav');
    if (bgMusicFile) {
      const bgArrayBuffer = await bgMusicFile.async('arraybuffer');
      const blob = new Blob([bgArrayBuffer], { type: 'audio/wav' });
      restoredBgMusicUrl = URL.createObjectURL(blob);
      if (projectMeta.backgroundTrack) {
        projectMeta.backgroundTrack.url = restoredBgMusicUrl;
      } else {
        projectMeta.backgroundTrack = {
          id: `restored_bg_${Date.now()}`,
          name: 'الموسيقى المستعادة من الأرشيف',
          url: restoredBgMusicUrl,
          volume: 0.35,
          isLoop: true
        };
      }
    }

    const masterFile = zip.file('audio/master_production.wav') || zip.file('master_production.wav');
    if (masterFile) {
      const masterArrayBuffer = await masterFile.async('arraybuffer');
      const blob = new Blob([masterArrayBuffer], { type: 'audio/wav' });
      restoredMergedAudioUrl = URL.createObjectURL(blob);
      projectMeta.mergedAudioUrl = restoredMergedAudioUrl;
    }

    const wordCount = (projectMeta.processedText || projectMeta.inputText || '').trim().split(/\s+/).filter(Boolean).length;

    return {
      projectMeta,
      restoredVoiceAudioUrl,
      restoredBgMusicUrl,
      restoredMergedAudioUrl,
      summary: {
        filesCount: Object.keys(zip.files).length,
        hasVoiceAudio: !!restoredVoiceAudioUrl,
        hasBgMusic: !!restoredBgMusicUrl,
        hasMergedAudio: !!restoredMergedAudioUrl,
        wordCount
      }
    };
  }
}

export const projectZipPackageService = new ProjectZipPackageService();
