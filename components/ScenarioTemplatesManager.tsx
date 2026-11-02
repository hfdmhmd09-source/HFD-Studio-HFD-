import React, { useState } from 'react';
import { 
  Sparkles, FileText, Check, BookOpen, Compass, 
  Baby, Moon, Mic, Megaphone, Heart, Play, Copy, ArrowRight,
  Clock, Tag, Sliders, Church
} from 'lucide-react';
import { VoiceControls } from '../types';
import confetti from 'canvas-confetti';

export interface ScenarioTemplate {
  id: string;
  title: string;
  category: 'children' | 'documentary' | 'religious' | 'drama' | 'commercial' | 'meditation';
  categoryLabel: string;
  iconName: string;
  badge: string;
  summary: string;
  scriptText: string;
  recommendedDialectId: string;
  recommendedVoiceName: string;
  recommendedVoiceType: string;
  recommendedGender: string;
  recommendedFieldId: string;
  reverbPresetId: string;
  voiceControls: VoiceControls;
  keywords: string[];
}

export const SCENARIO_TEMPLATES: ScenarioTemplate[] = [
  {
    id: 'children_tale',
    title: 'قصص أطفال: أرنوب العجيب وسر الجزرة الذهبية',
    category: 'children',
    categoryLabel: 'قصص أطفال',
    iconName: 'Baby',
    badge: 'حكايات الصغار 🐰',
    summary: 'قصة تربوية مشوقة ومرحة تدعو للمثابرة ومساعدة الأصدقاء، مليئة بالأصوات التعبيرية وتوجيهات الأداء المبهج.',
    scriptText: `في غابة الصنوبر الخضراء، حيث تتراقص أشعة الشمس الذهبية بين أوراق الشجر...
[وقف قصير...] عاش أرنوب الصغير ذو الأذنين الطويلتين والفرو الأبيض الناعم!

كان أرنوب يحلم كل صباح بأن يجد "الجزرة الذهبية" الأسطورية (الجَزَرَة الذَّهَبِيَّة) التي سمع عنها في حكايات الجدة أرنوبة.
[نبرة حماسية!] قال أرنوب لصديقه السنجاب بندق: "اليوم يا بندق، لن أعود إلى جحري إلا والسر بين يدي!"
[وقف قصير...]
رد بندق ضاحكاً: "يا أرنوب! الطريق مليء بالتحديات، لكن الصبر والتعاون هما المفتاح الحقيقي للنجاح!"

فانطلقا معاً، يقفزان بين التلال، وقلباهما يدقان بالفرح والشجاعة!`,
    recommendedDialectId: 'fusha',
    recommendedVoiceName: 'ليلى (حكايات أطفال وتربوي)',
    recommendedVoiceType: 'طبيعي وودي',
    recommendedGender: 'أنثى',
    recommendedFieldId: 'storytelling',
    reverbPresetId: 'small_room',
    voiceControls: {
      emotion: 'حماسي',
      speed: 'سريعة',
      pitch: 'عالية',
      depth: 'طبيعية',
      temp: 'حار',
      drama: 'مؤثر'
    },
    keywords: ['أطفال', 'مرح', 'حكاية', 'تربوي', 'سريع']
  },
  {
    id: 'documentary_historic',
    title: 'وثائقي تاريخي: ملحمة الأندلس وأسرار قصر الحمراء',
    category: 'documentary',
    categoryLabel: 'وثائقي',
    iconName: 'Compass',
    badge: 'وثائقي علمي 🏛️',
    summary: 'سرد وثائقي مهيب بأسلوب ناشيونال جيوغرافيك، وقفات تأملية، فخامة في مخارج الحروف، ونبرة وقورة تستحضر التاريخ.',
    scriptText: `فوق تلة السبيكة الشاهقة في غرناطة، ينتصب قصر الحمراء (قَصْرُ الحَمْرَاء)...
[وقفة درامية...] شاهداً صامتاً على ثمانية قرون من المجد، والجمال، والفلسفة.

هنا، حيث يتعانق الماء والرخام مع نقوش الجبس الأندلسي الفريد؛
[وقف قصير...] كأن كل زاوية تهمس بالعبارة الخالدة المنقوشة في الجدران: "ولا غالبَ إلا الله".

لم يكن مجرد قلعة عسكرية، بل كان معجزة هندسية سابقت عصرها بقرون...
[تشديد!] فكيف استطاع مهندسو الأندلس ترويض مياه الجبال وجعلها تتدفق في النوافير دون مضخات حديثة؟
[وقف قصير...] إنه سر الإبداع الإنساني حين يمتزج الشغف بالمعرفة.`,
    recommendedDialectId: 'fusha',
    recommendedVoiceName: 'طارق (راوي كتب وروايات)',
    recommendedVoiceType: 'جهوري وفخم',
    recommendedGender: 'ذكر',
    recommendedFieldId: 'documentary',
    reverbPresetId: 'cathedral',
    voiceControls: {
      emotion: 'درامي',
      speed: 'بطيئة',
      pitch: 'منخفضة',
      depth: 'عميقة',
      temp: 'دافئ',
      drama: 'مؤثر'
    },
    keywords: ['تاريخ', 'وثائقي', 'أندلس', 'وقار', 'عميق']
  },
  {
    id: 'religious_podcast',
    title: 'بودكاست ديني: سكينة الفجر وأسرار الدعاء المستجاب',
    category: 'religious',
    categoryLabel: 'بودكاست ديني',
    iconName: 'Church',
    badge: 'روحانيات وإيمان 🌙',
    summary: 'خواطر إيمانية وتأملات قرآنية عميقة في هدوء الليل، مشبعة بالخشوع والسكينة والوقفات الروحانية العذبة.',
    scriptText: `في تلك الساعات الساكنة التي تسبق انبلاج خيط الفجر الأبيض...
[وقفة درامية...] حين يسكن العالم وتنام العيون، يتنزل الرب تبارك وتعالى إلى السماء الدنيا نزولاً يليق بجلاله.

ينادي في جوف الليل البهيم:
[همس] "هل من داعٍ فأستجيبَ له؟ هل من مستغفرٍ فأغفرَ له؟ هل من سائلٍ فأعطيه؟"
[وقف قصير...]
يا صاحب الهم! لا تيأس ولا تقنط من رحمة الله...
فما سكنت دمعة في مقلتيك وتوجهت بها إلى بارئك إلا وجبرك جبراً يتعجب منه أهل السماوات والأرض.
[وقف قصير...] فقل بقلبٍ مطمئن: "يا حي يا قيوم، برحمتك أستغيث".`,
    recommendedDialectId: 'fusha',
    recommendedVoiceName: 'عمر (خطيب وإلقاء إسلامي)',
    recommendedVoiceType: 'وقور ورزين',
    recommendedGender: 'ذكر',
    recommendedFieldId: 'religious',
    reverbPresetId: 'mosque_dome',
    voiceControls: {
      emotion: 'هادئ',
      speed: 'بطيئة',
      pitch: 'متوسطة',
      depth: 'عميقة',
      temp: 'دافئ',
      drama: 'مؤثر'
    },
    keywords: ['دين', 'دعاء', 'سكينة', 'خشوع', 'روحاني']
  },
  {
    id: 'dramatic_mystery',
    title: 'رواية وإثارة: قطار الليل والرسالة المفقودة',
    category: 'drama',
    categoryLabel: 'رواية وتشويق',
    iconName: 'BookOpen',
    badge: 'دراما وتشويق 🕵️',
    summary: 'مشهد سردي بوليسي عالي التوتر، انتقال نغمي بين الهمس والترقب، وقفات مفاجئة ومؤثرات درامية.',
    scriptText: `كانت الساعة تشير إلى منتصف الليل تماماً عندما غادر قطار الشرق السريع المحطة تحت أمطار غزيرة...
[وقف قصير...] دخان كثيف يملأ الأفق، وعجلات القطار تقرع القضبان الحديدية بإيقاع رتيب مشحون بالقلق.

في المقطورة السابعة، جلس المحقق كمال يحدق في مظروف أصفر مغلق بالشمع الأحمر...
[همس] فتح المظروف بأصابع مرتعشة ليجد عبارة واحدة فقط:
[تشديد!] "ما تبحث عنه ليس في الخزنة... إنه معك في نفس هذه العربة الآن!"
[وقفة درامية...]
انطفأت الأضواء فجأة! وساد صمتٌ قاتل لا يقطعه سوى صوت أنفاس مجهولة تقترب ببطء!`,
    recommendedDialectId: 'fusha',
    recommendedVoiceName: 'فاروق (إخباري وتحليلي)',
    recommendedVoiceType: 'درامي وتعبيري',
    recommendedGender: 'ذكر',
    recommendedFieldId: 'audiobook',
    reverbPresetId: 'recording_studio',
    voiceControls: {
      emotion: 'درامي',
      speed: 'متوسطة',
      pitch: 'متوسطة',
      depth: 'عميقة',
      temp: 'محايد',
      drama: 'مؤثر'
    },
    keywords: ['تشويق', 'غموض', 'بوليسي', 'رواية', 'إثارة']
  },
  {
    id: 'commercial_promo',
    title: 'إعلان تجاري حماسي: انطلاقة الجيل القادم من الذكاء الاصطناعي',
    category: 'commercial',
    categoryLabel: 'إعلان تجاري',
    iconName: 'Megaphone',
    badge: 'إعلاني ترويجي 📢',
    summary: 'إعلان تجاري عصري وسريع ذو إيقاع قوي، صُمم لخطف انتباه المستمع في أول ثانيتين وتحفيز اتخاذ القرار فوراً.',
    scriptText: `هل سئمت من الطرق التقليدية لتسجيل الصوت وإهدار الساعات في استوديوهات باهظة؟
[وقف قصير...]
[تشديد!] حان وقت التغيير الجذري!
نقدم لك منصة "استوديو HFD": الجيل الأذكى لإنتاج التعليق الصوتي الاحترافي بضغطة زر واحدة!
أكثر من عشرين نبرة فصيحة، تشكيل إعرابي ذكي، وهندسة صوتية بمستوى هوليوود!
[وقف قصير...]
انضم الآن إلى أكثر من مئة ألف صانع محتوى...
[نبرة حماسية!] لا تنتظر! ابدأ تجربتك المجانية اليوم واصنع صوتك الفريد!`,
    recommendedDialectId: 'fusha',
    recommendedVoiceName: 'كريم (إعلاني ودعائي)',
    recommendedVoiceType: 'حماسي وشاب',
    recommendedGender: 'ذكر',
    recommendedFieldId: 'commercial',
    reverbPresetId: 'radio_booth',
    voiceControls: {
      emotion: 'حماسي',
      speed: 'سريعة',
      pitch: 'عالية',
      depth: 'طبيعية',
      temp: 'حار',
      drama: 'عادي'
    },
    keywords: ['إعلان', 'حماس', 'ترويج', 'تسويق', 'سريع']
  },
  {
    id: 'mindfulness_meditation',
    title: 'تأمل واسترخاء: واحة الهدوء واستعادة الطاقة الداخلية',
    category: 'meditation',
    categoryLabel: 'تأمل واسترخاء',
    iconName: 'Moon',
    badge: 'استرخاء ونوم 🧘',
    summary: 'جلسة صوتية للتنفس العميق وتفريغ ضغوط اليوم، صوت دافئ ناعم وهادئ يساعد على التخلص من الأرق وصفاء الذهن.',
    scriptText: `أغمض عينيك بهدوء... ودع جسدك يسترخي تماماً فوق مقعدك...
[وقفة درامية...]
خذ نفساً عميقاً وبطيئاً من أنفك... املأ رئتيك بهواء نقي متجدد...
[وقف قصير...]
والآن، أخرج الزفير بتمهل عبر فمك... متخلصاً من كل توتر وإجهاد راكمه اليوم.
[همس] اشعر بثقل كتفيك يذوب... واسترخاء لطيف يسري في جبينك وملامحك...
أنت الآن في أمان تام، في لحظة سلام مخصصة لك وحدك.
[وقفة درامية...] تابع التنفس، ودع النقاء يغمر روحك.`,
    recommendedDialectId: 'fusha',
    recommendedVoiceName: 'مريم (تأملي وناعم)',
    recommendedVoiceType: 'طبيعي وودي',
    recommendedGender: 'أنثى',
    recommendedFieldId: 'storytelling',
    reverbPresetId: 'recording_studio',
    voiceControls: {
      emotion: 'هادئ',
      speed: 'بطيئة',
      pitch: 'منخفضة',
      depth: 'عميقة',
      temp: 'دافئ',
      drama: 'مؤثر'
    },
    keywords: ['تأمل', 'هدوء', 'نوم', 'استرخاء', 'تنفس']
  }
];

interface ScenarioTemplatesManagerProps {
  onApplyTemplate: (template: ScenarioTemplate) => void;
  language?: 'ar' | 'fr';
}

export const ScenarioTemplatesManager: React.FC<ScenarioTemplatesManagerProps> = ({
  onApplyTemplate,
  language = 'ar'
}) => {
  const isAr = language === 'ar';
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [previewTemplate, setPreviewTemplate] = useState<ScenarioTemplate | null>(null);

  const categories = [
    { id: 'all', labelAr: 'الكل', labelFr: 'Tous' },
    { id: 'children', labelAr: '👶 قصص أطفال', labelFr: 'Contes enfants' },
    { id: 'documentary', labelAr: '🏛️ وثائقي', labelFr: 'Documentaire' },
    { id: 'religious', labelAr: '🌙 بودكاست ديني', labelFr: 'Religieux & Spirituel' },
    { id: 'drama', labelAr: '🎭 رواية وتشويق', labelFr: 'Roman & Drame' },
    { id: 'commercial', labelAr: '📢 إعلان تجاري', labelFr: 'Publicité' },
    { id: 'meditation', labelAr: '🧘 تأمل واسترخاء', labelFr: 'Méditation' },
  ];

  const filteredTemplates = SCENARIO_TEMPLATES.filter(tpl => {
    const matchCat = selectedCategory === 'all' || tpl.category === selectedCategory;
    const matchSearch = !searchQuery.trim() || 
      tpl.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tpl.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tpl.keywords.some(k => k.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchCat && matchSearch;
  });

  const handleApply = (tpl: ScenarioTemplate) => {
    onApplyTemplate(tpl);
    confetti({ particleCount: 45, spread: 60, origin: { y: 0.6 } });
  };

  return (
    <div className="space-y-4">
      {/* Category Pills & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-white/10">
          {categories.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                selectedCategory === cat.id
                  ? 'bg-amber-400 text-black shadow-sm font-extrabold'
                  : 'bg-white/5 hover:bg-white/10 text-neutral-300 border border-white/10'
              }`}
            >
              {isAr ? cat.labelAr : cat.labelFr}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={isAr ? 'بحث في قوالب السيناريو...' : 'Rechercher un modèle...'}
          className="px-3.5 py-1.5 rounded-xl bg-black/60 border border-white/10 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400/50 w-full sm:w-56"
        />
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredTemplates.map(tpl => (
          <div
            key={tpl.id}
            className="rounded-2xl border border-white/10 bg-neutral-900/80 hover:border-amber-500/40 p-4 space-y-3 transition-all flex flex-col justify-between group hover:shadow-xl hover:shadow-amber-500/5"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-extrabold">
                  {tpl.badge}
                </span>
                <span className="text-[10px] text-neutral-400 font-mono">
                  {tpl.recommendedVoiceName.split(' ')[0]}
                </span>
              </div>

              <h4 className="text-sm font-extrabold text-white group-hover:text-amber-300 transition-colors leading-snug">
                {tpl.title}
              </h4>

              <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed">
                {tpl.summary}
              </p>

              {/* Specs Pills */}
              <div className="flex flex-wrap gap-1.5 pt-1 text-[10px]">
                <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-neutral-300 font-mono">
                  🎭 {tpl.voiceControls.emotion}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-neutral-300 font-mono">
                  ⏱️ {tpl.voiceControls.speed}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-neutral-300 font-mono">
                  🎙️ {tpl.recommendedVoiceType}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPreviewTemplate(tpl)}
                className="text-xs text-neutral-400 hover:text-white transition-colors underline-offset-2 hover:underline"
              >
                {isAr ? 'معاينة النص' : 'Aperçu'}
              </button>

              <button
                type="button"
                onClick={() => handleApply(tpl)}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs shadow-md shadow-amber-500/20 transition-all flex items-center gap-1.5 active:scale-95"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isAr ? 'تعبئة في المحرر' : 'Appliquer au script'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Script Preview Modal */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-xl bg-neutral-900 border border-amber-500/30 rounded-3xl p-6 space-y-4 shadow-2xl relative max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-amber-400 font-mono">{previewTemplate.categoryLabel}</span>
                <h3 className="text-base font-extrabold text-white">{previewTemplate.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-3">
              <p className="text-xs text-neutral-400 leading-relaxed">
                {previewTemplate.summary}
              </p>

              <div className="p-4 rounded-2xl bg-black/60 border border-white/10 font-sans text-xs text-neutral-200 whitespace-pre-wrap leading-relaxed">
                {previewTemplate.scriptText}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs bg-white/5 p-3 rounded-xl border border-white/5">
                <div>
                  <span className="text-neutral-400 block text-[10px]">المؤدي الموصى به:</span>
                  <strong className="text-white">{previewTemplate.recommendedVoiceName}</strong>
                </div>
                <div>
                  <span className="text-neutral-400 block text-[10px]">بيئة الصدى المقترحة:</span>
                  <strong className="text-amber-400">{previewTemplate.reverbPresetId}</strong>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                className="px-4 py-2 rounded-xl bg-white/5 text-neutral-300 text-xs font-bold hover:bg-white/10"
              >
                {isAr ? 'إغلاق' : 'Fermer'}
              </button>
              <button
                type="button"
                onClick={() => {
                  handleApply(previewTemplate);
                  setPreviewTemplate(null);
                }}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-extrabold shadow-md flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isAr ? 'تعبئة القالب في المحرر فوراً' : 'Appliquer maintenant'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
