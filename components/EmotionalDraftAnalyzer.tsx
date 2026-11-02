import React, { useState, useMemo } from 'react';
import { EmotionalCategory, EmotionalKeyword, ParagraphToneSuggestion, VoiceControls } from '../types';
import { 
  Sparkles, Flame, Heart, AlertCircle, Bookmark, Check, 
  Copy, Wand2, Shield, Eye, HelpCircle, ArrowRight, 
  RotateCcw, Sliders, ChevronDown, ChevronUp, Tag
} from 'lucide-react';

interface EmotionalDraftAnalyzerProps {
  draftText: string;
  onApplyParagraphDirective: (paragraphIndex: number, tag: string) => void;
  onApplyAllDirectivesToScript: (newScript: string) => void;
  onApplyVoiceControls?: (controls: Partial<VoiceControls>) => void;
  language?: 'ar' | 'fr';
}

// Semantic Dictionary mapping emotional categories to expressive lexicon & directives
const EMOTIONAL_LEXICON: Record<EmotionalCategory, {
  keywords: string[];
  color: string;
  badgeBg: string;
  descriptionAr: string;
  descriptionFr: string;
  defaultControls: { emotion: string; speed: string; pitch: string; temp: string; drama: string };
  tagPrefix: string;
}> = {
  'تعظيم': {
    keywords: [
      'الله', 'جل جلاله', 'سبحانه', 'الرسول', 'النبي', 'عظيم', 'مقدس', 'شرف', 'مجد', 'وقار', 'جليل',
      'القرآن', 'السماء', 'ملحمة', 'خالد', 'صلى الله عليه وسلم', 'كريم', 'إيمان', 'فخر', 'سيادة', 'عزة'
    ],
    color: 'text-amber-300',
    badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    descriptionAr: 'وقار وإجلال، نبرة جهورية فخمة ورصينة مع تمهل بالأداء',
    descriptionFr: 'Solennité, respect et majesté avec élocution posée',
    defaultControls: { emotion: 'قوي', speed: 'بطيئة', pitch: 'منخفضة', temp: 'دافئ', drama: 'مؤثر' },
    tagPrefix: '[نبرة تعظيم ووقار...]'
  },
  'رفق': {
    keywords: [
      'رحمة', 'حنان', 'عطف', 'أم', 'طفل', 'وديع', 'لطيف', 'سلام', 'طمأنينة', 'حب', 'مسامحة', 
      'دمعة', 'حنون', 'رجاء', 'قلب', 'دفء', 'مؤنس', 'أنين', 'بلسم', 'برفق', 'عناق'
    ],
    color: 'text-emerald-300',
    badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    descriptionAr: 'عاطفة حانية دافئة، صوت مخملي ناعم يشبه همس النصح والأمومة',
    descriptionFr: 'Bienveillance, tendresse et compassion apaisante',
    defaultControls: { emotion: 'هادئ', speed: 'متوسطة', pitch: 'متوسطة', temp: 'دافئ', drama: 'مؤثر' },
    tagPrefix: '[نبرة رفق وعاطفة دافئة]'
  },
  'استنكار': {
    keywords: [
      'كيف', 'لماذا', 'أهكذا', 'ويل', 'عجب', 'مستحيل', 'باطل', 'ظلم', 'فضيحة', 'خيانة', 
      'تزوير', 'أزمة', 'خطر', 'جريمة', 'عار', 'فساد', 'خداع', 'استنكار', 'مكيدة', 'ضياع'
    ],
    color: 'text-rose-400',
    badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    descriptionAr: 'نبرة استنكارية مشدودة، تساؤل متفجر بحرارة ومساءلة حادة',
    descriptionFr: 'Indignation vive, interrogation révoltée et tranchante',
    defaultControls: { emotion: 'شديد', speed: 'سريعة', pitch: 'عالية', temp: 'حاد', drama: 'قوي' },
    tagPrefix: '[نبرة استنكار وتعجب؟!]'
  },
  'حماسة': {
    keywords: [
      'انطلق', 'هيا', 'فوز', 'نصر', 'عاجل', 'تقدم', 'ثورة', 'شجاعة', 'بطل', 'عزم', 
      'إصرار', 'قوة', 'تحدي', 'مستقبل', 'طاقة', 'تألق', 'انتصار', 'حماس', 'نهضة', 'مجداً'
    ],
    color: 'text-orange-400',
    badgeBg: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    descriptionAr: 'طاقة صوتية متصاعدة، إيقاع سريع ونبرة حماسية ملهمة',
    descriptionFr: 'Énergie vibrante, débit rapide et exaltation conquérante',
    defaultControls: { emotion: 'حماسي', speed: 'سريعة', pitch: 'متوسطة', temp: 'حار', drama: 'قوي' },
    tagPrefix: '[حماسي متصاعد↑]'
  },
  'تهكم': {
    keywords: [
      'عفواً', 'بالون', 'سريالي', 'مسرحية', 'كعكة', 'بوشعيب', 'يا للعجب', 'حقاً', 'تيك آواي', 
      'دليفري', 'بهلوان', 'نفاخة', 'زعموا', 'سخرية', 'ضحك', 'وهم', 'مسطرة', 'فذلكة'
    ],
    color: 'text-yellow-300',
    badgeBg: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40',
    descriptionAr: 'نبرة ساخرة لاذعة مع ابتسامة صوتية غير مصدقة',
    descriptionFr: 'Ironie piquante, sourire vocal moqueur et sarcastique',
    defaultControls: { emotion: 'ساخر', speed: 'متوسطة', pitch: 'عالية', temp: 'حاد', drama: 'متوسط' },
    tagPrefix: '[نبرة تهكم وسخرية~]'
  },
  'رهبة': {
    keywords: [
      'موت', 'هلاك', 'حساب', 'جحيم', 'فناء', 'خوف', 'رعب', 'زلزال', 'ظلام', 'خطر', 
      'نهاية', 'رهبة', 'وحشة', 'صاعقة', 'عذاب', 'صرخة', 'هاوية', 'فزع'
    ],
    color: 'text-purple-300',
    badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    descriptionAr: 'صوت ثقيل متوجس بوقفات صامتة ممتدة تزيد الرهبة والترقب',
    descriptionFr: 'Frisson dramatique, gravité sombre et silences suspendus',
    defaultControls: { emotion: 'درامي', speed: 'بطيئة', pitch: 'منخفضة', temp: 'محايد', drama: 'قوي' },
    tagPrefix: '[نبرة رهبة وترقب مشحون...]'
  },
  'تأمل': {
    keywords: [
      'تأمل', 'كون', 'نجوم', 'سر', 'حكمة', 'صمت', 'ليل', 'فضاء', 'فكرة', 'تفكير', 
      'بحر', 'أفق', 'سكون', 'هدوء', 'همس', 'روح', 'عمق', 'نقاء'
    ],
    color: 'text-cyan-300',
    badgeBg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    descriptionAr: 'إلقاء هادئ تأملي بمدود صوتية ناعمة وسكتات مريحة للأذن',
    descriptionFr: 'Contemplation sereine, respiration posée et timbre feutré',
    defaultControls: { emotion: 'هادئ', speed: 'بطيئة', pitch: 'متوسطة', temp: 'متوازن', drama: 'خفيف' },
    tagPrefix: '[نبرة تأملية متأنية...]'
  },
  'حكمة': {
    keywords: [
      'قال الحكيم', 'تجربة', 'علم', 'دروس', 'عبرة', 'زمان', 'شيب', 'أخلاق', 'نصيحة', 
      'أمانة', 'صدق', 'حقيقة', 'صبر', 'معرفة', 'سيرة', 'أثر'
    ],
    color: 'text-blue-300',
    badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
    descriptionAr: 'رصانة وهدوء شيخي موثوق، يعطي كل كلمة وزنها الدلالي',
    descriptionFr: 'Sagesse d\'ancien, autorité naturelle et clarté didactique',
    defaultControls: { emotion: 'هادئ', speed: 'متوسطة', pitch: 'منخفضة', temp: 'دافئ', drama: 'متوسط' },
    tagPrefix: '[نبرة حكيمة رصينة]'
  }
};

export const EmotionalDraftAnalyzer: React.FC<EmotionalDraftAnalyzerProps> = ({
  draftText,
  onApplyParagraphDirective,
  onApplyAllDirectivesToScript,
  onApplyVoiceControls,
  language = 'ar'
}) => {
  const isAr = language === 'ar';
  const [selectedParagraph, setSelectedParagraph] = useState<number | null>(null);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [copiedStatus, setCopiedStatus] = useState<string | null>(null);

  // Analyze text paragraphs and extract emotional keywords
  const analysisResult = useMemo(() => {
    if (!draftText || !draftText.trim()) {
      return {
        paragraphs: [] as ParagraphToneSuggestion[],
        topKeywords: [] as EmotionalKeyword[],
        categoryCounts: {} as Record<EmotionalCategory, number>,
        totalAnalyzedWords: 0
      };
    }

    const cleanDraft = draftText.trim();
    const rawParagraphs = cleanDraft.split(/\n+/).map(p => p.trim()).filter(Boolean);
    const wordsList = cleanDraft.split(/\s+/).filter(Boolean);
    const totalWords = wordsList.length;

    // Track all detected keywords across entire text
    const keywordStats: Record<string, { category: EmotionalCategory; count: number }> = {};
    const categoryTallies: Record<EmotionalCategory, number> = {
      'تعظيم': 0, 'رفق': 0, 'استنكار': 0, 'حماسة': 0, 
      'تهكم': 0, 'رهبة': 0, 'تأمل': 0, 'حكمة': 0
    };

    const paragraphs: ParagraphToneSuggestion[] = rawParagraphs.map((para, pIndex) => {
      const paraLower = para.toLowerCase();
      const paraWords = para.split(/\s+/).filter(Boolean);

      // Score this paragraph against all categories
      const categoryScores: Record<EmotionalCategory, number> = {
        'تعظيم': 0, 'رفق': 0, 'استنكار': 0, 'حماسة': 0, 
        'تهكم': 0, 'رهبة': 0, 'تأمل': 0, 'حكمة': 0
      };

      const foundInParagraph: EmotionalKeyword[] = [];

      (Object.keys(EMOTIONAL_LEXICON) as EmotionalCategory[]).forEach(cat => {
        const entry = EMOTIONAL_LEXICON[cat];
        entry.keywords.forEach(kw => {
          // Check for exact word or substring match
          const kwRegex = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
          const matches = paraLower.match(kwRegex);
          if (matches && matches.length > 0) {
            const count = matches.length;
            categoryScores[cat] += count * 2;
            categoryTallies[cat] += count;

            const statKey = `${cat}::${kw}`;
            if (!keywordStats[statKey]) {
              keywordStats[statKey] = { category: cat, count: 0 };
            }
            keywordStats[statKey].count += count;

            foundInParagraph.push({
              word: kw,
              category: cat,
              count,
              weight: Math.min(count * 2, 10),
              color: entry.color,
              directiveTip: entry.descriptionAr
            });
          }
        });
      });

      // Special syntactic heuristics (exclamations, questions, ellipsis)
      if (para.includes('؟!') || para.includes('!؟')) {
        categoryScores['استنكار'] += 4;
      }
      if (para.includes('...') || para.includes('…')) {
        categoryScores['تأمل'] += 2;
        categoryScores['رهبة'] += 2;
      }
      if (para.includes('!')) {
        categoryScores['حماسة'] += 2;
      }

      // Sort categories to find dominant tone
      const sortedCategories = (Object.keys(categoryScores) as EmotionalCategory[])
        .sort((a, b) => categoryScores[b] - categoryScores[a]);

      let dominantTone: EmotionalCategory = sortedCategories[0];
      // If no score, default based on punctuation or calm narrative
      if (categoryScores[dominantTone] === 0) {
        dominantTone = para.length > 120 ? 'حكمة' : 'تأمل';
      }

      const secondaryTone = categoryScores[sortedCategories[1]] > 0 ? sortedCategories[1] : undefined;
      const config = EMOTIONAL_LEXICON[dominantTone];

      let reasoning = isAr 
        ? `تحتوي الفقرة على دلالات ${dominantTone} بنسبة واضحة؛ يُقترح ضبط الإلقاء على ${config.defaultControls.emotion} بسرعة ${config.defaultControls.speed}.`
        : `Tonalité dominante : ${dominantTone}. Recommandation : tempo ${config.defaultControls.speed} et ton ${config.defaultControls.emotion}.`;

      return {
        paragraphIndex: pIndex,
        text: para,
        dominantTone,
        secondaryTone,
        detectedKeywords: foundInParagraph,
        suggestedControls: config.defaultControls,
        reasoning,
        appliedTag: `${config.tagPrefix} `
      };
    });

    // Top Keywords List
    const topKeywords: EmotionalKeyword[] = Object.entries(keywordStats)
      .map(([statKey, data]) => ({
        word: statKey.split('::').slice(1).join('::'),
        category: data.category,
        count: data.count,
        weight: Math.min(data.count * 2, 10),
        color: EMOTIONAL_LEXICON[data.category].color,
        directiveTip: EMOTIONAL_LEXICON[data.category].descriptionAr
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);

    return {
      paragraphs,
      topKeywords,
      categoryCounts: categoryTallies,
      totalAnalyzedWords: totalWords
    };
  }, [draftText, isAr]);

  // Apply all detected emotional tones to the master performance script
  const handleApplyAllDirectives = () => {
    if (analysisResult.paragraphs.length === 0) return;

    const enrichedScript = analysisResult.paragraphs.map(p => {
      return `${p.appliedTag}\n${p.text}`;
    }).join('\n\n');

    onApplyAllDirectivesToScript(enrichedScript);
    setCopiedStatus(isAr ? 'تم دمج توجيهات النبرات لكل الفقرات بنجاح!' : 'Toutes les directives ont été appliquées !');
    setTimeout(() => setCopiedStatus(null), 3000);
  };

  const handleApplySingleParagraph = (para: ParagraphToneSuggestion) => {
    onApplyParagraphDirective(para.paragraphIndex, para.appliedTag);
    setCopiedStatus(isAr ? `تم تطبيق توجيه (${para.dominantTone}) للفقرة ${para.paragraphIndex + 1}` : `Directive appliquée !`);
    setTimeout(() => setCopiedStatus(null), 2500);
  };

  return (
    <section className="glass-3d rounded-[28px] border border-amber-500/30 bg-gradient-to-br from-neutral-900/90 via-black/85 to-neutral-900/90 shadow-2xl p-5 md:p-6 space-y-6">
      {/* Toast Feedback */}
      {copiedStatus && (
        <div className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold text-center flex items-center justify-center gap-2 animate-in fade-in duration-200">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{copiedStatus}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-black font-extrabold shadow-md shadow-amber-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <span>{isAr ? 'محلل الدلالات العاطفية ونبرات الفقرات' : 'Analyseur Sémantique & Tonalités'}</span>
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
                {analysisResult.paragraphs.length} {isAr ? 'فقرة' : 'paragraphes'}
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              {isAr 
                ? 'استخراج تلقائي لأقوى الكلمات العاطفية واقتراح نبرة إخراجية مخصصة لكل فقرة (تعظيم، رفق، استنكار، حماسة).' 
                : 'Extraction sémantique des mots clés émotionnels et recommandation de ton par paragraphe.'}
            </p>
          </div>
        </div>

        {/* Global Batch Action Button */}
        {analysisResult.paragraphs.length > 0 && (
          <button
            type="button"
            onClick={handleApplyAllDirectives}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-extrabold text-xs shadow-md shadow-amber-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-2 self-start sm:self-auto shrink-0"
            title={isAr ? 'دمج علامات النبرة المقترحة في المخطوطة لكافة الفقرات' : 'Appliquer toutes les directives au script'}
          >
            <Wand2 className="w-4 h-4" />
            <span>{isAr ? 'تطبيق توجيهات النبرات على المخطوطة' : 'Injecter les Niveaux Vocaux'}</span>
          </button>
        )}
      </div>

      {analysisResult.paragraphs.length === 0 ? (
        <div className="p-8 text-center rounded-2xl bg-white/5 border border-dashed border-white/10 text-neutral-400 text-xs space-y-2">
          <Heart className="w-8 h-8 text-amber-400/50 mx-auto" />
          <p>{isAr ? 'أدخل نصاً في المسودة الأصلية لبدء الفحص الدلالي واستخراج الكلمات المؤثرة عاطفياً.' : 'Saisissez du texte pour analyser les sentiments et tonalités.'}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* SECTION 1: TOP INFLUENTIAL EMOTIONAL KEYWORDS CLOUD */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-300">
              <span className="flex items-center gap-1.5 text-amber-400">
                <Flame className="w-4 h-4" />
                <span>{isAr ? 'الكلمات المفتاحية الأكثر تأثيراً عاطفياً في النص:' : 'Mots Clés à Fort Impact Émotionnel :'}</span>
              </span>
              <span className="text-[11px] text-neutral-400 font-mono">
                {analysisResult.topKeywords.length} {isAr ? 'كلمة مؤثرة' : 'mots trouvés'}
              </span>
            </div>

            {analysisResult.topKeywords.length === 0 ? (
              <p className="text-xs text-neutral-500 italic p-3 bg-white/5 rounded-xl">
                {isAr ? 'النص محايد أو إخباري عام؛ لم يتم رصد كلمات ذات شحنة عاطفية عالية.' : 'Texte neutre ou informatif.'}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 p-3.5 rounded-2xl bg-black/40 border border-white/5">
                {analysisResult.topKeywords.map((kw, i) => {
                  const entry = EMOTIONAL_LEXICON[kw.category];
                  return (
                    <div
                      key={i}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all hover:scale-105 ${entry.badgeBg}`}
                      title={`${kw.category}: ${entry.descriptionAr}`}
                    >
                      <span>{kw.word}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-black/30 font-mono">
                        {kw.category} ({kw.count}×)
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* SECTION 2: PARAGRAPH-BY-PARAGRAPH TONE RECOMMENDATIONS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-300">
              <span className="flex items-center gap-1.5 text-amber-400">
                <Bookmark className="w-4 h-4" />
                <span>{isAr ? 'اقتراحات نبرة الأداء لكل فقرة بناءً على دلالاتها:' : 'Suggestions de Tonalité par Paragraphe :'}</span>
              </span>
            </div>

            <div className="space-y-3 max-h-[460px] overflow-y-auto p-1 scrollbar-thin scrollbar-thumb-white/20">
              {analysisResult.paragraphs.map((para) => {
                const toneEntry = EMOTIONAL_LEXICON[para.dominantTone];
                const isSelected = selectedParagraph === para.paragraphIndex;

                return (
                  <div
                    key={para.paragraphIndex}
                    onClick={() => setSelectedParagraph(para.paragraphIndex)}
                    className={`rounded-2xl border transition-all p-4 space-y-3 cursor-pointer ${
                      isSelected 
                        ? 'bg-neutral-900 border-amber-400 shadow-xl ring-1 ring-amber-400/40' 
                        : 'bg-neutral-900/60 hover:bg-neutral-900 border-white/5 hover:border-white/15'
                    }`}
                  >
                    {/* Paragraph Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-white/10 text-amber-400 flex items-center justify-center font-bold text-xs font-mono">
                          {para.paragraphIndex + 1}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${toneEntry.badgeBg}`}>
                          نبرة: {para.dominantTone}
                        </span>
                        {para.secondaryTone && (
                          <span className="text-[10px] text-neutral-400">
                            + {para.secondaryTone}
                          </span>
                        )}
                      </div>

                      {/* Action: Apply Tag to this paragraph */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplySingleParagraph(para);
                        }}
                        className="px-3 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 text-xs font-bold border border-amber-500/30 hover:border-amber-400 flex items-center gap-1.5 transition-all"
                        title={isAr ? 'إدراج علامة النبرة الإخراجية لهذه الفقرة' : 'Appliquer la directive'}
                      >
                        <Tag className="w-3 h-3 text-amber-400" />
                        <span>{isAr ? 'تطبيق علامة النبرة' : 'Injecter balise'}</span>
                      </button>
                    </div>

                    {/* Paragraph Excerpt Text */}
                    <p className="text-xs text-neutral-300 leading-relaxed font-sans line-clamp-3 bg-black/30 p-2.5 rounded-xl border border-white/5">
                      {para.text}
                    </p>

                    {/* Directorial Recommendation Summary */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-neutral-400 pt-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-amber-400 font-bold">{isAr ? 'الإعداد المقترح:' : 'Réglage :'}</span>
                        <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-neutral-200">
                          سرعة: <strong>{para.suggestedControls.speed}</strong>
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-neutral-200">
                          انفعال: <strong>{para.suggestedControls.emotion}</strong>
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-neutral-200">
                          طبقة: <strong>{para.suggestedControls.pitch}</strong>
                        </span>
                      </div>

                      {onApplyVoiceControls && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onApplyVoiceControls(para.suggestedControls);
                            setCopiedStatus(isAr ? 'تم ضبط طاولة الصوت لمعايير هذه الفقرة!' : 'Table de mixage réglée !');
                            setTimeout(() => setCopiedStatus(null), 2500);
                          }}
                          className="text-[10px] text-amber-400 hover:underline flex items-center gap-1 self-end sm:self-auto font-bold"
                        >
                          <Sliders className="w-3 h-3" />
                          <span>{isAr ? 'معايرة طاولة الصوت لهذه الفقرة' : 'Calibrer le mixage'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
