import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Heart,
  Maximize2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  INTENT_TAG_MAP,
  filterVideoPosts,
  formatRelativeTimeVi,
  type IntentTagId,
  type VideoPost,
} from '../lib/videoFeedStore';
import { IntentFilterBar } from './IntentFilterBar';
import { VideoPlayerBox } from './VideoPlayerBox';

interface JournalsViewProps {
  posts: VideoPost[];
  globalSearchQuery: string;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onOpenCreateVideo: (kind: 'journal' | 'frame') => void;
  onSwitchToFrames: () => void;
}

export const JournalsView: React.FC<JournalsViewProps> = ({
  posts,
  globalSearchQuery,
  onToggleLike,
  onToggleSave,
  onDeletePost,
  onOpenCreateVideo,
  onSwitchToFrames,
}) => {
  const [selectedIntents, setSelectedIntents] = useState<IntentTagId[]>([]);
  const [localKeyword, setLocalKeyword] = useState('');
  const [onlySaved, setOnlySaved] = useState(false);
  const [detailPost, setDetailPost] = useState<VideoPost | null>(null);

  const combinedSearch = (localKeyword || globalSearchQuery).trim();

  const filteredPosts = useMemo(
    () =>
      filterVideoPosts(posts, {
        kind: 'journal',
        selectedIntents,
        searchQuery: combinedSearch,
        onlySaved,
      }),
    [posts, selectedIntents, combinedSearch, onlySaved]
  );

  const activeDetailPost = useMemo(() => {
    if (!detailPost) return null;
    return posts.find((p) => p.id === detailPost.id) ?? null;
  }, [detailPost, posts]);

  const handleToggleIntent = (intentId: IntentTagId) => {
    setSelectedIntents((prev) =>
      prev.includes(intentId)
        ? prev.filter((id) => id !== intentId)
        : [...prev, intentId]
    );
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-7">
      {/* Clean Editorial Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
            Journals
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-lg leading-relaxed">
            Nhật ký ý định và khoảnh khắc thường ngày — đọc tâm ý trước, xem video chậm rãi sau.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <div className="inline-flex items-center rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] p-1">
            <button
              type="button"
              aria-current="page"
              className="min-h-[36px] px-4 py-1.5 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] text-xs font-semibold whitespace-nowrap shrink-0 cursor-default"
            >
              Journals
            </button>
            <button
              type="button"
              onClick={onSwitchToFrames}
              className="min-h-[36px] px-4 py-1.5 rounded-full text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-[#111111] dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Frames
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenCreateVideo('journal')}
            className="min-h-[40px] px-4 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Đăng Journal</span>
          </button>
        </div>
      </header>

      {/* Lightweight Intent Filter */}
      <IntentFilterBar
        modeLabel="Journals"
        selectedIntents={selectedIntents}
        onToggleIntent={handleToggleIntent}
        onResetIntents={() => setSelectedIntents([])}
        keywordQuery={localKeyword}
        onKeywordChange={setLocalKeyword}
        onlySaved={onlySaved}
        onToggleOnlySaved={() => setOnlySaved((v) => !v)}
        resultCount={filteredPosts.length}
      />

      {/* Calm Single-Column Journal Stream */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-3xl bg-[#F9F9F8] dark:bg-[#151515] border border-black/6 dark:border-white/10 p-8 sm:p-10 text-center space-y-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
              Chưa có Journal nào phù hợp với ý định này
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed max-w-md mx-auto">
              Bạn có thể chuyển sang ý định khác hoặc mở đầu bằng một chia sẻ mới từ nút +.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
            <button
              type="button"
              onClick={() => {
                setSelectedIntents([]);
                setLocalKeyword('');
                setOnlySaved(false);
              }}
              className="min-h-[42px] px-5 py-2 rounded-full bg-white dark:bg-[#222222] border border-black/10 dark:border-white/15 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] cursor-pointer hover:bg-neutral-100 dark:hover:bg-[#2A2A2A]"
            >
              Xem tất cả ý định
            </button>
            <button
              type="button"
              onClick={() => onOpenCreateVideo('journal')}
              className="min-h-[42px] px-5 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Đăng Journal mới</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-7">
          {filteredPosts.map((post, idx) => {
            const intentSummary = post.intents
              .map((id) => INTENT_TAG_MAP[id]?.label || id)
              .join(' · ');

            return (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(idx * 0.04, 0.16) }}
                className="rounded-3xl bg-[#F9F9F8] dark:bg-[#151515] border border-black/6 dark:border-white/10 p-5 sm:p-7 space-y-5"
              >
                {/* 1. INTENT FIRST — Primary focal anchor at top of card */}
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="inline-flex items-center rounded-xl bg-[#FEF9C3] dark:bg-[#2A2410] px-3 py-1.5 text-xs font-semibold text-[#111111] dark:text-[#FACC15]">
                      Ý định: {intentSummary}
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                        {post.authorName}
                      </span>{' '}
                      · @{post.authorHandle} · {formatRelativeTimeVi(post.createdAt)}
                    </div>
                  </div>

                  {post.customIntentNote && (
                    <div className="text-sm font-medium text-[#111111] dark:text-[#FACC15]">
                      “{post.customIntentNote}”
                    </div>
                  )}

                  {/* 2. Written Journal Reflection BEFORE Video */}
                  <div className="space-y-1.5 pt-0.5">
                    <h2 className="font-display text-xl font-semibold text-[#111111] dark:text-[#F5F5F5] leading-snug">
                      {post.title}
                    </h2>
                    {post.description && (
                      <p className="text-sm sm:text-[15px] text-neutral-600 dark:text-neutral-300 leading-relaxed">
                        {post.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* 3. Attached Video Moment SECOND */}
                <VideoPlayerBox
                  videoUrl={post.videoUrl}
                  blobKey={post.blobKey}
                  posterColor={post.posterColor}
                  posterUrl={post.posterUrl}
                  title={post.title}
                  variant="journal"
                />

                {/* 4. Minimal Tactile Actions */}
                <div className="pt-1 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleLike(post.id)}
                      aria-pressed={post.likedByMe}
                      className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        post.likedByMe
                          ? 'bg-[#FACC15] text-[#111111] font-semibold'
                          : 'bg-white dark:bg-[#222222] text-neutral-700 dark:text-neutral-300 hover:text-[#111111] dark:hover:text-white border border-black/5 dark:border-white/10'
                      }`}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${post.likedByMe ? 'fill-[#111111]' : ''}`}
                      />
                      <span>Đồng cảm</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleSave(post.id)}
                      aria-pressed={post.savedByMe}
                      className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        post.savedByMe
                          ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                          : 'bg-white dark:bg-[#222222] text-neutral-700 dark:text-neutral-300 hover:text-[#111111] dark:hover:text-white border border-black/5 dark:border-white/10'
                      }`}
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 ${post.savedByMe ? 'fill-current' : ''}`}
                      />
                      <span>{post.savedByMe ? 'Đã lưu' : 'Lưu lại'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailPost(post)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-white dark:bg-[#222222] border border-black/5 dark:border-white/10 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] hover:bg-neutral-100 dark:hover:bg-[#2C2C2C] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Mở rộng</span>
                    </button>

                    {post.isUserOwned && (
                      <button
                        type="button"
                        onClick={() => onDeletePost(post.id)}
                        aria-label={`Xóa video ${post.title}`}
                        className="w-10 h-10 rounded-full bg-white dark:bg-[#222222] border border-black/5 dark:border-white/10 text-neutral-500 hover:text-red-600 dark:hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Detail Lightbox Modal — Intent-First Order */}
      {activeDetailPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeDetailPost.title}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDetailPost(null)}
        >
          <div
            className="w-full max-w-3xl rounded-3xl bg-white dark:bg-[#141414] border border-black/10 dark:border-white/15 p-5 sm:p-7 space-y-5 max-h-[90dvh] overflow-y-auto calm-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-flex items-center rounded-xl bg-[#FEF9C3] dark:bg-[#2A2410] px-3 py-1 text-xs font-semibold text-[#111111] dark:text-[#FACC15]">
                  Ý định:{' '}
                  {activeDetailPost.intents
                    .map((id) => INTENT_TAG_MAP[id]?.label || id)
                    .join(' · ')}
                </div>
                {activeDetailPost.customIntentNote && (
                  <div className="text-sm font-medium text-[#111111] dark:text-[#FACC15]">
                    “{activeDetailPost.customIntentNote}”
                  </div>
                )}
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  {activeDetailPost.title}
                </h2>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {activeDetailPost.authorName} · @{activeDetailPost.authorHandle} ·{' '}
                  {formatRelativeTimeVi(activeDetailPost.createdAt)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailPost(null)}
                aria-label="Đóng chi tiết"
                className="w-9 h-9 rounded-full bg-[#F4F4F4] dark:bg-[#222222] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeDetailPost.description && (
              <p className="text-sm sm:text-[15px] text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {activeDetailPost.description}
              </p>
            )}

            <VideoPlayerBox
              videoUrl={activeDetailPost.videoUrl}
              blobKey={activeDetailPost.blobKey}
              posterColor={activeDetailPost.posterColor}
              posterUrl={activeDetailPost.posterUrl}
              title={activeDetailPost.title}
              variant="journal"
            />

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/5 dark:border-white/10">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleLike(activeDetailPost.id)}
                  className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                    activeDetailPost.likedByMe
                      ? 'bg-[#FACC15] text-[#111111] font-semibold'
                      : 'bg-[#F4F4F4] dark:bg-[#222222] text-[#111111] dark:text-[#F5F5F5]'
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${activeDetailPost.likedByMe ? 'fill-[#111111]' : ''}`}
                  />
                  <span>Đồng cảm</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSave(activeDetailPost.id)}
                  className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                    activeDetailPost.savedByMe
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#F4F4F4] dark:bg-[#222222] text-[#111111] dark:text-[#F5F5F5]'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${activeDetailPost.savedByMe ? 'fill-current' : ''}`}
                  />
                  <span>{activeDetailPost.savedByMe ? 'Đã lưu' : 'Lưu lại'}</span>
                </button>
              </div>

              {activeDetailPost.isUserOwned && (
                <button
                  type="button"
                  onClick={() => {
                    onDeletePost(activeDetailPost.id);
                    setDetailPost(null);
                  }}
                  className="min-h-[40px] px-4 py-1.5 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa chia sẻ</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
