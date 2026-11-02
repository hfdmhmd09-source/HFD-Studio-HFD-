export interface DialoguePreset {
  id: string;
  emoji: string;
  ar: { title: string; badge: string; text: string };
  en: { title: string; badge: string; text: string };
}

// أول 7 عناصر هي النماذج الحالية، والباقي نماذج جديدة
export const DIALOGUE_PRESETS: DialoguePreset[] = [
  {
    id: 'quran_story', emoji: '🕌',
    ar: { title: 'قصة قرآنية', badge: 'سرد درامي مشوق', text: 'سيناريو حواري درامي مستوحى من القصص القرآنية الكريمة، يستعرض العبر الإنسانية والحكمة الإيمانية بأسلوب سردي مشوق وتفاعلي بين راوٍ وشخصية رئيسية مناسب جداً للمونتاج الصوتي والإنتاج المرئي.' },
    en: { title: 'Quranic Story', badge: 'Dramatic Narrative', text: 'A cinematic storytelling dialogue script inspired by Quranic narratives, blending emotional resonance with suspenseful pacing for multimedia voiceover and video montage.' }
  },
  {
    id: 'prophetic_hadith', emoji: '📚',
    ar: { title: 'حديث تربوي', badge: 'قيم وأخلاق نبوية', text: 'حوار قيمي وتربوي معاصر مبني على أحد الأحاديث النبوية الشريفة، يشرح الحديث ويجسد تطبيقه العملي في الحياة اليومية ومكارم الأخلاق (كالصدق، وبر الوالدين، والإحسان) بأسلوب جذاب ودافئ.' },
    en: { title: 'Educational Hadith', badge: 'Moral Values', text: 'An uplifting values-based dialogue centered on a noble Prophetic Hadith and its practical real-world educational applications for personal growth and character building.' }
  },
  {
    id: 'quran_miracle', emoji: '✨',
    ar: { title: 'إعجاز قرآني', badge: 'حقائق علمية وبيانية', text: 'سيناريو حواري وثائقي علمي يستعرض وجوه الإعجاز العلمي والبياني في القرآن الكريم، مع طرح معلومات كونية وطبيعية دقيقة بأسلوب حواري يبهر المستمع ويثري المعرفة.' },
    en: { title: 'Quranic Miracle', badge: 'Scientific Insight', text: 'An engaging scientific and linguistic documentary dialogue exploring the wonders and scientific miracles in the Holy Quran with awe-inspiring facts.' }
  },
  {
    id: 'drama', emoji: '🎭',
    ar: { title: 'دراما وتشويق', badge: 'قصة وسيناريو', text: 'سيناريو حواري درامي مشوق بين شخصين يطرح قضية اجتماعية بأسلوب تشويقي ومؤثر.' },
    en: { title: 'Drama & Suspense', badge: 'Story Scenario', text: 'A gripping dramatic dialogue between two people exploring a social issue with suspense and emotional impact.' }
  },
  {
    id: 'podcast', emoji: '🎙️',
    ar: { title: 'بودكاست تفاعلي', badge: 'حوار استوديو', text: 'حوار بودكاست احترافي بين مذيع وخبير يناقشان موضوعاً تقنياً ومعرفياً معاصراً.' },
    en: { title: 'Podcast', badge: 'Studio Talk', text: 'A professional podcast conversation between a host and an expert discussing a contemporary technical topic.' }
  },
  {
    id: 'promo', emoji: '⚡',
    ar: { title: 'إعلان ترويجي', badge: 'تسويق حماسي', text: 'إعلان تسويقي سريع وحماسي لمنتج مبتكر بأسلوب مقنع وممتع يجذب الانتباه.' },
    en: { title: 'Promo Ad', badge: 'Energetic Ad', text: 'A fast, energetic promotional ad for an innovative product, persuasive and attention-grabbing.' }
  },
  {
    id: 'heritage', emoji: '📜',
    ar: { title: 'حكمة وتراث', badge: 'أصالة وتاريخ', text: 'حوار تاريخي مستوحى من التراث العربي يستعرض قصة ملهمة وحكمة إنسانية عميقة.' },
    en: { title: 'Heritage Wisdom', badge: 'Classic Wisdom', text: 'A historical dialogue inspired by Arab heritage, telling an inspiring story with deep human wisdom.' }
  },
  {
    id: 'seerah', emoji: '🌙',
    ar: { title: 'من السيرة النبوية', badge: 'مواقف وعبر', text: 'حوار سردي مؤثر عن موقف من السيرة النبوية العطرة، يعرض الحدث وأخلاق النبي ﷺ والدروس العملية المستفادة منه لحياتنا اليوم بأسلوب هادئ مشوق.' },
    en: { title: 'Prophetic Seerah', badge: 'Lessons', text: 'A moving narrative dialogue about an episode from the Prophet’s life, highlighting his character and practical lessons for today.' }
  },
  {
    id: 'companions', emoji: '🛡️',
    ar: { title: 'قصص الصحابة', badge: 'بطولة وإيمان', text: 'سيناريو حواري عن قصة صحابي جليل أو تابعي، يبرز صدقه وثباته وتضحيته بأسلوب درامي مؤثر وعبرة واضحة في النهاية.' },
    en: { title: 'Companions’ Stories', badge: 'Faith & Courage', text: 'A dramatic dialogue about a noble Companion, highlighting honesty, steadfastness and sacrifice with a clear moral.' }
  },
  {
    id: 'prophets', emoji: '🕊️',
    ar: { title: 'قصص الأنبياء', badge: 'صبر وحكمة', text: 'حوار سردي عن قصة نبي من أنبياء الله عليهم السلام كما وردت في القرآن الكريم، يبرز الصبر والتوكل والدروس الإيمانية بأسلوب مشوق وبسيط.' },
    en: { title: 'Stories of the Prophets', badge: 'Patience & Wisdom', text: 'A narrative dialogue about a Prophet’s story as told in the Quran, highlighting patience, trust in God and spiritual lessons.' }
  },
  {
    id: 'dua_reflection', emoji: '🤲',
    ar: { title: 'تأمل ودعاء', badge: 'سكينة وخشوع', text: 'نص تأملي هادئ ومؤثر عن الدعاء والرجاء والطمأنينة، بجمل قصيرة وسكتات خاشعة مناسب لصوت هادئ وخلفية صوتية رقيقة.' },
    en: { title: 'Reflection & Dua', badge: 'Calm & Humility', text: 'A calm, moving reflective text about supplication, hope and inner peace, with short sentences and gentle pauses.' }
  },
  {
    id: 'ramadan', emoji: '🌟',
    ar: { title: 'رمضان والعبادات', badge: 'روحانيات', text: 'حوار دافئ يتحدث عن فضل رمضان أو عبادة من العبادات (الصلاة، الصيام، الصدقة) وكيف نحييها بخشوع وحب في حياتنا اليومية.' },
    en: { title: 'Ramadan & Worship', badge: 'Spirituality', text: 'A warm dialogue on the virtue of Ramadan or an act of worship and how to live it with devotion every day.' }
  },
  {
    id: 'islamic_history', emoji: '🏰',
    ar: { title: 'التاريخ الإسلامي', badge: 'أحداث وأعلام', text: 'سيناريو وثائقي حواري عن حدث أو علَم من أعلام التاريخ الإسلامي، يروي الوقائع بتسلسل مشوق ويستخلص العبر.' },
    en: { title: 'Islamic History', badge: 'Events & Figures', text: 'A documentary-style dialogue on an event or figure from Islamic history, told with gripping flow and clear lessons.' }
  },
  {
    id: 'kids_story', emoji: '🧸',
    ar: { title: 'قصة أطفال هادفة', badge: 'تربية ومرح', text: 'قصة قصيرة ممتعة للأطفال بحوار بسيط بين شخصيات لطيفة (حيوانات أو أطفال)، تغرس قيمة جميلة كالصدق أو التعاون أو شكر النعمة.' },
    en: { title: 'Kids’ Story', badge: 'Fun & Values', text: 'A short, fun story for children with simple dialogue between lovable characters that teaches a good value.' }
  },
  {
    id: 'bedtime', emoji: '🌙',
    ar: { title: 'قصة قبل النوم', badge: 'هدوء وطمأنينة', text: 'قصة هادئة قبل النوم بإيقاع بطيء ولغة حنونة، تنتهي بخاتمة مطمئنة تساعد على الاسترخاء.' },
    en: { title: 'Bedtime Story', badge: 'Calm', text: 'A slow, gentle bedtime story with soothing language and a reassuring ending.' }
  },
  {
    id: 'motivation', emoji: '🔥',
    ar: { title: 'تحفيز وتطوير الذات', badge: 'طاقة وهمة', text: 'نص حواري محفز عن الصبر والمثابرة وبناء العادات الجيدة، بأسلوب حماسي صادق وأمثلة واقعية قصيرة.' },
    en: { title: 'Motivation', badge: 'Energy', text: 'A motivating dialogue about perseverance and building good habits, with sincere energy and short real examples.' }
  },
  {
    id: 'family', emoji: '👨👩👧',
    ar: { title: 'أسرة وتربية', badge: 'حياة عائلية', text: 'حوار واقعي بين أب وابنه أو زوجين حول موقف أسري يومي، يعالجه بحكمة ولطف ويقدم نصيحة تربوية عملية.' },
    en: { title: 'Family & Parenting', badge: 'Home Life', text: 'A realistic dialogue between a father and son or a couple about an everyday family situation, handled with wisdom and practical advice.' }
  },
  {
    id: 'documentary', emoji: '🌍',
    ar: { title: 'وثائقي طبيعة وعلوم', badge: 'معلومات مبهرة', text: 'تعليق صوتي وثائقي عن ظاهرة طبيعية أو كونية أو كائن حي، بمعلومات دقيقة وأسلوب سردي يبعث على الدهشة والتأمل.' },
    en: { title: 'Nature & Science Documentary', badge: 'Amazing Facts', text: 'A documentary voice-over on a natural or cosmic phenomenon, with accurate facts and a sense of wonder.' }
  },
  {
    id: 'health', emoji: '🩺',
    ar: { title: 'نصائح صحية', badge: 'وعي وسلامة', text: 'حوار بسيط بين طبيب ومريض أو بين صديقين عن عادة صحية مفيدة، بمعلومات عامة مبسطة دون وصف علاجات أو أدوية.' },
    en: { title: 'Health Tips', badge: 'Awareness', text: 'A simple dialogue between a doctor and a patient or two friends about a helpful healthy habit, general info only.' }
  },
  {
    id: 'tech_explainer', emoji: '💡',
    ar: { title: 'شرح تقني مبسّط', badge: 'تعليمي', text: 'حوار تعليمي بين معلم وطالب يشرح فكرة تقنية أو علمية معقدة بأمثلة بسيطة من الحياة اليومية.' },
    en: { title: 'Tech Explainer', badge: 'Educational', text: 'An educational dialogue between a teacher and a student explaining a complex idea with simple everyday examples.' }
  },
  {
    id: 'interview', emoji: '🎤',
    ar: { title: 'مقابلة', badge: 'أسئلة وأجوبة', text: 'مقابلة إذاعية بين مذيع وضيف صاحب تجربة ملهمة، بأسئلة ذكية وإجابات عفوية وخاتمة تلخص الدرس.' },
    en: { title: 'Interview', badge: 'Q&A', text: 'A radio-style interview between a host and a guest with an inspiring experience, ending with a summarizing lesson.' }
  },
  {
    id: 'mystery', emoji: '🕵️',
    ar: { title: 'غموض وإثارة', badge: 'تشويق', text: 'سيناريو حواري مليء بالغموض والتشويق بين شخصين يكتشفان سراً غريباً، بإيقاع متصاعد ونهاية مفاجئة.' },
    en: { title: 'Mystery', badge: 'Suspense', text: 'A dialogue full of mystery between two people uncovering a strange secret, with rising pace and a twist ending.' }
  },
  {
    id: 'comedy', emoji: '😄',
    ar: { title: 'كوميدي خفيف', badge: 'ابتسامة', text: 'حوار فكاهي خفيف ونظيف بين صديقين في موقف طريف من الحياة اليومية، بدون سخرية جارحة.' },
    en: { title: 'Light Comedy', badge: 'Smile', text: 'A light, clean comedic dialogue between two friends in a funny everyday situation, with no offensive mockery.' }
  },
  {
    id: 'charity', emoji: '💝',
    ar: { title: 'حملة خيرية', badge: 'عطاء وتكافل', text: 'نص مؤثر لحملة خيرية أو توعوية يدعو للعطاء والتكافل، بقصة إنسانية قصيرة وخاتمة تحفز على المبادرة.' },
    en: { title: 'Charity Campaign', badge: 'Giving', text: 'A touching charity or awareness script inviting generosity, with a short human story and a call to act.' }
  },
  {
    id: 'news', emoji: '📰',
    ar: { title: 'نشرة وتقرير', badge: 'أسلوب إخباري', text: 'نشرة أو تقرير إخباري موجز بنبرة مهنية محايدة عن موضوع عام، بصياغة واضحة وجمل قصيرة مناسبة للإلقاء.' },
    en: { title: 'News Brief', badge: 'News Style', text: 'A brief professional, neutral news report on a general topic with clear, short, readable sentences.' }
  },
  {
    id: 'audiobook', emoji: '📖',
    ar: { title: 'سرد أدبي', badge: 'كتاب مسموع', text: 'مقطع أدبي سردي بلغة جميلة ووصف حي للمشاعر والأمكنة، مناسب لكتاب مسموع بصوت هادئ معبّر.' },
    en: { title: 'Literary Narration', badge: 'Audiobook', text: 'A literary narrative passage with beautiful language and vivid description, suited for an expressive audiobook voice.' }
  }
];
