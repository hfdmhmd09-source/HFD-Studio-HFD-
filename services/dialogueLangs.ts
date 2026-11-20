export interface DialogueLang {
  id: string;
  flag: string;
  name: string;
  instruction?: string;
}

// الأعلام فقط في الواجهة؛ name يظهر كتلميح وكنص «المختار»
export const DIALOGUE_LANGS: DialogueLang[] = [
  { id: 'ar_standard', flag: '📖', name: 'الفصحى' },
  { id: 'ar_saudi', flag: '🇸🇦', name: 'السعودية' },
  { id: 'ar_egypt', flag: '🇪🇬', name: 'مصر' },
  { id: 'ar_algeria', flag: '🇩🇿', name: 'الجزائر' },
  { id: 'ar_morocco', flag: '🇲🇦', name: 'المغرب' },
  { id: 'ar_tunisia', flag: '🇹🇳', name: 'تونس', instruction: 'باللهجة التونسية الأصيلة العفوية (برشا، شنوّة، يا خي، باهي) بأسلوب دافئ وحواري يناسب الإلقاء الصوتي.' },
  { id: 'ar_libya', flag: '🇱🇾', name: 'ليبيا', instruction: 'باللهجة الليبية الأصيلة العفوية بمفردات يومية سلسة وأسلوب حواري دافئ.' },
  { id: 'ar_iraq', flag: '🇮🇶', name: 'العراق', instruction: 'باللهجة العراقية الأصيلة العفوية (شلونك، هسه، اكو، ماكو) بأسلوب حواري مؤثر وقريب من القلب.' },
  { id: 'ar_levant', flag: '🇱🇧', name: 'الشام', instruction: 'باللهجة الشامية (لبنانية/سورية/أردنية/فلسطينية) العفوية الخفيفة (كتير، هلّق، شو، منيح) بأسلوب حواري ممتع.' },
  { id: 'ar_uae', flag: '🇦🇪', name: 'الإمارات والخليج', instruction: 'باللهجة الإماراتية والخليجية الراقية العفوية بأسلوب حواري واثق ودافئ.' },
  { id: 'ar_yemen', flag: '🇾🇪', name: 'اليمن', instruction: 'باللهجة اليمنية الأصيلة العفوية بأسلوب حواري بسيط ودافئ.' },
  { id: 'ar_sudan', flag: '🇸🇩', name: 'السودان', instruction: 'باللهجة السودانية الأصيلة العفوية بأسلوب حواري دافئ وقريب من القلب.' },
  { id: 'en', flag: '🇬🇧', name: 'الإنجليزية' },
  { id: 'fr', flag: '🇫🇷', name: 'الفرنسية' },
  { id: 'nl_be', flag: '🇧🇪', name: 'الهولندية (بلجيكا)' },
  { id: 'es', flag: '🇪🇸', name: 'الإسبانية', instruction: 'En español natural, claro y expresivo, listo para locución profesional y podcast.' },
  { id: 'de', flag: '🇩🇪', name: 'الألمانية', instruction: 'In klarem, natürlichem und ausdrucksstarkem Deutsch, bereit für professionelle Sprachaufnahmen.' },
  { id: 'it', flag: '🇮🇹', name: 'الإيطالية', instruction: 'In italiano naturale, chiaro ed espressivo, pronto per una voce fuori campo professionale.' },
  { id: 'pt', flag: '🇵🇹', name: 'البرتغالية', instruction: 'Em português natural, claro e expressivo, pronto para locução profissional.' },
  { id: 'tr', flag: '🇹🇷', name: 'التركية', instruction: 'Doğal, akıcı ve etkileyici Türkçe ile, profesyonel seslendirmeye hazır.' },
  { id: 'ru', flag: '🇷🇺', name: 'الروسية', instruction: 'На естественном, выразительном русском языке, готовом для профессиональной озвучки.' },
  { id: 'ur', flag: '🇵🇰', name: 'الأردية', instruction: 'سادہ، رواں اور پُراثر اردو میں، پیشہ ورانہ صوتی ریکارڈنگ کے لیے تیار۔' },
  { id: 'id', flag: '🇮🇩', name: 'الإندونيسية', instruction: 'Dalam bahasa Indonesia yang natural, jelas dan ekspresif, siap untuk pengisi suara profesional.' },
  { id: 'fa', flag: '🇮🇷', name: 'الفارسية', instruction: 'به فارسی روان، طبیعی و گیرا، آماده برای گویندگی حرفهای.' }
];

/** سرعة الإلقاء التقريبية (كلمة/ثانية) لتحويل المدة المطلوبة إلى عدد كلمات وبالعكس */
export const DIALOGUE_WORDS_PER_SEC = 2.4;

export function getDialectInstruction(id: string): string {
  const item = DIALOGUE_LANGS.find((l) => l.id === id);
  return (item && item.instruction) || '';
}
