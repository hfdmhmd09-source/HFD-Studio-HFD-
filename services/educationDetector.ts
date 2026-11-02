// ============================================================================
// HFD Studio - Education & Prophetic Hadith Detection Engine (المطور v12.5)
// Detects Hadiths, Moral Values, Stories & Parables, Wisdom & Quranic citations
// Adapts visual hints, icons, and theme badges based on chosen Educational Value Type
// ============================================================================

export type EducationValueType = 'all' | 'morals' | 'hadiths' | 'stories' | 'wisdom';

export interface EducationCategoryConfig {
  id: EducationValueType;
  labelAr: string;
  labelEn: string;
  icon: string;
  tagTitleAr: string;
  tagTitleEn: string;
  badgePrefix: string;
  themeColor: string;
  descriptionAr: string;
  descriptionEn: string;
}

export const EDUCATION_CATEGORIES: EducationCategoryConfig[] = [
  {
    id: 'all',
    labelAr: '🌟 شامل (تلقائي لكافة القيم والأحاديث والقصص)',
    labelEn: '🌟 All Educational Values (Auto)',
    icon: '🌟',
    tagTitleAr: 'توجيه تربوي شامل',
    tagTitleEn: 'Comprehensive Value',
    badgePrefix: '🌟 توجيه تربوي',
    themeColor: '#f59e0b',
    descriptionAr: 'كشف ذكي شامل لمختلف القيم والأحاديث والقصص والحكم وتخصيص المشاهد بناءً عليها',
    descriptionEn: 'Smart detection across Hadiths, moral virtues, stories, and wisdom'
  },
  {
    id: 'morals',
    labelAr: '💎 أخلاق وفضائل (صدق، أمانة، بر، رحمة، إتقان)',
    labelEn: '💎 Morals & Virtues (Honesty, Mercy, Piety)',
    icon: '💎',
    tagTitleAr: 'أخلاق وفضائل تربوية',
    tagTitleEn: 'Moral Virtue',
    badgePrefix: '💎 فضيلة تربوية',
    themeColor: '#06b6d4',
    descriptionAr: 'التركيز على الفضائل الأخلاقية وتزكية النفس والتسامح وبر الوالدين والإتقان',
    descriptionEn: 'Focus on ethics, kindness, filial piety, integrity, and personal growth'
  },
  {
    id: 'hadiths',
    labelAr: '📜 أحاديث نبوية شريفة وسنن وهدي نبوي',
    labelEn: '📜 Prophetic Hadiths & Sunnah',
    icon: '📜',
    tagTitleAr: 'حديث نبوي شريف',
    tagTitleEn: 'Prophetic Hadith',
    badgePrefix: '📜 حديث نبوي شريف ﷺ',
    themeColor: '#f59e0b',
    descriptionAr: 'استخلاص الهدي النبوي وسيرة المصطفى ﷺ والشواهد الحديثية المباركة',
    descriptionEn: 'Highlights Prophetic Hadiths, traditions, and sublime spiritual guidance'
  },
  {
    id: 'stories',
    labelAr: '🏰 قصص وعبر ومواقف ملهمة',
    labelEn: '🏰 Stories, Parables & Lessons',
    icon: '🏰',
    tagTitleAr: 'قصة وعبرة ملهمة',
    tagTitleEn: 'Story & Moral Parable',
    badgePrefix: '🏰 قصة وعبرة',
    themeColor: '#10b981',
    descriptionAr: 'استخلاص الدروس والعظات من المشاهد السردية والحكايات التاريخية والملحمية',
    descriptionEn: 'Extracts timeless moral lessons, character journeys, and parables'
  },
  {
    id: 'wisdom',
    labelAr: '🦉 حكم ومواعظ وأمثال سديدة',
    labelEn: '🦉 Wisdom, Aphorisms & Maxims',
    icon: '🦉',
    tagTitleAr: 'حكمة وموعظة سديدة',
    tagTitleEn: 'Wisdom & Precept',
    badgePrefix: '🦉 حكمة وموعظة',
    themeColor: '#8b5cf6',
    descriptionAr: 'إبراز الحكم البليغة والتأمل العميق والمواعظ الرشيدة وخبرات الحياة',
    descriptionEn: 'Emphasizes deep philosophical reflections, aphorisms, and timeless wisdom'
  }
];

export interface EducationTag {
  type: 'hadith' | 'value' | 'quran' | 'story' | 'wisdom';
  category: EducationValueType;
  label: string;
  badge: string;
  icon: string;
  visualHint: string;
  themeColor: string; // e.g. '#f59e0b' (gold) or '#06b6d4' (cyan)
  matchedKeywords: string[];
}

export class EducationDetector {
  private hadithPatterns = [
    /قال\s+رسول\s+الله/i,
    /قال\s+النبي/i,
    /عن\s+النبي/i,
    /صلى\s+الله\s+عليه\s+وسلم/i,
    /عليه\s+الصلاة\s+والسلام/i,
    /عليه\s+السلام/i,
    /حديث\s+شريف/i,
    /في\s+الحديث/i,
    /روى\s+البخاري/i,
    /روى\s+مسلم/i,
    /إنما\s+الأعمال\s+بالنيات/i,
    /خيركم\s+من/i,
    /لا\s+يؤمن\s+أحدكم/i,
    /اتق\s+الله/i,
    /تهادوا\s+تحابوا/i,
    /المسلم\s+من\s+سلم/i,
    /طلب\s+العلم\s+فريضة/i,
    /الكلمة\s+الطيبة\s+صدقة/i,
    /تبسمك\s+في\s+وجه\s+أخيك/i,
    /من\s+سلك\s+طريقا/i,
    /الدين\s+المعاملة/i,
    /يسروا\s+ولا\s+تعسروا/i
  ];

  private educationalValues = [
    {
      name: 'الصدق والأمانة',
      icon: '💎',
      keywords: ['الصدق', 'أمانة', 'الأمانة', 'صادق', 'الصادقين', 'الأمين', 'النزاهة', 'صدق'],
      visualHint: 'محراب أثري من الرخام الأبيض الصافي وفوانيس مضيئة ترمز للصدق والنقاء'
    },
    {
      name: 'بر الوالدين',
      icon: '🤝',
      keywords: ['بر الوالدين', 'الوالدين', 'أمي', 'أبي', 'طاعة الوالدين', 'الأم', 'الأب', 'الإحسان للوالدين', 'والدي'],
      visualHint: 'شجرة معمرة وارفة الظلال تحتضن نبتة صغيرة في حديقة خضراء ترمز لرعاية وبر الوالدين'
    },
    {
      name: 'الرحمة والتسامح',
      icon: '🕊️',
      keywords: ['الرحمة', 'التسامح', 'العفو', 'اللين', 'الرفق', 'رحيم', 'الكاظمين الغيظ', 'العافين', 'المغفرة'],
      visualHint: 'ينبوع ماء عذب يتدفق برفق بين صخور عتيقة في بستان هادئ يعكس روح الرحمة والتسامح'
    },
    {
      name: 'إتقان العمل',
      icon: '⚙️',
      keywords: ['إتقان', 'الإتقان', 'الاجتهاد', 'العمل الصالح', 'المثابرة', 'الهمة', 'الإخلاص', 'تفاني'],
      visualHint: 'ورشة تراثية منقوشة بأدوات هندسية دقيقة وبناء معماري متقن الأركان'
    },
    {
      name: 'طلب العلم والحكمة',
      icon: '📚',
      keywords: ['العلم', 'الحكمة', 'المعرفة', 'طلب العلم', 'التفكر', 'القراءة', 'التعلم', 'مكتبة', 'عالم'],
      visualHint: 'خزائن كتب خشبية عتيقة ممتدة للسماء ومخطوطات نادرة مضاءة بنور فجر هادئ'
    },
    {
      name: 'الكرم والإحسان',
      icon: '🌟',
      keywords: ['الكرم', 'الإحسان', 'الجود', 'العطاء', 'الصدقة', 'مساعدة المحتاج', 'الإنفاق', 'سخاء'],
      visualHint: 'مائدة ضيافة عربية أصيلة عامرة في واحة خضراء تحت سماء ذهبية مشرقة'
    },
    {
      name: 'التواضع وحسن الخلق',
      icon: '🌸',
      keywords: ['التواضع', 'حسن الخلق', 'الأخلاق', 'الحياء', 'الأدب', 'الاحترام', 'خلق'],
      visualHint: 'أزهار ياسمين رقيقة متفتحة بجوار جدار حجري عتيق في باحة قصر أندلسي هادئ'
    },
    {
      name: 'الوفاء بالعهد',
      icon: '🛡️',
      keywords: ['الوفاء', 'العهد', 'الميثاق', 'حفظ العهد', 'الوعد', 'الثقة'],
      visualHint: 'قلعة صخرية شامخة بأبراج حصينة ثابتة تعبر عن الصمود والوفاء بالعهود'
    },
    {
      name: 'الصبر والتوكل',
      icon: '⏳',
      keywords: ['الصبر', 'الصابرين', 'التوكل', 'الثبات', 'الرضا', 'اليقين', 'احتساب'],
      visualHint: 'منارة بحرية حجرية تصمد أمام أمواج هادرة مع شعاع ضوء ساطع يشق الأفق'
    },
    {
      name: 'صلة الرحم والتعاون',
      icon: '🌿',
      keywords: ['صلة الرحم', 'التعاون', 'الأخوة', 'التكافل', 'الجيران', 'حق الجار', 'ترابط'],
      visualHint: 'جسر قوسي حجري متين يربط بين ضفتي نهر جارٍ في قرية تراثية أصيلة'
    }
  ];

  private storyPatterns = [
    /كان\s+يا\s+ما\s+كان/i,
    /في\s+قديم\s+الزمان/i,
    /يحكى\s+أن/i,
    /روي\s+أن/i,
    /قصة/i,
    /عبرة/i,
    /مغزى/i,
    /ذات\s+يوم/i,
    /في\s+سالف/i,
    /مر\s+رجل/i,
    /خرج\s+قوم/i,
    /في\s+رحلة/i,
    /حكاية/i,
    /موقف/i,
    /حدث\s+أن/i,
    /سافر/i,
    /في\s+إحدى\s+القُرى/i,
    /في\s+إحدى\s+المدن/i,
    /ملك/i,
    /حكيم/i,
    /قافلة/i
  ];

  private wisdomPatterns = [
    /حكمة/i,
    /موعظة/i,
    /قال\s+الحكيم/i,
    /قيل/i,
    /مَثَل/i,
    /العلم\s+نور/i,
    /الصمت\s+حكمة/i,
    /تأمل/i,
    /تفكر/i,
    /تدبر/i,
    /اعلم\s+أن/i,
    /الدهر/i,
    /الأيام/i,
    /العمر/i,
    /لا\s+تيأس/i,
    /من\s+جد\s+وجد/i,
    /كن\s+ك/i,
    /الوقت\s+كالسيف/i
  ];

  private quranPatterns = [
    /قال\s+تعالى/i,
    /يقول\s+الله\s+تعالى/i,
    /في\s+محكم\s+التنزيل/i,
    /آية\s+كريمة/i,
    /سورة\s+/i,
    /بسم\s+الله\s+الرحمن\s+الرحيم/i,
    /﴿[\s\S]*?﴾/
  ];

  /**
   * Analyze sentence text and detect education tags filtered by selected category
   */
  detectEducationTag(sentence: string, category: EducationValueType = 'all'): EducationTag | null {
    if (!sentence || sentence.trim().length < 3) return null;
    const cleanLower = sentence.toLowerCase();

    // 1. If HADITHS category or ALL: Check Hadiths first
    if (category === 'hadiths' || category === 'all') {
      for (const pattern of this.hadithPatterns) {
        if (pattern.test(sentence)) {
          return {
            type: 'hadith',
            category: 'hadiths',
            label: 'حديث نبوي شريف',
            badge: '📜 حديث نبوي شريف ﷺ',
            icon: '📜',
            visualHint: 'محراب نبوي تراثي بأنوار ذهبية ومخطوطات شريفة بنفحات الهدي',
            themeColor: '#f59e0b', // Glowing Gold
            matchedKeywords: ['حديث نبوي']
          };
        }
      }
      // If user strictly requested Hadiths category, frame virtues through prophetic guidance
      if (category === 'hadiths') {
        for (const val of this.educationalValues) {
          const match = val.keywords.find(k => cleanLower.includes(k.toLowerCase()));
          if (match) {
            return {
              type: 'hadith',
              category: 'hadiths',
              label: `هدي نبوي: ${val.name}`,
              badge: `📜 هدي نبوي: ${val.name}`,
              icon: '📜',
              visualHint: `محراب تراثي عتيق بأنوار فوانيس ذهبية دافئة ترمز لهدي ${val.name}`,
              themeColor: '#f59e0b',
              matchedKeywords: [match]
            };
          }
        }
      }
    }

    // 2. Quranic Citation Detection (in ALL mode or as spiritual guide)
    if (category === 'all') {
      for (const pattern of this.quranPatterns) {
        if (pattern.test(sentence)) {
          return {
            type: 'quran',
            category: 'all',
            label: 'آية قرآنية كريمة',
            badge: '📖 آية قرآنية كريمة ﴾',
            icon: '📖',
            visualHint: 'مصحف مذهب شريف في محراب نوراني مع أشعة سماوية وارفة',
            themeColor: '#10b981', // Emerald Green
            matchedKeywords: ['قرآن']
          };
        }
      }
    }

    // 3. STORIES & PARABLES category check
    if (category === 'stories' || category === 'all') {
      for (const pattern of this.storyPatterns) {
        if (pattern.test(sentence)) {
          return {
            type: 'story',
            category: 'stories',
            label: 'قصة وعبرة ملهمة',
            badge: '🏰 قصة وعبرة: مسار وعظة',
            icon: '🏰',
            visualHint: 'بوابة أثرية عتيقة ودروب سفر واستكشاف توحي بعبر القصة التاريخية',
            themeColor: '#10b981',
            matchedKeywords: ['قصة']
          };
        }
      }
    }

    // 4. WISDOM & ADMONITIONS category check
    if (category === 'wisdom' || category === 'all') {
      for (const pattern of this.wisdomPatterns) {
        if (pattern.test(sentence)) {
          return {
            type: 'wisdom',
            category: 'wisdom',
            label: 'حكمة وموعظة سديدة',
            badge: '🦉 حكمة وموعظة: فكر وتأمل',
            icon: '🦉',
            visualHint: 'أسطرلاب نحاسي أندلسي ومكتبة عتيقة محفوفة بمخطوطات الحكمة والفلسفة',
            themeColor: '#8b5cf6',
            matchedKeywords: ['حكمة']
          };
        }
      }
    }

    // 5. MORALS & VIRTUES Detection
    if (category === 'morals' || category === 'all') {
      for (const val of this.educationalValues) {
        const match = val.keywords.find(k => cleanLower.includes(k.toLowerCase()));
        if (match) {
          return {
            type: 'value',
            category: 'morals',
            label: val.name,
            badge: `💎 فضيلة: ${val.name}`,
            icon: val.icon,
            visualHint: val.visualHint,
            themeColor: '#06b6d4', // Cyan / Teal
            matchedKeywords: [match]
          };
        }
      }
    }

    // 6. Strict category fallback: If user selected a specific category, provide category-specific guidance
    if (category === 'morals') {
      return {
        type: 'value',
        category: 'morals',
        label: 'مكارم الأخلاق',
        badge: '💎 مكارم الأخلاق والفضائل',
        icon: '💎',
        visualHint: 'حديقة يانعة بينبوع ماء رقراق وضوء شمس ذهبي يرمز لنقاء الفضائل',
        themeColor: '#06b6d4',
        matchedKeywords: ['فضيلة']
      };
    } else if (category === 'hadiths') {
      return {
        type: 'hadith',
        category: 'hadiths',
        label: 'هدي وسنة نبوية',
        badge: '📜 هدي وسنة نبوية ﷺ',
        icon: '📜',
        visualHint: 'محراب إسلامي عتيق بفوانيس ذهبية متوهجة وألواح خشبية منقوشة بالهدى',
        themeColor: '#f59e0b',
        matchedKeywords: ['هدي']
      };
    } else if (category === 'stories') {
      return {
        type: 'story',
        category: 'stories',
        label: 'مشهد قصصي ذو مغزى',
        badge: '🏰 مشهد قصصي ذو مغزى',
        icon: '🏰',
        visualHint: 'مشهد سردي ملحمي في دروب التاريخ وآفاق رحلة استكشافية توحي بالعبرة',
        themeColor: '#10b981',
        matchedKeywords: ['عبرة']
      };
    } else if (category === 'wisdom') {
      return {
        type: 'wisdom',
        category: 'wisdom',
        label: 'حكمة وتأمل',
        badge: '🦉 حكمة وتأمل للحياة',
        icon: '🦉',
        visualHint: 'محراب تأمل هادئ وميزان دقيق يرمز للعدالة وبصيرة الحكمة',
        themeColor: '#8b5cf6',
        matchedKeywords: ['حكمة']
      };
    }

    return null;
  }

  /**
   * Returns guaranteed educational visual hint & icon for any storyboard scene
   * ensuring every scene displays an exquisite visual hint and icon tailored to the chosen category
   */
  getSceneVisualHint(sentence: string, sceneIndex: number, category: EducationValueType = 'all'): EducationTag {
    const detected = this.detectEducationTag(sentence, category);
    if (detected) return detected;

    // Rich dynamic fallbacks based on category and scene index
    const indexOffset = Math.max(0, sceneIndex - 1);

    if (category === 'morals') {
      const val = this.educationalValues[indexOffset % this.educationalValues.length];
      return {
        type: 'value',
        category: 'morals',
        label: val.name,
        badge: `💎 فضيلة: ${val.name}`,
        icon: val.icon,
        visualHint: val.visualHint,
        themeColor: '#06b6d4',
        matchedKeywords: [val.name]
      };
    }

    if (category === 'hadiths') {
      const hadithHints = [
        { badge: '📜 هدي نبوي: بر وخير', hint: 'محراب عتيق بأضواء قناديل ذهبية دافئة ومخطوطات التوجيه النبوي' },
        { badge: '📜 أثر شريف: تبسم وسلام', hint: 'رواق رخامي أندلسي مفتوح على فناء مشمس بظلال هادئة وزهور بيضاء' },
        { badge: '📜 سنة هادية: استقامة وعمل', hint: 'منبر خشبي أثري بنقوش إسلامية دقيقة وضوء شمس يخترق المشربية' },
        { badge: '📜 نور النبوة: رحمة ورفق', hint: 'واحة هادئة بنخيل باسقة وينبوع ماء صافٍ يتدفق بسكينة' }
      ];
      const h = hadithHints[indexOffset % hadithHints.length];
      return {
        type: 'hadith',
        category: 'hadiths',
        label: 'هدي نبوي شريف',
        badge: h.badge,
        icon: '📜',
        visualHint: h.hint,
        themeColor: '#f59e0b',
        matchedKeywords: ['هدي']
      };
    }

    if (category === 'stories') {
      const storyHints = [
        { badge: '🏰 قصة وعبرة: بداية المسير', hint: 'بوابة حصن تاريخي عتيقة تفتح على طريق جبلي ممتد نحو الأفق' },
        { badge: '🏰 مشهد ملهم: رحلة وتحدٍ', hint: 'قافلة أثرية في دروب الصحراء الذهبية تحت شمس الأصيل المشرقة' },
        { badge: '🏰 ذروة العبرة: بصيرة وحصاد', hint: 'شرفة قصر عتيق تطل على وادٍ خصب تتلألأ فيه أنوار الصباح' },
        { badge: '🏰 مغزى الحكاية: رسالة باقية', hint: 'شجرة سنديان عملاقة على تل أثري تشهد على تقلب العصور والأيام' }
      ];
      const s = storyHints[indexOffset % storyHints.length];
      return {
        type: 'story',
        category: 'stories',
        label: 'قصة وعبرة',
        badge: s.badge,
        icon: '🏰',
        visualHint: s.hint,
        themeColor: '#10b981',
        matchedKeywords: ['قصة']
      };
    }

    if (category === 'wisdom') {
      const wisdomHints = [
        { badge: '🦉 حكمة وموعظة: بصيرة العقل', hint: 'أسطرلاب فلكي عتيق ومخطوطات حسابية تحت قبة فلكية مرصعة بالنجوم' },
        { badge: '🦉 تأمل وتدبر: حركة الزمان', hint: 'ساعة رملية أثرية بنقوش برونزية على طاولة خشبية في غرفة مطالعة تراثية' },
        { badge: '🦉 موعظة حسنة: صفاء النفس', hint: 'بحيرة جبلية ساكنة تعكس زرقة السماء بوضوح بلوري أخّاذ' },
        { badge: '🦉 ميزان الحكمة: عدل وثبات', hint: 'ميزان ذهبي دقيق على مسند رخامي في قاعة مشاورات تاريخية مهيبة' }
      ];
      const w = wisdomHints[indexOffset % wisdomHints.length];
      return {
        type: 'wisdom',
        category: 'wisdom',
        label: 'حكمة وموعظة',
        badge: w.badge,
        icon: '🦉',
        visualHint: w.hint,
        themeColor: '#8b5cf6',
        matchedKeywords: ['حكمة']
      };
    }

    // Default 'all' fallback
    const val = this.educationalValues[indexOffset % this.educationalValues.length];
    return {
      type: 'value',
      category: 'all',
      label: val.name,
      badge: `💡 قيمة تربوية: ${val.name}`,
      icon: val.icon,
      visualHint: val.visualHint,
      themeColor: '#06b6d4',
      matchedKeywords: [val.name]
    };
  }

  /**
   * Scans full text and returns summary statistics of educational elements based on category
   */
  scanFullScript(text: string, category: EducationValueType = 'all'): {
    hadithsCount: number;
    valuesFound: string[];
    quranCount: number;
    storiesCount: number;
    wisdomCount: number;
  } {
    const sentences = text.split(/[.،؛!؟\n]+/).map(s => s.trim()).filter(s => s.length > 5);
    let hadithsCount = 0;
    let quranCount = 0;
    let storiesCount = 0;
    let wisdomCount = 0;
    const valuesSet = new Set<string>();

    for (const s of sentences) {
      const tag = this.detectEducationTag(s, category);
      if (tag) {
        if (tag.type === 'hadith') hadithsCount++;
        else if (tag.type === 'quran') quranCount++;
        else if (tag.type === 'story') storiesCount++;
        else if (tag.type === 'wisdom') wisdomCount++;
        else if (tag.type === 'value') valuesSet.add(tag.label);
      }
    }

    return {
      hadithsCount,
      quranCount,
      storiesCount,
      wisdomCount,
      valuesFound: Array.from(valuesSet)
    };
  }
}

export const educationDetector = new EducationDetector();

