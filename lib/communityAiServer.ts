import { GoogleGenAI, Type } from '@google/genai';
import {
  COMFORT_TAGS,
  COMMUNITY_CATEGORIES,
  type CommunityAiModelId,
  type CommunityCategoryId,
  type CommunityDraft,
} from '../src/types/andrenna.ts';
import { resolveDifyEndpoint, resolveDifyKey } from './assistantServer.ts';

export interface CommunityAiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface CommunityAiCreateRequest {
  message?: string;
  history?: CommunityAiChatMessage[];
  category?: CommunityCategoryId | 'auto';
  modelProvider?: CommunityAiModelId;
  currentDraft?: Partial<CommunityDraft> | null;
  profile?: {
    display_name?: string;
    comfort_tags?: string[];
  };
  user?: string;
}

export interface CommunityAiCreateResponse {
  reply: string;
  model_requested: CommunityAiModelId;
  model_used_label: string;
  engine_provider: string;
  ready_to_create: boolean;
  draft: CommunityDraft;
  follow_ups: string[];
}

interface RawCommunityAiJson {
  reply?: string;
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

const MODEL_STYLE_NOTES: Record<CommunityAiModelId, string> = {
  auto: 'Phong cách tự nhiên, cân bằng, rõ ràng và tinh tế.',
  gemini: 'Phong cách Gemini: mạch lạc, cấu trúc gọn gàng, giàu ngữ cảnh tiếng Việt.',
  gpt: 'Phong cách GPT: sắc nét, đặt tên cộng đồng sáng tạo và mô tả cô đọng.',
  claude: 'Phong cách Claude: dịu dàng, sâu sắc, chú trọng ranh giới an toàn cảm xúc.',
  deepseek: 'Phong cách DeepSeek: phân tích logic danh mục, tiêu chí lọc và quy tắc rõ ràng.',
  grok: 'Phong cách Grok: thẳng thắn, tự nhiên, gợi ý góc nhìn mới mẻ không sáo rỗng.',
};

const COMMUNITY_DRAFT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description:
        'Câu trả lời tiếng Việt tự nhiên (2-4 câu) trao đổi với người dùng về cộng đồng họ muốn tạo.',
    },
    ready_to_create: {
      type: Type.BOOLEAN,
      description: 'True khi bản nháp cộng đồng đã đủ rõ để người dùng bấm tạo ngay.',
    },
    draft: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Tên cộng đồng tối giản, 3-7 từ.' },
        category: {
          type: Type.STRING,
          description:
            'Một trong các ID: quiet, creative, study_work, life_support, identity, night_chill.',
        },
        tag: {
          type: Type.STRING,
          description: `Một nhãn thoải mái phù hợp nhất trong: ${COMFORT_TAGS.join(', ')}.`,
        },
        note: {
          type: Type.STRING,
          description: 'Mô tả ngắn 1-2 câu tinh tế, không sáo rỗng.',
        },
        rules: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Đúng 3 nguyên tắc ngắn gọn giữ không gian an toàn.',
        },
        starter_prompt: {
          type: Type.STRING,
          description: '1 câu gợi ý mở lời nhẹ nhàng để thành viên mới bắt đầu nhắn.',
        },
        art_variant: {
          type: Type.INTEGER,
          description: 'Số nguyên từ 0 đến 3 đại diện cho hình minh họa tối giản.',
        },
      },
      required: ['title', 'category', 'tag', 'note', 'rules', 'starter_prompt', 'art_variant'],
    },
    follow_ups: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2-3 gợi ý câu nhắn tiếp theo để tinh chỉnh cộng đồng.',
    },
  },
  required: ['reply', 'ready_to_create', 'draft', 'follow_ups'],
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function resolveCategoryMeta(
  requestedCategory?: string,
  previousDraftCategory?: string
) {
  const cleanRequested = (requestedCategory || '').trim();
  if (cleanRequested && cleanRequested !== 'auto' && VALID_CATEGORY_IDS.has(cleanRequested)) {
    return COMMUNITY_CATEGORIES.find((c) => c.id === cleanRequested) || COMMUNITY_CATEGORIES[0];
  }
  const cleanPrev = (previousDraftCategory || '').trim();
  if (cleanPrev && VALID_CATEGORY_IDS.has(cleanPrev)) {
    return COMMUNITY_CATEGORIES.find((c) => c.id === cleanPrev) || COMMUNITY_CATEGORIES[0];
  }
  return COMMUNITY_CATEGORIES[0];
}

function extractJsonObject<T>(raw: string): T | null {
  const text = (raw || '').trim();
  if (!text) return null;

  const fenced = /```(?:json)?\s*([\s\S]*?)\s*```/i.exec(text);
  if (fenced?.[1]) {
    try {
      return JSON.parse(fenced[1]) as T;
    } catch {
      // continue
    }
  }

  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try {
      return JSON.parse(text.slice(start, end + 1)) as T;
    } catch {
      return null;
    }
  }
  return null;
}

function normalizeDraft(
  rawDraft: RawCommunityAiJson['draft'],
  preferredCategory: CommunityCategoryId | 'auto' | undefined,
  previousDraft?: Partial<CommunityDraft> | null
): CommunityDraft {
  const modelCategoryRaw = (rawDraft?.category || '').trim();
  const resolvedCat =
    preferredCategory && preferredCategory !== 'auto' && VALID_CATEGORY_IDS.has(preferredCategory)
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
    title: (rawDraft?.title || previousDraft?.title || resolvedCat.label).trim().slice(0, 80),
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

function buildCommunitySystemPrompt(
  req: CommunityAiCreateRequest,
  modelProvider: CommunityAiModelId
): { systemPrompt: string; userPrompt: string } {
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
Nhiệm vụ của bạn là trò chuyện cùng người dùng để thiết kế một cộng đồng (vòng tròn nhỏ) đúng theo danh mục họ mong muốn.
${MODEL_STYLE_NOTES[modelProvider]}

Danh mục cộng đồng hợp lệ trên ANDRENNA:
${categoryListText}

Danh mục người dùng đang chọn: ${selectedCatLabel}
Nhãn thoải mái hợp lệ (chọn đúng 1): ${COMFORT_TAGS.join(', ')}

${currentDraftBlock}

YÊU CẦU ĐẦU RA:
Trả về DUY NHẤT một JSON object hợp lệ (không thêm text thừa ngoài JSON) theo cấu trúc:
{
  "reply": "Phản hồi tiếng Việt tự nhiên, tôn trọng, dài 2-4 câu xác nhận ý tưởng và gợi ý nhẹ.",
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
  const currentMsg = (req.message || '').trim() || 'Mình muốn tạo một cộng đồng mới nhẹ nhàng.';
  const userPrompt = [...historyLines, `Người dùng: ${currentMsg}`].join('\n');

  return { systemPrompt, userPrompt };
}

async function callOpenAiCompatibleJson(params: {
  url: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  useJsonFormat?: boolean;
  extraHeaders?: Record<string, string>;
}): Promise<RawCommunityAiJson | null> {
  const payload: Record<string, unknown> = {
    model: params.model,
    messages: [
      { role: 'system', content: params.systemPrompt },
      { role: 'user', content: params.userPrompt },
    ],
  };
  if (params.useJsonFormat) {
    payload.response_format = { type: 'json_object' };
  }

  const res = await fetch(params.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
      ...(params.extraHeaders || {}),
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawContent = data.choices?.[0]?.message?.content || '';
  return extractJsonObject<RawCommunityAiJson>(rawContent);
}

async function callAnthropicJson(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
}): Promise<RawCommunityAiJson | null> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': params.apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: params.model,
      max_tokens: 1024,
      system: params.systemPrompt,
      messages: [{ role: 'user', content: params.userPrompt }],
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const text = (data.content || [])
    .filter((b) => b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text)
    .join('\n');
  return extractJsonObject<RawCommunityAiJson>(text);
}

async function callGeminiCommunityJson(params: {
  systemPrompt: string;
  userPrompt: string;
}): Promise<{ parsed: RawCommunityAiJson; modelName: string } | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  for (const modelName of ['gemini-4-hydrogen', 'gemini-3.1-flash-lite']) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: params.userPrompt,
        config: {
          systemInstruction: params.systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: COMMUNITY_DRAFT_SCHEMA,
        },
      });
      const text = (response.text ?? '').trim();
      const parsed = extractJsonObject<RawCommunityAiJson>(text);
      if (parsed && parsed.draft) {
        return { parsed, modelName };
      }
    } catch {
      // Try next valid Gemini model
    }
  }
  return null;
}

async function callDifyCommunityJson(params: {
  systemPrompt: string;
  userPrompt: string;
  modelProvider: CommunityAiModelId;
  category?: string;
  user?: string;
}): Promise<{ parsed: RawCommunityAiJson | null; rawText: string; error?: string }> {
  const difyKey = resolveDifyKey();
  if (!difyKey) return { parsed: null, rawText: '', error: 'Thiếu DIFY_API_KEY.' };

  const endpoint = `${resolveDifyEndpoint()}/chat-messages`;
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${difyKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: {
          mode: 'community_builder',
          preferred_model: params.modelProvider,
          category: params.category || 'auto',
          platform_context: 'Andrenna Community Builder',
        },
        query: `${params.systemPrompt}\n\n${params.userPrompt}`,
        response_mode: 'blocking',
        conversation_id: '',
        user: (params.user || 'andrenna-community-builder').trim(),
      }),
    });
    if (!res.ok) {
      let detail = `Dify lỗi (${res.status})`;
      try {
        const errBody = (await res.json()) as { message?: string };
        if (errBody?.message) detail = `Dify: ${errBody.message}`;
      } catch {
        // Ignore parse error
      }
      return { parsed: null, rawText: '', error: detail };
    }
    const data = (await res.json()) as { answer?: string };
    const answer = (data.answer || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    if (!answer) return { parsed: null, rawText: '', error: 'Dify không trả về nội dung.' };
    return {
      parsed: extractJsonObject<RawCommunityAiJson>(answer),
      rawText: answer,
    };
  } catch (err) {
    return {
      parsed: null,
      rawText: '',
      error: err instanceof Error ? err.message : 'Lỗi kết nối Dify.',
    };
  }
}

export async function generateCommunityBuilderResponse(
  req: CommunityAiCreateRequest
): Promise<CommunityAiCreateResponse> {
  const modelRequested: CommunityAiModelId =
    req.modelProvider &&
    ['auto', 'gemini', 'gpt', 'claude', 'deepseek', 'grok'].includes(req.modelProvider)
      ? req.modelProvider
      : 'auto';

  const { systemPrompt, userPrompt } = buildCommunitySystemPrompt(req, modelRequested);
  const openRouterKey = (process.env.OPENROUTER_API_KEY || '').trim();

  const finalize = (
    parsed: RawCommunityAiJson,
    modelUsedLabel: string,
    engineProvider: string
  ): CommunityAiCreateResponse => {
    const draft = normalizeDraft(parsed.draft, req.category, req.currentDraft);
    const followUps = Array.isArray(parsed.follow_ups)
      ? parsed.follow_ups
          .map((item) => (typeof item === 'string' ? item.trim() : ''))
          .filter((item) => item.length >= 4 && item.length <= 100)
          .slice(0, 3)
      : [];

    return {
      reply:
        (parsed.reply || '').trim() ||
        `Mình đã phác thảo cộng đồng "${draft.title}" thuộc danh mục ${draft.category_label} cho bạn.`,
      model_requested: modelRequested,
      model_used_label: modelUsedLabel,
      engine_provider: engineProvider,
      ready_to_create: Boolean(parsed.ready_to_create ?? true),
      draft,
      follow_ups:
        followUps.length > 0
          ? followUps
          : [
              'Đổi tên cộng đồng cho tối giản hơn',
              'Thêm quy tắc không áp lực trả lời ngay',
              'Điều chỉnh lời mở đầu thân thiện hơn',
            ],
    };
  };

  // 1. Direct provider routing when native keys or OpenRouter are configured
  if (modelRequested === 'gpt') {
    const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
    if (openaiKey) {
      const model = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();
      const parsed = await callOpenAiCompatibleJson({
        url: 'https://api.openai.com/v1/chat/completions',
        apiKey: openaiKey,
        model,
        systemPrompt,
        userPrompt,
        useJsonFormat: true,
      });
      if (parsed?.draft) return finalize(parsed, `GPT (${model})`, 'openai');
    }
    if (openRouterKey) {
      const parsed = await callOpenAiCompatibleJson({
        url: 'https://openrouter.ai/api/v1/chat/completions',
        apiKey: openRouterKey,
        model: 'openai/gpt-4o-mini',
        systemPrompt,
        userPrompt,
        useJsonFormat: true,
      });
      if (parsed?.draft) return finalize(parsed, 'GPT-4o Mini', 'openrouter');
    }
  }

  if (modelRequested === 'claude') {
    const anthropicKey = (process.env.ANTHROPIC_API_KEY || '').trim();
    if (anthropicKey) {
      const model = (process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-latest').trim();
      const parsed = await callAnthropicJson({
        apiKey: anthropicKey,
        model,
        systemPrompt,
        userPrompt,
      });
      if (parsed?.draft) return finalize(parsed, 'Claude Sonnet', 'anthropic');
    }
    if (openRouterKey) {
      const parsed = await callOpenAiCompatibleJson({
        url: 'https://openrouter.ai/api/v1/chat/completions',
        apiKey: openRouterKey,
        model: 'anthropic/claude-3.5-sonnet',
        systemPrompt,
        userPrompt,
      });
      if (parsed?.draft) return finalize(parsed, 'Claude 3.5 Sonnet', 'openrouter');
    }
  }

  if (modelRequested === 'deepseek') {
    const deepseekKey = (process.env.DEEPSEEK_API_KEY || '').trim();
    if (deepseekKey) {
      const model = (process.env.DEEPSEEK_MODEL || 'deepseek-chat').trim();
      const parsed = await callOpenAiCompatibleJson({
        url: 'https://api.deepseek.com/chat/completions',
        apiKey: deepseekKey,
        model,
        systemPrompt,
        userPrompt,
        useJsonFormat: true,
      });
      if (parsed?.draft) return finalize(parsed, 'DeepSeek Chat', 'deepseek');
    }
    if (openRouterKey) {
      const parsed = await callOpenAiCompatibleJson({
        url: 'https://openrouter.ai/api/v1/chat/completions',
        apiKey: openRouterKey,
        model: 'deepseek/deepseek-chat',
        systemPrompt,
        userPrompt,
      });
      if (parsed?.draft) return finalize(parsed, 'DeepSeek Chat', 'openrouter');
    }
  }

  if (modelRequested === 'grok') {
    const xaiKey = (process.env.XAI_API_KEY || '').trim();
    if (xaiKey) {
      const model = (process.env.XAI_MODEL || 'grok-2-latest').trim();
      const parsed = await callOpenAiCompatibleJson({
        url: 'https://api.x.ai/v1/chat/completions',
        apiKey: xaiKey,
        model,
        systemPrompt,
        userPrompt,
      });
      if (parsed?.draft) return finalize(parsed, 'Grok', 'xai');
    }
    if (openRouterKey) {
      const parsed = await callOpenAiCompatibleJson({
        url: 'https://openrouter.ai/api/v1/chat/completions',
        apiKey: openRouterKey,
        model: 'x-ai/grok-2-1212',
        systemPrompt,
        userPrompt,
      });
      if (parsed?.draft) return finalize(parsed, 'Grok 2', 'openrouter');
    }
  }

  // 2. Primary / Unified Structured AI Engine via Gemini (@google/genai)
  const geminiResult = await callGeminiCommunityJson({ systemPrompt, userPrompt });
  if (geminiResult) {
    const modelTagMap: Record<CommunityAiModelId, string> = {
      auto: 'Gemini 4 Hydrogen',
      gemini: 'Gemini 4 Hydrogen',
      gpt: 'GPT · Gemini Engine',
      claude: 'Claude · Gemini Engine',
      deepseek: 'DeepSeek · Gemini Engine',
      grok: 'Grok · Gemini Engine',
    };
    return finalize(
      geminiResult.parsed,
      modelTagMap[modelRequested],
      `gemini:${geminiResult.modelName}`
    );
  }

  // 3. Auto fallback across any configured external vendor keys
  if (modelRequested === 'auto') {
    const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
    if (openaiKey) {
      const parsed = await callOpenAiCompatibleJson({
        url: 'https://api.openai.com/v1/chat/completions',
        apiKey: openaiKey,
        model: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
        systemPrompt,
        userPrompt,
        useJsonFormat: true,
      });
      if (parsed?.draft) return finalize(parsed, 'GPT-4o Mini', 'openai');
    }
    const anthropicKey = (process.env.ANTHROPIC_API_KEY || '').trim();
    if (anthropicKey) {
      const parsed = await callAnthropicJson({
        apiKey: anthropicKey,
        model: (process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-latest').trim(),
        systemPrompt,
        userPrompt,
      });
      if (parsed?.draft) return finalize(parsed, 'Claude Sonnet', 'anthropic');
    }
    const deepseekKey = (process.env.DEEPSEEK_API_KEY || '').trim();
    if (deepseekKey) {
      const parsed = await callOpenAiCompatibleJson({
        url: 'https://api.deepseek.com/chat/completions',
        apiKey: deepseekKey,
        model: (process.env.DEEPSEEK_MODEL || 'deepseek-chat').trim(),
        systemPrompt,
        userPrompt,
        useJsonFormat: true,
      });
      if (parsed?.draft) return finalize(parsed, 'DeepSeek Chat', 'deepseek');
    }
    const xaiKey = (process.env.XAI_API_KEY || '').trim();
    if (xaiKey) {
      const parsed = await callOpenAiCompatibleJson({
        url: 'https://api.x.ai/v1/chat/completions',
        apiKey: xaiKey,
        model: (process.env.XAI_MODEL || 'grok-2-latest').trim(),
        systemPrompt,
        userPrompt,
      });
      if (parsed?.draft) return finalize(parsed, 'Grok', 'xai');
    }
  }

  // 4. Dify workflow fallback if configured
  const difyResult = await callDifyCommunityJson({
    systemPrompt,
    userPrompt,
    modelProvider: modelRequested,
    category: req.category,
    user: req.user,
  });
  if (difyResult.parsed?.draft) {
    return finalize(difyResult.parsed, 'Dify AI Workflow', 'dify');
  }
  if (difyResult.rawText) {
    return finalize(
      {
        reply: difyResult.rawText,
        ready_to_create: Boolean(req.currentDraft?.title),
        draft: req.currentDraft || undefined,
      },
      'Dify AI Workflow',
      'dify'
    );
  }

  const hasGeminiKey = Boolean((process.env.GEMINI_API_KEY || '').trim());
  const reasonParts = [
    !hasGeminiKey ? 'Chưa thiết lập GEMINI_API_KEY trong Settings > Secrets' : 'Gemini không phản hồi',
    difyResult.error ? difyResult.error : null,
  ].filter(Boolean);

  throw new Error(
    `Chưa thể tạo phản hồi từ AI lúc này (${reasonParts.join(' · ')}). Vui lòng kiểm tra GEMINI_API_KEY hoặc khóa OpenAI / Claude / DeepSeek / Grok trong Settings > Secrets.`
  );
}
