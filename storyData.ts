export interface StoryScene {
  id: number;
  timeRange: string;
  startSeconds: number;
  endSeconds: number;
  speaker: string;
  speakerNameFr: string;
  speakerNameAr: string;
  sceneTitleAr?: string;
  sceneTitleFr?: string;
  textFr: string;
  textAr: string;
  emotion: string;
  emotionFr: string;
  atmosphere: string;
  atmosphereFr: string;
  icon: string;
  bgGradient: string;
  imageUrl?: string;
  sfxKey: string;
  sfxNameFr: string;
  sfxNameAr: string;
  specialDirection?: string;
  specialDirectionFr?: string;
  caricatureDetails?: {
    titleAr: string;
    titleFr: string;
    symbolismAr: string;
    symbolismFr: string;
    punchlineAr: string;
    punchlineFr: string;
    culturalContextAr: string;
    culturalContextFr: string;
  };
}

export interface StoryDefinition {
  id: string;
  titleAr: string;
  titleFr: string;
  subtitleAr: string;
  subtitleFr: string;
  durationLabel: string;
  totalDurationSeconds: number;
  scenesCount: number;
  icon: string;
  scenes: StoryScene[];
}

/** 
 * New Scenario: Caricature & Political Satire in Moroccan Darija (4 Scenes)
 * المشهد الأول: مصنع المليون منصب شغل (نفاخة الحلم)
 * المشهد الثاني: معضلة الأصالة والمعاصرة (التوازن المستحيل)
 * المشهد الثالث: جرّار الأحلام الطائرة (الهروب إلى السماء)
 * المشهد الرابع: كعكة الـ 37 مليار دولار (قسمة ضيزى)
 */
export const MOROCCAN_SATIRE_SCENES: StoryScene[] = [
  {
    id: 1,
    timeRange: "0:00 - 0:12",
    startSeconds: 0,
    endSeconds: 12,
    speaker: 'politician',
    speakerNameAr: 'المسؤول السياسي (بياع الأوهام)',
    speakerNameFr: 'L\'Élu Prometteur (Vendeur d\'Illusions)',
    sceneTitleAr: 'المشهد الأول - مصنع المليون منصب شغل',
    sceneTitleFr: 'Scène 1 - L\'Usine du Million d\'Emplois',
    textAr: "وأخيراً.. دخلنا لعصر المعاصرة والتوظيف المليوني! إيوا.. دير يدك فجيبك وهاك نفاخة.. عيش فيها الحلم!",
    textFr: "Enfin ! Nous voilà entrés dans l'ère de la modernité et de l'emploi par millions ! Allez... mets ta main dans ta poche et prends cette baudruche gonflable... et vis ton rêve dedans !",
    emotion: "تهكم مسرحي، نبرة خطابة منفوخة ومغالاة انتخابية ساخرة",
    emotionFr: "Emphase électorale pompeuse, satire théâtrale et ironie populaire piquante",
    atmosphere: "منصة وعود براقة، مصنع كرتوني افتراضي، وبالون أحمر طائر في الفراغ للمواطن العاطل",
    atmosphereFr: "Estrade électorale scintillante, fausse usine en carton et ballon rouge flottant dans le vide",
    icon: "PartyPopper",
    bgGradient: "from-amber-950/90 via-yellow-950/60 to-black",
    imageUrl: "/src/assets/images/scene1_balloon_factory_1790255808881.jpg",
    sfxKey: "balloon_pop_dream",
    sfxNameAr: "🎈 نفاخة الوهم وتصفير البالون",
    sfxNameFr: "🎈 Baudruche du Rêve & Éclatement Satirique",
    specialDirection: 'ابدأ بصوت فخم ورنان كخطيب في مهرجان سياسي حاشد عند "وأخيراً.. دخلنا لعصر المعاصرة والتوظيف المليوني!"، ثم تحوّل فجأة عند "إيوا.. دير يدك فجيبك وهاك نفاخة" إلى نبرة شعبية دارجة ساخرة وباردة مع غمزة صوتية وابتسامة عريضة تهكمية على الحلم المستحيل.',
    specialDirectionFr: 'Démarrer d\'un ton grandiloquent digne d\'un meeting politique, puis basculer brusquement dans la gouaille populaire avec une ironie désarmante en offrant la baudruche vide.',
    caricatureDetails: {
      titleAr: "مصنع المليون منصب شغل",
      titleFr: "L'Usine du Million d'Emplois",
      symbolismAr: "الرمزية الكاريكاتيرية: تحول وعود التوظيف المليونية البراقة إلى نفاخة هوائية فارغة يُدعى الشباب المعطل للعيش داخلها، بينما يرتدي المسؤول بذلة مخملية بابتسامة مصطنعة.",
      symbolismFr: "Symbolisme : La métaphore visuelle de la promesse électorale mirifique réduite à un simple ballon de baudruche vide offert aux diplômés chômeurs.",
      punchlineAr: "«دير يدك فجيبك وهاك نفاخة.. عيش فيها الحلم!»",
      punchlineFr: "«Mets ta main dans ta poche, prends cette baudruche... et vis ton rêve !»",
      culturalContextAr: "استعارة شهيرة في الخطاب السياسي المغربي حول التناقض بين لغة الأرقام الفضفاضة وواقع الشباب وحاملي الشهادات.",
      culturalContextFr: "Satire des promesses d'embauche massives contrastant avec la précarité et l'attente des jeunes diplômés."
    }
  },
  {
    id: 2,
    timeRange: "0:12 - 0:24",
    startSeconds: 12,
    endSeconds: 24,
    speaker: 'tightrope',
    speakerNameAr: 'البهلوان السياسي (فوق الحبل)',
    speakerNameFr: 'L\'Acrobate Funambule du Pouvoir',
    sceneTitleAr: 'المشهد الثاني - معضلة الأصالة والمعاصرة',
    sceneTitleFr: 'Scène 2 - Le Dilemme Authenticité & Modernité',
    textAr: "شوووف معايا.. شاد فالحبل، هاز مليار فليمين، وفقر فليسر.. طيح، ما طيحش.. المهم شعارنا هو التوازن المستحيل!",
    textFr: "Regarde bien avec moi... perché sur la corde raide, un milliard dans la main droite et la misère dans la gauche... Tombera, tombera pas... L'essentiel, c'est notre devise : l'équilibre impossible !",
    emotion: "بهلوانية سيرك هزلية، ترقب وإثارة، ضحكة متوترة ومستفزة",
    emotionFr: "Numéro d'acrobatie burlesque, équilibre précaire et rire narquois",
    atmosphere: "حبل سيرك معلق فوق الهاوية، كيس ذهبي بمليارات الدراهم في مواجهة صرة فقر مهترئة",
    atmosphereFr: "Corde raide tendue au-dessus du gouffre, sac d'or débordant versus besace de misère trouée",
    icon: "Scale",
    bgGradient: "from-purple-950/90 via-slate-950 to-black",
    imageUrl: "/src/assets/images/scene2_tightrope_balance_1790255820362.jpg",
    sfxKey: "tightrope_wobble",
    sfxNameAr: "🎪 ترنح الحبل وزنبرك البهلوان",
    sfxNameFr: "🎪 Funambule en Péril & Rebond Boing",
    specialDirection: 'مد كلمة "شوووف معايا" بإيقاع بهلواني استعراضي مشوق، واجعل صوتك يتأرجح بين الصعود والهبوط بنبرة مضطربة لكنها متذاكية ("طيح، ما طيحش..")، مع نبرة وقحة ومرحة تؤكد أن الأهم بالنسبة للسياسي هو الحفاظ على الشعار لا الواقع!',
    specialDirectionFr: 'Allonger \'Regarde bien...\', simuler l\'instabilité vocale d\'un funambule qui jongle entre fortune et pauvreté, d\'un ton désinvolte et théâtral.',
    caricatureDetails: {
      titleAr: "معضلة الأصالة والمعاصرة",
      titleFr: "Le Dilemme Authenticité / Modernité",
      symbolismAr: "الرمزية الكاريكاتيرية: التناقض البنيوي بين تكديس ثروات المليارات في جهة وتصدير خطابات التقشف والصبر على الفقر في جهة أخرى، والتظاهر بأن هذا التناقض هو قمة الحكمة والتوازن.",
      symbolismFr: "Symbolisme : La jonglerie acrobatique entre opulence insolente d'un côté et austérité imposée de l'autre, baptisée 'équilibre'.",
      punchlineAr: "«طيح، ما طيحش.. المهم شعارنا هو التوازن المستحيل!»",
      punchlineFr: "«Tombera, tombera pas... Peu importe : vive l'équilibre impossible !»",
      culturalContextAr: "تلميح ذكي للاسم الحزبي (الأصالة والمعاصرة) وإشكالية التوفيق بين الأثرياء المستفيدين وبين الفئات الكادحة.",
      culturalContextFr: "Allusion subtile au parti PAM (Authenticité et Modernité) et la grandiloquence de ses slogans contradictoires."
    }
  },
  {
    id: 3,
    timeRange: "0:24 - 0:36",
    startSeconds: 24,
    endSeconds: 36,
    speaker: 'farmer',
    speakerNameAr: 'الفلاح المذهول (المواطن الصامت)',
    speakerNameFr: 'Le Paysan Médusé (Le Citoyen Oublié)',
    sceneTitleAr: 'المشهد الثالث - جرّار الأحلام الطائرة',
    sceneTitleFr: 'Scène 3 - Le Tracteur aux Ailes de Papier',
    textAr: "سبحان الله! التراكتور ديالنا خلا الأرض والحرث.. وركب جنحين ديال لوراق وطار فالسما.. وبقيت غي أنا كنشوف!",
    textFr: "Gloire à Dieu ! Notre cher tracteur a déserté la terre et le labour... s'est fixé des ailes en papier et s'est envolé au ciel... et moi je suis resté là, ébahi à contempler le vide !",
    emotion: "دهشة بريئة وساخرة، حيرة فلاح مغربي أصيل مسلوب الأرض والوسيلة",
    emotionFr: "Incrédulité paysanne, autodérision marocaine poignante et sidération amère",
    atmosphere: "أرض بور عطشى، تراكتور رمز الحزب ركّب أجنحة من أوراق البنكنوت والتقارير وحلّق بعيداً عن هموم الفلاحين",
    atmosphereFr: "Sillon aride abandonné, le tracteur partisan prend son envol vers la stratosphère sur des ailes d'argent",
    icon: "Plane",
    bgGradient: "from-emerald-950/90 via-stone-950 to-black",
    imageUrl: "/src/assets/images/scene3_flying_tractor_1790255832431.jpg",
    sfxKey: "tractor_engine_wings",
    sfxNameAr: "🚜 محرك التراكتور ورفرفة أجنحة الأوراق",
    sfxNameFr: "🚜 Moteur de Tracteur & Ailes de Papier en Vol",
    specialDirection: 'انطق "سبحان الله!" بنبرة استغراب قروية عفوية حكيمة، ثم انطق "وركّب جنحين ديال لوراق وطار فالسما" بإيقاع خفيف ومرِح يعكس سريالية المشهد، واختم بـ "وبقيت غي أنا كنشوف!" بأسى كوميدي لا يُنسى وصوت متنهد.',
    specialDirectionFr: 'Exclamation sincère et sidérée \'Sobhan Allah !\', débit aérien sur le vol du tracteur, et conclusion désabusée d\'un témoin impuissant.',
    caricatureDetails: {
      titleAr: "جرّار الأحلام الطائرة",
      titleFr: "Le Tracteur aux Ailes de Papier",
      symbolismAr: "الرمزية الكاريكاتيرية: الجرّار (شعار حزب التراكتور) الذي كان يفترض به أن يحرث الأرض ويساند الفلاح البسيط، أطلق أجنحة ورقية من الصفقات والميزانيات وطار في سماء العاصمة تاركاً الحقول للعطش والفلاح للحسرة.",
      symbolismFr: "Symbolisme : Le tracteur partisan, censé labourer la terre et soutenir le monde rural, s'équipe d'ailes financières et s'envole loin du peuple.",
      punchlineAr: "«التراكتور ديالنا خلا الأرض والحرث.. وركب جنحين ديال لوراق وطار فالسما.. وبقيت غي أنا كنشوف!»",
      punchlineFr: "«Notre tracteur a fui la terre... s'est greffé des ailes de billets et s'est envolé au ciel !»",
      culturalContextAr: "رمز 'الجرّار' هو الرمز الانتخابي التاريخي لحزب الأصالة والمعاصرة بالمغرب، ومفارقة تركه للأرض والفلاحة.",
      culturalContextFr: "Le symbole du tracteur est l'emblème électoral bien connu du PAM au Maroc."
    }
  },
  {
    id: 4,
    timeRange: "0:36 - 0:48",
    startSeconds: 36,
    endSeconds: 48,
    speaker: 'citizen',
    speakerNameAr: 'شاهد عيان ساخر (ابن الشعب)',
    speakerNameFr: 'L\'Observateur Satirique (Voix du Peuple)',
    sceneTitleAr: 'المشهد الرابع - كعكة الـ 37 مليار دولار',
    sceneTitleFr: 'Scène 4 - Le Festin des 37 Milliards de Dollars',
    textAr: "الحلوة كبييييرة.. والموس ماضي! والمواطن مسكين عاطي راسو للأصالة والصبر.. وهوما عاطيين راسهم للمعاصرة والحلوى!",
    textFr: "Le gâteau est gigantesque... et la lame est bien affûtée ! Le pauvre citoyen s'abandonne à l'authenticité et à la sainte patience... tandis qu'eux se gavent de modernité et de grosse part de gâteau !",
    emotion: "قمة التهكم الشعبي المغربي، ذكاء لاذع، ضحك كالبكاء، سخرية اجتماعية سياسية قاطعة",
    emotionFr: "Climax de la satire populaire, humour noir marocain tranchant et sarcasme jubilatoire",
    atmosphere: "طاولة ولائم باذخة، كعكة عملاقة من 37 مليار دولار، سكاكين ذهبية تقطع الحصص، ومواطن بجلابته يرتشف كأسه في صمت",
    atmosphereFr: "Banquet somptueux des élites, gâteau colossal de 37 milliards tranché avec avidité, citoyen en djellaba buvant son thé en silence",
    icon: "Cake",
    bgGradient: "from-rose-950/90 via-neutral-950 to-black",
    imageUrl: "/src/assets/images/scene4_giant_billion_cake_1790255843967.jpg",
    sfxKey: "cake_knife_laughter",
    sfxNameAr: "🎂 حدة السكين وقسمة الكعكة",
    sfxNameFr: "🎂 Découpe Affûtée du Gâteau & Rires du Festin",
    specialDirection: 'مد صوتك في "الحلوة كبييييرة..." بإعجاب متهكم مشوق، ثم اقطعها بحدة قاطعة مع "والموس ماضي!". ثم ابرز التقابل البلاغي الساخر بين: "المواطن مسكين عاطي راسو للأصالة والصبر" (بنبرة تعاطف حزينة مصطنعة) و "وهوما عاطيين راسهم للمعاصرة والحلوى!" (بنبرة تهكمية انفجارية لاذعة مع ضحكة ساخرة).',
    specialDirectionFr: 'Moduler la voix sur la gourmandise de \'Le gâteau est énooorme\', trancher sec sur \'le couteau bien affûté\', et accentuer le contraste jubilatoire entre la patience du peuple et la voracité des convives.',
    caricatureDetails: {
      titleAr: "كعكة الـ 37 مليار دولار",
      titleFr: "Le Festin des 37 Milliards de Dollars",
      symbolismAr: "الرمزية الكاريكاتيرية: اقتسام الكعكة العملاقة للميزانيات والصفقات بين النخب والنافذين (المعاصرة والحلوى)، في حين لا ينال المواطن البسيط سوى خطابات الصبر والتقشف والمحافظة (الأصالة).",
      symbolismFr: "Symbolisme : Le festin des budgets colossaux découpés entre initiés, renvoyant le citoyen lambda au devoir d'authenticité et de résignation.",
      punchlineAr: "«المواطن مسكين عاطي راسو للأصالة والصبر.. وهوما عاطيين راسهم للمعاصرة والحلوى!»",
      punchlineFr: "«Au citoyen la patience et l'authenticité... aux élites la modernité et le gâteau !»",
      culturalContextAr: "حكمة مغربية شعبية شهيرة حول 'اقتسام الحلوى' في المشهد السياسي وصفقات المشاريع الكبرى ككعكة الـ 37 مليار.",
      culturalContextFr: "Allusion satirique à l'expression marocaine populaire sur le partage du gâteau des marchés et des deniers publics."
    }
  }
];

export const MOROCCAN_SATIRE_FULL_SCRIPT_AR = MOROCCAN_SATIRE_SCENES.map(s => {
  const note = s.specialDirection ? ` (توجيه الأداء: ${s.specialDirection})` : '';
  return `[${s.sceneTitleAr}]\n${note}\n"${s.textAr}"`;
}).join('\n\n');

export const MOROCCAN_SATIRE_FULL_SCRIPT_FR = MOROCCAN_SATIRE_SCENES.map(s => {
  const note = s.specialDirectionFr ? ` (Note: ${s.specialDirectionFr})` : '';
  return `[${s.sceneTitleFr}]\n${note}\n« ${s.textFr} »`;
}).join('\n\n');

/**
 * Dialogue Satirique : "مؤتمر الحقيبة الطائرة" (9 Scènes de Dialogue)
 * المذيع (نبيل) & المسؤول الحزبي (بوشعيب)
 */
export const FLYING_BRIEFCASE_SCENES: StoryScene[] = [
  {
    id: 1,
    timeRange: "0:00 - 0:18",
    startSeconds: 0,
    endSeconds: 18,
    speaker: 'nabil',
    speakerNameAr: 'المذيع (نبيل)',
    speakerNameFr: 'Le Journaliste (Nabil)',
    sceneTitleAr: 'المشهد الأول - لغز الحقيبة السوداء في طنجة',
    sceneTitleFr: 'Scène 1 - Le Mystère de la Mallette Noire de Tanger',
    textAr: "أهلاً بكم مشاهدينا في هذا اللقاء الخاص. نسير مباشرة إلى طنجة، حيث أسفرت الانتخابات التشريعية عن مشاهد غير مألوفة؛ حقائب محشوة بأوراق التصويت الرسمية الجاهزة، وصناديق اقتراع مصفوفة بعناية هندسية قبل الفرز. يسعدني أن أستضيف السيد «بوشعيب»، المتحدث باسم الحزب المتصدر. سيد بوشعيب، مرحباً بك. الشارع يتساءل: كيف تشرح لنا وجود حقيبة سوداء مليئة بأوراق التصويت لصالح حزبكم في يد شخص بساحة مدرسة بطنجة؟",
    textFr: "Bienvenue à tous dans cette édition spéciale. Direction Tanger où les législatives ont offert des scènes insolites : mallettes bourrées de bulletins officiels pré-remplis et urnes impeccablement alignées. Nous recevons M. Bouchaïb, porte-parole du parti en tête. M. Bouchaïb, la rue s'interroge : comment expliquer cette mallette noire pleine de bulletins pour votre parti dans une cour d'école ?",
    emotion: "نبرة صحفية جادة، استفسار مهني واستنكار استقصائي رصين",
    emotionFr: "Ton journalistique grave, enquête solennelle et incrédulité maîtrisée",
    atmosphere: "استوديو إخباري مباشر، شارة أخبار عاجلة، وتوتر مهني أمام الكاميرا",
    atmosphereFr: "Plateau d'information en direct, jingle d'alerte et tension professionnelle",
    icon: "Radio",
    bgGradient: "from-blue-950/90 via-neutral-950 to-black",
    sfxKey: "subversion_mystery",
    sfxNameAr: "🚨 شارة أخبار عاجلة وترقب",
    sfxNameFr: "🚨 Jingle Breaking News & Tension",
    specialDirection: "ابدأ بنبرة مذيع إخباري محترف ورزين، ثم ارفع وتيرة الاستنكار تدريجياً عند كلمة «حقائب محشوة» واختم بسؤال مباشر حاسم مع وقفة استماع صامتة."
  },
  {
    id: 2,
    timeRange: "0:18 - 0:38",
    startSeconds: 18,
    endSeconds: 38,
    speaker: 'bouchaib',
    speakerNameAr: 'المسؤول الحزبي (بوشعيب)',
    speakerNameFr: 'Le Cadre Partisan (Bouchaïb)',
    sceneTitleAr: 'المشهد الثاني - التضامن اللوجستي وحب الديمقراطية',
    sceneTitleFr: 'Scène 2 - La Solidarité Logistique & l\'Amour Civique',
    textAr: "أهلاً بسي نبيل، وتحية للمشاهدين. في البداية، يجب أن ننظر إلى النصف الممتلئ من الحقيبة.. عفواً، أقصد النصف الممتلئ من الكأس! ذلك الشخص الذي تم توقيفه ليس مزوراً، بل هو «ناخب مستعجل جداً». وبسبب شغفه بالديمقراطية وحبه لحزبنا، قرر أن يصوت نيابة عن جيرانه وأقربائه وعائلته ليوفر عليهم عناء الطوابير وشمس أيلول الحارقة. هذه تسمى «التضامن اللوجستي»، وليست خروقات!",
    textFr: "Bonjour cher Nabil. Voyons le côté à moitié plein de la mallette... pardon, du verre ! Cet homme n'est pas un fraudeur, c'est un « électeur très pressé ». Par amour de la démocratie et de notre parti, il a voté pour ses voisins pour leur éviter les files d'attente et le soleil brûlant. Cela s'appelle de la « solidarité logistique », pas de la fraude !",
    emotion: "ابتسامة واثقة، تبرير سريالي بارد، وسرعة بديهة متهكمة",
    emotionFr: "Sourire arrogant, justification surréaliste et aplomb désarmant",
    atmosphere: "مسؤول يرتدي بدلة مخملية يعدل ربطة عنقه بثقة مفرطة وفصاحة مستفزة",
    atmosphereFr: "Costume de luxe, cravate ajustée et rhétorique politicienne imperturbable",
    icon: "PartyPopper",
    bgGradient: "from-amber-950/90 via-yellow-950/60 to-black",
    sfxKey: "balloon_pop_dream",
    sfxNameAr: "🎈 نفاخة التضامن اللوجستي والصفير الساخر",
    sfxNameFr: "🎈 Baudruche de la Solidarité & Rire Ironique",
    specialDirection: "ابتسم وتحدث ببرود أعصاب تام؛ تعثر عمداً بفكاهة عند «النصف الممتلئ من الحقيبة... عفواً أقصد الكأس!»، ثم انطق «التضامن اللوجستي» بفخر كأنك اخترعت مفهوماً تنموياً جديداً!"
  },
  {
    id: 3,
    timeRange: "0:38 - 0:52",
    startSeconds: 38,
    endSeconds: 52,
    speaker: 'nabil',
    speakerNameAr: 'المذيع (نبيل)',
    speakerNameFr: 'Le Journaliste (Nabil)',
    sceneTitleAr: 'المشهد الثالث - ذهول المذيع: أوراق مختومة مسبقاً!',
    sceneTitleFr: 'Scène 3 - Stupeur : Bulletins Officiels Pré-tamponnés',
    textAr: "تضامن لوجستي؟! يا سيدي، الحقيبة كانت تحتوي على مئات الأوراق الرسمية المختومة والمؤشر عليها مسبقاً! من أين له بهذه الأوراق الرسمية التي من المفترض أن تكون داخل مكاتب التصويت وتحت حراسة مشددة؟",
    textFr: "Solidarité logistique ?! Monsieur, la mallette contenait des centaines de bulletins officiels dûment estampillés et déjà cochés ! D'où sortent ces documents qui devraient être sous scellés dans les bureaux de vote ?",
    emotion: "صدمة وذهول، مقاطعة حادة واستنكار قانوني",
    emotionFr: "Stupeur, interruption indignée et questionnement juridique percutant",
    atmosphere: "أوراق ترتجف في يد الصحفي ونظرة صدمة على وجهه",
    atmosphereFr: "Dossier en main, regard éberlué face à l'énormité de la réponse",
    icon: "ShieldAlert",
    bgGradient: "from-red-950/80 via-neutral-950 to-black",
    sfxKey: "destabilization_alarm",
    sfxNameAr: "⚡ صدمة الحقيقة ودقة التنبيه",
    sfxNameFr: "⚡ Choc de l'Évidence & Alerte",
    specialDirection: "قاطع بوشعيب بنبرة دهشة متفجرة: «تضامن لوجستي؟!»، واضغط بنبرتك على «مختومة ومؤشر عليها مسبقاً!» مع بحة خفيفة تظهر عدم تصديق ما تسمعه."
  },
  {
    id: 4,
    timeRange: "0:52 - 1:12",
    startSeconds: 52,
    endSeconds: 72,
    speaker: 'bouchaib',
    speakerNameAr: 'المسؤول الحزبي (بوشعيب)',
    speakerNameFr: 'Le Cadre Partisan (Bouchaïb)',
    sceneTitleAr: 'المشهد الرابع - عصر الذكاء الاصطناعي والدليفري الانتخابي',
    sceneTitleFr: 'Scène 4 - L\'Ère de l\'IA & du Vote à Emporter (Take-Away)',
    textAr: "يا سي نبيل، نحن نعيش في عصر «الذكاء الاصطناعي» والسرعة. المواطن أصبح يفضل خدمات «الدليفري» أو الـ «تيك آواي». لماذا يضيع المواطن وقته في الدخول إلى المعزل والبحث عن القلم؟ نحن وفرنا له الأوراق جاهزة، «مطبوعة ومصوت عليها ومختومة». ما عليه سوى وضعها في الصندوق. هذا يسمى «تقريب الإدارة من المواطنين»، أليس هذا ما تطالبون به دائماً في الصحافة؟",
    textFr: "Cher Nabil, nous vivons à l'ère de l'Intelligence Artificielle. Le citoyen préfère la livraison à domicile ou le « Take-away ». Pourquoi perdre du temps dans l'isoloir à chercher un stylo ? Nous lui fournissons le bulletin pré-rempli et validé. Il n'a qu'à le glisser dans l'urne. C'est cela « rapprocher l'administration des citoyens » !",
    emotion: "برود ثلجي، تسويق عبثي ومغالطة منطقية فاخرة",
    emotionFr: "Calme olympien, sophisme moderne et rhétorique publicitaire",
    atmosphere: "حركات يد دائرية توحي بالحداثة والذكاء الاصطناعي التكنولوجي",
    atmosphereFr: "Gestuelle assurée, invocation du progrès numérique pour justifier la fraude",
    icon: "Zap",
    bgGradient: "from-amber-950/90 via-yellow-950/60 to-black",
    sfxKey: "tractor_engine_wings",
    sfxNameAr: "🚀 أجنحة التكنولوجيا والدليفري السريع",
    sfxNameFr: "🚀 Ailes Numériques & Fast Delivery",
    specialDirection: "تحدث بنبرة المحاضر التكنولوجي العصري؛ استعمل كلمة «الدليفري والتيك آواي» بنبرة إعلانية ناعمة، ثم وجه السؤال الأخير للصحفي بابتسامة خبيثة منتصرة."
  },
  {
    id: 5,
    timeRange: "1:12 - 1:28",
    startSeconds: 72,
    endSeconds: 88,
    speaker: 'nabil',
    speakerNameAr: 'المذيع (نبيل)',
    speakerNameFr: 'Le Journaliste (Nabil)',
    sceneTitleAr: 'المشهد الخامس - الصناديق الزجاجية المصفوفة بالمسطرة',
    sceneTitleFr: 'Scène 5 - Les Urnes Rangées au Millimètre près',
    textAr: "حسناً، دعنا ننتقل إلى الفضيحة الثانية. المراقبون والمواطنون وثقوا بالصوت والصورة أن الأوراق داخل الصندوق الزجاجي لم تكن ملقاة بشكل عشوائي كالمعتاد، بل كانت مصفوفة ومرتبة بشكل هندسي متراصّ، كأنها رزمة كتب في مكتبة! كيف تفسر هذا التناسق السحري؟",
    textFr: "Passons au second scandale. Les observateurs ont filmé que dans l'urne transparente, les bulletins n'étaient pas jetés au hasard comme d'ordinaire, mais empilés avec une rigueur géométrique digne d'une bibliothèque ! Comment expliquer cet agencement magique ?",
    emotion: "محاولة استيعاب الصدمة، تدقيق في التفاصيل الهندسية السريالية",
    emotionFr: "Dépit dubitatif, soulignement du ridicule géométrique",
    atmosphere: "عرض لقطات فيديو للصندوق الزجاجي الشفاف وأوراقه المصفوفة كالمسطرة",
    atmosphereFr: "Preuves vidéo à l'appui, fascination morbide pour la triche maniaque",
    icon: "HelpCircle",
    bgGradient: "from-blue-950/80 via-neutral-950 to-black",
    sfxKey: "subversion_mystery",
    sfxNameAr: "📐 مسطرة الهندسة والترقب",
    sfxNameFr: "📐 Règle Géométrique & Mystère",
    specialDirection: "انطق «رزمة كتب في مكتبة!» بتعجب شديد، ثم انظر إلى بوشعيب متسائلاً بنظرة من ينتظر تبريراً مستحيلاً."
  },
  {
    id: 6,
    timeRange: "1:28 - 1:50",
    startSeconds: 88,
    endSeconds: 110,
    speaker: 'bouchaib',
    speakerNameAr: 'المسؤول الحزبي (بوشعيب)',
    speakerNameFr: 'Le Cadre Partisan (Bouchaïb)',
    sceneTitleAr: 'المشهد السادس - مديح النظام والجمالية والتستيف بالمسطرة',
    sceneTitleFr: 'Scène 6 - L\'Éloge de l\'Ordre & de la Géométrie Municipale',
    textAr: "سبحان الله! حتى النظام والنظافة أصبحا تهمة في هذا البلد؟ الشعب المغربي شعب ذواق ومحب للنظام. الناخبون في طنجة، تبارك الله عليهم، دخلوا واحداً تلو الآخر، وبدلاً من رمي الورقة بعشوائية، كانوا يضعونها برفق ويقومون بتسويتها بالمسطرة لتظهر بشكل لائق يعكس جمالية المدينة. نحن حزب يحترم الجمال والهندسة، وصناديقنا يجب أن تكون «مستفة» ومنظمة! هل تريدون رؤية الفوضى في الصناديق لتكونوا سعداء؟",
    textFr: "Subhanallah ! Même l'ordre et la propreté sont devenus des crimes ? Le peuple marocain a du goût. Les électeurs de Tanger sont entrés un à un et, au lieu de jeter le papier n'importe comment, l'ont déposé délicatement en l'alignant à la règle pour honorer l'esthétique de la ville. Nos urnes doivent être rangées au cordeau ! Voulez-vous le chaos pour être heureux ?",
    emotion: "لهجة وعظية تقية، عتاب مسرحي وتبجح بالجمالية",
    emotionFr: "Ton pastoral et moralisateur, faux scandaleux et lyrisme esthétique",
    atmosphere: "رفع السبابة، ملامح التأثر المصطنع، والدفاع عن الذوق المعماري للصناديق",
    atmosphereFr: "Index levé, feinte indignation patriotique et défense passionnée du rangement",
    icon: "Sparkles",
    bgGradient: "from-amber-950/90 via-yellow-950/60 to-black",
    sfxKey: "cake_knife_laughter",
    sfxNameAr: "📏 مسطرة النظام والتستيف المعماري",
    sfxNameFr: "📏 Règle Métrique & Rires Ironiques",
    specialDirection: "ابدأ بـ «سبحان الله!» بنبرة وعظ ديني مصطنع، ثم ارفع نبرتك عند «مستفة ومنظمة!» واختم بنبرة التحدي: «هل تريدون رؤية الفوضى لتكونوا سعداء؟»."
  },
  {
    id: 7,
    timeRange: "1:50 - 2:04",
    startSeconds: 110,
    endSeconds: 124,
    speaker: 'nabil',
    speakerNameAr: 'المذيع (نبيل)',
    speakerNameFr: 'Le Journaliste (Nabil)',
    sceneTitleAr: 'المشهد السابع - شراء الأصوات وتوزيع الأموال علناً',
    sceneTitleFr: 'Scène 7 - Achat de Voix & Distribution Publique de Billets',
    textAr: "يا سيد بوشعيب، الشهود أكدوا أيضاً وجود عمليات دفع رشاوي وتوزيع للأموال أمام مراكز التصويت علناً لشراء الأصوات. هل هذا أيضاً يندرج تحت باب «النظام والجمالية»؟",
    textFr: "M. Bouchaïb, des témoins attestent de distributions d'argent et de corruption directe devant les bureaux de vote pour acheter les consciences. Cela relève-t-il aussi de « l'ordre et de l'esthétique » ?",
    emotion: "نظرة يأس إلى الكاميرا، مواجهة حاسمة بالقرائن الفجة",
    emotionFr: "Regard d'accablement vers la caméra, confrontation ultime face à la corruption",
    atmosphere: "صمت ثقيل في الأستوديو وصوت أوراق نقدية متخيلة",
    atmosphereFr: "Silence de plomb en plateau, accablement d'un journaliste face au cynisme",
    icon: "ShieldAlert",
    bgGradient: "from-rose-950/90 via-neutral-950 to-black",
    sfxKey: "crisis_punch",
    sfxNameAr: "💥 صفعة السؤال والمال الموزع",
    sfxNameFr: "💥 Impact de la Vérité & Tintement d'Argent",
    specialDirection: "انظر إلى الكاميرا أولاً بتنهيدة يأس، ثم توجه إلى بوشعيب بنبرة هادئة لكنها لاذعة وقاتلة: «هل هذا أيضاً يندرج تحت باب النظام والجمالية؟»."
  },
  {
    id: 8,
    timeRange: "2:04 - 2:32",
    startSeconds: 124,
    endSeconds: 152,
    speaker: 'bouchaib',
    speakerNameAr: 'المسؤول الحزبي (بوشعيب)',
    speakerNameFr: 'Le Cadre Partisan (Bouchaïb)',
    sceneTitleAr: 'المشهد الثامن - الدعم الاجتماعي المباشر للاقتناء الانتخابي',
    sceneTitleFr: 'Scène 8 - L\'Aide Sociale Directe à l\'Acquisition Électorale',
    textAr: "أوه.. أنت تقصد «الدعم الاجتماعي المباشر للاقتناء الانتخابي»! يا سي نبيل، تلك لم تكن رشاوي، بل كانت «مصاريف النقل والجيوب الفارغة». نحن نعرف أن المواطن يعاني من غلاء الأسعار، وبما أنه جاء ليقوم بواجبه الوطني، فمن كرم الحزب وأخلاقه أن يمنحه «بدل تنقل» وبعض «المساعدة الغذائية» لتشجيعه. أين هو العيب في إدخال الفرحة على قلوب الفقراء يوم العيد الديمقراطي؟ أنا أقولها لك علناً: كل هذه الضجة هي «مؤامرة وبكاء وعويل» من الأحزاب الخاسرة التي لا تمتلك حقائب كحقائبنا، ولا وعياً هندسياً كوعي ناخبينا!",
    textFr: "Oh... vous voulez parler de « l'Aide Sociale Directe à l'Acquisition Électorale » ! Cher Nabil, ce n'étaient pas des pots-de-vin, mais des indemnités de transport pour poches vides. Face à l'inflation, la générosité du parti offre une aide pour encourager le devoir national. Où est le mal à réjouir les pauvres le jour de la fête démocratique ? Tout ceci n'est que jalousie et pleurnicheries des partis perdants qui n'ont ni nos mallettes, ni la conscience géométrique de nos électeurs !",
    emotion: "ضحكة خفيفة، تبجح سياسي لا محدود، وهجوم مضاد ناري",
    emotionFr: "Rire léger méprisant, rhétorique orwellienne et contre-attaque jubilatoire",
    atmosphere: "توزيع ابتسامات عريضة وتصفيق حزبي افتراضي مع شعور بالانتصار المطلق",
    atmosphereFr: "Triomphalisme absolu, euphémismes cyniques et autodérision involontaire",
    icon: "PartyPopper",
    bgGradient: "from-amber-950/90 via-yellow-950/60 to-black",
    sfxKey: "cake_knife_laughter",
    sfxNameAr: "💰 كرم الحزب وقهقهة العيد الديمقراطي",
    sfxNameFr: "💰 Générosité Partisane & Rires Triomphants",
    specialDirection: "أطلق ضحكة خفيفة («أوه...»)، ثم انطق المصطلح الجديد «الدعم الاجتماعي المباشر للاقتناء الانتخابي» كأنه مرسوم حكومي رسمي، ثم هاجم الأحزاب الخاسرة بنبرة فخر ساحقة: «لا تمتلك حقائب كحقائبنا!»."
  },
  {
    id: 9,
    timeRange: "2:32 - 2:48",
    startSeconds: 152,
    endSeconds: 168,
    speaker: 'nabil',
    speakerNameAr: 'المذيع (نبيل)',
    speakerNameFr: 'Le Journaliste (Nabil)',
    sceneTitleAr: 'المشهد التاسع - إسدال الستار: انتهت المسرحية!',
    sceneTitleFr: 'Scène 9 - Fin de la Pièce de Théâtre... Pardon, de l\'Interview !',
    textAr: "شكراً لك سيد بوشعيب، المتحدث باسم الحزب المتصدر، على هذه التوضيحات التي... فتحت شهيتنا للحقائب. مشاهدينا، انتهت المسرحية... عفواً، انتهت المقابلة، وإلى اللقاء في العرض القادم!",
    textFr: "Merci M. Bouchaïb pour ces clarifications qui... nous ont ouvert l'appétit pour les mallettes. Chers téléspectateurs, la pièce de théâtre est terminée... pardon, l'interview est terminée. À la prochaine représentation !",
    emotion: "تنهيدة عميقة، سخرية سوداء وإغلاق الملف أمام الكاميرا",
    emotionFr: "Profond soupir, clôture du dossier et ironie finale grinçante",
    atmosphere: "إطفاء أضواء الأستوديو تدريجياً وموسيقى نهاية ساخرة",
    atmosphereFr: "Extinction des projecteurs, dossier refermé et musique burlesque finale",
    icon: "Radio",
    bgGradient: "from-blue-950/90 via-neutral-950 to-black",
    sfxKey: "balloon_pop_dream",
    sfxNameAr: "🎭 موسيقى النهاية الساخرة وتصفيق الستار",
    sfxNameFr: "🎭 Musique Burlesque Finale & Rideau",
    specialDirection: "أغلق ملف الأوراق على الطاولة بصوت مسموع، تنهد بعمق، ثم قل بتأنٍ: «انتهت المسرحية... عفواً انتهت المقابلة» مع نظرة ساخرة تودع المشاهدين."
  }
];

export const FLYING_BRIEFCASE_FULL_SCRIPT_AR = FLYING_BRIEFCASE_SCENES.map(s => {
  return `${s.speakerNameAr}:
"${s.textAr}"`;
}).join('\n\n');

export const FLYING_BRIEFCASE_FULL_SCRIPT_FR = FLYING_BRIEFCASE_SCENES.map(s => {
  return `${s.speakerNameFr}:
« ${s.textFr} »`;
}).join('\n\n');


export interface BezmenovStageDomain {
  id: number;
  titleAr: string;
  titleFr: string;
  methodAr: string;
  methodFr: string;
}

export interface BezmenovStage {
  stageNumber: number;
  titleAr: string;
  titleFr: string;
  codeName: string;
  durationAr: string;
  durationFr: string;
  durationCategory: 'decade' | 'multi-year' | 'months' | 'continuous';
  goalAr: string;
  goalFr: string;
  domains: BezmenovStageDomain[];
  toolsAr: string[];
  toolsFr: string[];
  vocalDirectionAr: string;
  vocalDirectionFr: string;
  sfxKey: string;
  accentColor: string;
  bgGradient: string;
}

/** Complete Structured Blueprint Data: Yuri Bezmenov's 4 Stages of Ideological Subversion */
export const YURI_BEZMENOV_4_STAGES: BezmenovStage[] = [
  {
    stageNumber: 1,
    titleAr: "إفساد الأخلاق وتغيير الإدراك",
    titleFr: "Démoralisation (Altération de la Perception)",
    codeName: "Demoralization",
    durationAr: "من 15 إلى 20 سنة (المدة الكافية لتربية جيل واحد)",
    durationFr: "De 15 à 20 ans (temps nécessaire pour éduquer une génération)",
    durationCategory: "decade",
    goalAr: "تدمير المناعة الفكرية والقيمية للمجتمع وتشويه إدراكه للواقع.",
    goalFr: "Détruire l'immunité intellectuelle et morale de la société et altérer sa perception de la réalité.",
    domains: [
      {
        id: 1,
        titleAr: "الدين والمبادئ",
        titleFr: "Religion et Principes",
        methodAr: "تسييس الدين، تدمير الهيبة الدينية، واستبداله بطوائف أو أفكار مادية غريبة.",
        methodFr: "Politisation de la religion, destruction de l'autorité morale et substitution par des sectes ou idéologies matérialistes."
      },
      {
        id: 2,
        titleAr: "التعليم",
        titleFr: "Éducation et Savoir",
        methodAr: "إبعاد الطلاب عن دراسة العلوم الحقيقية والمفيدة، والتركيز على أيديولوجيات غير منتجة ونسبية الأخلاق.",
        methodFr: "Éloigner les étudiants des sciences fondamentales au profit d'idéologies stériles et du relativisme moral absolu."
      },
      {
        id: 3,
        titleAr: "الحياة الاجتماعية",
        titleFr: "Vie Sociale et Famille",
        methodAr: "تدمير مفهوم الأسرة التقليدية، وتفتيت الروابط بين الأفراد لزيادة العزلة والأنشطة الفردية.",
        methodFr: "Déstabilisation du noyau familial traditionnel et atomisation des liens sociaux pour exacerber l'isolement individuel."
      },
      {
        id: 4,
        titleAr: "الإعلام والثقافة",
        titleFr: "Médias et Culture",
        methodAr: "تلميع الشخصيات الهابطة، ونشر محتوى تافه يلهي المجتمع عن قضاياه المصيرية.",
        methodFr: "Glorification de figures superficielles et diffusion massive de contenus futiles pour anesthésier la vigilance collective."
      }
    ],
    toolsAr: [
      "المناهج الدراسية الموجهة",
      "المنصات الإعلامية",
      "الجمعيات الحقوقية الوهمية",
      "التمويلات الأجنبية المشبوهة للثقافة والفنون"
    ],
    toolsFr: [
      "Programmes scolaires orientés",
      "Plateformes médiatiques de diversion",
      "ONG et associations de façade",
      "Financements étrangers occultes pour la culture et l'art"
    ],
    vocalDirectionAr: "نبرة هادئة، تحليلية وباردة، كطبيب يشخص مرضاً خفياً يمتد لعقدين كاملين. نطق بطيء وتأكيدي على الكلمات المفتاحية.",
    vocalDirectionFr: "Ton calme, analytique et clinique, comparable à un médecin diagnostiquant froidement une maladie insidieuse.",
    sfxKey: "demoralization_cold",
    accentColor: "blue",
    bgGradient: "from-blue-950/70 via-slate-950 to-black"
  },
  {
    stageNumber: 2,
    titleAr: "زعزعة الاستقرار",
    titleFr: "Déstabilisation (Rupture Structurelle)",
    codeName: "Destabilization",
    durationAr: "من 2 إلى 5 سنوات",
    durationFr: "De 2 à 5 ans",
    durationCategory: "multi-year",
    goalAr: "ضرب البنية التحتية، الاقتصاد، والأنظمة الدفاعية والأمنية للدولة.",
    goalFr: "Frapper les infrastructures critiques, l'économie réelle et les piliers de défense et de sécurité de l'État.",
    domains: [
      {
        id: 1,
        titleAr: "الاقتصاد",
        titleFr: "Économie et Travail",
        methodAr: "تدمير العلاقات العمالية، تشجيع الإضرابات والاحتجاجات المستمرة، وزيادة الديون والاعتماد على الخارج.",
        methodFr: "Saccage du dialogue social, incitation aux grèves perpétuelles, explosion de la dette et dépendance extérieure."
      },
      {
        id: 2,
        titleAr: "العلاقات والقانون",
        titleFr: "Cohésion Sociale et Droit",
        methodAr: "دفع المجتمع نحو الاستقطاب الحاد (عنصري، طبقي، سياسي)، بحيث تصبح المساومة مستحيلة وتغيب لغة الحوار.",
        methodFr: "Polarisation radicale (ethnique, sociale, partisane) rendant tout compromis impossible et annihilant le dialogue."
      },
      {
        id: 3,
        titleAr: "الأمن والدفاع",
        titleFr: "Sécurité et Justice",
        methodAr: "إضعاف هيبة الأمن والقضاء، واختراق مراكز صناعة القرار لتعطيل القوانين الصارمة.",
        methodFr: "Érosion de l'autorité policière et judiciaire, et infiltration des centres de décision pour paralyser les lois."
      }
    ],
    toolsAr: [
      "الاتحادات العمالية الراديكالية",
      "الجماعات الحقوقية المتطرفة",
      "وسائل الإعلام المحرضة",
      "بث الشائعات لضرب الثقة في العملة والأسواق المحلية"
    ],
    toolsFr: [
      "Syndicats radicaux politisés",
      "Groupuscules extrémistes",
      "Médias incendiaires et chambre d'écho",
      "Rumeurs ciblées pour couler la monnaie et la confiance des marchés"
    ],
    vocalDirectionAr: "نبرة تصاعدية مشدودة، إيقاع أسرع، يعكس القلق والتوتر والاستقطاب الحاد وحسم الموقف.",
    vocalDirectionFr: "Tension croissante, rythme accéléré, anxiété sourde sur les chocs économiques et ton tranchant sur la fracture.",
    sfxKey: "destabilization_alarm",
    accentColor: "amber",
    bgGradient: "from-amber-950/70 via-neutral-950 to-black"
  },
  {
    stageNumber: 3,
    titleAr: "صناعة الأزمة",
    titleFr: "Crise (Bascule et Effondrement)",
    codeName: "Crisis",
    durationAr: "من بضعة أسابيع إلى بضعة أشهر فقط",
    durationFr: "De quelques semaines à quelques mois seulement",
    durationCategory: "months",
    goalAr: "دفع المجتمع المصاب بالاستقطاب إلى حافة الانهيار التام لإحداث تغيير في السلطة.",
    goalFr: "Précipiter une société polarisée au bord du gouffre total afin de provoquer un changement de régime.",
    domains: [
      {
        id: 1,
        titleAr: "الشلل السياسي",
        titleFr: "Paralysie Politique",
        methodAr: "عجز الحكومة عن اتخاذ القرارات، وانقسام حاد في مؤسسات الدولة السيادية.",
        methodFr: "Incapacité gouvernementale à légiférer et scission aiguë au sein des institutions régaliennes."
      },
      {
        id: 2,
        titleAr: "الفوضى العارمة",
        titleFr: "Chaos et Violences",
        methodAr: "اندلاع احتجاجات عنيفة أو اشتباكات مسلحة في الشوارع، أو انهيار مفاجئ وصادم في الاقتصاد (تضخم مفرط، غياب السلع).",
        methodFr: "Éruptions de violences de rue, heurts armés ou krach économique brutal (hyperinflation, pénurie de denrées)."
      },
      {
        id: 3,
        titleAr: "صناعة الذعر",
        titleFr: "Psychose et Panique Collective",
        methodAr: "جعل المواطن العادي يصاب بالرعب على حياته ومستقبله، مما يدفعه للمطالبة بـ «مخلص» يعيد النظام بأي ثمن.",
        methodFr: "Terreur généralisée poussant le citoyen traumatisé à implorer un « sauveur » autoritaire à n'importe quel prix."
      }
    ],
    toolsAr: [
      "الجماعات المسلحة أو الخلايا النائمة",
      "اغتيال شخصيات بارزة لإشعال الفتنة",
      "إغلاق المرافق الحيوية فجأة",
      "الترهيب الإعلامي المكثف"
    ],
    toolsFr: [
      "Cellules dormantes et milices armées",
      "Assassinats ciblés de personnalités clés pour attiser la sédition",
      "Blocage soudain des infrastructures vitales (eau, énergie, transports)",
      "Terreur médiatique intensive et guerre psychologique"
    ],
    vocalDirectionAr: "ذروة الإثارة، قوية، جهورية، بأسلوب الخطاب العسكري/الإخباري العاجل (Punchy)، مشحونة بالصدمة.",
    vocalDirectionFr: "Climax dramatique, puissant, autoritaire, style flash d'information d'urgence (Punchy) marquant la rupture.",
    sfxKey: "crisis_punch",
    accentColor: "red",
    bgGradient: "from-red-950/80 via-neutral-950 to-black"
  },
  {
    stageNumber: 4,
    titleAr: "التطبيع",
    titleFr: "Normalisation (Verrouillage Total)",
    codeName: "Normalization",
    durationAr: "مستمرة (حتى يحدث انقلاب أو مواجهة عسكرية أخرى)",
    durationFr: "Continue (jusqu'à un nouveau coup d'État ou conflit militaire)",
    durationCategory: "continuous",
    goalAr: "تثبيت النظام الجديد الصديق للمخرّب، وإجبار المجتمع على قبول الواقع الجديد تحت شعار «الاستقرار».",
    goalFr: "Enraciner le nouveau pouvoir inféodé et contraindre la population à accepter le fait accompli sous couvert de « stabilité ».",
    domains: [
      {
        id: 1,
        titleAr: "السيطرة على الحكم",
        titleFr: "Capture du Pouvoir",
        methodAr: "استبدال السلطة القديمة بحكومة موالية أو مجلس عسكري أو نظام ديكتاتوري يفرض السيطرة المطلقة.",
        methodFr: "Remplacement du régime déchu par un gouvernement fantoche, junte ou dictature exerçant un contrôle absolu."
      },
      {
        id: 2,
        titleAr: "تصفية الأدوات السابقة",
        titleFr: "Purge des « Idiots Utiles »",
        methodAr: "إعدام أو سجن أو إسكات «المغفلين النافعين» (Useful Idiots) من النشطاء والمثقفين الذين ساعدوا في التخريب؛ لأنهم سيعترضون فور اكتشافهم كذب النظام الجديد.",
        methodFr: "Exécution, emprisonnement ou musellement des « Idiots Utiles » (intellectuels et militants activistes ayant servi le complot)."
      },
      {
        id: 3,
        titleAr: "فرض الأمر الواقع",
        titleFr: "Ordre Nouveau et Répression",
        methodAr: "قمع أي معارضة متبقية، وإعادة تنظيم المجتمع والتعليم والاقتصاد وفق الرؤية الجديدة.",
        methodFr: "Éradication méthodique de toute résistance et remodelage total de la société, de l'école et de l'économie."
      }
    ],
    toolsAr: [
      "القوة العسكرية والأمنية الصارمة",
      "الرقابة الشديدة على وسائل التواصل والإعلام",
      "المحاكمات الصورية",
      "الوعود الزائفة بالانتعاش الاقتصادي"
    ],
    toolsFr: [
      "Appareil répressif militaro-policier draconien",
      "Censure totale des médias et des réseaux numériques",
      "Procès staliniens et purges sommaires",
      "Mirages et fausses promesses de prospérité future"
    ],
    vocalDirectionAr: "نبرة تهكمية خفيفة ثم هبوط تدريجي نحو الجمود والاستسلام التام، نطق عبارة «إعادة النظام والاستقرار» ببرود رسمي حديدي.",
    vocalDirectionFr: "Ralentissement rigide, résignation amère, ton bureaucratique glacé sur le slogan du prétendu rétablissement de l'ordre.",
    sfxKey: "bezmenov_whisper",
    accentColor: "slate",
    bgGradient: "from-zinc-950 via-slate-950 to-black"
  }
];

/** Raw Pristine Arabic Text provided for ideological subversion blueprint */
export const YURI_BEZMENOV_RAW_TEXT_AR = `مخطط التخريب الأيديولوجي وإسقاط الدول (حسب يوري بيزمينوف)
===================================================

المرحلة الأولى: إفساد الأخلاق وتغيير الإدراك (Demoralization)
-----------------------------------------------------------
* الهدف: تدمير المناعة الفكرية والقيمية للمجتمع وتشوية إدراكه للواقع.
* المدة الزمنية: من 15 إلى 20 سنة (المدة الكافية لتربية جيل واحد).
* مجالات الاستهداف وطريقة التطبيق:
  1. الدين والمبادئ: تسييس الدين، تدمير الهيبة الدينية، واستبداله بطوائف أو أفكار مادية غريبة.
  2. التعليم: إبعاد الطلاب عن دراسة العلوم الحقيقية والمفيدة، والتركيز على أيديولوجيات غير منتجة ونسبية الأخلاق.
  3. الحياة الاجتماعية: تدمير مفهوم الأسرة التقليدية، وتفتيت الروابط بين الأفراد لزيادة العزلة والأنشطة الفردية.
  4. الإعلام والثقافة: تلميع الشخصيات الهابطة، ونشر محتوى تافه يلهي المجتمع عن قضاياه المصيرية.
* الأدوات المستعملة: المناهج الدراسية الموجهة، المنصات الإعلامية، الجمعيات الحقوقية الوهمية، والتمويلات الأجنبية المشبوهة للثقافة والفنون.


المرحلة الثانية: زعزعة الاستقرار (Destabilization)
--------------------------------------------------
* الهدف: ضرب البنية التحتية، الاقتصاد، والأنظمة الدفاعية والأمنية للدولة.
* المدة الزمنية: من 2 إلى 5 سنوات.
* مجالات الاستهداف وطريقة التطبيق:
  1. الاقتصاد: تدمير العلاقات العمالية، تشجيع الإضرابات والاحتجاجات المستمرة، وزيادة الديون والاعتماد على الخارج.
  2. العلاقات والقانون: دفع المجتمع نحو الاستقطاب الحاد (عنصري، طبقي، سياسي)، بحيث تصبح المساومة مستحيلة وتغيب لغة الحوار.
  3. الأمن والدفاع: إضعاف هيبة الأمن والقضاء، واختراق مراكز صناعة القرار لتعطيل القوانين الصارمة.
* الأدوات المستعملة: الاتحادات العمالية الراديكالية، الجماعات الحقوقية المتطرفة، وسائل الإعلام المحرضة، وبث الشائعات لضرب الثقة في العملة والأسواق المحلية.


المرحلة الثالثة: صناعة الأزمة (Crisis)
-------------------------------------
* الهدف: دفع المجتمع المصاب بالاستقطاب إلى حافة الانهيار التام لإحداث تغيير في السلطة.
* المدة الزمنية: من بضعة أسابيع إلى بضعة أشهر فقط.
* مجالات الاستهداف وطريقة التطبيق:
  1. الشلل السياسي: عجز الحكومة عن اتخاذ القرارات، وانقسام حاد في مؤسسات الدولة السيادية.
  2. الفوضى العارمة: اندلاع احتجاجات عنيفة أو اشتباكات مسلحة في الشوارع، أو انهيار مفاجئ وصادم في الاقتصاد (تضخم مفرط، غياب السلع).
  3. صناعة الذعر: جعل المواطن العادي يصاب بالرعب على حياته ومستقبله، مما يدفعه للمطالبة بـ "مخلص" يعيد النظام بأي ثمن.
* الأدوات المستعملة: الجماعات المسلحة أو الخلايا النائمة، اغتيال شخصيات بارزة لإشعال الفتنة، إغلاق المرافق الحيوية فجأة، والترهيب الإعلامي المكثف.


المرحلة الرابعة: التطبيع (Normalization)
---------------------------------------
* الهدف: تثبيت النظام الجديد الصديق للمخرّب، وإجبار المجتمع على قبول الواقع الجديد تحت شعار "الاستقرار".
* المدة الزمنية: مستمرة (حتى يحدث انقلاب أو مواجهة عسكرية أخرى).
* مجالات الاستهداف وطريقة التطبيق:
  1. السيطرة على الحكم: استبدال السلطة القديمة بحكومة موالية أو مجلس عسكري أو نظام ديكتاتوري يفرض السيطرة المطلقة.
  2. تصفية الأدوات السابقة: إعدام أو سجن أو إسكات "المغفلين النافعين" (Useful Idiots) من النشطاء والمثقفين الذين ساعدوا في التخريب؛ لأنهم سيعترضون فور اكتشافهم كذب النظام الجديد.
  3. فرض الأمر الواقع: قمع أي معارضة متبقية، وإعادة تنظيم المجتمع والتعليم والاقتصاد وفق الرؤية الجديدة.
* الأدوات المستعملة: القوة العسكرية والأمنية الصارمة، الرقابة الشديدة على وسائل التواصل والإعلام، المحاكمات الصورية، والوعود الزائفة بالانتعاش الاقتصادي.`;

/** 0. Special Geopolitical & Psychological Subversion Scenario (Yuri Bezmenov Model - Full Blueprint) */
export const BEZMENOV_SUBVERSION_SCENES: StoryScene[] = [
  {
    id: 1,
    timeRange: "0:00 - 0:15",
    startSeconds: 0,
    endSeconds: 15,
    speaker: 'narrator',
    speakerNameFr: 'Introduction (Suspense & Avertissement)',
    speakerNameAr: 'المقدمة (تساؤل غامض ومحذر)',
    textFr: "Peut-on faire s'effondrer une grande puissance sans tirer un seul coup de feu ? ... Oui, à travers un plan méticuleux connu sous le nom de : subversion idéologique et guerre psychologique.",
    textAr: "هَلْ يُمْكِنُ إِسْقَاطُ دَوْلَةٍ كُبْرَى دُونَ إِطْلَاقِ رَصَاصَةٍ وَاحِدَةٍ؟ ... نَعَمْ، عَبْرَ خُطَّةٍ دَقِيقَةٍ تُعْرَفُ بِاسْمِ: التَّخْرِيبِ الأَيْدِيُولُوجِي وَإِسْقَاطِ الدُّوَلِ مِنْ الدَّاخِلِ.",
    emotion: "تساؤلية، غامضة، دافئة ولكنها تحمل نبرة تحذير استراتيجي",
    emotionFr: "Interrogatif, mystérieux, chaleureux avec mise en garde solennelle",
    atmosphere: "سؤال استنكاري بطيء وظلال تحقيق استقصائي ونبرة تحذير",
    atmosphereFr: "Suspense géopolitique, silence expressif et mise en garde",
    icon: "HelpCircle",
    bgGradient: "from-slate-950 via-zinc-900 to-black",
    sfxKey: "subversion_mystery",
    sfxNameFr: "🕵️ Mystère de la Subversion & Question Clé",
    sfxNameAr: "🕵️ غموض التخريب وسؤال الصدمة",
    specialDirection: 'ابدأ بسؤال استنكاري بطيء: "هل يمكن إسقاط دولة كبرى...؟" (اترك ثانية صمت بعد السؤال ليعالج المستمع الفكرة). وعند جملة: "خطة تُعرف باسم..." اخفض طبقة صوتك قليلاً (Sub-tone) لزيادة عامل الغموض.',
    specialDirectionFr: 'Commencer par une question rhétorique lente (1s de silence). Sur "plan connu sous le nom de...", baisser légèrement le timbre (Sub-tone) pour accentuer le mystère.'
  },
  {
    id: 2,
    timeRange: "0:15 - 0:45",
    startSeconds: 15,
    endSeconds: 45,
    speaker: 'narrator',
    speakerNameFr: 'Phase 1 : Démoralisation (15 à 20 ans)',
    speakerNameAr: 'المرحلة الأولى: إفساد الأخلاق وتغيير الإدراك (15 - 20 سنة)',
    textFr: "Première phase : la démoralisation (quinze à vingt ans). Objectif : détruire l'immunité intellectuelle et altérer la perception du réel. Cibles : politiser la religion, corrompre l'éducation, briser la famille et promouvoir la futilité médiatique.",
    textAr: "المَرْحَلَةُ الأُولَى: إِفْسَادُ الأَخْلَاقِ وَتَغْيِيرُ الإِدْرَاكِ (Demoralization). مُدَّتُهَا مِنْ 15 إِلَى 20 سَنَةً؛ هَدَفُهَا تَدْمِيرُ المَنَاعَةِ الفِكْرِيَّةِ وَالقِيَمِيَّةِ. مَجَالَاتُهَا: تَيْسِيسُ الدِّينِ، إِفْرَاغُ التَّعْلِيمِ، تَفْتِيتُ الأُسْرَةِ، وَتَلْمِيعُ التَّفَاهَةِ عَبْرَ الإِعْلَامِ وَالمَنَاهِجِ المُوَجَّهَةِ.",
    emotion: "هادئة، تحليلية، أشبه بطبيب يشخص مرضاً ببرود",
    emotionFr: "Calme, analytique, comparable à un médecin diagnostiquant froidement une maladie",
    atmosphere: "تشخيص سريري بارد وزمن بطيء يمتد لعقدين كاملين لتربية جيل ممسوخ الهوية",
    atmosphereFr: "Diagnostic clinique froid, décennies d'infiltration lente et subversion des valeurs",
    icon: "Layers",
    bgGradient: "from-blue-950/70 via-slate-950 to-black",
    sfxKey: "demoralization_cold",
    sfxNameFr: "⏱️ Démoralisation & Diagnostic Clinique",
    sfxNameAr: "⏱️ نزع الأخلاق والتشخيص السريري البارد",
    specialDirection: 'اقرأ المدة الزمنية "من خمس عشرة إلى عشرين سنة" ببطء شديد لتوضيح عمق وخطورة بناء جيل مغيب. اضغط بنبرتك (Stress) على مجالات الاستهداف: الدين، التعليم، الأسرة، الإعلام.',
    specialDirectionFr: 'Lire la durée "de quinze à vingt ans" très lentement pour faire ressentir sa gravité. Appuyer fortement (Stress) sur les mots-clés : religion, éducation, famille, médias.'
  },
  {
    id: 3,
    timeRange: "0:45 - 1:15",
    startSeconds: 45,
    endSeconds: 75,
    speaker: 'narrator',
    speakerNameFr: 'Phase 2 : Déstabilisation (2 à 5 ans)',
    speakerNameAr: 'المرحلة الثانية: زعزعة الاستقرار (2 - 5 سنوات)',
    textFr: "Deuxième phase : la déstabilisation (deux à cinq ans). Objectif : frapper l'économie et la sécurité. Outils : incitation aux grèves, polarisation sociale et raciale extrême rendant le compromis impossible, et affaiblissement de l'autorité policière.",
    textAr: "المَرْحَلَةُ الثَّانِيَةُ: زَعْزَعَةُ الاسْتِقْرَارِ (Destabilization). وَتَسْتَمِرُّ مِنْ سَنَتَيْنِ إِلَى 5 سَنَوَاتٍ؛ لِضَرْبِ البِنْيَةِ التَّحْتِيَّةِ، الاِقْتِصَادِ، وَالأَمْنِ. إِشْعَالُ الإِضْرَابَاتِ، دَفْعُ المُجْتَمَعِ نَحْوَ الاسْتِقْطَابِ الحَادِّ حَتَّى تَغِيبَ لُغَةُ الحِوَارِ، وَإِضْعَافُ هَيْبَةِ القَضَاءِ وَالأَمْنِ.",
    emotion: "تصاعدية، مشدودة، إيقاع أسرع قليلاً، يعكس تصاعد النيران والأزمات",
    emotionFr: "Tension croissante, rythme accéléré, anxiété palpable et hostilité",
    atmosphere: "أزمة اقتصادية وسياسية متسارعة واستقطاب مجتمعي حاد وشائعات مصرفية",
    atmosphereFr: "Choc économique, politisation, rumeurs monétaires et fracture sociale",
    icon: "ShieldAlert",
    bgGradient: "from-amber-950/70 via-neutral-950 to-black",
    sfxKey: "destabilization_alarm",
    sfxNameFr: "⚡ Pulsations d'Anxiété & Fracture Sociale",
    sfxNameAr: "⚡ نبضات القلق والاستقطاب الحاد",
    specialDirection: 'أظهر نبرة "القلق المحسوس" في صوتك عند نطق "ضرب الاقتصاد، واستقطاب حاد". واجعل نبرتك حاسمة عند جملة "تغيب لغة الحوار وتتعطل القوانين".',
    specialDirectionFr: 'Manifester une anxiété palpable sur "ضَرْبُ الاِقْتِصَادِ، وَالأَمْنِ". Ton incisif et tranchant sur "تَغِيبُ لُغَةُ الحِوَارِ".'
  },
  {
    id: 4,
    timeRange: "1:15 - 1:45",
    startSeconds: 75,
    endSeconds: 105,
    speaker: 'narrator',
    speakerNameFr: 'Phase 3 : Fabrication de la Crise (Semaines à Mois)',
    speakerNameAr: 'المرحلة الثالثة: صناعة الأزمة (أسابيع إلى أشهر)',
    textFr: "Troisième phase : la crise ! Quelques semaines à quelques mois suffisent. Paralysie totale du pouvoir, éruptions violentes dans les rues, effondrement économique brutal et psychose collective poussant le peuple à supplier pour un sauveur à tout prix !",
    textAr: "المَرْحَلَةُ الثَّالِثَةُ: صِنَاعَةُ الأَزْمَةِ (Crisis)! مِنْ بِضْعَةِ أَسَابِيعَ إِلَى أَشْهُرٍ فَقَطْ؛ شَلَلٌ سِيَاسِيٌّ تَامٌّ، وَفَوْضَى عَارِمَةٌ وَاشْتِبَاكَاتٌ فِي الشَّوَارِعِ، تَتَرَافَقُ مَعَ صِنَاعَةِ الذُّعْرِ الشَّامِلِ.. مِمَّا يَدْفَعُ المُواطِنَ لِلْمُطَالَبَةِ بـ «مُخَلِّصٍ» يُعِيدُ النِّظَامَ بِأَيِّ ثَمَنٍ!",
    emotion: "ذروة الإثارة، قوية، جهورية، بأسلوب النشرات العاجلة والصدمة الوطنية",
    emotionFr: "Climax dramatique, puissant, autoritaire, style flash d'information d'urgence",
    atmosphere: "صدمة وفوضى عارمة وشوارع مشتعلة وحكومة مشلولة ورعب عام",
    atmosphereFr: "Déflagration chaotique, panique civile et appel désespéré à l'ordre",
    icon: "AlertOctagon",
    bgGradient: "from-red-950/80 via-neutral-950 to-black",
    sfxKey: "crisis_punch",
    sfxNameFr: "💥 Impact Brutal de Crise & Chaos",
    sfxNameAr: "💥 صدمة الأزمة والذعر الشامل",
    specialDirection: 'كلمة "صناعة الأزمة!" يجب أن تخرج بقوة وثقة عالية (Punchy). انطق "شلل سياسي تام وفوضى عارمة" بتسارع درامي، ثم خفف النبرة عند "المطالبة بمخلص يعيد النظام بأي ثمن" لتعكس حالة اليأس والرضوخ.',
    specialDirectionFr: 'Prononcer "صِنَاعَةُ الأَزْمَةِ" avec puissance (Punchy). Accélérer sur le chaos et la paralysie, puis ralentir sur la supplication du prétendu sauveur.'
  },
  {
    id: 5,
    timeRange: "1:45 - 2:15",
    startSeconds: 105,
    endSeconds: 135,
    speaker: 'narrator',
    speakerNameFr: 'Phase 4 : Normalisation & Purge (Continue)',
    speakerNameAr: 'المرحلة الرابعة: التطبيع وتصفية المغفلين النافعين (مستمرة)',
    textFr: "Quatrième phase : la normalisation. Une soumission forcée sous la bannière de la « stabilité ». Contrôle dictatorial absolu, répression féroce et élimination impitoyable des « idiots utiles » qui ont servi le sabotage mais refusent le nouveau mensonge.",
    textAr: "المَرْحَلَةُ الرَّابِعَةُ: التَّطْبِيعُ (Normalization)! مَرْحَلَةٌ مُسْتَمِرَّةٌ؛ فَرْضُ الأَمْرِ الوَاقِعِ تَحْتَ شِعَارِ «الاِسْتِقْرَارِ». إِحْكَامُ السَّيْطَرَةِ المُطْلَقَةِ، قَمْعُ المُعَارَضَةِ، وَتَصْفِيَةُ «المُغَفَّلِينَ النَّافِعِينَ» مِنَ النُّشَطَاءِ الَّذِينَ سَاعَدُوا فِي التَّخْرِيبِ بَعْدَ أَنْ انْتَهَتْ مَهَمَّتُهُمْ!",
    emotion: "جمود قسري، برود سلطوي، نبرة تهكمية خفيفة ثم قاطعة كالسيف",
    emotionFr: "Froid, bureaucratique, implacable, ironie amère sur la 'stabilité' promise",
    atmosphere: "قبضة حديدية عسكرية ومحاكمات صورية ورقابة صارمة ومصير النشطاء المأساوي",
    atmosphereFr: "Chape de plomb autoritaire, purges politiques et désillusion totale",
    icon: "ShieldCheck",
    bgGradient: "from-zinc-950 via-slate-950 to-black",
    sfxKey: "bezmenov_whisper",
    sfxNameFr: "🔒 Normalisation & Censure Totalitaire",
    sfxNameAr: "🔒 التطبيع والقبضة الحديدية",
    specialDirection: 'اخفض وتيرة السرعة تدريجياً لتعكس معنى الاستسلام وفرض السيطرة؛ انطق "تحت شعار الاستقرار" بنبرة تهكمية باردة. وعند ذكر "المغفلين النافعين Useful Idiots" اجعل صوتك حاسماً وصادماً.',
    specialDirectionFr: 'Ralentir le débit pour marquer la résignation. Prononcer "تحت شعار الاستقرار" avec une froideur bureaucratique. Mettre l\'accent sur le destin fatal des "Idiots Utiles".'
  },
  {
    id: 6,
    timeRange: "2:15 - 2:40",
    startSeconds: 135,
    endSeconds: 160,
    speaker: 'narrator',
    speakerNameFr: 'Conclusion (Citation de Youri Bezmenov & Réveil)',
    speakerNameAr: 'الخاتمة (اقتباس يوري بيزمينوف وسؤال الوعي المعاصر)',
    textFr: "Youri Bezmenov concluait : « Le plus terrifiant dans cette guerre, c'est que la victime perd toute capacité d'évaluer la réalité jusqu'à ce que le couperet tombe sur sa tête »... Décelez-vous aujourd'hui les traces de ce plan dans notre monde contemporain ?",
    textAr: "يَقُولُ يُورِي بِيزْمَانُوف مُحَذِّرًا: «أَخْطَرُ مَا فِي هَذِهِ الحَرْبِ النَّفْسِيَّةِ، أَنَّ الضَّحِيَّةَ تَفْقِدُ قُدْرَتَهَا عَلَى تَقْيِيمِ الوَاقِعِ حَتَّى تَسْقُطَ الفَأْسُ فِي الرَّأْسِ»... فَهَلْ تَلْمَسُونَ أَثَرًا لِهَذِهِ المَرَاحِلِ فِي عَالَمِنَا اليَوْم؟",
    emotion: "حكيمة، هادئة جداً، ومخيفة في نفس الوقت، تترك أثراً عميقاً",
    emotionFr: "Sage, profondément calme et troublante à la fois, appelant à l'éveil",
    atmosphere: "صدمة الحقيقة وصمت مهيب وسؤال معلق يتلاشى مع الصدى في أذهان المشاهدين",
    atmosphereFr: "Prise de conscience brutale et question existentielle suspendue dans le silence",
    icon: "Quote",
    bgGradient: "from-purple-950/70 via-neutral-950 to-black",
    sfxKey: "subversion_mystery",
    sfxNameFr: "👁️ Citation de Bezmenov & Question Finale",
    sfxNameAr: "👁️ اقتباس بيزمانوف والسؤال المعلق في الذهن",
    specialDirection: 'اقتباس يوري بيزمينوف: "أخطر ما في هذه الحرب النفسية..." اقرأه بنبرة وقار حزينة وواقعية صادمة. السؤال الأخير: "فهل تلمسون أثراً...؟" انطقه ببطء شديد، واترك الصوت يتلاشى مع المؤثر الصوتي ليبقى السؤال معلقاً في ذهن المشاهد.',
    specialDirectionFr: 'Lire la citation de Youri Bezmenov d\'un ton sobre et frappant de vérité. Poser la question finale "فهل تلمسون أثراً...؟" très lentement, en laissant la voix s\'évanouir dans le reverb.'
  }
];

/** 1. 5-scene story: Prophetic Hadith on the Virtue of Smiling (فضل الابتسامة: تبسمك في وجه أخيك لك صدقة) */
export const SMILE_CHARITY_SCENES: StoryScene[] = [
  {
    id: 1,
    timeRange: "0:00 - 0:08",
    startSeconds: 0,
    endSeconds: 8,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Quelle est la manière la plus simple de répandre la joie et le bonheur dans le monde ?",
    textAr: "مَا هِيَ أَسْهَلُ طَرِيقَةٍ لِنَشْرِ الْفَرَحِ فِي الْعَالَمِ؟",
    emotion: "سؤال تشويقي وبث للسرور والبهجة",
    emotionFr: "Question captivante & Rayonnement de joie",
    atmosphere: "أجواء مشرقة مفعمة بالبهجة ونشر الفرح في القلوب",
    atmosphereFr: "Matin ensoleillé, ambiance rayonnante et quête de joie universelle",
    icon: "Smile",
    bgGradient: "from-amber-500/40 via-amber-950/30 to-black",
    sfxKey: "joy_question",
    sfxNameFr: "✨ Répandre la Joie & Question Captivante",
    sfxNameAr: "✨ نشر الفرح وسؤال البهجة",
    specialDirection: "نبرة تساؤل مشوقة مع ابتسامة دافئة تجذب قلوب المستمعين",
    specialDirectionFr: "Ton chaleureux et interrogatif avec le sourire dans la voix"
  },
  {
    id: 2,
    timeRange: "0:08 - 0:16",
    startSeconds: 8,
    endSeconds: 16,
    speaker: 'hadith',
    speakerNameFr: 'Hadith Prophétique ﷺ',
    speakerNameAr: 'حديث نبوي شريف ﷺ',
    textFr: "Le Messager d'Allah ﷺ a dit : « Ton sourire face à ton frère est pour toi une aumône (Sadaqah). »",
    textAr: "قَالَ رَسُولُ اللَّهِ ﷺ: «تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ».",
    emotion: "هيبة وبركة التوجيه النبوي الشريف",
    emotionFr: "Solennité prophétique & Douceur de la Sadaqah",
    atmosphere: "أنوار الحديث النبوي وهداية النبي ﷺ للرحمة والمودة",
    atmosphereFr: "Lumière et sagesse de la parole prophétique sur la bienveillance",
    icon: "BookOpen",
    bgGradient: "from-emerald-600/40 via-neutral-900 to-black",
    sfxKey: "smile_hadith",
    sfxNameFr: "📖 Résonance Prophétique (Le Sourire est une Aumône)",
    sfxNameAr: "📖 رنين نبوي جليل (تبسمك في وجه أخيك لك صدقة)",
    specialDirection: "أداء وقور ورصين مفعم بالمحبة والبشر لنقل كلام النبي ﷺ",
    specialDirectionFr: "Ton posé, noble et bienveillant pour la transmission du Hadith"
  },
  {
    id: 3,
    timeRange: "0:16 - 0:24",
    startSeconds: 16,
    endSeconds: 24,
    speaker: 'narrator',
    speakerNameFr: 'Sagesse & Pureté du Cœur',
    speakerNameAr: 'أثر الابتسامة وفتح القلوب',
    textFr: "Premièrement : Ton sourire pur ouvre les cœurs des gens et les remplit de bonheur.",
    textAr: "أَوَّلًا: ابْتِسَامَتُكَ النَّقِيَّةُ تَفْتَحُ قُلُوبَ النَّاسِ وَتَجْعَلُهُمْ سُعَدَاءَ.",
    emotion: "نقاء وصفاء ومحبة تألف بها القلوب",
    emotionFr: "Pureté du cœur, Douceur & Cœurs épanouis",
    atmosphere: "ابتسامات مشرقة تفتح مغاليق القلوب وتنشر السعادة والألفة",
    atmosphereFr: "Échanges chaleureux, sourires purs et ouverture des cœurs",
    icon: "Heart",
    bgGradient: "from-teal-600/40 via-neutral-900 to-black",
    sfxKey: "opening_hearts",
    sfxNameFr: "💖 Cœurs Épanouis & Sourire Pur",
    sfxNameAr: "💖 فتح القلوب وسعادة النفوس",
    specialDirection: "إلقاء لطيف وودود يشرح أثر الابتسامة في ترقيق القلوب",
    specialDirectionFr: "Élocution claire et bienveillante soulignant la pureté du geste"
  },
  {
    id: 4,
    timeRange: "0:24 - 0:32",
    startSeconds: 24,
    endSeconds: 32,
    speaker: 'narrator',
    speakerNameFr: 'Facilité & Immense Récompense',
    speakerNameAr: 'عظم الأجر وسهولة العمل',
    textFr: "Deuxièmement : Lorsque tu souris à ton ami, tu gagnes une immense récompense auprès d'Allah sans aucun effort.",
    textAr: "ثَانِيًا: عِنْدَمَا تَبْتَسِمُ لِصَدِيقِكَ، تَكْسَبُ أَجْرًا كَبِيرًا بِدُونِ مَجْهُودٍ.",
    emotion: "بشرى وسرور بعظم الأجر وسهولة الخير",
    emotionFr: "Bonne nouvelle, Trésor de récompenses & Amitié sincère",
    atmosphere: "ميزان حسنات يتضاعف بالابتسامة الصادقة مع الأصدقاء",
    atmosphereFr: "Trésor de récompenses divines et bienveillance sans effort",
    icon: "Sparkles",
    bgGradient: "from-amber-600/40 via-yellow-900/30 to-black",
    sfxKey: "reward_sparkle",
    sfxNameFr: "✨ Trésor d'Aumônes & Amitié Heureuse",
    sfxNameAr: "✨ كسب الأجر العظيم ومحبة الصديق",
    specialDirection: "نبرة تحفيز وبشارة تعزز الرغبة في كسب الحسنات",
    specialDirectionFr: "Ton motivant et chaleureux invitant au gain de récompenses"
  },
  {
    id: 5,
    timeRange: "0:32 - 0:40",
    startSeconds: 32,
    endSeconds: 40,
    speaker: 'narrator',
    speakerNameFr: 'Appel Lumineux & Champion du Sourire',
    speakerNameAr: 'بطل الابتسامة وإشراقة النور',
    textFr: "Sois donc un véritable champion du sourire, et fais en sorte que ton visage soit toujours rayonnant de lumière !",
    textAr: "فَكُنْ بَطَلًا لِلْاِبْتِسَامَةِ، وَاجْعَلْ وَجْهَكَ مُشِعًّا بِالنُّورِ دَائِمًا!",
    emotion: "حماس وتشجيع وإشراقة نور وتفاؤل",
    emotionFr: "Espérance radieuse, Énergie & Visage illuminé",
    atmosphere: "نور يملأ الحياة ووجه يشع بالبهجة والسرور دائماً",
    atmosphereFr: "Visage radieux rayonnant d'énergie positive et de lumière",
    icon: "Sun",
    bgGradient: "from-amber-500/50 via-rose-900/30 to-black",
    sfxKey: "smile_champion_light",
    sfxNameFr: "🌟 Champion du Sourire & Visage Lumineux",
    sfxNameAr: "🌟 بطل الابتسامة والوجه المشع بالنور",
    specialDirection: "نبرة حماسية ملهمة ومشرقة تختم المشهد ببهجة عظيمة",
    specialDirectionFr: "Ton inspirant, chaleureux et plein d'entrain"
  }
];

/** 1. 6-scene story: Prophetic Hadith on the Three Great Blessings (حديث نعم الله الثلاث للأطفال) */
export const TABLE_MANNERS_SCENES: StoryScene[] = [
  {
    id: 1,
    timeRange: "0:00 - 0:08",
    startSeconds: 0,
    endSeconds: 8,
    speaker: 'hadith',
    speakerNameFr: 'Hadith Prophétique ﷺ',
    speakerNameAr: 'حديث نبوي شريف ﷺ',
    textFr: "Le Messager de Dieu ﷺ a dit : « Celui d'entre vous qui se réveille en sécurité parmi les siens.. c'est-à-dire paisible et serein chez lui avec sa famille. »",
    textAr: "يَقُولُ رَسُولُ اللهِ ﷺ: مَنْ أَصْبَحَ مِنْكُمْ آمِنًا فِي سِرْبِهِ.. أَيْ صَحَا فِي بَيْتِهِ مُطْمَئِنًّا مَعَ عَائِلَتِهِ.",
    emotion: "أمان وسكينة وطمأنينة أسرية",
    emotionFr: "Sécurité, Sérénité & Paix familiale",
    atmosphere: "صباح مشرق، بيت دافئ ومطمئن مع العائلة",
    atmosphereFr: "Matin paisible, foyer chaleureux et sécurisant",
    icon: "ShieldCheck",
    bgGradient: "from-amber-600/40 via-neutral-900 to-black",
    sfxKey: "peaceful_serenity",
    sfxNameFr: "🏡 Sécurité du Foyer & Sérénité",
    sfxNameAr: "🏡 أمان البيت وسكينة الأسرة",
    specialDirection: "نبرة راوٍ دافئة ورصينة في نقل الحديث الشريف",
    specialDirectionFr: "Ton chaleureux et posé pour la transmission du Hadith"
  },
  {
    id: 2,
    timeRange: "0:08 - 0:16",
    startSeconds: 8,
    endSeconds: 16,
    speaker: 'hadith',
    speakerNameFr: 'Hadith Prophétique ﷺ',
    speakerNameAr: 'حديث نبوي شريف ﷺ',
    textFr: "« ..En bonne santé dans son corps.. c'est-à-dire que son corps est fort, jouissant d'une parfaite santé sans aucune maladie ni douleur. »",
    textAr: "..مُعَافًى فِي جَسَدِهِ.. أَيْ أَنَّ جِسْمَهُ قَوِيٌّ، يَتَمَتَّعُ بِصِحَّةٍ جَيِّدَةٍ، وَلَا يَشْعُرُ بِأَيِّ مَرَضٍ أَوْ أَلَمٍ.",
    emotion: "صحة وعافية وقوة جسدية ونشاط",
    emotionFr: "Santé florissante, Vigueur & Dynamisme",
    atmosphere: "جسم سليم مفعم بالنشاط والحيوية والقوة",
    atmosphereFr: "Corps sain débordant d'énergie et de vitalité",
    icon: "HeartPulse",
    bgGradient: "from-emerald-600/40 via-neutral-900 to-black",
    sfxKey: "barakah_vitality",
    sfxNameFr: "🌱 Barakah, Santé & Vitalité",
    sfxNameAr: "🌱 حلول البركة والصحة في الجسد"
  },
  {
    id: 3,
    timeRange: "0:16 - 0:24",
    startSeconds: 16,
    endSeconds: 24,
    speaker: 'hadith',
    speakerNameFr: 'Hadith Prophétique ﷺ',
    speakerNameAr: 'حديث نبوي شريف ﷺ',
    textFr: "« ..Ayant sa nourriture pour la journée.. c'est-à-dire possédant ce qui lui suffit comme délicieuse nourriture et boisson pure pour ce jour. »",
    textAr: "..عِنْدَهُ قُوتُ يَوْمِهِ.. أَيْ لَدَيْهِ مَا يَكْفِيهِ مِنَ الطَّعَامِ الشَّهِيِّ وَالشَّرَابِ النَّقِيِّ لِيَوْمِهِ هَذَا.",
    emotion: "رضا وقناعة وسرور بالرزق الطيب",
    emotionFr: "Contentement, Abondance & Douceur du repas",
    atmosphere: "مائدة طعام شهية وماء نقي عذب يفيض بالبركة",
    atmosphereFr: "Table garnie de mets savoureux et boisson limpide",
    icon: "Utensils",
    bgGradient: "from-teal-600/40 via-neutral-900 to-black",
    sfxKey: "clean_plate",
    sfxNameFr: "🍽️ Nourriture Pure & Quotidien Béni",
    sfxNameAr: "🍽️ طعام شهي وشراب نقي مبارك"
  },
  {
    id: 4,
    timeRange: "0:24 - 0:32",
    startSeconds: 24,
    endSeconds: 32,
    speaker: 'narrator',
    speakerNameFr: 'Sagesse Prophétique',
    speakerNameAr: 'بيان الحكمة النبوية',
    textFr: "« ..C'est comme si le monde entier lui avait été accordé.. comme si le monde entier lui était offert avec tous ses jeux et sa merveilleuse beauté ! »",
    textAr: "..فَكَأَنَّمَا حِيزَتْ لَهُ الدُّنْيَا.. يَعْنِي كَأَنَّمَا جُمِعَتْ وَأُعْطِيَتْ لَهُ الدُّنْيَا كُلُّهَا بِأَلْعَابِهَا وَجَمَالِهَا!",
    emotion: "انبهار وفرحة غامرة بامتلاك الدنيا كلها",
    emotionFr: "Émerveillement absolu & Joie éclatante",
    atmosphere: "أنوار وألوان مبهجة وألعاب وجمال الدنيا كله",
    atmosphereFr: "Trésors du monde, splendeur et émerveillement",
    icon: "Sparkles",
    bgGradient: "from-yellow-600/40 via-neutral-900 to-black",
    sfxKey: "right_hand_sparkle",
    sfxNameFr: "✨ Trésors & Beauté du Monde",
    sfxNameAr: "✨ كنز الدنيا وبهجتها العظيمة"
  },
  {
    id: 5,
    timeRange: "0:32 - 0:40",
    startSeconds: 32,
    endSeconds: 40,
    speaker: 'narrator',
    speakerNameFr: 'Rappel des Bienfaits',
    speakerNameAr: 'توجيه وتذكير بالنعم',
    textFr: "Ces trois immenses bénédictions sont un cadeau offert par notre Seigneur Généreux, et nous devons toujours Lui en être reconnaissants.",
    textAr: "هَذِهِ النَّعَمُ الثَّلَاثَةُ العَظِيمَةُ هِيَ هَدِيَّةٌ مِنْ رَبِّنَا الكَرِيمِ، وَيَجِبُ أَنْ نَشْكُرَهُ عَلَيْهَا دَائِمًا.",
    emotion: "إدراك عظمة نعم الله ووجوب شكره",
    emotionFr: "Reconnaissance sincère & Conscience des bénédictions",
    atmosphere: "نور الهدايا الإلهية ونقاء القلوب الذاكرة الشاكرة",
    atmosphereFr: "Grâce divine et sérénité de la gratitude",
    icon: "BookOpen",
    bgGradient: "from-indigo-600/40 via-neutral-900 to-black",
    sfxKey: "spiritual_chime",
    sfxNameFr: "🕊️ Réflexion & Bénédictions Divines",
    sfxNameAr: "🕊️ التأمل وشكر المنعم الكريم"
  },
  {
    id: 6,
    timeRange: "0:40 - 0:48",
    startSeconds: 40,
    endSeconds: 48,
    speaker: 'child',
    speakerNameFr: 'Petite Fille Joyeuse & Reconnaissante',
    speakerNameAr: 'طفلة صغيرة ممتنة وسعيدة',
    textFr: "« Louange à Allah infiniment pour Tes immenses bienfaits, ô Allah.. Merci mon Seigneur car Tu m'aimes ! »",
    textAr: "فَالْحَمْدُ للهِ كَثِيرًا عَلَى نِعَمِكَ العَظِيمَةِ يَا الله.. شُكْرًا لَكَ يَا رَبِّي لِأَنَّكَ تُحِبُّنِي.",
    emotion: "شكر وامتنان وسعادة طفولية بريئة وممتنة",
    emotionFr: "Prière d'amour, gratitude et joie enfantine",
    atmosphere: "طفلة صغيرة ممتنة وسعيدة ترفع يديها بالحمد والمحبة",
    atmosphereFr: "Petite fille radieuse levant les mains avec amour et gratitude",
    icon: "Heart",
    bgGradient: "from-pink-600/40 via-rose-900/30 to-black",
    sfxKey: "alhamdulillah_joy",
    sfxNameFr: "🎉 Doua d'Alhamdulillah & Joie Enfantine",
    sfxNameAr: "🎉 دعاء الحمد وشكر النعمة (طفلة سعيدة)",
    specialDirection: "اقرأ هذا المقطع بنبرة طفلة صغيرة ممتنة وسعيدة",
    specialDirectionFr: "À lire avec le ton d'une petite fille reconnaissante et heureuse"
  }
];

export const ANTI_BULLYING_SCENES: StoryScene[] = [
  {
    id: 1,
    timeRange: "0:00 - 0:08",
    startSeconds: 0,
    endSeconds: 8,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Bienvenue, mes héros, dans notre chère école. Aujourd'hui, nous allons parler d'un comportement très grave que Dieu n'aime pas du tout.",
    textAr: "أَهْلًا بِكُمْ يَا أَبْطَالِي فِي مَدْرَسَتِنَا الغَالِيَة. اليَوْمَ سَنَتَحَدَّثُ عَنْ سُلُوكٍ خَطِيرٍ جِدًّا لَا يُحِبُّهُ اللهُ تَعَالَى أَبَدًا.",
    emotion: "ترحيب وتنبيه تربوي",
    emotionFr: "Accueil chaleureux & Mise en garde bienveillante",
    atmosphere: "باحة المدرسة الصباحية المشرقة",
    atmosphereFr: "Cour de l'école le matin sous le soleil",
    icon: "School",
    bgGradient: "from-amber-900/40 via-neutral-900 to-black",
    sfxKey: "school_bell",
    sfxNameFr: "🔔 Cloche d'École & Accueil",
    sfxNameAr: "🔔 جرس المدرسة وترحيب الصباح"
  },
  {
    id: 2,
    timeRange: "0:08 - 0:16",
    startSeconds: 8,
    endSeconds: 16,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Ce mauvais comportement construit un mur de peur et nous pousse à nous demander comment nous protéger, nous et nos amis.",
    textAr: "هَذَا السُّلُوكُ السَّيِّئُ يَبْنِي جِدَارًا مِنَ الخَوْف، وَيَجْعَلُنَا نَتَسَاءَلُ كَيْفَ نَحْمِي أَنْفُسَنَا وَأَصْدِقَاءَنَا.",
    emotion: "قلق وتفكير في سبل الحماية",
    emotionFr: "Inquiétude & Réflexion protectrice",
    atmosphere: "جدار رمادي وظلال الخوف",
    atmosphereFr: "Mur d'ombre et sentiment d'insécurité",
    icon: "ShieldAlert",
    bgGradient: "from-slate-900/60 via-neutral-900 to-black",
    sfxKey: "fear_tension",
    sfxNameFr: "🧱 Mur de Peur & Résonance Grave",
    sfxNameAr: "🧱 جدار الخوف والترقب"
  },
  {
    id: 3,
    timeRange: "0:16 - 0:24",
    startSeconds: 16,
    endSeconds: 24,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Imaginez avec moi maintenant, mes amis, un petit enfant qui franchit les portes de l'école le matin en se sentant terrifié.",
    textAr: "تَخَيَّلُوا مَعِي الآنَ يَا أَصْدِقَائِي، طِفْلًا صَغِيرًا يَدْخُلُ أَبْوَابَ المَدْرَسَةِ صَبَاحًا وَهُوَ يَشْعُرُ بِالرُّعْبِ وَالخَوْف.",
    emotion: "تعاطف وحزن على الطفل الخائف",
    emotionFr: "Empathie profonde & Compassion",
    atmosphere: "بوابة المدرسة الكبيرة وطفل يتردد في الدخول",
    atmosphereFr: "Grande grille de l'école et silhouette apeurée",
    icon: "DoorOpen",
    bgGradient: "from-blue-950/50 via-neutral-900 to-black",
    sfxKey: "school_gate",
    sfxNameFr: "🚪 Grille de l'École & Souffle Anxieux",
    sfxNameAr: "🚪 صرير بوابة المدرسة وتردد الخطى"
  },
  {
    id: 4,
    timeRange: "0:24 - 0:32",
    startSeconds: 24,
    endSeconds: 32,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Il marche d'un pas très lourd, ayant peur et s'inquiétant de ses camarades, qui devraient pourtant être une source de sécurité pour lui !",
    textAr: "يَمْشِي بِخُطُوَاتٍ ثَقِيلَةٍ جِدًّا، يَخَافُ وَيَقْلَقُ مِنْ زُمَلَائِهِ الَّذِينَ كَانَ يَنْبَغِي أَنْ يَكُونُوا مَصْدَرَ أَمَانٍ لَه!",
    emotion: "حسرة على غياب الأمان بين الزملاء",
    emotionFr: "Tristesse & Sentiment d'injustice",
    atmosphere: "ممر المدرسة الطويل وخطى ثقيلة مترددة",
    atmosphereFr: "Couloir d'école intimidant et pas lents",
    icon: "Footprints",
    bgGradient: "from-zinc-900/60 via-neutral-900 to-black",
    sfxKey: "heavy_footsteps",
    sfxNameFr: "👣 Pas Lourds & Solitude",
    sfxNameAr: "👣 وقع الخطوات الثقيلة والحيرة"
  },
  {
    id: 5,
    timeRange: "0:32 - 0:40",
    startSeconds: 32,
    endSeconds: 40,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Cette grande peur qui remplit son petit cœur est toujours causée par un comportement très mauvais et blessant pour les sentiments.",
    textAr: "هَذَا الخَوْفُ الكَبِيرُ الَّذِي يَمْلَأُ قَلْبَهُ الصَّغِيرَ سَبَبُهُ دَائِمًا سُلُوكٌ سَيِّئٌ جِدًّا وَمُؤْذٍ لِلْمَشَاعِر.",
    emotion: "انكسار القلب وألم المشاعر",
    emotionFr: "Déchirement émotionnel & Cœur serré",
    atmosphere: "نبضات قلب متسارعة ودموع صامتة",
    atmosphereFr: "Battements cardiaques et larmes intérieures",
    icon: "HeartCrack",
    bgGradient: "from-rose-950/50 via-neutral-900 to-black",
    sfxKey: "heartbeat",
    sfxNameFr: "💓 Battements de Cœur Angoissés",
    sfxNameAr: "💓 نبضات القلب المتألمة"
  },
  {
    id: 6,
    timeRange: "0:40 - 0:48",
    startSeconds: 40,
    endSeconds: 48,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Cet acte cruel qui détruit la confiance s'appelle dans notre monde : le harcèlement. C'est un comportement totalement rejeté.",
    textAr: "هَذَا الفِعْلُ القَاسِي الَّذِي يُحَطِّمُ الثِّقَةَ يُسَمَّى فِي عَالَمِنَا: التَّنَمُّر. وَهُوَ سُلُوكٌ مَرْفُوضٌ تَمَامًا.",
    emotion: "حزم ورفض قاطع لظاهرة التنمر",
    emotionFr: "Fermeté solennelle & Rejet absolu",
    atmosphere: "إعلان صريح لرفض التنمر بجميع أشكاله",
    atmosphereFr: "Définition percutante du mot 'Harcèlement'",
    icon: "AlertOctagon",
    bgGradient: "from-red-950/60 via-neutral-900 to-black",
    sfxKey: "rejection_gong",
    sfxNameFr: "🛑 Gong d'Alerte & Rejet du Harcèlement",
    sfxNameAr: "🛑 جرس الإنذار ورفض الإيذاء"
  },
  {
    id: 7,
    timeRange: "0:48 - 0:56",
    startSeconds: 48,
    endSeconds: 56,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Le harcèlement, mes héros, c'est lorsqu'une personne forte blesse les autres plus faibles, que ce soit psychologiquement ou physiquement.",
    textAr: "التَّنَمُّرُ يَا أَبْطَالِي هُوَ عِنْدَمَا يَقُومُ شَخْصٌ قَوِيٌّ بِإِيذَاءِ الآخَرِينَ الأَضْعَف، سَوَاءً نَفْسِيًّا أَوْ جَسَدِيًّا.",
    emotion: "وضوح تعليمي وشرح للمفهوم",
    emotionFr: "Clarté pédagogique & Lucidité",
    atmosphere: "ميزان القوة والضعف وبيان خطأ استعراض القوة",
    atmosphereFr: "Déséquilibre de force et prise de conscience",
    icon: "HelpCircle",
    bgGradient: "from-amber-950/50 via-neutral-900 to-black",
    sfxKey: "educational_chime",
    sfxNameFr: "💡 Clarté Pédagogique & Définition",
    sfxNameAr: "💡 إيضاح تربوي لمعنى التنمر"
  },
  {
    id: 8,
    timeRange: "0:56 - 1:04",
    startSeconds: 56,
    endSeconds: 64,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Le plus dangereux dans cet acte, c'est qu'il ne se produit pas une seule fois, mais se répète constamment, jour après jour.",
    textAr: "وَالأَخْطَرُ فِي هَذَا الفِعْلِ أَنَّهُ لَا يَحْدُثُ مَرَّةً وَاحِدَةً فَقَط، بَلْ يَتَكَرَّرُ بِاسْتِمْرَارٍ يَوْمًا بَعْدَ يَوْم.",
    emotion: "تحذير جاد من خطورة التكرار المستمر",
    emotionFr: "Gravité & Alerte sur la répétition",
    atmosphere: "عقارب الساعة وتكرار الأذى اليومي",
    atmosphereFr: "Tic-tac incessant et cycle d'angoisse",
    icon: "Repeat",
    bgGradient: "from-amber-950/60 via-neutral-900 to-black",
    sfxKey: "ticking_clock",
    sfxNameFr: "⏱️ Tic-Tac Répétitif & Alerte",
    sfxNameAr: "⏱️ دقات الساعة وتحذير التكرار"
  },
  {
    id: 9,
    timeRange: "1:04 - 1:12",
    startSeconds: 64,
    endSeconds: 72,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Le harcèlement a plusieurs types et différentes formes dans notre vie. Nous devons tous bien les connaître pour les éviter.",
    textAr: "لِلتَّنَمُّرِ أَنْوَاعٌ عَدِيدَةٌ وَأَشْكَالٌ مُخْتَلِفَةٌ فِي حَيَاتِنَا. يَجِبُ عَلَيْنَا جَمِيعًا مَعْرِفَتُهَا جَيِّدًا لِتَجَنُّبِهَا.",
    emotion: "يقظة واهتمام بتصنيف الأنواع",
    emotionFr: "Éveil attentif & Découverte structurée",
    atmosphere: "عرض أقسام وأنواع السلوكيات الخاطئة",
    atmosphereFr: "Ouverture des 3 piliers d'apprentissage",
    icon: "Layers",
    bgGradient: "from-cyan-950/40 via-neutral-900 to-black",
    sfxKey: "categories_whoosh",
    sfxNameFr: "📋 Présentation des 3 Types de Harcèlement",
    sfxNameAr: "📋 استعراض محاور وأنواع التنمر"
  },
  {
    id: 10,
    timeRange: "1:12 - 1:20",
    startSeconds: 72,
    endSeconds: 80,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Il faut comprendre ces types avec précision pour s'en éloigner et empêcher quiconque autour de nous de les pratiquer.",
    textAr: "يَنْبَغِي فَهْمُ هَذِهِ الأَنْوَاعِ بِدِقَّةٍ لِنَبْتَعِدَ عَنْهَا، وَنَمْنَعَ أَيَّ شَخْصٍ حَوْلَنَا مِنْ مُمَارَسَتِهَا.",
    emotion: "مسؤولية جماعية ووقوف ضد الظلم",
    emotionFr: "Responsabilité collective & Protection mutuelle",
    atmosphere: "تكاتف الطلاب لحماية بعضهم البعض",
    atmosphereFr: "Bouclier de solidarité et engagement d'équipe",
    icon: "ShieldCheck",
    bgGradient: "from-emerald-950/40 via-neutral-900 to-black",
    sfxKey: "shield_protection",
    sfxNameFr: "🛡️ Bouclier Solidaire & Prévention",
    sfxNameAr: "🛡️ درع الحماية والوقاية"
  },
  {
    id: 11,
    timeRange: "1:20 - 1:28",
    startSeconds: 80,
    endSeconds: 88,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Le premier type est le harcèlement verbal, comme se moquer cruellement de l'apparence, des vêtements ou de la couleur des autres.",
    textAr: "النَّوْعُ الأَوَّلُ هُوَ التَّنَمُّرُ اللَّفْظِيّ، مِثْلُ السُّخْرِيَةِ القَاسِيَةِ مِنَ الشَّكْلِ أَوِ المَلَابِسِ أَوْ لَوْنِ البَشَرَة.",
    emotion: "استنكار السخرية والتنابز باللسان",
    emotionFr: "Dénonciation de la moquerie verbale",
    atmosphere: "همسات وكلمات جارحة تخدش المشاعر",
    atmosphereFr: "Mots blessants et chuchotements malveillants",
    icon: "MessageSquareWarning",
    bgGradient: "from-purple-950/50 via-neutral-900 to-black",
    sfxKey: "verbal_whispers",
    sfxNameFr: "🗣️ Chuchotements & Moqueries Blessantes",
    sfxNameAr: "🗣️ السخرية اللفظية والهمز واللمز"
  },
  {
    id: 12,
    timeRange: "1:28 - 1:36",
    startSeconds: 88,
    endSeconds: 96,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Ces paroles dures et blessantes font que l'enfant se sent seul, isolé et profondément triste dans son cœur.",
    textAr: "هَذِهِ الكَلِمَاتُ القَاسِيَةُ وَالمُؤْذِيَةُ تَجْعَلُ الطِّفْلَ يَشْعُرُ بِالوَحْدَةِ وَالانْعِزَالِ وَالحُزْنِ الشَّدِيدِ فِي قَلْبِه.",
    emotion: "عزلة وانكسار وحزن عميق",
    emotionFr: "Solitude déchirante & Peine profonde",
    atmosphere: "طفل يجلس منفرداً والدموع في عينيه",
    atmosphereFr: "Silhouette isolée dans un coin de la cour",
    icon: "UserX",
    bgGradient: "from-indigo-950/60 via-neutral-900 to-black",
    sfxKey: "loneliness_pad",
    sfxNameFr: "🌧️ Solitude & Souffrance Silencieuse",
    sfxNameAr: "🌧️ ألم العزلة والوحدة"
  },
  {
    id: 13,
    timeRange: "1:36 - 1:44",
    startSeconds: 96,
    endSeconds: 104,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Le deuxième type est le harcèlement physique douloureux, comme pousser exprès, frapper ou causer tout autre dommage matériel.",
    textAr: "النَّوْعُ الثَّانِي هُوَ التَّنَمُّرُ الجَسَدِيُّ المُؤْلِم، كَالدَّفْعِ عَمْدًا أَوِ الضَّرْبِ أَوْ إِتْلَافِ الأَدَوَاتِ وَالمُمْتَلَكَات.",
    emotion: "إدانة قاطعة للاعتداء والضرب",
    emotionFr: "Condamnation ferme des violences physiques",
    atmosphere: "دفع وإسقاط الكتب والحقيبة المدرسية",
    atmosphereFr: "Bousculade et affaires scolaires jetées au sol",
    icon: "ZapOff",
    bgGradient: "from-orange-950/60 via-neutral-900 to-black",
    sfxKey: "physical_impact",
    sfxNameFr: "💥 Bousculade & Chute d'Objets",
    sfxNameAr: "💥 التدافع وإسقاط الأدوات"
  },
  {
    id: 14,
    timeRange: "1:44 - 1:52",
    startSeconds: 104,
    endSeconds: 112,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Il y a aussi un type caché appelé le harcèlement social, qui consiste à ignorer l'enfant exprès et à l'empêcher de jouer.",
    textAr: "وَهُنَاكَ أَيْضًا نَوْعٌ خَفِيٌّ يُسَمَّى التَّنَمُّرَ الاجْتِمَاعِيّ، وَهُوَ تَجَاهُلُ الطِّفْلِ عَمْدًا وَمَنْعُهُ مِنَ اللَّعِبِ مَعَ المَجْمُوعَة.",
    emotion: "استنكار الإقصاء وتجاهل الصديق",
    emotionFr: "Révolte contre l'exclusion sournoise",
    atmosphere: "دائرة أطفال يمنعون زميلهم من المشاركة",
    atmosphereFr: "Groupe d'enfants tournant le dos et fermant le cercle",
    icon: "Users",
    bgGradient: "from-slate-950/70 via-neutral-900 to-black",
    sfxKey: "social_exclusion",
    sfxNameFr: "👥 Exclusion Sociale & Rejet Sournois",
    sfxNameAr: "👥 الإقصاء الاجتماعي ومنع اللعب"
  },
  {
    id: 15,
    timeRange: "1:52 - 2:00",
    startSeconds: 112,
    endSeconds: 120,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Toutes ces mauvaises actions détruisent l'affection et brisent les liens d'amour pur entre les amis sincères à l'école.",
    textAr: "كُلُّ هَذِهِ الأَفْعَالِ السَّيِّئَةِ تُدَمِّرُ المَوَدَّةَ وَتَقْطَعُ حِبَالَ المَحَبَّةِ النَّقِيَّةِ بَيْنَ الأَصْدِقَاءِ المُخْلِصِينَ فِي المَدْرَسَة.",
    emotion: "حسرة على تمزق روابط الأخوة والمودة",
    emotionFr: "Regret pour les amitiés blessées",
    atmosphere: "انقطاع حبال المحبة بين الأصدقاء",
    atmosphereFr: "Rupture symbolique des liens de fraternité",
    icon: "Unlink",
    bgGradient: "from-rose-950/60 via-neutral-900 to-black",
    sfxKey: "broken_bond",
    sfxNameFr: "💔 Liens d'Amitié Brisés & Tristesse",
    sfxNameAr: "💔 انكسار حبال المودة والألفة"
  },
  {
    id: 16,
    timeRange: "2:00 - 2:08",
    startSeconds: 120,
    endSeconds: 128,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "C'est pourquoi un ordre clair et explicite nous est venu de Dieu Tout-Puissant de respecter toutes Ses créatures sans distinction.",
    textAr: "لِذَلِكَ جَاءَنَا أَمْرٌ صَرِيحٌ وَوَاضِحٌ مِنَ اللهِ تَعَالَى بِاحْتِرَامِ جَمِيعِ خَلْقِهِ دُونَ أَيِّ تَمْيِيز.",
    emotion: "إجلال وهيبة الأمر الرباني العظيم",
    emotionFr: "Reverence & Noblesse de l'Ordre Divin",
    atmosphere: "شعاع نور قرآني يملأ القلوب سكينة",
    atmosphereFr: "Lumière dorée et transition vers la parole sacrée",
    icon: "Sparkles",
    bgGradient: "from-amber-700/30 via-neutral-900 to-black",
    sfxKey: "spiritual_chime",
    sfxNameFr: "✨ Carillon Spirituel & Ordre Divin",
    sfxNameAr: "✨ رنين السكينة والأمر الإلهي"
  },
  {
    id: 17,
    timeRange: "2:08 - 2:16",
    startSeconds: 128,
    endSeconds: 136,
    speaker: 'hadith',
    speakerNameFr: 'Verset Coranique ﴿الحجرات: ١١﴾',
    speakerNameAr: 'القرآن الكريم ﴿الحجرات: ١١﴾',
    textFr: "Dieu Tout-Puissant a dit dans Son Saint Livre : {Ô vous qui avez cru ! Qu'un groupe ne se raille pas d'un autre groupe : ceux-ci sont peut-être meilleurs qu'eux}.",
    textAr: "قَالَ اللهُ تَعَالَى فِي كِتَابِهِ الكَرِيم: ﴿يَا أَيُّهَا الَّذِينَ آمَنُوا لَا يَسْخَرْ قَوْمٌ مِّن قَوْمٍ عَسَىٰ أَن يَكُونُوا خَيْرًا مِّنْهُمْ﴾.",
    emotion: "خشوع وهيبة الآية القرآنية الكريمة",
    emotionFr: "Khouchou' & Recueillement Coranique",
    atmosphere: "خط عثماني مذهب وإشعاع الإيمان",
    atmosphereFr: "Calligraphie dorée ottomane sur fond sacré",
    icon: "BookOpen",
    bgGradient: "from-amber-600/40 via-neutral-950 to-black",
    sfxKey: "mosque_ambience",
    sfxNameFr: "📖 Résonance Sacrée & Récitation",
    sfxNameAr: "📖 هيبة التلاوة وصدى المحراب"
  },
  {
    id: 18,
    timeRange: "2:16 - 2:24",
    startSeconds: 136,
    endSeconds: 144,
    speaker: 'hadith',
    speakerNameFr: 'Verset Coranique [Suite]',
    speakerNameAr: 'القرآن الكريم [تابع الآية]',
    textFr: "Et Dieu complète cette orientation divine en disant : {Et ne vous dénigrez pas vous-mêmes, et ne vous lancez pas d'interpellations injurieuses}.",
    textAr: "وَيُكْمِلُ اللهُ هَذَا التَّوْجِيهَ الرَّبَّانِيَّ فَيَقُول: ﴿وَلَا تَلْمِزُوا أَنفُسَكُمْ وَلَا تَنَابَزُوا بِالْأَلْقَابِ﴾.",
    emotion: "أدب قرآني رفيع وصيانة للكرامة",
    emotionFr: "Enseignement moral divin & Pureté des cœurs",
    atmosphere: "حفظ كرامة الإنسان وطهارة اللسان",
    atmosphereFr: "Interdiction sacrée du dénigrement et dignité",
    icon: "ShieldCheck",
    bgGradient: "from-amber-600/30 via-neutral-950 to-black",
    sfxKey: "peaceful_serenity",
    sfxNameFr: "🕊️ Sérénité & Préservation de l'Honneur",
    sfxNameAr: "🕊️ طمأنينة السكينة وحفظ اللسان"
  },
  {
    id: 19,
    timeRange: "2:24 - 2:32",
    startSeconds: 144,
    endSeconds: 152,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide (Conclusion)',
    speakerNameAr: 'المربي / المرشد (الختام)',
    textFr: "En fin de compte, mes amis, nos écoles et nos maisons deviennent plus belles lorsque nous les remplissons d'amour, de sécurité et de respect.",
    textAr: "وَفِي الخِتَامِ يَا أَصْدِقَائِي، مَدَارِسُنَا وَبُيُوتُنَا تَصِيرُ أَجْمَلَ حِينَ نَمْلَؤُهَا بِالمَحَبَّةِ، وَالأَمَانِ، وَالاحْتِرَامِ المُتَبَادَل.",
    emotion: "فرحة وأخوة وسلام يعم المدرسة",
    emotionFr: "Joie, Fraternité & Harmonie rayonnante",
    atmosphere: "باحة المدرسة مليئة بالبهجة والمحبة الصادقة",
    atmosphereFr: "École illuminée de sourires et d'enfants unis",
    icon: "Heart",
    bgGradient: "from-emerald-700/30 via-amber-900/30 to-black",
    sfxKey: "celebratory_peace",
    sfxNameFr: "🎉 Rires d'Enfants & Fraternité Retrouvée",
    sfxNameAr: "🎉 بهجة الأخوة وسلام القلوب"
  }
];

/** 3. 5-scene story: Cleanliness & Removing Harm from Roads (إماطة الأذى عن الطريق) */
export const CLEAN_ROADS_SCENES: StoryScene[] = [
  {
    id: 1,
    timeRange: "0:00 - 0:08",
    startSeconds: 0,
    endSeconds: 8,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Jeter les déchets sur la voie publique.. est un comportement répréhensible qui nuit à autrui !",
    textAr: "رَمْيُ النِّـفَايَاتِ فِي الطَّرِيقِ.. سُلُوكٌ خَاطِئٌ يُؤْذِي الآخَرِينَ!",
    emotion: "تحذير وتنبيه من السلوك الخاطئ والضرر العام",
    emotionFr: "Alerte, Prise de conscience & Mise en garde",
    atmosphere: "طريق عام ومظاهر رمي النفايات وأثرها السلبي على الناس",
    atmosphereFr: "Voie publique et prise de conscience des détritus nuisibles",
    icon: "AlertTriangle",
    bgGradient: "from-rose-950/60 via-neutral-900 to-black",
    sfxKey: "trash_warning",
    sfxNameFr: "⚠️ Alerte & Rejet du Dépôt d'Ordures",
    sfxNameAr: "⚠️ تحذير من إلقاء النفايات وأذى الطريق"
  },
  {
    id: 2,
    timeRange: "0:08 - 0:18",
    startSeconds: 8,
    endSeconds: 18,
    speaker: 'hadith',
    speakerNameFr: 'Hadith Prophétique ﷺ',
    speakerNameAr: 'حديث نبوي شريف ﷺ',
    textFr: "Le Prophète ﷺ a dit : « Craignez les deux actes qui attirent la malédiction : celui qui fait ses besoins (ou dépose des souillures) sur le chemin des gens ou à leur ombre. »",
    textAr: "قَالَ النَّبِيُّ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ: «اتَّقُوا اللَّعَّانَيْنِ».. الَّذِي يَتَخَلَّى فِي طَرِيقِ النَّاسِ أَوْ فِي ظِلِّهِمْ.",
    emotion: "هيبة التوجيه النبوي والتحذير الشديد من إيذاء الناس",
    emotionFr: "Solennité de la parole prophétique & Respect des lieux publics",
    atmosphere: "طريق وظل شجرة يستريح فيه المارة، ونقاء المكان العام",
    atmosphereFr: "Ombrage naturel et chemin protégé pour les passants",
    icon: "BookOpen",
    bgGradient: "from-amber-800/40 via-neutral-950 to-black",
    sfxKey: "hadith_solemn",
    sfxNameFr: "📖 Résonance Prophétique & Voie Préservée",
    sfxNameAr: "📖 رنين نبوي جليل (اتقوا اللعانين)",
    specialDirection: "أداء وقور ورصين ينقل جلال الحديث الشريف والتحذير النبوي",
    specialDirectionFr: "Ton posé et solennel pour le rappel prophétique"
  },
  {
    id: 3,
    timeRange: "0:18 - 0:26",
    startSeconds: 18,
    endSeconds: 26,
    speaker: 'narrator',
    speakerNameFr: 'Conscience & Civisme',
    speakerNameAr: 'المسلم الإيجابي والمبادر',
    textFr: "Mais le musulman intelligent et éveillé.. prend toujours l'initiative d'agir pour le bien et de secourir autrui.",
    textAr: "لَكِنَّ المُسْلِمَ الذَّكِيَّ.. يُبَادِرُ دَائِمَاً لِلإِصْلَاحِ وَمُسَاعَدَةِ الآخَرِينَ.",
    emotion: "إيجابية وذكاء ومبادرة للخير والإصلاح",
    emotionFr: "Proactivité, Intelligence civique & Esprit d'entraide",
    atmosphere: "شاب أو طفل ذكي يسارع للخير ويبتسم للمساعدة",
    atmosphereFr: "Enfant proactif et souriant qui s'active pour le bien commun",
    icon: "Sparkles",
    bgGradient: "from-cyan-900/40 via-neutral-900 to-black",
    sfxKey: "proactive_sparkle",
    sfxNameFr: "💡 Éveil Positif & Initiative Citoyenne",
    sfxNameAr: "💡 وميض المبادرة والمسلم الذكي"
  },
  {
    id: 4,
    timeRange: "0:26 - 0:34",
    startSeconds: 26,
    endSeconds: 34,
    speaker: 'narrator',
    speakerNameFr: 'Noblesse de l\'Action',
    speakerNameAr: 'فضل العمل الصالح',
    textFr: "Écarter toute nuisance du chemin.. est une œuvre noble et pieuse par laquelle tu obtiens une immense récompense divine.",
    textAr: "إِمَاطَةُ الأَذَى عَنِ الطَّرِيقِ.. عَمَلٌ صَالِحٌ نَبِيلٌ تَنَالُ بِهِ الثَّوَابَ العَظِيمَ.",
    emotion: "فخر وسمو بالأجر العظيم والعمل النبيل",
    emotionFr: "Noblesse spirituelle & Grandeur de la récompense",
    atmosphere: "تنظيف الطريق وإزالة الشوك والأوساخ لتيسير سبل الناس",
    atmosphereFr: "Nettoyage méticuleux et allègement du chemin pour tous",
    icon: "ShieldCheck",
    bgGradient: "from-emerald-900/40 via-neutral-900 to-black",
    sfxKey: "clearing_path",
    sfxNameFr: "🌿 Écarter la Nuisance & Pureté de la Voie",
    sfxNameAr: "🌿 إماطة الأذى وتطهير الطريق"
  },
  {
    id: 5,
    timeRange: "0:34 - 0:42",
    startSeconds: 34,
    endSeconds: 42,
    speaker: 'hadith',
    speakerNameFr: 'Hadith Prophétique ﷺ (La Sadaqah)',
    speakerNameAr: 'حديث نبوي شريف ﷺ (الصدقة)',
    textFr: "Le Messager d'Allah ﷺ a dit : « Et écarter une nuisance du chemin est une aumône (Sadaqah). »",
    textAr: "قَالَ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ: «وَتُمِيطُ الأَذَى عَنِ الطَّرِيقِ صَدَقَةٌ».",
    emotion: "بشرى وسرور بالصدقة والأجر المضاعف",
    emotionFr: "Joie spirituelle, Bénédiction & Aumône continue",
    atmosphere: "أنوار الصدقة وبركة الأجر ونقاء المجتمع المؤمن",
    atmosphereFr: "Lumière divine et douceur de la Sadaqah accessible à tous",
    icon: "Heart",
    bgGradient: "from-amber-600/40 via-emerald-900/30 to-black",
    sfxKey: "sadaqah_blessing",
    sfxNameFr: "✨ Bénédiction de la Sadaqah & Récompense Divine",
    sfxNameAr: "✨ بركة الصدقة والأجر العظيم (وتميط الأذى صدقة)",
    specialDirection: "نبرة بشارة ومحبة لسنة النبي ﷺ واحتساب الأجر",
    specialDirectionFr: "Ton lumineux et porteur de bonne nouvelle"
  }
];

/** 4. 5-scene story: Prophetic Hadith on Gentleness & Kindness (خلق الرفق: إن الله رفيق يحب الرفق) */
export const GENTLENESS_SCENES: StoryScene[] = [
  {
    id: 1,
    timeRange: "0:00 - 0:08",
    startSeconds: 0,
    endSeconds: 8,
    speaker: 'narrator',
    speakerNameFr: 'Éducateur / Guide',
    speakerNameAr: 'المربي / المرشد',
    textFr: "Comment pouvons-nous être aimés auprès d'Allah.. et auprès des gens ?",
    textAr: "كَيْفَ نَكُونُ مَحْبُوبِينَ عِنْدَ اللَّهِ.. وَعِنْدَ النَّاسِ؟",
    emotion: "سؤال تشويقي وتأمل تربوي عميق",
    emotionFr: "Question captivante & Réflexion bienveillante",
    atmosphere: "أجواء دافئة مفعمة بالمحبة والبحث عن رضا الله ومحبة القلوب",
    atmosphereFr: "Ambiance chaleureuse, quête de l'amour divin et de la fraternité",
    icon: "Heart",
    bgGradient: "from-amber-600/40 via-neutral-900 to-black",
    sfxKey: "peaceful_serenity",
    sfxNameFr: "💖 Quête de l'Amour Divin & Sérénité",
    sfxNameAr: "💖 البحث عن محبة الله وسكينة القلوب",
    specialDirection: "نبرة تساؤل مشوقة ودافئة تجذب انتباه ومشاعر المستمع",
    specialDirectionFr: "Ton chaleureux et interrogatif captant l'attention"
  },
  {
    id: 2,
    timeRange: "0:08 - 0:16",
    startSeconds: 8,
    endSeconds: 16,
    speaker: 'hadith',
    speakerNameFr: 'Hadith Prophétique ﷺ',
    speakerNameAr: 'حديث نبوي شريف ﷺ',
    textFr: "Le Messager d'Allah ﷺ a dit : « Certes, Allah est Doux (Bienveillant) et Il aime la douceur (la bienveillance). »",
    textAr: "قَالَ رَسُولُ اللَّهِ ﷺ: «إِنَّ اللَّهَ رَفِيقٌ يُحِبُّ الرِّفْقَ».",
    emotion: "هيبة ونور التوجيه النبوي الشريف",
    emotionFr: "Solennité, Noblesse & Douceur prophétique",
    atmosphere: "أنوار الحديث النبوي وهداية النبي ﷺ للرفق والرحمة",
    atmosphereFr: "Lumière et sagesse de la parole prophétique sur la bienveillance",
    icon: "BookOpen",
    bgGradient: "from-emerald-600/40 via-neutral-900 to-black",
    sfxKey: "gentleness_hadith",
    sfxNameFr: "📖 Résonance Prophétique (Allah aime la Douceur)",
    sfxNameAr: "📖 رنين نبوي مبارك (إن الله رفيق يحب الرفق)",
    specialDirection: "أداء وقور ورصين مفعم بالمحبة لنقل كلام النبي ﷺ",
    specialDirectionFr: "Ton noble et posé pour transmettre la parole prophétique"
  },
  {
    id: 3,
    timeRange: "0:16 - 0:24",
    startSeconds: 16,
    endSeconds: 24,
    speaker: 'narrator',
    speakerNameFr: 'Sagesse & Éducation',
    speakerNameAr: 'بيان المعنى والتعليم',
    textFr: "Premièrement : La bienveillance, c'est d'interagir avec douceur, délicatesse et gentillesse envers tout le monde.",
    textAr: "أَوَّلًا: الرِّفْقُ هُوَ أَنْ نَتَعَامَلَ بِلُطْفٍ وَلِينٍ مَعَ الْجَمِيعِ.",
    emotion: "لطف ورقة وحث على حسن التعامل",
    emotionFr: "Douceur, Tact & Bienveillance universelle",
    atmosphere: "تعامل لين وابتسامات نقية تسود العلاقات بين الناس",
    atmosphereFr: "Échanges paisibles, sourires purs et gestes délicats",
    icon: "Sparkles",
    bgGradient: "from-cyan-900/40 via-neutral-900 to-black",
    sfxKey: "proactive_sparkle",
    sfxNameFr: "✨ Rayonnement de la Douceur & Tact",
    sfxNameAr: "✨ إشراقة اللطف والتعامل اللين",
    specialDirection: "إلقاء تعليمي واضح وودود يشرح قيمة الرفق",
    specialDirectionFr: "Élocution claire et bienveillante expliquant le sens du mot"
  },
  {
    id: 4,
    timeRange: "0:24 - 0:32",
    startSeconds: 24,
    endSeconds: 32,
    speaker: 'narrator',
    speakerNameFr: 'Exemples Pratiques & Miséricorde',
    speakerNameAr: 'أمثلة عملية للتطبيق والرحمة',
    textFr: "Comme : La bonté envers les animaux, et le comportement bienveillant et fraternel avec nos amis.",
    textAr: "مِثْلُ: الرِّفْقِ بِالْحَيَوَانِ، وَالْمُعَامَلَةِ الطَّيِّبَةِ لِلْأَصْدِقَاءِ.",
    emotion: "رحمة بالحيوان ومودة صادقة للأصدقاء",
    emotionFr: "Compassion envers les animaux & Amitié sincère",
    atmosphere: "رعاية الحيوان والرحمة به، وعناق أخوي وابتسامة مع الأصدقاء",
    atmosphereFr: "Soin apporté aux animaux et amitié bienveillante entre camarades",
    icon: "Heart",
    bgGradient: "from-teal-600/40 via-neutral-900 to-black",
    sfxKey: "clearing_path",
    sfxNameFr: "🐾 Compassion Envers les Animaux & Amis",
    sfxNameAr: "🐾 رحمة بالحيوان وطيب المعاملة للأصدقاء",
    specialDirection: "نبرة عطف ورحمة تنمي حس الإحسان والتعاطف",
    specialDirectionFr: "Ton empathique et chaleureux"
  },
  {
    id: 5,
    timeRange: "0:32 - 0:40",
    startSeconds: 32,
    endSeconds: 40,
    speaker: 'narrator',
    speakerNameFr: 'Appel Lumineux & Conclusion',
    speakerNameAr: 'توجيه ختامي وبشارة',
    textFr: "Sois donc bienveillant et remplis ta vie de lumière ; afin de mériter l'amour d'Allah !",
    textAr: "فَكُنْ رَفِيقًا وَامْلَأْ حَيَاتَكَ نُورًا؛ لِتَنَالَ مَحَبَّةَ اللَّهِ!",
    emotion: "بشرى وأمل وتفاؤل بنيل محبة الله",
    emotionFr: "Espérance radieuse, Lumière & Amour d'Allah",
    atmosphere: "نور يملأ الحياة وسعادة بنيل رضا الله ومحبة الناس",
    atmosphereFr: "Clarté éclatante et félicité dans l'obtention de l'amour divin",
    icon: "Sun",
    bgGradient: "from-amber-500/40 via-rose-900/30 to-black",
    sfxKey: "kindness_light",
    sfxNameFr: "🌟 Vie Lumineuse & Amour d'Allah",
    sfxNameAr: "🌟 حياة مفعمة بالنور ومحبة الله",
    specialDirection: "نبرة تفاؤل وتشجيع تملأ القلب بالسكينة والنور والرجاء",
    specialDirectionFr: "Ton inspirant et chaleureux invitant à la bienveillance"
  }
];

// Story Scripts: Virtue of Smiling (فضل الابتسامة)
export const SMILE_CHARITY_FULL_SCRIPT_AR = SMILE_CHARITY_SCENES.map(s => {
  const note = s.specialDirection ? ` (ملاحظة: ${s.specialDirection})` : '';
  return `[المشهد ${s.id}: من الثانية ${s.startSeconds} إلى ${s.endSeconds}]${note}\n"${s.textAr}"`;
}).join('\n\n');

export const SMILE_CHARITY_FULL_SCRIPT_FR = SMILE_CHARITY_SCENES.map(s => {
  const note = s.specialDirectionFr ? ` (Note: ${s.specialDirectionFr})` : '';
  return `[SCÈNE ${s.id}: de ${s.startSeconds} à ${s.endSeconds}s]${note}\n« ${s.textFr} »`;
}).join('\n\n');

// Story Scripts: Gentleness (خلق الرفق)
export const GENTLENESS_FULL_SCRIPT_AR = GENTLENESS_SCENES.map(s => {
  const note = s.specialDirection ? ` (ملاحظة: ${s.specialDirection})` : '';
  return `[المشهد ${s.id}: من الثانية ${s.startSeconds} إلى ${s.endSeconds}]${note}\n"${s.textAr}"`;
}).join('\n\n');

export const GENTLENESS_FULL_SCRIPT_FR = GENTLENESS_SCENES.map(s => {
  const note = s.specialDirectionFr ? ` (Note: ${s.specialDirectionFr})` : '';
  return `[SCÈNE ${s.id}: de ${s.startSeconds} à ${s.endSeconds}s]${note}\n« ${s.textFr} »`;
}).join('\n\n');

// Story Scripts: Cleanliness & Road Safety
export const CLEAN_ROADS_FULL_SCRIPT_AR = CLEAN_ROADS_SCENES.map(s => {
  const note = s.specialDirection ? ` (ملاحظة: ${s.specialDirection})` : '';
  return `[المشهد ${s.id}: من الثانية ${s.startSeconds} إلى ${s.endSeconds}]${note}\n"${s.textAr}"`;
}).join('\n\n');

export const CLEAN_ROADS_FULL_SCRIPT_FR = CLEAN_ROADS_SCENES.map(s => {
  const note = s.specialDirectionFr ? ` (Note: ${s.specialDirectionFr})` : '';
  return `[SCÈNE ${s.id}: de ${s.startSeconds} à ${s.endSeconds}s]${note}\n« ${s.textFr} »`;
}).join('\n\n');

// Story Scripts: Yuri Bezmenov Subversion Model (نموذج يوري بيزمينوف في التخريب الأيديولوجي وإسقاط الدول)
export const BEZMENOV_SUBVERSION_FULL_SCRIPT_AR = `مخطط التخريب الأيديولوجي وإسقاط الدول (حسب يوري بيزمينوف)
===================================================

[المقدمة] -> (النبرة: تساؤلية، غامضة، دافئة ولكنها تحمل نبرة تحذير استراتيجي).
- ابدأ بسؤال استنكاري بطيء: "هل يمكن إسقاط دولة كبرى...؟" (اترك ثانية صمت بعد السؤال ليعالج المستمع الفكرة).
- عند جملة: "خطة تُعرف باسم..." اخفض طبقة صوتك قليلاً (Sub-tone) لزيادة عامل الغموض.
"هَلْ يُمْكِنُ إِسْقَاطُ دَوْلَةٍ كُبْرَى دُونَ إِطْلَاقِ رَصَاصَةٍ وَاحِدَةٍ؟ ... نَعَمْ، عَبْرَ خُطَّةٍ دَقِيقَةٍ تُعْرَفُ بِاسْمِ: التَّخْرِيبِ الأَيْدِيُولُوجِي وَإِسْقَاطِ الدُّوَلِ مِنْ الدَّاخِلِ."

-----------------------------------------------------------
المرحلة الأولى: إفساد الأخلاق وتغيير الإدراك (Demoralization)
-----------------------------------------------------------
* الهدف: تدمير المناعة الفكرية والقيمية للمجتمع وتشوية إدراكه للواقع.
* المدة الزمنية: من 15 إلى 20 سنة (المدة الكافية لتربية جيل واحد).
* مجالات الاستهداف وطريقة التطبيق:
  1. الدين والمبادئ: تسييس الدين، تدمير الهيبة الدينية، واستبداله بطوائف أو أفكار مادية غريبة.
  2. التعليم: إبعاد الطلاب عن دراسة العلوم الحقيقية والمفيدة، والتركيز على أيديولوجيات غير منتجة ونسبية الأخلاق.
  3. الحياة الاجتماعية: تدمير مفهوم الأسرة التقليدية، وتفتيت الروابط بين الأفراد لزيادة العزلة والأنشطة الفردية.
  4. الإعلام والثقافة: تلميع الشخصيات الهابطة، ونشر محتوى تافه يلهي المجتمع عن قضاياه المصيرية.
* الأدوات المستعملة: المناهج الدراسية الموجهة، المنصات الإعلامية، الجمعيات الحقوقية الوهمية، والتمويلات الأجنبية المشبوهة للثقافة والفنون.
(النبرة والتوجيه الصوتي: هادئة، تحليلية، كطبيب يشخص مرضاً ببرود، مع تشديد على الكلمات المفتاحية).

--------------------------------------------------
المرحلة الثانية: زعزعة الاستقرار (Destabilization)
--------------------------------------------------
* الهدف: ضرب البنية التحتية، الاقتصاد، والأنظمة الدفاعية والأمنية للدولة.
* المدة الزمنية: من 2 إلى 5 سنوات.
* مجالات الاستهداف وطريقة التطبيق:
  1. الاقتصاد: تدمير العلاقات العمالية، تشجيع الإضرابات والاحتجاجات المستمرة، وزيادة الديون والاعتماد على الخارج.
  2. العلاقات والقانون: دفع المجتمع نحو الاستقطاب الحاد (عنصري، طبقي، سياسي)، بحيث تصبح المساومة مستحيلة وتغيب لغة الحوار.
  3. الأمن والدفاع: إضعاف هيبة الأمن والقضاء، واختراق مراكز صناعة القرار لتعطيل القوانين الصارمة.
* الأدوات المستعملة: الاتحادات العمالية الراديكالية، الجماعات الحقوقية المتطرفة، وسائل الإعلام المحرضة، وبث الشائعات لضرب الثقة في العملة والأسواق المحلية.
(النبرة والتوجيه الصوتي: تصاعدية مشدودة، إيقاع أسرع، نبرة قلق عند ضرب الاقتصاد وحاسمة عند الاستقطاب وغياب الحوار).

-------------------------------------
المرحلة الثالثة: صناعة الأزمة (Crisis)
-------------------------------------
* الهدف: دفع المجتمع المصاب بالاستقطاب إلى حافة الانهيار التام لإحداث تغيير في السلطة.
* المدة الزمنية: من بضعة أسابيع إلى بضعة أشهر فقط.
* مجالات الاستهداف وطريقة التطبيق:
  1. الشلل السياسي: عجز الحكومة عن اتخاذ القرارات، وانقسام حاد في مؤسسات الدولة السيادية.
  2. الفوضى العارمة: اندلاع احتجاجات عنيفة أو اشتباكات مسلحة في الشوارع، أو انهيار مفاجئ وصادم في الاقتصاد (تضخم مفرط، غياب السلع).
  3. صناعة الذعر: جعل المواطن العادي يصاب بالرعب على حياته ومستقبله، مما يدفعه للمطالبة بـ "مخلص" يعيد النظام بأي ثمن.
* الأدوات المستعملة: الجماعات المسلحة أو الخلايا النائمة، اغتيال شخصيات بارزة لإشعال الفتنة، إغلاق المرافق الحيوية فجأة، والترهيب الإعلامي المكثف.
(النبرة والتوجيه الصوتي: ذروة الإثارة، قوية، جهورية عاجلة Punchy، تسارع الشوارع ثم خفوت اليأس وطلب المخلص).

---------------------------------------
المرحلة الرابعة: التطبيع (Normalization)
---------------------------------------
* الهدف: تثبيت النظام الجديد الصديق للمخرّب، وإجبار المجتمع على قبول الواقع الجديد تحت شعار "الاستقرار".
* المدة الزمنية: مستمرة (حتى يحدث انقلاب أو مواجهة عسكرية أخرى).
* مجالات الاستهداف وطريقة التطبيق:
  1. السيطرة على الحكم: استبدال السلطة القديمة بحكومة موالية أو مجلس عسكري أو نظام ديكتاتوري يفرض السيطرة المطلقة.
  2. تصفية الأدوات السابقة: إعدام أو سجن أو إسكات "المغفلين النافعين" (Useful Idiots) من النشطاء والمثقفين الذين ساعدوا في التخريب؛ لأنهم سيعترضون فور اكتشافهم كذب النظام الجديد.
  3. فرض الأمر الواقع: قمع أي معارضة متبقية، وإعادة تنظيم المجتمع والتعليم والاقتصاد وفق الرؤية الجديدة.
* الأدوات المستعملة: القوة العسكرية والأمنية الصارمة، الرقابة الشديدة على وسائل التواصل والإعلام، المحاكمات الصورية، والوعود الزائفة بالانتعاش الاقتصادي.
(النبرة والتوجيه الصوتي: جمود سلطوي، استسلام تدريجي، نطق شعار إعادة النظام والاستقرار ببرود رسمي حديدي).

[الخاتمة والوعي المعاصر] -> (النبرة: حكيمة، هادئة جداً، ومخيفة في نفس الوقت).
- اقتباس يوري بيزمينوف: "أخطر ما في هذه الحرب النفسية..." اقرأه بنبرة وقار حزينة وواقعية صادمة.
- السؤال الأخير: "فهل تلمسون أثراً...؟" انطقه ببطء شديد، واترك الصوت يتلاشى في الذهن.
"يَقُولُ يُورِي بِيزْمَانُوف مُحَذِّرًا: «أَخْطَرُ مَا فِي هَذِهِ الحَرْبِ النَّفْسِيَّةِ، أَنَّ الضَّحِيَّةَ تَفْقِدُ قُدْرَتَهَا عَلَى تَقْيِيمِ الوَاقِعِ حَتَّى تَسْقُطَ الفَأْسُ فِي الرَّأْسِ»... فَهَلْ تَلْمَسُونَ أَثَرًا لِهَذِهِ المَرَاحِلِ فِي عَالَمِنَا اليَوْم؟"`;

export const BEZMENOV_SUBVERSION_FULL_SCRIPT_FR = `PLAN DE SUBVERSION IDÉOLOGIQUE ET D'EFFONDREMENT DES ÉTATS (SELON YOURI BEZMENOV)
=============================================================================

[INTRODUCTION] -> (Ton : Mystérieux, captivant, chaleureux mais avec mise en garde géopolitique).
- Question rhétorique lente : « Peut-on faire s'effondrer une grande puissance sans tirer un seul coup de feu ? » (1s de silence).
- Sur « un plan méticuleux connu sous le nom de... » baisser légèrement le timbre (Sub-tone).
« Peut-on faire s'effondrer une grande puissance sans tirer un seul coup de feu ? ... Oui, à travers un plan méticuleux connu sous le nom de : subversion idéologique et effondrement intérieur. »

-----------------------------------------------------------
PHASE 1 : DÉMORALISATION & ALTÉRATION DE LA PERCEPTION (Demoralization)
-----------------------------------------------------------
* Objectif : Détruire l'immunité morale et intellectuelle de la société et altérer sa perception de la réalité.
* Durée : De 15 à 20 ans (le temps d'éduquer une génération entière).
* Domaines ciblés et méthode :
  1. Religion & Principes : Politisation du culte, destruction de l'autorité spirituelle, introduction de sectes et d'idéologies matérialistes.
  2. Éducation : Éloigner les étudiants des sciences fondamentales au profit d'idéologies stériles et du relativisme moral.
  3. Vie Sociale : Déstructuration de la famille traditionnelle, atomisation des liens et isolement individuel accru.
  4. Médias & Culture : Promotion de la futilité, mise en avant de personnalités vulgaires pour détourner le peuple des enjeux vitaux.
* Outils : Programmes scolaires orientés, empires médiatiques, fausses ONG de droits humains, financements culturels obscurs.
(Direction Vocale : Ton clinique posé, semblable à un médecin diagnostiquant froidement une maladie insidieuse).

--------------------------------------------------
PHASE 2 : DÉSTABILISATION STRUCTURALE (Destabilization)
--------------------------------------------------
* Objectif : Frapper l'infrastructure, l'économie réelle et l'appareil de défense et de sécurité.
* Durée : De 2 à 5 ans.
* Domaines ciblés et méthode :
  1. Économie : Sabotage des relations professionnelles, incitation aux grèves permanentes, explosion de la dette et dépendance étrangère.
  2. Droit & Cohésion : Polarisation radicale (ethnique, sociale, politique) anéantissant toute possibilité de compromis et de dialogue.
  3. Sécurité & Défense : Décrédibilisation de la police et des tribunaux, infiltration des centres de décision pour geler l'application des lois.
* Outils : Syndicats radicaux politisés, factions extrémistes, médias incendiaires, rumeurs toxiques détruisant la monnaie.
(Direction Vocale : Tension croissante, accélération du rythme, anxiété palpable et ton tranchant sur l'absence de dialogue).

-------------------------------------
PHASE 3 : FABRICATION DE LA CRISE (Crisis)
-------------------------------------
* Objectif : Précipiter la société polarisée au bord du gouffre pour contraindre un basculement de régime.
* Durée : De quelques semaines à quelques mois seulement.
* Domaines ciblés et méthode :
  1. Paralysie Politique : Incapacité du gouvernement à décider, division béante des organes souverains de l'État.
  2. Chaos Généralisé : Émeutes violentes, heurts armés dans les rues ou krach économique brutal (hyperinflation, pénuries).
  3. Psychose Collective : Plonger le citoyen dans la terreur pour sa vie, le poussant à supplier pour un « sauveur » autoritaire à tout prix.
* Outils : Milices et cellules dormantes, assassinats ciblés de personnalités, blocage des services vitaux, terreur médiatique.
(Direction Vocale : Climax dramatique, voix percutante d'alerte rouge Punchy, puis ralentissement poignant sur la supplication d'ordre).

---------------------------------------
PHASE 4 : NORMALISATION & PURGE (Normalization)
---------------------------------------
* Objectif : Enraciner le nouveau régime inféodé et contraindre le peuple à accepter l'ordre imposé sous le prétexte de la « stabilité ».
* Durée : Continue (jusqu'à un nouveau soulèvement ou conflit militaire).
* Domaines ciblés et méthode :
  1. Capture du Pouvoir : Remplacement de l'autorité par un gouvernement fantoche, conseil militaire ou junte dictatoriale.
  2. Purge des Acteurs Initiaux : Exécution, détention ou musellement des « Idiots Utiles » (activistes et intellectuels ayant soutenu le sabotage), car ils contesteront le nouveau mensonge dès leur désillusion.
  3. Fait Accompli : Écrasement impitoyable de toute opposition, restructuration autoritaire de l'école, de la culture et de l'économie.
* Outils : Appareil policier et militaire d'exception, censure algorithmique totale, procès staliniens de façade, fausses promesses économiques.
(Direction Vocale : Froideur bureaucratique implacable, résignation glaciale sur le mot d'ordre de prétendue stabilité).

[CONCLUSION & ÉVEIL CONTEMPORAIN] -> (Ton : Sage, sobre, troublant et persistant).
- Citation de Youri Bezmenov : « Le plus terrifiant dans cette guerre psychologique... » d'un ton d'alerte historique.
- Question finale : « Décelez-vous aujourd'hui les traces... ? » prononcée très lentement.
« Youri Bezmenov concluait : « Le plus terrifiant dans cette guerre psychologique, c'est que la victime perd toute capacité d'évaluer la réalité jusqu'à ce que le couperet tombe sur sa tête »... Décelez-vous aujourd'hui les traces de ces étapes dans notre monde ? »`;

// Story Scripts: Table Manners (آداب الطعام للأطفال)
export const TABLE_MANNERS_FULL_SCRIPT_AR = TABLE_MANNERS_SCENES.map(s => {
  const note = s.specialDirection ? ` (ملاحظة: ${s.specialDirection})` : '';
  return `[المشهد ${s.id}: من الثانية ${s.startSeconds} إلى ${s.endSeconds}]${note}\n"${s.textAr}"`;
}).join('\n\n');

export const TABLE_MANNERS_FULL_SCRIPT_FR = TABLE_MANNERS_SCENES.map(s => {
  const note = s.specialDirectionFr ? ` (Note: ${s.specialDirectionFr})` : '';
  return `[SCÈNE ${s.id}: de ${s.startSeconds} à ${s.endSeconds}s]${note}\n« ${s.textFr} »`;
}).join('\n\n');

// Available stories list for switcher
export const AVAILABLE_STORIES: StoryDefinition[] = [
  {
    id: 'flying_briefcase',
    titleAr: 'مؤتمر الحقيبة الطائرة: لقاء المذيع نبيل والمسؤول بوشعيب',
    titleFr: 'Conférence de la Mallette Volante : Interview Satirique (Nabil & Bouchaïb)',
    subtitleAr: 'مقابلة تلفزيونية ساخرة (9 مشاهد): التضامن اللوجستي، الدليفري الانتخابي، وتستيف الصناديق بالمسطرة!',
    subtitleFr: '9 scènes de dialogue satirique percutant : solidarité logistique, vote en take-away et urnes rangées à la règle.',
    durationLabel: '2:48',
    totalDurationSeconds: 168,
    scenesCount: 9,
    icon: 'PartyPopper',
    scenes: FLYING_BRIEFCASE_SCENES
  },
  {
    id: 'moroccan_satire',
    titleAr: 'كاريكاتير سياسي ساخر: معضلة الأصالة والمعاصرة وجرّار المليار',
    titleFr: 'Caricature Politique Satirique : L\'Énigme du Tracteur et du Gâteau',
    subtitleAr: '4 مشاهد كاريكاتيرية ساخرة بالدارجة المغربية: مصنع المليون منصب شغل، التوازن المستحيل، جرّار الأحلام الطائرة، وكعكة الـ 37 مليار دولار!',
    subtitleFr: '4 scènes satiriques percutantes en Darija marocaine avec caricatures animées, direction vocale théâtrale et effets sonores humoristiques.',
    durationLabel: '0:48',
    totalDurationSeconds: 48,
    scenesCount: 4,
    icon: 'PartyPopper',
    scenes: MOROCCAN_SATIRE_SCENES
  },
  {
    id: 'bezmenov_subversion',
    titleAr: 'مُخَطَّطُ التَّخْرِيبِ الأَيْدِيُولُوجِي وَإِسْقَاطِ الدُّوَلِ (يُورِي بِيزْمِينُوف)',
    titleFr: 'Plan de Subversion Idéologique et Chute des Nations (Youri Bezmenov)',
    subtitleAr: 'المخطط الكامل بأربع مراحله (إفساد الأخلاق، زعزعة الاستقرار، صناعة الأزمة، التطبيع وتصفية المغفلين النافعين) مع توجيه نبرة الصوت والمؤثرات',
    subtitleFr: 'Dossier complet en 4 phases (Démoralisation, Déstabilisation, Crise, Normalisation) avec cibles d\'impact, outils et direction vocale studio',
    durationLabel: '2:40',
    totalDurationSeconds: 160,
    scenesCount: 6,
    icon: 'HelpCircle',
    scenes: BEZMENOV_SUBVERSION_SCENES
  },
  {
    id: 'smile_charity',
    titleAr: 'فَضْلُ الاِبْتِسَامَة (تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ صَدَقَة)',
    titleFr: 'Le Mérite du Sourire (Ton Sourire est une Aumône)',
    subtitleAr: '5 مشاهد تعليمية هادفة (0:00 - 0:40) لبيان أثر الابتسامة في نشر الفرح والأجر النبوي العظيم',
    subtitleFr: '5 scènes éducatives (0:00 - 0:40) pour répandre la joie et gagner l\'immense récompense du sourire',
    durationLabel: '0:40',
    totalDurationSeconds: 40,
    scenesCount: 5,
    icon: 'Smile',
    scenes: SMILE_CHARITY_SCENES
  },
  {
    id: 'gentleness',
    titleAr: 'خُلُقُ الرِّفْق (إِنَّ اللَّهَ رَفِيقٌ يُحِبُّ الرِّفْقَ)',
    titleFr: 'La Bienveillance et la Douceur (Hadith Prophétique)',
    subtitleAr: '5 مشاهد تعليمية هادفة (0:00 - 0:40) لترسيخ الرفق واللين والرحمة بالحيوان وطيب المعاملة لنيل محبة الله',
    subtitleFr: '5 scènes éducatives (0:00 - 0:40) sur la bienveillance, la compassion envers les animaux et l\'amour d\'Allah',
    durationLabel: '0:40',
    totalDurationSeconds: 40,
    scenesCount: 5,
    icon: 'Heart',
    scenes: GENTLENESS_SCENES
  },
  {
    id: 'clean_roads',
    titleAr: 'إِمَاطَةُ الأَذَى عَنِ الطَّرِيق (وتميط الأذى صدقة)',
    titleFr: 'Écarter la Nuisance du Chemin (Hadiths Prophétiques)',
    subtitleAr: '5 مشاهد تعليمية هادفة (0:00 - 0:42) لترسيخ النهي عن تلويث الطرق وفضل إماطة الأذى كصدقة',
    subtitleFr: '5 scènes éducatives (0:00 - 0:42) sur l\'interdiction de polluer et la récompense de la Sadaqah',
    durationLabel: '0:42',
    totalDurationSeconds: 42,
    scenesCount: 5,
    icon: 'Sparkles',
    scenes: CLEAN_ROADS_SCENES
  },
  {
    id: 'table_manners',
    titleAr: 'نِعَمُ اللهِ الثَّلَاث (حديث: مَنْ أَصْبَحَ مِنْكُمْ آمِنًا)',
    titleFr: 'Les 3 Bénédictions Divines (Hadith Prophétique)',
    subtitleAr: '6 مشاهد تعليمية هادفة (0:00 - 0:48) لشكر نعم الأمان والصحة والرزق مع توجيه بنبرة طفلة سعيدة',
    subtitleFr: '6 scènes éducatives (0:00 - 0:48) sur la sécurité, la santé et la subsistance (Voix de petite fille)',
    durationLabel: '0:48',
    totalDurationSeconds: 48,
    scenesCount: 6,
    icon: 'Heart',
    scenes: TABLE_MANNERS_SCENES
  },
  {
    id: 'anti_bullying',
    titleAr: 'محاربة التنمر المدرسي',
    titleFr: 'Sensibilisation Contre le Harcèlement Scolaire',
    subtitleAr: '19 مشهدًا توعويًا (0:00 - 2:32) مع التوجيه القرآني من سورة الحجرات',
    subtitleFr: '19 scènes éducatives (0:00 - 2:32) et directives de la Sourate Al-Hujurat',
    durationLabel: '2:32',
    totalDurationSeconds: 152,
    scenesCount: 19,
    icon: 'School',
    scenes: ANTI_BULLYING_SCENES
  }
];

// Aliases for compatibility
export const OMAR_STORY_SCENES = TABLE_MANNERS_SCENES;
export const STORY_SCENES = TABLE_MANNERS_SCENES;

export const ANTI_BULLYING_FULL_SCRIPT_FR = ANTI_BULLYING_SCENES.map(s => {
  return `[SCÈNE ${s.id}] (${s.timeRange}) - ${s.speakerNameFr}\n${s.textFr}`;
}).join('\n\n');

export const ANTI_BULLYING_FULL_SCRIPT_AR = ANTI_BULLYING_SCENES.map(s => {
  return `[المشهد ${s.id}] (${s.timeRange}) - ${s.speakerNameAr}\n${s.textAr}`;
}).join('\n\n');

export const OMAR_FULL_SCRIPT_FR = TABLE_MANNERS_FULL_SCRIPT_FR;
export const OMAR_FULL_SCRIPT_AR = TABLE_MANNERS_FULL_SCRIPT_AR;

export const generateSrtSubtitles = (lang: 'fr' | 'ar', scenesToUse: StoryScene[] = TABLE_MANNERS_SCENES): string => {
  const formatSrtTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const millis = Math.floor((seconds % 1) * 1000);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
  };

  return scenesToUse.map((scene, idx) => {
    const text = lang === 'fr' ? scene.textFr : scene.textAr;
    return `${idx + 1}\n${formatSrtTime(scene.startSeconds)} --> ${formatSrtTime(scene.endSeconds)}\n${text}\n`;
  }).join('\n');
};
