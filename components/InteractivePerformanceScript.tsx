import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, MousePointerClick, MessageSquare, Volume2, 
  RotateCcw, Check, Tag, Zap, AlertCircle, HelpCircle, X,
  BookmarkPlus, Flame, Smile, Eye, Languages, Edit3, Plus,
  Image as ImageIcon, Film
} from 'lucide-react';

export interface PerformanceHintPreset {
  id: string;
  label: string;
  labelFr: string;
  tag: string;
  directiveText: string;
  directiveTextFr: string;
  color: string;
  bgBadge: string;
  iconName?: string;
  category: 'pause' | 'emphasis' | 'emotion' | 'pitch' | 'speed';
}

export const PERFORMANCE_HINTS: PerformanceHintPreset[] = [
  {
    id: 'pause_short',
    label: 'وقف قصير',
    labelFr: 'Pause courte',
    tag: '[وقف قصير...]',
    directiveText: 'وقفة قصيرة جداً (نصف ثانية) لتأمل المعنى',
    directiveTextFr: 'Très courte pause (0.5s) pour laisser respirer le mot',
    color: 'text-amber-300',
    bgBadge: 'bg-amber-500/20 border-amber-500/40 text-amber-300',
    category: 'pause'
  },
  {
    id: 'pause_dramatic',
    label: 'وقفة درامية',
    labelFr: 'Pause dramatique',
    tag: '[وقفة درامية...]',
    directiveText: 'وقفة درامية صامتة عميقة (ثانية كاملة) تزيد الترقب',
    directiveTextFr: 'Silence dramatique profond (1s) pour créer de la tension',
    color: 'text-purple-300',
    bgBadge: 'bg-purple-500/20 border-purple-500/40 text-purple-300',
    category: 'pause'
  },
  {
    id: 'emphasis',
    label: 'تشديد / نبرة قوية',
    labelFr: 'Insistance / Accent fort',
    tag: '[تشديد!] ',
    directiveText: 'تشديد وتوكيد صوتي قوي ونطق جهوري لهذه الكلمة/العبارة',
    directiveTextFr: 'Accent tonique fort et projection nette sur ce mot',
    color: 'text-red-400',
    bgBadge: 'bg-red-500/20 border-red-500/40 text-red-300',
    category: 'emphasis'
  },
  {
    id: 'satire',
    label: 'نبرة ساخرة / تهكم',
    labelFr: 'Ton ironique / Sarcastique',
    tag: '[نبرة ساخرة~] ',
    directiveText: 'نبرة استنكار ساخرة ومتهكمة مع ابتسامة صوتية غير مصدقة',
    directiveTextFr: 'Intonation sarcastique et piquante avec sourire vocal',
    color: 'text-yellow-300',
    bgBadge: 'bg-yellow-500/20 border-yellow-500/40 text-yellow-300',
    category: 'emotion'
  },
  {
    id: 'indignation',
    label: 'نبرة استنكار',
    labelFr: 'Ton indigné / Interrogatif',
    tag: '[نبرة استنكار؟!] ',
    directiveText: 'نبرة استنكار استقصائي جاد وعتاب مشحون بالدهشة',
    directiveTextFr: 'Incrédulité et indignation appuyée dans la voix',
    color: 'text-orange-400',
    bgBadge: 'bg-orange-500/20 border-orange-500/40 text-orange-300',
    category: 'emotion'
  },
  {
    id: 'whisper',
    label: 'همس',
    labelFr: 'Chuchotement',
    tag: '[همس] ',
    directiveText: 'أداء صوتي خافت ودافئ كهمس سرّي حميم',
    directiveTextFr: 'Voix feutrée et chaleureuse, confidence à voix basse',
    color: 'text-cyan-300',
    bgBadge: 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300',
    category: 'pitch'
  },
  {
    id: 'shout',
    label: 'صراخ / نبرة صاخبة',
    labelFr: 'Cri / Éclat',
    tag: '[صراخ] ',
    directiveText: 'صوت جهوري عالي النبرة مشحون بالقوة أو الاستغاثة أو الغضب',
    directiveTextFr: 'Projection vocale puissante, éclat de voix ou cri d\'alerte',
    color: 'text-rose-400',
    bgBadge: 'bg-rose-500/20 border-rose-500/40 text-rose-300',
    category: 'emphasis'
  },
  {
    id: 'slow',
    label: 'تباطؤ',
    labelFr: 'Ralentissement',
    tag: '[تباطؤ...] ',
    directiveText: 'إبطاء وتيرة النطق والتركيز على رصانة مخارج الحروف والوقفات التأملية',
    directiveTextFr: 'Élocution ralentie et articulation soignée pour solennité',
    color: 'text-blue-300',
    bgBadge: 'bg-blue-500/20 border-blue-500/40 text-blue-300',
    category: 'speed'
  },
  {
    id: 'enthusiastic',
    label: 'حماسي متصاعد',
    labelFr: 'Énergie montante / Joyeux',
    tag: '[حماسي متصاعد↑] ',
    directiveText: 'تصعيد نبري حماسي بطاقة عالية وسرعة مشجعة',
    directiveTextFr: 'Montée d\'énergie chaleureuse et cadence entraînante',
    color: 'text-emerald-400',
    bgBadge: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300',
    category: 'emotion'
  }
];

interface InteractivePerformanceScriptProps {
  value: string;
  onChange: (newValue: string) => void;
  language?: 'ar' | 'fr';
  onOpenPhoneticEditor?: (prefillWord?: string) => void;
  onGenerateParagraphVisualScene?: (paragraphText: string, paragraphIndex: number) => void;
}

export const InteractivePerformanceScript: React.FC<InteractivePerformanceScriptProps> = ({
  value,
  onChange,
  language = 'ar',
  onOpenPhoneticEditor,
  onGenerateParagraphVisualScene
}) => {
  const isAr = language === 'ar';
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [activeWordMenu, setActiveWordMenu] = useState<{
    word: string;
    index: number;
    tokenIndex: number;
  } | null>(null);

  const [inlinePhoneticInput, setInlinePhoneticInput] = useState<string>('');
  const [mode, setMode] = useState<'interactive' | 'raw'>('interactive');
  const [lastAppliedHint, setLastAppliedHint] = useState<string | null>(null);

  // Parse text into tokens: bracket directives, parentheses phonetic annotations, spaces, words
  const tokens = React.useMemo(() => {
    if (!value) return [];
    // Match: [tags] or (phonetic notes) or spaces or normal words
    const regex = /(\[[^\]]+\]|\([^)]+\)|\s+|[^\s\[\]\(\)]+)/g;
    const matches: string[] = [];
    let match;
    while ((match = regex.exec(value)) !== null) {
      matches.push(match[0]);
    }
    return matches;
  }, [value]);

  // Group tokens into structured paragraphs for directorial clarity
  const paragraphGroups = React.useMemo(() => {
    if (!tokens || tokens.length === 0) return [];
    const groups: Array<{ tokens: Array<{ token: string; idx: number }>; text: string }> = [];
    let currentTokens: Array<{ token: string; idx: number }> = [];

    tokens.forEach((token, idx) => {
      currentTokens.push({ token, idx });
      if (token.includes('\n')) {
        const pText = currentTokens.map(t => t.token).join('').trim();
        if (pText.length > 0) {
          groups.push({ tokens: currentTokens, text: pText });
          currentTokens = [];
        }
      }
    });

    if (currentTokens.length > 0) {
      const pText = currentTokens.map(t => t.token).join('').trim();
      if (pText.length > 0) {
        groups.push({ tokens: currentTokens, text: pText });
      }
    }

    return groups.length > 0 ? groups : [{ tokens: tokens.map((t, idx) => ({ token: t, idx })), text: value }];
  }, [tokens, value]);

  // Extract hints currently in the text for summary
  const appliedHintsCount = React.useMemo(() => {
    const tags = value.match(/\[[^\]]+\]/g);
    return tags ? tags.length : 0;
  }, [value]);

  // Extract phonetic annotations count
  const phoneticAnnotationsCount = React.useMemo(() => {
    const phonetics = value.match(/\(([^)]+)\)/g);
    return phonetics ? phonetics.length : 0;
  }, [value]);

  // Apply performance hint to a specific token index
  const handleApplyHintToToken = (tokenIndex: number, hint: PerformanceHintPreset) => {
    const newTokens = [...tokens];
    const targetWord = newTokens[tokenIndex];

    // If it's a pause, we insert it after or before the word
    if (hint.category === 'pause') {
      newTokens.splice(tokenIndex + 1, 0, ` ${hint.tag} `);
    } else {
      // It's an emotion, emphasis, or delivery style -> attach before the word
      newTokens[tokenIndex] = `${hint.tag}${targetWord}`;
    }

    const updatedText = newTokens.join('');
    onChange(updatedText);
    setActiveWordMenu(null);
    setLastAppliedHint(`${hint.label} -> "${targetWord.trim()}"`);
    setTimeout(() => setLastAppliedHint(null), 3000);
  };

  // Apply inline phonetic pronunciation in parentheses
  const handleApplyInlinePhonetic = () => {
    if (!activeWordMenu || !inlinePhoneticInput.trim()) return;
    const cleanPhonetic = inlinePhoneticInput.trim().replace(/^\(+|\)+$/g, '');
    const newTokens = [...tokens];
    const targetWord = newTokens[activeWordMenu.tokenIndex];

    // Insert " (نُطقُها)" after target word
    newTokens.splice(activeWordMenu.tokenIndex + 1, 0, ` (${cleanPhonetic})`);
    
    onChange(newTokens.join(''));
    setActiveWordMenu(null);
    setInlinePhoneticInput('');
    setLastAppliedHint(`النطق: (${cleanPhonetic}) -> "${targetWord.trim()}"`);
    setTimeout(() => setLastAppliedHint(null), 3500);
  };

  // Remove a specific bracket tag or phonetic parenthesis when clicked in interactive view
  const handleRemoveTag = (tokenIndex: number) => {
    const newTokens = [...tokens];
    newTokens.splice(tokenIndex, 1);
    onChange(newTokens.join(''));
  };

  // Clear all performance tags
  const handleClearAllTags = () => {
    const cleaned = value.replace(/\[[^\]]+\]\s*/g, '');
    onChange(cleaned);
  };

  return (
    <div className="space-y-4">
      {/* Top Header of the Editor */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-neutral-900/90 p-4 rounded-2xl border border-white/10 text-xs">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <MousePointerClick className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-amber-300">
                {isAr ? 'محرر تلميحات الأداء والنطق الصوتي' : 'Directeur de Performance & Phonétique'}
              </span>
              {appliedHintsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500 text-black font-extrabold shadow-sm">
                  {appliedHintsCount} {isAr ? 'تلميح' : 'indices'}
                </span>
              )}
              {phoneticAnnotationsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-bold">
                  {phoneticAnnotationsCount} {isAr ? 'نطق صوتي' : 'phonétiques'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-neutral-400">
              {isAr 
                ? 'انقر على أي كلمة أدناه لإرفاق توجيه أدائي أو كتابة نطقها الصوتي الدقيق بين قوسين' 
                : 'Cliquez sur un mot pour injecter une directive vocale ou annoter sa phonétique.'}
            </p>
          </div>
        </div>

        {/* View Mode & Phonetic Editor Quick Launch */}
        <div className="flex items-center gap-2">
          {onOpenPhoneticEditor && (
            <button
              type="button"
              onClick={() => onOpenPhoneticEditor()}
              className="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
              title={isAr ? 'فتح محرر تعديل النطق الصوتي للكلمات الصعبة' : 'Ouvrir l\'éditeur phonétique'}
            >
              <Languages className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isAr ? 'تعديل النطق' : 'Phonétique'}</span>
            </button>
          )}

          {appliedHintsCount > 0 && (
            <button
              onClick={handleClearAllTags}
              className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-red-500/20 text-neutral-400 hover:text-red-300 text-[11px] font-bold border border-white/10 transition-all flex items-center gap-1"
              title="إزالة جميع التلميحات والأقواس من النص"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{isAr ? 'تنظيف التلميحات' : 'Nettoyer'}</span>
            </button>
          )}

          <div className="flex bg-black/60 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setMode('interactive')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                mode === 'interactive' 
                  ? 'bg-amber-400 text-black shadow-sm' 
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              {isAr ? 'التفاعل بالكلمات' : 'Interactif'}
            </button>
            <button
              onClick={() => setMode('raw')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                mode === 'raw' 
                  ? 'bg-amber-400 text-black shadow-sm' 
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              {isAr ? 'تحرير يدوي (Raw)' : 'Texte brut'}
            </button>
          </div>
        </div>
      </div>

      {/* Preset Hints Quick Palette */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <span className="text-[10px] font-bold text-neutral-500 whitespace-nowrap pl-2">
          {isAr ? 'التلميحات المتاحة:' : 'Directives :'}
        </span>
        {PERFORMANCE_HINTS.map((hint) => (
          <div
            key={hint.id}
            className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold whitespace-nowrap flex items-center gap-1 ${hint.bgBadge}`}
          >
            <span>{isAr ? hint.label : hint.labelFr}</span>
          </div>
        ))}
      </div>

      {/* Notification Toast for Applied Hint */}
      {lastAppliedHint && (
        <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <Check className="w-3.5 h-3.5" />
            <span>
              {isAr 
                ? `تم تضمين: ${lastAppliedHint} في النص لنموذج الذكاء الاصطناعي بنجاح!` 
                : `Directive vocale intégrée : ${lastAppliedHint} !`}
            </span>
          </div>
        </div>
      )}

      {/* Main Content Area: Interactive Word Board or Raw Textarea */}
      {mode === 'interactive' ? (
        <div className="relative min-h-[180px] p-5 rounded-2xl bg-amber-950/20 border border-amber-500/30 text-right leading-loose shadow-inner select-none">
          
          {tokens.length === 0 && (
            <p className="text-neutral-500 text-xs italic text-center py-8">
              {isAr ? 'النص فارغ. اكتب أو حمّل سيناريو من الأعلى لتطبيق تلميحات الأداء عليه.' : 'Le texte est vide.'}
            </p>
          )}

          {/* Paragraph-by-Paragraph Directorial Cards with Visual Scene Generator */}
          <div className="space-y-4">
            {paragraphGroups.map((pGroup, pIdx) => {
              const wordsCount = pGroup.tokens.filter(t => !/^\s+$/.test(t.token)).length;

              return (
                <div 
                  key={pIdx} 
                  className="p-3.5 sm:p-4 rounded-2xl bg-black/40 border border-amber-500/20 hover:border-amber-500/35 transition-all space-y-2.5 shadow-sm"
                >
                  {/* Paragraph Directorial Bar */}
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-lg bg-amber-400/20 text-amber-300 font-mono text-[10px] font-black border border-amber-400/30">
                        {isAr ? `🎬 الفقرة ${pIdx + 1}` : `🎬 Scène ${pIdx + 1}`}
                      </span>
                      <span className="text-[10px] text-neutral-400">
                        ({wordsCount} {isAr ? 'كلمة' : 'mots'})
                      </span>
                    </div>

                    {/* Button: توليد مشهد تصويري inside each paragraph */}
                    {onGenerateParagraphVisualScene && (
                      <button
                        type="button"
                        onClick={() => onGenerateParagraphVisualScene(pGroup.text, pIdx)}
                        className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-rose-500/20 to-amber-500/20 hover:from-rose-500 hover:to-amber-500 text-rose-300 hover:text-black font-extrabold text-[11px] border border-rose-500/30 transition-all flex items-center gap-1.5 shadow-sm hover:scale-102 active:scale-95"
                        title={isAr ? 'توليد مشهد تصويري سينمائي مخصص لهذه الفقرة وتثبيته كخلفية للمشهد المصدّر' : 'Générer une scène visuelle pour ce paragraphe'}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>{isAr ? 'توليد مشهد تصويري' : 'Scène Visuelle'}</span>
                      </button>
                    )}
                  </div>

                  {/* Paragraph Interactive Tokens */}
                  <div className="flex flex-wrap items-center gap-y-2 gap-x-1.5" dir="rtl">
                    {pGroup.tokens.map(({ token, idx }) => {
                      const isWhitespace = /^\s+$/.test(token);
                      const isTag = /^\[.+\]$/.test(token);
                      const isPhonetic = /^\([^)]+\)$/.test(token);

                      if (isWhitespace) {
                        return <span key={idx} className="inline-block w-1"> </span>;
                      }

                      // Bracket Directive Tag [توجيه]
                      if (isTag) {
                        return (
                          <span
                            key={idx}
                            onClick={() => handleRemoveTag(idx)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/30 hover:bg-red-500/30 text-amber-200 hover:text-red-200 border border-amber-400/40 hover:border-red-400/50 text-[10px] font-bold cursor-pointer transition-all shadow-sm group mx-0.5"
                            title={isAr ? 'انقر لإزالة هذا التلميح' : 'Cliquez pour supprimer'}
                          >
                            <span>{token}</span>
                            <X className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100" />
                          </span>
                        );
                      }

                      // Phonetic Annotation in Parentheses (نُطقٌ صوتي)
                      if (isPhonetic) {
                        return (
                          <span
                            key={idx}
                            onClick={() => handleRemoveTag(idx)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/25 hover:bg-red-500/30 text-cyan-200 hover:text-red-200 border border-cyan-400/40 hover:border-red-400/50 text-xs font-mono font-bold cursor-pointer transition-all shadow-sm group mx-0.5"
                            title={isAr ? 'نطق صوتي مضبوط لنموذج الذكاء الاصطناعي (انقر لإزالته)' : 'Prononciation phonétique pour l\'IA (cliquez pour supprimer)'}
                          >
                            <span>🗣️ {token}</span>
                            <X className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100" />
                          </span>
                        );
                      }

                      // Normal clickable word
                      const isSelected = activeWordMenu?.tokenIndex === idx;

                      return (
                        <span
                          key={idx}
                          onClick={() => {
                            setActiveWordMenu(prev => (prev?.tokenIndex === idx ? null : {
                              word: token,
                              index: idx,
                              tokenIndex: idx
                            }));
                            setInlinePhoneticInput('');
                          }}
                          className={`inline-block px-1.5 py-0.5 rounded-lg cursor-pointer transition-all text-sm font-medium ${
                            isSelected 
                              ? 'bg-amber-400 text-black font-extrabold shadow-md scale-105 ring-2 ring-amber-300' 
                              : 'text-amber-100 hover:bg-amber-500/20 hover:text-amber-300 border border-transparent hover:border-amber-500/30'
                          }`}
                          title={isAr ? `انقر لتوجيه أداء أو نطق كلمة: "${token}"` : `Directer: "${token}"`}
                        >
                          {token}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Floating Context Menu for Clicked Word */}
          {activeWordMenu && (
            <div className="mt-5 p-4 rounded-2xl bg-neutral-900 border-2 border-amber-400 shadow-2xl space-y-3.5 animate-fadeIn text-right">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-extrabold text-white">
                    {isAr ? 'إضافة تلميح أداء أو تعديل نطق لكلمة:' : 'Directive ou phonétique pour :'} 
                    <span className="text-amber-300 mr-1.5 px-2 py-0.5 rounded-md bg-black/60 font-mono">
                      "{activeWordMenu.word}"
                    </span>
                  </span>
                </div>
                <button
                  onClick={() => setActiveWordMenu(null)}
                  className="p-1 rounded-lg hover:bg-white/10 text-neutral-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Inline Phonetic Pronunciation Box */}
              <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <Languages className="w-3.5 h-3.5 text-cyan-400" />
                    {isAr ? 'تعديل النطق الصوتي بالحركات بين قوسين (Phonetic):' : 'Prononciation phonétique entre parenthèses :'}
                  </span>
                  {onOpenPhoneticEditor && (
                    <button
                      type="button"
                      onClick={() => {
                        const word = activeWordMenu.word;
                        setActiveWordMenu(null);
                        onOpenPhoneticEditor(word);
                      }}
                      className="text-[10px] text-cyan-400 hover:text-cyan-300 underline font-bold"
                    >
                      {isAr ? 'فتح المحرر الشامل...' : 'Éditeur complet...'}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={inlinePhoneticInput}
                    onChange={(e) => setInlinePhoneticInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleApplyInlinePhonetic();
                      }
                    }}
                    placeholder={isAr ? `اكتب نطق "${activeWordMenu.word}" بالحركات مثل (المُصْطَلَح)` : `Prononciation de "${activeWordMenu.word}"`}
                    className="flex-1 p-2 rounded-lg bg-neutral-900 border border-white/10 text-xs text-cyan-300 font-bold placeholder-neutral-500 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={handleApplyInlinePhonetic}
                    disabled={!inlinePhoneticInput.trim()}
                    className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-xs transition-all disabled:opacity-40 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تطبيق النطق' : 'Appliquer'}</span>
                  </button>
                </div>
              </div>

              {/* Performance Hints Presets Grid */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-neutral-400">
                  {isAr ? 'أو اختر تلميح أداء تمثيلي:' : 'Ou choisissez une directive de jeu :'}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PERFORMANCE_HINTS.map((hint) => (
                    <button
                      key={hint.id}
                      onClick={() => handleApplyHintToToken(activeWordMenu.tokenIndex, hint)}
                      className="p-2 rounded-xl bg-white/5 hover:bg-amber-500 hover:text-black border border-white/10 hover:border-amber-400 text-xs font-bold text-neutral-200 transition-all text-right flex flex-col justify-between space-y-1 hover:scale-102 group shadow-sm"
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-extrabold group-hover:text-black text-amber-300">
                          {isAr ? hint.label : hint.labelFr}
                        </span>
                        <span className="text-[10px] opacity-75 font-mono">
                          {hint.tag.slice(0, 10)}
                        </span>
                      </div>
                      <span className="text-[9px] text-neutral-400 group-hover:text-neutral-900 line-clamp-1 leading-tight">
                        {isAr ? hint.directiveText : hint.directiveTextFr}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <p className="text-[10px] text-neutral-500 mt-4 text-center font-mono">
            {isAr 
              ? '✨ التلميحات المحاطة بأقواس [مثل: وقفة درامية] والنطق الصوتي بين قوسين (نُطقُهَا) تُترجم تلقائياً إلى تعليمات إخراجية دقيقة لنموذج الذكاء الاصطناعي.' 
              : 'Les balises [directives] et (phonétique) sont automatiquement transmises au moteur de synthèse vocale Gemini.'}
          </p>
        </div>
      ) : (
        /* Raw Textarea Mode */
        <div className="space-y-2">
          <textarea
            ref={textareaRef}
            rows={8}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={isAr ? "اكتب أو عدّل النص مع التلميحات يدوياً..." : "Écrivez ou modifiez le texte et les directives manuellement..."}
            className="w-full p-5 rounded-2xl bg-amber-950/20 border border-amber-500/30 text-sm text-amber-100 focus:outline-none focus:border-amber-400 leading-relaxed resize-none shadow-inner"
          />
          <p className="text-[10px] text-neutral-400 text-center font-mono">
            {isAr 
              ? 'يمكنك كتابة تلميحاتك الخاصة بين قوسين مثل [وقف قصير...] أو نطق الكلمات الصعبة بين قوسين مثل الكورتيزول (الكُورْتِيزُول) في أي موضع.' 
              : 'Vous pouvez insérer vos propres balises [pause courte...] ou phonétiques entre parenthèses comme Cortisol (Kourtizoul).'}
          </p>
        </div>
      )}
    </div>
  );
};
