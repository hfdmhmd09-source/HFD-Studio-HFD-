import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { FileText } from 'lucide-react';

type Props = {
  value: string;
  onCommit: (v: string) => void;
  placeholder?: string;
  textClass: string;
  barClass: string;
  wordLabel: string;
  charLabel: string;
};

// حقل النص بحالة محلية: الكتابة لا تُعيد رسم التطبيق كله، ويُرسل النص للأب بعد توقف قصير أو عند مغادرة الحقل
export const InputTextArea = forwardRef<HTMLTextAreaElement, Props>(({ value, onCommit, placeholder, textClass, barClass, wordLabel, charLabel }, ref) => {
  const [draft, setDraft] = useState(value);
  const draftRef = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commitRef = useRef(onCommit);
  commitRef.current = onCommit;

  // تغيير من الخارج (استيراد، ترجمة، تنظيف...) يحدّث الحقل
  useEffect(() => {
    if (value !== draftRef.current) { draftRef.current = value; setDraft(value); }
  }, [value]);

  const flush = () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    commitRef.current(draftRef.current);
  };
  useEffect(() => () => { if (timer.current) { clearTimeout(timer.current); commitRef.current(draftRef.current); } }, []);

  return (
    <>
      <textarea
        ref={ref}
        value={draft}
        dir="auto"
        onChange={(e) => {
          draftRef.current = e.target.value;
          setDraft(e.target.value);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(flush, 300);
        }}
        onBlur={flush}
        placeholder={placeholder}
        className={`w-full h-32 sm:h-36 p-3.5 pb-2 text-sm leading-relaxed outline-none resize-none transition-all font-medium bg-transparent border-0 ${textClass}`}
      />
      <div className={`w-full px-3.5 py-1.5 flex items-center justify-between border-t text-[11px] font-mono font-bold select-none ${barClass}`}>
        <span className="flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-blue-500 shrink-0" />
          <span>{draft.trim() ? draft.trim().split(/\s+/).length : 0} {wordLabel}</span>
        </span>
        <span>{draft.length} {charLabel}</span>
      </div>
    </>
  );
});
