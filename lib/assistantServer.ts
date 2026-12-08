import { GoogleGenAI, Type } from '@google/genai';
import {
  buildFallbackGreetings,
  buildFallbackHomeTitle,
  buildLifeSuggestionsForCategory,
  buildSmartFallback,
  buildSpaceSuggestions,
  detectLifeCategory,
  type AssistantResponsePayload,
  type GreetingRequestBody,
  type InferredIntentPayload,
} from '../src/lib/assistantFallback.ts';
import type {
  GreetingDraft,
  IntentDomainCategory,
  LifeNeedSuggestion,
  SpaceSuggestion,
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
}

export type AssistantStreamEvent =
  | { type: 'partial'; reply: string }
  | { type: 'done'; payload: AssistantResponsePayload };

interface RawAssistantJson {
  reply?: string;
  hasIntent?: boolean;
  intent?: Partial<InferredIntentPayload> | null;
  life_suggestions?: Array<Partial<LifeNeedSuggestion>>;
  space_suggestions?: Array<Partial<SpaceSuggestion>>;
}

const VALID_CATEGORIES: IntentDomainCategory[] = [
  'confide',
  'cowork',
  'hangout',
  'aesthetic',
  'roleplay',
  'support',
  'collab',
  'general',
];

const VALID_ACTIONS = new Set([
  'small-group',
  'slow-letter',
  'short-signal',
  'saved-space',
  'intents',
  'roleplay',
]);

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

function getGroqKey(): string {
  const key = (process.env.GROQ_API_KEY || '').trim();
  if (!key || key === 'MY_GROQ_API_KEY') return '';
  return key;
}

function getGroqModels(): string[] {
  const configured = (process.env.GROQ_MODEL || '').trim();
  const list = [
    ...(configured ? [configured] : []),
    'llama-3.3-70b-versatile',
    'openai/gpt-oss-120b',
  ];
  return Array.from(new Set(list));
}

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

  return {
    supabaseUrl: supabaseUrl !== 'MY_SUPABASE_URL' ? supabaseUrl : '',
    supabasePublishableKey:
      supabasePublishableKey !== 'MY_SUPABASE_PUBLISHABLE_KEY' &&
      supabasePublishableKey !== 'MY_SUPABASE_ANON_KEY'
        ? supabasePublishableKey
        : '',
    clerkPublishableKey:
      clerkPublishableKey !== 'MY_CLERK_PUBLISHABLE_KEY' ? clerkPublishableKey : '',
  };
}

function buildAssistantPromptContext(body: AssistantRequestBody) {
  const message = (body.message || '').trim();
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
  const profileTags = Array.isArray(body.profile?.comfort_tags)
    ? body.profile!.comfort_tags
    : [];
  const displayName = body.profile?.display_name || 'bạn';
  const forceMatch = Boolean(body.forceMatch);

  const effectiveMessage =
    message ||
    (forceMatch
      ? 'Giúp mình tìm một kết nối 1-1 nhẹ nhàng, cùng tần số dựa trên nhãn thoải mái của mình.'
      : 'Xin chào');

  const systemInstruction = `Bạn là AI Assistant của ANDRENNA — một mạng xã hội tối giản, ưu tiên giao tiếp bằng chữ dành cho người hướng nội, người nhạy cảm, cộng đồng LGBTQ+, người khiếm thính/câm và những ai cần không gian bình yên.

Nguyên tắc bắt buộc:
1. Luôn trả lời bằng tiếng Việt tự nhiên, dịu nhẹ, tôn trọng, hoàn toàn không phán xét, không sáo rỗng, dài 2–4 câu. Chỉ giữ lại thuật ngữ cần thiết như Role-play, Intent, Signals, AI Assistant, LGBTQ+.
2. Không bao giờ thúc ép gọi thoại/video nếu người dùng chưa chủ động nhắc tới.
3. Đặt hasIntent = true bất cứ khi nào người dùng nhắc đến đời sống cá nhân, tâm trạng, nhu cầu thường ngày (tâm sự, học/làm việc im lặng, đi dạo/cà phê/ăn uống, góp ý đồ/gu thẩm mỹ, role-play, collab/dự án, vượt qua giai đoạn khó khăn) hoặc khi forceMatch = true.
4. Phân loại category vào 1 trong 8 giá trị: "confide" | "cowork" | "hangout" | "aesthetic" | "roleplay" | "support" | "collab" | "general". Đặt is_collab = true nếu liên quan hợp tác, dự án, sáng tạo chung, hoặc làm việc cùng nhau.
5. Trả về ĐÚNG 1 đối tượng JSON thuần (không markdown, không \`\`\`) với "reply" là trường ĐẦU TIÊN để hỗ trợ streaming mượt mà:
{
  "reply": "string (2-4 câu tiếng Việt)",
  "hasIntent": boolean,
  "intent": null | {
    "inferred_topic": "string",
    "pace": "gentle" | "slow" | "open",
    "category": "confide" | "cowork" | "hangout" | "aesthetic" | "roleplay" | "support" | "collab" | "general",
    "is_collab": boolean,
    "seeking": ["2-3 cụm tiếng Việt"],
    "offering": ["2-3 cụm tiếng Việt"],
    "comfort_tags": ["chọn 2-4 từ: Ưu tiên nhắn tin, Thân thiện Khiếm thính, LGBTQ+, Hướng nội / Yên tĩnh, Nhịp độ chậm, Cú đêm, Không gian an toàn"],
    "implicit_need": "1 câu tiếng Việt ấm áp",
    "icebreaker": "1 câu mở lời nhẹ nhàng bằng tiếng Việt"
  },
  "life_suggestions": [
    {
      "id": "string",
      "category": "string",
      "title": "string",
      "scenario": "mô tả bối cảnh kết nối",
      "fit_reason": "lý do vì sao hai người hợp nhau",
      "suggested_tags": ["string"]
    }
  ],
  "space_suggestions": [
    {
      "id": "string",
      "action": "small-group" | "slow-letter" | "short-signal" | "saved-space" | "intents" | "roleplay",
      "title": "string",
      "subtitle": "string",
      "cta_label": "string"
    }
  ]
}
Ngữ cảnh thành viên: Tên "${displayName}", nhãn thoải mái: [${profileTags.join(', ')}]. Chế độ gợi ý chủ động: ${forceMatch}.`;

  const conversationTranscript = [
    ...history.map((h) => `${h.role === 'user' ? 'Thành viên' : 'AI Assistant'}: ${h.content}`),
    `Thành viên: ${effectiveMessage}`,
  ].join('\n');

  return {
    effectiveMessage,
    profileTags,
    forceMatch,
    systemInstruction,
    conversationTranscript,
    history,
  };
}

function normalizeAssistantOutput(
  parsed: RawAssistantJson,
  effectiveMessage: string,
  profileTags: string[],
  forceMatch: boolean
): AssistantResponsePayload {
  const hasIntent = Boolean(parsed.hasIntent || forceMatch);
  const paceValue: 'gentle' | 'slow' | 'open' =
    parsed.intent?.pace === 'slow' || parsed.intent?.pace === 'open'
      ? parsed.intent.pace
      : 'gentle';
  const detectedCat = detectLifeCategory(effectiveMessage);
  const resolvedCategory: IntentDomainCategory =
    parsed.intent?.category &&
    VALID_CATEGORIES.includes(parsed.intent.category as IntentDomainCategory)
      ? (parsed.intent.category as IntentDomainCategory)
      : detectedCat;

  const fallbackSuggestions = buildLifeSuggestionsForCategory(
    resolvedCategory,
    profileTags
  );
  const lifeSuggestions: LifeNeedSuggestion[] =
    hasIntent &&
    Array.isArray(parsed.life_suggestions) &&
    parsed.life_suggestions.length > 0
      ? parsed.life_suggestions.slice(0, 3).map((s, idx) => ({
          id: s.id || `life-${idx + 1}`,
          category:
            s.category &&
            VALID_CATEGORIES.includes(s.category as IntentDomainCategory)
              ? (s.category as IntentDomainCategory)
              : resolvedCategory,
          title:
            s.title ||
            fallbackSuggestions[idx % fallbackSuggestions.length].title,
          scenario:
            s.scenario ||
            fallbackSuggestions[idx % fallbackSuggestions.length].scenario,
          fit_reason:
            s.fit_reason ||
            fallbackSuggestions[idx % fallbackSuggestions.length].fit_reason,
          suggested_tags:
            Array.isArray(s.suggested_tags) && s.suggested_tags.length > 0
              ? s.suggested_tags.slice(0, 3)
              : profileTags.length > 0
                ? profileTags.slice(0, 3)
                : ['Ưu tiên nhắn tin', 'Không gian an toàn'],
        }))
      : hasIntent
        ? fallbackSuggestions
        : [];

  const fallbackSpaces = buildSpaceSuggestions(resolvedCategory);
  const spaceSuggestions: SpaceSuggestion[] =
    hasIntent &&
    Array.isArray(parsed.space_suggestions) &&
    parsed.space_suggestions.length > 0
      ? parsed.space_suggestions.slice(0, 3).map((sp, idx) => ({
          id: sp.id || `space-${idx + 1}`,
          action:
            sp.action && VALID_ACTIONS.has(sp.action)
              ? (sp.action as SpaceSuggestion['action'])
              : fallbackSpaces[idx % fallbackSpaces.length].action,
          title: sp.title || fallbackSpaces[idx % fallbackSpaces.length].title,
          subtitle:
            sp.subtitle || fallbackSpaces[idx % fallbackSpaces.length].subtitle,
          cta_label:
            sp.cta_label || fallbackSpaces[idx % fallbackSpaces.length].cta_label,
        }))
      : hasIntent
        ? fallbackSpaces
        : [];

  const intentPayload: InferredIntentPayload | null = hasIntent
    ? {
        inferred_topic: parsed.intent?.inferred_topic || 'Kết nối 1-1 nhẹ nhàng',
        pace: paceValue,
        category: resolvedCategory,
        is_collab: Boolean(
          parsed.intent?.is_collab ??
            (resolvedCategory === 'collab' || resolvedCategory === 'cowork')
        ),
        seeking:
          Array.isArray(parsed.intent?.seeking) && parsed.intent!.seeking.length > 0
            ? parsed.intent!.seeking.slice(0, 4)
            : ['lắng nghe dịu dàng'],
        offering:
          Array.isArray(parsed.intent?.offering) && parsed.intent!.offering.length > 0
            ? parsed.intent!.offering.slice(0, 4)
            : ['sự hiện diện bình tĩnh'],
        comfort_tags:
          Array.isArray(parsed.intent?.comfort_tags) &&
          parsed.intent!.comfort_tags.length > 0
            ? parsed.intent!.comfort_tags.slice(0, 4)
            : profileTags.length > 0
              ? profileTags
              : ['Ưu tiên nhắn tin', 'Không gian an toàn'],
        implicit_need:
          parsed.intent?.implicit_need ||
          'Tìm kiếm một cuộc trò chuyện qua chữ nhẹ nhàng, không phán xét.',
        icebreaker:
          parsed.intent?.icebreaker ||
          'Chào bạn, cảm ơn vì đã mở lòng kết nối. Hôm nay của bạn thế nào?',
      }
    : null;

  return {
    reply:
      parsed.reply ||
      buildSmartFallback(effectiveMessage, profileTags, forceMatch).reply,
    hasIntent,
    intent: intentPayload,
    life_suggestions: lifeSuggestions,
    space_suggestions: spaceSuggestions,
  };
}

/**
 * Incrementally extracts the "reply" string from a partial JSON stream so the UI can stream tokens live.
 */
function extractPartialReplyFromJson(rawJson: string): string | null {
  const match = /"reply"\s*:\s*"/.exec(rawJson);
  if (!match) return null;
  let i = match.index + match[0].length;
  let out = '';

  while (i < rawJson.length) {
    const ch = rawJson[i];
    if (ch === '"') {
      return out;
    }
    if (ch === '\\') {
      if (i + 1 >= rawJson.length) break;
      const next = rawJson[i + 1];
      if (next === '"') out += '"';
      else if (next === '\\') out += '\\';
      else if (next === '/') out += '/';
      else if (next === 'n') out += '\n';
      else if (next === 'r') out += '\r';
      else if (next === 't') out += '\t';
      else if (next === 'u') {
        const hex = rawJson.slice(i + 2, i + 6);
        if (hex.length < 4) break;
        const code = parseInt(hex, 16);
        if (!Number.isNaN(code)) out += String.fromCharCode(code);
        i += 4;
      } else {
        out += next;
      }
      i += 2;
    } else {
      out += ch;
      i += 1;
    }
  }
  return out;
}

function parseJsonSafe<T>(rawText: string): T | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;
  const cleaned = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

async function callGroqJson(
  systemPrompt: string,
  userPrompt: string,
  history: HistoryMessage[] = []
): Promise<string | null> {
  const groqKey = getGroqKey();
  if (!groqKey) return null;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map((h) => ({ role: h.role, content: h.content })),
    { role: 'user', content: userPrompt },
  ];

  for (const model of getGroqModels()) {
    try {
      const response = await fetch(GROQ_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.65,
          response_format: { type: 'json_object' },
        }),
      });
      if (!response.ok) continue;
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content?.trim();
      if (content) return content;
    } catch {
      // Try next Groq model or fallback
    }
  }
  return null;
}

async function callGroqText(prompt: string): Promise<string | null> {
  const groqKey = getGroqKey();
  if (!groqKey) return null;

  for (const model of getGroqModels()) {
    try {
      const response = await fetch(GROQ_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
        }),
      });
      if (!response.ok) continue;
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content?.trim();
      if (content) return content;
    } catch {
      // Try next model
    }
  }
  return null;
}

async function* streamGroqJson(
  systemPrompt: string,
  userPrompt: string,
  history: HistoryMessage[] = []
): AsyncGenerator<{ partialReply?: string; fullJson?: string }> {
  const groqKey = getGroqKey();
  if (!groqKey) return;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map((h) => ({ role: h.role, content: h.content })),
    { role: 'user', content: userPrompt },
  ];

  for (const model of getGroqModels()) {
    try {
      const response = await fetch(GROQ_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.65,
          stream: true,
          response_format: { type: 'json_object' },
        }),
      });

      if (!response.ok || !response.body) continue;

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';
      let rawJson = '';
      let lastPartialReply = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        sseBuffer += decoder.decode(value, { stream: true });
        const lines = sseBuffer.split('\n');
        sseBuffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const payload = trimmed.slice(5).trim();
          if (payload === '[DONE]') continue;
          try {
            const parsed = JSON.parse(payload) as {
              choices?: Array<{ delta?: { content?: string } }>;
            };
            const delta = parsed.choices?.[0]?.delta?.content || '';
            if (!delta) continue;
            rawJson += delta;
            const replySoFar = extractPartialReplyFromJson(rawJson);
            if (replySoFar && replySoFar.length > lastPartialReply.length) {
              lastPartialReply = replySoFar;
              yield { partialReply: replySoFar };
            }
          } catch {
            // Ignore malformed SSE fragment
          }
        }
      }

      if (rawJson.trim()) {
        yield { fullJson: rawJson };
        return;
      }
    } catch {
      // Try next model
    }
  }
}

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description: 'Phản hồi tiếng Việt nhẹ nhàng, tự nhiên, không phán xét (2-4 câu).',
    },
    hasIntent: {
      type: Type.BOOLEAN,
      description: 'True nếu có ý định kết nối, nhu cầu đời sống hoặc forceMatch.',
    },
    intent: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        inferred_topic: { type: Type.STRING },
        pace: { type: Type.STRING },
        category: { type: Type.STRING },
        is_collab: { type: Type.BOOLEAN },
        seeking: { type: Type.ARRAY, items: { type: Type.STRING } },
        offering: { type: Type.ARRAY, items: { type: Type.STRING } },
        comfort_tags: { type: Type.ARRAY, items: { type: Type.STRING } },
        implicit_need: { type: Type.STRING },
        icebreaker: { type: Type.STRING },
      },
    },
    life_suggestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          category: { type: Type.STRING },
          title: { type: Type.STRING },
          scenario: { type: Type.STRING },
          fit_reason: { type: Type.STRING },
          suggested_tags: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
    space_suggestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          action: { type: Type.STRING },
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          cta_label: { type: Type.STRING },
        },
      },
    },
  },
  required: ['reply', 'hasIntent'],
};

export async function generateAssistantReply(
  body: AssistantRequestBody
): Promise<AssistantResponsePayload> {
  const {
    effectiveMessage,
    profileTags,
    forceMatch,
    systemInstruction,
    conversationTranscript,
    history,
  } = buildAssistantPromptContext(body);

  // 1. Primary: Groq Direct API (GROQ_API_KEY)
  const groqRaw = await callGroqJson(systemInstruction, effectiveMessage, history);
  if (groqRaw) {
    const parsed = parseJsonSafe<RawAssistantJson>(groqRaw);
    if (parsed && typeof parsed.reply === 'string') {
      return normalizeAssistantOutput(
        parsed,
        effectiveMessage,
        profileTags,
        forceMatch
      );
    }
  }

  // 2. Fallback: Gemini (@google/genai with GEMINI_API_KEY)
  const ai = getGeminiClient();
  if (ai) {
    for (const modelName of ['gemini-3.1-flash-lite', 'gemini-4-hydrogen']) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: conversationTranscript,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: GEMINI_RESPONSE_SCHEMA,
          },
        });
        const parsed = parseJsonSafe<RawAssistantJson>(response.text ?? '');
        if (parsed && typeof parsed.reply === 'string') {
          return normalizeAssistantOutput(
            parsed,
            effectiveMessage,
            profileTags,
            forceMatch
          );
        }
      } catch {
        // Try next model
      }
    }
  }

  return buildSmartFallback(effectiveMessage, profileTags, forceMatch);
}

export async function* streamAssistantReply(
  body: AssistantRequestBody
): AsyncGenerator<AssistantStreamEvent> {
  const {
    effectiveMessage,
    profileTags,
    forceMatch,
    systemInstruction,
    conversationTranscript,
    history,
  } = buildAssistantPromptContext(body);

  // 1. Primary: Groq Direct API SSE streaming
  if (getGroqKey()) {
    for await (const chunk of streamGroqJson(
      systemInstruction,
      effectiveMessage,
      history
    )) {
      if (chunk.partialReply) {
        yield { type: 'partial', reply: chunk.partialReply };
      } else if (chunk.fullJson) {
        const parsed = parseJsonSafe<RawAssistantJson>(chunk.fullJson);
        if (parsed && typeof parsed.reply === 'string') {
          const normalized = normalizeAssistantOutput(
            parsed,
            effectiveMessage,
            profileTags,
            forceMatch
          );
          yield { type: 'done', payload: normalized };
          return;
        }
      }
    }
  }

  // 2. Fallback: Gemini streaming (@google/genai)
  const ai = getGeminiClient();
  if (ai) {
    for (const modelName of ['gemini-3.1-flash-lite', 'gemini-4-hydrogen']) {
      try {
        const stream = await ai.models.generateContentStream({
          model: modelName,
          contents: conversationTranscript,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: GEMINI_RESPONSE_SCHEMA,
          },
        });

        let rawJson = '';
        let lastPartialReply = '';
        for await (const chunk of stream) {
          const piece = chunk.text ?? '';
          if (!piece) continue;
          rawJson += piece;
          const replySoFar = extractPartialReplyFromJson(rawJson);
          if (replySoFar && replySoFar.length > lastPartialReply.length) {
            lastPartialReply = replySoFar;
            yield { type: 'partial', reply: replySoFar };
          }
        }

        const parsed = parseJsonSafe<RawAssistantJson>(rawJson);
        if (parsed && typeof parsed.reply === 'string') {
          const normalized = normalizeAssistantOutput(
            parsed,
            effectiveMessage,
            profileTags,
            forceMatch
          );
          yield { type: 'done', payload: normalized };
          return;
        }
      } catch {
        // Try next model
      }
    }
  }

  const fallback = buildSmartFallback(effectiveMessage, profileTags, forceMatch);
  yield { type: 'partial', reply: fallback.reply };
  yield { type: 'done', payload: fallback };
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

  const prompt = `Hãy viết 3 lời chào mở đầu bằng tiếng Việt tự nhiên, tôn trọng, hoàn toàn không sượng để người dùng "${body.userProfile?.display_name || 'Mình'}" gửi cho "${targetName}" trên mạng xã hội ANDRENNA.
Chủ đề/ý định kết nối: "${topic}" (nhóm: ${category}).
Lý do hợp nhau: "${body.target?.summaryReason || ''}".
Yêu cầu/điều kiện người dùng vừa chọn ở Bước A: ${conditions.length > 0 ? conditions.join('; ') : 'Không có điều kiện thêm'}.

Trả về JSON object có dạng {"drafts": [...]} gồm đúng 3 phần tử theo 3 sắc thái:
1. tone_key: "gentle", tone_label: "Nhẹ nhàng / ít nói"
2. tone_key: "direct_collab", tone_label: "${category === 'collab' || category === 'cowork' ? 'Thẳng vào ý định / collab' : 'Thẳng vào ý định'}"
3. tone_key: "everyday", tone_label: "Thân thiện đời thường"
Mỗi câu chào dài 2-3 câu ngắn, tự nhiên như người Việt nhắn tin thật, lồng ghép khéo léo yêu cầu từ Bước A nếu có.`;

  type RawDrafts =
    | { drafts?: Array<{ tone_key?: string; tone_label?: string; text?: string }> }
    | Array<{ tone_key?: string; tone_label?: string; text?: string }>;

  const mapDrafts = (raw: RawDrafts | null): GreetingDraft[] | null => {
    const arr = Array.isArray(raw) ? raw : raw?.drafts;
    if (!Array.isArray(arr) || arr.length < 2) return null;
    const fallback = buildFallbackGreetings(body);
    return arr.slice(0, 3).map((item, idx) => ({
      id: `greet-ai-${idx + 1}`,
      tone_key:
        item.tone_key === 'gentle' ||
        item.tone_key === 'direct_collab' ||
        item.tone_key === 'everyday'
          ? item.tone_key
          : fallback[idx]?.tone_key || 'gentle',
      tone_label: item.tone_label || fallback[idx]?.tone_label || 'Nhẹ nhàng',
      text: item.text || fallback[idx]?.text || '',
    }));
  };

  // 1. Primary: Groq Direct API
  const groqRaw = await callGroqJson(
    'Bạn là trợ lý viết lời chào tiếng Việt tự nhiên, tinh tế. Chỉ trả về JSON hợp lệ.',
    prompt
  );
  if (groqRaw) {
    const mapped = mapDrafts(parseJsonSafe<RawDrafts>(groqRaw));
    if (mapped) return mapped;
  }

  // 2. Fallback: Gemini (@google/genai)
  const ai = getGeminiClient();
  if (ai) {
    const schema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          tone_key: { type: Type.STRING },
          tone_label: { type: Type.STRING },
          text: { type: Type.STRING },
        },
        required: ['tone_key', 'tone_label', 'text'],
      },
    };
    for (const modelName of ['gemini-3.1-flash-lite', 'gemini-4-hydrogen']) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: schema,
          },
        });
        const mapped = mapDrafts(parseJsonSafe<RawDrafts>(response.text ?? ''));
        if (mapped) return mapped;
      } catch {
        // Fallback
      }
    }
  }

  return buildFallbackGreetings(body);
}

export async function generateHomeTitle(params: {
  displayName?: string;
  comfortTags?: string[];
  hour?: number;
}): Promise<string> {
  const fallback = buildFallbackHomeTitle(params.displayName, params.hour);
  const hour = typeof params.hour === 'number' ? params.hour : new Date().getHours();
  const prompt = `Viết đúng 1 câu tiêu đề mở đầu thật ngắn (8 đến 14 từ) bằng tiếng Việt tự nhiên, nhẹ nhàng, không phán xét để chào "${params.displayName || 'bạn'}" khi mở trang chủ ANDRENNA AI lúc ${hour} giờ. Nhãn thoải mái của bạn ấy: ${(params.comfortTags || []).join(', ') || 'nhắn chữ nhẹ nhàng'}. Mục đích: khơi gợi bạn ấy gõ ý định, tâm trạng hoặc nhu cầu kết nối hiện tại. Chỉ trả về đúng 1 câu văn bản thuần, không ngoặc kép, không emoji.`;

  // 1. Primary: Groq Direct API
  const groqText = await callGroqText(prompt);
  if (groqText) {
    const cleaned = groqText.replace(/^["'“”]+|["'“”]+$/g, '').trim();
    if (cleaned && cleaned.length >= 12 && cleaned.length <= 120) {
      return cleaned;
    }
  }

  // 2. Fallback: Gemini (@google/genai)
  const ai = getGeminiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
      });
      const text = (response.text ?? '').trim().replace(/^["'“”]+|["'“”]+$/g, '');
      if (text && text.length >= 12 && text.length <= 120) {
        return text;
      }
    } catch {
      // Use calm fallback title
    }
  }

  return fallback;
}
