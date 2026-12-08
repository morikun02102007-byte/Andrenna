import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Check,
  Compass,
  Feather,
  Mail,
  PenLine,
  RotateCcw,
  Send,
  Users,
  X,
} from 'lucide-react';
import type {
  CompanionMessage,
  ConnectTarget,
  GreetingDraft,
  IntentDomainCategory,
  LifeNeedSuggestion,
  MatchCandidate,
  Profile,
  Signal,
  SpaceSuggestion,
} from '../types/andrenna';
import {
  AssistantFeatureDrawers,
  type AssistantDrawerKind,
} from './AssistantFeatureDrawers';
import type { NavSection } from './FloatingChrome';

export interface CompleteConnectPayload {
  target: ConnectTarget;
  conditionsSummary: string;
  greetingText: string;
}

interface CompanionPanelProps {
  currentUser: Profile;
  messages: CompanionMessage[];
  loadingReply: boolean;
  onSendMessage: (text: string, forceMatch?: boolean) => Promise<void>;
  onCompleteConnect: (payload: CompleteConnectPayload) => Promise<void>;
  onSignalCreated: (signal: Signal) => void;
  onNavigateSection: (section: NavSection) => void;
  onResetChat: () => void;
}

const STARTER_PROMPTS = [
  'Mình muốn tìm bạn cùng học hoặc làm việc im lặng',
  'Mình đang tìm người collab dự án tối giản, rõ nhịp làm việc',
  'Hôm nay hơi mệt, muốn tâm sự nhẹ nhàng không áp lực',
  'Tìm bạn đi dạo hoặc uống cà phê chậm',
  'Muốn nhờ góp ý gu thẩm mỹ hoặc phối đồ',
  'Tập Role-play cách mở lời hoặc từ chối khéo',
];

const COLLAB_QUICK_CONDITIONS = [
  'Phong cách tối giản, trao đổi thẳng thắn',
  'Nhịp làm việc chậm, không giục gấp',
  'Ưu tiên nhắn chữ, không họp voice',
  'Rõ vai trò & thời gian rảnh ngay từ đầu',
  'Tôn trọng ranh giới & tiến độ riêng',
];

const PERSONAL_QUICK_CONDITIONS = [
  'Xưng hô mình – bạn nhẹ nhàng',
  'Rep tin nhắn chậm, không áp lực',
  'Ưu tiên nhắn chữ hoàn toàn',
  'Lắng nghe, không vội khuyên bảo',
  'Giữ không gian riêng tư, tôn trọng ranh giới',
];

function getInitialTimeTitle(displayName: string): string {
  const name = displayName.trim() || 'bạn';
  const h = new Date().getHours();
  if (h >= 22 || h < 5) {
    return `Đêm đã lắng xuống rồi, ${name} đang mang theo suy nghĩ hay ý định nào?`;
  }
  if (h >= 5 && h < 11) {
    return `Buổi sáng dịu nhẹ nhé ${name}, hôm nay bạn muốn kết nối điều gì?`;
  }
  if (h >= 11 && h < 17) {
    return `Giữa ngày bình yên nhé ${name}, bạn đang cần một nhịp đồng hành thế nào?`;
  }
  return `Tối nay trôi qua thế nào, ${name} đang tìm kiếm một kết nối ra sao?`;
}

function isCollabCategory(category: IntentDomainCategory): boolean {
  return category === 'collab' || category === 'cowork';
}

function buildLocalFallbackGreetings(
  target: ConnectTarget,
  conditionsSummary: string
): GreetingDraft[] {
  const name = target.displayName || 'bạn';
  const topic = target.topic || 'trò chuyện nhẹ nhàng';
  const isCollab = isCollabCategory(target.category);
  const condSentence = conditionsSummary
    ? ` Mình cũng mong tụi mình giữ nhịp ${conditionsSummary.toLowerCase()} cho thoải mái cả hai.`
    : '';

  return [
    {
      id: 'local-gentle',
      tone_key: 'gentle',
      tone_label: 'Nhẹ nhàng / ít nói',
      text: `Chào ${name}, mình thấy tụi mình có điểm chung quanh "${topic}". Bạn không cần trả lời gấp đâu, khi nào thấy tiện nhắn lại một dòng ngắn nhé.${condSentence}`,
    },
    {
      id: 'local-direct',
      tone_key: 'direct_collab',
      tone_label: isCollab ? 'Thẳng vào ý định / collab' : 'Thẳng vào ý định',
      text: isCollab
        ? `Chào ${name}, mình đang tìm người phù hợp để cùng trao đổi về "${topic}".${condSentence || ' Mình muốn thống nhất rõ nhịp làm việc và vai trò qua tin nhắn từ đầu.'} Bạn thấy phù hợp để cùng thử không?`
        : `Chào ${name}, mình cũng đang tìm một kết nối xoay quanh "${topic}".${condSentence} Nếu bạn sẵn sàng, tụi mình bắt đầu trò chuyện nhé?`,
    },
    {
      id: 'local-everyday',
      tone_key: 'everyday',
      tone_label: 'Thân thiện đời thường',
      text: `Chào ${name} nhé! Hôm nay của bạn trôi qua ổn chứ? Mình thấy tụi mình cùng quan tâm tới "${topic}" nên ghé chào một tiếng.${condSentence} Rất vui nếu được nói chuyện cùng bạn.`,
    },
  ];
}

export const CompanionPanel: React.FC<CompanionPanelProps> = ({
  currentUser,
  messages,
  loadingReply,
  onSendMessage,
  onCompleteConnect,
  onSignalCreated,
  onNavigateSection,
  onResetChat,
}) => {
  const [input, setInput] = useState('');
  const [drawerKind, setDrawerKind] = useState<AssistantDrawerKind>(null);
  const [drawerRoomId, setDrawerRoomId] = useState<string | undefined>(undefined);
  const [homeTitle, setHomeTitle] = useState(() =>
    getInitialTimeTitle(currentUser.display_name)
  );

  // Connect flow (Step A -> Step B) state
  const [connectTarget, setConnectTarget] = useState<ConnectTarget | null>(null);
  const [connectStep, setConnectStep] = useState<'A' | 'B'>('A');
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [customCondition, setCustomCondition] = useState('');
  const [loadingDrafts, setLoadingDrafts] = useState(false);
  const [greetingDrafts, setGreetingDrafts] = useState<GreetingDraft[]>([]);
  const [editingCustomGreeting, setEditingCustomGreeting] = useState(false);
  const [customGreetingText, setCustomGreetingText] = useState('');
  const [submittingConnect, setSubmittingConnect] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const connectPanelRef = useRef<HTMLDivElement>(null);

  const isChatStarted = messages.length > 0 || loadingReply;

  useEffect(() => {
    let active = true;
    fetch('/api/assistant/home-title', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: currentUser.display_name,
        comfortTags: currentUser.comfort_tags,
        hour: new Date().getHours(),
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { title?: string } | null) => {
        if (active && data?.title) {
          setHomeTitle(data.title);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [currentUser.id, currentUser.display_name, currentUser.comfort_tags]);

  useEffect(() => {
    if (isChatStarted) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loadingReply, isChatStarted]);

  useEffect(() => {
    if (connectTarget) {
      connectPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [connectTarget, connectStep]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loadingReply) return;
    const text = input.trim();
    setInput('');
    await onSendMessage(text, false);
  };

  const handleFindMatches = async () => {
    if (loadingReply) return;
    const promptText = input.trim()
      ? input.trim()
      : 'Giúp mình tìm những người có cùng ý định và gợi ý kết nối nhẹ nhàng phù hợp với mình nhé.';
    setInput('');
    await onSendMessage(promptText, true);
  };

  const openConnectFlow = (target: ConnectTarget) => {
    setConnectTarget(target);
    setConnectStep('A');
    setSelectedConditions([]);
    setCustomCondition('');
    setGreetingDrafts([]);
    setEditingCustomGreeting(false);
    setCustomGreetingText('');
  };

  const handleConnectFromPeer = (
    candidate: MatchCandidate,
    category?: IntentDomainCategory
  ) => {
    openConnectFlow({
      source: 'peer',
      partnerId: candidate.profile.id,
      displayName: candidate.profile.display_name,
      handle: candidate.profile.handle,
      intentId: candidate.intent?.id || null,
      category: category || 'general',
      topic: candidate.intent?.inferred_topic || candidate.match_reason,
      matchScore: candidate.match_score,
      summaryReason: candidate.match_reason,
      comfortTags: candidate.profile.comfort_tags || [],
    });
  };

  const handleConnectFromLifeNeed = (suggestion: LifeNeedSuggestion) => {
    openConnectFlow({
      source: 'life_need',
      partnerId: suggestion.partner_id,
      displayName: suggestion.partner_name || suggestion.title,
      handle: suggestion.partner_handle,
      category: suggestion.category,
      topic: suggestion.title,
      summaryReason: suggestion.fit_reason,
      comfortTags: suggestion.suggested_tags || [],
    });
  };

  const toggleCondition = (label: string) => {
    setSelectedConditions((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const buildConditionsSummary = (skip: boolean): string => {
    if (skip) return '';
    const parts = [...selectedConditions];
    if (customCondition.trim()) {
      parts.push(customCondition.trim());
    }
    return parts.join(' · ');
  };

  const proceedToStepB = async (skipConditions: boolean) => {
    if (!connectTarget) return;
    const condSummary = buildConditionsSummary(skipConditions);
    if (skipConditions) {
      setSelectedConditions([]);
      setCustomCondition('');
    }
    setConnectStep('B');
    setEditingCustomGreeting(false);
    setCustomGreetingText('');
    setLoadingDrafts(true);

    try {
      const res = await fetch('/api/assistant/greetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target: {
            displayName: connectTarget.displayName,
            topic: connectTarget.topic,
            category: connectTarget.category,
            summaryReason: connectTarget.summaryReason,
          },
          selectedConditions: skipConditions ? [] : selectedConditions,
          conditionsText: skipConditions ? '' : customCondition.trim(),
          userProfile: {
            display_name: currentUser.display_name,
            comfort_tags: currentUser.comfort_tags,
          },
        }),
      });
      if (!res.ok) throw new Error('Draft request failed');
      const data = (await res.json()) as { drafts?: GreetingDraft[] };
      if (Array.isArray(data.drafts) && data.drafts.length > 0) {
        setGreetingDrafts(data.drafts);
      } else {
        setGreetingDrafts(buildLocalFallbackGreetings(connectTarget, condSummary));
      }
    } catch {
      setGreetingDrafts(buildLocalFallbackGreetings(connectTarget, condSummary));
    } finally {
      setLoadingDrafts(false);
    }
  };

  const handleConfirmSendGreeting = async (greetingText: string) => {
    if (!connectTarget || !greetingText.trim() || submittingConnect) return;
    setSubmittingConnect(true);
    try {
      const conditionsSummary = buildConditionsSummary(false);
      await onCompleteConnect({
        target: connectTarget,
        conditionsSummary,
        greetingText: greetingText.trim(),
      });
      setConnectTarget(null);
      setConnectStep('A');
      setSelectedConditions([]);
      setCustomCondition('');
      setEditingCustomGreeting(false);
      setCustomGreetingText('');
    } finally {
      setSubmittingConnect(false);
    }
  };

  const handleOpenSpaceAction = (space: SpaceSuggestion) => {
    if (space.action === 'intents') {
      onNavigateSection('intents');
      return;
    }
    if (space.action === 'roleplay') {
      onNavigateSection('community');
      return;
    }
    setDrawerRoomId(space.room_id);
    setDrawerKind(space.action);
  };

  const quickConditionOptions =
    connectTarget && isCollabCategory(connectTarget.category)
      ? COLLAB_QUICK_CONDITIONS
      : PERSONAL_QUICK_CONDITIONS;

  return (
    <div className="w-full max-w-3xl mx-auto flex-1 flex flex-col min-h-0">
      <AssistantFeatureDrawers
        activeDrawer={drawerKind}
        initialRoomId={drawerRoomId}
        currentUser={currentUser}
        onClose={() => {
          setDrawerKind(null);
          setDrawerRoomId(undefined);
        }}
        onSignalCreated={onSignalCreated}
      />

      {!isChatStarted ? (
        /* HOME STATE: Centered vertically & horizontally — ONLY AI title, input + actions, and intent examples */
        <div className="flex-1 flex flex-col items-center justify-center min-h-0 px-2 py-6">
          <div className="w-full max-w-2xl flex flex-col items-center text-center space-y-6">
            {/* 1. AI-crafted calm headline */}
            <h1 className="font-display text-2xl sm:text-3xl md:text-[34px] font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5] leading-snug max-w-xl">
              {homeTitle}
            </h1>

            {/* 2. Input + attached actions */}
            <form
              onSubmit={handleSubmit}
              className="w-full rounded-3xl bg-[#F6F6F6] dark:bg-[#161616] border border-black/[0.05] dark:border-white/[0.08] p-3 sm:p-4 space-y-3 text-left"
            >
              <div className="flex items-end gap-2">
                <textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if (input.trim() && !loadingReply) {
                        const text = input.trim();
                        setInput('');
                        onSendMessage(text, false);
                      }
                    }
                  }}
                  placeholder="Nhập ý định, tâm trạng, hoặc kiểu kết nối bạn đang tìm..."
                  className="flex-1 bg-transparent px-2 py-1.5 text-[15px] text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none resize-none leading-relaxed"
                />
                <button
                  type="submit"
                  disabled={loadingReply || !input.trim()}
                  aria-label="Gửi ý định cho AI Assistant"
                  className="w-11 h-11 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] flex items-center justify-center transition-colors disabled:opacity-30 shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>

              <div className="pt-2 border-t border-black/[0.05] dark:border-white/[0.07] flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setDrawerKind('short-signal')}
                    className="min-h-[32px] px-3 py-1 rounded-full bg-white hover:bg-[#111111] hover:text-white dark:bg-[#222222] dark:hover:bg-[#F5F5F5] dark:hover:text-[#111111] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Feather className="w-3.5 h-3.5" />
                    <span>Signals 12h</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerRoomId(undefined);
                      setDrawerKind('small-group');
                    }}
                    className="min-h-[32px] px-3 py-1 rounded-full bg-white hover:bg-[#111111] hover:text-white dark:bg-[#222222] dark:hover:bg-[#F5F5F5] dark:hover:text-[#111111] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Phòng nhóm nhỏ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawerKind('slow-letter')}
                    className="min-h-[32px] px-3 py-1 rounded-full bg-white hover:bg-[#111111] hover:text-white dark:bg-[#222222] dark:hover:bg-[#F5F5F5] dark:hover:text-[#111111] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Thư chậm</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawerKind('saved-space')}
                    className="min-h-[32px] px-3 py-1 rounded-full bg-white hover:bg-[#111111] hover:text-white dark:bg-[#222222] dark:hover:bg-[#F5F5F5] dark:hover:text-[#111111] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>Lưu không gian</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleFindMatches}
                  disabled={loadingReply}
                  className="min-h-[32px] px-3.5 py-1 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Tìm người cùng ý định</span>
                </button>
              </div>
            </form>

            {/* 3. Intent examples underneath */}
            <div className="w-full flex flex-wrap items-center justify-center gap-2 pt-1">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSendMessage(prompt, true)}
                  className="text-left rounded-full bg-[#F5F5F5] hover:bg-[#111111] hover:text-white dark:bg-[#161616] dark:hover:bg-[#F5F5F5] dark:hover:text-[#111111] px-4 py-2 text-xs text-neutral-600 dark:text-neutral-300 transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* ACTIVE CHAT STATE: Full AI Assistant conversation + Card Sections + Step A/B flow */
        <>
          <div className="pb-3 mb-2 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3 flex-wrap shrink-0">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setConnectTarget(null);
                  onResetChat();
                }}
                className="min-h-[34px] px-3 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Ý định mới</span>
              </button>
              <span className="text-xs text-neutral-400 dark:text-neutral-500 hidden sm:inline">
                Lắng nghe ý định & gợi ý kết nối đúng nhịp sống
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setDrawerKind('short-signal')}
                className="min-h-[34px] px-3 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Feather className="w-3.5 h-3.5" />
                <span>Signals 12h</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawerRoomId(undefined);
                  setDrawerKind('small-group');
                }}
                className="min-h-[34px] px-3 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Phòng nhóm nhỏ</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerKind('slow-letter')}
                className="min-h-[34px] px-3 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Thư chậm</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerKind('saved-space')}
                className="min-h-[34px] px-3 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Lưu không gian</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto calm-scroll py-2 space-y-6">
            {messages.map((msg) => {
              const showCardSections =
                msg.role === 'assistant' &&
                Boolean(
                  msg.inferred_topic ||
                    msg.matches !== undefined ||
                    (msg.life_suggestions && msg.life_suggestions.length > 0) ||
                    (msg.space_suggestions && msg.space_suggestions.length > 0)
                );

              return (
                <div key={msg.id} className="space-y-4">
                  <div
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-3xl px-5 py-3.5 text-[15px] leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                          : 'bg-[#F6F6F6] text-[#111111] dark:bg-[#161616] dark:text-[#F5F5F5]'
                      }`}
                    >
                      {msg.role === 'assistant' && msg.inferred_topic && (
                        <div className="mb-1.5 text-xs text-neutral-400 dark:text-neutral-500">
                          Intent ghi nhận ·{' '}
                          <span className="text-[#111111] dark:text-[#F5F5F5] font-medium">
                            {msg.inferred_topic}
                          </span>
                        </div>
                      )}
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>

                  {showCardSections && (
                    <div className="space-y-6 pt-1">
                      {/* CARD SECTION 1: Những người có cùng ý định với bạn */}
                      <section
                        className="space-y-3"
                        aria-label="Những người có cùng ý định với bạn"
                      >
                        <div className="flex items-baseline justify-between gap-2 px-1">
                          <h2 className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                            Những người có cùng ý định với bạn
                          </h2>
                          {msg.matches && msg.matches.length > 0 && (
                            <span className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                              {msg.matches.length} gợi ý phù hợp nhất
                            </span>
                          )}
                        </div>

                        {msg.matches && msg.matches.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {msg.matches.slice(0, 5).map((candidate) => {
                              const rhythmLabels = candidate.profile.comfort_tags?.length
                                ? candidate.profile.comfort_tags.slice(0, 3).join(' · ')
                                : 'Ưu tiên nhắn chữ · Nhịp độ chậm';
                              const intentSummary =
                                candidate.intent?.inferred_topic ||
                                candidate.intent?.raw_input ||
                                candidate.match_reason;

                              return (
                                <div
                                  key={candidate.profile.id}
                                  className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 flex flex-col justify-between gap-4"
                                >
                                  <div className="space-y-2">
                                    <div className="flex items-baseline justify-between gap-2">
                                      <span className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                                        {candidate.profile.display_name}
                                      </span>
                                      <span className="text-xs font-medium text-[#111111] dark:text-[#F5F5F5] tabular-nums shrink-0">
                                        {candidate.match_score}% đồng điệu
                                      </span>
                                    </div>

                                    <div className="text-xs text-neutral-400 dark:text-neutral-500 leading-relaxed">
                                      @{candidate.profile.handle} · {rhythmLabels}
                                    </div>

                                    <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                                      {intentSummary}
                                    </p>

                                    {candidate.match_reason &&
                                      candidate.match_reason !== intentSummary && (
                                        <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                                          {candidate.match_reason}
                                        </p>
                                      )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleConnectFromPeer(candidate, msg.intent_category)
                                    }
                                    className="min-h-[42px] px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                  >
                                    <span>Kết nối</span>
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                              Hiện chưa có thành viên nào khác mở Intent trùng nhịp lúc này. Bạn có thể chọn gợi ý kết nối bên dưới hoặc đăng một Signal 12h để người cùng tần số ghé qua.
                            </p>
                            <button
                              type="button"
                              onClick={() => setDrawerKind('short-signal')}
                              className="min-h-[38px] px-4 py-2 rounded-full bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2A2A2A] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] shrink-0 whitespace-nowrap cursor-pointer"
                            >
                              Đăng Signal 12h
                            </button>
                          </div>
                        )}
                      </section>

                      {/* CARD SECTION 2: Gợi ý kết nối theo nhu cầu cuộc sống cá nhân */}
                      {msg.life_suggestions && msg.life_suggestions.length > 0 && (
                        <section
                          className="space-y-3"
                          aria-label="Gợi ý kết nối theo nhu cầu cuộc sống cá nhân"
                        >
                          <div className="px-1">
                            <h2 className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                              Gợi ý kết nối theo nhu cầu cuộc sống cá nhân
                            </h2>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {msg.life_suggestions.map((suggestion) => (
                              <div
                                key={suggestion.id}
                                className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 flex flex-col justify-between gap-4"
                              >
                                <div className="space-y-2">
                                  <div className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                                    {suggestion.title}
                                  </div>

                                  {suggestion.suggested_tags?.length > 0 && (
                                    <div className="text-xs text-neutral-400 dark:text-neutral-500">
                                      {suggestion.suggested_tags.slice(0, 3).join(' · ')}
                                    </div>
                                  )}

                                  <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                                    {suggestion.scenario}
                                  </p>

                                  <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                                    <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                                      Lý do hợp nhau:{' '}
                                    </span>
                                    {suggestion.fit_reason}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleConnectFromLifeNeed(suggestion)}
                                  className="min-h-[42px] px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <span>Kết nối</span>
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* CARD SECTION 3: Các nhóm ý định / không gian đồng điệu khác */}
                      {msg.space_suggestions && msg.space_suggestions.length > 0 && (
                        <section
                          className="space-y-3"
                          aria-label="Các nhóm ý định và không gian đồng điệu khác"
                        >
                          <div className="px-1">
                            <h2 className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                              Các nhóm ý định / không gian đồng điệu khác
                            </h2>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {msg.space_suggestions.map((space) => (
                              <div
                                key={space.id}
                                className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-4 flex flex-col justify-between gap-3"
                              >
                                <div className="space-y-1.5">
                                  <div className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                                    {space.title}
                                  </div>
                                  <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                                    {space.subtitle}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleOpenSpaceAction(space)}
                                  className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white hover:bg-[#111111] hover:text-white dark:bg-[#222222] dark:hover:bg-[#F5F5F5] dark:hover:text-[#111111] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <span>{space.cta_label}</span>
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* INTERACTIVE CONNECT FLOW: STEP A -> STEP B */}
            {connectTarget && (
              <div
                ref={connectPanelRef}
                className="rounded-3xl bg-[#F4F4F4] dark:bg-[#181818] p-5 sm:p-6 space-y-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs text-neutral-400 dark:text-neutral-500">
                      {connectStep === 'A'
                        ? 'Bước A · Xác nhận điều kiện & mong muốn'
                        : 'Bước B · Chọn hoặc chỉnh lời chào mở đầu'}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      Kết nối với {connectTarget.displayName}
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Chủ đề: {connectTarget.topic}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConnectTarget(null)}
                    aria-label="Đóng bước kết nối"
                    className="w-9 h-9 rounded-full bg-white dark:bg-[#242424] flex items-center justify-center text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5] shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {connectStep === 'A' ? (
                  <div className="space-y-4">
                    <p className="text-sm text-[#111111] dark:text-[#F5F5F5] leading-relaxed">
                      Bạn có yêu cầu, mong muốn hoặc lưu ý cụ thể nào ở đối phương không?
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {quickConditionOptions.map((option) => {
                        const active = selectedConditions.includes(option);
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => toggleCondition(option)}
                            className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                                : 'bg-white text-neutral-700 hover:bg-neutral-200 dark:bg-[#222222] dark:text-neutral-200 dark:hover:bg-[#2C2C2C]'
                            }`}
                          >
                            {active && <Check className="w-3 h-3" />}
                            <span>{option}</span>
                          </button>
                        );
                      })}
                    </div>

                    <textarea
                      rows={2}
                      value={customCondition}
                      onChange={(e) => setCustomCondition(e.target.value)}
                      placeholder={
                        isCollabCategory(connectTarget.category)
                          ? 'Ví dụ: Mình cần người có gu tối giản, rảnh buổi tối để trao đổi vai trò...'
                          : 'Ví dụ: Xưng hô mình - bạn, thích nhắn chậm buổi tối và không hỏi sâu chuyện riêng...'
                      }
                      className="w-full rounded-2xl bg-white dark:bg-[#222222] px-4 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none resize-none"
                    />

                    <div className="flex items-center justify-end gap-2.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => proceedToStepB(true)}
                        className="min-h-[42px] px-4 py-2 rounded-full bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2A2A2A] text-xs font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer whitespace-nowrap"
                      >
                        Bỏ qua bước này
                      </button>
                      <button
                        type="button"
                        onClick={() => proceedToStepB(false)}
                        className="min-h-[42px] px-5 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <span>Tiếp tục chọn lời chào</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {(selectedConditions.length > 0 || customCondition.trim()) && (
                      <div className="rounded-2xl bg-white dark:bg-[#222222] px-4 py-3 text-xs text-neutral-600 dark:text-neutral-300">
                        <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                          Lưu ý đã ghi nhận:{' '}
                        </span>
                        {buildConditionsSummary(false)}
                      </div>
                    )}

                    <p className="text-sm text-[#111111] dark:text-[#F5F5F5] leading-relaxed">
                      Bạn muốn gửi lời chào theo sắc thái nào? Dưới đây là vài mẫu gợi ý nhẹ nhàng, bạn có thể dùng ngay hoặc chỉnh lại theo ý mình:
                    </p>

                    {loadingDrafts ? (
                      <div className="py-6 text-center text-xs text-neutral-400 dark:text-neutral-500">
                        AI Assistant đang chuẩn bị 3 lời chào tự nhiên theo điều kiện của bạn...
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {greetingDrafts.map((draft) => (
                          <div
                            key={draft.id}
                            className="rounded-2xl bg-white dark:bg-[#222222] p-4 space-y-3"
                          >
                            <div className="text-xs font-medium text-neutral-400 dark:text-neutral-500">
                              {draft.tone_label}
                            </div>
                            <p className="text-sm text-[#111111] dark:text-[#F5F5F5] leading-relaxed">
                              “{draft.text}”
                            </p>
                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                type="button"
                                disabled={submittingConnect}
                                onClick={() => handleConfirmSendGreeting(draft.text)}
                                className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                              >
                                <Send className="w-3 h-3" />
                                <span>
                                  {submittingConnect ? 'Đang gửi...' : 'Dùng mẫu này'}
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={submittingConnect}
                                onClick={() => {
                                  setEditingCustomGreeting(true);
                                  setCustomGreetingText(draft.text);
                                }}
                                className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#2C2C2C] dark:hover:bg-[#343434] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                              >
                                <PenLine className="w-3 h-3" />
                                <span>Chỉnh sửa rồi gửi</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {editingCustomGreeting ? (
                      <div className="rounded-2xl bg-white dark:bg-[#222222] p-4 space-y-3">
                        <div className="text-xs font-medium text-neutral-400 dark:text-neutral-500">
                          Lời chào của riêng bạn
                        </div>
                        <textarea
                          rows={3}
                          value={customGreetingText}
                          onChange={(e) => setCustomGreetingText(e.target.value)}
                          placeholder="Viết lời chào tự nhiên bằng giọng của bạn..."
                          className="w-full rounded-xl bg-[#F7F7F7] dark:bg-[#181818] px-3.5 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none resize-none"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingCustomGreeting(false)}
                            className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#F4F4F4] dark:bg-[#2C2C2C] text-xs font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer"
                          >
                            Đóng khung sửa
                          </button>
                          <button
                            type="button"
                            disabled={submittingConnect || !customGreetingText.trim()}
                            onClick={() => handleConfirmSendGreeting(customGreetingText)}
                            className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                          >
                            <Send className="w-3 h-3" />
                            <span>
                              {submittingConnect ? 'Đang gửi...' : 'Gửi lời chào này'}
                            </span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setConnectStep('A')}
                          className="min-h-[38px] px-3 py-1.5 rounded-full text-xs font-medium text-neutral-500 hover:text-[#111111] dark:text-neutral-400 dark:hover:text-[#F5F5F5] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Quay lại Bước A</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingCustomGreeting(true);
                            setCustomGreetingText('');
                          }}
                          className="min-h-[38px] px-4 py-1.5 rounded-full bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2A2A2A] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <PenLine className="w-3.5 h-3.5" />
                          <span>Tự viết lời chào khác</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {loadingReply && (
              <div className="flex justify-start">
                <div className="rounded-3xl bg-[#F6F6F6] dark:bg-[#161616] px-5 py-3.5 text-sm text-neutral-400 dark:text-neutral-500">
                  Đang lắng nghe và tìm kết nối phù hợp...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="pt-4 shrink-0 space-y-3 bg-white dark:bg-[#0B0B0B]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-neutral-400 dark:text-neutral-500 truncate">
                {currentUser.display_name} · Không áp lực, luôn tôn trọng nhịp riêng
              </span>
              <button
                type="button"
                onClick={handleFindMatches}
                disabled={loadingReply}
                className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#F4F4F4] hover:bg-[#111111] hover:text-white dark:bg-[#1C1C1C] dark:hover:bg-[#F5F5F5] dark:hover:text-[#111111] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Tìm người cùng ý định</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nhắn tiếp với ANDRENNA AI..."
                className="flex-1 min-h-[48px] rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] px-5 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#ECECEC] dark:focus:bg-[#242424] transition-colors"
              />
              <button
                type="submit"
                disabled={loadingReply || !input.trim()}
                aria-label="Gửi cho AI Assistant"
                className="w-12 h-12 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] flex items-center justify-center transition-colors disabled:opacity-30 shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
};
