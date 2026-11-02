/**
 * PhoneticService:
 * Manages phonetic spelling annotations for difficult words, scientific terms,
 * and foreign proper nouns to ensure exact pronunciation by the Gemini AI voice model.
 */

export interface PhoneticPreset {
  id: string;
  original: string;
  phonetic: string;
  category: 'medical' | 'science' | 'names' | 'tech';
  categoryLabelAr: string;
  categoryLabelFr: string;
  descriptionAr: string;
  descriptionFr: string;
}

export interface ExtractedPhoneticItem {
  id: string;
  originalWord: string;
  phoneticSpelling: string;
  rawMatch: string;
  index: number;
}

export const PHONETIC_PRESETS: PhoneticPreset[] = [
  // MEDICAL & BIO (طب وبيولوجيا)
  {
    id: 'cortisol',
    original: 'الكورتيزول',
    phonetic: 'الكُورْتِيزُول',
    category: 'medical',
    categoryLabelAr: 'طب وبيولوجيا',
    categoryLabelFr: 'Médical & Bio',
    descriptionAr: 'هرمون التوتر وضغط الدم الكظري',
    descriptionFr: 'Hormone stéroïde du stress'
  },
  {
    id: 'mitochondria',
    original: 'الميتوكوندريا',
    phonetic: 'المِيتُوكُونْدِرْيَا',
    category: 'medical',
    categoryLabelAr: 'طب وبيولوجيا',
    categoryLabelFr: 'Médical & Bio',
    descriptionAr: 'عضيات إنتاج طاقة الخلية الحيوية',
    descriptionFr: 'Centrale énergétique cellulaire'
  },
  {
    id: 'oxytocin',
    original: 'الأوكسيتوسين',
    phonetic: 'الأُوكْسِيتُوسِين',
    category: 'medical',
    categoryLabelAr: 'طب وبيولوجيا',
    categoryLabelFr: 'Médical & Bio',
    descriptionAr: 'هرمون الترابط العاطفي والولادة',
    descriptionFr: 'Hormone de l\'attachement'
  },
  {
    id: 'dopamine',
    original: 'الدوبامين',
    phonetic: 'الدُّوبَامِين',
    category: 'medical',
    categoryLabelAr: 'طب وبيولوجيا',
    categoryLabelFr: 'Médical & Bio',
    descriptionAr: 'الناقل العصبي للمكافأة والشغف',
    descriptionFr: 'Neurotransmetteur de la motivation'
  },
  {
    id: 'serotonin',
    original: 'السيروتونين',
    phonetic: 'السِّيرُوتُونِين',
    category: 'medical',
    categoryLabelAr: 'طب وبيولوجيا',
    categoryLabelFr: 'Médical & Bio',
    descriptionAr: 'ناقل عصبي مسؤول عن ضبط المزاج',
    descriptionFr: 'Régulateur de l\'humeur'
  },
  {
    id: 'paracetamol',
    original: 'الباراسيتامول',
    phonetic: 'البَارَاسِيتَامُول',
    category: 'medical',
    categoryLabelAr: 'طب وبيولوجيا',
    categoryLabelFr: 'Médical & Bio',
    descriptionAr: 'مسكن آلام وخافض حرارة شائع',
    descriptionFr: 'Antalgique et antipyrétique'
  },

  // SCIENCE & PHYSICS (علوم وفيزياء)
  {
    id: 'dna',
    original: 'DNA',
    phonetic: 'دِي إِنْ إِيه',
    category: 'science',
    categoryLabelAr: 'علوم وفيزياء',
    categoryLabelFr: 'Sciences & Physique',
    descriptionAr: 'الحمض النووي الريبوزي منقوص الأكسجين',
    descriptionFr: 'Acide désoxyribonucléique'
  },
  {
    id: 'rna',
    original: 'RNA',
    phonetic: 'آرْ إِنْ إِيه',
    category: 'science',
    categoryLabelAr: 'علوم وفيزياء',
    categoryLabelFr: 'Sciences & Physique',
    descriptionAr: 'الحمض النووي الريبوزي الناقل',
    descriptionFr: 'Acide ribonucléique'
  },
  {
    id: 'quantum',
    original: 'كوانتم',
    phonetic: 'كْوَانْتُوم',
    category: 'science',
    categoryLabelAr: 'علوم وفيزياء',
    categoryLabelFr: 'Sciences & Physique',
    descriptionAr: 'ميكانيكا الكم والفيزياء الذرية',
    descriptionFr: 'Physique quantique'
  },
  {
    id: 'hydrochloric',
    original: 'هيدروكلوريك',
    phonetic: 'هَيْدْرُوكْلُورِيك',
    category: 'science',
    categoryLabelAr: 'علوم وفيزياء',
    categoryLabelFr: 'Sciences & Physique',
    descriptionAr: 'حمض كلوريد الهيدروجين المركز',
    descriptionFr: 'Acide chlorhydrique'
  },

  // PROPER NAMES (أسماء أعلام وفلاسفة)
  {
    id: 'schrodinger',
    original: 'Schrödinger',
    phonetic: 'شْرُودِنْغَر',
    category: 'names',
    categoryLabelAr: 'أسماء أعلام',
    categoryLabelFr: 'Noms Propres',
    descriptionAr: 'إرفين شرودنغر، فيزيائي نوبل النمساوي',
    descriptionFr: 'Erwin Schrödinger, physicien'
  },
  {
    id: 'nietzsche',
    original: 'Nietzsche',
    phonetic: 'نِيتْشَه',
    category: 'names',
    categoryLabelAr: 'أسماء أعلام',
    categoryLabelFr: 'Noms Propres',
    descriptionAr: 'فريدريش نيتشه، الفيلسوف الألماني',
    descriptionFr: 'Friedrich Nietzsche, philosophe'
  },
  {
    id: 'einstein',
    original: 'Einstein',
    phonetic: 'آيْنْشْتَايْن',
    category: 'names',
    categoryLabelAr: 'أسماء أعلام',
    categoryLabelFr: 'Noms Propres',
    descriptionAr: 'ألبرت أينشتاين، واضع النسبية',
    descriptionFr: 'Albert Einstein, théoricien'
  },
  {
    id: 'khwarizmi',
    original: 'الخوارزمي',
    phonetic: 'الخُوَارِزْمِيّ',
    category: 'names',
    categoryLabelAr: 'أسماء أعلام',
    categoryLabelFr: 'Noms Propres',
    descriptionAr: 'محمد بن موسى الخوارزمي، مؤسس الجبر',
    descriptionFr: 'Père de l\'algèbre et des algorithmes'
  },

  // TECH & AI (تقنية ومصطلحات معاصرة)
  {
    id: 'chatgpt',
    original: 'ChatGPT',
    phonetic: 'تْشَاتْ جِي بِي تِي',
    category: 'tech',
    categoryLabelAr: 'تقنية وبرمجيات',
    categoryLabelFr: 'Technologie & IA',
    descriptionAr: 'نموذج محادثة ذكاء اصطناعي توليدي',
    descriptionFr: 'Modèle de langage conversationnel'
  },
  {
    id: 'algorithm',
    original: 'خوارزمية',
    phonetic: 'أَلْغُورِيثِمْ',
    category: 'tech',
    categoryLabelAr: 'تقنية وبرمجيات',
    categoryLabelFr: 'Technologie & IA',
    descriptionAr: 'خوارزمية حسابية برمجية متسلسلة',
    descriptionFr: 'Algorithme informatique'
  },
  {
    id: 'blockchain',
    original: 'Blockchain',
    phonetic: 'بْلُوكْ تْشِين',
    category: 'tech',
    categoryLabelAr: 'تقنية وبرمجيات',
    categoryLabelFr: 'Technologie & IA',
    descriptionAr: 'سلسلة الكتل وقواعد البيانات الموزعة',
    descriptionFr: 'Chaîne de blocs distribuée'
  }
];

class PhoneticService {
  /**
   * Scans text to find existing phonetic annotations in the format:
   * "OriginalWord (PhoneticPronunciation)" or standalone "(PhoneticPronunciation)"
   */
  extractPhoneticAnnotations(text: string): ExtractedPhoneticItem[] {
    if (!text) return [];
    const items: ExtractedPhoneticItem[] = [];

    // Regex matching: (Word optionally before) + (bracket content)
    // Matches e.g.: "الكورتيزول (الكُورْتِيزُول)" or "DNA (دِي إِنْ إِيه)"
    const regex = /([\u0600-\u06FF\w\-\.]+)?\s*\(([\u0600-\u06FF\w\s\u064B-\u065F\-\.]+)\)/g;
    let match;

    while ((match = regex.exec(text)) !== null) {
      const originalWord = (match[1] || '').trim();
      const phoneticSpelling = (match[2] || '').trim();

      // Skip if content is just a regular number like (1) or (2) or empty
      if (/^\d+$/.test(phoneticSpelling) || !phoneticSpelling) {
        continue;
      }

      items.push({
        id: `phonetic_${match.index}`,
        originalWord: originalWord || phoneticSpelling,
        phoneticSpelling,
        rawMatch: match[0],
        index: match.index
      });
    }

    return items;
  }

  /**
   * Adds or replaces a phonetic annotation in the text.
   * If originalWord exists in text without brackets, replaces it with "originalWord (phoneticSpelling)".
   * If it already has brackets, updates the inside.
   * If originalWord not found, appends "originalWord (phoneticSpelling)".
   */
  applyPhoneticAnnotation(
    text: string, 
    originalWord: string, 
    phoneticSpelling: string
  ): { updatedText: string; count: number } {
    if (!text || !originalWord || !phoneticSpelling) {
      return { updatedText: text, count: 0 };
    }

    const cleanOrig = originalWord.trim();
    const cleanPhonetic = phoneticSpelling.trim();
    const replacement = `${cleanOrig} (${cleanPhonetic})`;
    const escapedOrig = cleanOrig.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // حدود الكلمة بحروف يونيكود (\b لا تعمل مع العربية)؛ الحرف السابق يُلتقط ويُعاد (بلا lookbehind)
    // 1) تحديث نطق موجود: كلمة (نطق قديم)
    let count = 0;
    const existing = new RegExp(`(^|[^\\p{L}\\p{N}_])${escapedOrig}\\s*\\([^)]+\\)`, 'gu');
    let updatedText = text.replace(existing, (_m, pre) => { count++; return `${pre}${replacement}`; });
    if (count > 0) return { updatedText, count };

    // 2) إضافة النطق بعد كل ورود كامل للكلمة
    const standalone = new RegExp(`(^|[^\\p{L}\\p{N}_])${escapedOrig}(?![\\p{L}\\p{N}_])`, 'gu');
    updatedText = text.replace(standalone, (_m, pre) => { count++; return `${pre}${replacement}`; });
    if (count > 0) return { updatedText, count };

    // 3) غير موجودة: لا نُلحقها بآخر النص (كانت تُقرأ في نهاية التعليق)؛ count = 0 ليُبلَّغ المستخدم
    return { updatedText: text, count: 0 };
  }

  /**
   * Removes phonetic parentheses for a given word, leaving only originalWord
   */
  removePhoneticAnnotation(text: string, originalWord: string): string {
    const escaped = originalWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Match "original (phonetic)" -> replace with "original"
    const regex = new RegExp(`${escaped}\\s*\\([^)]+\\)`, 'g');
    return text.replace(regex, originalWord);
  }

  /**
   * Transforms text for speech preview or speech synthesis fallback
   * by substituting "Word (Phonetic)" with "Phonetic" so the engine reads the phonetic guide.
   */
  renderTextForSpeechPreview(text: string): string {
    if (!text) return '';
    // Replace: "Word (Phonetic)" -> "Phonetic"
    return text.replace(/([\u0600-\u06FF\w\-\.]+)\s*\(([\u0600-\u06FF\w\s\u064B-\u065F\-\.]+)\)/g, '$2');
  }
}

export const phoneticService = new PhoneticService();
