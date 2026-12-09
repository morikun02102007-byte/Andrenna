import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { LANGUAGE_OPTIONS, useLanguage } from '../lib/i18n';

interface LanguageSwitcherProps {
  variant?: 'header' | 'full';
  align?: 'left' | 'right';
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  variant = 'header',
  align = 'right',
}) => {
  const { language, languageMeta, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t.language.ariaLabel}
        className={
          variant === 'full'
            ? 'w-full min-h-[42px] px-3.5 py-2 rounded-2xl bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2A2A2A] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] flex items-center justify-between gap-2 border border-black/[0.06] dark:border-white/[0.08] transition-colors cursor-pointer'
            : 'h-10 px-3 rounded-full bg-[#F4F4F4] hover:bg-[#E8E8E8] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer'
        }
      >
        <span className="inline-flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400 shrink-0" />
          <span>
            {variant === 'full'
              ? `${languageMeta.shortCode} · ${languageMeta.nativeName}`
              : languageMeta.shortCode}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 opacity-60 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t.language.dropdownTitle}
          className={`absolute ${
            align === 'left' ? 'left-0' : 'right-0'
          } mt-2 w-52 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-[0_14px_40px_rgba(0,0,0,0.12)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.55)] p-1.5 space-y-0.5 z-50`}
        >
          <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
            {t.language.dropdownTitle}
          </div>
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = opt.id === language;
            return (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setLanguage(opt.id);
                  setOpen(false);
                }}
                className={`w-full text-left rounded-xl px-2.5 py-2 text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FEF9C3] text-[#111111] dark:bg-[#2A2410] dark:text-[#FACC15] font-semibold'
                    : 'text-[#111111] dark:text-[#F5F5F5] hover:bg-[#F5F5F5] dark:hover:bg-[#242424]'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center justify-center w-6 h-5 rounded-md bg-black/[0.06] dark:bg-white/[0.08] text-[10px] font-bold tracking-wide shrink-0">
                    {opt.shortCode}
                  </span>
                  <span className="truncate">{opt.nativeName}</span>
                </span>
                {active && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
