import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Profile } from '../types/andrenna';
import {
  INTENT_TAGS,
  INTENT_TAG_MAP,
  extractYouTubeId,
  formatRelativeTimeVi,
  loadPostComments,
  resolveVideoBlobUrl,
  savePostComment,
  type FrameComment,
  type IntentTagId,
  type VideoPost,
} from '../lib/videoFeedStore';

interface FramesViewProps {
  posts: VideoPost[];
  currentUser?: Profile | null;
  globalSearchQuery: string;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onOpenCreateVideo: (kind: 'journal' | 'frame') => void;
  onSwitchToJournals: () => void;
  onConnectIntent?: (partnerId: string, reason: string, initialMessage?: string) => void;
}

export const FramesView: React.FC<FramesViewProps> = ({
  posts,
  currentUser,
  globalSearchQuery,
  onToggleLike,
  onToggleSave,
  onDeletePost,
  onOpenCreateVideo,
  onSwitchToJournals,
  onConnectIntent,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedIntent, setSelectedIntent] = useState<IntentTagId | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [pausedStates, setPausedStates] = useState<Record<string, boolean>>({});
  const [videoProgress, setVideoProgress] = useState<Record<string, number>>({});
  const [tapFeedback, setTapFeedback] = useState<{ id: string; type: 'play' | 'pause' } | null>(null);

  // Comments Bottom Sheet
  const [commentsOpenPostId, setCommentsOpenPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<FrameComment[]>([]);
  const [commentInput, setCommentInput] = useState('');

  // Toast feedback
  const [toastText, setToastText] = useState<string | null>(null);

  // Connect dialog
  const [connectPost, setConnectPost] = useState<VideoPost | null>(null);
  const [connectMessage, setConnectMessage] = useState('');

  // Filter frames by kind === 'frame' and selectedIntent / search
  const filteredFrames = useMemo(() => {
    return posts.filter((post) => {
      if (post.kind !== 'frame') return false;
      if (selectedIntent && !post.intents.includes(selectedIntent)) return false;
      if (globalSearchQuery.trim()) {
        const q = globalSearchQuery.trim().toLowerCase();
        const haystack = [
          post.title,
          post.description,
          post.customIntentNote || '',
          post.authorName,
          post.authorHandle,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [posts, selectedIntent, globalSearchQuery]);

  // Adjust activeIndex if filteredFrames length changed
  useEffect(() => {
    if (activeIndex >= filteredFrames.length && filteredFrames.length > 0) {
      setActiveIndex(0);
      containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [filteredFrames.length, activeIndex]);

  // Handle scroll snap detection
  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const height = el.clientHeight;
    if (height <= 0) return;
    const index = Math.round(el.scrollTop / height);
    if (index !== activeIndex && index >= 0 && index < filteredFrames.length) {
      setActiveIndex(index);
    }
  }, [activeIndex, filteredFrames.length]);

  // Keyboard navigation (ArrowUp, ArrowDown, j, k)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (commentsOpenPostId || connectPost) return;
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      } else if (e.key === 'm') {
        setIsMuted((prev) => !prev);
      } else if (e.key === ' ') {
        e.preventDefault();
        const curPost = filteredFrames[activeIndex];
        if (curPost) togglePlayPause(curPost.id);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, filteredFrames, commentsOpenPostId, connectPost]);

  const scrollToIndex = (idx: number) => {
    const el = containerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(filteredFrames.length - 1, idx));
    el.scrollTo({
      top: clamped * el.clientHeight,
      behavior: 'smooth',
    });
    setActiveIndex(clamped);
  };

  const togglePlayPause = (postId: string) => {
    setPausedStates((prev) => {
      const isCurrentlyPaused = Boolean(prev[postId]);
      const nextPaused = !isCurrentlyPaused;
      setTapFeedback({ id: postId, type: nextPaused ? 'pause' : 'play' });
      setTimeout(() => setTapFeedback(null), 700);
      return { ...prev, [postId]: nextPaused };
    });
  };

  const handleOpenComments = (post: VideoPost) => {
    setCommentsOpenPostId(post.id);
    setComments(loadPostComments(post.id));
    setCommentInput('');
  };

  const handleSendComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim() || !commentsOpenPostId) return;
    const author = {
      id: currentUser?.id || 'guest',
      name: currentUser?.display_name || 'Bạn',
      handle: currentUser?.handle || 'andrenna_member',
    };
    const saved = savePostComment(commentsOpenPostId, author, commentInput);
    setComments((prev) => [saved, ...prev]);
    setCommentInput('');
  };

  const handleShare = async (post: VideoPost) => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(
          `${window.location.origin}/frames#${post.id}`
        );
        showToast('Đã sao chép liên kết Frame!');
      } else {
        showToast('Đã lưu liên kết Frame.');
      }
    } catch {
      showToast('Đã sao chép liên kết Frame.');
    }
  };

  const showToast = (text: string) => {
    setToastText(text);
    setTimeout(() => setToastText(null), 2500);
  };

  const handleConfirmConnect = () => {
    if (!connectPost) return;
    const intentLabel =
      connectPost.intents.map((id) => INTENT_TAG_MAP[id]?.label || id).join(', ') ||
      'Cùng ý định';
    if (onConnectIntent) {
      onConnectIntent(
        connectPost.authorId,
        `Cùng ý định Frame: ${intentLabel}`,
        connectMessage.trim() ||
          `Chào ${connectPost.authorName}, mình xem Frame "${connectPost.title}" và thấy cùng ý định.`
      );
    }
    setConnectPost(null);
    setConnectMessage('');
    showToast('Đã mở luồng kết nối ý định!');
  };

  return (
    <div className="relative w-full h-[100dvh] bg-black text-white flex items-center justify-center overflow-hidden select-none">
      {/* Toast Notification */}
      {toastText && (
        <div className="fixed top-18 left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-in fade-in duration-200">
          <div className="rounded-full bg-[#111111]/90 text-white border border-white/20 px-4 py-1.5 text-xs font-semibold backdrop-blur-md shadow-2xl flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FACC15]" />
            <span>{toastText}</span>
          </div>
        </div>
      )}

      {/* FLOATING TOP INTENT FILTER BAR */}
      <header className="absolute top-16 sm:top-5 left-0 right-0 z-30 px-3 flex items-center justify-between gap-2 pointer-events-none max-w-4xl mx-auto">
        {/* Switch to Journals Button */}
        <button
          type="button"
          onClick={onSwitchToJournals}
          className="pointer-events-auto h-9 px-3.5 rounded-full bg-black/60 hover:bg-black/85 text-white/90 hover:text-white backdrop-blur-md border border-white/15 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-lg"
        >
          <span>Journals</span>
        </button>

        {/* Horizontal Intent Chips */}
        <div className="pointer-events-auto max-w-[calc(100vw-140px)] sm:max-w-xl overflow-x-auto calm-scroll flex items-center gap-1.5 p-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 shadow-xl">
          <button
            type="button"
            onClick={() => setSelectedIntent(null)}
            className={`min-h-[30px] px-3.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              selectedIntent === null
                ? 'bg-[#FACC15] text-[#111111] font-bold shadow-xs'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            Tất cả ý định
          </button>

          {INTENT_TAGS.map((tag) => {
            const active = selectedIntent === tag.id;
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => setSelectedIntent(tag.id)}
                className={`min-h-[30px] px-3.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1 ${
                  active
                    ? 'bg-[#FACC15] text-[#111111] font-bold shadow-xs'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                {active && <Check className="w-3 h-3 stroke-[3]" />}
                <span>{tag.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Global Mute Toggle */}
        <button
          type="button"
          onClick={() => setIsMuted((v) => !v)}
          aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          className="pointer-events-auto w-9 h-9 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-md border border-white/15 transition-colors cursor-pointer shrink-0 shadow-lg"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </header>

      {/* DESKTOP SIDE QUICK CONTROLS (NEXT/PREV) */}
      <aside className="hidden lg:flex fixed right-8 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-2 pointer-events-auto">
        <button
          type="button"
          disabled={activeIndex <= 0}
          onClick={() => scrollToIndex(activeIndex - 1)}
          aria-label="Frame trước"
          className="w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 disabled:opacity-30 text-white flex items-center justify-center border border-white/15 backdrop-blur-md cursor-pointer transition-colors"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
        <span className="text-[11px] font-mono text-white/60 tabular-nums">
          {filteredFrames.length > 0 ? activeIndex + 1 : 0} / {filteredFrames.length}
        </span>
        <button
          type="button"
          disabled={activeIndex >= filteredFrames.length - 1}
          onClick={() => scrollToIndex(activeIndex + 1)}
          aria-label="Frame tiếp theo"
          className="w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 disabled:opacity-30 text-white flex items-center justify-center border border-white/15 backdrop-blur-md cursor-pointer transition-colors"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </aside>

      {/* MAIN VERTICAL TIKTOK-STYLE CONTAINER */}
      <div className="w-full h-full max-w-[480px] mx-auto bg-black relative sm:border-x sm:border-white/10 shadow-2xl flex flex-col">
        {filteredFrames.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center text-[#FACC15]">
              <Sparkles className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-semibold">
                Chưa có Frame nào trong ý định này
              </h2>
              <p className="text-xs text-neutral-400 max-w-xs leading-relaxed">
                Hãy chuyển sang thẻ ý định khác hoặc là người đầu tiên đăng một khoảnh khắc ngắn!
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedIntent(null)}
                className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-xs font-medium cursor-pointer"
              >
                Xem tất cả
              </button>
              <button
                type="button"
                onClick={() => onOpenCreateVideo('frame')}
                className="px-5 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Đăng Frame (+)</span>
              </button>
            </div>
          </div>
        ) : (
          <div
            ref={containerRef}
            onScroll={handleScroll}
            className="w-full h-full overflow-y-scroll snap-y snap-mandatory calm-scroll relative"
            style={{ scrollSnapType: 'y mandatory' }}
          >
            {filteredFrames.map((frame, index) => {
              const isActive = index === activeIndex;
              const isPaused = Boolean(pausedStates[frame.id]);
              const intentTag =
                frame.intents[0] && INTENT_TAG_MAP[frame.intents[0]]
                  ? INTENT_TAG_MAP[frame.intents[0]]
                  : null;

              return (
                <FrameSlideItem
                  key={frame.id}
                  frame={frame}
                  isActive={isActive}
                  isPaused={isPaused}
                  isMuted={isMuted}
                  intentTagLabel={intentTag?.label || 'Cùng ý định'}
                  progress={videoProgress[frame.id] || 0}
                  onProgressUpdate={(prog) =>
                    setVideoProgress((prev) => ({ ...prev, [frame.id]: prog }))
                  }
                  onTapVideo={() => togglePlayPause(frame.id)}
                  showFeedback={tapFeedback?.id === frame.id ? tapFeedback.type : null}
                  // Action column callbacks
                  onLike={() => onToggleLike(frame.id)}
                  onSave={() => onToggleSave(frame.id)}
                  onOpenComments={() => handleOpenComments(frame)}
                  onConnect={() => setConnectPost(frame)}
                  onShare={() => handleShare(frame)}
                  onDelete={
                    frame.isUserOwned ? () => onDeletePost(frame.id) : undefined
                  }
                />
              );
            })}
          </div>
        )}
      </div>

      {/* COMMENTS / INTENT REFLECTIONS BOTTOM DRAWER */}
      {commentsOpenPostId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Phản hồi ý định"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end justify-center"
          onClick={() => setCommentsOpenPostId(null)}
        >
          <div
            className="w-full max-w-[480px] bg-[#141414] border-t border-white/15 rounded-t-3xl p-5 space-y-4 max-h-[68dvh] flex flex-col shadow-2xl animate-in slide-in-from-bottom-6 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-[#FACC15]" />
                <h3 className="font-display text-sm font-semibold text-[#F5F5F5]">
                  Phản hồi ý định ({comments.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCommentsOpenPostId(null)}
                aria-label="Đóng"
                className="w-8 h-8 rounded-full bg-[#222222] text-neutral-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Comments List */}
            <div className="flex-1 overflow-y-auto calm-scroll space-y-3 min-h-[160px] pr-1">
              {comments.length === 0 ? (
                <div className="text-center py-8 text-neutral-400 text-xs space-y-1">
                  <p className="font-medium text-neutral-300">Chưa có phản hồi nào</p>
                  <p>Hãy để lại vài dòng cảm nhận chân thành và nhẹ nhàng nhé.</p>
                </div>
              ) : (
                comments.map((comm) => (
                  <div
                    key={comm.id}
                    className="p-3 rounded-2xl bg-white/5 border border-white/5 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px] text-neutral-400">
                      <span className="font-medium text-white">
                        {comm.authorName} (@{comm.authorHandle})
                      </span>
                      <span>{formatRelativeTimeVi(comm.createdAt)}</span>
                    </div>
                    <p className="text-xs text-neutral-200 leading-relaxed">
                      {comm.content}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendComment} className="flex items-center gap-2 pt-2">
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Viết lời nhắn đồng điệu..."
                className="flex-1 h-10 rounded-full bg-white/10 border border-white/15 px-4 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
              />
              <button
                type="submit"
                disabled={!commentInput.trim()}
                aria-label="Gửi phản hồi"
                className="w-10 h-10 rounded-full bg-[#FACC15] hover:bg-[#EAB308] disabled:opacity-40 text-[#111111] flex items-center justify-center cursor-pointer shrink-0 transition-transform active:scale-95"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CONNECT INTENT MODAL */}
      {connectPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kết nối ý định"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConnectPost(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#141414] border border-white/15 p-5 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FACC15] text-[#111111] text-[10px] font-bold uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" />
                  <span>Kết nối ý định</span>
                </div>
                <h3 className="font-display text-base font-semibold text-white">
                  Kết nối với {connectPost.authorName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConnectPost(null)}
                aria-label="Đóng"
                className="w-8 h-8 rounded-full bg-[#222222] text-neutral-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-neutral-300 leading-relaxed">
              Hai bạn sẽ bắt đầu một cuộc trò chuyện yên tĩnh, không ồn ào xoay quanh Frame{' '}
              <strong className="text-white font-medium">"{connectPost.title}"</strong>.
            </p>

            <textarea
              rows={3}
              value={connectMessage}
              onChange={(e) => setConnectMessage(e.target.value)}
              placeholder={`Chào ${connectPost.authorName}, mình thấy cùng ý định với Frame này...`}
              className="w-full rounded-2xl bg-white/10 border border-white/15 p-3 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#FACC15] resize-none"
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConnectPost(null)}
                className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmConnect}
                className="px-5 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Bắt đầu kết nối</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* SLIDE ITEM COMPONENT (TIKTOK FULL-SCREEN CARD)                            */
/* -------------------------------------------------------------------------- */

interface FrameSlideItemProps {
  frame: VideoPost;
  isActive: boolean;
  isPaused: boolean;
  isMuted: boolean;
  intentTagLabel: string;
  progress: number;
  onProgressUpdate: (prog: number) => void;
  onTapVideo: () => void;
  showFeedback: 'play' | 'pause' | null;
  onLike: () => void;
  onSave: () => void;
  onOpenComments: () => void;
  onConnect: () => void;
  onShare: () => void;
  onDelete?: () => void;
}

const FrameSlideItem: React.FC<FrameSlideItemProps> = ({
  frame,
  isActive,
  isPaused,
  isMuted,
  intentTagLabel,
  progress,
  onProgressUpdate,
  onTapVideo,
  showFeedback,
  onLike,
  onSave,
  onOpenComments,
  onConnect,
  onShare,
  onDelete,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => {
    if (frame.blobKey) return '';
    return frame.videoUrl || '';
  });
  const [isResolving, setIsResolving] = useState(Boolean(frame.blobKey));
  const ytId = extractYouTubeId(frame.videoUrl || resolvedSrc);

  // Safe blob resolution
  useEffect(() => {
    let active = true;
    if (frame.blobKey) {
      setIsResolving(true);
      resolveVideoBlobUrl(frame.blobKey)
        .then((url) => {
          if (!active) return;
          setIsResolving(false);
          if (url) setResolvedSrc(url);
          else if (frame.videoUrl && !frame.videoUrl.startsWith('blob:')) {
            setResolvedSrc(frame.videoUrl);
          }
        })
        .catch(() => {
          if (!active) return;
          setIsResolving(false);
        });
    } else {
      setIsResolving(false);
      setResolvedSrc(frame.videoUrl || '');
    }
    return () => {
      active = false;
    };
  }, [frame.blobKey, frame.videoUrl]);

  // Autoplay / Pause management based on isActive & isPaused
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isActive && !isPaused) {
      video.play().catch(() => {
        // Autoplay policy handled silently
      });
    } else {
      video.pause();
    }
  }, [isActive, isPaused]);

  return (
    <div
      className="relative w-full h-full snap-start snap-always flex items-center justify-center bg-black overflow-hidden select-none"
      style={{ scrollSnapAlign: 'start', scrollSnapStop: 'always' }}
    >
      {/* VIDEO ELEMENT / YOUTUBE */}
      {ytId ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=${
            isActive ? 1 : 0
          }&loop=1&playlist=${ytId}&rel=0&modestbranding=1&playsinline=1`}
          title={frame.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          className="w-full h-full border-0 object-cover"
        />
      ) : isResolving ? (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#111111] text-neutral-400 space-y-2">
          <div className="w-8 h-8 rounded-full border-2 border-[#FACC15] border-t-transparent animate-spin" />
          <span className="text-xs">Đang tải video...</span>
        </div>
      ) : (
        <video
          ref={videoRef}
          src={resolvedSrc}
          poster={frame.posterUrl}
          playsInline
          loop
          muted={isMuted}
          preload="metadata"
          onClick={onTapVideo}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration > 0) {
              onProgressUpdate((v.currentTime / v.duration) * 100);
            }
          }}
          className="w-full h-full object-cover cursor-pointer"
        />
      )}

      {/* TOP & BOTTOM GRADIENTS FOR HIGH CONTRAST READABILITY */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/85" />

      {/* CENTER TAP FEEDBACK ICON (TIKTOK STYLE) */}
      {showFeedback && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20 animate-in zoom-in-75 fade-out-50 duration-500">
          <div className="w-16 h-16 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center text-white shadow-2xl">
            {showFeedback === 'play' ? (
              <Play className="w-8 h-8 fill-white ml-1" />
            ) : (
              <Pause className="w-8 h-8 fill-white" />
            )}
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT INFORMATION OVERLAY (INTENT FIRST) */}
      <div className="absolute bottom-18 sm:bottom-8 left-4 right-18 z-20 space-y-2 pointer-events-auto text-left">
        {/* Intent Badge */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#FACC15] text-[#111111] font-bold text-xs shadow-md tracking-tight">
            <Sparkles className="w-3.5 h-3.5 fill-[#111111]" />
            <span>Ý định: {intentTagLabel}</span>
          </span>
          <span className="text-[11px] text-white/70">
            {formatRelativeTimeVi(frame.createdAt)}
          </span>
        </div>

        {/* Custom Intent Quote */}
        {frame.customIntentNote && (
          <div className="text-sm font-semibold text-[#FACC15] drop-shadow-md">
            “{frame.customIntentNote}”
          </div>
        )}

        {/* Title */}
        <h2 className="font-display text-base sm:text-lg font-bold text-white drop-shadow-sm leading-snug line-clamp-2">
          {frame.title}
        </h2>

        {/* Description */}
        {frame.description && (
          <p className="text-xs sm:text-[13px] text-white/85 leading-relaxed line-clamp-2 drop-shadow-xs max-w-sm">
            {frame.description}
          </p>
        )}

        {/* Author Line */}
        <div className="text-xs text-white/90 flex items-center gap-1 pt-0.5">
          <span className="font-semibold text-white">@{frame.authorHandle}</span>
          <span className="text-white/60">·</span>
          <span className="text-white/75">{frame.authorName}</span>
        </div>
      </div>

      {/* RIGHT-SIDE ACTION COLUMN (TIKTOK STYLE, THUMB-FRIENDLY) */}
      <div className="absolute right-3 sm:right-4 bottom-18 sm:bottom-10 z-20 flex flex-col items-center gap-4 sm:gap-4.5 pointer-events-auto">
        {/* Author Avatar with quick plus */}
        <div className="relative group cursor-pointer" onClick={onConnect}>
          <div className="w-11 h-11 rounded-full border-2 border-[#FACC15] bg-[#222222] text-[#FACC15] font-display font-bold text-xs flex items-center justify-center uppercase shadow-lg overflow-hidden">
            {frame.authorName.charAt(0) || 'A'}
          </div>
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-[#FACC15] text-[#111111] flex items-center justify-center text-[10px] font-bold shadow-xs">
            +
          </span>
        </div>

        {/* Heart / Đồng cảm */}
        <button
          type="button"
          onClick={onLike}
          aria-label={frame.likedByMe ? 'Bỏ đồng cảm' : 'Đồng cảm Frame này'}
          className="flex flex-col items-center gap-1 text-white group cursor-pointer"
        >
          <span
            className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md transition-all active:scale-75 shadow-lg ${
              frame.likedByMe
                ? 'bg-[#FACC15] text-[#111111]'
                : 'bg-black/50 hover:bg-black/75 text-white'
            }`}
          >
            <Heart
              className={`w-5 h-5 ${frame.likedByMe ? 'fill-[#111111]' : ''}`}
            />
          </span>
          <span className="text-[11px] font-semibold tabular-nums drop-shadow-xs">
            {frame.likesCount}
          </span>
        </button>

        {/* Comments / Phản hồi ý định */}
        <button
          type="button"
          onClick={onOpenComments}
          aria-label="Phản hồi ý định"
          className="flex flex-col items-center gap-1 text-white group cursor-pointer"
        >
          <span className="w-11 h-11 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-md transition-transform active:scale-90 shadow-lg">
            <MessageCircle className="w-5 h-5" />
          </span>
          <span className="text-[11px] font-semibold drop-shadow-xs">
            Phản hồi
          </span>
        </button>

        {/* Connect / Kết nối ý định */}
        <button
          type="button"
          onClick={onConnect}
          aria-label="Kết nối theo ý định"
          className="flex flex-col items-center gap-1 text-white group cursor-pointer"
        >
          <span className="w-11 h-11 rounded-full bg-[#FEF9C3]/20 hover:bg-[#FEF9C3]/35 text-[#FACC15] border border-[#FACC15]/40 flex items-center justify-center backdrop-blur-md transition-transform active:scale-90 shadow-lg">
            <Sparkles className="w-5 h-5" />
          </span>
          <span className="text-[11px] font-semibold text-[#FACC15] drop-shadow-xs">
            Kết nối
          </span>
        </button>

        {/* Save / Lưu Frame */}
        <button
          type="button"
          onClick={onSave}
          aria-label={frame.savedByMe ? 'Bỏ lưu' : 'Lưu Frame'}
          className="flex flex-col items-center gap-1 text-white group cursor-pointer"
        >
          <span
            className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md transition-all active:scale-90 shadow-lg ${
              frame.savedByMe
                ? 'bg-white text-[#111111]'
                : 'bg-black/50 hover:bg-black/75 text-white'
            }`}
          >
            <Bookmark
              className={`w-5 h-5 ${frame.savedByMe ? 'fill-current' : ''}`}
            />
          </span>
          <span className="text-[11px] font-semibold drop-shadow-xs">
            {frame.savedByMe ? 'Đã lưu' : 'Lưu'}
          </span>
        </button>

        {/* Share / Chia sẻ */}
        <button
          type="button"
          onClick={onShare}
          aria-label="Chia sẻ liên kết"
          className="flex flex-col items-center gap-1 text-white group cursor-pointer"
        >
          <span className="w-11 h-11 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-md transition-transform active:scale-90 shadow-lg">
            <Share2 className="w-5 h-5" />
          </span>
          <span className="text-[11px] font-semibold drop-shadow-xs">
            Chia sẻ
          </span>
        </button>

        {/* Delete button for user's own frame */}
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label="Xóa Frame của tôi"
            className="flex flex-col items-center gap-1 text-neutral-400 hover:text-red-400 group cursor-pointer"
          >
            <span className="w-9 h-9 rounded-full bg-black/50 hover:bg-red-950/60 text-neutral-400 hover:text-red-400 flex items-center justify-center backdrop-blur-md transition-all active:scale-90 shadow-lg">
              <Trash2 className="w-4 h-4" />
            </span>
          </button>
        )}
      </div>

      {/* BOTTOM SLIM PROGRESS BAR (TIKTOK STYLE) */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20 z-30">
        <div
          className="h-full bg-[#FACC15] transition-all duration-100"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};
