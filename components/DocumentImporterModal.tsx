import React, { useState, useRef } from 'react';
import { documentParserService, ParsedDocumentResult } from '../services/documentParserService';
import { 
  Upload, FileText, FileCode, Check, AlertCircle, 
  Sparkles, X, ChevronRight, RefreshCw, FileCheck2, 
  Clock, Hash, AlignLeft, Eye, Trash2
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface DocumentImporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyExtractedText: (text: string, appendMode: boolean) => void;
  language?: 'ar' | 'fr';
}

export const DocumentImporterModal: React.FC<DocumentImporterModalProps> = ({
  isOpen,
  onClose,
  onApplyExtractedText,
  language = 'ar'
}) => {
  const isAr = language === 'ar';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<ParsedDocumentResult | null>(null);
  const [previewText, setPreviewText] = useState<string>('');
  const [appendMode, setAppendMode] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleProcessFile = async (file: File) => {
    setErrorMsg(null);
    setIsProcessing(true);

    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (!['pdf', 'docx', 'html', 'htm', 'txt'].includes(ext || '')) {
        throw new Error(isAr 
          ? 'نوع الملف غير مدعوم. يرجى اختيار ملف بصيغة PDF أو DOCX أو HTML أو TXT.'
          : 'Format non supporté. Veuillez choisir un fichier PDF, DOCX, HTML ou TXT.');
      }

      const result = await documentParserService.parseDocument(file);
      setParsedResult(result);
      setPreviewText(result.extractedText);
    } catch (err: any) {
      console.error('Error importing document:', err);
      setErrorMsg(err.message || (isAr ? 'حدث خطأ أثناء معالجة المستند.' : 'Erreur lors du traitement du document.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleApply = () => {
    if (!previewText.trim()) return;
    onApplyExtractedText(previewText, appendMode);
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    onClose();
  };

  const getFormatBadge = (type: string) => {
    switch (type) {
      case 'PDF':
        return <span className="px-2 py-0.5 rounded-md bg-red-500/20 text-red-300 border border-red-500/30 font-mono text-[10px] font-bold">PDF</span>;
      case 'DOCX':
        return <span className="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-500/30 font-mono text-[10px] font-bold">DOCX Word</span>;
      case 'HTML':
      case 'HTM':
        return <span className="px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-300 border border-orange-500/30 font-mono text-[10px] font-bold">HTML Web</span>;
      default:
        return <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono text-[10px] font-bold">TXT النصي</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="w-full max-w-2xl bg-neutral-900 border border-white/15 rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-start"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between bg-black/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-black flex items-center justify-center font-bold shadow-lg">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-white">
                  {isAr ? 'استيراد مستند نصي ذكي' : 'Importateur Intelligent de Documents'}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  PDF • DOCX • HTML • TXT
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                {isAr 
                  ? 'رفع المستندات وتصفية الهوامش وتحديث المسودة الأصلية بنقرة واحدة' 
                  : 'Extraction, assainissement et injection automatique dans le brouillon'}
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
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* File Upload Zone */}
          {!parsedResult && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`p-8 border-2 border-dashed rounded-3xl transition-all flex flex-col items-center justify-center text-center cursor-pointer space-y-3 ${
                isDragging
                  ? 'border-amber-400 bg-amber-500/10 scale-[1.01]'
                  : 'border-white/15 hover:border-amber-400/50 bg-neutral-950/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.html,.htm,.txt"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shadow-inner">
                {isProcessing ? (
                  <div className="w-7 h-7 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <FileText className="w-7 h-7" />
                )}
              </div>

              <div>
                <p className="text-sm font-bold text-white">
                  {isProcessing
                    ? (isAr ? 'جاري قراءة واستخراج وتصفية نصوص المستند...' : 'Analyse et extraction en cours...')
                    : (isAr ? 'اضغط لاختيار ملف من جهازك أو اسحبه وأفلته هنا' : 'Cliquez pour sélectionner un fichier ou glissez-le ici')}
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  {isAr 
                    ? 'يدعم ملفات: PDF (مستندات رقمية)، DOCX (وورد)، HTML (صفحات ويب)، و TXT (نصوص)' 
                    : 'Formats supportés : PDF, Word (.docx), HTML et texte brut (.txt)'}
                </p>
              </div>

              {/* Supported format badges */}
              <div className="flex items-center gap-2 pt-2 flex-wrap justify-center">
                <span className="px-2.5 py-1 rounded-xl bg-red-500/10 text-red-300 border border-red-500/20 text-xs font-mono font-bold flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> PDF
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-blue-500/10 text-blue-300 border border-blue-500/20 text-xs font-mono font-bold flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> DOCX
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-orange-500/10 text-orange-300 border border-orange-500/20 text-xs font-mono font-bold flex items-center gap-1">
                  <FileCode className="w-3.5 h-3.5" /> HTML
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 text-xs font-mono font-bold flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> TXT
                </span>
              </div>
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-bold flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Parsed Result Preview & Verification */}
          {parsedResult && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Document Metadata Strip */}
              <div className="p-3.5 rounded-2xl bg-neutral-950 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <FileCheck2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white truncate max-w-[220px]">
                        {parsedResult.fileName}
                      </span>
                      {getFormatBadge(parsedResult.fileType)}
                    </div>
                    <span className="text-[10px] text-neutral-500 font-mono">
                      {(parsedResult.fileSizeBytes / 1024).toFixed(1)} KB
                    </span>
                  </div>
                </div>

                {/* Metrics */}
                <div className="flex items-center gap-3 text-xs font-mono text-neutral-400 bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
                  <span className="flex items-center gap-1 text-amber-300" title={isAr ? 'عدد الكلمات' : 'Mots'}>
                    <Hash className="w-3.5 h-3.5" />
                    <strong>{parsedResult.wordCount}</strong> {isAr ? 'كلمة' : 'mots'}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-cyan-300" title={isAr ? 'وقت الإلقاء التقديري' : 'Temps estimé'}>
                    <Clock className="w-3.5 h-3.5" />
                    ~{parsedResult.estimatedReadingMinutes} {isAr ? 'د' : 'min'}
                  </span>
                </div>
              </div>

              {/* Cleaning notes if any */}
              {parsedResult.cleanedNotes && parsedResult.cleanedNotes.length > 0 && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{parsedResult.cleanedNotes.join(' ')}</span>
                </div>
              )}

              {/* Text Preview Box */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-neutral-400">
                  <span className="flex items-center gap-1 font-bold text-white">
                    <AlignLeft className="w-3.5 h-3.5 text-amber-400" />
                    {isAr ? 'معاينة النص المستخرج بعد التنقية والتصفية:' : 'Aperçu du texte assaini :'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setParsedResult(null);
                      setPreviewText('');
                    }}
                    className="text-[11px] text-neutral-400 hover:text-red-400 transition-colors flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{isAr ? 'اختيار ملف آخر' : 'Changer de fichier'}</span>
                  </button>
                </div>

                <textarea
                  rows={8}
                  value={previewText}
                  onChange={(e) => setPreviewText(e.target.value)}
                  className="w-full p-3.5 rounded-2xl bg-neutral-950 border border-white/10 text-xs text-neutral-200 leading-relaxed font-sans focus:outline-none focus:border-amber-500/50 resize-y"
                  placeholder={isAr ? 'محتوى النص...' : 'Contenu du texte...'}
                />
              </div>

              {/* Append or Replace Switch */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-950/80 border border-white/5 text-xs">
                <span className="text-neutral-300 font-bold">
                  {isAr ? 'طريقة إدراج النص في المسودة:' : 'Mode d\'insertion :'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAppendMode(false)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all text-xs ${
                      !appendMode
                        ? 'bg-amber-400 text-black shadow-sm font-extrabold'
                        : 'bg-white/5 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {isAr ? 'استبدال المسودة بالكامل' : 'Remplacer tout'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAppendMode(true)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all text-xs ${
                      appendMode
                        ? 'bg-amber-400 text-black shadow-sm font-extrabold'
                        : 'bg-white/5 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {isAr ? 'إلحاق في نهاية المسودة' : 'Ajouter à la fin'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-white/10 bg-black/40 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white text-xs font-bold transition-all"
          >
            {isAr ? 'إلغاء' : 'Annuler'}
          </button>

          {parsedResult && (
            <button
              type="button"
              onClick={handleApply}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black font-extrabold text-xs shadow-lg shadow-amber-500/20 flex items-center gap-1.5 transition-all active:scale-95"
            >
              <Check className="w-4 h-4" />
              <span>{isAr ? 'تحديث المسودة الأصلية بهذا النص' : 'Mettre à jour le brouillon'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
