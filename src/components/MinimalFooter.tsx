import React from 'react';
import type { LegalDocId } from '../data/legalDocuments';
import { useLanguage } from '../lib/i18n';
import { ThemeSwitcher } from './ThemeSwitcher';

export type InfoRoute = 'hub' | 'about' | 'contact' | LegalDocId;

interface MinimalFooterProps {
  onOpenInfo: (route: InfoRoute) => void;
  compact?: boolean;
}

export const MinimalFooter: React.FC<MinimalFooterProps> = ({
  onOpenInfo,
  compact = false,
}) => {
  const { pages } = useLanguage();
  const f = pages.footer;

  return (
    <footer
      className={`w-full text-[#111111] dark:text-[#F5F5F5] ${
        compact ? 'pt-8 pb-4' : 'pt-12 pb-6'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1.5 max-w-md">
          <div className="font-display text-xs sm:text-sm font-semibold tracking-[0.08em] uppercase text-[#111111] dark:text-[#F5F5F5]">
            {f.tagline}
          </div>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300">
            {f.subtitle}
          </p>
          <p className="text-xs text-neutral-400 dark:text-neutral-500">
            {f.subnote}
          </p>
        </div>

        <div className="flex flex-col md:items-end gap-3.5">
          <nav
            aria-label={f.legalHub}
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-500 dark:text-neutral-400"
          >
            <button
              type="button"
              onClick={() => onOpenInfo('about')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              {f.about}
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('contact')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              {f.contact}
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('hub')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              {f.legalHub}
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('terms')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              {f.terms}
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('privacy')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              {f.privacy}
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('cookies')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              {f.cookies}
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('ai-disclosure')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              {f.aiDisclosure}
            </button>
          </nav>

          <ThemeSwitcher variant="segmented" />
        </div>
      </div>
    </footer>
  );
};
