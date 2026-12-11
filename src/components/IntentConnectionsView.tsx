import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Heart,
  MessageCircle,
  Plus,
  Search,
  Sparkles,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import type {
  Intent,
  IntentMatch,
  MatchCandidate,
  Profile,
  Signal,
} from '../types/andrenna';
import { findKindredMatches } from '../lib/andrennaService';
import { useLanguage } from '../lib/i18n';
import { translateComfortTag } from '../lib/i18nPages';
import {
  INTENT_TAGS,
  INTENT_TAG_MAP,
  formatRelativeTimeVi,
  type IntentTagId,
  type VideoPost,
} from '../lib/videoFeedStore';
import {
  QUICK_INTENT_SUGGESTIONS,
  runIntentSearch,
  type IntentSearchResult,
  type IntentSearchScope,
} from '../lib/intentSearchEngine';
import { VideoPlayerBox } from './VideoPlayerBox';

export interface PartnerHint {
  display_name: string;
  handle: string;
  bio?: string;
  comfort_tags?: string[];
  intent_tags?: string[];
}

interface IntentConnectionsViewProps {
  currentUser: Profile;
  activeIntent: Intent | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  posts: VideoPost[];
  communityProfiles: Profile[];
  signals: Signal[];
  sessions: IntentMatch[];
  onStartChat: (candidate: MatchCandidate) => Promise<void>;
  onStartChatWithMember: (
    partnerId: string,
    reason: string,
    initialMessage?: string,
    partnerHint?: PartnerHint
  ) => Promise<void>;
  onOpenSession: (matchId: string) => void;
  onOpenJournals: () => void;
  onOpenCreateVideo: () => void;
  onToggleLikeVideo: (postId: string) => void;
  onToggleSaveVideo: (postId: string) => void;
}

const SCOPE_OPTIONS: Array<{ id: IntentSearchScope; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'journals', label: 'Journals' },
  { id: 'people', label: 'Người cùng ý định' },
  { id: 'conversations', label: 'Cuộc trò chuyện' },
];

export const IntentConnectionsView: React.FC<IntentConnectionsViewProps> = ({
  currentUser,
  activeIntent,
  searchQuery,
  onSearchChange,
  posts,
  communityProfiles,
  signals,
  sessions,
  onStartChat,
  onStartChatWithMember,
  onOpenSession,
  onOpenJournals,
  onOpenCreateVideo,
  onToggleLikeVideo,
  onToggleSaveVideo,
}) => {
  const { language } = useLanguage();
  const [candidates, setCandidates] = useState<MatchCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const [selectedIntentTags, setSelectedIntentTags] = useState<IntentTagId[]>([]);
  const [scope, setScope] = useState<IntentSearchScope>('all');
  const [previewJournal, setPreviewJournal] = useState<VideoPost | null>(null);

  // Sync external top search bar into Intent Search Bar
  useEffect(() => {
    setLocalQuery(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    findKindredMatches(currentUser, activeIntent)
      .then((list) => {
        if (active) setCandidates(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [currentUser, activeIntent]);

  const effectiveQuery = localQuery.trim();
  const hasActiveFilter =
    effectiveQuery.length > 0 ||
    selectedIntentTags.length > 0 ||
    scope !== 'all';

  const results = useMemo(
    () =>
      runIntentSearch({
        query: effectiveQuery,
        selectedIntentTags,
        scope,
        posts,
        candidates,
        communityProfiles,
        signals,
        sessions,
        currentUserId: currentUser.id,
      }),
    [
      effectiveQuery,
      selectedIntentTags,
      scope,
      posts,
      candidates,
      communityProfiles,
      signals,
      sessions,
      currentUser.id,
    ]
  );

  // Keep modal synced with latest like/save state
  const activePreviewJournal = useMemo(() => {
    if (!previewJournal) return null;
    return posts.find((p) => p.id === previewJournal.id) ?? null;
  }, [previewJournal, posts]);

  const handleInputChange = (value: string) => {
    setLocalQuery(value);
    onSearchChange(value);
  };

  const handleClearSearch = () => {
    setLocalQuery('');
    onSearchChange('');
  };

  const handleToggleTag = (tagId: IntentTagId) => {
    setSelectedIntentTags((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId]
    );
  };

  const handleApplySuggestion = (query: string, tagId?: IntentTagId) => {
    if (tagId) {
      setSelectedIntentTags((prev) =>
        prev.includes(tagId) ? prev : [...prev, tagId]
      );
      if (!effectiveQuery) {
        handleInputChange(query);
      }
    } else {
      handleInputChange(query);
    }
  };

  const handleResetAll = () => {
    handleClearSearch();
    setSelectedIntentTags([]);
    setScope('all');
  };

  const handleConnectJournalAuthor = async (post: VideoPost) => {
    if (post.authorId === currentUser.id || startingId === post.id) return;
    setStartingId(post.id);
    const intentTagLabels = post.intents.map(
      (id) => INTENT_TAG_MAP[id]?.label || id
    );
    const intentSummary = intentTagLabels.join(' · ');
    const reason = post.customIntentNote
      ? `Từ Intent Search Engine — "${post.customIntentNote}"`
      : `Cùng ý định Journal: ${intentSummary}`;
    const starterMsg = `Chào ${post.authorName}, mình tìm thấy Journal "${post.title}" qua Intent Search Engine và cảm thấy rất đồng điệu với ý định của bạn.`;

    try {
      await onStartChatWithMember(post.authorId, reason, starterMsg, {
        display_name: post.authorName,
        handle: post.authorHandle,
        bio: post.customIntentNote || post.description,
        comfort_tags: ['Ưu tiên nhắn tin'],
        intent_tags: intentTagLabels,
      });
    } finally {
      setStartingId(null);
    }
  };

  const handleConnectPerson = async (
    result: Extract<IntentSearchResult, { type: 'person' }>
  ) => {
    if (startingId === result.id) return;
    setStartingId(result.id);
    try {
      if (result.candidate) {
        await onStartChat(result.candidate);
      } else {
        await onStartChatWithMember(
          result.profile.id,
          `Từ Intent Search Engine: ${result.intentTopic}`,
          `Chào ${result.profile.display_name}, mình tìm thấy ý định "${result.intentTopic}" và muốn kết nối nhẹ nhàng cùng bạn.`,
          {
            display_name: result.profile.display_name,
            handle: result.profile.handle,
            bio: result.profile.bio || result.intentSummary,
            comfort_tags: result.profile.comfort_tags,
            intent_tags: result.intentLabels,
          }
        );
      }
    } finally {
      setStartingId(null);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-7">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF9C3] dark:bg-[#2A2410] px-3 py-1 text-[11px] font-semibold text-[#111111] dark:text-[#FACC15]">
            <Sparkles className="w-3 h-3" />
            <span>Intent Search Engine</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
            Tìm kiếm theo ý định thật
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
            Tìm Journals, người chia sẻ và cuộc trò chuyện đúng với nhu cầu hoặc tâm trạng hiện tại — không thuật toán gây nhiễu, không chỉ số đám đông.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateVideo}
          className="min-h-[42px] px-5 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Đăng Journal theo ý định</span>
        </button>
      </header>

      {/* INTENT SEARCH BAR & QUICK SUGGESTIONS */}
      <section
        aria-label="Thanh tìm kiếm ý định"
        className="rounded-3xl bg-[#F9F9F8] dark:bg-[#151515] border border-black/8 dark:border-white/10 p-4 sm:p-6 space-y-4"
      >
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-500 dark:text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={localQuery}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Nhập ý định, nhu cầu hoặc trạng thái (vd: học im lặng, cần yên tĩnh, collab...)"
            aria-label="Tìm kiếm theo ý định"
            className="w-full min-h-[48px] rounded-2xl bg-white dark:bg-[#202020] border border-black/10 dark:border-white/15 pl-11 pr-11 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
          />
          {localQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Xóa nhanh tìm kiếm"
              className="w-8 h-8 rounded-full bg-[#F4F4F4] dark:bg-[#2C2C2C] text-neutral-600 dark:text-neutral-300 hover:text-[#111111] dark:hover:text-white flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Suggestions when query is empty */}
        {!effectiveQuery && selectedIntentTags.length === 0 && (
          <div className="space-y-2 pt-0.5">
            <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Gợi ý ý định bấm nhanh:
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_INTENT_SUGGESTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleApplySuggestion(item.query, item.tagId)}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-white dark:bg-[#222222] hover:bg-[#FEF9C3] dark:hover:bg-[#2A2410] border border-black/8 dark:border-white/10 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Scope & Intent Tag Chips */}
        <div className="pt-2 border-t border-black/6 dark:border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="inline-flex items-center rounded-full bg-white dark:bg-[#202020] p-1 border border-black/6 dark:border-white/10 overflow-x-auto max-w-full no-scrollbar">
              {SCOPE_OPTIONS.map((opt) => {
                const active = scope === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScope(opt.id)}
                    className={`min-h-[34px] px-3.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] font-semibold'
                        : 'text-neutral-600 dark:text-neutral-300 hover:text-[#111111] dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetAll}
                className="text-xs font-medium text-[#111111] dark:text-[#FACC15] underline underline-offset-4 hover:opacity-80 cursor-pointer"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto sm:flex-wrap no-scrollbar pb-0.5">
            {INTENT_TAGS.map((tag) => {
              const active = selectedIntentTags.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleToggleTag(tag.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FACC15] text-[#111111] font-semibold'
                      : 'bg-white dark:bg-[#222222] text-neutral-700 dark:text-neutral-300 border border-black/8 dark:border-white/10 hover:text-[#111111] dark:hover:text-white'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  <span>{tag.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Search Summary Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap px-1">
        <div className="text-xs text-neutral-500 dark:text-neutral-400">
          {effectiveQuery ? (
            <span>
              Kết quả khớp ý định cho{' '}
              <strong className="font-semibold text-[#111111] dark:text-[#F5F5F5]">
                “{effectiveQuery}”
              </strong>{' '}
              · {results.length} mục phù hợp
            </span>
          ) : (
            <span>
              Hiển thị {results.length} mục theo ý định — sắp xếp theo mức độ đồng điệu nhu cầu
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenJournals}
          className="text-xs font-medium text-[#111111] dark:text-[#F5F5F5] hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
        >
          <Video className="w-3.5 h-3.5" />
          <span>Xem tất cả Journals</span>
        </button>
      </div>

      {/* RESULTS LIST */}
      {loading && candidates.length === 0 && posts.length === 0 ? (
        <div className="py-16 text-center text-sm text-neutral-400 dark:text-neutral-500">
          Đang tìm kiếm theo ý định...
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-3xl bg-[#F9F9F8] dark:bg-[#151515] border border-black/6 dark:border-white/10 p-8 sm:p-10 text-center space-y-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
              Chưa tìm thấy mục nào khớp với ý định này
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
              Bạn có thể thử cụm từ ngắn gọn hơn, chọn một thẻ ý định khác hoặc tự đăng một Journal mở đầu để người cùng tần số tìm thấy bạn.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
            <button
              type="button"
              onClick={handleResetAll}
              className="min-h-[42px] px-5 py-2 rounded-full bg-white dark:bg-[#222222] border border-black/10 dark:border-white/15 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
            >
              Xem tất cả ý định
            </button>
            <button
              type="button"
              onClick={onOpenCreateVideo}
              className="min-h-[42px] px-5 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Đăng Journal mới (+)</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {results.map((item) => {
            if (item.type === 'journal') {
              const post = item.post;
              const isOwn = post.authorId === currentUser.id;
              return (
                <article
                  key={item.id}
                  className="rounded-3xl bg-[#F9F9F8] dark:bg-[#151515] border border-black/6 dark:border-white/10 p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    {/* Highlighted Intent Badge */}
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <span className="inline-flex items-center rounded-xl bg-[#FEF9C3] dark:bg-[#2A2410] px-3 py-1.5 text-xs font-semibold text-[#111111] dark:text-[#FACC15]">
                        Ý định: {item.intentLabels.join(' · ')}
                      </span>
                      <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                        Journal · {item.matchBasis}
                      </span>
                    </div>

                    {post.customIntentNote && (
                      <div className="text-sm font-medium text-[#111111] dark:text-[#FACC15]">
                        “{post.customIntentNote}”
                      </div>
                    )}

                    <div className="space-y-1">
                      <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5] leading-snug">
                        {post.title}
                      </h2>
                      {post.description && (
                        <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-3">
                          {post.description}
                        </p>
                      )}
                    </div>

                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                        {post.authorName}
                      </span>{' '}
                      · @{post.authorHandle} · {formatRelativeTimeVi(post.createdAt)}
                    </div>
                  </div>

                  {/* Actions: View Journal & Message/Connect */}
                  <div className="pt-2 flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setPreviewJournal(post)}
                      className="flex-1 min-h-[42px] px-4 py-2 rounded-full bg-white dark:bg-[#222222] border border-black/10 dark:border-white/15 hover:bg-neutral-100 dark:hover:bg-[#2B2B2B] text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Xem Journal</span>
                    </button>

                    {!isOwn ? (
                      <button
                        type="button"
                        disabled={startingId === post.id}
                        onClick={() => handleConnectJournalAuthor(post)}
                        className="flex-1 min-h-[42px] px-4 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>
                          {startingId === post.id ? 'Đang mở...' : 'Nhắn tin / Kết nối'}
                        </span>
                      </button>
                    ) : (
                      <span className="min-h-[42px] px-4 py-2 rounded-full bg-black/5 dark:bg-white/10 text-xs font-medium text-neutral-600 dark:text-neutral-300 inline-flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Journal của bạn</span>
                      </span>
                    )}
                  </div>
                </article>
              );
            }

            if (item.type === 'person') {
              return (
                <article
                  key={item.id}
                  className="rounded-3xl bg-[#F9F9F8] dark:bg-[#151515] border border-black/6 dark:border-white/10 p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <span className="inline-flex items-center rounded-xl bg-[#FEF9C3] dark:bg-[#2A2410] px-3 py-1.5 text-xs font-semibold text-[#111111] dark:text-[#FACC15]">
                        Ý định: {item.intentLabels.join(' · ')}
                      </span>
                      <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                        {item.matchBasis}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                        {item.profile.display_name}
                      </h2>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        @{item.profile.handle}
                      </div>
                    </div>

                    <div className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5] leading-snug">
                      {item.intentTopic}
                    </div>

                    {item.intentSummary && (
                      <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-3">
                        {item.intentSummary}
                      </p>
                    )}

                    {item.profile.comfort_tags.length > 0 && (
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {item.profile.comfort_tags
                          .slice(0, 3)
                          .map((tg) => translateComfortTag(tg, language))
                          .join(' · ')}
                      </div>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={startingId === item.id}
                      onClick={() => handleConnectPerson(item)}
                      className="w-full min-h-[42px] px-5 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>
                        {startingId === item.id
                          ? 'Đang mở khung chat...'
                          : 'Nhắn tin / Kết nối riêng tư'}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            }

            // Conversation result
            const session = item.session;
            const partnerName = session.partner?.display_name || 'Thành viên';
            const partnerHandle = session.partner?.handle || 'thanhvien';
            return (
              <article
                key={item.id}
                className="rounded-3xl bg-[#F9F9F8] dark:bg-[#151515] border border-black/6 dark:border-white/10 p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center rounded-xl bg-[#FEF9C3] dark:bg-[#2A2410] px-3 py-1.5 text-xs font-semibold text-[#111111] dark:text-[#FACC15]">
                      Ý định: {item.intentLabels.join(' · ')}
                    </span>
                    <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {item.matchBasis}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      Cuộc trò chuyện với {partnerName}
                    </h2>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      @{partnerHandle}
                    </div>
                  </div>

                  {session.match_reason && (
                    <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed line-clamp-2">
                      {session.match_reason}
                    </p>
                  )}

                  {session.partner_intent?.inferred_topic && (
                    <div className="rounded-2xl bg-white dark:bg-[#222222] px-3.5 py-2.5 text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2 border border-black/5 dark:border-white/10">
                      Chủ đề ý định: {session.partner_intent.inferred_topic}
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onOpenSession(session.id)}
                    className="w-full min-h-[42px] px-5 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Mở trò chuyện riêng tư</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Journal Preview Modal directly from Intent Search Engine */}
      {activePreviewJournal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePreviewJournal.title}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewJournal(null)}
        >
          <div
            className="w-full max-w-3xl rounded-3xl bg-white dark:bg-[#141414] border border-black/10 dark:border-white/15 p-5 sm:p-7 space-y-5 max-h-[90dvh] overflow-y-auto calm-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-flex items-center rounded-xl bg-[#FEF9C3] dark:bg-[#2A2410] px-3 py-1 text-xs font-semibold text-[#111111] dark:text-[#FACC15]">
                  Ý định:{' '}
                  {activePreviewJournal.intents
                    .map((id) => INTENT_TAG_MAP[id]?.label || id)
                    .join(' · ')}
                </div>
                {activePreviewJournal.customIntentNote && (
                  <div className="text-sm font-medium text-[#111111] dark:text-[#FACC15]">
                    “{activePreviewJournal.customIntentNote}”
                  </div>
                )}
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  {activePreviewJournal.title}
                </h2>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {activePreviewJournal.authorName} · @{activePreviewJournal.authorHandle} ·{' '}
                  {formatRelativeTimeVi(activePreviewJournal.createdAt)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewJournal(null)}
                aria-label="Đóng chi tiết Journal"
                className="w-9 h-9 rounded-full bg-[#F4F4F4] dark:bg-[#222222] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activePreviewJournal.description && (
              <p className="text-sm sm:text-[15px] text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {activePreviewJournal.description}
              </p>
            )}

            <VideoPlayerBox
              videoUrl={activePreviewJournal.videoUrl}
              blobKey={activePreviewJournal.blobKey}
              posterColor={activePreviewJournal.posterColor}
              posterUrl={activePreviewJournal.posterUrl}
              title={activePreviewJournal.title}
              variant="journal"
            />

            <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-black/5 dark:border-white/10">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleLikeVideo(activePreviewJournal.id)}
                  className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                    activePreviewJournal.likedByMe
                      ? 'bg-[#FACC15] text-[#111111] font-semibold'
                      : 'bg-[#F4F4F4] dark:bg-[#222222] text-[#111111] dark:text-[#F5F5F5]'
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      activePreviewJournal.likedByMe ? 'fill-[#111111]' : ''
                    }`}
                  />
                  <span>Đồng cảm</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSaveVideo(activePreviewJournal.id)}
                  className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                    activePreviewJournal.savedByMe
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#F4F4F4] dark:bg-[#222222] text-[#111111] dark:text-[#F5F5F5]'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      activePreviewJournal.savedByMe ? 'fill-current' : ''
                    }`}
                  />
                  <span>{activePreviewJournal.savedByMe ? 'Đã lưu' : 'Lưu lại'}</span>
                </button>
              </div>

              {activePreviewJournal.authorId !== currentUser.id && (
                <button
                  type="button"
                  disabled={startingId === activePreviewJournal.id}
                  onClick={() => {
                    const target = activePreviewJournal;
                    setPreviewJournal(null);
                    handleConnectJournalAuthor(target);
                  }}
                  className="min-h-[40px] px-5 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Nhắn tin / Kết nối ngay</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
