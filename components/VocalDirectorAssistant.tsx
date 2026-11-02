import React, { useState, useMemo } from 'react';
import { 
  Sparkles, Wand2, VolumeX, Volume2, Mic, AlertCircle, 
  ChevronRight, ArrowRight, Check, Tag, Zap, Heart, Flame,
  HelpCircle, Eye, RefreshCw
} from 'lucide-react';

export interface DirectiveSuggestion {
  id: string;
  tag: string;
  labelAr: string;
  labelFr: string;
  category: 'whisper' | 'shout' | 'slowdown' | 'emphasis' | 'satire' | 'pause' | 'breath';
  color: string;
  badgeBg: string;
  reasonAr: string;
  reasonFr: string;
  recommendedPosition: 'start' | 'before_word' | 'end';
  confidence: number; // 0 - 100
}

interface VocalDirectorAssistantProps {
  currentText: string;
  onApplyDirective: (directiveTag: string, targetParagraphIndex: number) => void;
  onApplyAllDirectives?: (updatedText: string) => void;
  language?: 'ar' | 'fr';
}

// Rule-based and context-sensitive pattern matching for Arabic and French vocal delivery
export const VocalDirectorAssistant: React.FC<VocalDirectorAssistantProps> = ({
  currentText,
  onApplyDirective,
  onApplyAllDirectives,
  language = 'ar'
}) => {
  const isAr = language === 'ar';
  const [selectedParagraphIndex, setSelectedParagraphIndex] = useState<number>(0);
  const [appliedFeedback, setAppliedFeedback] = useState<string | null>(null);

  // Split text into paragraphs
  const paragraphs = useMemo(() => {
    if (!currentText || !currentText.trim()) return [];
    return currentText
      .split(/\n+/)
      .map(p => p.trim())
      .filter(p => p.length > 0 && !p.startsWith('---'));
  }, [currentText]);

  // Contextual Analysis Engine for Paragraphs
  const paragraphAnalyses = useMemo(() => {
    return paragraphs.map((para, pIdx) => {
      const lowerPara = para.toLowerCase();
      const suggestions: DirectiveSuggestion[] = [];

      // 1. [همس] / [Chuchotement] detection
      // Arabic: سر، في أذنه، بهمس، خفية، ليلاً، لا أحد يسمع، حذار، بصوت واهن، رجاء، دموع
      // French: secret, chuchoter, tout bas, à voix basse, nuit, silence, confidence, intime
      if (
        /سر|أذنه|بهمس|خفية|ليلاً|لا أحد يسمع|بصوت خافت|بصوت واهن|حذار بصوت منخفض|رجاء دافئ/i.test(para) ||
        /chuchot|à voix basse|secret|tout bas|confidence|silencieusement|discrètement|souffle/i.test(lowerPara)
      ) {
        suggestions.push({
          id: `whisper_${pIdx}`,
          tag: '[همس] ',
          labelAr: '[همس]',
          labelFr: '[Chuchotement]',
          category: 'whisper',
          color: 'text-cyan-300',
          badgeBg: 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300',
          reasonAr: 'رُصدت دلالات على الأسرار أو الأجواء الحميمية والهدوء المكتوم؛ يُقترح إلقاء الفقرة بهمس دافئ.',
          reasonFr: 'Atmosphère intimiste ou secrète détectée. Suggestion d\'un chuchotement feutré.',
          recommendedPosition: 'start',
          confidence: 95
        });
      }

      // 2. [صراخ] / [نبرة صاخبة / حماسة عالية] / [Cri / Éclat] detection
      // Arabic: انتبهوا، عاجل، ويلكم، صرخة، النجدة، حريق، أوقفوه، ثورة، تقدموا، كفى!، فضيحة!
      // French: attention, cri, hurler, au secours, scandale, halte, révolte, stop, alerte!
      if (
        /انتبهوا|عاجل|ويلكم|صرخ|النصر|النجدة|أوقفوه|ثورة|تقدموا|كفى\!|فضيحة\!|كارثة|استيقظوا/i.test(para) ||
        para.includes('!!!') ||
        /attention\!|au secours|hurler|cri|scandale\!|alerte\!|halte\!|victoire\!/i.test(lowerPara)
      ) {
        suggestions.push({
          id: `shout_${pIdx}`,
          tag: '[صراخ ونبرة عالية!] ',
          labelAr: '[صراخ]',
          labelFr: '[Cri / Éclat]',
          category: 'shout',
          color: 'text-rose-400',
          badgeBg: 'bg-rose-500/15 border-rose-500/40 text-rose-300',
          reasonAr: 'اكتشاف شحنة غضب عارمة أو نداء استغاثة حاد وعلامات تعجب متتالية؛ يُقترح رفع الصوت بنبرة صاخبة.',
          reasonFr: 'Pic d\'intensité, urgence ou cri détecté. Suggestion d\'une projection vocale puissante.',
          recommendedPosition: 'start',
          confidence: 90
        });
      }

      // 3. [تباطؤ] / [Ralentissement / Débit ralenti] detection
      // Arabic: تأمل، مرت السنون، شيئاً فشيئاً، على مهل، الموت، الفناء، الحكمة، الصبر، رويداً
      // French: doucement, peu à peu, méditation, sagesse, lentement, au fil des années, silence
      if (
        /تأمل|مرت السنون|شيئاً فشيئاً|على مهل|الموت|الفناء|الحكمة|صبر|رويداً|سكون|صمت طويل/i.test(para) ||
        para.includes('...') || para.includes('…') ||
        /lentement|au fil des ans|peu à peu|méditation|doucement|sagesse|profondeur/i.test(lowerPara)
      ) {
        suggestions.push({
          id: `slowdown_${pIdx}`,
          tag: '[تباطؤ...] ',
          labelAr: '[تباطؤ]',
          labelFr: '[Ralentissement]',
          category: 'slowdown',
          color: 'text-blue-300',
          badgeBg: 'bg-blue-500/15 border-blue-500/40 text-blue-300',
          reasonAr: 'وجود معانٍ تأملية، عبارات حكمة أو علامات استرسال (...)؛ يُقترح إبطاء وتيرة النطق لإبراز العمق.',
          reasonFr: 'Passage contemplatif ou réflexif. Suggestion d\'un tempo ralenti et posé.',
          recommendedPosition: 'start',
          confidence: 88
        });
      }

      // 4. [نبرة ساخرة] / [Ton sarcastique] detection
      // Arabic: عفواً، بالون، نفاخة، دليفري، كعكة، مسرحية، عجيب، زعموا، بهلوان
      // French: quelle surprise, comédie, illusion, ballon, gâteau, ridicule, ironie
      if (
        /عفواً|بالون|نفاخة|دليفري|تيك آواي|كعكة|مسرحية|بهلوان|زعموا|سريالي/i.test(para) ||
        /ironie|comédie|illusion|ridicule|farce|quelle surprise/i.test(lowerPara)
      ) {
        suggestions.push({
          id: `satire_${pIdx}`,
          tag: '[نبرة ساخرة~] ',
          labelAr: '[نبرة ساخرة]',
          labelFr: '[Ironie / Sarcastique]',
          category: 'satire',
          color: 'text-yellow-300',
          badgeBg: 'bg-yellow-500/15 border-yellow-500/40 text-yellow-300',
          reasonAr: 'اكتشاف مفردات تهكمية ونقدية لاذعة؛ يُقترح إلقاء العبارة مع ابتسامة صوتية غير مصدقة.',
          reasonFr: 'Contexte satirique ou humoristique. Suggestion d\'une intonation piquante et ironique.',
          recommendedPosition: 'start',
          confidence: 92
        });
      }

      // 5. [استنكار وتعجب؟!] / [Indignation] detection
      if (para.includes('؟!') || para.includes('!؟') || /كيف يعقل|أهكذا|أيعقل|لماذا دائماً/i.test(para) || /comment est-ce possible|vraiment\?!/i.test(lowerPara)) {
        suggestions.push({
          id: `indignation_${pIdx}`,
          tag: '[استنكار وتعجب؟!] ',
          labelAr: '[استنكار]',
          labelFr: '[Indignation]',
          category: 'emphasis',
          color: 'text-orange-400',
          badgeBg: 'bg-orange-500/15 border-orange-500/40 text-orange-300',
          reasonAr: 'استفهام استنكاري مباشر ومساءلة حادة؛ يُقترح رفع طبقة الصوت في ختام الجملة لإبراز الذهول.',
          reasonFr: 'Interrogation indignée ou révolte. Recommandation d\'une intonation montante.',
          recommendedPosition: 'start',
          confidence: 94
        });
      }

      // 6. [وقفة صمت درامية] / [Silence dramatique]
      if (para.length > 100 && (para.includes(':') || para.includes('؛') || para.includes(';'))) {
        suggestions.push({
          id: `pause_${pIdx}`,
          tag: ' [وقفة درامية...] ',
          labelAr: '[وقفة درامية]',
          labelFr: '[Pause dramatique]',
          category: 'pause',
          color: 'text-purple-300',
          badgeBg: 'bg-purple-500/15 border-purple-500/40 text-purple-300',
          reasonAr: 'الفقرة تحتوي على جملة حوارية أو فاصلة منقوطة تستوجب سكتة صوتية مشحونة بالترقب.',
          reasonFr: 'Structure syntaxique exigeant une respiration avant le dénouement.',
          recommendedPosition: 'before_word',
          confidence: 80
        });
      }

      // Default fallback if no specific rule triggered
      if (suggestions.length === 0) {
        suggestions.push({
          id: `neutral_${pIdx}`,
          tag: '[سرد هادئ ومتزن] ',
          labelAr: '[سرد متزن]',
          labelFr: '[Récit posé]',
          category: 'slowdown',
          color: 'text-neutral-300',
          badgeBg: 'bg-white/10 border-white/20 text-neutral-300',
          reasonAr: 'نص إخباري أو سردي عام؛ يُنصح بإيقاع إذاعي مستقر ومخارج حروف واضحة.',
          reasonFr: 'Diction fluide et équilibrée.',
          recommendedPosition: 'start',
          confidence: 70
        });
      }

      return {
        paragraphIndex: pIdx,
        text: para,
        suggestions
      };
    });
  }, [paragraphs]);

  const activeAnalysis = paragraphAnalyses[selectedParagraphIndex] || paragraphAnalyses[0];

  const handleApplySingle = (suggestion: DirectiveSuggestion, pIndex: number) => {
    onApplyDirective(suggestion.tag, pIndex);
    setAppliedFeedback(isAr ? `تم إدراج ${suggestion.labelAr} في الفقرة ${pIndex + 1}` : `Directive ${suggestion.labelFr} insérée !`);
    setTimeout(() => setAppliedFeedback(null), 2500);
  };

  const handleApplyAllRecommended = () => {
    if (!onApplyAllDirectives || paragraphAnalyses.length === 0) return;

    // Apply primary top suggestion to each paragraph
    const updated = paragraphAnalyses.map(analysis => {
      const topSuggestion = analysis.suggestions[0];
      if (topSuggestion && !analysis.text.includes(topSuggestion.tag.trim())) {
        return `${topSuggestion.tag}${analysis.text}`;
      }
      return analysis.text;
    }).join('\n\n');

    onApplyAllDirectives(updated);
    setAppliedFeedback(isAr ? 'تم تطبيق علامات الأداء الذكية على كافة الفقرات بنجاح!' : 'Toutes les directives ont été injectées avec succès !');
    setTimeout(() => setAppliedFeedback(null), 3000);
  };

  if (paragraphs.length === 0) {
    return null;
  }

  return (
    <section className="glass-3d rounded-2xl border border-amber-500/25 bg-gradient-to-br from-neutral-900/90 via-black/85 to-neutral-900/90 p-4 sm:p-5 space-y-4 shadow-xl">
      {/* Toast Feedback */}
      {appliedFeedback && (
        <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold text-center flex items-center justify-center gap-2 animate-in fade-in duration-200">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{appliedFeedback}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-black flex items-center justify-center font-extrabold shadow-md shadow-amber-500/20">
            <Wand2 className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-1.5">
                <span>{isAr ? 'مساعد التوجيه الصوتي الذكي' : 'Assistant Vocal Prédictif'}</span>
              </h4>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
                {isAr ? 'سياق عربي / فرنسي' : 'FR / AR Contextuel'}
              </span>
            </div>
            <p className="text-[11px] text-neutral-400">
              {isAr 
                ? 'انقر على أي فقرة لعرض علامات الأداء المقترحة تلقائياً ([همس]، [صراخ]، [تباطؤ]، [نبرة ساخرة]) وإدراجها بضغطة زر.'
                : 'Cliquez sur un paragraphe pour découvrir et injecter les balises vocales recommandées selon le contexte.'}
            </p>
          </div>
        </div>

        {onApplyAllDirectives && (
          <button
            type="button"
            onClick={handleApplyAllRecommended}
            className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-black text-xs font-extrabold transition-all shadow-md flex items-center gap-1.5 self-start sm:self-auto shrink-0 hover:scale-[1.02] active:scale-95"
            title={isAr ? 'تطبيق أفضل علامة أداء مقترحة لكل فقرة تلقائياً' : 'Appliquer toutes les directives suggérées'}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? 'تطبيق كافة التوجيهات الذكية' : 'Injecter Tout'}</span>
          </button>
        )}
      </div>

      {/* Paragraphs Selector Pills Strip */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-bold text-neutral-400 block px-1">
          {isAr ? 'اختر فقرة لتحليل سياقها واقتراح علامات الأداء المناسبة:' : 'Sélectionnez un paragraphe à analyser :'}
        </span>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-white/10">
          {paragraphAnalyses.map((p, idx) => {
            const isSelected = selectedParagraphIndex === idx;
            const topSuggestion = p.suggestions[0];

            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedParagraphIndex(idx)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border shrink-0 flex items-center gap-2 ${
                  isSelected
                    ? 'bg-amber-400 text-black border-amber-300 font-extrabold shadow-md scale-[1.02]'
                    : 'bg-white/5 hover:bg-white/10 text-neutral-300 border-white/10'
                }`}
              >
                <span>{isAr ? `الفقرة ${idx + 1}` : `Para ${idx + 1}`}</span>
                {topSuggestion && (
                  <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono ${
                    isSelected ? 'bg-black/20 text-black font-black' : 'bg-white/10 text-amber-300'
                  }`}>
                    {isAr ? topSuggestion.labelAr : topSuggestion.labelFr}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Paragraph Details & Contextual Suggestions */}
      {activeAnalysis && (
        <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3 animate-in fade-in duration-200">
          {/* Paragraph Excerpt Text */}
          <div className="p-3 rounded-xl bg-neutral-950/70 border border-white/5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-neutral-400 border-b border-white/5 pb-1">
              <span>{isAr ? `نص الفقرة ${selectedParagraphIndex + 1}:` : `Texte du Paragraphe ${selectedParagraphIndex + 1} :`}</span>
              <span className="font-mono text-amber-400 text-[10px]">
                {activeAnalysis.text.split(/\s+/).length} {isAr ? 'كلمة' : 'mots'}
              </span>
            </div>
            <p className="text-xs text-neutral-200 leading-relaxed font-sans line-clamp-2">
              {activeAnalysis.text}
            </p>
          </div>

          {/* Contextual Suggestions Grid */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" />
              <span>{isAr ? 'العلامات الإخراجية المقترحة لهذا السياق:' : 'Directives suggérées selon le contexte :'}</span>
            </span>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {activeAnalysis.suggestions.map((sug) => (
                <div
                  key={sug.id}
                  className="p-3 rounded-xl bg-neutral-900/80 border border-white/10 hover:border-amber-400/40 transition-all flex flex-col justify-between space-y-2 group shadow-sm"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-extrabold px-2 py-0.5 rounded-lg border ${sug.badgeBg}`}>
                        {isAr ? sug.labelAr : sug.labelFr}
                      </span>
                      <span className="text-[10px] text-neutral-500 font-mono">
                        {sug.confidence}% {isAr ? 'توافق' : 'conf.'}
                      </span>
                    </div>

                    <p className="text-[11px] text-neutral-300 leading-snug pt-1">
                      {isAr ? sug.reasonAr : sug.reasonFr}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleApplySingle(sug, selectedParagraphIndex)}
                    className="w-full py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-400 hover:text-black text-amber-300 text-xs font-bold border border-amber-500/20 hover:border-amber-400 transition-all flex items-center justify-center gap-1.5 shadow-sm"
                    title={isAr ? `إدراج ${sug.tag} في بداية هذه الفقرة` : 'Insérer la directive'}
                  >
                    <Tag className="w-3 h-3 text-amber-400 group-hover:text-black" />
                    <span>{isAr ? `إدراج ${sug.labelAr}` : `Injecter ${sug.labelFr}`}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
