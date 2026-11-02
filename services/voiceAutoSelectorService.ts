import { VoiceControls } from '../types';

export interface AutoVoiceRecommendation {
  dialectId: string;
  dialectTitleAr: string;
  dialectTitleFr: string;
  voiceName: string;
  voiceType: string;
  gender: string;
  fieldId: string;
  fieldTitleAr: string;
  fieldTitleFr: string;
  controls: VoiceControls;
  reverbPresetId: string;
  suggestedEmotion: string;
  reasonAr: string;
  reasonFr: string;
  matchedTags: string[];
  confidenceScore: number; // 0 - 100
}

class VoiceAutoSelectorService {
  /**
   * Analyzes text characteristics (language, keywords, punctuation, style)
   * and automatically deduces the ideal voice persona, settings, and dialect.
   */
  analyzeAndSelectVoice(text: string, currentLang?: 'ar' | 'fr'): AutoVoiceRecommendation {
    const raw = (text || '').trim();
    const isFrench = currentLang === 'fr' || (raw.length > 10 && /[a-zA-Z]{5,}/.test(raw.slice(0, 80)));

    if (!raw) {
      // Default fallback
      return {
        dialectId: isFrench ? 'french' : 'fusha',
        dialectTitleAr: isFrench ? 'الفرنسية الأدبية' : 'الفصحى التراثية الرصينة',
        dialectTitleFr: isFrench ? 'Français Littéraire' : 'Arabe Classique (Fusha)',
        voiceName: isFrench ? 'Kore (Élégante)' : 'طارق (الراوي الحكيم)',
        voiceType: 'بالغ',
        gender: isFrench ? 'أنثى' : 'ذكر',
        fieldId: 'doc',
        fieldTitleAr: 'وثائقي ومعرفي',
        fieldTitleFr: 'Documentaire & Savoir',
        controls: {
          temp: '0.80',
          emotion: '0.75',
          speed: '1.00',
          depth: '0.85',
          pitch: '0.95',
          drama: '0.70'
        },
        reverbPresetId: 'recording_studio',
        suggestedEmotion: 'وقار وهدوء',
        reasonAr: 'إعدادات متوازنة مناسبة للقراءة الوثائقية والسرد العام.',
        reasonFr: 'Configuration équilibrée pour narration générale.',
        matchedTags: ['وثائقي', 'عام'],
        confidenceScore: 75
      };
    }

    const lower = raw.toLowerCase();

    // 1. ISLAMIC / SPIRITUAL / SACRED
    const islamicKeywords = ['قال رسول الله', 'صلى الله عليه', 'سبحان الله', 'القرآن', 'الحديث', 'الصحابة', 'رضي الله عنه', 'الإيمان', 'الجنة', 'النار', 'النبي', 'الخشوع', 'allah', 'prophète', 'hadith', 'coran', 'foi', 'spiritualité'];
    const islamicMatches = islamicKeywords.filter(k => lower.includes(k));
    if (islamicMatches.length > 0) {
      return {
        dialectId: 'fusha',
        dialectTitleAr: 'الفصحى التراثية الرصينة',
        dialectTitleFr: 'Arabe Classique Solennel',
        voiceName: 'طارق (الراوي الحكيم)',
        voiceType: 'بالغ',
        gender: 'ذكر',
        fieldId: 'islamic',
        fieldTitleAr: 'سرد روحي وأحاديث شريفة',
        fieldTitleFr: 'Récits Spirituels & Solennels',
        controls: {
          temp: '0.90',
          emotion: '0.85',
          speed: '0.90',
          depth: '0.95',
          pitch: '0.90',
          drama: '0.85'
        },
        reverbPresetId: 'sacred_mosque',
        suggestedEmotion: 'خشوع ووقار روحي',
        reasonAr: `تم رصد ألفاظ دينية وروحية (${islamicMatches.slice(0, 2).join('، ')}). تم اختيار صوت فصيح عميق ورخيم بنبرة إيمانية جليلة وصدى هادئ.`,
        reasonFr: 'Texte à tonalité spirituelle. Voix posée, profonde et solennelle sélectionnée.',
        matchedTags: ['روحي', 'خشوع', 'وقار'],
        confidenceScore: 95
      };
    }

    // 2. SATIRICAL / COMEDIC / SARCASTIC
    const satireKeywords = ['سخرية', 'تهكم', 'مضحك', 'كاريكاتير', 'أهكذا', 'يا حسرة', 'مهزلة', 'مسكين', 'نكتة', 'سخيف', 'ironie', 'sarcastique', 'drôle', 'ridicule', 'farce'];
    const satireMatches = satireKeywords.filter(k => lower.includes(k));
    const hasSatireTilde = raw.includes('~');
    if (satireMatches.length > 0 || hasSatireTilde || raw.includes('[نبرة ساخرة~]')) {
      return {
        dialectId: isFrench ? 'french' : 'moroccan',
        dialectTitleAr: isFrench ? 'الفرنسية الأدبية الساخرة' : 'الدارجة المغربية الساخرة',
        dialectTitleFr: isFrench ? 'Français Ironique' : 'Darija Marocaine Piquante',
        voiceName: isFrench ? 'Puck (Ironique)' : 'سي البشير (الحكواتي الساخر)',
        voiceType: 'شخصية',
        gender: 'ذكر',
        fieldId: 'satire',
        fieldTitleAr: 'نقد اجتماعي وتهكم ساخر',
        fieldTitleFr: 'Satire & Humour Noir',
        controls: {
          temp: '0.65',
          emotion: '0.85',
          speed: '1.10',
          depth: '0.70',
          pitch: '1.05',
          drama: '0.80'
        },
        reverbPresetId: 'radio_broadcast',
        suggestedEmotion: 'تهكم وابتسامة صوتية ساخرة',
        reasonAr: 'تم رصد نبرة تهكمية ونقدية. تم اختيار خامة صوتية مرنة وذكية بإيقاع رشيق وسخرية مبطنة.',
        reasonFr: 'Style satirique détecté. Voix piquante et dynamique.',
        matchedTags: ['سخرية', 'تهكم', 'نقد'],
        confidenceScore: 90
      };
    }

    // 3. SCIENTIFIC / MEDICAL / TECH
    const scienceKeywords = ['الكورتيزول', 'الميتوكوندريا', 'خلايا', 'جينات', 'دماغ', 'أبحاث', 'دراسة', 'هرمون', 'فيزياء', 'dna', 'rna', 'chatgpt', 'scientifique', 'cellule', 'médecine', 'recherche', 'cerveau', 'technologie'];
    const scienceMatches = scienceKeywords.filter(k => lower.includes(k));
    if (scienceMatches.length > 0) {
      return {
        dialectId: isFrench ? 'french' : 'fusha',
        dialectTitleAr: isFrench ? 'الفرنسية الأكاديمية' : 'الفصحى العلمية المعاصرة',
        dialectTitleFr: isFrench ? 'Français Académique' : 'Fusha Scientifique',
        voiceName: isFrench ? 'Kore (Érudite)' : 'أميرة (الوثائقية الرصينة)',
        voiceType: 'بالغة',
        gender: 'أنثى',
        fieldId: 'science',
        fieldTitleAr: 'علمي وطبي متخصص',
        fieldTitleFr: 'Scientifique & Médical',
        controls: {
          temp: '0.70',
          emotion: '0.60',
          speed: '1.00',
          depth: '0.80',
          pitch: '1.00',
          drama: '0.50'
        },
        reverbPresetId: 'recording_studio',
        suggestedEmotion: 'رصانة واحترافية ووضوح مخارج الحروف',
        reasonAr: `تم كشف مصطلحات علمية وطبية (${scienceMatches.slice(0, 2).join('، ')}). تم ضبط مخارج الحروف ووتيرة مستقرة لإيصال المعلومات بدقة.`,
        reasonFr: 'Termes scientifiques et médicaux détectés. Diction claire et posée.',
        matchedTags: ['علمي', 'طبي', 'دقيق'],
        confidenceScore: 92
      };
    }

    // 4. DRAMATIC / CINEMATIC / SUSPENSE
    const dramaKeywords = ['فجأة', 'صرخ', 'ظلام', 'خوف', 'رعب', 'سكون', 'دموع', 'انفجار', 'موت', 'معركة', 'حرب', 'ténèbres', 'mystère', 'dramatique', 'angoisse', 'bataille', 'cri'];
    const dramaMatches = dramaKeywords.filter(k => lower.includes(k));
    const hasExclamation = raw.includes('!');
    if (dramaMatches.length >= 2 || hasExclamation || raw.includes('[وقفة درامية...]')) {
      return {
        dialectId: isFrench ? 'french' : 'fusha',
        dialectTitleAr: isFrench ? 'الفرنسية السينمائية' : 'الفصحى الدرامية السينمائية',
        dialectTitleFr: isFrench ? 'Français Dramatique' : 'Fusha Dramatique',
        voiceName: isFrench ? 'Charon (Sombre)' : 'صخر (الصوت الجهوري الدرامي)',
        voiceType: 'بالغ',
        gender: 'ذكر',
        fieldId: 'drama',
        fieldTitleAr: 'درامي وسينمائي مشحون',
        fieldTitleFr: 'Cinématique & Suspense',
        controls: {
          temp: '0.85',
          emotion: '0.95',
          speed: '0.95',
          depth: '0.95',
          pitch: '0.85',
          drama: '0.95'
        },
        reverbPresetId: 'warm_hall',
        suggestedEmotion: 'توتر درامي وتشويق قوي',
        reasonAr: 'تم رصد شحنة درامية عالية ومفردات تصاعدية. تم تفعيل خامة صوتية ملحمية مع عمق صوتي مضخم.',
        reasonFr: 'Tension dramatique forte détectée. Voix cinématique choisie.',
        matchedTags: ['دراما', 'تشويق', 'سينمائي'],
        confidenceScore: 88
      };
    }

    // 5. COMMERCIAL / ADS / PROMO
    const adKeywords = ['احصل الآن', 'خصم', 'عروض', 'تخفيضات', 'سارع', 'مجاناً', 'تسوق', 'promo', 'offre', 'exclusif', 'achetez', 'gratuit', 'remise'];
    const adMatches = adKeywords.filter(k => lower.includes(k));
    if (adMatches.length > 0) {
      return {
        dialectId: isFrench ? 'french' : 'gulf',
        dialectTitleAr: isFrench ? 'الفرنسية الترويجية' : 'الخليجية الإعلانية الحيوية',
        dialectTitleFr: isFrench ? 'Français Promo' : 'Arabe du Golfe Publicitaire',
        voiceName: isFrench ? 'Zephyr (Dynamique)' : 'زياد (المتحمس الإعلاني)',
        voiceType: 'شاب',
        gender: 'ذكر',
        fieldId: 'ads',
        fieldTitleAr: 'إعلاني وترويجي ديناميكي',
        fieldTitleFr: 'Publicitaire & Promo',
        controls: {
          temp: '0.85',
          emotion: '0.90',
          speed: '1.15',
          depth: '0.75',
          pitch: '1.05',
          drama: '0.65'
        },
        reverbPresetId: 'radio_broadcast',
        suggestedEmotion: 'حماس وتشجيع وطاقة متدفقة',
        reasonAr: 'تم رصد عبارات ترويجية وعروض. تم اختيار وتيرة سريعة وطاقة صوتية جاذبة للانتباه.',
        reasonFr: 'Contenu publicitaire et promotionnel détecté. Voix énergique.',
        matchedTags: ['إعلاني', 'حماسي', 'تسويق'],
        confidenceScore: 89
      };
    }

    // 6. DEFAULT STORYTELLER
    return {
      dialectId: isFrench ? 'french' : 'fusha',
      dialectTitleAr: isFrench ? 'الفرنسية الأدبية السردية' : 'الفصحى السردية الدافئة',
      dialectTitleFr: isFrench ? 'Français Narratif' : 'Arabe Classique Narratif',
      voiceName: isFrench ? 'Kore (Narratrice)' : 'طارق (الراوي الحكيم)',
      voiceType: 'بالغ',
      gender: 'ذكر',
      fieldId: 'story',
      fieldTitleAr: 'سرد قصصي وروايات',
      fieldTitleFr: 'Romans & Narration',
      controls: {
        temp: '0.85',
        emotion: '0.80',
        speed: '1.00',
        depth: '0.85',
        pitch: '0.95',
        drama: '0.75'
      },
      reverbPresetId: 'recording_studio',
      suggestedEmotion: 'دفء سردي وإيقاع حكواتي مشوق',
      reasonAr: 'تم تحليل النص كسرد قصصي روائي عام. تم تطبيق نبرة حكواتية دافئة بإيقاع متزن.',
      reasonFr: 'Narration générale littéraire. Voix chaleureuse appliquée.',
      matchedTags: ['سرد', 'رواية', 'حكاية'],
      confidenceScore: 82
    };
  }
}

export const voiceAutoSelectorService = new VoiceAutoSelectorService();
