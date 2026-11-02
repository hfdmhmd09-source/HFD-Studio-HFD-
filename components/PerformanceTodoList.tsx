import React, { useState, useEffect } from 'react';
import { PerformanceTask } from '../types';
import { savioService } from '../services/geminiService';
import { 
  CheckSquare, Square, Plus, Trash2, CheckCircle2, 
  AlertCircle, Sparkles, Filter, ChevronDown, ChevronUp,
  Tag, ListTodo, ShieldCheck, Flame, Clock, Award, Info,
  Check, ArrowRight, Wand2
} from 'lucide-react';

interface PerformanceTodoListProps {
  currentText: string;
  language?: 'ar' | 'fr';
  onInjectNoteToScript?: (note: string) => void;
  onUpdateText?: (newText: string) => void;
}

export interface TanweenIssue {
  id: string;
  originalWord: string;
  suggestedCorrection: string;
  ruleCategory: 'hamza_tanween' | 'ta_marbuta' | 'mamnu_sarf' | 'manqus' | 'tanween_placement' | 'grammar_case';
  title: string;
  explanation: string;
}

const STORAGE_KEY = 'savio_performance_todo_list_v1';

export const PerformanceTodoList: React.FC<PerformanceTodoListProps> = ({
  currentText,
  language = 'ar',
  onInjectNoteToScript,
  onUpdateText
}) => {
  const isAr = language === 'ar';

  // Tanween Scanner State
  const [tanweenIssues, setTanweenIssues] = useState<TanweenIssue[]>([]);
  const [isScanningTanween, setIsScanningTanween] = useState<boolean>(false);
  const [tanweenScanDone, setTanweenScanDone] = useState<boolean>(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  // Preset suggested QA and directorial checkpoints
  const DEFAULT_SUGGESTED_TASKS: Omit<PerformanceTask, 'id' | 'createdAt'>[] = [
    {
      title: isAr ? 'ضبط وقفات الصمت (Pause) عند علامات الترقيم والسكتات التأملية' : 'Calibrer les silences et pauses respiratoires',
      note: isAr ? 'التأكد من إدراج [وقف قصير...] أو (...) قبل الجمل الحوارية المفصلية' : 'Vérifier la présence de pauses avant les dialogues clés',
      category: 'breathing',
      priority: 'high',
      completed: false,
    },
    {
      title: isAr ? 'معايرة النبرة الصوتية لمشاهد الاستنكار والتعجب' : 'Moduler l\'intonation interrogative et indignée',
      note: isAr ? 'استخدام نبرة استنكار مشدودة مع طبقة مرتفعة عند جمل الاستفهام الحاسم' : 'Augmenter le pitch et l\'intensité sur les questions rhétoriques',
      category: 'intonation',
      priority: 'high',
      completed: false,
    },
    {
      title: isAr ? 'فحص سلامة التشكيل ومخارج الحروف الفصيحة' : 'Contrôler la diction et les liaisons phonétiques',
      note: isAr ? 'مراجعة الحركات الإعرابية (الضم، الفتح، الكسر) للكلمات الصعبة لمنع اللحن الصوتي' : 'Vérifier la bonne articulation des termes complexes',
      category: 'general',
      priority: 'medium',
      completed: false,
    },
    {
      title: isAr ? 'التحكم بسرعة الإلقاء (Pacing) في المشاهد السريعة أو الإعلانية' : 'Ajuster le tempo narratif sur les passages denses',
      note: isAr ? 'إبطاء السرعة في المقاطع الوجدانية وتسريعها في السرد الحماسي' : 'Ralentir pour l\'émotion, accélérer pour l\'action',
      category: 'pacing',
      priority: 'medium',
      completed: false,
    },
    {
      title: isAr ? 'مطابقة المؤثرات والموسيقى الخلفية وتفادي تداخل الترددات' : 'Vérifier l\'équilibre sonore avec l\'ambiance musicale',
      note: isAr ? 'تخفيض صوت الموسيقى الخلفية إلى 15% ليظل صوت المعلق ناصع الوضوح' : 'Garder la musique à 15% pour préserver l\'intelligibilité',
      category: 'mastering',
      priority: 'low',
      completed: false,
    }
  ];

  const [tasks, setTasks] = useState<PerformanceTask[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to load tasks from local storage', e);
    }
    return DEFAULT_SUGGESTED_TASKS.map((t, idx) => ({
      ...t,
      id: `task_${Date.now()}_${idx}`,
      createdAt: Date.now() - idx * 1000
    }));
  });

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      console.warn('Failed to persist tasks', e);
    }
  }, [tasks]);

  // Form State for Adding Task
  const [newTitle, setNewTitle] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newCategory, setNewCategory] = useState<PerformanceTask['category']>('intonation');
  const [newPriority, setNewPriority] = useState<PerformanceTask['priority']>('high');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [isExpanded, setIsExpanded] = useState(true);

  // Categories metadata
  const CATEGORIES = {
    intonation: { labelAr: '🎭 النبرة والتلوين', labelFr: '🎭 Intonation', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
    pacing: { labelAr: '⏱️ سرعة الإلقاء', labelFr: '⏱️ Débit & Tempo', color: 'text-blue-400 bg-blue-500/10 border-blue-500/30' },
    breathing: { labelAr: '🌬️ السكتات والوقفات', labelFr: '🌬️ Pauses & Respirations', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
    mastering: { labelAr: '🎛️ جودة الهندسة', labelFr: '🎛️ Mastering & Clarté', color: 'text-purple-400 bg-purple-500/10 border-purple-500/30' },
    general: { labelAr: '📝 مراجعة عامة', labelFr: '📝 Vérification Générale', color: 'text-neutral-300 bg-neutral-500/10 border-neutral-500/30' }
  };

  const PRIORITIES = {
    high: { labelAr: 'عالي الأهمية', labelFr: 'Haute priorité', color: 'text-rose-400 bg-rose-500/15 border-rose-500/30' },
    medium: { labelAr: 'متوسط', labelFr: 'Moyenne', color: 'text-amber-400 bg-amber-500/15 border-amber-500/30' },
    low: { labelAr: 'إرشادي', labelFr: 'Optionnel', color: 'text-neutral-400 bg-neutral-500/15 border-neutral-500/30' }
  };

  const handleAddTask = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newTitle.trim()) return;

    const newTask: PerformanceTask = {
      id: `task_${Date.now()}`,
      title: newTitle.trim(),
      note: newNote.trim() || undefined,
      category: newCategory,
      priority: newPriority,
      completed: false,
      createdAt: Date.now()
    };

    setTasks([newTask, ...tasks]);
    setNewTitle('');
    setNewNote('');
  };

  const handleToggleTask = (id: string) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const handleDeleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const handleResetCheckpoints = () => {
    const refreshed = DEFAULT_SUGGESTED_TASKS.map((t, idx) => ({
      ...t,
      id: `task_${Date.now()}_${idx}`,
      createdAt: Date.now() - idx * 1000
    }));
    setTasks(refreshed);
  };

  // Automated Tanween & Case-Ending Scanner (التدقيق التلقائي لنصوص التنوين والإعراب)
  const handleScanTanween = async () => {
    setIsScanningTanween(true);
    setScanMessage(null);

    const issues: TanweenIssue[] = [];
    const text = currentText || '';

    // 1. Hamza preceded by alif + incorrect alif tanween (e.g. سماءاً، بناءاً، مساءاً، دعاءاً، جزاءاً)
    const hamzaRegex = /\b(\w*?[سدمبرلهوفنقتعيحشضصخغثذظ][اء]ء)اً\b/g;
    let match;
    while ((match = hamzaRegex.exec(text)) !== null) {
      const fullWord = match[0];
      const base = match[1];
      issues.push({
        id: `tanween_hamza_${issues.length}`,
        originalWord: fullWord,
        suggestedCorrection: `${base}ً`,
        ruleCategory: 'hamza_tanween',
        title: `خطأ في تنوين الهمزة المتطرفة (${fullWord})`,
        explanation: 'الهمزة المتطرفة المسبوقة بألف مد لا تزاد بعدها ألف تنوين الفتح؛ والصواب كتابتها بتنوين فوق الهمزة فقط.'
      });
    }

    // Check common specific words
    const commonHamzaErrors = [
      { err: 'سماءاً', fix: 'سماءً' },
      { err: 'مساءاً', fix: 'مساءً' },
      { err: 'بناءاً', fix: 'بناءً' },
      { err: 'دعاءاً', fix: 'دعاءً' },
      { err: 'هواءاً', fix: 'هواءً' },
      { err: 'رجاءاً', fix: 'رجاءً' },
      { err: 'جزاءاً', fix: 'جزاءً' },
      { err: 'لقاءاً', fix: 'لقاءً' },
      { err: 'وفاءاً', fix: 'وفاءً' }
    ];
    commonHamzaErrors.forEach(item => {
      if (text.includes(item.err) && !issues.some(i => i.originalWord === item.err)) {
        issues.push({
          id: `tanween_comm_${item.err}`,
          originalWord: item.err,
          suggestedCorrection: item.fix,
          ruleCategory: 'hamza_tanween',
          title: `تنوين الهمزة المتطرفة المسبوقة بألف (${item.err})`,
          explanation: `الصواب هو "${item.fix}" دون زيادة ألف بعد الهمزة المتطرفة المسبوقة بألف مد.`
        });
      }
    });

    // 2. Missing alif tanween on standalone consonant hamza (e.g. جزءا -> جزءًا)
    const isolatedHamza = [
      { err: 'جزءا', fix: 'جزءًا' },
      { err: 'بدءا', fix: 'بدءًا' },
      { err: 'عبءا', fix: 'عبئًا' },
      { err: 'دفءا', fix: 'دفئًا' }
    ];
    isolatedHamza.forEach(item => {
      const r = new RegExp(`\\b${item.err}\\b`, 'g');
      if (r.test(text)) {
        issues.push({
          id: `tanween_iso_${item.err}`,
          originalWord: item.err,
          suggestedCorrection: item.fix,
          ruleCategory: 'hamza_tanween',
          title: `ضبط تنوين الفتح للهمزة (${item.err})`,
          explanation: `تحتاج إلى ضبط شكل التنوين الصحيح: "${item.fix}" لمخارج حروف فصيحة.`
        });
      }
    });

    // 3. Ta Marbuta followed by alif (e.g. مدرسةا، قصةا)
    const taMarbutaAlif = /\b(\w+ة)ا\b/g;
    while ((match = taMarbutaAlif.exec(text)) !== null) {
      issues.push({
        id: `tanween_ta_${match[0]}`,
        originalWord: match[0],
        suggestedCorrection: `${match[1]}ً`,
        ruleCategory: 'ta_marbuta',
        title: `زيادة ألف بعد التاء المربوطة (${match[0]})`,
        explanation: 'التاء المربوطة لا تلحقها ألف تنوين، بل يوضع تنوين الفتح فوقها مباشرة.'
      });
    }

    // 4. Mamnu' min al-Sarf nunation (مساجداً -> مساجدَ)
    const mamnuWords = [
      { err: 'مساجداً', fix: 'مساجدَ' },
      { err: 'مفاتيحاً', fix: 'مفاتيحَ' },
      { err: 'مصابيحاً', fix: 'مصابيحَ' },
      { err: 'عمرٌ', fix: 'عمرُ' },
      { err: 'أحمدٌ', fix: 'أحمدُ' },
      { err: 'يوسفٌ', fix: 'يوسفُ' },
      { err: 'إبراهيمٌ', fix: 'إبراهيمُ' }
    ];
    mamnuWords.forEach(item => {
      if (text.includes(item.err)) {
        issues.push({
          id: `tanween_mamnu_${item.err}`,
          originalWord: item.err,
          suggestedCorrection: item.fix,
          ruleCategory: 'mamnu_sarf',
          title: `تنوين الممنوع من الصرف (${item.err})`,
          explanation: `هذه الكلمة ممنوعة من الصرف في اللغة العربية ولا تُنوّن؛ الصواب فتحها أو ضمها دون تنوين: "${item.fix}".`
        });
      }
    });

    // 5. Tanween placement classical preference (e.g. شكراً -> شكرًا)
    const alifTanweenEndings = ['شكراً', 'دائماً', 'أيضاً', 'مثلاً', 'عمداً', 'حباً', 'أهلاً', 'سهلاً'];
    alifTanweenEndings.forEach(w => {
      if (text.includes(w)) {
        const preferred = w.replace('اً', 'ًا');
        if (!issues.some(i => i.originalWord === w)) {
          issues.push({
            id: `tanween_place_${w}`,
            originalWord: w,
            suggestedCorrection: preferred,
            ruleCategory: 'tanween_placement',
            title: `رسم تنوين الفتح المفضل (${w})`,
            explanation: `يفضل علماء الرسم القرائي وضع الفتحتين على الحرف المنوّن قبل الألف: "${preferred}".`
          });
        }
      }
    });

    // 6. Definite article "ال" with tanween (e.g. الكتابٌ، اليومٍ)
    const alTanweenRegex = /\bال([ء-ي]+)(اً|ً|ٌ|ٍ)\b/g;
    while ((match = alTanweenRegex.exec(text)) !== null) {
      const full = match[0];
      const baseWord = match[1];
      const ending = match[2];
      const fixedHaraka = ending === 'ٌ' ? 'ُ' : ending === 'ٍ' ? 'ِ' : 'َ';
      issues.push({
        id: `tanween_al_${issues.length}`,
        originalWord: full,
        suggestedCorrection: `ال${baseWord}${fixedHaraka}`,
        ruleCategory: 'grammar_case',
        title: `اجتماع "أل" التعريف مع التنوين (${full})`,
        explanation: 'أل التعريف والتنوين ضدان لا يجتمعان في كلمة واحدة بأي حال في العربية؛ الصواب وضع حركة واحدة فقط.'
      });
    }

    // 7. Sound feminine plural ending with Alif Tanween (e.g. طالباتاً -> طالباتٍ)
    const femPluralAlifRegex = /\b([ء-ي]+ات)اً\b/g;
    while ((match = femPluralAlifRegex.exec(text)) !== null) {
      const full = match[0];
      const base = match[1];
      if (!issues.some(i => i.originalWord === full)) {
        issues.push({
          id: `tanween_fem_${issues.length}`,
          originalWord: full,
          suggestedCorrection: `${base}ٍ`,
          ruleCategory: 'grammar_case',
          title: `تنوين جمع المؤنث السالم بالألف (${full})`,
          explanation: 'جمع المؤنث السالم يُنصب بالكسرة نيابة عن الفتحة ولا تلحقه ألف التنوين؛ الصواب تنوينه بالكسر.'
        });
      }
    }

    // 8. Trigger Gemini AI deep audit for any complex grammatical or contextual errors
    try {
      const aiResults = await savioService.auditArabicTanweenAndGrammar(text);
      if (Array.isArray(aiResults) && aiResults.length > 0) {
        aiResults.forEach((aiItem, idx) => {
          if (!issues.some(existing => existing.originalWord === aiItem.originalWord)) {
            issues.push({
              id: `tanween_ai_${idx}_${Date.now()}`,
              originalWord: aiItem.originalWord,
              suggestedCorrection: aiItem.suggestedCorrection,
              ruleCategory: aiItem.ruleCategory || 'grammar_case',
              title: aiItem.title || `تدقيق إعرابي (${aiItem.originalWord})`,
              explanation: aiItem.explanation || `تدقيق الذكاء الاصطناعي لمخارج الحروف الفصيحة: "${aiItem.suggestedCorrection}".`
            });
          }
        });
      }
    } catch (aiErr) {
      console.warn('Gemini scan step non-blocking notice:', aiErr);
    }

    setTanweenIssues(issues);
    setIsScanningTanween(false);
    setTanweenScanDone(true);
    if (issues.length === 0) {
      setScanMessage(isAr ? '✨ الفحص ممتاز! تم مسح النص بالذكاء الاصطناعي ولم يتم العثور على أخطاء تنوين أو لحن إعرابي.' : 'Aucune erreur de vocalisation détectée !');
    } else {
      setScanMessage(isAr ? `🔎 تم رصد ${issues.length} ملاحظات تدقيق وتصحيح للتنوين ومخارج الحروف والإعراب.` : `${issues.length} points de vocalisation détectés.`);
    }
  };

  // استبدال الكلمة كاملة (أول ظهور) لا كجزء من كلمة أطول؛ بلا lookbehind
  const replaceWhole = (text: string, from: string, to: string): { text: string; changed: boolean } => {
    const esc = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!esc) return { text, changed: false };
    let re: RegExp | null = null;
    try { re = new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])${esc}(?![\\p{L}\\p{M}\\p{N}])`, 'u'); } catch { re = null; }
    if (re) {
      if (!re.test(text)) return { text, changed: false };
      return { text: text.replace(re, (_m, p) => p + to), changed: true };
    }
    const k = text.indexOf(from);
    return k < 0 ? { text, changed: false } : { text: text.slice(0, k) + to + text.slice(k + from.length), changed: true };
  };

  // Apply single correction to script
  const handleApplySingleCorrection = (issue: TanweenIssue) => {
    if (onUpdateText && currentText) {
      const r = replaceWhole(currentText, issue.originalWord, issue.suggestedCorrection);
      if (!r.changed) {
        setScanMessage(isAr ? 'لم أجد هذه الكلمة في النص (ربما عُدّلت)' : 'Mot introuvable dans le texte');
        return;
      }
      onUpdateText(r.text);
    } else if (onInjectNoteToScript) {
      onInjectNoteToScript(`[تصحيح: استبدل "${issue.originalWord}" بـ "${issue.suggestedCorrection}"] `);
    }
    setTanweenIssues(prev => prev.filter(i => i.id !== issue.id));
  };

  // Apply all corrections at once
  const handleApplyAllCorrections = () => {
    if (!onUpdateText || !currentText) return;
    let updated = currentText;
    let applied = 0;
    const remaining: TanweenIssue[] = [];
    tanweenIssues.forEach(issue => {
      const r = replaceWhole(updated, issue.originalWord, issue.suggestedCorrection);
      if (r.changed) { updated = r.text; applied++; } else remaining.push(issue);
    });
    if (applied > 0) onUpdateText(updated);
    setTanweenIssues(remaining);
    setScanMessage(isAr ? `✨ طُبّق ${applied} تصحيح${remaining.length ? `، وتعذّر ${remaining.length} (الكلمة غير موجودة)` : ''}` : `${applied} corrections appliquées${remaining.length ? `, ${remaining.length} introuvables` : ''}`);
  };

  // Add issue as QA task
  const handleAddIssueAsTask = (issue: TanweenIssue) => {
    const newTask: PerformanceTask = {
      id: `task_tanween_${Date.now()}`,
      title: issue.title,
      note: `${issue.explanation} (التصحيح المقترح: ${issue.suggestedCorrection})`,
      category: 'general',
      priority: 'high',
      completed: false,
      createdAt: Date.now()
    };
    setTasks([newTask, ...tasks]);
    setTanweenIssues(prev => prev.filter(i => i.id !== issue.id));
  };

  const completedCount = tasks.filter(t => t.completed).length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const filteredTasks = tasks.filter(t => {
    if (selectedFilter === 'pending') return !t.completed;
    if (selectedFilter === 'completed') return t.completed;
    return true;
  });

  return (
    <section className="glass-3d rounded-[28px] border border-amber-500/25 bg-gradient-to-b from-neutral-900/90 via-black/85 to-neutral-900/90 shadow-2xl p-5 md:p-6 space-y-5">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-black font-extrabold shadow-md shadow-amber-500/20">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <span>{isAr ? 'قائمة مهام الأداء وضمان الجودة (Performance To-Do)' : 'Check-list de Performance & Qualité Audio'}</span>
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
                {completedCount} / {tasks.length} {isAr ? 'مكتمل' : 'validés'}
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              {isAr 
                ? 'دوّن الملاحظات والتحديات الإخراجية لمشاهدك قبل البدء بالتوليد لضمان جودة الهندسة الصوتية' 
                : 'Notez vos points de vigilance et défis d\'interprétation avant l\'enregistrement'}
            </p>
          </div>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Progress Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs font-bold">
            <ShieldCheck className={`w-4 h-4 ${progressPercent === 100 ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`} />
            <span className={progressPercent === 100 ? 'text-emerald-300' : 'text-amber-300'}>
              {progressPercent}% {isAr ? 'جاهزية التسجيل' : 'Prêt'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-300 border border-white/10 transition-all"
            title={isExpanded ? (isAr ? 'طي القائمة' : 'Réduire') : (isAr ? 'توسيع القائمة' : 'Agrandir')}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4 text-amber-400" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-5 animate-in fade-in duration-200">
          {/* Visual Progress Bar */}
          <div className="w-full bg-neutral-900 rounded-full h-2 overflow-hidden border border-white/5">
            <div 
              className={`h-full transition-all duration-500 rounded-full ${
                progressPercent === 100 
                  ? 'bg-emerald-400 shadow-md shadow-emerald-500/50' 
                  : 'bg-gradient-to-r from-amber-500 to-amber-400 shadow-md shadow-amber-500/30'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* ========================================================================= */}
          {/* FEATURE: AUTOMATED TANWEEN & GRAMMATICAL AUDIT SCANNER                     */}
          {/* ========================================================================= */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-neutral-900 to-cyan-500/10 border border-amber-500/30 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold text-xs shrink-0">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-2">
                    <span>{isAr ? 'التدقيق التلقائي لنصوص التنوين ومخارج الحروف' : 'Contrôle Automatique du Tanween'}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold">
                      AI Grammar QA
                    </span>
                  </h4>
                  <p className="text-[11px] text-neutral-400">
                    {isAr 
                      ? 'مسح النص بالذكاء الاصطناعي والتنبيه في حال وجود كلمات قد تُنطق بشكل خاطئ إعرابياً أو كتابياً' 
                      : 'Scan du script pour détecter les erreurs de vocalisation et terminaisons'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                {tanweenIssues.length > 0 && onUpdateText && (
                  <button
                    type="button"
                    onClick={handleApplyAllCorrections}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-black shadow-md transition-all flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تصحيح الكل تلقائياً' : 'Tout corriger'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleScanTanween}
                  disabled={isScanningTanween || !currentText?.trim()}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-extrabold shadow-md transition-all flex items-center gap-1.5 disabled:opacity-40"
                >
                  {isScanningTanween ? (
                    <div className="w-3 h-3 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{isAr ? 'بدء فحص التنوين والإعراب' : 'Scanner le texte'}</span>
                </button>
              </div>
            </div>

            {/* Scan Message / Feedback */}
            {scanMessage && (
              <div className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                tanweenIssues.length === 0
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
              }`}>
                {tanweenIssues.length === 0 ? <Check className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-amber-400" />}
                <span>{scanMessage}</span>
              </div>
            )}

            {/* Tanween Issues List */}
            {tanweenIssues.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-white/10">
                {tanweenIssues.map(issue => (
                  <div
                    key={issue.id}
                    className="p-3 rounded-xl bg-black/60 border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-mono font-bold">
                          {issue.originalWord}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-neutral-400" />
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-mono font-extrabold">
                          {issue.suggestedCorrection}
                        </span>
                        <span className="text-xs font-bold text-white">
                          {issue.title}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400">
                        {issue.explanation}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                      <button
                        type="button"
                        onClick={() => handleApplySingleCorrection(issue)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 hover:text-black text-emerald-300 text-[11px] font-bold border border-emerald-500/30 transition-all flex items-center gap-1"
                        title={isAr ? 'استبدال الكلمة بالتصحيح الإعرابي فوراً في النص' : 'Corriger dans le texte'}
                      >
                        <Check className="w-3 h-3" />
                        <span>{isAr ? 'تصحيح بالنص' : 'Corriger'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAddIssueAsTask(issue)}
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-300 text-[11px] font-bold border border-white/10 transition-all flex items-center gap-1"
                        title={isAr ? 'إدراج كمهمة تدقيق في القائمة' : 'Ajouter à la check-list'}
                      >
                        <Plus className="w-3 h-3" />
                        <span>{isAr ? 'إضافة كمهمة' : '+ Tâche'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Add Task Form */}
          <form onSubmit={handleAddTask} className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-300">
              <span className="flex items-center gap-1.5 text-amber-300">
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'إضافة تحدي أو ملاحظة إخراجية جديدة للمشهد:' : 'Ajouter une consigne ou un défi vocal :'}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-8">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={isAr ? 'مثال: نبرة استنكار عالية عند كلمة (عفواً)، وتأخير الرد ثانيتين...' : 'Ex: Marquer une pause après le mot clé...'}
                  className="w-full bg-neutral-950 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="sm:col-span-2">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as any)}
                  className="w-full bg-neutral-950 border border-white/10 rounded-xl px-2.5 py-2 text-xs text-amber-300 font-bold focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {Object.entries(CATEGORIES).map(([catKey, cat]) => (
                    <option key={catKey} value={catKey} className="bg-neutral-900 text-white">
                      {isAr ? cat.labelAr : cat.labelFr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={!newTitle.trim()}
                  className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-black text-xs font-extrabold transition-all shadow-md flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إضافة' : 'Ajouter'}</span>
                </button>
              </div>
            </div>

            {/* Optional Note / Details Input */}
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder={isAr ? 'تفاصيل إضافية أو رقم المشهد المستهدف (اختياري)...' : 'Détails ou numéro de scène (optionnel)...'}
              className="w-full bg-neutral-950/60 border border-white/5 rounded-xl px-3 py-1.5 text-[11px] text-neutral-300 placeholder-neutral-600 focus:outline-none focus:border-amber-400/50"
            />
          </form>

          {/* Filter Bar & Preset Reset */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1.5 bg-black/30 p-1 rounded-xl border border-white/5">
              <button
                type="button"
                onClick={() => setSelectedFilter('all')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  selectedFilter === 'all' ? 'bg-white/10 text-white shadow-sm' : 'text-neutral-400 hover:text-white'
                }`}
              >
                {isAr ? 'الكل' : 'Tous'} ({tasks.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedFilter('pending')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  selectedFilter === 'pending' ? 'bg-amber-500/20 text-amber-300 shadow-sm' : 'text-neutral-400 hover:text-white'
                }`}
              >
                {isAr ? 'قيد التدقيق' : 'En attente'} ({tasks.filter(t => !t.completed).length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedFilter('completed')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  selectedFilter === 'completed' ? 'bg-emerald-500/20 text-emerald-300 shadow-sm' : 'text-neutral-400 hover:text-white'
                }`}
              >
                {isAr ? 'تم التحقق' : 'Validés'} ({completedCount})
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetCheckpoints}
              className="text-[11px] font-bold text-neutral-400 hover:text-amber-300 flex items-center gap-1 transition-colors self-end sm:self-auto"
              title={isAr ? 'استعادة نقاط الفحص القياسية للهندسة الصوتية' : 'Restaurer les points de contrôle'}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{isAr ? 'استعادة معايير الجودة الافتراضية' : 'Points de contrôle types'}</span>
            </button>
          </div>

          {/* Tasks List */}
          {filteredTasks.length === 0 ? (
            <div className="p-6 text-center rounded-2xl bg-white/5 border border-dashed border-white/10 text-neutral-400 text-xs space-y-1">
              <Award className="w-6 h-6 text-amber-400/50 mx-auto" />
              <p>{isAr ? 'لا توجد مهام في هذا التصنيف حالياً.' : 'Aucune tâche dans cette catégorie.'}</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[360px] overflow-y-auto p-1 scrollbar-thin scrollbar-thumb-white/20">
              {filteredTasks.map((task) => {
                const categoryInfo = CATEGORIES[task.category] || CATEGORIES.general;
                const priorityInfo = PRIORITIES[task.priority] || PRIORITIES.medium;

                return (
                  <div
                    key={task.id}
                    onClick={() => handleToggleTask(task.id)}
                    className={`p-3 rounded-2xl border transition-all flex items-start justify-between gap-3 cursor-pointer ${
                      task.completed 
                        ? 'bg-neutral-950/60 border-emerald-500/30 opacity-70' 
                        : 'bg-neutral-900/80 hover:bg-neutral-900 border-white/10 hover:border-amber-400/40 shadow-sm'
                    }`}
                  >
                    {/* Checkbox & Task details */}
                    <div className="flex items-start gap-3 flex-1">
                      <div className="pt-0.5 shrink-0">
                        {task.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Square className="w-4 h-4 text-neutral-500 hover:text-amber-400 transition-colors" />
                        )}
                      </div>

                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-xs font-bold ${task.completed ? 'line-through text-neutral-500' : 'text-white'}`}>
                            {task.title}
                          </span>
                          
                          <span className={`text-[9px] px-2 py-0.5 rounded-full border font-bold ${categoryInfo.color}`}>
                            {isAr ? categoryInfo.labelAr : categoryInfo.labelFr}
                          </span>

                          <span className={`text-[9px] px-2 py-0.5 rounded-full border font-bold ${priorityInfo.color}`}>
                            {isAr ? priorityInfo.labelAr : priorityInfo.labelFr}
                          </span>
                        </div>

                        {task.note && (
                          <p className="text-[11px] text-neutral-400 leading-relaxed font-sans">
                            {task.note}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions: Inject Note to Script & Delete */}
                    <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {onInjectNoteToScript && (
                        <button
                          type="button"
                          onClick={() => onInjectNoteToScript(`[ملاحظة أداء: ${task.title}] `)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-500/10 hover:bg-amber-500/25 text-amber-300 border border-amber-500/20 transition-all flex items-center gap-1"
                          title={isAr ? 'إدراج هذه الملاحظة كتوجيه صوتي في المخطوطة' : 'Injecter dans le script'}
                        >
                          <Tag className="w-3 h-3 text-amber-400" />
                          <span>{isAr ? 'إدراج بالنص' : 'Injecter'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeleteTask(task.id)}
                        className="p-1 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                        title={isAr ? 'حذف المهمة' : 'Supprimer'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
