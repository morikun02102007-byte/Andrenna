import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ChevronLeft,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  COMMUNITY_AI_MODELS,
  COMMUNITY_CATEGORIES,
  GROQ_SUPPORTED_MODELS,
  type CommunityAiModelId,
  type CommunityAiSubModelOption,
  type CommunityCategoryId,
  type CommunityCircleMessage,
  type CommunityDraft,
  type CustomCommunity,
  type Profile,
} from '../types/andrenna';
import {
  appendCommunityCircleMessage,
  createCustomCommunity,
  deleteCustomCommunity,
  loadCommunityCircleMessages,
  loadCustomCommunities,
} from '../lib/communityStore';
import { getOrCreateDifyUserId } from '../lib/difySettings';
import { useLanguage } from '../lib/i18n';
import { translateComfortTag } from '../lib/i18nPages';
import { MinimalArt } from './MinimalArt';

interface CommunityRoleplayViewProps {
  currentUser: Profile;
  communityProfiles: Profile[];
  searchQuery: string;
  onStartChatWithMember: (partnerId: string, reason: string) => Promise<void>;
}

interface CreatorChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  thinking?: string | null;
  modelLabel?: string;
  followUps?: string[];
}

interface CommunityAiApiSuccess {
  reply: string;
  thinking?: string | null;
  model_requested: CommunityAiModelId;
  model_used_label: string;
  engine_provider: string;
  ready_to_create: boolean;
  draft: CommunityDraft;
  follow_ups: string[];
}

const CIRCLE_ARTS = [0, 2, 1, 3] as const;

const DEFAULT_CIRCLE_CATEGORIES: Record<string, CommunityCategoryId> = {
  'Ưu tiên nhắn tin': 'quiet',
  'Thân thiện Khiếm thính': 'identity',
  'LGBTQ+': 'identity',
  'Cú đêm': 'night_chill',
};

const CREATOR_STARTER_PROMPTS = [
  'Tạo cộng đồng đọc sách khuya cho người hướng nội',
  'Lập góc co-working im lặng cho freelancer & thiết kế',
  'Tạo không gian tâm sự cuối ngày nhẹ nhàng, chỉ nhắn chữ',
  'Cộng đồng chia sẻ nhiếp ảnh tối giản và viết nhật ký',
];

export const CommunityRoleplayView: React.FC<CommunityRoleplayViewProps> = ({
  currentUser,
  communityProfiles,
  searchQuery,
  onStartChatWithMember,
}) => {
  const { language, pages } = useLanguage();
  const cm = pages.community;

  const [subMode, setSubMode] = useState<'community' | 'roleplay'>('community');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<
    CommunityCategoryId | 'all'
  >('all');
  const [selectedCircleTag, setSelectedCircleTag] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);

  // Custom AI-created communities & active detail circle
  const [customCommunities, setCustomCommunities] = useState<CustomCommunity[]>(() =>
    loadCustomCommunities()
  );
  const [activeCustomCommunityId, setActiveCustomCommunityId] = useState<string | null>(
    null
  );
  const [circleMessages, setCircleMessages] = useState<CommunityCircleMessage[]>([]);
  const [circleDraftMsg, setCircleDraftMsg] = useState('');

  // AI Community Creator Studio state
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [creatorCategory, setCreatorCategory] = useState<CommunityCategoryId | 'auto'>(
    'auto'
  );
  const [creatorModel, setCreatorModel] = useState<CommunityAiModelId>('groq');
  const [creatorSubModel, setCreatorSubModel] = useState<string>(
    GROQ_SUPPORTED_MODELS[0]?.id || 'openai/gpt-oss-120b'
  );
  const [groqModels, setGroqModels] = useState<CommunityAiSubModelOption[]>(
    GROQ_SUPPORTED_MODELS
  );
  const [creatorMessages, setCreatorMessages] = useState<CreatorChatMessage[]>([
    {
      id: 'comm-ai-welcome',
      role: 'assistant',
      content:
        'Chào bạn! Hãy kể cho mình nghe bạn muốn tạo cộng đồng theo chủ đề hay danh mục nào (ví dụ: đọc sách khuya, làm việc im lặng, sáng tạo tối giản...). Mình sẽ cùng bạn phác thảo tên, mô tả và nguyên tắc an toàn rồi tạo ngay.',
    },
  ]);
  const [creatorDraftInput, setCreatorDraftInput] = useState('');
  const [creatorLoading, setCreatorLoading] = useState(false);
  const [creatorError, setCreatorError] = useState<string | null>(null);
  const [activeDraft, setActiveDraft] = useState<CommunityDraft | null>(null);
  const [lastModelUsedLabel, setLastModelUsedLabel] = useState<string>('Groq API');
  const creatorEndRef = useRef<HTMLDivElement | null>(null);

  // Role-play state
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const activeScenario = useMemo(
    () => cm.scenarios.find((s) => s.id === activeScenarioId) || null,
    [cm.scenarios, activeScenarioId]
  );

  const [rpMessages, setRpMessages] = useState<
    Array<{ id: string; role: 'user' | 'assistant'; content: string }>
  >([]);
  const [rpDraft, setRpDraft] = useState('');
  const [rpLoading, setRpLoading] = useState(false);

  const activeCustomCommunity = useMemo(
    () => customCommunities.find((c) => c.id === activeCustomCommunityId) || null,
    [customCommunities, activeCustomCommunityId]
  );

  useEffect(() => {
    if (!activeCustomCommunityId) {
      setCircleMessages([]);
      return;
    }
    setCircleMessages(loadCommunityCircleMessages(activeCustomCommunityId));
    setCircleDraftMsg('');
  }, [activeCustomCommunityId]);

  useEffect(() => {
    if (creatorOpen) {
      creatorEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [creatorMessages, creatorLoading, activeDraft, creatorOpen]);

  const visibleCustomCommunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customCommunities.filter((c) => {
      if (selectedCategoryFilter !== 'all' && c.category !== selectedCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return [c.title, c.note, c.category_label, c.tag, c.rules.join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [customCommunities, selectedCategoryFilter, searchQuery]);

  const visibleDefaultCircles = useMemo(() => {
    if (selectedCategoryFilter === 'all') return cm.circles;
    return cm.circles.filter(
      (circle) => DEFAULT_CIRCLE_CATEGORIES[circle.tag] === selectedCategoryFilter
    );
  }, [cm.circles, selectedCategoryFilter]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return communityProfiles.filter((p) => {
      if (selectedCircleTag && !p.comfort_tags.includes(selectedCircleTag)) {
        return false;
      }
      if (!q) return true;
      return [p.display_name, p.handle, p.bio, p.comfort_tags.join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [communityProfiles, selectedCircleTag, searchQuery]);

  useEffect(() => {
    let active = true;
    fetch('/api/community/models')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { groqModels?: CommunityAiSubModelOption[] } | null) => {
        if (active && Array.isArray(data?.groqModels) && data.groqModels.length > 0) {
          setGroqModels(data.groqModels);
          setCreatorSubModel((prev) => {
            if (creatorModel !== 'groq') return prev;
            return data.groqModels!.some((m) => m.id === prev)
              ? prev
              : data.groqModels![0].id;
          });
        }
      })
      .catch(() => {
        // Keep curated fallback list
      });
    return () => {
      active = false;
    };
  }, [creatorModel]);

  const availableSubModels = useMemo<CommunityAiSubModelOption[]>(() => {
    if (creatorModel === 'groq') return groqModels;
    const found = COMMUNITY_AI_MODELS.find((m) => m.id === creatorModel);
    return found?.subModels || [];
  }, [creatorModel, groqModels]);

  const handleSelectCreatorProvider = (nextProvider: CommunityAiModelId) => {
    setCreatorModel(nextProvider);
    if (nextProvider === 'auto') {
      setCreatorSubModel('');
      return;
    }
    if (nextProvider === 'groq') {
      setCreatorSubModel(groqModels[0]?.id || 'openai/gpt-oss-120b');
      return;
    }
    const found = COMMUNITY_AI_MODELS.find((m) => m.id === nextProvider);
    setCreatorSubModel(found?.defaultSubModel || found?.subModels?.[0]?.id || '');
  };

  const handleOpenCreator = () => {
    setCreatorOpen(true);
    setCreatorError(null);
  };

  const handleSendCreatorMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || creatorLoading) return;

    const userMsg: CreatorChatMessage = {
      id: `comm-u-${Date.now()}`,
      role: 'user',
      content: text,
    };

    const nextHistory = [...creatorMessages, userMsg];
    setCreatorMessages(nextHistory);
    setCreatorDraftInput('');
    setCreatorError(null);
    setCreatorLoading(true);

    try {
      const response = await fetch('/api/community/ai-create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: text,
          history: nextHistory.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          category: creatorCategory,
          modelProvider: creatorModel,
          modelName: creatorSubModel || undefined,
          currentDraft: activeDraft,
          profile: {
            display_name: currentUser.display_name,
            comfort_tags: currentUser.comfort_tags,
          },
          user: getOrCreateDifyUserId(currentUser.id),
        }),
      });

      const payload = (await response.json()) as Partial<CommunityAiApiSuccess> & {
        error?: string;
      };

      if (!response.ok || !payload.reply || !payload.draft) {
        throw new Error(
          payload.error || 'Model AI tạm thời không phản hồi, bạn vui lòng thử lại.'
        );
      }

      setActiveDraft(payload.draft);
      setLastModelUsedLabel(payload.model_used_label || 'Groq API');
      setCreatorMessages((prev) => [
        ...prev,
        {
          id: `comm-a-${Date.now()}`,
          role: 'assistant',
          content: payload.reply!,
          thinking: payload.thinking ?? null,
          modelLabel: payload.model_used_label,
          followUps: Array.isArray(payload.follow_ups) ? payload.follow_ups : [],
        },
      ]);
    } catch (err) {
      setCreatorError(
        err instanceof Error
          ? err.message
          : 'Không thể kết nối tới model AI lúc này.'
      );
    } finally {
      setCreatorLoading(false);
    }
  };

  const handleConfirmCreateCommunity = () => {
    if (!activeDraft) return;
    const created = createCustomCommunity(
      activeDraft,
      currentUser,
      lastModelUsedLabel
    );
    setCustomCommunities((prev) => [created, ...prev]);
    setSelectedCategoryFilter('all');
    setSelectedCircleTag(created.tag);
    setActiveCustomCommunityId(created.id);
    setCreatorOpen(false);

    // Reset studio cleanly for next community
    setActiveDraft(null);
    setCreatorMessages([
      {
        id: `comm-ai-welcome-${Date.now()}`,
        role: 'assistant',
        content:
          'Chào bạn! Hãy kể cho mình nghe bạn muốn tạo cộng đồng theo chủ đề hay danh mục nào. Mình sẽ cùng bạn thiết kế tên, mô tả và nguyên tắc an toàn rồi tạo ngay.',
      },
    ]);
  };

  const handleDeleteCustomCommunity = (communityId: string) => {
    const next = deleteCustomCommunity(communityId, currentUser.id);
    setCustomCommunities(next);
    if (activeCustomCommunityId === communityId) {
      setActiveCustomCommunityId(null);
      setSelectedCircleTag(null);
    }
  };

  const handleSendCircleMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomCommunity || !circleDraftMsg.trim()) return;
    const updated = appendCommunityCircleMessage(
      activeCustomCommunity.id,
      currentUser,
      circleDraftMsg
    );
    setCircleMessages(updated);
    setCircleDraftMsg('');
  };

  const handleOpenScenario = (scenario: (typeof cm.scenarios)[number]) => {
    setActiveScenarioId(scenario.id);
    setRpMessages([
      {
        id: `rp-init-${scenario.id}`,
        role: 'assistant',
        content: scenario.starter,
      },
    ]);
    setRpDraft('');
  };

  const handleSendRoleplay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScenario || !rpDraft.trim() || rpLoading) return;
    const text = rpDraft.trim();
    setRpDraft('');

    const userEntry = {
      id: `rp-u-${Date.now()}`,
      role: 'user' as const,
      content: text,
    };
    const nextHistory = [...rpMessages, userEntry];
    setRpMessages(nextHistory);
    setRpLoading(true);

    try {
      const difyUser = getOrCreateDifyUserId(currentUser.id);
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: `[Role-play Scenario: "${activeScenario.title}"] User replied: "${text}". Respond naturally and kindly in ${cm.roleplayPromptLang} as a patient friend in 2-3 short sentences.`,
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          profile: {
            display_name: currentUser.display_name,
            comfort_tags: currentUser.comfort_tags,
          },
          forceMatch: false,
          model: 'companion',
          user: difyUser,
          language,
        }),
      });
      const data = (await response.json()) as { reply?: string };
      setRpMessages((prev) => [
        ...prev,
        {
          id: `rp-a-${Date.now()}`,
          role: 'assistant',
          content: data.reply || cm.roleplayFallback1,
        },
      ]);
    } catch {
      setRpMessages((prev) => [
        ...prev,
        {
          id: `rp-e-${Date.now()}`,
          role: 'assistant',
          content: cm.roleplayFallback2,
        },
      ]);
    } finally {
      setRpLoading(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-7">
      {/* Sub-mode Switcher + AI Community Creator CTA */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setSubMode('community')}
            className={`text-lg font-display font-semibold pb-1 transition-colors cursor-pointer ${
              subMode === 'community'
                ? 'text-[#111111] dark:text-[#F5F5F5] underline underline-offset-8 decoration-2'
                : 'text-neutral-400 dark:text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            {cm.tabCommunity}
          </button>
          <button
            type="button"
            onClick={() => setSubMode('roleplay')}
            className={`text-lg font-display font-semibold pb-1 transition-colors cursor-pointer ${
              subMode === 'roleplay'
                ? 'text-[#111111] dark:text-[#F5F5F5] underline underline-offset-8 decoration-2'
                : 'text-neutral-400 dark:text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            {cm.tabRoleplay}
          </button>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {subMode === 'community' && selectedCircleTag && (
            <button
              type="button"
              onClick={() => {
                setSelectedCircleTag(null);
                setActiveCustomCommunityId(null);
              }}
              className="text-xs text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F5F5F5] underline underline-offset-4 cursor-pointer"
            >
              {cm.filteringPrefix} {translateComfortTag(selectedCircleTag, language)} ·{' '}
              {cm.viewAll}
            </button>
          )}

          {subMode === 'community' && (
            <button
              type="button"
              onClick={handleOpenCreator}
              className="min-h-[40px] px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Tạo cộng đồng bằng AI</span>
            </button>
          )}
        </div>
      </div>

      {subMode === 'community' ? (
        <div className="space-y-8">
          {/* Category Filter Strip */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategoryFilter('all')}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                selectedCategoryFilter === 'all'
                  ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                  : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300 dark:hover:text-[#F5F5F5]'
              }`}
            >
              Tất cả danh mục
            </button>
            {COMMUNITY_CATEGORIES.map((cat) => {
              const active = selectedCategoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setSelectedCategoryFilter(active ? 'all' : cat.id)
                  }
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#F4F4F4] text-neutral-600 hover:text-[#111111] dark:bg-[#1C1C1C] dark:text-neutral-300 dark:hover:text-[#F5F5F5]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Active User-Created Community Circle Detail Panel */}
          {activeCustomCommunity && (
            <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 sm:p-7 space-y-5">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span>{activeCustomCommunity.category_label}</span>
                    <span>·</span>
                    <span>{activeCustomCommunity.tag}</span>
                    <span>·</span>
                    <span>Tạo bởi @{activeCustomCommunity.creator_handle}</span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    {activeCustomCommunity.title}
                  </h2>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {activeCustomCommunity.note}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {activeCustomCommunity.created_by === currentUser.id && (
                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteCustomCommunity(activeCustomCommunity.id)
                      }
                      aria-label="Xóa cộng đồng này"
                      className="w-9 h-9 rounded-full bg-white dark:bg-[#222222] text-neutral-500 hover:text-red-600 dark:hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveCustomCommunityId(null)}
                    aria-label="Đóng chi tiết cộng đồng"
                    className="w-9 h-9 rounded-full bg-white dark:bg-[#222222] text-neutral-500 hover:text-[#111111] dark:hover:text-[#F5F5F5] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Community Safe Rules */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {activeCustomCommunity.rules.map((rule, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-white dark:bg-[#202020] px-4 py-3 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed"
                  >
                    <span className="font-medium text-[#111111] dark:text-[#F5F5F5] mr-1.5">
                      0{idx + 1}.
                    </span>
                    {rule}
                  </div>
                ))}
              </div>

              {/* Slow Circle Thread */}
              <div className="rounded-2xl bg-white dark:bg-[#202020] p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#111111] dark:text-[#F5F5F5]">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Góc nhắn tin chậm của cộng đồng</span>
                  </div>
                  <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
                    {activeCustomCommunity.ai_model_used}
                  </span>
                </div>

                <div className="rounded-2xl bg-[#F7F7F7] dark:bg-[#161616] px-4 py-3 text-xs text-neutral-600 dark:text-neutral-300">
                  <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                    Gợi ý mở lời:{' '}
                  </span>
                  {activeCustomCommunity.starter_prompt}
                </div>

                {circleMessages.length > 0 && (
                  <div className="space-y-2.5 max-h-56 overflow-y-auto calm-scroll pr-1">
                    {circleMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className="rounded-2xl bg-[#F7F7F7] dark:bg-[#161616] px-4 py-2.5 space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px] text-neutral-400 dark:text-neutral-500">
                          <span className="font-medium text-[#111111] dark:text-[#F5F5F5]">
                            {msg.sender_name} (@{msg.sender_handle})
                          </span>
                          <span>
                            {new Date(msg.created_at).toLocaleTimeString('vi-VN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed">
                          {msg.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSendCircleMessage} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={circleDraftMsg}
                    onChange={(e) => setCircleDraftMsg(e.target.value)}
                    placeholder="Gửi vài dòng chào cộng đồng này..."
                    className="flex-1 min-h-[42px] rounded-full bg-[#F4F4F4] dark:bg-[#161616] px-4 py-2 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!circleDraftMsg.trim()}
                    aria-label="Gửi tin nhắn vào cộng đồng"
                    className="w-10 h-10 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] flex items-center justify-center disabled:opacity-30 shrink-0 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Circles Grid (AI-Created Communities + Preset Quiet Circles) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleCustomCommunities.map((comm) => {
              const active = activeCustomCommunityId === comm.id;
              return (
                <div
                  key={comm.id}
                  onClick={() => {
                    const nextActive = active ? null : comm.id;
                    setActiveCustomCommunityId(nextActive);
                    setSelectedCircleTag(nextActive ? comm.tag : null);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const nextActive = active ? null : comm.id;
                      setActiveCustomCommunityId(nextActive);
                      setSelectedCircleTag(nextActive ? comm.tag : null);
                    }
                  }}
                  className={`text-left rounded-3xl p-5 space-y-3 transition-colors cursor-pointer relative ${
                    active
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#F7F7F7] hover:bg-[#EFEFEF] dark:bg-[#161616] dark:hover:bg-[#1F1F1F] text-[#111111] dark:text-[#F5F5F5]'
                  }`}
                >
                  <div className="overflow-hidden rounded-2xl">
                    <MinimalArt variant={comm.art_variant} />
                  </div>
                  <div
                    className={`text-[11px] font-medium ${
                      active
                        ? 'text-neutral-300 dark:text-neutral-600'
                        : 'text-neutral-400 dark:text-neutral-500'
                    }`}
                  >
                    {comm.category_label} · {comm.ai_model_used}
                  </div>
                  <div className="font-display text-base font-semibold">
                    {comm.title}
                  </div>
                  <p
                    className={`text-xs leading-relaxed ${
                      active
                        ? 'text-neutral-300 dark:text-neutral-600'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {comm.note}
                  </p>
                </div>
              );
            })}

            {visibleDefaultCircles.map((circle, idx) => {
              const active =
                !activeCustomCommunityId && selectedCircleTag === circle.tag;
              const art = CIRCLE_ARTS[idx % CIRCLE_ARTS.length];
              return (
                <button
                  key={circle.tag}
                  type="button"
                  onClick={() => {
                    setActiveCustomCommunityId(null);
                    setSelectedCircleTag(active ? null : circle.tag);
                  }}
                  className={`text-left rounded-3xl p-5 space-y-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#F7F7F7] hover:bg-[#EFEFEF] dark:bg-[#161616] dark:hover:bg-[#1F1F1F] text-[#111111] dark:text-[#F5F5F5]'
                  }`}
                >
                  <div className="overflow-hidden rounded-2xl">
                    <MinimalArt variant={art} />
                  </div>
                  <div className="font-display text-base font-semibold">
                    {circle.title}
                  </div>
                  <p
                    className={`text-xs leading-relaxed ${
                      active
                        ? 'text-neutral-300 dark:text-neutral-600'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {circle.note}
                  </p>
                </button>
              );
            })}

            {/* Subtle Create Card at the end of grid */}
            <button
              type="button"
              onClick={handleOpenCreator}
              className="text-left rounded-3xl border border-dashed border-black/15 dark:border-white/15 hover:border-black/35 dark:hover:border-white/35 bg-transparent p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer min-h-[220px]"
            >
              <div className="w-10 h-10 rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5]">
                <Plus className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <div className="font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  Tạo cộng đồng mới với AI
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Nhắn với Groq (groq.com), OpenAI hoặc Anthropic để dựng góc cộng đồng theo danh mục riêng.
                </p>
              </div>
            </button>
          </div>

          {/* Members Masonry */}
          {filteredMembers.length === 0 ? (
            <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-8 max-w-lg space-y-4">
              <div className="font-display text-xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                {cm.emptyMembersTitle}
              </div>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                {cm.emptyMembersDesc}
              </p>
            </div>
          ) : (
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-5">
              {filteredMembers.map((member) => (
                <div
                  key={member.id}
                  className="break-inside-avoid mb-5 rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] p-6 space-y-3.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      {member.display_name}
                    </h3>
                    <span className="text-xs text-neutral-400 dark:text-neutral-500 tabular-nums">
                      {member.completed_connections} {cm.sessionsUnit}
                    </span>
                  </div>

                  <div className="text-xs text-neutral-400 dark:text-neutral-500">
                    @{member.handle}
                  </div>

                  <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {member.bio || cm.bioFallback}
                  </p>

                  {member.comfort_tags.length > 0 && (
                    <div className="text-xs text-neutral-400 dark:text-neutral-500">
                      {member.comfort_tags
                        .map((tg) => translateComfortTag(tg, language))
                        .join(' · ')}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={startingId === member.id}
                    onClick={async () => {
                      setStartingId(member.id);
                      try {
                        await onStartChatWithMember(
                          member.id,
                          cm.connectReason
                        );
                      } finally {
                        setStartingId(null);
                      }
                    }}
                    className="mt-1 min-h-[42px] px-4 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span>
                      {startingId === member.id ? cm.opening : cm.chat1on1}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeScenario ? (
        /* Active Gentle Role-play Practice Canvas */
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveScenarioId(null)}
              aria-label={cm.backToScenariosAria}
              className="w-10 h-10 rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="text-xs text-neutral-400 dark:text-neutral-500">
                {cm.gentleRoleplayLabel}
              </div>
              <h2 className="font-display text-xl font-semibold text-[#111111] dark:text-[#F5F5F5]">
                {activeScenario.title}
              </h2>
            </div>
          </div>

          <div className="space-y-4">
            {rpMessages.map((m) => (
              <div
                key={m.id}
                className={`flex ${
                  m.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-3xl px-5 py-3.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                      : 'bg-[#F6F6F6] text-[#111111] dark:bg-[#161616] dark:text-[#F5F5F5]'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {rpLoading && (
              <div className="flex justify-start">
                <div className="rounded-3xl bg-[#F6F6F6] dark:bg-[#161616] px-5 py-3.5 text-sm text-neutral-400 dark:text-neutral-500">
                  {cm.respondingStatus}
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSendRoleplay} className="flex items-center gap-2 pt-2">
            <input
              type="text"
              value={rpDraft}
              onChange={(e) => setRpDraft(e.target.value)}
              placeholder={cm.draftPlaceholder}
              className="flex-1 min-h-[48px] rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] px-5 py-3 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#ECECEC] dark:focus:bg-[#242424]"
            />
            <button
              type="submit"
              disabled={rpLoading || !rpDraft.trim()}
              aria-label={cm.sendAria}
              className="w-12 h-12 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] flex items-center justify-center disabled:opacity-30 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        /* Role-play Scenarios Masonry Grid */
        <div className="space-y-6">
          <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-xl">
            {cm.roleplayIntro}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {cm.scenarios.map((sc, idx) => (
              <div
                key={sc.id}
                onClick={() => handleOpenScenario(sc)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleOpenScenario(sc)}
                className="rounded-3xl bg-[#F7F7F7] hover:bg-[#EFEFEF] dark:bg-[#161616] dark:hover:bg-[#1F1F1F] p-6 space-y-4 transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="overflow-hidden rounded-2xl">
                    <MinimalArt variant={((idx + 1) % 4) as 0 | 1 | 2 | 3} />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    {sc.title}
                  </h3>
                  <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    {sc.subtitle}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] pt-2">
                  <span>{cm.startPracticeBtn}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI COMMUNITY CREATOR MODAL */}
      {creatorOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Chat với AI để tạo cộng đồng theo danh mục"
        >
          <div className="w-full sm:max-w-3xl h-[92dvh] sm:h-[85vh] bg-white dark:bg-[#0B0B0B] sm:rounded-3xl rounded-t-3xl border border-black/10 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-black/5 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 font-display text-base font-semibold text-[#111111] dark:text-[#F5F5F5]">
                  <Sparkles className="w-4 h-4" />
                  <span>Tạo cộng đồng theo danh mục với AI</span>
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Chat tự nhiên để AI phác thảo tên, mô tả và nguyên tắc cho cộng đồng mới
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreatorOpen(false)}
                aria-label="Đóng cửa sổ tạo cộng đồng"
                className="w-9 h-9 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1C1C1C] dark:hover:bg-[#262626] flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Category & Multi-Provider Selector Bar */}
            <div className="px-5 py-3 border-b border-black/5 dark:border-white/10 bg-[#FAFAFA] dark:bg-[#111111] space-y-2.5 shrink-0">
              <div
                className={`grid grid-cols-1 gap-2.5 ${
                  availableSubModels.length > 0 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                }`}
              >
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    Danh mục cộng đồng
                  </span>
                  <select
                    value={creatorCategory}
                    onChange={(e) =>
                      setCreatorCategory(e.target.value as CommunityCategoryId | 'auto')
                    }
                    className="w-full h-9 rounded-xl bg-white dark:bg-[#1C1C1C] border border-black/10 dark:border-white/10 px-3 text-xs text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  >
                    <option value="auto">Tự động nhận diện theo ý bạn</option>
                    {COMMUNITY_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    Nhà cung cấp AI
                  </span>
                  <select
                    value={creatorModel}
                    onChange={(e) =>
                      handleSelectCreatorProvider(e.target.value as CommunityAiModelId)
                    }
                    className="w-full h-9 rounded-xl bg-white dark:bg-[#1C1C1C] border border-black/10 dark:border-white/10 px-3 text-xs text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                  >
                    {COMMUNITY_AI_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </label>

                {availableSubModels.length > 0 && (
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {creatorModel === 'groq' ? 'Model Groq hỗ trợ' : 'Phiên bản model'}
                    </span>
                    <select
                      value={creatorSubModel}
                      onChange={(e) => setCreatorSubModel(e.target.value)}
                      className="w-full h-9 rounded-xl bg-white dark:bg-[#1C1C1C] border border-black/10 dark:border-white/10 px-3 text-xs text-[#111111] dark:text-[#F5F5F5] focus:outline-none"
                    >
                      {availableSubModels.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.label} — {sub.description}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            </div>

            {/* Chat & Draft Preview Area */}
            <div className="flex-1 overflow-y-auto calm-scroll px-5 py-5 space-y-4">
              {creatorMessages.map((msg) => (
                <div key={msg.id} className="space-y-2">
                  <div
                    className={`flex ${
                      msg.role === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-3xl px-4 py-3 text-sm leading-relaxed space-y-1.5 ${
                        msg.role === 'user'
                          ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111]'
                          : 'bg-[#F4F4F4] text-[#111111] dark:bg-[#181818] dark:text-[#F5F5F5]'
                      }`}
                    >
                      {msg.role === 'assistant' && msg.modelLabel && (
                        <div className="text-[11px] text-neutral-400 dark:text-neutral-500 font-medium">
                          {msg.modelLabel}
                        </div>
                      )}
                      {msg.role === 'assistant' && msg.thinking && (
                        <details className="rounded-2xl bg-black/[0.04] dark:bg-white/[0.05] px-3 py-2 text-xs text-neutral-500 dark:text-neutral-400">
                          <summary className="cursor-pointer select-none font-medium">
                            Quá trình suy luận của AI
                          </summary>
                          <p className="mt-1.5 whitespace-pre-line leading-relaxed">
                            {msg.thinking}
                          </p>
                        </details>
                      )}
                      <p className="whitespace-pre-line">{msg.content}</p>
                    </div>
                  </div>

                  {msg.role === 'assistant' &&
                    msg.followUps &&
                    msg.followUps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pl-1">
                        {msg.followUps.map((fup, idx) => (
                          <button
                            key={idx}
                            type="button"
                            disabled={creatorLoading}
                            onClick={() => handleSendCreatorMessage(fup)}
                            className="px-3 py-1.5 rounded-full bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#1B1B1B] dark:hover:bg-[#252525] text-xs text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer disabled:opacity-40"
                          >
                            {fup}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              ))}

              {/* Quick Starter Prompts on first open */}
              {creatorMessages.length <= 1 && !creatorLoading && (
                <div className="space-y-2 pt-1">
                  <div className="text-xs text-neutral-400 dark:text-neutral-500">
                    Gợi ý bắt đầu nhanh:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {CREATOR_STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => handleSendCreatorMessage(prompt)}
                        className="text-left px-3.5 py-2 rounded-2xl bg-[#F4F4F4] hover:bg-[#EAEAEA] dark:bg-[#181818] dark:hover:bg-[#242424] text-xs text-[#111111] dark:text-[#F5F5F5] transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Live Community Draft Card Preview */}
              {activeDraft && (
                <div className="rounded-3xl bg-[#F7F7F7] dark:bg-[#161616] border border-black/10 dark:border-white/10 p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      Bản phác thảo cộng đồng · {activeDraft.category_label} · {activeDraft.tag}
                    </div>
                    <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
                      {lastModelUsedLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-4 items-center">
                    <div className="overflow-hidden rounded-2xl">
                      <MinimalArt variant={activeDraft.art_variant} />
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-display text-lg font-semibold text-[#111111] dark:text-[#F5F5F5]">
                        {activeDraft.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                        {activeDraft.note}
                      </p>
                      <div className="space-y-1 pt-1">
                        {activeDraft.rules.map((r, i) => (
                          <div
                            key={i}
                            className="text-xs text-neutral-500 dark:text-neutral-400"
                          >
                            • {r}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate max-w-md">
                      Lời mở đầu: “{activeDraft.starter_prompt}”
                    </div>
                    <button
                      type="button"
                      onClick={handleConfirmCreateCommunity}
                      className="min-h-[40px] px-5 py-2 rounded-full bg-[#111111] hover:bg-neutral-800 dark:bg-[#F5F5F5] dark:hover:bg-neutral-200 text-white dark:text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Tạo cộng đồng này</span>
                    </button>
                  </div>
                </div>
              )}

              {creatorLoading && (
                <div className="flex justify-start">
                  <div className="rounded-3xl bg-[#F4F4F4] dark:bg-[#181818] px-4 py-3 text-xs text-neutral-500 dark:text-neutral-400">
                    Đang tạo phản hồi và bản phác thảo cộng đồng...
                  </div>
                </div>
              )}

              {creatorError && (
                <div className="rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 px-4 py-3 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{creatorError}</span>
                </div>
              )}

              <div ref={creatorEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendCreatorMessage(creatorDraftInput);
              }}
              className="px-5 py-4 border-t border-black/5 dark:border-white/10 flex items-center gap-2.5 shrink-0 bg-white dark:bg-[#0B0B0B]"
            >
              <input
                type="text"
                value={creatorDraftInput}
                onChange={(e) => setCreatorDraftInput(e.target.value)}
                placeholder="Mô tả cộng đồng bạn muốn tạo hoặc yêu cầu chỉnh sửa..."
                className="flex-1 min-h-[46px] rounded-full bg-[#F4F4F4] dark:bg-[#1C1C1C] px-5 py-2.5 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:bg-[#ECECEC] dark:focus:bg-[#242424]"
              />
              <button
                type="submit"
                disabled={creatorLoading || !creatorDraftInput.trim()}
                aria-label="Gửi yêu cầu tạo cộng đồng tới AI"
                className="w-11 h-11 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] flex items-center justify-center disabled:opacity-30 shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
