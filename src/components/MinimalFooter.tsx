import React from 'react';
import type { LegalDocId } from '../data/legalDocuments';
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
  return (
    <footer
      className={`w-full text-[#111111] dark:text-[#F5F5F5] ${
        compact ? 'pt-8 pb-4' : 'pt-12 pb-6'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1.5 max-w-md">
          <div className="font-display text-xs sm:text-sm font-semibold tracking-[0.08em] uppercase text-[#111111] dark:text-[#F5F5F5]">
            ANDRENNA – Phát triển tại Việt Nam 🇻🇳
          </div>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300">
            Một không gian xã hội dành cho những người cùng tần số.
          </p>
          <p className="text-xs text-neutral-400 dark:text-neutral-500">
            Sản phẩm công nghệ được phát triển tại Việt Nam · Không thuật toán gây nhiễu · Không lượt thích.
          </p>
        </div>

        <div className="flex flex-col md:items-end gap-3.5">
          <nav
            aria-label="Liên kết thông tin và pháp lý"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-500 dark:text-neutral-400"
          >
            <button
              type="button"
              onClick={() => onOpenInfo('about')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Giới thiệu
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('contact')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Liên hệ
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('hub')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Trung tâm Pháp lý
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('terms')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Điều khoản sử dụng
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('privacy')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Chính sách quyền riêng tư
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('cookies')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Chính sách Cookie
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('ai-disclosure')}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Thông tin sử dụng AI
            </button>
          </nav>

          <ThemeSwitcher variant="segmented" />
        </div>
      </div>
    </footer>
  );
};
