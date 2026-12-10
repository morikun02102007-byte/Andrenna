import React from 'react';
import { Bookmark, Search, X } from 'lucide-react';
import {
  INTENT_TAGS,
  INTENT_TAG_MAP,
  type IntentTagId,
} from '../lib/videoFeedStore';

interface IntentFilterBarProps {
  modeLabel: 'Journals' | 'Frames';
  selectedIntents: IntentTagId[];
  onToggleIntent: (intentId: IntentTagId) => void;
  onResetIntents: () => void;
  keywordQuery: string;
  onKeywordChange: (value: string) => void;
  onlySaved: boolean;
  onToggleOnlySaved: () => void;
  resultCount: number;
}

export const IntentFilterBar: React.FC<IntentFilterBarProps> = ({
  modeLabel,
  selectedIntents,
  onToggleIntent,
  onResetIntents,
  keywordQuery,
  onKeywordChange,
  onlySaved,
  onToggleOnlySaved,
  resultCount,
}) => {
  const hasActiveFilters =
    selectedIntents.length > 0 || onlySaved || keywordQuery.trim().length > 0;
  const activeIntentNames = selectedIntents
    .map((id) => INTENT_TAG_MAP[id]?.label)
    .filter(Boolean);

  return (
    <section
      aria-label={`Lọc ${modeLabel} theo ý định`}
      className="space-y-3.5 pb-5 border-b border-black/8 dark:border-white/10"
    >
      {/* Row 1: Intent buttons */}
      <div className="flex items-center gap-2 overflow-x-auto sm:flex-wrap no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={onResetIntents}
          aria-pressed={selectedIntents.length === 0}
          className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            selectedIntents.length === 0
              ? 'bg-[#FACC15] text-[#111111]'
              : 'bg-[#F5F5F5] dark:bg-[#1C1C1C] text-[#111111] dark:text-[#F5F5F5] hover:bg-[#EBEBEB] dark:hover:bg-[#262626]'
          }`}
        >
          Tất cả ý định
        </button>

        {INTENT_TAGS.map((tag) => {
          const active = selectedIntents.includes(tag.id);
          return (
            <button
              key={tag.id}
              type="button"
              onClick={() => onToggleIntent(tag.id)}
              aria-pressed={active}
              title={tag.description}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#111111] text-white dark:bg-[#FACC15] dark:text-[#111111]'
                  : 'bg-[#F5F5F5] dark:bg-[#1C1C1C] text-neutral-700 dark:text-neutral-300 hover:bg-[#EBEBEB] dark:hover:bg-[#262626] hover:text-[#111111] dark:hover:text-white'
              }`}
            >
              {tag.label}
            </button>
          );
        })}
      </div>

      {/* Row 2: Calm status + lightweight search + Saved filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-neutral-500 dark:text-neutral-400">
          {activeIntentNames.length > 0 ? (
            <span>
              Đang lọc theo ý định:{' '}
              <strong className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                {activeIntentNames.join(', ')}
              </strong>{' '}
              · <span className="tabular-nums">{resultCount} chia sẻ</span>
            </span>
          ) : onlySaved ? (
            <span>
              Mục đã lưu trong {modeLabel} ·{' '}
              <span className="tabular-nums">{resultCount} chia sẻ</span>
            </span>
          ) : (
            <span>
              Tất cả {modeLabel} ·{' '}
              <span className="tabular-nums">{resultCount} chia sẻ</span>
            </span>
          )}

          {hasActiveFilters && (
            <>
              {' · '}
              <button
                type="button"
                onClick={() => {
                  onResetIntents();
                  onKeywordChange('');
                  if (onlySaved) onToggleOnlySaved();
                }}
                className="font-medium text-[#111111] dark:text-[#FACC15] underline underline-offset-4 hover:opacity-80 cursor-pointer"
              >
                Đặt lại
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={keywordQuery}
              onChange={(e) => onKeywordChange(e.target.value)}
              placeholder="Tìm theo từ khóa ý định..."
              aria-label="Tìm theo từ khóa ý định"
              className="w-full min-h-[38px] rounded-full bg-[#F5F5F5] dark:bg-[#1C1C1C] pl-9 pr-8 py-1.5 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
            />
            {keywordQuery && (
              <button
                type="button"
                onClick={() => onKeywordChange('')}
                aria-label="Xóa từ khóa"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleOnlySaved}
            aria-pressed={onlySaved}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              onlySaved
                ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                : 'bg-[#F5F5F5] dark:bg-[#1C1C1C] text-neutral-600 dark:text-neutral-300 hover:text-[#111111] dark:hover:text-white'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Đã lưu</span>
          </button>
        </div>
      </div>
    </section>
  );
};
