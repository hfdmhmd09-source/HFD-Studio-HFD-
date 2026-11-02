// ============================================================================
// HFD Studio - Localization & Translation Dictionary (المطور الموحد v10)
// تحديث شامل لشاشات نصوص الستوري بورد وتوليد الصور لتطابق الفرز الزمني الديناميكي
// متوافق بنسبة 100% مع محركات الأداء الفائق ومنع التداخل البصري
// ============================================================================

export type Language = 'ar' | 'fr' | 'en';

export interface TranslationDictionary {
  appName: string;
  appBadge: string;
  lightMode: string;
  darkMode: string;
  
  // Section 1
  sec1Title: string;
  sec1LongTextBadge: string;
  placeholderText: string;
  wordCount: string;
  charCount: string;
  pasteBtn: string;
  copyBtn: string;
  copiedBtn: string;
  translateBtn: string;
  translatingBtn: string;
  generateImageBtn: string;
  generatingImageBtn: string;
  clearBtn: string;
  composeDialogueBtn: string;
  ocrCameraBtn: string;
  importFileBtn: string;
  youtubeBtn: string;
  youtubeTranscribingBtn: string;
  multiPlatformBtn: string;
  multiPlatformTranscribingBtn: string;
  dialectLabel: string;
  dialects: {
    ar_standard: string;
    ar_morocco: string;
    ar_egypt: string;
    ar_saudi: string;
    fr: string;
    en: string;
    nl_be: string;
    ai_auto: string;
  };
  translateTargets: {
    title: string;
    ar_standard: string;
    ar_morocco: string;
    ar_egypt: string;
    ar_saudi: string;
    fr: string;
    en: string;
    nl_be: string;
  };

  // YouTube / Multi-Platform Modal
  youtubeModal: {
    title: string;
    subtitle: string;
    inputLabel: string;
    placeholder: string;
    helpText: string;
    cancelBtn: string;
    submitBtn: string;
    transcribingStatus: string;
  };

  // Section 2
  sec2Title: string;
  sec2Badge: string;
  speedLabel: string;
  speedSlow: string;
  speedNormal: string;
  speedFast: string;
  speedDynamic: string;
  enthusiasmLabel: string;
  enthusiasmCalm: string;
  enthusiasmBalanced: string;
  enthusiasmHigh: string;
  voiceDepthLabel: string;
  depthNatural: string;
  depthBalanced: string;
  depthCinematic: string;
  autoMusicToggleTitle: string;
  autoMusicToggleDesc: string;
  autoMusicToggleOn: string;
  autoMusicToggleOff: string;
  bgMusicOptions: {
    auto: string;
    none: string;
    documentary: string;
    promo: string;
    story: string;
  };
  generateVoiceBtn: string;
  generatingVoiceBtn: string;

  // Section 3
  sec3Title: string;
  sec3ReadyBadge: string;
  loadingTitle: string;
  stepAnalysis: string;
  stepVoice: string;
  stepDSP: string;
  stepMusic: string;
  videoExportingBanner: string;
  emptyPlayerText: string;
  sceneCardTitle: string;
  sceneCardBadge: string;
  sceneAlbumTitle: string;
  swipeHint: string;
  downloadSceneImg: string;
  downloadAllScenes: string;
  resetScenesBtn: string;
  exportMp3: string;
  exportMp3Desc: string;
  exportWav: string;
  exportWavDesc: string;
  exportVideo: string;
  exportVideoDesc: string;
  previewBtn: string;
  previewBtnDesc: string;
  previewModalTitle: string;
  previewModalDesc: string;
  exportTxt: string;
  exportTxtDesc: string;
  exportSrt: string;
  exportSrtDesc: string;
  retryBtn: string;

  // Microphone recording
  micRecording: string;
  micTranscribing: string;
  micRecordBtnTitle: string;
  micRecordStopTitle: string;
  toastMicStart: string;
  toastMicSuccess: string;
  toastMicError: string;

  // Audio Effects Suite
  effectsSuiteTitle: string;
  effectsSuiteDesc: string;
  effectReverb: string;
  effectReverbDesc: string;
  effectBassBoost: string;
  effectBassBoostDesc: string;
  effectVocalClarity: string;
  effectVocalClarityDesc: string;
  effectEloquenceEnhancer: string;
  effectEloquenceEnhancerDesc: string;

  // Modal Dialogue
  modalTitle: string;
  modalSubtitle: string;
  modalDialectLabel: string;
  modalTopicLabel: string;
  modalTopicPlaceholder: string;
  modalSuggestionsLabel: string;
  modalCancelBtn: string;
  modalGenerateBtn: string;
  modalGeneratingBtn: string;
  suggestions: {
    dramaTitle: string;
    dramaText: string;
    podcastTitle: string;
    podcastText: string;
    promoTitle: string;
    promoText: string;
    heritageTitle: string;
    heritageText: string;
  };

  // Toast Notifications
  toastCopied: string;
  toastCleared: string;
  toastPasted: string;
  toastTranslated: string;
  toastTranslating: string;
  toastEmptyClipboard: string;
  toastOcrStart: string;
  toastOcrSuccess: string;
  toastFileStart: string;
  toastFileSuccess: string;
  toastYoutubeStart: string;
  toastYoutubeSuccess: string;
  toastYoutubeError: string;
  toastGenSuccess: string;
  toastGenChunksSuccess: string;
  toastVideoStart: string;
  toastVideoSuccess: string;
  toastVideoError: string;
  toastImageGenStart: string;
  toastImageGenSuccess: string;
  toastImageGenError: string;
  toastScenesCleared: string;
  toastDialogueInserted: string;
}

export const translations: Record<Language, TranslationDictionary> = {
  ar: {
    appName: 'HFD Studio',
    appBadge: 'أندرويد فائق السرعة',
    lightMode: 'فاتح',
    darkMode: 'ليلي',

    sec1Title: 'المدخلات الذكية',
    sec1LongTextBadge: '⚡ معالجة نص طويل (تقسيم ودمج ذكي)',
    placeholderText: 'اكتب أو الصق النص هنا (يدعم الكتب والروايات الطويلة بدون حد أقصى)، أو استورد رابط فيديو/صوت (YouTube, TikTok, Reels, Facebook, Spotify)، أو ملف PDF/TXT، أو التقط صورة بالكاميرا...',
    wordCount: 'كلمة',
    charCount: 'حرف',
    pasteBtn: 'لصق',
    copyBtn: 'نسخ',
    copiedBtn: 'تم النسخ',
    translateBtn: 'ترجمة',
    translatingBtn: 'جارٍ الترجمة...',
    generateImageBtn: 'توليد',
    generatingImageBtn: 'جارٍ التوليد...',
    clearBtn: 'مسح',
    composeDialogueBtn: 'تأليف حوار',
    ocrCameraBtn: 'كاميرا OCR',
    importFileBtn: 'استيراد ملف',
    youtubeBtn: 'رابط ذكي 🔗',
    youtubeTranscribingBtn: 'تفريغ الرابط...',
    multiPlatformBtn: 'رابط ذكي 🔗',
    multiPlatformTranscribingBtn: 'معالجة الرابط...',
    dialectLabel: 'اللهجة واللغة',
    dialects: {
      ar_standard: 'العربية الفصحى',
      ar_morocco: 'الدارجة المغربية 🇲🇦',
      ar_egypt: 'اللهجة المصرية 🇪🇬',
      ar_saudi: 'السعودية والخليج 🇸🇦',
      fr: 'الفرنسية (Français) 🇫🇷',
      en: 'الإنجليزية (English) 🇬🇧',
      nl_be: 'المرشحة البلجيكية (Vlaams) 🇧🇪',
      ai_auto: 'التعرف الذكي AI'
    },
    translateTargets: {
      title: 'اختر لغة/لهجة الترجمة الفورية:',
      ar_standard: '🇸🇦 فصحى مشكولة',
      ar_morocco: '🇲🇦 مغربية (دارجة)',
      ar_egypt: '🇪🇬 مصري حواري',
      ar_saudi: '🇸🇦 خليجي راقٍ',
      fr: '🇫🇷 Français (Voix-off)',
      en: '🇬🇧 English',
      nl_be: '🇧🇪 Belgian Flemish (Vlaams)'
    },

    youtubeModal: {
      title: 'الروابط الذكية المتعددة (Multi-Platform)',
      subtitle: 'استخراج وتفريغ الصوت أو الكلمات من (YouTube, TikTok, Instagram, Facebook, Spotify)',
      inputLabel: 'رابط المقطع أو البودكاست:',
      placeholder: 'الصق رابط المقطع هنا...',
      helpText: 'يدعم يوتيوب، تيك توك، ريلز إنستغرام، فيسبوك، وسبوتيفاي (Spotify Transcript API). تفريغ فوري بالذكاء الاصطناعي.',
      cancelBtn: 'إلغاء',
      submitBtn: 'استخراج وتفريغ الصوت ⚡',
      transcribingStatus: 'جارٍ عزل وتفريغ الصوت وتحويله إلى نص بالذكاء الاصطناعي...'
    },

    sec2Title: 'التحكم الرشيق في الصوت',
    sec2Badge: 'هندسة تلقائية بالذكاء الاصطناعي',
    speedLabel: 'سرعة الإلقاء:',
    speedSlow: 'متمهل',
    speedNormal: 'طبيعي',
    speedFast: 'سريع',
    speedDynamic: 'سريع جداً',
    enthusiasmLabel: 'الحماس:',
    enthusiasmCalm: 'هادئ ووقور 🧘‍♂️',
    enthusiasmBalanced: 'متوازن وواثق ✨',
    enthusiasmHigh: 'حماسي ومشتعل 🔥',
    voiceDepthLabel: 'العمق:',
    depthNatural: 'طبيعي ونقي 🎙️',
    depthBalanced: 'جهوري متزن 📻',
    depthCinematic: 'سينمائي عميق 🎬',
    autoMusicToggleTitle: 'سحب موسيقى سحابية مرخصة',
    autoMusicToggleDesc: 'خفت ذكي تلقائي بنسبة 85% أثناء نطق المعلق مع عودة الموسيقى في فترات السكون',
    autoMusicToggleOn: 'مفعلة',
    autoMusicToggleOff: 'بدون موسيقى',
    bgMusicOptions: {
      auto: 'موسيقى ذكية تتكيف تلقائياً مع طابع النص',
      none: 'بدون موسيقى خلفية',
      documentary: 'موسيقى وثائقية وتأملية هادئة',
      promo: 'موسيقى إعلانية وتحفيزية حماسية',
      story: 'موسيقى سينمائية ودرامية ملحمية'
    },
    generateVoiceBtn: '⚡ توليد الصوت بالذكاء الاصطناعي',
    generatingVoiceBtn: 'جارٍ معالجة وهندسة الصوت...',

    sec3Title: 'المخرجات الذكية والتصدير',
    sec3ReadyBadge: 'جاهز للاستماع والتنزيل',
    loadingTitle: 'جارٍ إعداد وهندسة التسجيل الصوتي...',
    stepAnalysis: 'تصفية التعليمات',
    stepVoice: 'توليد النبرة',
    stepDSP: 'هندسة الترددات',
    stepMusic: 'مزج الموسيقى السحابية',
    videoExportingBanner: 'جارٍ رندرة وتصدير فيديو MP4 الحقيقي (H.264 / AAC 9:16)...',
    emptyPlayerText: 'اضغط على زر «توليد الصوت بالذكاء الاصطناعي» للاستماع وتحميل الملفات',
    sceneCardTitle: 'ألبوم صور المشاهد المتزامنة',
    sceneCardBadge: '⚡ خادم الصور · 9:16',
    sceneAlbumTitle: 'مشاهد الفيديو المتزامنة',
    swipeHint: 'اسحب أفقياً لاستعراض ألبوم المشاهد ➔',
    downloadSceneImg: 'تحميل',
    downloadAllScenes: 'تحميل الألبوم',
    resetScenesBtn: '[🗑️ مسح ألبوم الصور]',
    exportMp3: 'MP3',
    exportMp3Desc: 'ملف مضغوط',
    exportWav: 'WAV',
    exportWavDesc: 'Master عالي الدقة',
    exportVideo: 'MP4',
    exportVideoDesc: 'H.264/AAC متوافق 100%',
    previewBtn: 'معاينة 👁️',
    previewBtnDesc: 'معاينة سريعة وتدقيق تزامن المشاهد والترجمة',
    previewModalTitle: 'معاينة الفيديو السريعة 🎬',
    previewModalDesc: 'تدقيق تطابق نصوص الترجمة مع مشاهد الستوري بورد الديناميكية قبل التصدير النهائي',
    exportTxt: 'TXT',
    exportTxtDesc: 'ملف نصي كامل',
    exportSrt: 'SRT',
    exportSrtDesc: 'توقيت متزامن ذكي',
    retryBtn: 'إعادة المحاولة',

    // Microphone recording
    micRecording: 'جارٍ تسجيل الصوت...',
    micTranscribing: 'جارٍ تحويل التسجيل إلى نص بدقة...',
    micRecordBtnTitle: 'اضغط للبدء في تسجيل صوتك المباشر',
    micRecordStopTitle: 'اضغط لإيقاف التسجيل وتحويله لنص',
    toastMicStart: '🎤 بدأ التسجيل الصوتي المباشر...',
    toastMicSuccess: '✅ تم تحويل تسجيلك الصوتي إلى نص بنجاح!',
    toastMicError: 'تعذر الوصول إلى الميكروفون أو تحويل الصوت.',

    // Audio Effects Suite
    effectsSuiteTitle: 'حزمة التأثيرات الصوتية الاختيارية',
    effectsSuiteDesc: 'فلاتر استوديو اختيارية متوافقة ديناميكياً مع إيقاع وسرعة الإلقاء',
    effectReverb: 'صدى الاستوديو 🏛️',
    effectReverbDesc: 'انعكاسات دافئة تمنح الصوت عمقاً مكانياً رحباً',
    effectBassBoost: 'تضخيم الباس 🔊',
    effectBassBoostDesc: 'جهورية غنية وطبقة صوتية عميقة وفخمة',
    effectVocalClarity: 'نقاء الصوت ✨',
    effectVocalClarityDesc: 'بروز نقي للترددات العالية لنطق شديد الوضوح',
    effectEloquenceEnhancer: 'تحسين الفصاحة بالذكاء الاصطناعي 🗣️',
    effectEloquenceEnhancerDesc: 'معالجة ذكية لطبقات الصوت تبرز مخارج الحروف العربية ونطقها بفصاحة ورنين آسر',

    modalTitle: 'تأليف حوار تفاعلي عبر Gemini',
    modalSubtitle: 'صياغة سيناريو صوتي فوري بالذكاء الاصطناعي',
    modalDialectLabel: 'اللهجة / النمط المطلوب:',
    modalTopicLabel: 'موضوع أو فكرة الحوار:',
    modalTopicPlaceholder: 'مثال: حوار بين معلق وثائقي وعالم آثار يكتشف مقبرة سرية في الصحراء...',
    modalSuggestionsLabel: 'أو اختر فكرة جاهزة:',
    modalCancelBtn: 'إلغاء',
    modalGenerateBtn: 'توليد الحوار وتنفيذه',
    modalGeneratingBtn: 'جارٍ التأليف...',
    suggestions: {
      dramaTitle: '🎭 حوار درامي',
      dramaText: 'حوار مشوق بين خبير تقني وشاب طموح يناقشان مستقبل الذكاء الاصطناعي وكيف يغير حياة البشر.',
      podcastTitle: '🎙️ بودكاست تحفيزي',
      podcastText: 'افتتاحية بودكاست ملهمة تتحدث عن الشغف، الاستيقاظ المبكر، والتغلب على الخوف من الفشل.',
      promoTitle: '🛍️ إعلان تجاري حماسي',
      promoText: 'إعلان سريع وجذاب لتطبيق هواتف يقدم خدمات فورية بأسلوب مشرق ومقنع للجمهور.',
      heritageTitle: '📖 قصة تراثية ملهمة',
      heritageText: 'سرد قصصي عذب عن حكمة قديمة في الصحراء وكيف أن الصبر يصنع المعجزات.'
    },

    toastCopied: 'تم النسخ للحافظة بنجاح',
    toastCleared: '🗑️ تم مسح محتوى الصندوق.',
    toastPasted: '📋 تم لصق النص من الحافظة بنجاح!',
    toastTranslated: '✨ تمت الترجمة الفورية للنص داخل الصندوق بنجاح!',
    toastTranslating: '🌐 جارٍ الترجمة الفورية للنص...',
    toastEmptyClipboard: '⚠️ الحافظة فارغة.',
    toastOcrStart: '🔍 جارٍ قراءة الصورة واستخراج النص عبر الذكاء الاصطناعي...',
    toastOcrSuccess: '✅ تم استخراج النص من الصورة بنجاح!',
    toastFileStart: '📁 جارٍ تفريغ محتوى الملف...',
    toastFileSuccess: '✅ تم تفريغ نصوص الملف بنجاح!',
    toastYoutubeStart: '🎬 جارٍ الاتصال بالرابط وتفريغ الصوت...',
    toastYoutubeSuccess: '🎉 تم استخراج وتفريغ النص بنجاح!',
    toastYoutubeError: '❌ تعذر تفريغ الصوت من هذا الرابط، يرجى التحقق منه.',
    toastGenSuccess: '🎉 تم إنتاج وهندسة الصوت بنجاح!',
    toastGenChunksSuccess: '🎉 تم إنتاج ودمج الأجزاء الصوتية بنجاح!',
    toastVideoStart: '🎬 جارٍ رندرة فيديو MP4 الحقيقي (H.264/AAC) ودمج المشاهد والترجمة والموسيقى...',
    toastVideoSuccess: '🎉 تم تصدير فيديو MP4 الحقيقي بنجاح، متوافق 100% مع هواتف السامسونج وتيك توك وشورتس!',
    toastVideoError: '❌ تعذر تصدير الفيديو، يرجى إعادة المحاولة.',
    toastImageGenStart: '🎨 جارٍ تمرير المشاهد للخادم الوسيط وتوليد الصور دفعة واحدة...',
    toastImageGenSuccess: '✨ تم اكتمال توليد جميع المشاهد المتزامنة بنجاح ومزامنتها مع الـ SRT!',
    toastImageGenError: '❌ تعذر توليد بعض المشاهد، تم تجهيز بدائل عالية الدقة تلقائياً.',
    toastScenesCleared: 'تم تفريغ مصفوفة الصور وتصفير الذاكرة المؤقتة بنجاح 🗑️✨',
    toastDialogueInserted: '✨ تم إدراج الحوار بنجاح!'
  },

  fr: {
    appName: 'HFD Studio',
    appBadge: 'Android Ultra-Rapide',
    lightMode: 'Clair',
    darkMode: 'Sombre',

    sec1Title: 'Entrées Intelligentes',
    sec1LongTextBadge: '⚡ Texte Long (Découpage & Fusion Automatique)',
    placeholderText: 'Écrivez ou collez votre texte ici (supporte les livres entiers), importez un lien (YouTube, TikTok, Reels, Facebook, Spotify), un PDF/TXT ou capturez une photo...',
    wordCount: 'mots',
    charCount: 'caractères',
    pasteBtn: 'Coller',
    copyBtn: 'Copier',
    copiedBtn: 'Copié !',
    translateBtn: 'Traduire',
    translatingBtn: 'Traduction...',
    generateImageBtn: 'Générer',
    generatingImageBtn: 'Génération...',
    clearBtn: 'Effacer',
    composeDialogueBtn: 'Composer Dialogue',
    ocrCameraBtn: 'Caméra OCR',
    importFileBtn: 'Importer Fichier',
    youtubeBtn: 'Lien Multi 🔗',
    youtubeTranscribingBtn: 'Transcription...',
    multiPlatformBtn: 'Lien Multi 🔗',
    multiPlatformTranscribingBtn: 'Traitement...',
    dialectLabel: 'Langue & Dialecte',
    dialects: {
      ar_standard: 'Arabe Classique',
      ar_morocco: 'Arabe Marocain (Darija) 🇲🇦',
      ar_egypt: 'Dialecte Égyptien 🇪🇬',
      ar_saudi: 'Dialecte Saoudien 🇸🇦',
      fr: 'Français (France) 🇫🇷',
      en: 'Anglais (English) 🇬🇧',
      nl_be: 'Flamand Belge (Vlaams) 🇧🇪',
      ai_auto: 'Détection Auto IA'
    },
    translateTargets: {
      title: 'Sélectionnez la langue de traduction instantanée :',
      ar_standard: '🇸🇦 Arabe Classique vocal',
      ar_morocco: '🇲🇦 Marocain (Darija)',
      ar_egypt: '🇪🇬 Arabe Égyptien dialogué',
      ar_saudi: '🇸🇦 Arabe Saoudien & Golfe',
      fr: '🇫🇷 Français (Voix-off)',
      en: '🇬🇧 English Broadcast',
      nl_be: '🇧🇪 Flamand Belge (Vlaams)'
    },

    youtubeModal: {
      title: 'Import Multi-Plateformes Intelligent',
      subtitle: 'Extraction audio & paroles depuis (YouTube, TikTok, Instagram Reels, Facebook, Spotify)',
      inputLabel: 'Lien du média :',
      placeholder: 'Collez le lien YouTube, TikTok, Reels, Facebook ou Spotify...',
      helpText: 'Supporte YouTube, TikTok, Reels, Facebook et Spotify (via Transcript API). Transcription IA instantanée.',
      cancelBtn: 'Annuler',
      submitBtn: 'Transcrire l\'Audio ⚡',
      transcribingStatus: 'Extraction et transcription audio par IA en cours...'
    },

    sec2Title: 'Contrôle Vocal Agile',
    sec2Badge: 'Mastering Automatisé par IA',
    speedLabel: 'Vitesse de Narration :',
    speedSlow: 'Lent',
    speedNormal: 'Normal',
    speedFast: 'Rapide',
    speedDynamic: 'Dynamique',
    enthusiasmLabel: 'Énergie & Passion :',
    enthusiasmCalm: 'Calme & Posé 🧘‍♂️',
    enthusiasmBalanced: 'Équilibré & Confiant ✨',
    enthusiasmHigh: 'Énergique & Passionné 🔥',
    voiceDepthLabel: 'Profondeur & Résonance :',
    depthNatural: 'Naturel & Pur 🎙️',
    depthBalanced: 'Chaleureux & Présent 📻',
    depthCinematic: 'Profond & Cinématique 🎬',
    autoMusicToggleTitle: 'Musique Cloud & Ambiances (Cloud Audio)',
    autoMusicToggleDesc: 'Atténuation automatique de 85% lors de la voix parlée',
    autoMusicToggleOn: 'Activé (Mix Cloud)',
    autoMusicToggleOff: '100% Voix Pure',
    bgMusicOptions: {
      auto: 'Musique Cloud contextuelle intelligente (AI Cloud)',
      none: 'Sans musique (Voix 100% Pure)',
      documentary: 'Ambiance documentaire & méditative',
      promo: 'Musique commerciale dynamique & entraînante',
      story: 'Ambiance cinématique et dramatique'
    },
    generateVoiceBtn: '⚡ Générer la Voix par IA',
    generatingVoiceBtn: 'Mastering vocal en cours...',

    sec3Title: 'Sorties Intelligentes & Export',
    sec3ReadyBadge: 'Prêt pour Écoute & Téléchargement',
    loadingTitle: 'Mastering de la voix par IA...',
    stepAnalysis: 'Analyse & Nettoyage',
    stepVoice: 'Synthèse Vocale IA',
    stepDSP: 'Égalisation & DSP',
    stepMusic: 'Mixage Cloud Audio',
    videoExportingBanner: 'Génération de la vidéo MP4 avec sous-titres synchronisés...',
    emptyPlayerText: 'Cliquez sur « Générer la Voix par IA » pour prévisualiser et exporter',
    sceneCardTitle: 'Album des Scènes Synchronisées',
    sceneCardBadge: 'Synchronisé avec la Timeline MP4',
    sceneAlbumTitle: 'Piste des Scènes Vidéo',
    swipeHint: 'Glissez horizontalement pour voir les scènes ➔',
    downloadSceneImg: 'Télécharger',
    downloadAllScenes: 'Télécharger l\'Album',
    resetScenesBtn: '[🗑️ Vider l\'Album]',
    exportMp3: 'MP3',
    exportMp3Desc: 'Léger et optimisé',
    exportWav: 'WAV',
    exportWavDesc: 'Master Haute Fidélité',
    exportVideo: 'MP4 Short',
    exportVideoDesc: 'TikTok & Shorts (9:16)',
    previewBtn: 'Aperçu 👁️',
    previewBtnDesc: 'Vérifier la synchronisation des sous-titres et scènes',
    previewModalTitle: 'Aperçu Rapide Vidéo 🎬',
    previewModalDesc: 'Vérifier l\'alignement des sous-titres et des scènes dynamiques du storyboard avant le téléchargement final',
    exportTxt: 'TXT',
    exportTxtDesc: 'Script textuel complet',
    exportSrt: 'SRT',
    exportSrtDesc: 'Sous-titres synchronisés',
    retryBtn: 'Réessayer',

    // Microphone recording
    micRecording: 'Enregistrement en cours...',
    micTranscribing: 'Transcription de la voix en texte...',
    micRecordBtnTitle: 'Cliquez pour enregistrer votre voix en direct',
    micRecordStopTitle: 'Arrêter l\'enregistrement et transcrire',
    toastMicStart: '🎤 Enregistrement vocal démarré...',
    toastMicSuccess: '✅ Voix transcrite en texte avec succès !',
    toastMicError: 'Impossible d\'accéder au micro ou de transcrire.',

    // Audio Effects Suite
    effectsSuiteTitle: 'Suite d\'Effets Audio Studio',
    effectsSuiteDesc: 'Filtres optionnels synchronisés dynamiquement avec le tempo et le débit',
    effectReverb: 'Réverb Studio 🏛️',
    effectReverbDesc: 'Réverbération spatiale chaleureuse type cabine pro',
    effectBassBoost: 'Bass Boost 🔊',
    effectBassBoostDesc: 'Renforcement chaleureux des fréquences basses',
    effectVocalClarity: 'Clarté Vocale ✨',
    effectVocalClarityDesc: 'Brillance et présence cristalline des consonnes',
    effectEloquenceEnhancer: 'Éloquence IA 🗣️',
    effectEloquenceEnhancerDesc: 'Traitement automatique des couches vocales pour sublimer l\'articulation et la diction arabe',

    modalTitle: 'Composer un Dialogue avec Gemini',
    modalSubtitle: 'Génération instantanée de script et scénario par IA',
    modalDialectLabel: 'Style ou Dialecte :',
    modalTopicLabel: 'Sujet ou Idée du Dialogue :',
    modalTopicPlaceholder: 'Ex: Un échange passionnant entre un pionnier de l\'IA et un créateur...',
    modalSuggestionsLabel: 'Ou choisissez un modèle prédéfini :',
    modalCancelBtn: 'Annuler',
    modalGenerateBtn: 'Générer & Insérer le Dialogue',
    modalGeneratingBtn: 'Composition...',
    suggestions: {
      dramaTitle: '🎭 Dialogue Dramatique',
      dramaText: 'Un dialogue captivant entre un expert technologique et un jeune passionné sur l\'avenir de l\'IA.',
      podcastTitle: '🎙️ Intro de Podcast Motivante',
      podcastText: 'Une ouverture percutante pour un podcast sur la persévérance et la maîtrise de soi.',
      promoTitle: '🛍️ Publicité Commerciale',
      promoText: 'Un spot publicitaire dynamique et engageant pour une application mobile innovante.',
      heritageTitle: '📖 Récit et Conte Épique',
      heritageText: 'Une narration émouvante sur la sagesse ancienne et les leçons intemporelles du désert.'
    },

    toastCopied: '📑 Texte copié dans le presse-papier !',
    toastCleared: '🗑️ Texte effacé.',
    toastPasted: '📋 Texte collé depuis le presse-papier !',
    toastTranslated: '✨ Traduction instantanée effectuée avec succès !',
    toastTranslating: '🌐 Traduction instantanée en cours...',
    toastEmptyClipboard: '⚠️ Le presse-papier est vide.',
    toastOcrStart: '🔍 Lecture de l\'image et extraction du texte par IA...',
    toastOcrSuccess: '✅ Texte extrait avec succès !',
    toastFileStart: '📁 Importation et lecture du fichier...',
    toastFileSuccess: '✅ Fichier importé avec succès !',
    toastYoutubeStart: '🎬 Connexion au lien et extraction du texte...',
    toastYoutubeSuccess: '🎉 Texte extrait et transcrit avec succès !',
    toastYoutubeError: '❌ Échec de la transcription, vérifiez le lien.',
    toastGenSuccess: '🎉 Voix et mastering générés avec succès !',
    toastGenChunksSuccess: '🎉 Tous les segments vocaux ont été fusionnés avec succès !',
    toastVideoStart: '🎬 Génération silencieuse de la vidéo MP4 avec sous-titres...',
    toastVideoSuccess: '🎉 Vidéo MP4 prête pour TikTok et YouTube Shorts !',
    toastVideoError: '❌ Échec de la génération vidéo, veuillez réessayer.',
    toastImageGenStart: '🎨 Génération des scènes séquentielles synchronisées...',
    toastImageGenSuccess: '✨ Séquence d\'images générée et synchronisée avec la timeline !',
    toastImageGenError: '❌ Erreur de génération des scènes, veuillez réessayer.',
    toastScenesCleared: 'Matrice d\'images réinitialisée avec succès 🗑️✨',
    toastDialogueInserted: '✨ Dialogue inséré avec succès !'
  },

  en: {
    appName: 'HFD Studio',
    appBadge: 'Ultra-Fast Android',
    lightMode: 'Light',
    darkMode: 'Dark',

    sec1Title: 'Smart Inputs',
    sec1LongTextBadge: '⚡ Long Form Audio (Smart Chunk & Merge)',
    placeholderText: 'Write or paste your script here (supports full books & long novels), import a media link (YouTube, TikTok, Reels, Facebook, Spotify), a PDF/TXT, or snap a photo...',
    wordCount: 'words',
    charCount: 'chars',
    pasteBtn: 'Paste',
    copyBtn: 'Copy',
    copiedBtn: 'Copied!',
    translateBtn: 'Translate',
    translatingBtn: 'Translating...',
    generateImageBtn: 'Generate',
    generatingImageBtn: 'Generating...',
    clearBtn: 'Clear',
    composeDialogueBtn: 'Compose Script',
    ocrCameraBtn: 'Camera OCR',
    importFileBtn: 'Import File',
    youtubeBtn: 'Smart Link 🔗',
    youtubeTranscribingBtn: 'Transcribing...',
    multiPlatformBtn: 'Smart Link 🔗',
    multiPlatformTranscribingBtn: 'Processing...',
    dialectLabel: 'Language & Dialect',
    dialects: {
      ar_standard: 'Modern Standard Arabic',
      ar_morocco: 'Moroccan Arabic (Darija) 🇲🇦',
      ar_egypt: 'Egyptian Dialect 🇪🇬',
      ar_saudi: 'Saudi & Gulf Dialect 🇸🇦',
      fr: 'French (Français) 🇫🇷',
      en: 'English (UK/US) 🇬🇧',
      nl_be: 'Belgian Flemish (Vlaams) 🇧🇪',
      ai_auto: 'Smart Auto-Detection'
    },
    translateTargets: {
      title: 'Choose instant target language:',
      ar_standard: '🇸🇦 Standard Arabic (Vocalized)',
      ar_morocco: '🇲🇦 Moroccan (Darija)',
      ar_egypt: '🇪🇬 Egyptian Conversational',
      ar_saudi: '🇸🇦 Saudi & Gulf Voiceover',
      fr: '🇫🇷 French (Voix-off)',
      en: '🇬🇧 English Broadcast',
      nl_be: '🇧🇪 Belgian Flemish (Vlaams)'
    },

    youtubeModal: {
      title: 'Multi-Platform Smart Import',
      subtitle: 'Extract and transcribe speech or lyrics from (YouTube, TikTok, Instagram, Facebook, Spotify)',
      inputLabel: 'Media URL:',
      placeholder: 'Paste YouTube, TikTok, Reels, Facebook, or Spotify URL here...',
      helpText: 'Supports YouTube, TikTok, Instagram Reels, Facebook & Spotify (Spotify Transcript API). Instant AI Speech-to-Text.',
      cancelBtn: 'Cancel',
      submitBtn: 'Extract & Transcribe Speech ⚡',
      transcribingStatus: 'Isolating audio and transcribing speech with AI...'
    },

    sec2Title: 'Agile Audio Control',
    sec2Badge: 'Automated AI Audio Engineering',
    speedLabel: 'Speaking Rate:',
    speedSlow: 'Slow',
    speedNormal: 'Normal',
    speedFast: 'Fast',
    speedDynamic: 'Dynamic',
    enthusiasmLabel: 'Energy & Enthusiasm:',
    enthusiasmCalm: 'Calm & Poised 🧘‍♂️',
    enthusiasmBalanced: 'Balanced & Confident ✨',
    enthusiasmHigh: 'High Energy & Passionate 🔥',
    voiceDepthLabel: 'Voice Depth & Resonance:',
    depthNatural: 'Natural & Crisp 🎙️',
    depthBalanced: 'Warm & Present 📻',
    depthCinematic: 'Deep & Cinematic 🎬',
    autoMusicToggleTitle: 'Cloud Music & Soundscapes (Cloud Audio)',
    autoMusicToggleDesc: 'Automatic 85% ducking volume during speech',
    autoMusicToggleOn: 'Enabled (Cloud Mix)',
    autoMusicToggleOff: '100% Pure Voice',
    bgMusicOptions: {
      auto: 'Smart Context-Aware Cloud Music',
      none: 'No Music (Pure Voice)',
      documentary: 'Documentary Ambient Cloud',
      promo: 'Commercial & Promo Upbeat Cloud',
      story: 'Cinematic Storytelling Cloud'
    },
    generateVoiceBtn: '⚡ Generate AI Voice',
    generatingVoiceBtn: 'Engineering & Mastering Voice...',

    sec3Title: 'Smart Outputs & Export',
    sec3ReadyBadge: 'Ready to Play & Download',
    loadingTitle: 'Mastering voice track with AI...',
    stepAnalysis: 'Sanitizing',
    stepVoice: 'AI Voice',
    stepDSP: 'Equalization',
    stepMusic: 'Cloud Mix',
    videoExportingBanner: 'Rendering synchronized waveform MP4 video with captions...',
    emptyPlayerText: 'Click "Generate AI Voice" to preview and download studio files',
    sceneCardTitle: 'Synchronized Scene Sequence Album',
    sceneCardBadge: 'Timeline Synced with MP4',
    sceneAlbumTitle: 'Video Scene Track',
    swipeHint: 'Swipe horizontally to browse scenes ➔',
    downloadSceneImg: 'Download',
    downloadAllScenes: 'Download Album',
    resetScenesBtn: '[🗑️ Clear Scene Album]',
    exportMp3: 'MP3',
    exportMp3Desc: 'Lightweight & Compressed',
    exportWav: 'WAV',
    exportWavDesc: 'Lossless Studio Master',
    exportVideo: 'MP4 Short',
    exportVideoDesc: 'TikTok & Shorts (9:16)',
    previewBtn: 'Preview 👁️',
    previewBtnDesc: 'Check alignment of subtitles and dynamic storyboard scenes',
    previewModalTitle: 'Quick Video Preview 🎬',
    previewModalDesc: 'Verify subtitles and dynamic storyboard scenes alignment before final export',
    exportTxt: 'TXT',
    exportTxtDesc: 'Raw script file',
    exportSrt: 'SRT',
    exportSrtDesc: 'Timed subtitle sync',
    retryBtn: 'Retry',

    // Microphone recording
    micRecording: 'Recording audio...',
    micTranscribing: 'Transcribing speech to text...',
    micRecordBtnTitle: 'Click to start direct microphone recording',
    micRecordStopTitle: 'Click to stop and transcribe to text',
    toastMicStart: '🎤 Voice recording started...',
    toastMicSuccess: '✅ Speech successfully converted to text!',
    toastMicError: 'Could not access microphone or transcribe audio.',

    // Audio Effects Suite
    effectsSuiteTitle: 'Optional Audio Effects Suite',
    effectsSuiteDesc: 'Studio filters dynamically aligned with voice speed and tempo',
    effectReverb: 'Studio Reverb 🏛️',
    effectReverbDesc: 'Warm studio reflections adding natural spatial depth',
    effectBassBoost: 'Bass Boost 🔊',
    effectBassBoostDesc: 'Rich low-end warmth and vocal depth',
    effectVocalClarity: 'Vocal Clarity ✨',
    effectVocalClarityDesc: 'Crisp presence and high-frequency sparkle',
    effectEloquenceEnhancer: 'AI Eloquence Enhancer 🗣️',
    effectEloquenceEnhancerDesc: 'Intelligent multi-layer harmonic processing that articulates Arabic phonetics and consonant diction',

    modalTitle: 'Compose Dialogue with Gemini',
    modalSubtitle: 'Instant AI scriptwriting and roleplay generator',
    modalDialectLabel: 'Target Style / Dialect:',
    modalTopicLabel: 'Dialogue Topic or Idea:',
    modalTopicPlaceholder: 'E.g., An engaging conversation between an AI expert and a young creator...',
    modalSuggestionsLabel: 'Or choose a preset template:',
    modalCancelBtn: 'Cancel',
    modalGenerateBtn: 'Generate & Insert Dialogue',
    modalGeneratingBtn: 'Composing...',
    suggestions: {
      dramaTitle: '🎭 Dramatic Dialogue',
      dramaText: 'An inspiring dialogue between a tech pioneer and an ambitious student exploring the future of artificial intelligence.',
      podcastTitle: '🎙️ Motivational Podcast Intro',
      podcastText: 'A high-impact podcast opening about grit, early mornings, and conquering the fear of failure.',
      promoTitle: '🛍️ Commercial & Promo',
      promoText: 'A snappy, engaging advertisement for a modern mobile app providing instant everyday services.',
      heritageTitle: '📖 Epic Narrative Story',
      heritageText: 'A soulful tale about ancient desert wisdom and how quiet persistence overcomes all hurdles.'
    },

    toastCopied: '📑 Text copied to clipboard!',
    toastCleared: '🗑️ Input text cleared.',
    toastPasted: '📋 Text pasted from clipboard!',
    toastTranslated: '✨ Instant translation completed successfully!',
    toastTranslating: '🌐 Translating text in real-time...',
    toastEmptyClipboard: '⚠️ Clipboard is empty.',
    toastOcrStart: '🔍 Scanning image and extracting text with AI...',
    toastOcrSuccess: '✅ Text extracted successfully!',
    toastFileStart: '📁 Reading and importing document...',
    toastFileSuccess: '✅ Document imported successfully!',
    toastYoutubeStart: '🎬 Connecting to media link and transcribing speech...',
    toastYoutubeSuccess: '🎉 Speech extracted and transcribed successfully!',
    toastYoutubeError: '❌ Failed to transcribe media link. Please verify the URL.',
    toastGenSuccess: '🎉 Voice mastered and generated successfully!',
    toastGenChunksSuccess: '🎉 All audio segments merged seamlessly into master track!',
    toastVideoStart: '🎬 Rendering synchronized waveform video with subtitles...',
    toastVideoSuccess: '🎉 MP4 video ready for TikTok & YouTube Shorts!',
    toastVideoError: '❌ Failed to render video, please try again.',
    toastImageGenStart: '🎨 Generating timeline-synchronized scene sequence...',
    toastImageGenSuccess: '✨ Scene sequence generated and synced with timeline!',
    toastImageGenError: '❌ Failed to generate scene sequence, please try again.',
    toastScenesCleared: 'Scene matrix cleared and cache reset successfully 🗑️✨',
    toastDialogueInserted: '✨ Dialogue script inserted successfully!'
  }
};
