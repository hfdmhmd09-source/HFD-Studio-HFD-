import React from 'react';

// 1. 3D Paste Icon (حافظة/لوحة ثلاثية الأبعاد)
export const Icon3DPaste: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-xs`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="p3d-board" x1="4" y1="6" x2="28" y2="30" gradientUnits="userSpaceOnUse">
        <stop stopColor="#3B82F6" />
        <stop offset="1" stopColor="#1D4ED8" />
      </linearGradient>
      <linearGradient id="p3d-paper" x1="8" y1="10" x2="24" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#E2E8F0" />
      </linearGradient>
      <linearGradient id="p3d-clip" x1="11" y1="2" x2="21" y2="8" gradientUnits="userSpaceOnUse">
        <stop stopColor="#F59E0B" />
        <stop offset="1" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <rect x="4" y="6" width="24" height="24" rx="4.5" fill="url(#p3d-board)" />
    <rect x="4" y="6" width="24" height="3" rx="1.5" fill="#60A5FA" opacity="0.6" />
    <rect x="7.5" y="10" width="17" height="18" rx="2.5" fill="url(#p3d-paper)" />
    <path d="M10.5 15h11M10.5 19h8M10.5 23h10" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
    <rect x="11" y="3" width="10" height="5.5" rx="2" fill="url(#p3d-clip)" />
    <circle cx="16" cy="5.5" r="1.2" fill="#78350F" />
  </svg>
);

// 2. 3D Copy Icon (ورقتين متطابقتين ثلاثية الأبعاد)
export const Icon3DCopy: React.FC<{ isCopied?: boolean; className?: string }> = ({ isCopied = false, className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-xs`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="c3d-back" x1="4" y1="4" x2="22" y2="24" gradientUnits="userSpaceOnUse">
        <stop stopColor={isCopied ? "#10B981" : "#6366F1"} />
        <stop offset="1" stopColor={isCopied ? "#047857" : "#4338CA"} />
      </linearGradient>
      <linearGradient id="c3d-front" x1="10" y1="8" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#EEF2F6" />
      </linearGradient>
    </defs>
    <rect x="4.5" y="4" width="17" height="20" rx="3.5" fill="url(#c3d-back)" />
    <rect x="10.5" y="8" width="17" height="20" rx="3.5" fill="url(#c3d-front)" stroke={isCopied ? "#34D399" : "#818CF8"} strokeWidth="1.2" />
    {isCopied ? (
      <path d="M14.5 18l3 3 6.5-7" stroke="#10B981" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M14.5 13h9M14.5 17h7M14.5 21h5" stroke="#6366F1" strokeWidth="1.6" strokeLinecap="round" />
    )}
  </svg>
);

// 3. 3D Translate Icon (حرف A مع رمز ترجمة عالمي مجسم)
export const Icon3DTranslate: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-xs`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="t3d-bg" x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
        <stop stopColor="#10B981" />
        <stop offset="1" stopColor="#059669" />
      </linearGradient>
      <linearGradient id="t3d-sub" x1="14" y1="12" x2="30" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#065F46" />
        <stop offset="1" stopColor="#047857" />
      </linearGradient>
    </defs>
    <rect x="3" y="4" width="21" height="21" rx="5" fill="url(#t3d-bg)" />
    <text x="8" y="19" fill="#FFFFFF" fontSize="13" fontWeight="900" fontFamily="sans-serif">A</text>
    <rect x="13" y="11" width="16" height="17" rx="4.5" fill="url(#t3d-sub)" stroke="#34D399" strokeWidth="1.2" />
    <text x="18" y="24" fill="#6EE7B7" fontSize="11" fontWeight="bold" fontFamily="sans-serif">ع</text>
  </svg>
);

// 4. 3D Generate Icon (عصا سحرية وشرارة ذكاء اصطناعي مشعة ثلاثية الأبعاد)
export const Icon3DGenerate: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-xs`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="g3d-spark" x1="10" y1="2" x2="30" y2="22" gradientUnits="userSpaceOnUse">
        <stop stopColor="#A855F7" />
        <stop offset="0.5" stopColor="#EC4899" />
        <stop offset="1" stopColor="#F59E0B" />
      </linearGradient>
      <linearGradient id="g3d-wand" x1="3" y1="29" x2="21" y2="11" gradientUnits="userSpaceOnUse">
        <stop stopColor="#3B82F6" />
        <stop offset="1" stopColor="#9333EA" />
      </linearGradient>
    </defs>
    <path d="M4 28L18 14" stroke="url(#g3d-wand)" strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="18" cy="14" r="2.2" fill="#F472B6" />
    <path d="M22 3C22 7.5 25.5 11 30 11C25.5 11 22 14.5 22 19C22 14.5 18.5 11 14 11C18.5 11 22 7.5 22 3Z" fill="url(#g3d-spark)" />
    <circle cx="8" cy="7" r="1.5" fill="#FCD34D" />
    <circle cx="27" cy="24" r="1.2" fill="#67E8F9" />
  </svg>
);

// 5. 3D Clear / Trash Icon (سلة مهملات حمراء مجسمة)
export const Icon3DClear: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-xs`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="d3d-bin" x1="6" y1="10" x2="26" y2="29" gradientUnits="userSpaceOnUse">
        <stop stopColor="#EF4444" />
        <stop offset="1" stopColor="#B91C1C" />
      </linearGradient>
      <linearGradient id="d3d-lid" x1="4" y1="5" x2="28" y2="10" gradientUnits="userSpaceOnUse">
        <stop stopColor="#F87171" />
        <stop offset="1" stopColor="#DC2626" />
      </linearGradient>
    </defs>
    <path d="M8 11L10 27C10.2 28.1 11.1 29 12.2 29H19.8C20.9 29 21.8 28.1 22 27L24 11H8Z" fill="url(#d3d-bin)" />
    <path d="M12.5 15V24M16 15V24M19.5 15V24" stroke="#FECACA" strokeWidth="1.5" strokeLinecap="round" opacity="0.75" />
    <rect x="5.5" y="7" width="21" height="4" rx="2" fill="url(#d3d-lid)" />
    <rect x="12" y="3.5" width="8" height="4" rx="1.5" fill="#B91C1C" />
  </svg>
);

// 6. 3D Link Icon (سلسلة أو مشبك روابط ثلاثية الأبعاد ملونة)
export const Icon3DLink: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-xs`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="link3d-grad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#F43F5E" />
        <stop offset="0.5" stopColor="#8B5CF6" />
        <stop offset="1" stopColor="#06B6D4" />
      </linearGradient>
    </defs>
    <path
      d="M13 19l6-6M9 15l-2.5 2.5a5 5 0 007.1 7.1L16 22M16 10l2.5-2.5a5 5 0 017.1 7.1L23 17"
      stroke="url(#link3d-grad)"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="7" cy="25" r="2" fill="#F43F5E" />
    <circle cx="25" cy="7" r="2" fill="#06B6D4" />
  </svg>
);

// 7. 3D Import File Icon (سهم يتجه لأسفل داخل صندوق استيراد ثلاثي الأبعاد)
export const Icon3DImport: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-xs`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="imp3d-box" x1="4" y1="12" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#06B6D4" />
        <stop offset="1" stopColor="#0E7490" />
      </linearGradient>
    </defs>
    <path d="M4 14l12-5 12 5-3 13-9 3-9-3-3-13z" fill="url(#imp3d-box)" />
    <path d="M4 14l12 4 12-4" stroke="#67E8F9" strokeWidth="1.5" />
    <path d="M16 3v13m0 0l-4-4m4 4l4-4" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// 8. 3D Globe / Dialect Icon (كرة أرضية شبكية مجسمة ثلاثية الأبعاد)
export const Icon3DGlobe: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-xs`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="glb3d-grad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#3B82F6" />
        <stop offset="1" stopColor="#1E40AF" />
      </linearGradient>
    </defs>
    <circle cx="16" cy="16" r="12" fill="url(#glb3d-grad)" />
    <ellipse cx="16" cy="16" rx="6" ry="12" stroke="#93C5FD" strokeWidth="1.5" />
    <path d="M4 16h24M6.5 10h19M6.5 22h19" stroke="#93C5FD" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="12" cy="10" r="1" fill="#FFFFFF" />
  </svg>
);

// 9. 3D Camera OCR Icon (كاميرا تصوير احترافية مجسمة وثلاثية الأبعاد)
export const Icon3DCamera: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-xs`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="cam3d-body" x1="4" y1="7" x2="28" y2="27" gradientUnits="userSpaceOnUse">
        <stop stopColor="#6366F1" />
        <stop offset="1" stopColor="#4338CA" />
      </linearGradient>
      <radialGradient id="cam3d-lens" cx="50%" cy="50%" r="50%">
        <stop stopColor="#38BDF8" />
        <stop offset="60%" stopColor="#1E293B" />
        <stop offset="100%" stopColor="#0F172A" />
      </radialGradient>
    </defs>
    <rect x="4" y="8" width="24" height="19" rx="5" fill="url(#cam3d-body)" />
    <path d="M11 8l2-3h6l2 3h-10z" fill="#4F46E5" />
    <circle cx="16" cy="17.5" r="6" fill="url(#cam3d-lens)" stroke="#A5B4FC" strokeWidth="1.5" />
    <circle cx="16" cy="17.5" r="3" fill="#0284C7" />
    <circle cx="14" cy="15.5" r="1.2" fill="#FFFFFF" />
    <circle cx="23" cy="12" r="1.5" fill="#FBBF24" />
  </svg>
);

// 10. 3D Dialogue Composer Icon (فقاعتي حوار متداخلتين ثلاثية الأبعاد)
export const Icon3DDub: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-xs`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="dub3d-a" x1="10" y1="3" x2="22" y2="19" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FB923C" />
        <stop offset="1" stopColor="#EA580C" />
      </linearGradient>
    </defs>
    <rect x="11" y="3" width="10" height="16" rx="5" fill="url(#dub3d-a)" />
    <path d="M7 15c0 5 4 9 9 9s9-4 9-9" stroke="#FDBA74" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M16 24v4M11 28h10" stroke="#FDBA74" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M13.5 8h5M13.5 11h5" stroke="#FFEDD5" strokeWidth="1.2" strokeLinecap="round" opacity=".7" />
  </svg>
);

export const Icon3DDialogue: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-xs`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="dia3d-b1" x1="4" y1="4" x2="22" y2="20" gradientUnits="userSpaceOnUse">
        <stop stopColor="#8B5CF6" />
        <stop offset="1" stopColor="#6D28D9" />
      </linearGradient>
      <linearGradient id="dia3d-b2" x1="12" y1="12" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#EC4899" />
        <stop offset="1" stopColor="#BE185D" />
      </linearGradient>
    </defs>
    <path d="M5 8c0-2.2 2-4 4.5-4h9c2.5 0 4.5 1.8 4.5 4v5c0 2.2-2 4-4.5 4H12l-5 4v-4c-1.2 0-2-.9-2-2V8z" fill="url(#dia3d-b1)" />
    <path d="M13 14c0-2.2 2-4 4.5-4h7c2.5 0 4.5 1.8 4.5 4v4c0 2.2-2 4-4.5 4H22l-4 3v-3c-1.2 0-2-.9-2-2v-2z" fill="url(#dia3d-b2)" stroke="#FDF2F8" strokeWidth="1" />
    <circle cx="11" cy="10" r="1.2" fill="#EDE9FE" />
    <circle cx="14" cy="10" r="1.2" fill="#EDE9FE" />
    <circle cx="17" cy="10" r="1.2" fill="#EDE9FE" />
  </svg>
);

// =========================================================================
// 3D GLASSMORPHISM PERSONA & VOICE CLONING ICONS SUITE
// =========================================================================

// 11. 3D Auto Persona (بلورة / شريحة ذكية ثلاثية الأبعاد مشعة)
export const Icon3DAutoPersona: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-md`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="auto-crystal" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#06B6D4" />
        <stop offset="0.5" stopColor="#3B82F6" />
        <stop offset="1" stopColor="#8B5CF6" />
      </linearGradient>
      <radialGradient id="auto-glow" cx="50%" cy="50%" r="50%">
        <stop stopColor="#67E8F9" />
        <stop offset="100%" stopColor="#2563EB" />
      </radialGradient>
    </defs>
    {/* 3D Crystal Octahedron / Neural Orb */}
    <path d="M16 3L27 9V23L16 29L5 23V9L16 3Z" fill="url(#auto-crystal)" />
    <path d="M16 3L27 9L16 16L5 9L16 3Z" fill="#93C5FD" opacity="0.6" />
    <path d="M16 16L27 9V23L16 29V16Z" fill="#1D4ED8" opacity="0.4" />
    <circle cx="16" cy="16" r="4.5" fill="url(#auto-glow)" />
    <path d="M16 13.5v5M13.5 16h5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="21" cy="8" r="1" fill="#FFFFFF" />
  </svg>
);

// 12. 3D Man Persona (مجسم هندسي ثلاثي الأبعاد حاد لمعلق)
export const Icon3DManPersona: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-md`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="man-head" x1="8" y1="5" x2="24" y2="19" gradientUnits="userSpaceOnUse">
        <stop stopColor="#38BDF8" />
        <stop offset="0.5" stopColor="#2563EB" />
        <stop offset="1" stopColor="#1E3A8A" />
      </linearGradient>
      <linearGradient id="man-body" x1="4" y1="20" x2="28" y2="30" gradientUnits="userSpaceOnUse">
        <stop stopColor="#1E40AF" />
        <stop offset="1" stopColor="#0F172A" />
      </linearGradient>
    </defs>
    {/* Headset arc */}
    <path d="M9 13C9 8.5 12 5 16 5C20 5 23 8.5 23 13" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
    <rect x="7" y="11" width="3" height="6" rx="1.5" fill="#0284C7" />
    <rect x="22" y="11" width="3" height="6" rx="1.5" fill="#0284C7" />
    {/* Sharp Geometric Head */}
    <path d="M16 7L21 11V16L16 20L11 16V11L16 7Z" fill="url(#man-head)" />
    <path d="M16 7L21 11L16 14L11 11L16 7Z" fill="#BAE6FD" opacity="0.6" />
    {/* Shoulders */}
    <path d="M6 28C6 23.5 10.5 21 16 21C21.5 21 26 23.5 26 28" fill="url(#man-body)" />
    {/* Studio Mic tip */}
    <path d="M22 16L19 19H17" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

// 13. 3D Woman Persona (مجسم هندسي ثلاثي الأبعاد ناعم ومعاصر لمعلقة)
export const Icon3DWomanPersona: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-md`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="wmn-head" x1="8" y1="4" x2="24" y2="18" gradientUnits="userSpaceOnUse">
        <stop stopColor="#F472B6" />
        <stop offset="0.5" stopColor="#DB2777" />
        <stop offset="1" stopColor="#831843" />
      </linearGradient>
      <linearGradient id="wmn-hair" x1="6" y1="4" x2="26" y2="24" gradientUnits="userSpaceOnUse">
        <stop stopColor="#A855F7" />
        <stop offset="1" stopColor="#4C1D95" />
      </linearGradient>
    </defs>
    {/* Flowing Hair */}
    <path d="M8 12C8 6.5 11.5 4 16 4C20.5 4 24 6.5 24 12V20C24 22 22 24 20 22L19 18H13L12 22C10 24 8 22 8 20V12Z" fill="url(#wmn-hair)" />
    {/* Soft Face */}
    <circle cx="16" cy="13" r="5" fill="url(#wmn-head)" />
    <ellipse cx="14.5" cy="11.5" rx="1.5" ry="1" fill="#FCE7F3" opacity="0.6" />
    {/* Headphone/Studio Gear */}
    <path d="M9 14C9 10 12 7 16 7C20 7 23 10 23 14" stroke="#FBCFE8" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="9" cy="14" r="2" fill="#BE185D" />
    <circle cx="23" cy="14" r="2" fill="#BE185D" />
    {/* Shoulders */}
    <path d="M7 28C7 24 11 22 16 22C21 22 25 24 25 28" fill="url(#wmn-head)" opacity="0.85" />
  </svg>
);

// 14. 3D Child Persona (مجسم ثلاثي الأبعاد لطيف وصغير)
export const Icon3DChildPersona: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-md`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="chd-face" x1="7" y1="6" x2="25" y2="22" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FDE047" />
        <stop offset="0.6" stopColor="#F59E0B" />
        <stop offset="1" stopColor="#D97706" />
      </linearGradient>
      <linearGradient id="chd-cap" x1="7" y1="3" x2="25" y2="12" gradientUnits="userSpaceOnUse">
        <stop stopColor="#06B6D4" />
        <stop offset="1" stopColor="#0284C7" />
      </linearGradient>
    </defs>
    {/* 3D Cap */}
    <path d="M8 12C8 7 11.5 4 16 4C20.5 4 24 7 24 12H8Z" fill="url(#chd-cap)" />
    <path d="M22 11H29C30 11 30.5 12.5 29.5 13L24 14H22V11Z" fill="#0891B2" />
    <circle cx="16" cy="4" r="1.5" fill="#FACC15" />
    {/* Cute Round Face */}
    <circle cx="16" cy="16" r="7.5" fill="url(#chd-face)" />
    {/* Rosy Cheeks & Sparkly Eyes */}
    <circle cx="13" cy="15" r="1.2" fill="#1E293B" />
    <circle cx="19" cy="15" r="1.2" fill="#1E293B" />
    <circle cx="13.5" cy="14.5" r="0.4" fill="#FFFFFF" />
    <circle cx="19.5" cy="14.5" r="0.4" fill="#FFFFFF" />
    <circle cx="10.5" cy="17.5" r="1.5" fill="#EF4444" opacity="0.4" />
    <circle cx="21.5" cy="17.5" r="1.5" fill="#EF4444" opacity="0.4" />
    <path d="M14 18.5C14.5 19.5 17.5 19.5 18 18.5" stroke="#78350F" strokeWidth="1.2" strokeLinecap="round" />
    {/* Small Body */}
    <path d="M10 27C10 23.5 12.5 22.5 16 22.5C19.5 22.5 22 23.5 22 27" fill="#0284C7" />
  </svg>
);

// 15. 3D Cartoon Persona (مجسم ثلاثي الأبعاد مرح ولامع)
export const Icon3DCartoonPersona: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-md`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="crt-fox" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FB923C" />
        <stop offset="0.6" stopColor="#EA580C" />
        <stop offset="1" stopColor="#C2410C" />
      </linearGradient>
      <linearGradient id="crt-ear" x1="6" y1="3" x2="14" y2="12" gradientUnits="userSpaceOnUse">
        <stop stopColor="#F97316" />
        <stop offset="1" stopColor="#9A3412" />
      </linearGradient>
    </defs>
    {/* 3D Ears */}
    <path d="M5 13L9 3L14 10L5 13Z" fill="url(#crt-ear)" />
    <path d="M27 13L23 3L18 10L27 13Z" fill="url(#crt-ear)" />
    <path d="M7 11L9.5 5L12 9.5L7 11Z" fill="#FEF3C7" />
    <path d="M25 11L22.5 5L20 9.5L25 11Z" fill="#FEF3C7" />
    {/* Fox / Mascot Face */}
    <path d="M16 6C10 6 5 10 5 16C5 22 10 27 16 27C22 27 27 22 27 16C27 10 22 6 16 6Z" fill="url(#crt-fox)" />
    {/* White Muzzle */}
    <path d="M16 16L10 24C12 26 14 27 16 27C18 27 20 26 22 24L16 16Z" fill="#FFFFFF" />
    {/* Shiny Cartoon Eyes */}
    <ellipse cx="11.5" cy="14" rx="2" ry="3" fill="#0F172A" />
    <ellipse cx="20.5" cy="14" rx="2" ry="3" fill="#0F172A" />
    <circle cx="12" cy="13" r="0.9" fill="#FFFFFF" />
    <circle cx="21" cy="13" r="0.9" fill="#FFFFFF" />
    {/* Nose & Smile */}
    <circle cx="16" cy="20" r="1.5" fill="#0F172A" />
    <path d="M13.5 22.5C14.5 24 17.5 24 18.5 22.5" stroke="#EA580C" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// 16. 3D Voice Cloning Icon (مجسم ثلاثي الأبعاد لبصمة صوتية وموجات زجاجية)
export const Icon3DVoiceClone: React.FC<{ isCloned?: boolean; className?: string }> = ({ isCloned = false, className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-md`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="cln-grad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor={isCloned ? "#10B981" : "#10B981"} />
        <stop offset="0.5" stopColor={isCloned ? "#059669" : "#06B6D4"} />
        <stop offset="1" stopColor={isCloned ? "#047857" : "#3B82F6"} />
      </linearGradient>
      <radialGradient id="cln-glow" cx="50%" cy="50%" r="50%">
        <stop stopColor="#34D399" />
        <stop offset="100%" stopColor="#047857" />
      </radialGradient>
    </defs>
    {/* Outer Fingerprint Rings */}
    <path d="M7 16C7 11 11 7 16 7C21 7 25 11 25 16" stroke="url(#cln-grad)" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M4 16C4 9.5 9.5 4 16 4C22.5 4 28 9.5 28 16" stroke="url(#cln-grad)" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
    {/* Dynamic Soundwaves / Voice Spectrum */}
    <rect x="10" y="13" width="2" height="7" rx="1" fill="#34D399" />
    <rect x="13" y="10" width="2" height="13" rx="1" fill="#6EE7B7" />
    <rect x="16" y="8" width="2" height="17" rx="1" fill="#FFFFFF" />
    <rect x="19" y="10" width="2" height="13" rx="1" fill="#6EE7B7" />
    <rect x="22" y="13" width="2" height="7" rx="1" fill="#34D399" />
    {/* Holographic Mic Stand Base */}
    <path d="M11 25C11 27.5 13.5 29 16 29C18.5 29 21 27.5 21 25" stroke="#67E8F9" strokeWidth="2" strokeLinecap="round" />
    <line x1="16" y1="25" x2="16" y2="29" stroke="#67E8F9" strokeWidth="2" />
  </svg>
);

// 17. 3D JSON Project Backup Icon (مجسم ثلاثي الأبعاد لملف مشروع بركود ذكي)
export const Icon3DJson: React.FC<{ className?: string }> = ({ className = "w-6 h-6 sm:w-7 sm:h-7" }) => (
  <svg className={`${className} shrink-0 drop-shadow-md`} viewBox="0 0 32 32" fill="none">
    <defs>
      <linearGradient id="json3d-card" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#F59E0B" />
        <stop offset="0.5" stopColor="#D97706" />
        <stop offset="1" stopColor="#B45309" />
      </linearGradient>
      <linearGradient id="json3d-inner" x1="7" y1="7" x2="25" y2="25" gradientUnits="userSpaceOnUse">
        <stop stopColor="#1E293B" />
        <stop offset="1" stopColor="#0F172A" />
      </linearGradient>
      <linearGradient id="json3d-glow" x1="6" y1="4" x2="26" y2="10" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FDE68A" />
        <stop offset="1" stopColor="#F59E0B" />
      </linearGradient>
    </defs>
    {/* 3D Isometric Card Plate */}
    <rect x="4" y="5" width="24" height="23" rx="5" fill="url(#json3d-card)" />
    <rect x="4.5" y="5.5" width="23" height="3" rx="1.5" fill="url(#json3d-glow)" opacity="0.8" />
    {/* Dark Glass Screen */}
    <rect x="6.5" y="9" width="19" height="17" rx="3" fill="url(#json3d-inner)" stroke="#FBBF24" strokeWidth="1" strokeOpacity="0.5" />
    {/* Glowing Brackets { } */}
    <path d="M10 13C9 13 8.5 13.5 8.5 14.5V16C8.5 16.8 8 17.5 7 17.5C8 17.5 8.5 18.2 8.5 19V20.5C8.5 21.5 9 22 10 22" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M22 13C23 13 23.5 13.5 23.5 14.5V16C23.5 16.8 24 17.5 25 17.5C24 17.5 23.5 18.2 23.5 19V20.5C23.5 21.5 23 22 22 22" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    {/* Centered JSON text or Code lines */}
    <text x="16" y="19" textAnchor="middle" fill="#38BDF8" fontSize="6.5" fontWeight="900" fontFamily="monospace" letterSpacing="0.5">
      JSON
    </text>
    <circle cx="16" cy="11.5" r="1" fill="#10B981" />
  </svg>
);


