import {
  extractJsonAndProse,
  extractThinkAndRest,
  runGroqChatCompletion,
} from './groqClient.ts';
import {
  DEFAULT_GROQ_MODEL_ID,
  type AndrennaModeId,
  type AssistantResponsePayload,
  type GreetingDraft,
  type GreetingRequestBody,
  type InferredIntentPayload,
  type IntentCardItem,
  type IntentCardSection,
  type IntentDomainCategory,
  type LifeNeedSuggestion,
  type SpaceSuggestion,
} from '../src/types/andrenna.ts';

export interface HistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantRequestBody {
  message?: string;
  history?: HistoryMessage[];
  profile?: {
    display_name?: string;
    comfort_tags?: string[];
  };
  forceMatch?: boolean;
  stream?: boolean;
  mode?: AndrennaModeId | string;
  model?: string;
  reasoningEnabled?: boolean;
  user?: string;
}

export type AssistantStreamEvent =
  | { type: 'thinking'; thinking: string }
  | { type: 'partial'; reply: string }
  | { type: 'done'; payload: AssistantResponsePayload };

interface RawCardInput {
  id?: string;
  title?: string;
  name?: string;
  display_name?: string;
  subtitle?: string;
  handle?: string;
  description?: string;
  scenario?: string;
  summary?: string;
  reason?: string;
  fit_reason?: string;
  match_reason?: string;
  tags?: string[];
  suggested_tags?: string[];
  comfort_tags?: string[];
  score?: number;
  match_score?: number;
  partner_id?: string;
  partner_name?: string;
  partner_handle?: string;
  connectable?: boolean;
  action_label?: string;
}

interface RawIntentSectionInput {
  id?: string;
  section_title?: string;
  title?: string;
  section_type?: string;
  type?: string;
  cards?: RawCardInput[];
}

interface RawAssistantJson {
  reply?: string;
  thinking?: string | null;
  follow_ups?: string[];
  hasIntent?: boolean;
  intent?: Partial<InferredIntentPayload> | null;
  life_suggestions?: Array<Partial<LifeNeedSuggestion>>;
  space_suggestions?: Array<Partial<SpaceSuggestion>>;
  intent_sections?: RawIntentSectionInput[];
}

const VALID_CATEGORIES = new Set<IntentDomainCategory>([
  'confide',
  'cowork',
  'hangout',
  'aesthetic',
  'roleplay',
  'support',
  'collab',
  'general',
]);

const VALID_ACTIONS = new Set<SpaceSuggestion['action']>([
  'small-group',
  'slow-letter',
  'short-signal',
  'saved-space',
  'intents',
  'roleplay',
]);

const VALID_MODES = new Set<AndrennaModeId>([
  'companion',
  'deep_reasoning',
  'intent_iseo',
]);

function resolveRequestedMode(body: AssistantRequestBody): AndrennaModeId {
  const candidate = (body.mode || '').trim() as AndrennaModeId;
  if (candidate && VALID_MODES.has(candidate)) {
    return candidate;
  }
  const legacyModel = (body.model || '').trim() as AndrennaModeId;
  if (legacyModel && VALID_MODES.has(legacyModel)) {
    return legacyModel;
  }
  return 'companion';
}

function resolveRequestedGroqModel(body: AssistantRequestBody): string {
  const raw = (body.model || '').trim();
  if (!raw || VALID_MODES.has(raw as AndrennaModeId)) {
    return DEFAULT_GROQ_MODEL_ID;
  }
  return raw;
}

export function readPublicAppConfig() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    '';
  const clerkPublishableKey =
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
    process.env.VITE_CLERK_PUBLISHABLE_KEY ||
    process.env.CLERK_PUBLISHABLE_KEY ||
    '';
  const cometChatAppId =
    process.env.NEXT_PUBLIC_COMETCHAT_APP_ID ||
    process.env.VITE_COMETCHAT_APP_ID ||
    process.env.COMETCHAT_APP_ID ||
    '';
  const cometChatRegion =
    process.env.NEXT_PUBLIC_COMETCHAT_REGION ||
    process.env.VITE_COMETCHAT_REGION ||
    process.env.COMETCHAT_REGION ||
    'us';
  const cometChatAuthKey =
    process.env.NEXT_PUBLIC_COMETCHAT_AUTH_KEY ||
    process.env.VITE_COMETCHAT_AUTH_KEY ||
    process.env.COMETCHAT_AUTH_KEY ||
    '';

  return {
    supabaseUrl: supabaseUrl !== 'MY_SUPABASE_URL' ? supabaseUrl : '',
    supabasePublishableKey:
      supabasePublishableKey !== 'MY_SUPABASE_PUBLISHABLE_KEY' &&
      supabasePublishableKey !== 'MY_SUPABASE_ANON_KEY'
        ? supabasePublishableKey
        : '',
    clerkPublishableKey:
      clerkPublishableKey !== 'MY_CLERK_PUBLISHABLE_KEY' ? clerkPublishableKey : '',
    cometChatAppId:
      cometChatAppId !== 'MY_COMETCHAT_APP_ID' ? cometChatAppId : '',
    cometChatRegion: cometChatRegion || 'us',
    cometChatAuthKey:
      cometChatAuthKey !== 'MY_COMETCHAT_AUTH_KEY' ? cometChatAuthKey : '',
  };
}

function getModeInstruction(mode: AndrennaModeId): string {
  switch (mode) {
    case 'deep_reasoning':
      return 'CHẾ ĐỘ SUY LUẬN SÂU: Phân tích đa chiều tâm lý, hoàn cảnh, ranh giới giao tiếp và ý định ẩn sau câu nói của người dùng trước khi phản hồi.';
    case 'intent_iseo':
      return `CHẾ ĐỘ INTENT & ISEO: Tập trung tìm kiếm theo ý định (Intent Search Engine) và đề xuất tối ưu hồ sơ ISEO cho cá nhân / nhà sáng tạo / thương hiệu.
Nếu phù hợp, điền mảng "intent_sections" gồm 1-2 nhóm thẻ (ví dụ: section_type: "intent_search" hoặc "iseo_optimization", section_title: "Kết quả từ Intent Search Engine" hoặc "Gợi ý tối ưu ISEO") với các thẻ chứa title, subtitle, description, reason, tags, score (0-100), connectable.`;
    case 'companion':
    default:
      return 'CHẾ ĐỘ ĐỒNG HÀNH: Lắng nghe dịu nhẹ, thấu cảm, tôn trọng sự riêng tư và gợi ý kết nối đời sống tự nhiên.';
  }
}

function normalizeCardSections(
  rawSections?: RawIntentSectionInput[]
): IntentCardSection[] {
  if (!Array.isArray(rawSections)) return [];

  return rawSections
    .map((sec, sIdx): IntentCardSection | null => {
      const title = (sec.section_title || sec.title || '').trim();
      const sectionType = (sec.section_type || sec.type || 'general').trim();
      const rawCards = Array.isArray(sec.cards) ? sec.cards : [];

      const cards: IntentCardItem[] = rawCards
        .map((c, cIdx): IntentCardItem | null => {
          const cardTitle = (c.title || c.display_name || c.name || '').trim();
          const cardDesc = (c.description || c.scenario || c.summary || '').trim();
          if (!cardTitle && !cardDesc) return null;

          const tags = Array.isArray(c.tags)
            ? c.tags
            : Array.isArray(c.suggested_tags)
              ? c.suggested_tags
              : Array.isArray(c.comfort_tags)
                ? c.comfort_tags
                : [];

          return {
            id: c.id || `groq-card-${sIdx}-${cIdx}`,
            title: cardTitle || 'Gợi ý kết nối',
            subtitle:
              (c.subtitle || (c.handle ? `@${c.handle}` : '') || '').trim() ||
              undefined,
            description: cardDesc,
            reason:
              (c.reason || c.fit_reason || c.match_reason || '').trim() || undefined,
            tags: tags
              .filter((t): t is string => typeof t === 'string' && Boolean(t.trim()))
              .slice(0, 4),
            score:
              typeof c.score === 'number'
                ? c.score
                : typeof c.match_score === 'number'
                  ? c.match_score
                  : undefined,
            partner_id: c.partner_id,
            partner_name: c.partner_name || c.display_name || c.name,
            partner_handle: c.partner_handle || c.handle,
            connectable:
              c.connectable ??
              (sectionType === 'matching_people' ||
                sectionType === 'life_needs' ||
                sectionType === 'intent_search' ||
                Boolean(c.partner_id || c.partner_name)),
            action_label: c.action_label,
          };
        })
        .filter((c): c is IntentCardItem => c !== null);

      if (cards.length === 0) return null;

      return {
        id: sec.id || `groq-sec-${sIdx}`,
        section_title: title || 'Gợi ý từ Andrenna',
        section_type: sectionType,
        cards,
      };
    })
    .filter((s): s is IntentCardSection => s !== null);
}

function normalizeAssistantOutput(
  parsed: RawAssistantJson | null,
  proseReply: string,
  effectiveMessage: string,
  profileTags: string[],
  forceMatch: boolean,
  options: {
    extractedThinking: string;
    wantsThinking: boolean;
    modelUsed: string;
    modeUsed: AndrennaModeId;
  }
): AssistantResponsePayload {
  const cardSections = normalizeCardSections(parsed?.intent_sections);

  const rawReplySource = (parsed?.reply || proseReply || '').trim();
  const replySplit = extractThinkAndRest(rawReplySource);
  const cleanReply = replySplit.rest.trim();

  if (!cleanReply) {
    throw new Error('Model Groq chưa trả về nội dung câu trả lời hợp lệ.');
  }

  const vietnameseThinking = [
    typeof parsed?.thinking === 'string' ? parsed.thinking.trim() : '',
    replySplit.thinking.trim(),
  ]
    .filter(Boolean)
    .join('\n\n')
    .trim();

  const combinedThinking =
    vietnameseThinking || (options.wantsThinking ? options.extractedThinking.trim() : '');

  const rawCategory = parsed?.intent?.category as IntentDomainCategory | undefined;
  const resolvedCategory: IntentDomainCategory =
    rawCategory && VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'general';

  const isCollab = Boolean(
    parsed?.intent?.is_collab ??
      (resolvedCategory === 'collab' || resolvedCategory === 'cowork')
  );

  const hasIntent = Boolean(
    parsed?.hasIntent ||
      forceMatch ||
      cardSections.length > 0 ||
      options.modeUsed === 'intent_iseo' ||
      (Array.isArray(parsed?.life_suggestions) && parsed!.life_suggestions.length > 0)
  );

  const paceValue: 'gentle' | 'slow' | 'open' =
    parsed?.intent?.pace === 'slow' || parsed?.intent?.pace === 'open'
      ? parsed.intent.pace
      : 'gentle';

  const intentPayload: InferredIntentPayload | null =
    hasIntent && parsed?.intent
      ? {
          inferred_topic:
            (parsed.intent.inferred_topic || '').trim() ||
            effectiveMessage.slice(0, 60) ||
            'Kết nối nhẹ nhàng',
          pace: paceValue,
          category: resolvedCategory,
          is_collab: isCollab,
          seeking: Array.isArray(parsed.intent.seeking)
            ? parsed.intent.seeking
                .filter((s): s is string => typeof s === 'string' && Boolean(s.trim()))
                .slice(0, 4)
            : [],
          offering: Array.isArray(parsed.intent.offering)
            ? parsed.intent.offering
                .filter((s): s is string => typeof s === 'string' && Boolean(s.trim()))
                .slice(0, 4)
            : [],
          comfort_tags:
            Array.isArray(parsed.intent.comfort_tags) &&
            parsed.intent.comfort_tags.length > 0
              ? parsed.intent.comfort_tags.slice(0, 4)
              : profileTags.slice(0, 4),
          implicit_need: (parsed.intent.implicit_need || '').trim(),
          icebreaker: (parsed.intent.icebreaker || '').trim(),
        }
      : hasIntent
        ? {
            inferred_topic: effectiveMessage.slice(0, 60) || 'Kết nối nhẹ nhàng',
            pace: 'gentle',
            category: resolvedCategory,
            is_collab: isCollab,
            seeking: [],
            offering: [],
            comfort_tags: profileTags.slice(0, 4),
            implicit_need: '',
            icebreaker: '',
          }
        : null;

  const lifeSuggestions: LifeNeedSuggestion[] = Array.isArray(parsed?.life_suggestions)
    ? parsed!.life_suggestions
        .slice(0, 3)
        .map((s, idx): LifeNeedSuggestion | null => {
          const title = (s.title || '').trim();
          const scenario = (s.scenario || '').trim();
          const fitReason = (s.fit_reason || '').trim();
          if (!title || !scenario) return null;
          const cat =
            s.category && VALID_CATEGORIES.has(s.category as IntentDomainCategory)
              ? (s.category as IntentDomainCategory)
              : resolvedCategory;
          return {
            id: s.id || `life-${idx + 1}`,
            category: cat,
            title,
            scenario,
            fit_reason: fitReason || scenario,
            suggested_tags: Array.isArray(s.suggested_tags)
              ? s.suggested_tags
                  .filter((t): t is string => typeof t === 'string' && Boolean(t.trim()))
                  .slice(0, 3)
              : profileTags.slice(0, 3),
          };
        })
        .filter((item): item is LifeNeedSuggestion => item !== null)
    : [];

  const spaceSuggestions: SpaceSuggestion[] = Array.isArray(parsed?.space_suggestions)
    ? parsed!.space_suggestions
        .slice(0, 3)
        .map((sp, idx): SpaceSuggestion | null => {
          const title = (sp.title || '').trim();
          const subtitle = (sp.subtitle || '').trim();
          const ctaLabel = (sp.cta_label || '').trim();
          if (!title || !ctaLabel) return null;
          const action: SpaceSuggestion['action'] =
            sp.action && VALID_ACTIONS.has(sp.action) ? sp.action : 'small-group';
          return {
            id: sp.id || `space-${idx + 1}`,
            action,
            title,
            subtitle,
            cta_label: ctaLabel,
          };
        })
        .filter((item): item is SpaceSuggestion => item !== null)
    : [];

  const followUps = Array.isArray(parsed?.follow_ups)
    ? Array.from(
        new Set(
          parsed!.follow_ups
            .map((item) => (typeof item === 'string' ? item.trim() : ''))
            .filter((item) => item.length >= 4 && item.length <= 120)
        )
      ).slice(0, 3)
    : [];

  return {
    reply: cleanReply,
    thinking: combinedThinking || null,
    follow_ups: followUps,
    model_used: options.modelUsed,
    mode_used: options.modeUsed,
    hasIntent,
    intent: intentPayload,
    life_suggestions: lifeSuggestions,
    space_suggestions: spaceSuggestions,
    card_sections: cardSections.length > 0 ? cardSections : undefined,
  };
}

export async function generateAssistantReply(
  body: AssistantRequestBody
): Promise<AssistantResponsePayload> {
  const message = (body.message || '').trim();
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
  const profileTags = Array.isArray(body.profile?.comfort_tags)
    ? body.profile!.comfort_tags
    : [];
  const displayName = body.profile?.display_name || 'bạn';
  const forceMatch = Boolean(body.forceMatch);
  const requestedMode = resolveRequestedMode(body);
  const requestedModel = resolveRequestedGroqModel(body);
  const wantsThinking =
    Boolean(body.reasoningEnabled) || requestedMode === 'deep_reasoning';

  const effectiveMessage =
    message ||
    (forceMatch
      ? 'Giúp mình tìm một kết nối 1-1 nhẹ nhàng, cùng tần số dựa trên nhãn thoải mái của mình.'
      : 'Xin chào');

  const systemInstruction = `Bạn là AI Assistant của ANDRENNA — mạng xã hội tối giản, ưu tiên giao tiếp bằng chữ, không newsfeed.
Luôn trả lời bằng tiếng Việt tự nhiên, dịu nhẹ, tôn trọng, dài 2–4 câu.
${getModeInstruction(requestedMode)}
Thông tin thành viên: tên "${displayName}", nhãn thoải mái: [${profileTags.join(', ') || 'Ưu tiên nhắn tin'}].
${forceMatch ? 'Người dùng đang yêu cầu tìm kiếm kết nối & ý định phù hợp ngay lúc này (hasIntent = true).' : ''}

QUAN TRỌNG — CHỈ TRẢ VỀ MỘT JSON OBJECT HỢP LỆ THEO CẤU TRÚC:
{
  "reply": "Câu trả lời tiếng Việt tự nhiên, thấu cảm (2–4 câu)",
  "thinking": ${wantsThinking ? '"Phân tích ngắn gọn 2–4 câu tiếng Việt về tâm lý, hoàn cảnh và ý định của thành viên"' : 'null'},
  "hasIntent": true,
  "intent": {
    "inferred_topic": "Chủ đề ngắn gọn (4-10 từ)",
    "pace": "gentle | slow | open",
    "category": "confide | cowork | hangout | aesthetic | roleplay | support | collab | general",
    "is_collab": false,
    "seeking": ["Điều đang tìm 1", "Điều đang tìm 2"],
    "offering": ["Điều sẵn sàng chia sẻ 1"],
    "comfort_tags": ["Ưu tiên nhắn tin"],
    "implicit_need": "Nhu cầu ẩn sâu 1 câu",
    "icebreaker": "Câu mở lời gợi ý tự nhiên"
  },
  "life_suggestions": [
    {
      "id": "life-1",
      "category": "confide | cowork | hangout | aesthetic | roleplay | support | collab | general",
      "title": "Tên gợi ý kết nối cá nhân",
      "scenario": "Mô tả tình huống kết nối 1-2 câu",
      "fit_reason": "Lý do hợp nhau ngắn gọn",
      "suggested_tags": ["Ưu tiên nhắn tin", "Nhịp độ chậm"]
    }
  ],
  "space_suggestions": [
    {
      "id": "space-1",
      "action": "small-group | slow-letter | short-signal | saved-space | intents | roleplay",
      "title": "Tên không gian gợi ý",
      "subtitle": "Mô tả ngắn 1 câu",
      "cta_label": "Nhãn nút hành động ngắn"
    }
  ],
  "intent_sections": [
    {
      "id": "sec-1",
      "section_title": "Kết quả từ Intent Search Engine hoặc Gợi ý tối ưu ISEO",
      "section_type": "intent_search | iseo_optimization",
      "cards": [
        {
          "id": "card-1",
          "title": "Tên gợi ý ngắn gọn",
          "subtitle": "Phụ đề ngắn",
          "description": "Mô tả 1-2 câu rõ ý định hoặc tối ưu hồ sơ",
          "reason": "Lý do phù hợp",
          "tags": ["Nhãn 1", "Nhãn 2"],
          "score": 92,
          "connectable": true,
          "action_label": "Kết nối 1-1"
        }
      ]
    }
  ],
  "follow_ups": ["Gợi ý tiếp nối ngắn 1", "Gợi ý tiếp nối ngắn 2", "Gợi ý tiếp nối ngắn 3"]
}
Lưu ý: Chỉ điền "life_suggestions" (2 thẻ), "space_suggestions" (2-3 thẻ) và "intent_sections" (1-2 nhóm thẻ khi liên quan đến tìm kiếm ý định hoặc tối ưu ISEO) khi hasIntent = true. Không bịa thông tin cá nhân ngoài ngữ cảnh.`;

  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemInstruction },
    ...history.map((h) => ({
      role: (h.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
      content: h.content,
    })),
    { role: 'user', content: effectiveMessage },
  ];

  const groqResult = await runGroqChatCompletion({
    requestedModel,
    messages,
    jsonMode: true,
    temperature: requestedMode === 'deep_reasoning' ? 0.55 : 0.7,
    maxTokens: 2400,
    reasoningEffort: wantsThinking ? 'medium' : 'low',
  });

  const { parsed, thinking: jsonTagThinking, proseWithoutJson } =
    extractJsonAndProse<RawAssistantJson>(groqResult.content);

  const fallbackThinking = jsonTagThinking || groqResult.reasoning;

  return normalizeAssistantOutput(
    parsed,
    proseWithoutJson,
    effectiveMessage,
    profileTags,
    forceMatch,
    {
      extractedThinking: fallbackThinking,
      wantsThinking,
      modelUsed: groqResult.modelUsed,
      modeUsed: requestedMode,
    }
  );
}

export async function* streamAssistantReply(
  body: AssistantRequestBody
): AsyncGenerator<AssistantStreamEvent> {
  const result = await generateAssistantReply(body);
  if (result.thinking) {
    yield { type: 'thinking', thinking: result.thinking };
  }
  yield { type: 'partial', reply: result.reply };
  yield { type: 'done', payload: result };
}

export async function generateGreetingDrafts(
  body: GreetingRequestBody
): Promise<GreetingDraft[]> {
  const targetName = body.target?.displayName || 'bạn';
  const topic = body.target?.topic || 'trò chuyện nhẹ nhàng';
  const category = body.target?.category || 'general';
  const conditions = [
    ...(body.selectedConditions || []),
    ...(body.conditionsText?.trim() ? [body.conditionsText.trim()] : []),
  ];

  const prompt = `Hãy viết 3 lời chào mở đầu bằng tiếng Việt thật tự nhiên, tôn trọng, hoàn toàn không sượng để người dùng "${body.userProfile?.display_name || 'Mình'}" gửi cho "${targetName}" trên mạng xã hội ANDRENNA.
Chủ đề/ý định kết nối: "${topic}" (nhóm: ${category}).
Lý do hợp nhau: "${body.target?.summaryReason || ''}".
Yêu cầu/điều kiện người dùng vừa chọn ở Bước A: ${conditions.length > 0 ? conditions.join('; ') : 'Không có điều kiện thêm'}.

Trả về duy nhất JSON object có dạng {"drafts": [{"tone_key": "gentle", "tone_label": "...", "text": "Nội dung lời chào tiếng Việt"}]} gồm đúng 3 phần tử theo 3 sắc thái:
1. tone_key: "gentle", tone_label: "Nhẹ nhàng / ít nói"
2. tone_key: "direct_collab", tone_label: "${category === 'collab' || category === 'cowork' ? 'Thẳng vào ý định / collab' : 'Thẳng vào ý định'}"
3. tone_key: "everyday", tone_label: "Thân thiện đời thường"
Mỗi phần tử đều phải có trường "text" dài 2-3 câu ngắn, tự nhiên bằng tiếng Việt, lồng ghép khéo léo yêu cầu từ Bước A nếu có.`;

  const groqResult = await runGroqChatCompletion({
    requestedModel: body.groqModel || DEFAULT_GROQ_MODEL_ID,
    messages: [
      {
        role: 'system',
        content:
          'Bạn là trợ lý giao tiếp tinh tế của ANDRENNA. Chỉ trả về JSON object hợp lệ có trường "drafts" với mỗi phần tử chứa "tone_key", "tone_label", "text".',
      },
      { role: 'user', content: prompt },
    ],
    jsonMode: true,
    temperature: 0.7,
    maxTokens: 1800,
    reasoningEffort: 'low',
  });

  type RawDraftItem = {
    tone_key?: string;
    tone_label?: string;
    text?: string;
    content?: string;
    message?: string;
    greeting?: string;
    draft?: string;
  };
  type RawDrafts = { drafts?: RawDraftItem[] } | RawDraftItem[];

  const { parsed } = extractJsonAndProse<RawDrafts>(groqResult.content);
  const arr = Array.isArray(parsed) ? parsed : parsed?.drafts;

  if (!Array.isArray(arr) || arr.length === 0) {
    throw new Error('Groq chưa trả về danh sách lời chào gợi ý hợp lệ.');
  }

  const normalized = arr
    .slice(0, 3)
    .map((item, idx): GreetingDraft | null => {
      const text = (
        item.text ||
        item.content ||
        item.message ||
        item.greeting ||
        item.draft ||
        ''
      ).trim();
      if (!text) return null;
      const toneKey: GreetingDraft['tone_key'] =
        item.tone_key === 'gentle' ||
        item.tone_key === 'direct_collab' ||
        item.tone_key === 'everyday'
          ? item.tone_key
          : idx === 0
            ? 'gentle'
            : idx === 1
              ? 'direct_collab'
              : 'everyday';
      const toneLabel =
        (item.tone_label || '').trim() ||
        (toneKey === 'gentle'
          ? 'Nhẹ nhàng / ít nói'
          : toneKey === 'direct_collab'
            ? 'Thẳng vào ý định'
            : 'Thân thiện đời thường');
      return {
        id: `greet-groq-${idx + 1}`,
        tone_key: toneKey,
        tone_label: toneLabel,
        text,
      };
    })
    .filter((d): d is GreetingDraft => d !== null);

  if (normalized.length === 0) {
    throw new Error('Groq chưa tạo được nội dung lời chào phù hợp.');
  }

  return normalized;
}

export async function generateHomeTitle(params: {
  displayName?: string;
  comfortTags?: string[];
  hour?: number;
  groqModel?: string;
}): Promise<string> {
  const hour = typeof params.hour === 'number' ? params.hour : new Date().getHours();
  const prompt = `Viết đúng 1 câu tiêu đề chào mừng bằng tiếng Việt thật nhẹ nhàng, bình tĩnh, không phán xét (dài 8 đến 14 từ) để chào "${params.displayName || 'bạn'}" khi mở ANDRENNA AI lúc ${hour} giờ. Nhãn thoải mái: ${(params.comfortTags || []).join(', ') || 'ưu tiên nhắn tin'}. Chỉ trả về 1 câu văn thuần tiếng Việt, không ngoặc kép, không emoji.`;

  const groqResult = await runGroqChatCompletion({
    requestedModel: params.groqModel || DEFAULT_GROQ_MODEL_ID,
    messages: [
      {
        role: 'system',
        content: 'Bạn viết lời chào tối giản bằng tiếng Việt cho ANDRENNA.',
      },
      { role: 'user', content: prompt },
    ],
    jsonMode: false,
    temperature: 0.7,
    maxTokens: 600,
    reasoningEffort: 'low',
  });

  const cleaned = groqResult.content
    .split('\n')[0]
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .trim();

  if (!cleaned) {
    throw new Error('Groq chưa trả về tiêu đề chào mừng.');
  }

  return cleaned;
}
