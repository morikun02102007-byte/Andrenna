import {
  COMFORT_TAGS,
  COMMUNITY_CATEGORIES,
  GROQ_SUPPORTED_MODELS,
  type CommunityAiModelId,
  type CommunityAiSubModelOption,
  type CommunityCategoryId,
  type CommunityDraft,
} from '../src/types/andrenna.ts';

export interface CommunityAiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface CommunityAiCreateRequest {
  message?: string;
  history?: CommunityAiChatMessage[];
  category?: CommunityCategoryId | 'auto';
  modelProvider?: CommunityAiModelId;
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
  groq: 'Phong cách Groq: mạch lạc, phản hồi nhanh, cấu trúc rõ ràng và đi thẳng vào bản sắc cộng đồng.',
  auto: 'Phong cách tự nhiên, cân bằng, rõ ràng và tinh tế.',
  openai: 'Phong cách OpenAI GPT: sắc nét, đặt tên cộng đồng sáng tạo và mô tả cô đọng.',
  anthropic: 'Phong cách Anthropic Claude: dịu dàng, sâu sắc, chú trọng ranh giới an toàn cảm xúc.',
};

const GROQ_FRIENDLY_META: Record<string, { label: string; description: string }> = {
  'openai/gpt-oss-120b': {
    label: 'GPT-OSS 120B (Groq)',
    description: 'Model suy luận mở cỡ lớn tốc độ cao trên Groq',
  },
  'openai/gpt-oss-20b': {
    label: 'GPT-OSS 20B (Groq)',
    description: 'Nhanh, gọn nhẹ & suy luận mượt trên Groq',
  },
  'qwen/qwen3.8-27b': {
    label: 'Qwen 3.8 27B (Groq)',
    description: 'Diễn đạt tiếng Việt tự nhiên, giàu chiều sâu',
  },
  'allam-2-7b': {
    label: 'ALLaM 2 7B (Groq)',
    description: 'Nhẹ, phản hồi nhanh trên hạ tầng Groq',
  },
  'llama-3.3-70b-versatile': {
    label: 'Llama 3.3 70B Versatile',
    description: 'Cân bằng, ổn định & đa ngôn ngữ',
  },
  'llama-3.1-8b-instant': {
    label: 'Llama 3.1 8B Instant',
    description: 'Phản hồi tức thì, độ trễ thấp',
  },
};

let cachedGroqModels: { expiresAt: number; models: CommunityAiSubModelOption[] } | null = null;

function isPlaceholderKey(raw: string): boolean {
  const trimmed = raw.trim();
  return !trimmed || trimmed.startsWith('MY_');
}

function getEnvKey(name: string): string {
  const val = (process.env[name] || '').trim();
  return isPlaceholderKey(val) ? '' : val;
}

function uniqueNonEmpty(items: Array<string | undefined | null>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const clean = (item || '').trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

function isGroqReasoningModel(modelId: string): boolean {
  const lower = modelId.toLowerCase();
  return (
    lower.includes('gpt-oss') ||
    lower.includes('qwen') ||
    lower.includes('minimax') ||
    lower.includes('muse-spark') ||
    lower.includes('deepseek')
  );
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

function extractThinkAndStrip(raw: string): { thinking: string; clean: string } {
  const text = raw || '';
  const thinkParts: string[] = [];
  const clean = text
    .replace(/<think>([\s\S]*?)(?:<\/think>|$)/gi, (_m, inner: string) => {
      if (inner && inner.trim()) thinkParts.push(inner.trim());
      return '';
    })
    .trim();
  return {
    thinking: thinkParts.join('\n\n').trim(),
    clean,
  };
}

function extractJsonObject<T>(raw: string): { parsed: T | null; thinking: string; cleanText: string } {
  const { thinking, clean } = extractThinkAndStrip(raw);
  if (!clean) return { parsed: null, thinking, cleanText: '' };

  const fenced = /```(?:json)?\s*([\s\S]*?)\s*```/i.exec(clean);
  if (fenced?.[1]) {
    try {
      return { parsed: JSON.parse(fenced[1]) as T, thinking, cleanText: clean };
    } catch {
      // Fall through to balanced brace scan
    }
  }

  const firstBrace = clean.indexOf('{');
  if (firstBrace === -1) return { parsed: null, thinking, cleanText: clean };

  let depth = 0;
  let inString = false;
  let escaped = false;
  let endBrace = -1;

  for (let i = firstBrace; i < clean.length; i++) {
    const ch = clean[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        endBrace = i;
        break;
      }
    }
  }

  if (endBrace !== -1) {
    try {
      return {
        parsed: JSON.parse(clean.slice(firstBrace, endBrace + 1)) as T,
        thinking,
        cleanText: clean,
      };
    } catch {
      return { parsed: null, thinking, cleanText: clean };
    }
  }
  return { parsed: null, thinking, cleanText: clean };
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
Trả về DUY NHẤT một JSON object hợp lệ (không thêm văn bản giải thích bên ngoài JSON) theo cấu trúc chính xác:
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

interface ProviderAttemptResult {
  parsed?: RawCommunityAiJson;
  thinking?: string | null;
  modelName?: string;
  error?: string;
}

async function callGroqSingleModel(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
}): Promise<ProviderAttemptResult> {
  const reasoningCapable = isGroqReasoningModel(params.model);

  const attemptModes: Array<{
    useJsonObject: boolean;
    reasoningFormat?: 'parsed' | 'hidden';
  }> = reasoningCapable
    ? [
        { useJsonObject: true, reasoningFormat: 'parsed' },
        { useJsonObject: false, reasoningFormat: 'parsed' },
        { useJsonObject: false },
      ]
    : [{ useJsonObject: true }, { useJsonObject: false }];

  let lastError = `Groq (${params.model}) không phản hồi.`;

  for (const mode of attemptModes) {
    const body: Record<string, unknown> = {
      model: params.model,
      messages: [
        { role: 'system', content: params.systemPrompt },
        { role: 'user', content: params.userPrompt },
      ],
    };

    if (mode.useJsonObject) {
      body.response_format = { type: 'json_object' };
    }
    if (mode.reasoningFormat) {
      body.reasoning_format = mode.reasoningFormat;
    }

    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${params.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try {
          const errJson = (await res.json()) as {
            error?: { message?: string };
            message?: string;
          };
          if (errJson?.error?.message) msg = errJson.error.message;
          else if (errJson?.message) msg = errJson.message;
        } catch {
          // Ignore JSON parse error
        }
        lastError = `Groq (${params.model}): ${msg}`;
        // If model is decommissioned or missing, don't waste retries on alternate flags
        if (
          msg.toLowerCase().includes('decommissioned') ||
          msg.toLowerCase().includes('model_not_found') ||
          res.status === 404
        ) {
          return { error: lastError };
        }
        continue;
      }

      const data = (await res.json()) as {
        choices?: Array<{
          message?: {
            content?: string;
            reasoning?: string | null;
          };
        }>;
      };

      const rawContent = data.choices?.[0]?.message?.content || '';
      const messageReasoning = (data.choices?.[0]?.message?.reasoning || '').trim();
      const extracted = extractJsonObject<RawCommunityAiJson>(rawContent);
      const combinedThinking = [messageReasoning, extracted.thinking]
        .filter(Boolean)
        .join('\n\n')
        .trim();

      if (extracted.parsed && extracted.parsed.draft) {
        return {
          parsed: extracted.parsed,
          thinking: combinedThinking || null,
          modelName: params.model,
        };
      }

      if (extracted.cleanText) {
        return {
          parsed: {
            reply: extracted.cleanText,
            ready_to_create: true,
          },
          thinking: combinedThinking || null,
          modelName: params.model,
        };
      }
    } catch (err) {
      lastError = `Groq (${params.model}): ${err instanceof Error ? err.message : 'Lỗi kết nối.'}`;
    }
  }

  return { error: lastError };
}

async function callGroqProvider(params: {
  requestedModel?: string;
  systemPrompt: string;
  userPrompt: string;
}): Promise<ProviderAttemptResult> {
  const apiKey = getEnvKey('GROQ_API_KEY');
  if (!apiKey) return { error: 'Chưa cấu hình GROQ_API_KEY trong Settings > Secrets.' };

  const liveModels = await listGroqSupportedModels();
  const candidates = uniqueNonEmpty([
    params.requestedModel,
    process.env.GROQ_MODEL,
    ...liveModels.map((m) => m.id),
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'qwen/qwen3.8-27b',
    'allam-2-7b',
  ]);

  let lastError = 'Groq không phản hồi.';
  for (const model of candidates) {
    const res = await callGroqSingleModel({
      apiKey,
      model,
      systemPrompt: params.systemPrompt,
      userPrompt: params.userPrompt,
    });
    if (res.parsed) return res;
    if (res.error) lastError = res.error;
  }
  return { error: lastError };
}

async function callOpenAiProvider(params: {
  requestedModel?: string;
  systemPrompt: string;
  userPrompt: string;
}): Promise<ProviderAttemptResult> {
  const apiKey = getEnvKey('OPENAI_API_KEY');
  if (!apiKey) return { error: 'Chưa cấu hình OPENAI_API_KEY.' };

  const candidates = uniqueNonEmpty([
    params.requestedModel,
    process.env.OPENAI_MODEL,
    'gpt-4o-mini',
    'gpt-4.1-mini',
    'gpt-4o',
  ]);

  let lastError = 'OpenAI không phản hồi.';
  for (const model of candidates) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: params.systemPrompt },
            { role: 'user', content: params.userPrompt },
          ],
          response_format: { type: 'json_object' },
        }),
      });

      if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try {
          const errJson = (await res.json()) as { error?: { message?: string } };
          if (errJson?.error?.message) msg = errJson.error.message;
        } catch {
          // Ignore parse error
        }
        lastError = `OpenAI (${model}): ${msg}`;
        continue;
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawContent = data.choices?.[0]?.message?.content || '';
      const extracted = extractJsonObject<RawCommunityAiJson>(rawContent);
      if (extracted.parsed && extracted.parsed.draft) {
        return { parsed: extracted.parsed, modelName: model };
      }
      if (extracted.cleanText) {
        return {
          parsed: { reply: extracted.cleanText, ready_to_create: true },
          modelName: model,
        };
      }
    } catch (err) {
      lastError = `OpenAI (${model}): ${err instanceof Error ? err.message : 'Lỗi kết nối.'}`;
    }
  }
  return { error: lastError };
}

async function callAnthropicProvider(params: {
  requestedModel?: string;
  systemPrompt: string;
  userPrompt: string;
}): Promise<ProviderAttemptResult> {
  const apiKey = getEnvKey('ANTHROPIC_API_KEY');
  if (!apiKey) return { error: 'Chưa cấu hình ANTHROPIC_API_KEY.' };

  const candidates = uniqueNonEmpty([
    params.requestedModel,
    process.env.ANTHROPIC_MODEL,
    'claude-3-5-sonnet-latest',
    'claude-sonnet-4-20250514',
    'claude-3-5-haiku-latest',
    'claude-3-7-sonnet-latest',
  ]);

  let lastError = 'Anthropic không phản hồi.';
  for (const model of candidates) {
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model,
          max_tokens: 1200,
          system: params.systemPrompt,
          messages: [{ role: 'user', content: params.userPrompt }],
        }),
      });

      if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try {
          const errJson = (await res.json()) as { error?: { message?: string } };
          if (errJson?.error?.message) msg = errJson.error.message;
        } catch {
          // Ignore parse error
        }
        lastError = `Anthropic (${model}): ${msg}`;
        continue;
      }

      const data = (await res.json()) as {
        content?: Array<{ type?: string; text?: string }>;
      };
      const text = (data.content || [])
        .filter((b) => b.type === 'text' && typeof b.text === 'string')
        .map((b) => b.text)
        .join('\n');
      const extracted = extractJsonObject<RawCommunityAiJson>(text);
      if (extracted.parsed && extracted.parsed.draft) {
        return { parsed: extracted.parsed, modelName: model };
      }
      if (extracted.cleanText) {
        return {
          parsed: {
            reply: extracted.cleanText,
            ready_to_create: true,
          },
          modelName: model,
        };
      }
    } catch (err) {
      lastError = `Anthropic (${model}): ${err instanceof Error ? err.message : 'Lỗi kết nối.'}`;
    }
  }
  return { error: lastError };
}

export async function listGroqSupportedModels(): Promise<CommunityAiSubModelOption[]> {
  const now = Date.now();
  if (cachedGroqModels && cachedGroqModels.expiresAt > now) {
    return cachedGroqModels.models;
  }

  const groqKey = getEnvKey('GROQ_API_KEY');
  if (!groqKey) {
    return GROQ_SUPPORTED_MODELS;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: {
        Authorization: `Bearer ${groqKey}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return GROQ_SUPPORTED_MODELS;
    }

    const json = (await res.json()) as {
      data?: Array<{ id?: string; owned_by?: string; active?: boolean }>;
    };

    const excludedPatterns = ['whisper', 'tts', 'guard', 'playai', 'orpheus', 'safeguard'];

    const liveChatModels = (json.data || [])
      .filter((m) => {
        if (!m.id || m.active === false) return false;
        const lower = m.id.toLowerCase();
        return !excludedPatterns.some((pat) => lower.includes(pat));
      })
      .map((m): CommunityAiSubModelOption => {
        const meta = GROQ_FRIENDLY_META[m.id!];
        if (meta) {
          return {
            id: m.id!,
            label: meta.label,
            description: meta.description,
          };
        }
        return {
          id: m.id!,
          label: m.id!,
          description: m.owned_by
            ? `Hỗ trợ bởi Groq (${m.owned_by})`
            : 'Model hỗ trợ trên groq.com',
        };
      });

    if (liveChatModels.length === 0) {
      return GROQ_SUPPORTED_MODELS;
    }

    // Prioritize curated order first, then append any additional live Groq models
    const curatedIds = GROQ_SUPPORTED_MODELS.map((m) => m.id);
    const liveMap = new Map(liveChatModels.map((m) => [m.id, m]));
    const prioritized = curatedIds
      .map((id) => liveMap.get(id))
      .filter((m): m is CommunityAiSubModelOption => Boolean(m));
    const extras = liveChatModels.filter((m) => !curatedIds.includes(m.id));
    const merged = [...prioritized, ...extras];

    cachedGroqModels = {
      expiresAt: now + 5 * 60 * 1000,
      models: merged,
    };
    return merged;
  } catch {
    return GROQ_SUPPORTED_MODELS;
  }
}

export async function generateCommunityBuilderResponse(
  req: CommunityAiCreateRequest
): Promise<CommunityAiCreateResponse> {
  const modelRequested: CommunityAiModelId =
    req.modelProvider &&
    ['groq', 'auto', 'openai', 'anthropic'].includes(req.modelProvider)
      ? req.modelProvider
      : 'groq';

  const { systemPrompt, userPrompt } = buildCommunitySystemPrompt(req, modelRequested);

  const finalize = (
    parsed: RawCommunityAiJson,
    modelUsedLabel: string,
    engineProvider: string,
    thinking?: string | null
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
      thinking: thinking || null,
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

  const errors: string[] = [];

  if (modelRequested === 'groq') {
    const res = await callGroqProvider({
      requestedModel: req.modelName,
      systemPrompt,
      userPrompt,
    });
    if (res.parsed) {
      return finalize(res.parsed, `Groq · ${res.modelName}`, 'groq', res.thinking);
    }
    if (res.error) errors.push(res.error);
  } else if (modelRequested === 'openai') {
    const res = await callOpenAiProvider({
      requestedModel: req.modelName,
      systemPrompt,
      userPrompt,
    });
    if (res.parsed) {
      return finalize(res.parsed, `OpenAI · ${res.modelName}`, 'openai', res.thinking);
    }
    if (res.error) errors.push(res.error);
  } else if (modelRequested === 'anthropic') {
    const res = await callAnthropicProvider({
      requestedModel: req.modelName,
      systemPrompt,
      userPrompt,
    });
    if (res.parsed) {
      return finalize(res.parsed, `Anthropic · ${res.modelName}`, 'anthropic', res.thinking);
    }
    if (res.error) errors.push(res.error);
  } else {
    // Auto mode: prioritize Groq first, then OpenAI, then Anthropic
    if (getEnvKey('GROQ_API_KEY')) {
      const res = await callGroqProvider({
        requestedModel: req.modelName,
        systemPrompt,
        userPrompt,
      });
      if (res.parsed) return finalize(res.parsed, `Groq · ${res.modelName}`, 'groq', res.thinking);
      if (res.error) errors.push(res.error);
    }
    if (getEnvKey('OPENAI_API_KEY')) {
      const res = await callOpenAiProvider({ systemPrompt, userPrompt });
      if (res.parsed) return finalize(res.parsed, `OpenAI · ${res.modelName}`, 'openai', res.thinking);
      if (res.error) errors.push(res.error);
    }
    if (getEnvKey('ANTHROPIC_API_KEY')) {
      const res = await callAnthropicProvider({ systemPrompt, userPrompt });
      if (res.parsed) return finalize(res.parsed, `Anthropic · ${res.modelName}`, 'anthropic', res.thinking);
      if (res.error) errors.push(res.error);
    }
    if (errors.length === 0) {
      errors.push(
        'Chưa cấu hình GROQ_API_KEY, OPENAI_API_KEY hoặc ANTHROPIC_API_KEY trong Settings > Secrets.'
      );
    }
  }

  throw new Error(`Không thể tạo phản hồi từ AI lúc này (${errors.join(' · ')}).`);
}
