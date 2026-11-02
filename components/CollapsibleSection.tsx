import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface CollapsibleSectionProps {
  id: string;
  title: string;
  badge?: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  isOpenDefault?: boolean;
  isOpen?: boolean;
  onToggle?: () => void;
  accentColor?: 'amber' | 'emerald' | 'cyan' | 'purple' | 'rose';
  children: React.ReactNode;
  headerAction?: React.ReactNode;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  id,
  title,
  badge,
  subtitle,
  icon,
  isOpenDefault = false,
  isOpen: controlledIsOpen,
  onToggle: controlledOnToggle,
  accentColor = 'amber',
  children,
  headerAction
}) => {
  const [internalIsOpen, setInternalIsOpen] = useState(isOpenDefault);
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;

  const handleToggle = () => {
    if (controlledOnToggle) {
      controlledOnToggle();
    } else {
      setInternalIsOpen(!internalIsOpen);
    }
  };

  const colorStyles = {
    amber: {
      border: 'border-amber-500/20 hover:border-amber-500/40',
      activeBorder: 'border-amber-400/50 shadow-amber-500/10',
      badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      iconBg: 'bg-amber-500/20 text-amber-400',
      title: 'text-amber-300'
    },
    emerald: {
      border: 'border-emerald-500/20 hover:border-emerald-500/40',
      activeBorder: 'border-emerald-400/50 shadow-emerald-500/10',
      badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      iconBg: 'bg-emerald-500/20 text-emerald-400',
      title: 'text-emerald-300'
    },
    cyan: {
      border: 'border-cyan-500/20 hover:border-cyan-500/40',
      activeBorder: 'border-cyan-400/50 shadow-cyan-500/10',
      badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
      iconBg: 'bg-cyan-500/20 text-cyan-400',
      title: 'text-cyan-300'
    },
    purple: {
      border: 'border-purple-500/20 hover:border-purple-500/40',
      activeBorder: 'border-purple-400/50 shadow-purple-500/10',
      badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
      iconBg: 'bg-purple-500/20 text-purple-400',
      title: 'text-purple-300'
    },
    rose: {
      border: 'border-rose-500/20 hover:border-rose-500/40',
      activeBorder: 'border-rose-400/50 shadow-rose-500/10',
      badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
      iconBg: 'bg-rose-500/20 text-rose-400',
      title: 'text-rose-300'
    }
  };

  const style = colorStyles[accentColor] || colorStyles.amber;

  return (
    <div 
      className={`rounded-[30px] border transition-all duration-300 overflow-hidden shadow-xl backdrop-blur-md ${
        isOpen 
          ? `bg-neutral-900/85 ${style.activeBorder} shadow-2xl` 
          : `bg-neutral-900/50 hover:bg-neutral-900/70 ${style.border}`
      }`}
    >
      {/* Section Dropdown Accordion Header */}
      <div 
        onClick={handleToggle}
        className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer select-none transition-colors"
      >
        <div className="flex items-center gap-3">
          {icon && (
            <div className={`w-9 h-9 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 transition-transform ${style.iconBg} ${isOpen ? 'scale-105' : ''}`}>
              {icon}
            </div>
          )}
          
          <div className="space-y-0.5 text-start">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-xs sm:text-sm font-extrabold text-white tracking-wide">
                {title}
              </h4>
              {badge !== undefined && (
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${style.badge}`}>
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-[11px] text-neutral-400 leading-tight">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
          {headerAction}

          {/* Toggle Chevron Dropdown Arrow */}
          <button
            type="button"
            onClick={handleToggle}
            className={`w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white flex items-center justify-center border border-white/10 transition-transform duration-200 ${isOpen ? 'rotate-180 bg-amber-400/20 text-amber-300 border-amber-400/30' : ''}`}
            aria-expanded={isOpen}
            title={isOpen ? 'طي المجموعة' : 'فتح المجموعة'}
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Dropdown Content Area */}
      {isOpen && (
        <div className="p-4 sm:p-6 pt-0 border-t border-white/5 space-y-4 animate-in fade-in duration-300">
          {children}
        </div>
      )}
    </div>
  );
};
