import React, { useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Brain,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  CornerDownRight,
  EyeOff,
  Feather,
  History,
  Mail,
  MoreHorizontal,
  PenLine,
  Plus,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ANDRENNA_MODE_OPTIONS,
  DEFAULT_GROQ_MODEL_ID,
  GROQ_SUPPORTED_MODELS,
  type AndrennaModeId,
  type CompanionMessage,
  type ConnectTarget,
  type GreetingDraft,
  type GroqModelOption,
  type IntentCardItem,
  type IntentDomainCategory,
  type LifeNeedSuggestion,
  type MatchCandidate,
  type PrivateConversationSession,
  type Profile,
  type Signal,
  type SpaceSuggestion,
} from '../types/andrenna';
import { formatConversationDate } from '../lib/privateChatHistory';
import { getOrCreateAnonUserId } from '../lib/anonUser';
import { useLanguage } from '../lib/i18n';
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
  selectedModel: AndrennaModeId;
  onSelectModel: (model: AndrennaModeId) => void;
  selectedGroqModel: string;
  onSelectGroqModel: (modelId: string) => void;
  reasoningEnabled: boolean;
  onToggleReasoning: (enabled: boolean) => void;
  incognitoMode: boolean;
  onToggleIncognito: (enabled: boolean) => void;
  conversations: PrivateConversationSession[];
  activeConversationId: string;
  onSelectConversation: (conversationId: string) => void;
  onRenameConversation: (conversationId: string, newTitle: string) => void;
  onDeleteConversation: (conversationId: string) => void;
  onSendMessage: (text: string, forceMatch?: boolean) => Promise<void>;
  onCompleteConnect: (payload: CompleteConnectPayload) => Promise<void>;
  onSignalCreated: (signal: Signal) => void;
  onNavigateSection: (section: NavSection) => void;
  onResetChat: () => void;
}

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

function isCollabCategory(category: IntentDomainCategory): boolean {
  return category === 'collab' || category === 'cowork';
}

const DEFAULT_CALM_GREETING = 'Hôm nay bạn đang mang theo suy nghĩ hay ý định kết nối nào?';

export const CompanionPanel: React.FC<CompanionPanelProps> = ({
  currentUser,
  messages,
  loadingReply,
  selectedModel,
  onSelectModel,
  selectedGroqModel,
  onSelectGroqModel,
  reasoningEnabled,
  onToggleReasoning,
  incognitoMode,
  onToggleIncognito,
  conversations,
  activeConversationId,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
  onSendMessage,
  onCompleteConnect,
  onSignalCreated,
  onNavigateSection,
  onResetChat,
}) => {
  const { t } = useLanguage();
  const [input, setInput] = useState('');
  const [drawerKind, setDrawerKind] = useState<AssistantDrawerKind>(null);
  const [drawerRoomId, setDrawerRoomId] = useState<string | undefined>(undefined);
  const [homeTitle, setHomeTitle] = useState<string>(DEFAULT_CALM_GREETING);

  // Groq Model Switcher, Thinking Box, & Private History Drawer state
  const [groqModels, setGroqModels] = useState<GroqModelOption[]>(GROQ_SUPPORTED_MODELS);
  const [groqDiagnosticMsg, setGroqDiagnosticMsg] = useState<string | null>(null);
  const [checkingGroq, setCheckingGroq] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({});

  // Connect flow (Step A -> Step B) state
  const [connectTarget, setConnectTarget] = useState<ConnectTarget | null>(null);
  const [connectStep, setConnectStep] = useState<'A' | 'B'>('A');
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [customCondition, setCustomCondition] = useState('');
  const [loadingDrafts, setLoadingDrafts] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [greetingDrafts, setGreetingDrafts] = useState<GreetingDraft[]>([]);
  const [editingCustomGreeting, setEditingCustomGreeting] = useState(false);
  const [customGreetingText, setCustomGreetingText] = useState('');
  const [submittingConnect, setSubmittingConnect] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const connectPanelRef = useRef<HTMLDivElement>(null);
  const modelMenuRef = useRef<HTMLDivElement>(null);
  const homeMenuRef = useRef<HTMLDivElement>(null);
  const [homeMenuOpen, setHomeMenuOpen] = useState(false);

  const isChatStarted = messages.length > 0 || loadingReply;

  const activeModelMeta =
    ANDRENNA_MODE_OPTIONS.find((m) => m.id === selectedModel) ||
    ANDRENNA_MODE_OPTIONS[0];
  const activeGroqModel =
    groqModels.find((m) => m.id === selectedGroqModel) ||
    groqModels[0] ||
    GROQ_SUPPORTED_MODELS[0];
  const isEffectiveReasoning =
    reasoningEnabled || Boolean(activeModelMeta.isReasoningNative);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
      if (homeMenuRef.current && !homeMenuRef.current.contains(e.target as Node)) {
        setHomeMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModelMenuOpen(false);
        setHistoryOpen(false);
        setHomeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/groq/models')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { groqModels?: GroqModelOption[] } | null) => {
        if (active && Array.isArray(data?.groqModels) && data.groqModels.length > 0) {
          setGroqModels(data.groqModels);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setHomeTitle(DEFAULT_CALM_GREETING);
    let active = true;
    fetch('/api/assistant/home-title', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        displayName: currentUser.display_name,
        comfortTags: currentUser.comfort_tags,
        hour: new Date().getHours(),
        groqModel: selectedGroqModel || DEFAULT_GROQ_MODEL_ID,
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
  }, [currentUser.id, currentUser.display_name, currentUser.comfort_tags, selectedGroqModel]);

  const handleCheckGroqConnection = async () => {
    if (checkingGroq) return;
    setCheckingGroq(true);
    setGroqDiagnosticMsg(null);
    try {
      const res = await fetch('/api/groq/models');
      const data = (await res.json()) as {
        groqModels?: GroqModelOption[];
        status?: { connected?: boolean; message?: string; modelCount?: number };
      };
      if (Array.isArray(data.groqModels) && data.groqModels.length > 0) {
        setGroqModels(data.groqModels);
      }
      if (data.status?.connected) {
        setGroqDiagnosticMsg(
          `Kết nối Groq.com ổn định (${data.status.modelCount || data.groqModels?.length || 0} model khả dụng). Bạn có thể bấm "Thử gửi lại".`
        );
      } else {
        setGroqDiagnosticMsg(
          data.status?.message ||
            'Chưa kết nối được tới Groq.com. Vui lòng kiểm tra GROQ_API_KEY trong Settings > Secrets.'
        );
      }
    } catch {
      setGroqDiagnosticMsg(
        'Không thể kiểm tra máy chủ Groq.com lúc này. Vui lòng kiểm tra GROQ_API_KEY và thử lại.'
      );
    } finally {
      setCheckingGroq(false);
    }
  };

  useEffect(() => {
    if (isChatStarted && scrollContainerRef.current) {
      const el = scrollContainerRef.current;
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, loadingReply, isChatStarted]);

  useEffect(() => {
    if (connectTarget && scrollContainerRef.current && connectPanelRef.current) {
      const container = scrollContainerRef.current;
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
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

  const handleConnectFromIntentCard = (
    card: IntentCardItem,
    category?: IntentDomainCategory
  ) => {
    openConnectFlow({
      source: 'life_need',
      partnerId: card.partner_id,
      displayName: card.partner_name || card.title,
      handle: card.partner_handle,
      category: category || 'general',
      topic: card.title,
      matchScore: card.score,
      summaryReason: card.reason || card.description,
      comfortTags: card.tags || [],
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
    if (skipConditions) {
      setSelectedConditions([]);
      setCustomCondition('');
    }
    setConnectStep('B');
    setEditingCustomGreeting(false);
    setCustomGreetingText('');
    setDraftError(null);
    setLoadingDrafts(true);

    try {
      const res = await fetch('/api/assistant/greetings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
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
          user: getOrCreateAnonUserId(currentUser.id),
          groqModel: selectedGroqModel || DEFAULT_GROQ_MODEL_ID,
        }),
      });
      const data = (await res.json()) as { drafts?: GreetingDraft[]; error?: string };
      if (!res.ok || !Array.isArray(data.drafts) || data.drafts.length === 0) {
        setGreetingDrafts([]);
        setDraftError(
          data.error ||
            'Chưa thể tạo lời chào từ Groq.com. Vui lòng kiểm tra GROQ_API_KEY hoặc tự viết lời chào bên dưới.'
        );
      } else {
        setGreetingDrafts(data.drafts);
      }
    } catch {
      setGreetingDrafts([]);
      setDraftError(
        'Không thể kết nối tới Groq.com để tạo lời chào. Vui lòng kiểm tra GROQ_API_KEY rồi thử lại.'
      );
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
      setDraftError(null);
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

  const localizedModeMeta = t.assistant.modes[activeModelMeta.id];

  const renderModelDropdown = (placement: 'up' | 'down') => (
    <div
      role="listbox"
      aria-label="Chọn Model Groq.com & Chế độ Andrenna"
      className={`absolute ${
        placement === 'up' ? 'left-0 bottom-full mb-2' : 'right-0 top-full mt-2'
      } w-84 max-w-[92vw] max-h-[75vh] overflow-y-auto calm-scroll rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-2xl p-2.5 space-y-3 z-50`}
    >
      <div className="space-y-1">
        <div className="px-2 pt-0.5 pb-0.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
            Model AI tạo phản hồi (Groq.com)
          </span>
        </div>

        <div className="space-y-1">
          {groqModels.map((gm) => {
            const selected = gm.id === activeGroqModel.id;
            return (
              <button
                key={gm.id}
                type="button"
                onClick={() => {
                  onSelectGroqModel(gm.id);
                  setModelMenuOpen(false);
                }}
                className={`w-full text-left rounded-xl px-2.5 py-2 transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                  selected
                    ? 'bg-[#FEF9C3] text-[#111111] dark:bg-[#2A2410] dark:text-[#F5F5F5]'
                    : 'hover:bg-[#F5F5F5] dark:hover:bg-[#242424] text-[#111111] dark:text-[#F5F5F5]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold flex items-center gap-1.5 flex-wrap">
                    <span className="truncate">{gm.label}</span>
                    {gm.isDefault && (
                      <span className="text-[10px] font-normal px-1.5 py-0.2 rounded-full bg-[#FACC15]/40 text-[#111111] dark:bg-[#FACC15]/30 dark:text-[#FACC15]">
                        Mặc định
                      </span>
                    )}
                    {gm.isReasoning && (
                      <span className="text-[10px] font-normal px-1.5 py-0.2 rounded-full bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300">
                        Suy luận
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-snug">
                    {gm.description}
                  </div>
                </div>
                {selected && (
                  <Check className="w-3.5 h-3.5 text-[#111111] dark:text-[#FACC15] shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] space-y-1">
        <div className="px-2 pb-0.5">
          <span className="text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
            {t.assistant.modeDropdownTitle}
          </span>
        </div>

        <div className="space-y-1">
          {ANDRENNA_MODE_OPTIONS.map((m) => {
            const selected = m.id === activeModelMeta.id;
            const localized = t.assistant.modes[m.id];
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onSelectModel(m.id);
                  setModelMenuOpen(false);
                }}
                className={`w-full text-left rounded-xl px-2.5 py-2 transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                  selected
                    ? 'bg-[#F5F5F5] text-[#111111] dark:bg-[#262626] dark:text-[#F5F5F5]'
                    : 'hover:bg-[#F5F5F5] dark:hover:bg-[#242424] text-[#111111] dark:text-[#F5F5F5]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold flex items-center gap-1.5 flex-wrap">
                    <span>{localized.label}</span>
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-snug">
                    {localized.description}
                  </div>
                </div>
                {selected && (
                  <Check className="w-3.5 h-3.5 text-[#111111] dark:text-[#FACC15] shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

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

      {/* PRIVATE CONVERSATION HISTORY DRAWER */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/25 dark:bg-black/60 backdrop-blur-[2px]"
            onClick={() => setHistoryOpen(false)}
          />
          <aside
            aria-label="Lịch sử trò chuyện riêng tư"
            className="relative z-10 w-full max-w-sm h-full bg-white dark:bg-[#111111] border-l border-black/[0.08] dark:border-white/[0.1] p-5 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  {t.assistant.privateHistoryTitle}
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {t.assistant.privateHistorySubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label={t.accountSwitcher.closeBtn}
                className="w-9 h-9 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1E1E1E] dark:hover:bg-[#282828] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setConnectTarget(null);
                onToggleIncognito(false);
                onResetChat();
                setHistoryOpen(false);
              }}
              className="w-full min-h-[42px] px-4 py-2.5 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#111111] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.assistant.newChatBtn}</span>
            </button>

            {/* Incognito Mode Switch */}
            <div
              className={`rounded-2xl p-3.5 border transition-colors ${
                incognitoMode
                  ? 'bg-[#FEF9C3] border-[#FACC15] dark:bg-[#2A2410] dark:border-[#EAB308]/50'
                  : 'bg-[#F7F7F7] border-black/[0.05] dark:bg-[#181818] dark:border-white/[0.08]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <EyeOff className="w-4 h-4 mt-0.5 shrink-0 text-[#111111] dark:text-[#F5F5F5]" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      {t.assistant.incognitoToggleTitle}
                    </div>
                    <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed mt-0.5">
                      {t.assistant.incognitoToggleDesc}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={incognitoMode}
                  onClick={() => {
                    onToggleIncognito(!incognitoMode);
                    setConnectTarget(null);
                    setHistoryOpen(false);
                  }}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                    incognitoMode
                      ? 'bg-[#111111] dark:bg-[#FACC15]'
                      : 'bg-neutral-300 dark:bg-neutral-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white dark:bg-[#111111] transition-transform ${
                      incognitoMode ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="text-xs font-medium text-neutral-400 dark:text-neutral-500 pt-1">
              {t.assistant.recentSavedPrefix} · {conversations.length} {t.assistant.sessionsCountLabel}
            </div>

            <div className="flex-1 overflow-y-auto calm-scroll space-y-2 pr-1">
              {conversations.length === 0 ? (
                <div className="rounded-2xl bg-[#F7F7F7] dark:bg-[#181818] p-4 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  {t.assistant.noHistoryMsg}
                </div>
              ) : (
                conversations.map((conv) => {
                  const isActive = !incognitoMode && conv.id === activeConversationId && isChatStarted;
                  const isRenaming = renamingId === conv.id;

                  return (
                    <div
                      key={conv.id}
                      className={`rounded-2xl p-3 border transition-colors ${
                        isActive
                          ? 'bg-[#FEF9C3]/70 border-[#FACC15] dark:bg-[#252112] dark:border-[#EAB308]/50'
                          : 'bg-[#F7F7F7] hover:bg-[#EFEFEF] border-transparent dark:bg-[#181818] dark:hover:bg-[#202020]'
                      }`}
                    >
                      {isRenaming ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            autoFocus
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                onRenameConversation(conv.id, renameDraft);
                                setRenamingId(null);
                              } else if (e.key === 'Escape') {
                                setRenamingId(null);
                              }
                            }}
                            className="w-full rounded-xl bg-white dark:bg-[#111111] px-3 py-1.5 text-xs text-[#111111] dark:text-[#F5F5F5] border border-black/10 dark:border-white/15 focus:outline-none"
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              className="px-2.5 py-1 rounded-full text-[11px] text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onRenameConversation(conv.id, renameDraft);
                                setRenamingId(null);
                              }}
                              className="px-3 py-1 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] text-[11px] font-medium cursor-pointer"
                            >
                              Lưu
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setConnectTarget(null);
                              onSelectConversation(conv.id);
                              setHistoryOpen(false);
                            }}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <div className="text-xs font-medium text-[#111111] dark:text-[#F5F5F5] truncate">
                              {conv.title}
                            </div>
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
                              {conv.messages.length} tin nhắn · {formatConversationDate(conv.updated_at)}
                            </div>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(conv.id);
                                setRenameDraft(conv.title);
                              }}
                              aria-label="Đổi tên cuộc trò chuyện"
                              className="w-7 h-7 rounded-full hover:bg-white dark:hover:bg-[#2A2A2A] flex items-center justify-center text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
                            >
                              <PenLine className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteConversation(conv.id)}
                              aria-label="Xóa vĩnh viễn cuộc trò chuyện"
                              className="w-7 h-7 rounded-full hover:bg-white dark:hover:bg-[#2A2A2A] flex items-center justify-center text-neutral-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      )}

      {!isChatStarted ? (
        /* HOME STATE: Centered on desktop, top-aligned with smooth scroll on mobile so header NEVER overlaps */
        <div className="flex-1 flex flex-col items-center justify-start sm:justify-center min-h-0 px-2 py-2 sm:py-4 overflow-y-auto calm-scroll">
          <div className="w-full max-w-2xl flex flex-col items-center text-center space-y-4 my-auto py-2">
            {incognitoMode && (
              <div className="inline-flex items-center gap-2 text-xs text-[#111111] dark:text-[#FACC15] bg-[#FEF9C3] dark:bg-[#2A2410] px-3.5 py-1.5 rounded-full">
                <EyeOff className="w-3.5 h-3.5" />
                <span>{t.assistant.incognitoChip}</span>
              </div>
            )}

            {/* 1. AI-crafted calm headline */}
            <h1 className="font-display text-2xl sm:text-3xl md:text-[34px] font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5] leading-snug max-w-xl">
              {homeTitle}
            </h1>

            {/* 2. Input + Andrenna Intelligence Mode Switcher + Suy luận sâu + attached actions */}
            <form
              onSubmit={handleSubmit}
              className="w-full rounded-3xl bg-[#F6F6F6] dark:bg-[#161616] border border-black/[0.06] dark:border-white/[0.08] p-3 sm:p-4 space-y-3 text-left"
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
                  placeholder={t.assistant.homePlaceholder}
                  className="flex-1 bg-transparent px-2 py-1.5 text-[15px] text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none resize-none leading-relaxed"
                />
                <button
                  type="submit"
                  disabled={loadingReply || !input.trim()}
                  aria-label={t.assistant.sendAria}
                  className="w-11 h-11 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] flex items-center justify-center transition-colors disabled:opacity-30 shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>

              {/* Single unified row for model, reasoning, app features menu, and find intent */}
              <div className="pt-2 border-t border-black/[0.05] dark:border-white/[0.07] flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className="relative" ref={modelMenuRef}>
                    <button
                      type="button"
                      onClick={() => setModelMenuOpen((v) => !v)}
                      aria-haspopup="listbox"
                      aria-expanded={modelMenuOpen}
                      className="min-h-[32px] px-3 py-1 rounded-full bg-white hover:bg-[#EAEAEA] dark:bg-[#222222] dark:hover:bg-[#2C2C2C] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                      <span className="max-w-[160px] truncate">{activeGroqModel.label}</span>
                      <ChevronDown className="w-3 h-3 opacity-60" />
                    </button>

                    {modelMenuOpen && renderModelDropdown('up')}
                  </div>

                  <button
                    type="button"
                    aria-pressed={isEffectiveReasoning}
                    onClick={() => onToggleReasoning(!reasoningEnabled)}
                    className={`min-h-[32px] px-3 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      isEffectiveReasoning
                        ? 'bg-[#FACC15] text-[#111111]'
                        : 'bg-white hover:bg-[#EAEAEA] dark:bg-[#222222] dark:hover:bg-[#2C2C2C] text-[#111111] dark:text-[#F5F5F5]'
                    }`}
                  >
                    <Brain className="w-3.5 h-3.5" />
                    <span>{t.assistant.deepReasoningBtn}</span>
                  </button>

                  <div className="relative" ref={homeMenuRef}>
                    <button
                      type="button"
                      onClick={() => setHomeMenuOpen((v) => !v)}
                      aria-haspopup="menu"
                      aria-expanded={homeMenuOpen}
                      title={t.assistant.historyBtn}
                      className="min-h-[32px] w-9 rounded-full bg-white hover:bg-[#EAEAEA] dark:bg-[#222222] dark:hover:bg-[#2C2C2C] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {homeMenuOpen && (
                      <div
                        role="menu"
                        aria-label="Menu"
                        className="absolute left-0 bottom-full mb-2 w-52 rounded-2xl bg-white dark:bg-[#191919] border border-black/10 dark:border-white/10 shadow-2xl p-1.5 space-y-1 z-50 text-left"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setHomeMenuOpen(false);
                            setHistoryOpen(true);
                          }}
                          className="w-full text-left rounded-xl px-3 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] hover:bg-[#F5F5F5] dark:hover:bg-[#242424] inline-flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5 text-neutral-500" />
                          <span>{t.assistant.historyBtn}{conversations.length > 0 ? ` (${conversations.length})` : ''}</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setHomeMenuOpen(false);
                            setDrawerKind('short-signal');
                          }}
                          className="w-full text-left rounded-xl px-3 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] hover:bg-[#F5F5F5] dark:hover:bg-[#242424] inline-flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Feather className="w-3.5 h-3.5 text-neutral-500" />
                          <span>{t.assistant.signals12hBtn}</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setHomeMenuOpen(false);
                            setDrawerRoomId(undefined);
                            setDrawerKind('small-group');
                          }}
                          className="w-full text-left rounded-xl px-3 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] hover:bg-[#F5F5F5] dark:hover:bg-[#242424] inline-flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5 text-neutral-500" />
                          <span>{t.assistant.smallGroupBtn}</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setHomeMenuOpen(false);
                            setDrawerKind('slow-letter');
                          }}
                          className="w-full text-left rounded-xl px-3 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] hover:bg-[#F5F5F5] dark:hover:bg-[#242424] inline-flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5 text-neutral-500" />
                          <span>{t.assistant.slowLetterBtn}</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setHomeMenuOpen(false);
                            setDrawerKind('saved-space');
                          }}
                          className="w-full text-left rounded-xl px-3 py-2 text-xs text-[#111111] dark:text-[#F5F5F5] hover:bg-[#F5F5F5] dark:hover:bg-[#242424] inline-flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Bookmark className="w-3.5 h-3.5 text-neutral-500" />
                          <span>{t.assistant.savedSpaceBtn}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleFindMatches}
                  disabled={loadingReply}
                  className="min-h-[32px] px-3.5 py-1 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{t.assistant.findMatchesBtn}</span>
                </button>
              </div>
            </form>

            {/* 3. Intent examples underneath: 4 compact, high-value chips + dynamic AI call */}
            <div className="w-full flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                disabled={loadingReply}
                onClick={() =>
                  onSendMessage(
                    'Chào bạn, hôm nay mình muốn tìm một kết nối nhẹ nhàng và lắng nghe gợi ý từ bạn.',
                    true
                  )
                }
                className="text-left rounded-full bg-[#FEF9C3] hover:bg-[#FACC15] text-[#111111] dark:bg-[#2A2410] dark:hover:bg-[#3B3214] dark:text-[#FACC15] px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Brain className="w-3.5 h-3.5" />
                <span>Gọi AI mở lời kết nối hôm nay</span>
              </button>
              {t.assistant.starterPrompts.slice(0, 4).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loadingReply}
                  onClick={() => onSendMessage(prompt, true)}
                  className="text-left rounded-full bg-[#F5F5F5] hover:bg-[#111111] hover:text-white dark:bg-[#161616] dark:hover:bg-[#F5F5F5] dark:hover:text-[#111111] px-3.5 py-1.5 text-xs text-neutral-600 dark:text-neutral-300 transition-colors cursor-pointer disabled:opacity-40"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* ACTIVE CHAT STATE: Full AI Assistant conversation + Model Switcher + Reasoning + Follow-ups + Card Sections */
        <>
          <div className="relative pb-2.5 mb-1 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar min-w-0 flex-1">
              <button
                type="button"
                onClick={() => {
                  setConnectTarget(null);
                  onResetChat();
                }}
                className="min-h-[34px] px-3 py-1 rounded-full bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.assistant.newIntentBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="min-h-[34px] px-3 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <History className="w-3.5 h-3.5" />
                <span>{t.assistant.historyBtn}{conversations.length > 0 ? ` (${conversations.length})` : ''}</span>
              </button>

              <button
                type="button"
                onClick={() => setDrawerKind('short-signal')}
                className="min-h-[34px] px-3 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Feather className="w-3.5 h-3.5" />
                <span>{t.assistant.signals12hBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawerRoomId(undefined);
                  setDrawerKind('small-group');
                }}
                className="min-h-[34px] px-3 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Users className="w-3.5 h-3.5" />
                <span>{t.assistant.smallGroupBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerKind('slow-letter')}
                className="min-h-[34px] px-3 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{t.assistant.slowLetterBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerKind('saved-space')}
                className="min-h-[34px] px-3 py-1 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{t.assistant.savedSpaceBtn}</span>
              </button>
            </div>

            {/* Active Chat Groq Model & Andrenna Mode Switcher */}
            <div className="relative shrink-0" ref={modelMenuRef}>
              <button
                type="button"
                onClick={() => setModelMenuOpen((v) => !v)}
                aria-haspopup="listbox"
                aria-expanded={modelMenuOpen}
                className="min-h-[34px] px-3 py-1 rounded-full bg-[#FEF9C3] hover:bg-[#FACC15] text-xs font-medium text-[#111111] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline max-w-[180px] truncate">{activeGroqModel.label}</span>
                <span className="sm:hidden">Groq AI</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {modelMenuOpen && renderModelDropdown('down')}
            </div>
          </div>

          {incognitoMode && (
            <div className="mb-1 px-3 py-1.5 rounded-2xl bg-[#FEF9C3]/80 dark:bg-[#2A2410] text-[11px] text-[#111111] dark:text-[#FACC15] flex items-center justify-between gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <EyeOff className="w-3.5 h-3.5 shrink-0" />
                <span>{t.assistant.incognitoBanner}</span>
              </span>
              <button
                type="button"
                onClick={() => onToggleIncognito(false)}
                className="underline underline-offset-2 font-medium shrink-0 cursor-pointer"
              >
                {t.assistant.turnOff}
              </button>
            </div>
          )}

          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto calm-scroll py-2 space-y-6"
          >
            {messages.map((msg, msgIdx) => {
              const showCardSections =
                msg.role === 'assistant' &&
                Boolean(
                  msg.inferred_topic ||
                    msg.matches !== undefined ||
                    (msg.life_suggestions && msg.life_suggestions.length > 0) ||
                    (msg.space_suggestions && msg.space_suggestions.length > 0) ||
                    (msg.card_sections && msg.card_sections.length > 0)
                );

              const isLatestMessage = msgIdx === messages.length - 1;
              const previousUserMsg =
                isLatestMessage && msgIdx > 0 && messages[msgIdx - 1]?.role === 'user'
                  ? messages[msgIdx - 1].content
                  : null;
              const isThinkingExpanded =
                expandedThinking[msg.id] ?? (Boolean(msg.thinking) && !msg.content && loadingReply);

              return (
                <div key={msg.id} className="space-y-4">
                  {/* Explicit Groq Error Notice (no fake fallback reply) */}
                  {msg.role === 'assistant' && msg.error_notice && (
                    <div className="flex justify-start">
                      <div className="max-w-[90%] rounded-2xl bg-[#FEF9C3]/90 dark:bg-[#2A2410] border border-[#FACC15]/50 px-4 py-3 text-xs text-[#111111] dark:text-[#FDE68A] space-y-2.5 leading-relaxed">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#CA8A04] dark:text-[#FACC15]" />
                          <div className="space-y-1">
                            <div>{msg.error_notice}</div>
                            {groqDiagnosticMsg && isLatestMessage && (
                              <div className="text-[11px] opacity-90">{groqDiagnosticMsg}</div>
                            )}
                          </div>
                        </div>
                        {isLatestMessage && (
                          <div className="flex items-center gap-2 flex-wrap pl-6">
                            <button
                              type="button"
                              disabled={checkingGroq}
                              onClick={handleCheckGroqConnection}
                              className="px-3 py-1 rounded-full bg-white/90 hover:bg-white dark:bg-[#1A1A1A] dark:hover:bg-[#242424] text-[#111111] dark:text-[#F5F5F5] text-[11px] font-medium border border-black/10 dark:border-white/10 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {checkingGroq ? 'Đang kiểm tra Groq...' : 'Kiểm tra kết nối Groq'}
                            </button>
                            {previousUserMsg && (
                              <button
                                type="button"
                                disabled={loadingReply}
                                onClick={() => onSendMessage(previousUserMsg, false)}
                                className="px-3 py-1 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                              >
                                Thử gửi lại
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Collapsible AI Reasoning / Thinking Process Box above AI reply */}
                  {msg.role === 'assistant' && msg.thinking && (
                    <div className="flex justify-start">
                      <div className="max-w-[88%] w-full sm:w-auto sm:min-w-[300px] rounded-2xl bg-[#FAFAFA] dark:bg-[#141414] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedThinking((prev) => ({
                              ...prev,
                              [msg.id]: !isThinkingExpanded,
                            }))
                          }
                          aria-expanded={isThinkingExpanded}
                          className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F3F3F3] dark:hover:bg-[#1B1B1B] transition-colors cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2 text-xs font-medium text-[#111111] dark:text-[#F5F5F5]">
                            <span className="w-2 h-2 rounded-full bg-[#FACC15] shrink-0" />
                            <span>{t.assistant.thinkingBoxTitle}</span>
                          </span>
                          {isThinkingExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                          )}
                        </button>
                        {isThinkingExpanded && (
                          <div className="px-4 pb-3 pt-1 border-t border-black/[0.05] dark:border-white/[0.06] text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed whitespace-pre-wrap">
                            {msg.thinking}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {(msg.role === 'user' || msg.content) && (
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
                            {t.assistant.intentRecorded} ·{' '}
                            <span className="text-[#111111] dark:text-[#F5F5F5] font-medium">
                              {msg.inferred_topic}
                            </span>
                          </div>
                        )}
                        {msg.role === 'assistant' ? (
                          <div className="space-y-2 [&>p]:leading-relaxed [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:space-y-1 [&>ol]:list-decimal [&>ol]:pl-5 [&>ol]:space-y-1 [&>blockquote]:border-l-2 [&>blockquote]:border-[#FACC15] [&>blockquote]:pl-3 [&>blockquote]:text-neutral-600 dark:[&>blockquote]:text-neutral-300 [&>blockquote]:italic [&_strong]:font-semibold">
                            <Markdown>{msg.content}</Markdown>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {showCardSections && (
                    <div className="space-y-6 pt-1">
                      {/* Dynamic Intent & ISEO Card Sections from Groq */}
                      {msg.card_sections &&
                        msg.card_sections.map((section) => (
                          <section
                            key={section.id}
                            className="space-y-3"
                            aria-label={section.section_title}
                          >
                            <div className="flex items-baseline justify-between gap-2 px-1">
                              <h2 className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                                {section.section_title}
                              </h2>
                              <span className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                                {section.cards.length} {t.assistant.cardSuggestionsSuffix}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              {section.cards.map((card) => (
                                <div
                                  key={card.id}
                                  className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 flex flex-col justify-between gap-4"
                                >
                                  <div className="space-y-2">
                                    <div className="flex items-baseline justify-between gap-2">
                                      <span className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                                        {card.title}
                                      </span>
                                      {typeof card.score === 'number' && (
                                        <span className="text-xs font-medium text-[#111111] dark:text-[#F5F5F5] tabular-nums shrink-0">
                                          {card.score}% đồng điệu
                                        </span>
                                      )}
                                    </div>

                                    {(card.subtitle || (card.tags && card.tags.length > 0)) && (
                                      <div className="text-xs text-neutral-400 dark:text-neutral-500">
                                        {[card.subtitle, ...(card.tags || [])]
                                          .filter(Boolean)
                                          .join(' · ')}
                                      </div>
                                    )}

                                    {card.description && (
                                      <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                                        {card.description}
                                      </p>
                                    )}

                                    {card.reason && (
                                      <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                                        {card.reason}
                                      </p>
                                    )}
                                  </div>

                                  {card.connectable !== false && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleConnectFromIntentCard(card, msg.intent_category)
                                      }
                                      className="min-h-[42px] px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                      <span>{card.action_label || 'Kết nối'}</span>
                                      <ArrowUpRight className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </section>
                        ))}
                      {/* CARD SECTION 1: Những người có cùng ý định với bạn */}
                      {!(
                        (!msg.matches || msg.matches.length === 0) &&
                        msg.card_sections?.some(
                          (sec) => sec.section_type === 'matching_people' && sec.cards.length > 0
                        )
                      ) && (
                        <section
                          className="space-y-3"
                          aria-label="Những người có cùng ý định với bạn"
                        >
                          <div className="flex items-baseline justify-between gap-2 px-1">
                            <h2 className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                              {t.assistant.matchingPeopleTitle}
                            </h2>
                            {msg.matches && msg.matches.length > 0 && (
                              <span className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                                {msg.matches.length} {t.assistant.matchingBadgeSuffix}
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
                                          {candidate.match_score}{t.assistant.matchScoreSuffix}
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
                                      <span>{t.assistant.connectBtn}</span>
                                      <ArrowUpRight className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                                {t.assistant.noMatchesMsg}
                              </p>
                              <button
                                type="button"
                                onClick={() => setDrawerKind('short-signal')}
                                className="min-h-[38px] px-4 py-2 rounded-full bg-white hover:bg-neutral-100 dark:bg-[#222222] dark:hover:bg-[#2A2A2A] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] shrink-0 whitespace-nowrap cursor-pointer"
                              >
                                {t.assistant.postSignalBtn}
                              </button>
                            </div>
                          )}
                        </section>
                      )}

                      {/* CARD SECTION 2: Gợi ý kết nối theo nhu cầu cuộc sống cá nhân */}
                      {msg.life_suggestions && msg.life_suggestions.length > 0 && (
                        <section
                          className="space-y-3"
                          aria-label={t.assistant.lifeSuggestionsTitle}
                        >
                          <div className="px-1">
                            <h2 className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                              {t.assistant.lifeSuggestionsTitle}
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
                                  <span>{t.assistant.connectBtn}</span>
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
                          aria-label={t.assistant.spaceSuggestionsTitle}
                        >
                          <div className="px-1">
                            <h2 className="font-display text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                              {t.assistant.spaceSuggestionsTitle}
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

                  {/* SMART FOLLOW-UPS: 2-3 quick continuation replies under latest AI turn */}
                  {msg.role === 'assistant' &&
                    isLatestMessage &&
                    !loadingReply &&
                    msg.follow_ups &&
                    msg.follow_ups.length > 0 && (
                      <div className="space-y-2 pt-1">
                        <div className="px-1 text-[11px] text-neutral-400 dark:text-neutral-500">
                          {t.assistant.quickFollowUpsTitle}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {msg.follow_ups.slice(0, 3).map((followUp) => (
                            <button
                              key={followUp}
                              type="button"
                              onClick={() => onSendMessage(followUp, false)}
                              className="min-h-[36px] px-3.5 py-2 rounded-full bg-white hover:bg-[#FEF9C3] border border-black/10 hover:border-[#FACC15] dark:bg-[#161616] dark:border-white/10 dark:hover:bg-[#242424] text-xs text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 text-left transition-colors cursor-pointer"
                            >
                              <CornerDownRight className="w-3 h-3 text-neutral-400 shrink-0" />
                              <span>{followUp}</span>
                            </button>
                          ))}
                        </div>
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
                        ? t.assistant.stepALabel
                        : t.assistant.stepBLabel}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      {t.assistant.connectWithPrefix} {connectTarget.displayName}
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {t.assistant.topicPrefix} {connectTarget.topic}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConnectTarget(null)}
                    aria-label="Close"
                    className="w-9 h-9 rounded-full bg-white dark:bg-[#242424] flex items-center justify-center text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5] shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {connectStep === 'A' ? (
                  <div className="space-y-4">
                    <p className="text-sm text-[#111111] dark:text-[#F5F5F5] leading-relaxed">
                      {t.assistant.stepAQuestion}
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
                        {t.assistant.skipStepBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => proceedToStepB(false)}
                        className="min-h-[42px] px-5 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <span>{t.assistant.continueGreetingsBtn}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {(selectedConditions.length > 0 || customCondition.trim()) && (
                      <div className="rounded-2xl bg-white dark:bg-[#222222] px-4 py-3 text-xs text-neutral-600 dark:text-neutral-300">
                        <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                          {t.assistant.recordedNotesPrefix}{' '}
                        </span>
                        {buildConditionsSummary(false)}
                      </div>
                    )}

                    <p className="text-sm text-[#111111] dark:text-[#F5F5F5] leading-relaxed">
                      {t.assistant.stepBIntro}
                    </p>

                    {loadingDrafts ? (
                      <div className="py-6 text-center text-xs text-neutral-400 dark:text-neutral-500">
                        {t.assistant.loadingDrafts}
                      </div>
                    ) : draftError ? (
                      <div className="rounded-2xl bg-[#FEF9C3]/90 dark:bg-[#2A2410] border border-[#FACC15]/50 p-4 space-y-3 text-xs text-[#111111] dark:text-[#FDE68A]">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#CA8A04] dark:text-[#FACC15]" />
                          <span>{draftError}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => proceedToStepB(false)}
                          className="px-3.5 py-1.5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-[11px] font-medium cursor-pointer"
                        >
                          Thử tạo lại lời chào
                        </button>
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
                                  {submittingConnect
                                    ? t.assistant.sendingBtn
                                    : t.assistant.useTemplateBtn}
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
                                <span>{t.assistant.editAndSendBtn}</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {editingCustomGreeting ? (
                      <div className="rounded-2xl bg-white dark:bg-[#222222] p-4 space-y-3">
                        <div className="text-xs font-medium text-neutral-400 dark:text-neutral-500">
                          {t.assistant.ownGreetingLabel}
                        </div>
                        <textarea
                          rows={3}
                          value={customGreetingText}
                          onChange={(e) => setCustomGreetingText(e.target.value)}
                          placeholder={t.assistant.ownGreetingPlaceholder}
                          className="w-full rounded-xl bg-[#F7F7F7] dark:bg-[#181818] px-3.5 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 focus:outline-none resize-none"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingCustomGreeting(false)}
                            className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#F4F4F4] dark:bg-[#2C2C2C] text-xs font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer"
                          >
                            {t.assistant.closeEditBtn}
                          </button>
                          <button
                            type="button"
                            disabled={submittingConnect || !customGreetingText.trim()}
                            onClick={() => handleConfirmSendGreeting(customGreetingText)}
                            className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                          >
                            <Send className="w-3 h-3" />
                            <span>
                              {submittingConnect
                                ? t.assistant.sendingBtn
                                : t.assistant.sendThisGreetingBtn}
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
                          <span>{t.assistant.backToStepABtn}</span>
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
                          <span>{t.assistant.writeOwnBtn}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {loadingReply &&
              (messages[messages.length - 1]?.role !== 'assistant' ||
                (!messages[messages.length - 1]?.content &&
                  !messages[messages.length - 1]?.thinking)) && (
                <div className="flex justify-start">
                  <div className="rounded-3xl bg-[#F6F6F6] dark:bg-[#161616] px-5 py-3.5 text-sm text-neutral-400 dark:text-neutral-500">
                    {t.assistant.listeningStatus}
                  </div>
                </div>
              )}
          </div>

          <div className="pt-3 shrink-0 space-y-2.5 bg-white dark:bg-[#0B0B0B]">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={isEffectiveReasoning}
                  onClick={() => onToggleReasoning(!reasoningEnabled)}
                  className={`min-h-[34px] px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    isEffectiveReasoning
                      ? 'bg-[#FACC15] text-[#111111]'
                      : 'bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] text-[#111111] dark:text-[#F5F5F5]'
                  }`}
                >
                  <Brain className="w-3.5 h-3.5" />
                  <span>{t.assistant.deepReasoningBtn}</span>
                </button>
                <span className="hidden sm:inline text-xs text-neutral-400 dark:text-neutral-500 truncate">
                  {localizedModeMeta.shortLabel} · {activeGroqModel.label}
                </span>
              </div>

              <button
                type="button"
                onClick={handleFindMatches}
                disabled={loadingReply}
                className="min-h-[34px] px-3.5 py-1.5 rounded-full bg-[#F4F4F4] hover:bg-[#111111] hover:text-white dark:bg-[#1C1C1C] dark:hover:bg-[#F5F5F5] dark:hover:text-[#111111] text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{t.assistant.findMatchesBtn}</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.assistant.chatPlaceholder}
                className="flex-1 min-h-[48px] rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] px-5 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#ECECEC] dark:focus:bg-[#242424] transition-colors"
              />
              <button
                type="submit"
                disabled={loadingReply || !input.trim()}
                aria-label={t.assistant.sendAria}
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
