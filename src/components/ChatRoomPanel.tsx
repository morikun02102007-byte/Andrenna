import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type {
  IntentMatch,
  Profile,
  SessionMessage,
  SmallGroupMessage,
  SmallGroupRoom,
} from '../types/andrenna';
import {
  createCometChatSmallGroup,
  fetchCometChatDirectMessages,
  fetchCometChatGroupMessages,
  fetchCometChatSmallGroups,
  getCometChatStatus,
  sendCometChatDirectMessage,
  sendCometChatGroupMessage,
  subscribeCometChatDirectMessages,
  subscribeCometChatGroupMessages,
} from '../lib/cometChatService';
import { INTENT_TAGS } from '../lib/videoFeedStore';
import { useLanguage } from '../lib/i18n';
import { translateComfortTag } from '../lib/i18nPages';

interface ChatRoomPanelProps {
  currentUser: Profile;
  sessions: IntentMatch[];
  activeSessionId: string | null;
  onSelectSession: (matchId: string | null) => void;
  onCloseSession: (matchId: string) => Promise<void>;
  onOpenJournals?: () => void;
  onOpenIntentSearch?: () => void;
}

type ThreadFilter = 'all' | 'direct' | 'groups';

function formatTime(iso: string, htmlLang: string): string {
  try {
    return new Date(iso).toLocaleTimeString(htmlLang || 'vi', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function resolveSessionIntentTags(session: IntentMatch): string[] {
  const tags: string[] = [];
  if (session.intent_tags?.length) {
    tags.push(...session.intent_tags);
  }
  if (session.partner_intent?.inferred_topic) {
    tags.push(session.partner_intent.inferred_topic);
  }
  return Array.from(new Set(tags.map((t) => t.trim()).filter(Boolean))).slice(0, 3);
}

export const ChatRoomPanel: React.FC<ChatRoomPanelProps> = ({
  currentUser,
  sessions,
  activeSessionId,
  onSelectSession,
  onCloseSession,
  onOpenJournals,
  onOpenIntentSearch,
}) => {
  const { language, languageMeta, pages } = useLanguage();
  const msgT = pages.messages;
  const labels = pages.labels;

  const [threadFilter, setThreadFilter] = useState<ThreadFilter>('all');
  const [groups, setGroups] = useState<SmallGroupRoom[]>(() =>
    fetchCometChatSmallGroups()
  );
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);

  const [directMessages, setDirectMessages] = useState<SessionMessage[]>([]);
  const [groupMessages, setGroupMessages] = useState<SmallGroupMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [closing, setClosing] = useState(false);

  // Create Small Group modal
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [newGroupTitle, setNewGroupTitle] = useState('');
  const [newGroupSubtitle, setNewGroupSubtitle] = useState('');
  const [newGroupIntent, setNewGroupIntent] = useState<string>(
    INTENT_TAGS[0]?.label || 'Tìm người đồng hành'
  );
  const [creatingGroup, setCreatingGroup] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const cometStatus = getCometChatStatus();

  const resolvedDirect = useMemo(() => {
    if (activeGroupId) return null;
    if (activeSessionId) {
      return sessions.find((s) => s.id === activeSessionId) || sessions[0] || null;
    }
    return sessions[0] || null;
  }, [activeGroupId, activeSessionId, sessions]);

  const resolvedGroup = useMemo(() => {
    if (!activeGroupId) return null;
    return groups.find((g) => g.id === activeGroupId) || null;
  }, [activeGroupId, groups]);

  const isGroupMode = Boolean(resolvedGroup);
  const hasSelectionOnMobile = Boolean(activeSessionId || activeGroupId);

  // If user switches filter to 'groups' and no group is selected yet, auto-pick first group
  useEffect(() => {
    if (threadFilter === 'groups' && !activeGroupId && groups.length > 0) {
      setActiveGroupId(groups[0].id);
      onSelectSession(null);
    } else if (threadFilter === 'direct' && activeGroupId) {
      setActiveGroupId(null);
      if (sessions.length > 0) {
        onSelectSession(sessions[0].id);
      }
    }
  }, [threadFilter, activeGroupId, groups, sessions, onSelectSession]);

  // If no 1-1 sessions exist at all and no group is active yet on desktop, keep clean state or let user pick a group
  useEffect(() => {
    if (activeSessionId && activeGroupId) {
      setActiveGroupId(null);
    }
  }, [activeSessionId, activeGroupId]);

  // Subscribe to 1-1 messages via CometChat service
  useEffect(() => {
    if (!resolvedDirect || isGroupMode) {
      setDirectMessages([]);
      return;
    }

    let cancelled = false;
    setLoadingMessages(true);

    fetchCometChatDirectMessages(
      resolvedDirect.id,
      resolvedDirect.partner?.id,
      currentUser.id
    ).then((rows) => {
      if (!cancelled) {
        setDirectMessages(rows);
        setLoadingMessages(false);
      }
    });

    const unsubscribe = subscribeCometChatDirectMessages(
      resolvedDirect.id,
      resolvedDirect.partner?.id,
      (newMsg) => {
        setDirectMessages((prev) => {
          if (prev.some((m) => m.id === newMsg.id)) return prev;
          return [...prev, newMsg];
        });
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [resolvedDirect?.id, resolvedDirect?.partner?.id, currentUser.id, isGroupMode]);

  // Subscribe to Small Group messages via CometChat service
  useEffect(() => {
    if (!resolvedGroup) {
      setGroupMessages([]);
      return;
    }

    let cancelled = false;
    setLoadingMessages(true);

    fetchCometChatGroupMessages(resolvedGroup).then((rows) => {
      if (!cancelled) {
        setGroupMessages(rows);
        setLoadingMessages(false);
      }
    });

    const unsubscribe = subscribeCometChatGroupMessages(
      resolvedGroup.id,
      (newMsg) => {
        setGroupMessages((prev) => {
          if (prev.some((m) => m.id === newMsg.id)) return prev;
          return [...prev, newMsg];
        });
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [resolvedGroup?.id]);

  // Auto-scroll when message list updates
  const activeMessageCount = isGroupMode ? groupMessages.length : directMessages.length;
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [activeMessageCount, resolvedDirect?.id, resolvedGroup?.id]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    if (resolvedGroup) {
      setDraft('');
      setSending(true);
      try {
        const sent = await sendCometChatGroupMessage({
          room: resolvedGroup,
          sender: currentUser,
          content: text,
        });
        if (sent) {
          setGroupMessages((prev) =>
            prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
          );
        }
      } finally {
        setSending(false);
      }
      return;
    }

    if (resolvedDirect) {
      setDraft('');
      setSending(true);
      try {
        const intentTags = resolveSessionIntentTags(resolvedDirect);
        const sent = await sendCometChatDirectMessage({
          matchId: resolvedDirect.id,
          senderId: currentUser.id,
          partnerId: resolvedDirect.partner?.id,
          partnerName: resolvedDirect.partner?.display_name,
          content: text,
          intentTags,
          matchReason: resolvedDirect.match_reason,
        });
        if (sent) {
          setDirectMessages((prev) =>
            prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
          );
        }
      } finally {
        setSending(false);
      }
    }
  };

  const handleCloseDirect = async () => {
    if (!resolvedDirect || closing) return;
    setClosing(true);
    try {
      await onCloseSession(resolvedDirect.id);
    } finally {
      setClosing(false);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupTitle.trim() || creatingGroup) return;
    setCreatingGroup(true);
    try {
      const created = await createCometChatSmallGroup({
        title: newGroupTitle,
        subtitle: newGroupSubtitle,
        intentTag: newGroupIntent,
      });
      if (created) {
        setGroups(fetchCometChatSmallGroups());
        setActiveGroupId(created.id);
        onSelectSession(null);
        setThreadFilter('groups');
        setCreateGroupOpen(false);
        setNewGroupTitle('');
        setNewGroupSubtitle('');
      }
    } finally {
      setCreatingGroup(false);
    }
  };

  const showDirectList = threadFilter === 'all' || threadFilter === 'direct';
  const showGroupList = threadFilter === 'all' || threadFilter === 'groups';

  const activeIntentTags = resolvedDirect
    ? resolveSessionIntentTags(resolvedDirect)
    : [];
  const icebreakerText =
    resolvedDirect?.partner_intent?.icebreaker || msgT.defaultIcebreaker;

  return (
    <div className="w-full max-w-6xl mx-auto flex-1 flex flex-col md:flex-row gap-5 min-h-0">
      {/* Left Conversation Sidebar (1-1 & Small Groups via CometChat) */}
      <aside
        className={`${
          hasSelectionOnMobile ? 'hidden md:flex' : 'flex'
        } md:w-80 shrink-0 flex-col gap-3 min-h-0`}
      >
        {/* Minimalist CometChat Header + Filter Tabs */}
        <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#151515] p-3.5 space-y-3 border border-black/5 dark:border-white/10">
          <div className="flex items-center justify-between gap-2 px-1">
            <div>
              <h1 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                Tin nhắn
              </h1>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {cometStatus.statusLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateGroupOpen(true)}
              className="min-h-[34px] px-3 py-1.5 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nhóm nhỏ</span>
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Lọc loại cuộc trò chuyện"
            className="grid grid-cols-3 gap-1 rounded-full bg-white dark:bg-[#202020] p-1 border border-black/5 dark:border-white/10"
          >
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'direct', label: `1-1 (${sessions.length})` },
                { id: 'groups', label: `Nhóm (${groups.length})` },
              ] as const
            ).map((tab) => {
              const active = threadFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setThreadFilter(tab.id)}
                  className={`py-1.5 px-2 rounded-full text-[11px] font-medium transition-colors cursor-pointer truncate ${
                    active
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] font-semibold'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable List of 1-1 Sessions and Small Groups */}
        <div className="flex-1 overflow-y-auto calm-scroll space-y-4 pr-0.5">
          {showDirectList && (
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 px-2">
                Kết nối 1-1 ({sessions.length})
              </div>

              {sessions.length === 0 ? (
                <div className="rounded-2xl bg-[#F7F7F7] dark:bg-[#151515] p-4 text-xs text-neutral-500 dark:text-neutral-400 space-y-2.5 border border-black/5 dark:border-white/10">
                  <p className="leading-relaxed">
                    Chưa có cuộc trò chuyện 1-1 nào. Bạn có thể mở chat trực tiếp từ Journals hoặc Intent Search Engine.
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {onOpenIntentSearch && (
                      <button
                        type="button"
                        onClick={onOpenIntentSearch}
                        className="px-3 py-1.5 rounded-full bg-[#FACC15] text-[#111111] text-[11px] font-semibold cursor-pointer"
                      >
                        Mở Intent Search Engine
                      </button>
                    )}
                    {onOpenJournals && (
                      <button
                        type="button"
                        onClick={onOpenJournals}
                        className="px-3 py-1.5 rounded-full bg-white dark:bg-[#222222] text-[#111111] dark:text-[#F5F5F5] text-[11px] font-medium border border-black/10 dark:border-white/10 cursor-pointer"
                      >
                        Xem Journals
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                sessions.map((session) => {
                  const isSelected = !isGroupMode && resolvedDirect?.id === session.id;
                  const tags = resolveSessionIntentTags(session);
                  return (
                    <button
                      key={session.id}
                      type="button"
                      onClick={() => {
                        setActiveGroupId(null);
                        onSelectSession(session.id);
                      }}
                      className={`w-full text-left rounded-3xl p-4 transition-colors cursor-pointer space-y-2 ${
                        isSelected
                          ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                          : 'bg-[#F7F7F7] hover:bg-[#EFEFEF] dark:bg-[#161616] dark:hover:bg-[#1F1F1F] text-[#111111] dark:text-[#F5F5F5]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display font-semibold text-sm truncate">
                          {session.partner?.display_name || labels.memberFallback}
                        </span>
                        <span
                          className={`text-[11px] shrink-0 ${
                            isSelected
                              ? 'text-neutral-300 dark:text-neutral-600'
                              : 'text-neutral-400 dark:text-neutral-500'
                          }`}
                        >
                          @{session.partner?.handle || 'thanhvien'}
                        </span>
                      </div>

                      {tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[10px] font-semibold ${
                                isSelected
                                  ? 'bg-[#FACC15] text-[#111111]'
                                  : 'bg-[#FEF9C3] dark:bg-[#2A2410] text-[#111111] dark:text-[#FACC15]'
                              }`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {session.match_reason && (
                        <p
                          className={`text-[11px] line-clamp-1 ${
                            isSelected
                              ? 'text-neutral-300 dark:text-neutral-600'
                              : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          {session.match_reason}
                        </p>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}

          {showGroupList && (
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 px-2">
                Nhóm nhỏ theo ý định ({groups.length})
              </div>

              {groups.map((room) => {
                const isSelected = resolvedGroup?.id === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => {
                      onSelectSession(null);
                      setActiveGroupId(room.id);
                    }}
                    className={`w-full text-left rounded-3xl p-4 transition-colors cursor-pointer space-y-2 ${
                      isSelected
                        ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                        : 'bg-[#F7F7F7] hover:bg-[#EFEFEF] dark:bg-[#161616] dark:hover:bg-[#1F1F1F] text-[#111111] dark:text-[#F5F5F5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-semibold text-sm truncate inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span className="truncate">{room.title}</span>
                      </span>
                      {room.member_count && (
                        <span
                          className={`text-[11px] tabular-nums shrink-0 ${
                            isSelected
                              ? 'text-neutral-300 dark:text-neutral-600'
                              : 'text-neutral-400 dark:text-neutral-500'
                          }`}
                        >
                          {room.member_count} người
                        </span>
                      )}
                    </div>

                    {room.intent_tag && (
                      <div>
                        <span
                          className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[10px] font-semibold ${
                            isSelected
                              ? 'bg-[#FACC15] text-[#111111]'
                              : 'bg-[#FEF9C3] dark:bg-[#2A2410] text-[#111111] dark:text-[#FACC15]'
                          }`}
                        >
                          Ý định: {room.intent_tag}
                        </span>
                      </div>
                    )}

                    <p
                      className={`text-[11px] line-clamp-1 ${
                        isSelected
                          ? 'text-neutral-300 dark:text-neutral-600'
                          : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      {room.rhythm_label}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Right Active Thread Panel */}
      {resolvedGroup ? (
        <section
          className={`${
            hasSelectionOnMobile ? 'flex' : 'hidden md:flex'
          } flex-1 flex-col min-h-0 bg-[#F9F9F9] dark:bg-[#141414] rounded-3xl p-4 sm:p-6 border border-black/5 dark:border-white/10`}
        >
          {/* Small Group Header */}
          <div className="flex items-start justify-between gap-3 pb-4 shrink-0 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex items-start gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setActiveGroupId(null)}
                aria-label="Quay lại danh sách"
                className="md:hidden w-10 h-10 rounded-full bg-white dark:bg-[#222222] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display font-semibold text-lg text-[#111111] dark:text-[#F5F5F5] truncate">
                    {resolvedGroup.title}
                  </h2>
                  {resolvedGroup.intent_tag && (
                    <span className="inline-flex items-center rounded-xl bg-[#FACC15] px-2.5 py-0.5 text-[11px] font-semibold text-[#111111]">
                      Ý định: {resolvedGroup.intent_tag}
                    </span>
                  )}
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  Nhóm nhỏ · {resolvedGroup.rhythm_label}
                  {resolvedGroup.member_count
                    ? ` · ${resolvedGroup.member_count} thành viên`
                    : ''}
                </div>
              </div>
            </div>
          </div>

          {/* Group Messages */}
          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto calm-scroll space-y-3 py-3"
          >
            <div className="rounded-2xl bg-white dark:bg-[#1E1E1E] p-4 space-y-2 border border-black/5 dark:border-white/10">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#111111] dark:text-[#FACC15]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Không gian nhóm nhỏ · CometChat</span>
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {resolvedGroup.subtitle}
              </p>
            </div>

            {loadingMessages ? (
              <div className="py-10 text-center text-xs text-neutral-400 dark:text-neutral-500">
                Đang tải tin nhắn nhóm...
              </div>
            ) : groupMessages.length === 0 ? (
              <div className="py-10 text-center text-xs text-neutral-400 dark:text-neutral-500">
                Nhóm nhỏ đang yên tĩnh. Bạn có thể gửi vài dòng mở lời nhẹ nhàng bất cứ lúc nào.
              </div>
            ) : (
              groupMessages.map((msg) => {
                const isOwn = msg.sender_id === currentUser.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                  >
                    {!isOwn && (
                      <span className="px-2 mb-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                        {msg.sender_name} · @{msg.sender_handle}
                      </span>
                    )}
                    <div
                      className={`max-w-[82%] rounded-3xl px-4 py-3 text-sm leading-relaxed ${
                        isOwn
                          ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                          : 'bg-white text-[#111111] dark:bg-[#222222] dark:text-[#F5F5F5] border border-black/5 dark:border-white/10'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                    </div>
                    <span className="mt-1 px-2 text-[11px] text-neutral-400 dark:text-neutral-500 tabular-nums">
                      {formatTime(msg.created_at, languageMeta.htmlLang)}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* Group Composer */}
          <form
            onSubmit={handleSend}
            className="pt-3 shrink-0 flex items-center gap-2"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Nhắn nhẹ vào nhóm ${resolvedGroup.title}...`}
              className="flex-1 min-h-[48px] rounded-full bg-white dark:bg-[#222222] border border-black/6 dark:border-white/10 px-5 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label="Gửi tin nhắn vào nhóm"
              className="w-12 h-12 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] flex items-center justify-center transition-colors disabled:opacity-40 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      ) : resolvedDirect ? (
        <section
          className={`${
            hasSelectionOnMobile ? 'flex' : 'hidden md:flex'
          } flex-1 flex-col min-h-0 bg-[#F9F9F9] dark:bg-[#141414] rounded-3xl p-4 sm:p-6 border border-black/5 dark:border-white/10`}
        >
          {/* 1-1 Minimal Top Bar with Intent Badge */}
          <div className="flex items-start justify-between gap-3 pb-4 shrink-0 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex items-start gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => onSelectSession(null)}
                aria-label={msgT.backToListAria}
                className="md:hidden w-10 h-10 rounded-full bg-white dark:bg-[#222222] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="font-display font-semibold text-lg text-[#111111] dark:text-[#F5F5F5] truncate">
                    {resolvedDirect.partner?.display_name || labels.memberFallback}
                  </div>
                  {activeIntentTags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center rounded-xl bg-[#FACC15] px-2.5 py-0.5 text-[11px] font-semibold text-[#111111]"
                    >
                      Ý định: {tag}
                    </span>
                  ))}
                </div>
                <div className="text-xs text-neutral-400 dark:text-neutral-500 truncate">
                  @{resolvedDirect.partner?.handle || 'thanhvien'}
                  {resolvedDirect.partner?.comfort_tags?.length
                    ? ` · ${resolvedDirect.partner.comfort_tags
                        .slice(0, 2)
                        .map((tg) => translateComfortTag(tg, language))
                        .join(' · ')}`
                    : ''}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCloseDirect}
              disabled={closing}
              className="min-h-[38px] px-4 py-2 rounded-full bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2A2A2A] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] border border-black/5 dark:border-white/10 inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{closing ? msgT.closing : msgT.closeSession}</span>
            </button>
          </div>

          {/* 1-1 Messages */}
          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto calm-scroll space-y-3 py-3"
          >
            {/* Intent Connection Context Card */}
            <div className="rounded-2xl bg-white dark:bg-[#1E1E1E] p-4 space-y-2.5 border border-black/5 dark:border-white/10">
              {(activeIntentTags.length > 0 || resolvedDirect.match_reason) && (
                <div className="space-y-1.5 pb-2.5 border-b border-black/[0.06] dark:border-white/[0.08]">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                      {msgT.connectionContextLabel}
                    </span>
                    {activeIntentTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {activeIntentTags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center rounded-lg bg-[#FEF9C3] dark:bg-[#2A2410] px-2 py-0.5 text-[11px] font-semibold text-[#111111] dark:text-[#FACC15]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {resolvedDirect.match_reason && (
                    <p className="text-xs text-[#111111] dark:text-[#F5F5F5] leading-relaxed">
                      {resolvedDirect.match_reason}
                    </p>
                  )}
                </div>
              )}

              <div className="text-[11px] text-neutral-400 dark:text-neutral-500">
                {msgT.icebreakerLabel}
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                “{icebreakerText}”
              </p>
              {directMessages.length === 0 && (
                <button
                  type="button"
                  onClick={() => setDraft(icebreakerText)}
                  className="text-xs font-semibold text-[#111111] dark:text-[#FACC15] underline underline-offset-4 cursor-pointer"
                >
                  {msgT.useIcebreakerBtn}
                </button>
              )}
            </div>

            {loadingMessages ? (
              <div className="py-10 text-center text-xs text-neutral-400 dark:text-neutral-500">
                {msgT.loadingMessages}
              </div>
            ) : directMessages.length === 0 ? (
              <div className="py-10 text-center text-xs text-neutral-400 dark:text-neutral-500">
                {msgT.emptyMessages}
              </div>
            ) : (
              directMessages.map((msg) => {
                const isOwn = msg.sender_id === currentUser.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-3xl px-4 py-3 text-sm leading-relaxed ${
                        isOwn
                          ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                          : 'bg-white text-[#111111] dark:bg-[#222222] dark:text-[#F5F5F5] border border-black/5 dark:border-white/10'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                    </div>
                    <span className="mt-1 px-2 text-[11px] text-neutral-400 dark:text-neutral-500 tabular-nums">
                      {formatTime(msg.created_at, languageMeta.htmlLang)}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* 1-1 Composer */}
          <form
            onSubmit={handleSend}
            className="pt-3 shrink-0 flex items-center gap-2"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={msgT.composerPlaceholder}
              className="flex-1 min-h-[48px] rounded-full bg-white dark:bg-[#222222] border border-black/6 dark:border-white/10 px-5 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label={msgT.sendAria}
              className="w-12 h-12 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] flex items-center justify-center transition-colors disabled:opacity-40 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      ) : (
        /* Empty Right Canvas when 1-1 has no threads yet */
        <section className="hidden md:flex flex-1 flex-col items-center justify-center bg-[#F9F9F9] dark:bg-[#141414] rounded-3xl p-8 text-center border border-black/5 dark:border-white/10 space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#FEF9C3] dark:bg-[#2A2410] flex items-center justify-center text-[#111111] dark:text-[#FACC15]">
            <MessageCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-md">
            <h2 className="font-display text-2xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
              Chọn một cuộc trò chuyện hoặc nhóm nhỏ
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Mở nhóm nhỏ ở danh sách bên trái hoặc tìm người đồng điệu qua Intent Search Engine để bắt đầu nhắn tin bảo mật qua CometChat.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 flex-wrap">
            {groups[0] && (
              <button
                type="button"
                onClick={() => {
                  setThreadFilter('groups');
                  setActiveGroupId(groups[0].id);
                }}
                className="min-h-[42px] px-5 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Vào nhóm nhỏ ngay</span>
              </button>
            )}
            {onOpenIntentSearch && (
              <button
                type="button"
                onClick={onOpenIntentSearch}
                className="min-h-[42px] px-5 py-2 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-semibold cursor-pointer"
              >
                Tìm qua Intent Search Engine
              </button>
            )}
          </div>
        </section>
      )}

      {/* Modal Tạo Nhóm Nhỏ Theo Ý Định */}
      {createGroupOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tạo nhóm nhỏ theo ý định"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => !creatingGroup && setCreateGroupOpen(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141414] border border-black/10 dark:border-white/15 p-5 sm:p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  CometChat · Nhóm nhỏ
                </div>
                <h2 className="font-display text-xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Mở nhóm nhỏ theo ý định
                </h2>
              </div>
              <button
                type="button"
                disabled={creatingGroup}
                onClick={() => setCreateGroupOpen(false)}
                aria-label="Đóng"
                className="w-9 h-9 rounded-full bg-[#F4F4F4] dark:bg-[#222222] text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] block">
                  Tên nhóm nhỏ
                </label>
                <input
                  type="text"
                  required
                  value={newGroupTitle}
                  onChange={(e) => setNewGroupTitle(e.target.value)}
                  placeholder="Ví dụ: Đọc sách im lặng tối nay"
                  className="w-full min-h-[42px] rounded-2xl bg-[#F9F9F8] dark:bg-[#1E1E1E] border border-black/8 dark:border-white/10 px-4 py-2 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] block">
                  Chọn thẻ ý định chính
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {INTENT_TAGS.map((tag) => {
                    const active = newGroupIntent === tag.label;
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => setNewGroupIntent(tag.label)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#FACC15] text-[#111111] font-semibold'
                            : 'bg-[#F4F4F4] dark:bg-[#222222] text-neutral-700 dark:text-neutral-300'
                        }`}
                      >
                        {tag.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] block">
                  Mô tả ngắn (tùy chọn)
                </label>
                <textarea
                  rows={2}
                  value={newGroupSubtitle}
                  onChange={(e) => setNewGroupSubtitle(e.target.value)}
                  placeholder="Nhịp giao tiếp hoặc mục đích của nhóm nhỏ này..."
                  className="w-full rounded-2xl bg-[#F9F9F8] dark:bg-[#1E1E1E] border border-black/8 dark:border-white/10 px-4 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FACC15] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={creatingGroup}
                  onClick={() => setCreateGroupOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-full bg-[#F4F4F4] dark:bg-[#222222] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creatingGroup || !newGroupTitle.trim()}
                  className="min-h-[40px] px-5 py-2 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-xs font-semibold cursor-pointer disabled:opacity-40"
                >
                  {creatingGroup ? 'Đang tạo...' : 'Tạo & mở nhóm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
