import React, { useState, useRef, useEffect } from 'react';
import { 
  PHONETIC_PRESETS, PhoneticPreset, 
  ExtractedPhoneticItem, phoneticService 
} from '../services/phoneticService';
import { 
  Mic, Sparkles, X, Check, Volume2, Plus, 
  BookOpen, HelpCircle, AlertCircle, Trash2, 
  Languages, ArrowRight, CornerDownLeft, Edit3, 
  Stethoscope, Atom, UserCheck, Cpu, Play, Pause
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface PhoneticEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentText: string;
  onApplyPhoneticUpdate: (updatedText: string, appliedMessage: string) => void;
  language?: 'ar' | 'fr';
}

export const PhoneticEditorModal: React.FC<PhoneticEditorModalProps> = ({
  isOpen,
  onClose,
  currentText,
  onApplyPhoneticUpdate,
  language = 'ar'
}) => {
  const isAr = language === 'ar';
  const phoneticInputRef = useRef<HTMLInputElement | null>(null);

  // Form states
  const [originalWord, setOriginalWord] = useState<string>('');
  const [phoneticSpelling, setPhoneticSpelling] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'medical' | 'science' | 'names' | 'tech'>('all');
  const [previewSpeechPlaying, setPreviewSpeechPlaying] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Detected phonetic items in the text
  const detectedItems = React.useMemo(() => {
    return phoneticService.extractPhoneticAnnotations(currentText);
  }, [currentText]);

  // Harakat diacritics keyboard
  const DIACRITICS = [
    { char: '\u064E', name: 'فَتْحَة (a)', label: 'َ' },
    { char: '\u064F', name: 'ضَمَّة (u)', label: 'ُ' },
    { char: '\u0650', name: 'كَسْرَة (i)', label: 'ِ' },
    { char: '\u0651', name: 'شَدَّة (shaddah)', label: 'ّ' },
    { char: '\u0652', name: 'سُكُون (sukun)', label: 'ْ' },
    { char: '\u064B', name: 'تَنْوِين فَتْح', label: 'ً' },
    { char: '\u064C', name: 'تَنْوِين ضَمّ', label: 'ٌ' },
    { char: '\u064D', name: 'تَنْوِين كَسْر', label: 'ٍ' },
  ];

  if (!isOpen) return null;

  // Insert diacritic at cursor
  const handleInsertDiacritic = (char: string) => {
    const input = phoneticInputRef.current;
    if (!input) {
      setPhoneticSpelling(prev => prev + char);
      return;
    }

    const start = input.selectionStart || 0;
    const end = input.selectionEnd || 0;
    const updated = phoneticSpelling.substring(0, start) + char + phoneticSpelling.substring(end);
    setPhoneticSpelling(updated);

    setTimeout(() => {
      input.focus();
      input.setSelectionRange(start + 1, start + 1);
    }, 10);
  };

  // Load a preset into form
  const handleSelectPreset = (preset: PhoneticPreset) => {
    setOriginalWord(preset.original);
    setPhoneticSpelling(preset.phonetic);
  };

  // Apply to text
  const handleApplyToText = () => {
    if (!originalWord.trim() || !phoneticSpelling.trim()) return;

    const { updatedText, count } = phoneticService.applyPhoneticAnnotation(
      currentText,
      originalWord.trim(),
      phoneticSpelling.trim()
    );

    if (count === 0) {
      setToastMessage(isAr ? `الكلمة "${originalWord}" غير موجودة في النص` : `Mot "${originalWord}" introuvable dans le texte`);
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    const msg = isAr 
      ? `تم تعديل نطق "${originalWord}" إلى: (${phoneticSpelling}) في ${count} موضع.`
      : `Prononciation de "${originalWord}" modifiée en: (${phoneticSpelling}).`;

    onApplyPhoneticUpdate(updatedText, msg);
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
    confetti({ particleCount: 35, spread: 50, origin: { y: 0.7 } });

    // Reset inputs
    setOriginalWord('');
    setPhoneticSpelling('');
  };

  // Remove existing annotation
  const handleRemoveExisting = (item: ExtractedPhoneticItem) => {
    const updated = phoneticService.removePhoneticAnnotation(currentText, item.originalWord);
    const msg = isAr 
      ? `تم إلغاء النطق الصوتي لكلمة "${item.originalWord}"` 
      : `Annotation retirée pour "${item.originalWord}"`;
    onApplyPhoneticUpdate(updated, msg);
  };

  // Quick Speech preview using Web Speech Synthesis
  const handleTestSpeech = (wordToSpeak: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    if (previewSpeechPlaying === wordToSpeak) {
      setPreviewSpeechPlaying(null);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(wordToSpeak);
    utterance.lang = /[a-zA-Z]/.test(wordToSpeak) ? 'fr-FR' : 'ar-SA';
    utterance.rate = 0.9;
    utterance.onend = () => setPreviewSpeechPlaying(null);
    utterance.onerror = () => setPreviewSpeechPlaying(null);

    setPreviewSpeechPlaying(wordToSpeak);
    window.speechSynthesis.speak(utterance);
  };

  const filteredPresets = selectedCategory === 'all'
    ? PHONETIC_PRESETS
    : PHONETIC_PRESETS.filter(p => p.category === selectedCategory);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="w-full max-w-3xl bg-neutral-900 border border-white/15 rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-start"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between bg-black/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 text-black flex items-center justify-center font-bold shadow-lg">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-white">
                  {isAr ? 'محرر تعديل النطق الصوتي (Phonetic Editor)' : 'Éditeur Phonétique de Précision'}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  {isAr ? 'ضبط الكلمات الصعبة بالحركات بين قوسين' : 'Prononciation Guidée'}
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                {isAr 
                  ? 'اكتب النطق الصحيح للأسماء والمصطلحات العلمية بين قوسين ليقرأها نموذج الذكاء الاصطناعي بدقة تامة' 
                  : 'Guidez la synthèse vocale Gemini pour les termes scientifiques et noms complexes'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Notification Toast */}
          {toastMessage && (
            <div className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* Quick Explanation Banner */}
          <div className="p-3.5 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 text-xs text-neutral-300 flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-cyan-300">
                {isAr ? 'كيف تعمل ميزة تعديل النطق الصوتي؟' : 'Comment fonctionne le guidage phonétique ?'}
              </p>
              <p className="text-[11px] text-neutral-400 leading-relaxed">
                {isAr 
                  ? 'عند كتابة كلمة صعبة متبوعة بنطقها الصوتي بالحركات بين قوسين مثل: "الكورتيزول (الكُورْتِيزُول)" أو "ChatGPT (تْشَاتْ جِي بِي تِي)"، يتعرف استوديو HFD تلقائياً على القوسين ويوجه محرك الذكاء الاصطناعي لنطق الكلمة الصوتية بدقة دون قراءة الأقواس أو تكرار الكلمة.'
                  : 'En annotant un terme difficile avec sa phonétique entre parenthèses comme "Terme (phonétique)", le studio ordonne à l\'IA de prononcer la version phonétique exacte sans énoncer les parenthèses.'}
              </p>
            </div>
          </div>

          {/* Active Phonetic Form Builder */}
          <div className="p-4 rounded-3xl bg-neutral-950 border border-white/10 space-y-4">
            <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
              <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
              {isAr ? 'إضافة / تعديل نطق كلمة أو مصطلح:' : 'Ajouter ou modifier une prononciation :'}
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Field 1: Original Term */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-300">
                  {isAr ? '1. الكلمة أو المصطلح الأصلي في النص:' : '1. Mot ou terme original :'}
                </label>
                <input
                  type="text"
                  value={originalWord}
                  onChange={(e) => setOriginalWord(e.target.value)}
                  placeholder={isAr ? "مثال: الكورتيزول أو DNA أو Schrödinger" : "Ex: Cortisol, DNA..."}
                  className="w-full p-3 rounded-xl bg-neutral-900 border border-white/10 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-400 font-medium"
                />
              </div>

              {/* Field 2: Phonetic Spelling in Parentheses */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-neutral-300">
                    {isAr ? '2. النطق الصوتي الصحيح (بالحركات):' : '2. Prononciation phonétique :'}
                  </label>
                  {phoneticSpelling && (
                    <button
                      type="button"
                      onClick={() => handleTestSpeech(phoneticSpelling)}
                      className="text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
                      title={isAr ? 'استماع تجريبي للفظ' : 'Écouter'}
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>{isAr ? 'استماع' : 'Écouter'}</span>
                    </button>
                  )}
                </div>
                <input
                  ref={phoneticInputRef}
                  type="text"
                  value={phoneticSpelling}
                  onChange={(e) => setPhoneticSpelling(e.target.value)}
                  placeholder={isAr ? "مثال: الكُورْتِيزُول أو دِي إِنْ إِيه" : "Ex: Al-kourtizoul..."}
                  className="w-full p-3 rounded-xl bg-neutral-900 border border-white/10 text-xs text-cyan-300 font-bold placeholder-neutral-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            {/* Diacritics Quick Toolbar (أزرار التشكيل السريع) */}
            <div className="space-y-1.5 pt-1 border-t border-white/5">
              <span className="text-[10px] font-bold text-neutral-400">
                {isAr ? 'شريط الحركات والتشكيل السريع (انقر لإضافة الحركة):' : 'Clavier diacritique rapide (Harakat) :'}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {DIACRITICS.map((d, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleInsertDiacritic(d.char)}
                    className="h-8 min-w-[36px] px-2 rounded-xl bg-white/5 hover:bg-cyan-500 hover:text-black text-cyan-300 border border-white/10 text-sm font-bold transition-all shadow-sm active:scale-95"
                    title={d.name}
                  >
                    <span>{d.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Real-time Result Preview & Action Button */}
            <div className="p-3 rounded-2xl bg-neutral-900/80 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-neutral-400">{isAr ? 'الشكل في السيناريو:' : 'Format final :'}</span>
                <span className="text-xs font-mono text-cyan-300 bg-black/60 px-2.5 py-1 rounded-lg border border-cyan-500/20">
                  {originalWord.trim() ? `${originalWord.trim()} (${phoneticSpelling.trim() || '...'})` : (isAr ? 'الكلمة (النُّطْق_الصَّوْتِي)' : 'Mot (phonétique)')}
                </span>
              </div>

              <button
                type="button"
                onClick={handleApplyToText}
                disabled={!originalWord.trim() || !phoneticSpelling.trim()}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-black font-extrabold text-xs shadow-md transition-all active:scale-95 disabled:opacity-40 flex items-center justify-center gap-1.5 self-end sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'تطبيق وتحديث في النص' : 'Insérer dans le script'}</span>
              </button>
            </div>
          </div>

          {/* Currently Detected Phonetic Annotations in Active Text */}
          {detectedItems.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-neutral-300">
                <span className="font-bold flex items-center gap-1.5 text-white">
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  {isAr ? 'الكلمات والمصطلحات المضبوطة صوتياً حالياً في النص:' : 'Termes phonétiques détectés dans le texte :'}
                </span>
                <span className="font-mono text-[10px] text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/30">
                  {detectedItems.length} {isAr ? 'مصطلح' : 'termes'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {detectedItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-2xl bg-neutral-950 border border-white/10 flex items-center justify-between gap-2 group hover:border-cyan-500/40 transition-all"
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => handleTestSpeech(item.phoneticSpelling)}
                        className="p-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 transition-colors shrink-0"
                        title={isAr ? 'استماع للنطق' : 'Écouter'}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="truncate">
                        <span className="text-xs font-bold text-white mr-1.5">{item.originalWord}</span>
                        <span className="text-xs font-mono text-cyan-300 bg-black/40 px-1.5 py-0.5 rounded">
                          ({item.phoneticSpelling})
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setOriginalWord(item.originalWord);
                          setPhoneticSpelling(item.phoneticSpelling);
                        }}
                        className="p-1 rounded-lg hover:bg-white/10 text-neutral-400 hover:text-white transition-colors"
                        title={isAr ? 'تعديل' : 'Modifier'}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveExisting(item)}
                        className="p-1 rounded-lg hover:bg-red-500/20 text-neutral-400 hover:text-red-300 transition-colors"
                        title={isAr ? 'إزالة النطق' : 'Supprimer'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Preset Library for Scientific & Foreign Names */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                {isAr ? 'مكتبة المصطلحات والأسماء الجاهزة (جاهزة للنقر):' : 'Bibliothèque de termes et noms fréquents :'}
              </span>
              <span className="text-[10px] text-neutral-500">
                {isAr ? 'اختر أي مصطلح لتعبئته فوراً' : 'Cliquez pour charger'}
              </span>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-all ${
                  selectedCategory === 'all'
                    ? 'bg-amber-400 text-black border-amber-300 font-extrabold'
                    : 'bg-white/5 text-neutral-400 hover:text-white border-white/10'
                }`}
              >
                {isAr ? 'الكل' : 'Tous'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedCategory('medical')}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-all flex items-center gap-1 ${
                  selectedCategory === 'medical'
                    ? 'bg-amber-400 text-black border-amber-300 font-extrabold'
                    : 'bg-white/5 text-neutral-400 hover:text-white border-white/10'
                }`}
              >
                <Stethoscope className="w-3 h-3" />
                <span>{isAr ? 'طب وبيولوجيا' : 'Médical'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedCategory('science')}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-all flex items-center gap-1 ${
                  selectedCategory === 'science'
                    ? 'bg-amber-400 text-black border-amber-300 font-extrabold'
                    : 'bg-white/5 text-neutral-400 hover:text-white border-white/10'
                }`}
              >
                <Atom className="w-3 h-3" />
                <span>{isAr ? 'علوم وفيزياء' : 'Sciences'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedCategory('names')}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-all flex items-center gap-1 ${
                  selectedCategory === 'names'
                    ? 'bg-amber-400 text-black border-amber-300 font-extrabold'
                    : 'bg-white/5 text-neutral-400 hover:text-white border-white/10'
                }`}
              >
                <UserCheck className="w-3 h-3" />
                <span>{isAr ? 'أسماء أعلام' : 'Noms propres'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedCategory('tech')}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-all flex items-center gap-1 ${
                  selectedCategory === 'tech'
                    ? 'bg-amber-400 text-black border-amber-300 font-extrabold'
                    : 'bg-white/5 text-neutral-400 hover:text-white border-white/10'
                }`}
              >
                <Cpu className="w-3 h-3" />
                <span>{isAr ? 'تقنية وAI' : 'Tech'}</span>
              </button>
            </div>

            {/* Presets Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[220px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-white/10">
              {filteredPresets.map((preset) => (
                <div
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset)}
                  className="p-2.5 rounded-2xl bg-neutral-950 border border-white/10 hover:border-cyan-400/50 hover:bg-neutral-900 transition-all cursor-pointer flex flex-col justify-between space-y-1.5 group shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-white group-hover:text-cyan-300 transition-colors">
                      {preset.original}
                    </span>
                    <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20">
                      ({preset.phonetic})
                    </span>
                  </div>

                  <p className="text-[10px] text-neutral-400 line-clamp-1">
                    {isAr ? preset.descriptionAr : preset.descriptionFr}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 bg-black/40 flex items-center justify-between gap-3">
          <p className="text-[10px] text-neutral-500 font-mono hidden sm:block">
            {isAr ? '✨ يتم تمرير النطق المضبوط آلياً إلى نموذج توليد الصوت Gemini' : 'Intégré au pipeline de synthèse Gemini'}
          </p>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition-all ml-auto"
          >
            {isAr ? 'إغلاق المحرر' : 'Fermer'}
          </button>
        </div>
      </div>
    </div>
  );
};
