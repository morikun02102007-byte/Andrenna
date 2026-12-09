import {
  extractJsonAndProse,
  listGroqSupportedModels,
  runGroqChatCompletion,
} from './groqClient.ts';
import {
  COMFORT_TAGS,
  COMMUNITY_CATEGORIES,
  DEFAULT_GROQ_MODEL_ID,
  type CommunityCategoryId,
  type CommunityDraft,
} from '../src/types/andrenna.ts';

export { listGroqSupportedModels };

export interface CommunityAiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface CommunityAiCreateRequest {
  message?: string;
  history?: CommunityAiChatMessage[];
  category?: CommunityCategoryId | 'auto';
  modelName?: string;
  currentDraft?: Partial<CommunityDraft> | null;
  profile?: {
    display_name?: string;
    comfort_tags?: string[];
  };
  user?: string;
}

export interface CommunityAiCreateResponse {
  reply: string;
  thinking?: string | null;
  model_requested: string;
  model_used_label: string;
  ready_to_create: boolean;
  draft: CommunityDraft;
  follow_ups: string[];
}

interface RawCommunityAiJson {
  reply?: string;
  thinking?: string | null;
  ready_to_create?: boolean;
  follow_ups?: string[];
  draft?: {
    title?: string;
    category?: string;
    tag?: string;
    note?: string;
    rules?: string[];
    starter_prompt?: string;
    art_variant?: number;
  };
}

const VALID_CATEGORY_IDS = new Set<string>(COMMUNITY_CATEGORIES.map((c) => c.id));
const VALID_COMFORT_TAGS = new Set<string>(COMFORT_TAGS);

function resolveCategoryMeta(
  requestedCategory?: string,
  previousDraftCategory?: string
) {
  const cleanRequested = (requestedCategory || '').trim();
  if (cleanRequested && cleanRequested !== 'auto' && VALID_CATEGORY_IDS.has(cleanRequested)) {
    return (
      COMMUNITY_CATEGORIES.find((c) => c.id === cleanRequested) ||
      COMMUNITY_CATEGORIES[0]
    );
  }
  const cleanPrev = (previousDraftCategory || '').trim();
  if (cleanPrev && VALID_CATEGORY_IDS.has(cleanPrev)) {
    return (
      COMMUNITY_CATEGORIES.find((c) => c.id === cleanPrev) ||
      COMMUNITY_CATEGORIES[0]
    );
  }
  return COMMUNITY_CATEGORIES[0];
}

function normalizeDraft(
  rawDraft: RawCommunityAiJson['draft'],
  preferredCategory: CommunityCategoryId | 'auto' | undefined,
  previousDraft?: Partial<CommunityDraft> | null
): CommunityDraft {
  const modelCategoryRaw = (rawDraft?.category || '').trim();
  const resolvedCat =
    preferredCategory &&
    preferredCategory !== 'auto' &&
    VALID_CATEGORY_IDS.has(preferredCategory)
      ? COMMUNITY_CATEGORIES.find((c) => c.id === preferredCategory)!
      : VALID_CATEGORY_IDS.has(modelCategoryRaw)
        ? COMMUNITY_CATEGORIES.find((c) => c.id === modelCategoryRaw)!
        : resolveCategoryMeta(preferredCategory, previousDraft?.category);

  const rawTag = (rawDraft?.tag || '').trim();
  const tag = VALID_COMFORT_TAGS.has(rawTag)
    ? rawTag
    : previousDraft?.tag && VALID_COMFORT_TAGS.has(previousDraft.tag)
      ? previousDraft.tag
      : resolvedCat.defaultTag;

  const rawRules = Array.isArray(rawDraft?.rules)
    ? rawDraft.rules.map((r) => (typeof r === 'string' ? r.trim() : '')).filter(Boolean)
    : [];
  const rules =
    rawRules.length > 0
      ? rawRules.slice(0, 3)
      : previousDraft?.rules && previousDraft.rules.length > 0
        ? previousDraft.rules.slice(0, 3)
        : [
            'Ưu tiên giao tiếp bằng chữ, không gọi thoại hay video đột ngột.',
            'Tôn trọng nhịp độ chậm, không hối thúc trả lời ngay.',
            'Lắng nghe nhẹ nhàng, giữ không gian an toàn và không phán xét.',
          ];

  const artRaw = Number(rawDraft?.art_variant);
  const art_variant: 0 | 1 | 2 | 3 =
    artRaw === 0 || artRaw === 1 || artRaw === 2 || artRaw === 3
      ? artRaw
      : resolvedCat.artVariant;

  return {
    title: (rawDraft?.title || previousDraft?.title || resolvedCat.label)
      .trim()
      .slice(0, 80),
    category: resolvedCat.id,
    category_label: resolvedCat.label,
    tag,
    note: (rawDraft?.note || previousDraft?.note || resolvedCat.description)
      .trim()
      .slice(0, 240),
    rules,
    starter_prompt: (
      rawDraft?.starter_prompt ||
      previousDraft?.starter_prompt ||
      'Hôm nay bạn đang muốn chia sẻ điều gì nhẹ nhàng nhất?'
    )
      .trim()
      .slice(0, 220),
    art_variant,
  };
}

function buildCommunitySystemPrompt(req: CommunityAiCreateRequest): {
  systemPrompt: string;
  userPrompt: string;
} {
  const categoryListText = COMMUNITY_CATEGORIES.map(
    (c) => `- "${c.id}" (${c.label}): ${c.description} [tag gợi ý: ${c.defaultTag}]`
  ).join('\n');

  const selectedCatLabel =
    req.category && req.category !== 'auto'
      ? COMMUNITY_CATEGORIES.find((c) => c.id === req.category)?.label || req.category
      : 'Tự nhận diện từ ý muốn của người dùng';

  const currentDraftBlock = req.currentDraft?.title
    ? `Bản nháp cộng đồng hiện tại đang chỉnh sửa:
${JSON.stringify(req.currentDraft)}`
    : 'Chưa có bản nháp trước đó — hãy tạo bản nháp mới hoàn chỉnh từ mô tả của người dùng.';

  const systemPrompt = `Bạn là AI Kiến tạo Cộng đồng của ANDRENNA — mạng xã hội tối giản, ưu tiên giao tiếp bằng chữ, không newsfeed.
Nhiệm vụ của bạn là trò chuyện cùng người dùng bằng tiếng Việt tự nhiên để thiết kế một cộng đồng (vòng tròn nhỏ) đúng theo danh mục họ mong muốn.

Danh mục cộng đồng hợp lệ trên ANDRENNA:
${categoryListText}

Danh mục người dùng đang chọn: ${selectedCatLabel}
Nhãn thoải mái hợp lệ (chọn đúng 1): ${COMFORT_TAGS.join(', ')}

${currentDraftBlock}

YÊU CẦU ĐẦU RA:
Trả về DUY NHẤT một JSON object hợp lệ (không thêm văn bản giải thích bên ngoài JSON) theo cấu trúc chính xác:
{
  "reply": "Phản hồi tiếng Việt tự nhiên, tôn trọng, dài 2-4 câu xác nhận ý tưởng và gợi ý nhẹ.",
  "thinking": "Phân tích ngắn 1-2 câu bằng tiếng Việt về mục tiêu, không khí và ranh giới phù hợp cho cộng đồng này.",
  "ready_to_create": true,
  "draft": {
    "title": "Tên cộng đồng 3-7 từ, tối giản và giàu cảm giác an toàn",
    "category": "quiet | creative | study_work | life_support | identity | night_chill",
    "tag": "Một trong các nhãn thoải mái hợp lệ",
    "note": "Mô tả 1-2 câu tinh tế về tinh thần cộng đồng",
    "rules": ["Nguyên tắc 1", "Nguyên tắc 2", "Nguyên tắc 3"],
    "starter_prompt": "Câu mở lời đầu tiên để thành viên dễ nhắn",
    "art_variant": 0
  },
  "follow_ups": ["Gợi ý tinh chỉnh 1", "Gợi ý tinh chỉnh 2", "Gợi ý tinh chỉnh 3"]
}`;

  const historyLines = (Array.isArray(req.history) ? req.history.slice(-8) : []).map(
    (h) => `${h.role === 'user' ? 'Người dùng' : 'AI'}: ${h.content}`
  );
  const currentMsg =
    (req.message || '').trim() || 'Mình muốn tạo một cộng đồng mới nhẹ nhàng.';
  const userPrompt = [...historyLines, `Người dùng: ${currentMsg}`].join('\n');

  return { systemPrompt, userPrompt };
}

export async function generateCommunityBuilderResponse(
  req: CommunityAiCreateRequest
): Promise<CommunityAiCreateResponse> {
  const requestedModel = (req.modelName || '').trim() || DEFAULT_GROQ_MODEL_ID;
  const { systemPrompt, userPrompt } = buildCommunitySystemPrompt(req);

  const groqResult = await runGroqChatCompletion({
    requestedModel,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    jsonMode: true,
    temperature: 0.65,
    maxTokens: 2000,
    reasoningEffort: 'low',
  });

  const { parsed, thinking: jsonTagThinking, proseWithoutJson } =
    extractJsonAndProse<RawCommunityAiJson>(groqResult.content);

  const combinedThinking = (
    (typeof parsed?.thinking === 'string' ? parsed.thinking.trim() : '') ||
    jsonTagThinking ||
    ''
  ).trim();

  if (parsed && parsed.draft) {
    const draft = normalizeDraft(parsed.draft, req.category, req.currentDraft);
    const followUps = Array.isArray(parsed.follow_ups)
      ? parsed.follow_ups
          .map((item) => (typeof item === 'string' ? item.trim() : ''))
          .filter((item) => item.length >= 4 && item.length <= 100)
          .slice(0, 3)
      : [];

    const replyText = (parsed.reply || proseWithoutJson || '').trim();
    if (!replyText) {
      throw new Error('Model Groq chưa trả về nội dung phản hồi hợp lệ.');
    }

    return {
      reply: replyText,
      thinking: combinedThinking || null,
      model_requested: requestedModel,
      model_used_label: `Groq · ${groqResult.modelUsed}`,
      ready_to_create: Boolean(parsed.ready_to_create ?? true),
      draft,
      follow_ups: followUps,
    };
  }

  const cleanText = proseWithoutJson.trim();
  if (!cleanText) {
    throw new Error('Model Groq chưa trả về bản phác thảo cộng đồng hợp lệ.');
  }

  const draft = normalizeDraft(undefined, req.category, req.currentDraft);
  return {
    reply: cleanText,
    thinking: combinedThinking || null,
    model_requested: requestedModel,
    model_used_label: `Groq · ${groqResult.modelUsed}`,
    ready_to_create: true,
    draft,
    follow_ups: [],
  };
}
