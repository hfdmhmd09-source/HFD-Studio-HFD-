import React, { useEffect, useRef, useState } from 'react';
import { proofreadText, splitForProofread } from '../services/textProofreadService';
import { smartDiacritize, resetSmartRead, isGeminiDown } from '../services/smartReadService';
import { cleanTextPure } from '../services/textCleanService';
import { summarizeText, SummarizeLevel } from '../services/textSummarizeService';
import { saveText, listTexts, deleteText, stamp, isDestructiveChange, SavedText } from '../services/textBackupStore';
import { saveFile } from '../services/fileSaveService';
import { friendlyError } from '../services/friendlyError';

type Props = {
  value: string;
  onChange: (v: string) => void;
  isDarkMode: boolean;
  lang: string;
  isEducationMode?: boolean;
  onToggleEducation?: () => void;
  children?: React.ReactNode;
};

const L: Record<string, Record<string, string>> = {
  ar: { undo: 'تراجع', redo: 'إعادة', clean: 'تنقية', expand: 'تكبير', close: 'إغلاق', tashkeel: 'حذف التشكيل', emoji: 'حذف الإيموجي', inline: 'حذف التوقيتات داخل النص (مثل 00:04)', done: 'تمت التنقية ✓', same: 'النص نظيف أصلاً', words: 'كلمة', read: 'قراءة', stop: 'إيقاف', noTts: 'القراءة الصوتية غير متاحة في هذا المتصفح', proof: 'تدقيق', proofTitle: 'التدقيق النحوي والإملائي', proofBusy: 'جارٍ التدقيق', cancel: 'إلغاء', accept: 'قبول', reject: 'رفض', changedOf: 'جزء تم تعديله من', skippedN: 'جزء تُرك كما هو للأمان', proofErr: 'تعذّر التدقيق', proofNone: 'لا توجد أخطاء تحتاج تصحيحاً ✓', save: 'حفظ', saved: 'تم حفظ الملف ✓', smartRead: 'قراءة ذكية', readSelected: 'قراءة المحدد', diacritizing: 'جارٍ التشكيل والقراءة...' },
  fr: { undo: 'Annuler', redo: 'Rétablir', clean: 'Nettoyer', expand: 'Agrandir', close: 'Fermer', tashkeel: 'Retirer les voyelles (tashkeel)', emoji: 'Retirer les emojis', inline: 'Retirer les minutages dans le texte (ex. 00:04)', done: 'Texte nettoyé ✓', same: 'Le texte est déjà propre', words: 'mots', read: 'Lire', stop: 'Arrêter', noTts: 'Lecture vocale indisponible sur ce navigateur', proof: 'Corriger', proofTitle: 'Correction grammaticale et orthographique', proofBusy: 'Correction en cours', cancel: 'Annuler', accept: 'Accepter', reject: 'Refuser', changedOf: 'partie(s) modifiée(s) sur', skippedN: 'partie(s) laissée(s) telles quelles par sécurité', proofErr: 'Correction impossible', proofNone: 'Aucune faute à corriger ✓', save: 'Enregistrer', saved: 'Fichier enregistré ✓', smartRead: 'Lecture intelligente', readSelected: 'Lire la sélection', diacritizing: 'Préparation vocale...' },
  en: { undo: 'Undo', redo: 'Redo', clean: 'Clean', expand: 'Expand', close: 'Close', tashkeel: 'Remove diacritics', emoji: 'Remove emojis', inline: 'Remove timestamps inside text (e.g. 00:04)', done: 'Text cleaned ✓', same: 'Text is already clean', words: 'words', read: 'Read', stop: 'Stop', noTts: 'Speech is not available in this browser', proof: 'Proofread', proofTitle: 'Grammar and spelling check', proofBusy: 'Proofreading', cancel: 'Cancel', accept: 'Accept', reject: 'Reject', changedOf: 'part(s) changed out of', skippedN: 'part(s) kept as-is for safety', proofErr: 'Proofreading failed', proofNone: 'No errors to fix ✓', save: 'Save', saved: 'File saved ✓', smartRead: 'Smart Read', readSelected: 'Read Selected', diacritizing: 'Diacritizing & reading...' },
};

const L2: Record<string, Record<string, string>> = {
  ar: { library: 'مكتبة النصوص', saveLib: 'حفظ في المكتبة', exportTxt: 'تصدير ملف txt', copyAll: 'نسخ إلى الحافظة', titlePh: 'عنوان (اختياري)', mySaved: 'نصوصي المحفوظة', restore: 'استرجاع', del: 'حذف', confirmDel: 'تأكيد الحذف؟', empty: 'لا توجد نصوص محفوظة بعد', savedLib: 'حُفظ في المكتبة ✓', copied: 'تم النسخ ✓', auto: 'نسخة تلقائية', emptyText: 'النص فارغ', chars: 'حرف', exported: 'تم التصدير ✓' },
  fr: { library: 'Bibliothèque de textes', saveLib: 'Enregistrer dans la bibliothèque', exportTxt: 'Exporter en .txt', copyAll: 'Copier dans le presse-papiers', titlePh: 'Titre (facultatif)', mySaved: 'Mes textes enregistrés', restore: 'Restaurer', del: 'Supprimer', confirmDel: 'Confirmer ?', empty: 'Aucun texte enregistré', savedLib: 'Enregistré ✓', copied: 'Copié ✓', auto: 'Copie automatique', emptyText: 'Texte vide', chars: 'car.', exported: 'Exporté ✓' },
  en: { library: 'Text library', saveLib: 'Save to library', exportTxt: 'Export .txt file', copyAll: 'Copy to clipboard', titlePh: 'Title (optional)', mySaved: 'My saved texts', restore: 'Restore', del: 'Delete', confirmDel: 'Confirm?', empty: 'No saved texts yet', savedLib: 'Saved ✓', copied: 'Copied ✓', auto: 'Auto backup', emptyText: 'Text is empty', chars: 'chars', exported: 'Exported ✓' },
};

function downloadTxt(content: string): void {
  saveFile({
    blob: String.fromCharCode(0xfeff) + content,
    baseName: 'HFD_' + stamp(),
    kind: 'text',
    ext: 'txt',
    mimeType: 'text/plain;charset=utf-8'
  }).catch(() => {});
}

const L3: Record<string, Record<string, string>> = {
  ar: { sum: 'اختصار', sumTitle: 'اختصار النص', sumLight: 'خفيف (يُبقي ~75%)', sumMedium: 'متوسط (يُبقي ~50%)', sumStrong: 'قوي (يُبقي ~25%)', sumKeep: 'إبقاء الآيات والأحاديث والأرقام والأسماء كما هي', sumStart: 'ابدأ الاختصار', sumBusy: 'جارٍ الاختصار', sumBefore: 'قبل', sumAfter: 'بعد', sumErr: 'تعذّر الاختصار الآن (الحصة أو الاتصال)، حاول لاحقاً', sumNone: 'لم يُغيَّر النص (الناتج غير صالح)', readingPart: 'تقرأ الآن مقطع', smartFallback: 'تعذّر التشكيل الذكي (الحصة أو الاتصال)، تُقرأ بالقاموس المحلي' },
  fr: { sum: 'Résumer', sumTitle: 'Résumé du texte', sumLight: 'Léger (garde ~75%)', sumMedium: 'Moyen (garde ~50%)', sumStrong: 'Fort (garde ~25%)', sumKeep: 'Garder versets, hadiths, chiffres et noms tels quels', sumStart: 'Lancer le résumé', sumBusy: 'Résumé en cours', sumBefore: 'Avant', sumAfter: 'Après', sumErr: 'Résumé impossible pour le moment (quota ou connexion)', sumNone: 'Texte inchangé (résultat invalide)', readingPart: 'Lecture, partie', smartFallback: 'Voyellation intelligente indisponible' },
  en: { sum: 'Summarize', sumTitle: 'Summarize text', sumLight: 'Light (keeps ~75%)', sumMedium: 'Medium (keeps ~50%)', sumStrong: 'Strong (keeps ~25%)', sumKeep: 'Keep verses, hadiths, numbers and names as-is', sumStart: 'Start summarizing', sumBusy: 'Summarizing', sumBefore: 'Before', sumAfter: 'After', sumErr: 'Summarizing failed (quota or connection)', sumNone: 'Text unchanged (invalid result)', readingPart: 'Reading part', smartFallback: 'Smart diacritics unavailable' },
};

// تقسيم النص لمقاطع قصيرة للقراءة، عند علامات الترقيم أو الأسطر، وإلا عند آخر مسافة قبل الحد
function splitForSpeech(text: string, max = 400): string[] {
  const out: string[] = [];
  const sents = text.match(/[^.!?؟\n]+[.!?؟]*/g) || [];
  let cur = '';
  const pushLong = (s: string) => {
    let rest = s;
    while (rest.length > max) {
      let cut = rest.lastIndexOf(' ', max);
      if (cut < max * 0.5) cut = max;
      out.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) cur = rest;
  };
  for (const raw of sents) {
    const s = raw.trim();
    if (!s) continue;
    if (cur && cur.length + s.length + 1 > max) {
      out.push(cur);
      cur = '';
    }
    if (s.length > max) {
      if (cur) {
        out.push(cur);
        cur = '';
      }
      pushLong(s);
    } else {
      cur = cur ? cur + ' ' + s : s;
    }
  }
  if (cur) out.push(cur);
  return out;
}

const MAX_HISTORY = 30;

// لون لكل صف (إدخال/تحويل/تنفيذ) وارتفاع موحّد للأزرار؛ لا يمس الأزرار ذات الحالة النشطة (ring-2)
const HFD_CSS = `.hfd-g>*{height:50px!important;min-height:0!important}
.hfd-g [data-r="in"]:not(.ring-2){background:color-mix(in srgb,#0891b2 22%,transparent)!important;border-color:#0891b2!important}
.hfd-g [data-r="tr"]:not(.ring-2){background:color-mix(in srgb,#8b5cf6 22%,transparent)!important;border-color:#8b5cf6!important}
.hfd-g [data-r="ex"]:not(.ring-2){background:color-mix(in srgb,#f59e0b 22%,transparent)!important;border-color:#f59e0b!important}`;

const TextEditToolbar: React.FC<Props> = ({ value, onChange, isDarkMode, lang, isEducationMode, onToggleEducation, children }) => {
  const t = { ...(L[lang] || L.ar), ...(L2[lang] || L2.ar), ...(L3[lang] || L3.ar) };
  const past = useRef<string[]>([]);
  const future = useRef<string[]>([]);
  const last = useRef<string>(value);
  const valueRef = useRef<string>(value);
  valueRef.current = value;
  const timer = useRef<number | undefined>(undefined);
  const noteTimer = useRef<number | undefined>(undefined);
  const speakId = useRef(0);
  const cancelProof = useRef(false);
  const [, force] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [fontSize, setFontSize] = useState(22);
  const [optTashkeel, setOptTashkeel] = useState(false);
  const [optEmoji, setOptEmoji] = useState(false);
  const [optInline, setOptInline] = useState(true);
  const [optSmartRead, setOptSmartRead] = useState(true);
  const [showOpts, setShowOpts] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState<string>(() => { try { return localStorage.getItem('hfd-read-voice') || ''; } catch { return ''; } });
  const [rate, setRate] = useState<number>(() => { try { const r = parseFloat(localStorage.getItem('hfd-read-rate') || ''); return r >= 0.5 && r <= 2 ? r : 1; } catch { return 1; } });
  useEffect(() => {
    const synth: any = (window as any).speechSynthesis;
    if (!synth || !synth.getVoices) return;
    const load = () => setVoices(synth.getVoices() || []);
    load();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', load);
    return () => { if (synth.removeEventListener) synth.removeEventListener('voiceschanged', load); };
  }, []);
  const [note, setNote] = useState('');
  const cancelSum = useRef(false);
  const [sumOpen, setSumOpen] = useState(false);
  const [sumLevel, setSumLevel] = useState<SummarizeLevel>('medium');
  const [sumKeep, setSumKeep] = useState(true);
  const [sum, setSum] = useState<null | { busy: boolean; progress: string; fixed: string; before: number; after: number; skipped: number }>(null);
  const [libOpen, setLibOpen] = useState(false);
  const [libItems, setLibItems] = useState<SavedText[]>([]);
  const [libTitle, setLibTitle] = useState('');
  const [confirmDelId, setConfirmDelId] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [readInfo, setReadInfo] = useState('');
  const [selText, setSelText] = useState('');
  const [proof, setProof] = useState<null | { busy: boolean; progress: string; fixed: string; changed: number; total: number; skipped: number }>(null);

  const commitNow = () => {
    window.clearTimeout(timer.current);
    if (valueRef.current !== last.current) {
      // نسخة احتياطية تلقائية للنص السابق إذا كان التغيّر قد يُتلفه (مسح، لصق فوقه، ترجمة...)
      if (isDestructiveChange(last.current, valueRef.current)) {
        saveText(last.current, 'auto');
      }
      past.current.push(last.current);
      if (past.current.length > MAX_HISTORY) past.current.shift();
      future.current = [];
      last.current = valueRef.current;
    }
  };

  useEffect(() => {
    if (value === last.current) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      commitNow();
      force((n) => n + 1);
    }, 700);
  }, [value]);

  useEffect(() => () => {
    window.clearTimeout(timer.current);
    window.clearTimeout(noteTimer.current);
    cancelProof.current = true;
    cancelSum.current = true;
    speakId.current++;
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }, []);

  // تتبّع آخر تحديد في مربع النص (يبقى محفوظاً حتى بعد الضغط على الأزرار)
  useEffect(() => {
    const onSel = () => {
      const el = document.activeElement as HTMLTextAreaElement | null;
      if (!el || el.tagName !== 'TEXTAREA') return;
      const a = el.selectionStart;
      const b = el.selectionEnd;
      if (a === null || b === null) return;
      setSelText(a === b ? '' : el.value.substring(a, b));
    };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  }, []);

  // إن تغيّر النص بحيث لم يعد المحدد موجوداً فيه نلغي التحديد المحفوظ
  useEffect(() => {
    setSelText((prev) => (prev && !value.includes(prev) ? '' : prev));
  }, [value]);

  const flash = (m: string) => {
    setNote(m);
    window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNote(''), 2600);
  };
  const reqTxt = (n: number) => (lang === 'ar' ? `≈ ${n} طلب Gemini` : `≈ ${n} Gemini req.`);

  const undo = () => {
    commitNow();
    if (!past.current.length) return;
    const prev = past.current.pop() as string;
    future.current.push(last.current);
    last.current = prev;
    valueRef.current = prev;
    onChange(prev);
    force((n) => n + 1);
  };

  const redo = () => {
    commitNow();
    if (!future.current.length) return;
    const next = future.current.pop() as string;
    past.current.push(last.current);
    last.current = next;
    valueRef.current = next;
    onChange(next);
    force((n) => n + 1);
  };

  const clean = () => {
    commitNow();
    const out = cleanTextPure(valueRef.current, { tashkeel: optTashkeel, emoji: optEmoji, inlineTime: optInline });
    if (out === valueRef.current) {
      flash(t.same);
      force((n) => n + 1);
      return;
    }
    saveText(valueRef.current, 'auto');
    valueRef.current = out;
    onChange(out);
    flash(t.done);
  };

  const refreshLib = async () => {
    setLibItems(await listTexts());
  };

  const openLibrary = async () => {
    commitNow();
    setConfirmDelId(null);
    setLibTitle('');
    setLibOpen(true);
    await refreshLib();
  };

  const saveToLibrary = async () => {
    commitNow();
    if (!valueRef.current.trim()) {
      flash(t.emptyText);
      return;
    }
    const saved = await saveText(valueRef.current, 'manual', libTitle);
    if (!saved) { flash(lang === 'ar' ? '⚠️ تعذّر الحفظ في المكتبة' : lang === 'fr' ? '⚠️ Échec de l’enregistrement' : '⚠️ Could not save to library'); return; }
    setLibTitle('');
    await refreshLib();
    flash(t.savedLib);
  };

  const exportCurrent = () => {
    commitNow();
    if (!valueRef.current.trim()) {
      flash(t.emptyText);
      return;
    }
    downloadTxt(valueRef.current);
    flash(t.exported);
  };

  const copyCurrent = async () => {
    commitNow();
    try {
      await navigator.clipboard.writeText(valueRef.current);
      flash(t.copied);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = valueRef.current;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); flash(t.copied); } catch (e2) { /* ignore */ }
      document.body.removeChild(ta);
    }
  };

  const restoreItem = async (item: SavedText) => {
    commitNow();
    if (valueRef.current.trim() && valueRef.current !== item.text) {
      await saveText(valueRef.current, 'auto');
    }
    valueRef.current = item.text;
    onChange(item.text);
    setLibOpen(false);
    flash(t.restore + ' ✓');
  };

  const removeItem = async (id: string) => {
    if (confirmDelId !== id) {
      setConfirmDelId(id);
      return;
    }
    await deleteText(id);
    setConfirmDelId(null);
    await refreshLib();
  };

  // ---------- القراءة الصوتية (عادية أو ذكية، أو للمحدد) ----------
  const stopSpeak = () => {
    speakId.current++;
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    setSpeaking(false);
    setReadInfo('');
  };

  const speak = async (onlySelected = false) => {
    if (speaking) {
      stopSpeak();
      return;
    }
    const synth: SpeechSynthesis | undefined = (window as any).speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
      flash(t.noTts);
      return;
    }

    // «قراءة» تقرأ كل النص دائماً، و«قراءة المحدد» تقرأ آخر تحديد محفوظ فقط
    const rawTarget = onlySelected ? selText : valueRef.current;
    if (!rawTarget.trim()) { flash(t.emptyText); return; }
    const src = cleanTextPure(rawTarget, { tashkeel: false, emoji: true, inlineTime: true });
    const chunks = splitForSpeech(src, 400);
    if (!chunks.length) return;

    const myId = ++speakId.current;
    setSpeaking(true);
    resetSmartRead();
    synth.cancel();
    const voiceLang = lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-US' : 'ar-SA';
    const smart = optSmartRead && lang === 'ar';

    // تشكيل داخلي للمقطع فقط (لا يُكتب في مربع النص)، ويُجهَّز المقطع التالي أثناء قراءة الحالي
    const prepare = async (chunk: string): Promise<string> => {
      if (!smart) return chunk;
      try {
        const r = await smartDiacritize(chunk);
        return r.text;
      } catch (e) {
        return chunk;
      }
    };

    let warned = false;
    let i = 0;
    let pending = prepare(chunks[0]);
    const next = async () => {
      if (speakId.current !== myId) return;
      if (i >= chunks.length) {
        setSpeaking(false);
        setReadInfo('');
        return;
      }
      const idx = i;
      if (smart && idx === 0) setReadInfo(t.diacritizing);
      const textNow = await pending;
      if (speakId.current !== myId) return;
      i++;
      if (i < chunks.length) pending = prepare(chunks[i]);
      if (smart && isGeminiDown() && !warned) {
        warned = true;
        flash(t.smartFallback);
      }
      setReadInfo(`${t.readingPart} ${idx + 1} / ${chunks.length}`);
      const u = new SpeechSynthesisUtterance(textNow);
      u.lang = voiceLang;
      u.rate = rate;
      const chosenVoice = voices.find((v) => v.voiceURI === voiceURI);
      if (chosenVoice) { u.voice = chosenVoice; u.lang = chosenVoice.lang; }
      u.onend = () => { next(); };
      u.onerror = () => {
        if (speakId.current === myId) {
          setSpeaking(false);
          setReadInfo('');
        }
      };
      synth.speak(u);
    };
    next();
  };

  // ---------- التدقيق النحوي والإملائي ----------
  const startProof = async () => {
    commitNow();
    const src = valueRef.current;
    if (!src.trim()) { flash(t.emptyText); return; }
    stopSpeak();
    cancelProof.current = false;
    flash(reqTxt(splitForProofread(src).filter((p) => p.t.trim()).length));
    setProof({ busy: true, progress: '', fixed: '', changed: 0, total: 0, skipped: 0 });
    try {
      const r = await proofreadText(
        src,
        (done, total) => setProof((p) => (p ? { ...p, progress: `${done}/${total}` } : p)),
        () => cancelProof.current
      );
      if (cancelProof.current) {
        setProof(null);
        return;
      }
      if (r.changed === 0) {
        setProof(null);
        flash(r.skipped ? t.proofErr : t.proofNone);
        return;
      }
      setProof({ busy: false, progress: '', fixed: r.text, changed: r.changed, total: r.total, skipped: r.skipped });
    } catch (e) {
      setProof(null);
      flash(`${t.proofErr} — ${friendlyError(e, lang)}`);
    }
  };

  const acceptProof = () => {
    if (proof && !proof.busy) {
      commitNow();
      saveText(valueRef.current, 'auto');
      valueRef.current = proof.fixed;
      onChange(proof.fixed);
    }
    setProof(null);
  };

  const rejectProof = () => {
    cancelProof.current = true;
    setProof(null);
  };

  // ---------- اختصار النص ----------
  const openSummarize = () => {
    commitNow();
    if (!valueRef.current.trim()) {
      flash(t.emptyText);
      return;
    }
    stopSpeak();
    setSum(null);
    setSumOpen(true);
  };

  const startSummarize = async () => {
    commitNow();
    const src = valueRef.current;
    if (!src.trim()) return;
    cancelSum.current = false;
    setSum({ busy: true, progress: '', fixed: '', before: src.length, after: 0, skipped: 0 });
    try {
      const r = await summarizeText(
        src,
        sumLevel,
        sumKeep,
        (done, total) => setSum((p) => (p ? { ...p, progress: `${done}/${total}` } : p)),
        () => cancelSum.current
      );
      if (cancelSum.current) {
        setSum(null);
        return;
      }
      if (r.after >= r.before) {
        setSum(null);
        setSumOpen(false);
        flash(t.sumNone);
        return;
      }
      setSum({ busy: false, progress: '', fixed: r.text, before: r.before, after: r.after, skipped: r.skipped });
    } catch (e) {
      setSum(null);
      setSumOpen(false);
      flash(t.sumErr);
    }
  };

  const acceptSummary = () => {
    if (sum && !sum.busy) {
      commitNow();
      saveText(valueRef.current, 'auto');
      valueRef.current = sum.fixed;
      onChange(sum.fixed);
    }
    setSum(null);
    setSumOpen(false);
  };

  const closeSummarize = () => {
    cancelSum.current = true;
    setSum(null);
    setSumOpen(false);
  };

  const canUndo = past.current.length > 0 || value !== last.current;
  const canRedo = future.current.length > 0;
  const hasSelection = Boolean(selText.trim());

  const btn = `h-9 px-3 rounded-xl border text-xs font-bold whitespace-nowrap transition-colors disabled:opacity-40 ${
    isDarkMode
      ? 'bg-slate-800 text-slate-100 border-slate-600 hover:bg-slate-700'
      : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
  }`;

  const cell = `flex flex-col items-center justify-center gap-0.5 h-14 min-w-0 rounded-2xl border px-1 text-[11px] leading-tight font-bold text-center break-words transition-colors disabled:opacity-40 ${
    isDarkMode
      ? 'bg-slate-800 text-slate-100 border-slate-600 hover:bg-slate-700 active:bg-slate-700'
      : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200 active:bg-slate-200'
  }`;
  const cellIcon = 'text-lg leading-none';

  const renderButtons = (extra: React.ReactNode = null, cols: 5 | 6 = 5, ordered = false) => (
    <div className="space-y-1.5" onMouseDown={(e) => e.preventDefault()}>
      {speaking && readInfo && (
        <div className={`text-xs font-bold ${isDarkMode ? 'text-purple-300' : 'text-purple-700'}`}>🔊 {readInfo}</div>
      )}
      {hasSelection && (
        <button type="button" className={`${cell} w-full !h-10 !flex-row gap-2 !bg-purple-600 !text-white !border-purple-700`} onClick={() => speak(true)}>
          <span className={cellIcon}>🔊</span>
          <span>{t.readSelected}</span>
        </button>
      )}
      {ordered && <style>{HFD_CSS}</style>}
      <div className={`grid ${ordered || cols === 6 ? 'grid-cols-6' : 'grid-cols-5'} gap-1.5 ${ordered ? 'hfd-g' : ''}`}>
        <button type="button" className={cell} onClick={undo} disabled={!canUndo} style={ordered ? { order: 1 } : undefined}>
          <span className={cellIcon}>↶</span>
          <span>{t.undo}</span>
        </button>
        <button type="button" className={cell} onClick={redo} disabled={!canRedo} style={ordered ? { order: 2 } : undefined}>
          <span className={cellIcon}>↷</span>
          <span>{t.redo}</span>
        </button>
        <button type="button" className={cell} onClick={clean} style={ordered ? { order: 3 } : undefined}>
          <span className={cellIcon}>🧹</span>
          <span>{t.clean}</span>
        </button>
        <button type="button" className={cell} onClick={startProof} disabled={!!proof} style={ordered ? { order: 4 } : undefined}>
          <span className={cellIcon}>✍</span>
          <span>{t.proof}</span>
        </button>
        <button type="button" className={cell} onClick={openSummarize} disabled={!!sum} style={ordered ? { order: 5 } : undefined}>
          <span className={cellIcon}>✂️</span>
          <span>{t.sum}</span>
        </button>
        <button type="button" className={cell} onClick={() => speak(false)} style={ordered ? { order: 11 } : undefined} data-r="in">
          <span className={cellIcon}>{speaking ? '⏹' : '🔊'}</span>
          <span>{speaking ? t.stop : t.read}</span>
        </button>
        <button type="button" className={cell} onClick={openLibrary} style={ordered ? { order: 21 } : undefined} data-r="ex">
          <span className={cellIcon}>💾</span>
          <span>{t.save}</span>
        </button>
        {!expanded && (
          <button type="button" className={cell} onClick={() => setExpanded(true)} style={ordered ? { order: 6 } : undefined}>
            <span className={cellIcon}>⛶</span>
            <span>{t.expand}</span>
          </button>
        )}
        <button type="button" className={cell} onClick={() => setShowOpts((v) => !v)} aria-label="options" style={ordered ? { order: 22 } : undefined} data-r="ex">
          <span className={cellIcon}>⚙</span>
          <span>{lang === 'ar' ? 'خيارات' : 'Options'}</span>
        </button>
        {extra}
        {!expanded && onToggleEducation && (
          <button type="button" className={`${cell} ${isEducationMode ? '!border-amber-500/60 !text-amber-400 ring-2 ring-amber-500/30' : ''}`} onClick={onToggleEducation} style={ordered ? { order: 12 } : undefined} data-r="in"
            title={lang === 'ar' ? 'تفعيل/إلغاء وضع التعليم' : 'Education mode'}>
            <span className={cellIcon}>🎓</span>
            <span>{lang === 'ar' ? 'تعليم' : lang === 'fr' ? 'Éducation' : 'Learn'}</span>
          </button>
        )}
      </div>
    </div>
  );
  const buttons = renderButtons(children, 6, true);

  const opts = showOpts && (
    <div className={`flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
      <label className="flex items-center gap-1.5 cursor-pointer">
        <input type="checkbox" checked={optSmartRead} onChange={(e) => setOptSmartRead(e.target.checked)} />
        ✨ {t.smartRead} ({reqTxt(Math.ceil(value.length / 400))})
      </label>
      <label className="flex items-center gap-1.5 cursor-pointer">
        <input type="checkbox" checked={optInline} onChange={(e) => setOptInline(e.target.checked)} />
        {t.inline}
      </label>
      <label className="flex items-center gap-1.5 cursor-pointer">
        <input type="checkbox" checked={optTashkeel} onChange={(e) => setOptTashkeel(e.target.checked)} />
        {t.tashkeel}
      </label>
      <label className="flex items-center gap-1.5 cursor-pointer">
        <input type="checkbox" checked={optEmoji} onChange={(e) => setOptEmoji(e.target.checked)} />
        {t.emoji}
      </label>
      <div className="w-full flex flex-col gap-1.5">
        <label className="flex items-center gap-2">
          <span className="shrink-0">🎙️ {lang === 'ar' ? 'الصوت' : 'Voice'}</span>
          <select
            value={voiceURI}
            onChange={(e) => { setVoiceURI(e.target.value); try { localStorage.setItem('hfd-read-voice', e.target.value); } catch {} }}
            className="flex-1 min-w-0 rounded-lg border px-2 py-1 text-xs bg-white text-black"
          >
            <option value="">{lang === 'ar' ? 'تلقائي (حسب الجهاز)' : 'Auto'}</option>
            {voices
              .filter((v) => v.lang.toLowerCase().startsWith(lang === 'fr' ? 'fr' : lang === 'en' ? 'en' : 'ar'))
              .map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>
              ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="shrink-0">⏱️ {lang === 'ar' ? 'السرعة' : 'Speed'} {rate.toFixed(1)}x</span>
          <input
            type="range" min="0.5" max="1.5" step="0.1" value={rate} className="flex-1"
            onChange={(e) => { const r = parseFloat(e.target.value); setRate(r); try { localStorage.setItem('hfd-read-rate', String(r)); } catch {} }}
          />
        </label>
        <button
          type="button"
          className="self-start px-3 py-1 rounded-lg border text-xs font-bold"
          onClick={() => {
            const synth: any = (window as any).speechSynthesis;
            if (!synth) return;
            synth.cancel();
            const u = new SpeechSynthesisUtterance(lang === 'fr' ? 'Bonjour, ceci est un test.' : lang === 'en' ? 'Hello, this is a test.' : 'بسم الله الرحمن الرحيم، هذا اختبار للصوت.');
            u.lang = lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-US' : 'ar-SA';
            u.rate = rate;
            const c = voices.find((v) => v.voiceURI === voiceURI);
            if (c) { u.voice = c; u.lang = c.lang; }
            synth.speak(u);
          }}
        >
          🔈 {lang === 'ar' ? 'تجربة الصوت' : 'Test voice'}
        </button>
        {lang === 'ar' && voices.length > 0 && !voices.some((v) => v.lang.toLowerCase().startsWith('ar')) && (
          <div className="text-[11px] opacity-70">لا توجد أصوات عربية على الجهاز: ثبّت بيانات الصوت العربي (Google) من إعدادات الجهاز ← تحويل النص إلى كلام.</div>
        )}
      </div>
    </div>
  );

  const noteEl = note ? (
    <span className={`text-xs font-bold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>{note}</span>
  ) : null;

  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <>
      <div className="space-y-1.5">
        {buttons}
        {opts}
        {noteEl}
      </div>

      {expanded && (
        <div
          className={`fixed inset-0 z-[9999] flex flex-col gap-2 p-3 ${isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-white text-slate-900'}`}
          style={{ height: '100dvh' }}
        >
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            dir="auto"
            className={`flex-1 min-h-0 w-full rounded-2xl border p-3 outline-none resize-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
            style={{ fontSize: `${fontSize}px`, lineHeight: 1.9 }}
          />
          <div className={`text-xs font-mono font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            {wordCount} {t.words} · {value.length} {t.chars}
          </div>
          {opts && <div className="max-h-[35dvh] overflow-auto">{opts}</div>}
          {noteEl}
          {renderButtons(
            <>
              <button type="button" className={cell} onClick={() => setFontSize((v) => Math.max(14, v - 2))}>
                <span className={cellIcon}>A−</span>
              </button>
              <button type="button" className={cell} onClick={() => setFontSize((v) => Math.min(44, v + 2))}>
                <span className={cellIcon}>A+</span>
              </button>
              <button type="button" className={`${cell} col-span-2 !bg-red-600 !text-white !border-red-700`} onClick={() => { commitNow(); setExpanded(false); force((n) => n + 1); }}>
                <span>✕ {t.close}</span>
              </button>
            </>,
            6
          )}
        </div>
      )}

      {libOpen && (
        <div
          className={`fixed inset-0 z-[10001] flex flex-col gap-2 p-3 ${isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-white text-slate-900'}`}
          style={{ height: '100dvh' }}
        >
          <div className="flex items-center justify-between">
            <div className="text-sm font-extrabold">💾 {t.library}</div>
            <button type="button" className={`${btn} !bg-red-600 !text-white !border-red-700`} onClick={() => setLibOpen(false)}>✕ {t.close}</button>
          </div>
          {noteEl}
          <input
            value={libTitle}
            onChange={(e) => setLibTitle(e.target.value)}
            placeholder={t.titlePh}
            className={`w-full h-10 rounded-xl border px-3 text-sm outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
          />
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={`${btn} !bg-emerald-600 !text-white !border-emerald-700`} onClick={saveToLibrary}>📚 {t.saveLib}</button>
            <button type="button" className={btn} onClick={exportCurrent}>📄 {t.exportTxt}</button>
            <button type="button" className={btn} onClick={copyCurrent}>📋 {t.copyAll}</button>
          </div>
          <div className="text-xs font-extrabold mt-1">{t.mySaved}</div>
          <div className="flex-1 overflow-y-auto space-y-2">
            {libItems.length === 0 && (
              <div className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>{t.empty}</div>
            )}
            {libItems.map((it) => (
              <div key={it.id} className={`rounded-2xl border p-2.5 space-y-1.5 ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
                <div className="text-xs font-bold break-words">{it.title}</div>
                <div className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  {new Date(it.createdAt).toLocaleString()} · {it.words} {t.words} · {it.chars} {t.chars}{it.kind === 'auto' ? ` · ${t.auto}` : ''}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className={btn} onClick={() => restoreItem(it)}>↩ {t.restore}</button>
                  <button type="button" className={btn} onClick={() => downloadTxt(it.text)}>📄 txt</button>
                  <button type="button" className={`${btn} ${confirmDelId === it.id ? '!bg-red-600 !text-white !border-red-700' : ''}`} onClick={() => removeItem(it.id)}>
                    🗑 {confirmDelId === it.id ? t.confirmDel : t.del}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {sumOpen && (
        <div
          className={`fixed inset-0 z-[10002] flex flex-col gap-2 p-3 ${isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-white text-slate-900'}`}
          style={{ height: '100dvh' }}
        >
          <div className="text-sm font-extrabold">✂️ {t.sumTitle}</div>
          {!sum && (
            <div className="space-y-2">
              {([['light', t.sumLight], ['medium', t.sumMedium], ['strong', t.sumStrong]] as [SummarizeLevel, string][]).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSumLevel(k)}
                  className={`${btn} w-full !h-11 !justify-start ${sumLevel === k ? '!bg-blue-600 !text-white !border-blue-700' : ''}`}
                >
                  {sumLevel === k ? '◉' : '○'} {label}
                </button>
              ))}
              <label className={`flex items-start gap-2 text-xs font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                <input type="checkbox" className="mt-0.5" checked={sumKeep} onChange={(e) => setSumKeep(e.target.checked)} />
                <span>{t.sumKeep}</span>
              </label>
              <div className={`text-[11px] font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>{reqTxt(splitForProofread(value, 3000).filter((p) => p.t.trim().length >= 150).length)}</div>
              <div className="flex gap-2 pt-1">
                <button type="button" className={`${btn} flex-1 !bg-emerald-600 !text-white !border-emerald-700`} onClick={startSummarize}>✂️ {t.sumStart}</button>
                <button type="button" className={`${btn} flex-1`} onClick={closeSummarize}>✕ {t.cancel}</button>
              </div>
            </div>
          )}
          {sum && sum.busy && (
            <div className="flex-1 flex flex-col items-center justify-center gap-3">
              <div className="text-base font-bold animate-pulse">{t.sumBusy} {sum.progress}</div>
              <button type="button" className={btn} onClick={closeSummarize}>{t.cancel}</button>
            </div>
          )}
          {sum && !sum.busy && (
            <>
              <div className={`text-xs font-bold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>
                {t.sumBefore}: {sum.before} → {t.sumAfter}: {sum.after} ({Math.round((sum.after / Math.max(1, sum.before)) * 100)}%)
                {sum.skipped > 0 ? ` · ${sum.skipped} ${t.skippedN}` : ''}
              </div>
              <div
                dir="auto"
                className={`flex-1 overflow-y-auto whitespace-pre-wrap rounded-2xl border p-3 ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                style={{ fontSize: `${Math.max(16, fontSize - 4)}px`, lineHeight: 1.9 }}
              >
                {sum.fixed}
              </div>
              <div className="flex gap-2">
                <button type="button" className={`${btn} flex-1 !bg-emerald-600 !text-white !border-emerald-700`} onClick={acceptSummary}>✓ {t.accept}</button>
                <button type="button" className={`${btn} flex-1 !bg-red-600 !text-white !border-red-700`} onClick={closeSummarize}>✕ {t.reject}</button>
              </div>
            </>
          )}
        </div>
      )}

      {proof && (
        <div
          className={`fixed inset-0 z-[10000] flex flex-col gap-2 p-3 ${isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-white text-slate-900'}`}
          style={{ height: '100dvh' }}
        >
          <div className="text-sm font-extrabold">{t.proofTitle}</div>
          {proof.busy ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3">
              <div className="text-base font-bold animate-pulse">{t.proofBusy} {proof.progress}</div>
              <button type="button" className={btn} onClick={rejectProof}>{t.cancel}</button>
            </div>
          ) : (
            <>
              <div className={`text-xs font-bold ${isDarkMode ? 'text-emerald-300' : 'text-emerald-700'}`}>
                {proof.changed} {t.changedOf} {proof.total}
                {proof.skipped > 0 ? ` · ${proof.skipped} ${t.skippedN}` : ''}
              </div>
              <div
                dir="auto"
                className={`flex-1 overflow-y-auto whitespace-pre-wrap rounded-2xl border p-3 ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                style={{ fontSize: `${Math.max(16, fontSize - 4)}px`, lineHeight: 1.9 }}
              >
                {proof.fixed}
              </div>
              <div className="flex gap-2">
                <button type="button" className={`${btn} flex-1 !bg-emerald-600 !text-white !border-emerald-700`} onClick={acceptProof}>✓ {t.accept}</button>
                <button type="button" className={`${btn} flex-1 !bg-red-600 !text-white !border-red-700`} onClick={rejectProof}>✕ {t.reject}</button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

export default TextEditToolbar;
