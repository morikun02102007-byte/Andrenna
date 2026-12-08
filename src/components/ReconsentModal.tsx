import React, { useState } from 'react';
import { AlertCircle, ArrowRight, LogOut, ShieldCheck } from 'lucide-react';
import {
  CURRENT_PRIVACY_VERSION,
  CURRENT_TERMS_VERSION,
  type LegalDocId,
} from '../data/legalDocuments';
import type { Profile } from '../types/andrenna';
import { LegalCenterView } from './LegalCenterView';
import type { InfoRoute } from './MinimalFooter';

interface ReconsentModalProps {
  profile: Profile;
  onAccept: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const ReconsentModal: React.FC<ReconsentModalProps> = ({
  profile,
  onAccept,
  onSignOut,
}) => {
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<InfoRoute | null>(null);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!checked) {
      setError(
        'Vui lòng đánh dấu đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư để tiếp tục.'
      );
      return;
    }
    setSubmitting(true);
    try {
      await onAccept();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/40 dark:bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Xác nhận lại điều khoản và quyền riêng tư"
      >
        <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#141414] p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs text-neutral-400 dark:text-neutral-500">
              <ShieldCheck className="w-4 h-4 text-[#111111] dark:text-[#F5F5F5]" />
              <span>
                Điều khoản v{CURRENT_TERMS_VERSION} · Quyền riêng tư v{CURRENT_PRIVACY_VERSION}
              </span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
              Xác nhận Điều khoản & Chính sách mới
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              Chào {profile.display_name}, để tiếp tục sử dụng ANDRENNA với đầy đủ minh bạch dữ liệu, bạn vui lòng xem lại và xác nhận đồng ý với phiên bản hiện hành của chúng tôi.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl bg-red-50 dark:bg-red-950/60 px-4 py-3 text-xs sm:text-sm text-red-900 dark:text-red-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700 dark:text-red-300" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleConfirm} className="space-y-5">
            <label className="flex items-start gap-3 rounded-2xl bg-[#F7F7F7] dark:bg-[#1C1C1C] p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => {
                  setChecked(e.target.checked);
                  if (e.target.checked) setError(null);
                }}
                className="mt-1 h-4 w-4 rounded accent-[#111111] dark:accent-[#F5F5F5] shrink-0 cursor-pointer"
              />
              <span className="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                Tôi đã đọc và đồng ý với{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setPreviewDoc('terms' as LegalDocId);
                  }}
                  className="font-medium text-[#111111] dark:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
                >
                  Điều khoản sử dụng
                </button>{' '}
                và{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setPreviewDoc('privacy' as LegalDocId);
                  }}
                  className="font-medium text-[#111111] dark:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
                >
                  Chính sách quyền riêng tư
                </button>{' '}
                của ANDRENNA.
              </span>
            </label>

            <div className="flex flex-col sm:flex-row items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:flex-1 min-h-[48px] px-6 py-3 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <span>{submitting ? 'Đang lưu xác nhận...' : 'Đồng ý và tiếp tục'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onSignOut}
                className="w-full sm:w-auto min-h-[48px] px-5 py-3 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs sm:text-sm font-medium text-neutral-700 dark:text-neutral-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {previewDoc && (
        <LegalCenterView
          activeRoute={previewDoc}
          onSelectRoute={setPreviewDoc}
          onClose={() => setPreviewDoc(null)}
          embeddedInModal
        />
      )}
    </>
  );
};
