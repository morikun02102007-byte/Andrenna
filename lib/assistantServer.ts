import { GoogleGenAI, Type } from '@google/genai';
import {
  buildFallbackGreetings,
  buildFallbackHomeTitle,
  buildLifeSuggestionsForCategory,
  buildSmartFallback,
  buildSmartFollowUps,
  buildSpaceSuggestions,
  detectLifeCategory,
  type AssistantResponsePayload,
  type GreetingRequestBody,
  type InferredIntentPayload,
} from '../src/lib/assistantFallback.ts';
import type {
  AndrennaModeId,
  DifyCardItem,
  DifyIntentSection,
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
  model?: AndrennaModeId | string;
  reasoningEnabled?: boolean;
  difyApiKey?: string;
  difyApiUrl?: string;
  conversation_id?: string | null;
  user?: string;
  language?: string;
}

export type AssistantStreamEvent =
  | { type: 'thinking'; thinking: string }
  | { type: 'partial'; reply: string }
  | { type: 'done'; payload: AssistantResponsePayload };

interface RawDifyCardInput {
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

interface RawDifyIntentSectionInput {
  id?: string;
  section_title?: string;
  title?: string;
  section_type?: string;
  type?: string;
  cards?: RawDifyCardInput[];
}

interface RawAssistantJson {
  reply?: string;
  thinking?: string | null;
  follow_ups?: string[];
  hasIntent?: boolean;
  intent?: Partial<InferredIntentPayload> | null;
  life_suggestions?: Array<Partial<LifeNeedSuggestion>>;
  space_suggestions?: Array<Partial<SpaceSuggestion>>;
  intent_sections?: RawDifyIntentSectionInput[];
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

const VALID_MODES = new Set<string>(['companion', 'deep_reasoning', 'intent_iseo']);

const DIFY_DEFAULT_ENDPOINT = 'https://api.dify.ai/v1';
const USER_PROVIDED_DIFY_KEY = 'app-PRFugELl6EISasTiMUqB0TCK';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function resolveDifyKey(customKey?: string): string {
  const candidate = (customKey || process.env.DIFY_API_KEY || '').trim();
  if (!candidate || candidate === 'MY_DIFY_API_KEY') {
    return USER_PROVIDED_DIFY_KEY;
  }
  return candidate;
}

export function resolveDifyEndpoint(customUrl?: string): string {
  const url = (customUrl || process.env.DIFY_API_URL || '').trim();
  if (!url || url === 'MY_DIFY_API_URL') return DIFY_DEFAULT_ENDPOINT;
  return url.replace(/\/+$/, '');
}

function resolveRequestedMode(requested?: string): AndrennaModeId {
  const trimmed = (requested || '').trim();
  if (trimmed && VALID_MODES.has(trimmed)) {
    return trimmed as AndrennaModeId;
  }
  return 'companion';
}

function sanitizeDifyConversationId(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  return UUID_REGEX.test(trimmed) ? trimmed : '';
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

function extractThinkAndRest(rawText: string): {
  thinking: string;
  rest: string;
  thinkClosed: boolean;
} {
  const text = rawText || '';
  const openIdx = text.indexOf('<think>');
  if (openIdx === -1) {
    return { thinking: '', rest: text, thinkClosed: true };
  }

  const thinkChunks: string[] = [];
  let rest = text.slice(0, openIdx);
  let cursor = openIdx;
  let thinkClosed = true;

  while (cursor < text.length) {
    const start = text.indexOf('<think>', cursor);
    if (start === -1) {
      rest += text.slice(cursor);
      break;
    }
    rest += text.slice(cursor, start);
    const contentStart = start + '<think>'.length;
    const end = text.indexOf('</think>', contentStart);
    if (end === -1) {
      thinkChunks.push(text.slice(contentStart));
      thinkClosed = false;
      cursor = text.length;
      break;
    }
    thinkChunks.push(text.slice(contentStart, end));
    cursor = end + '</think>'.length;
  }

  return {
    thinking: thinkChunks.join('\n\n').trim(),
    rest: rest.trim(),
    thinkClosed,
  };
}

function stripAnyThinkTags(text: string): string {
  return text.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, '').trim();
}

/**
 * Extracts a JSON object from fenced ```json ... ``` blocks or raw balanced braces,
 * AND returns the natural prose with the JSON block cleanly stripped out.
 */
function extractJsonAndStripFromProse<T>(raw: string): {
  parsed: T | null;
  proseWithoutJson: string;
} {
  const text = raw || '';

  // 1. Prefer fenced ```json ... ``` or ``` ... ``` blocks (common in Dify LLM outputs)
  const fencedRegex = /```(?:json)?\s*(\{[\s\S]*?\})\s*```/gi;
  let match: RegExpExecArray | null = null;
  let lastParsed: T | null = null;
  let cleanedProse = text;

  while ((match = fencedRegex.exec(text)) !== null) {
    try {
      const candidate = JSON.parse(match[1]) as T;
      lastParsed = candidate;
      cleanedProse = cleanedProse.replace(match[0], '').trim();
    } catch {
      // Ignore non-JSON code block
    }
  }

  if (lastParsed) {
    return { parsed: lastParsed, proseWithoutJson: cleanedProse };
  }

  // 2. Fallback: find balanced {...} object in raw string
  const firstBrace = text.indexOf('{');
  if (firstBrace === -1) {
    return { parsed: null, proseWithoutJson: text.trim() };
  }

  let depth = 0;
  let inString = false;
  let escaped = false;
  let endBrace = -1;

  for (let i = firstBrace; i < text.length; i++) {
    const ch = text[i];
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
    const jsonCandidate = text.slice(firstBrace, endBrace + 1);
    try {
      const parsedObj = JSON.parse(jsonCandidate) as T;
      const before = text.slice(0, firstBrace).trim();
      const after = text.slice(endBrace + 1).trim();
      const remainingProse = [before, after].filter(Boolean).join('\n\n').trim();
      return { parsed: parsedObj, proseWithoutJson: remainingProse };
    } catch {
      // Not valid JSON
    }
  }

  return { parsed: null, proseWithoutJson: text.trim() };
}

function parseJsonSafe<T>(rawText: string): T | null {
  const { parsed } = extractJsonAndStripFromProse<T>(rawText);
  return parsed;
}

function extractPartialReplyFromJson(rawJson: string): string | null {
  const match = /"reply"\s*:\s*"/.exec(rawJson);
  if (!match) return null;
  let i = match.index + match[0].length;
  let out = '';

  while (i < rawJson.length) {
    const ch = rawJson[i];
    if (ch === '"') {
      return stripAnyThinkTags(out);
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
  return stripAnyThinkTags(out);
}

function buildAssistantPromptContext(body: AssistantRequestBody) {
  const message = (body.message || '').trim();
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
  const profileTags = Array.isArray(body.profile?.comfort_tags)
    ? body.profile!.comfort_tags
    : [];
  const displayName = body.profile?.display_name || 'bạn';
  const forceMatch = Boolean(body.forceMatch);
  const requestedMode = resolveRequestedMode(body.model);
  const wantsThinking =
    Boolean(body.reasoningEnabled) || requestedMode === 'deep_reasoning';

  const effectiveMessage =
    message ||
    (forceMatch
      ? 'Giúp mình tìm một kết nối 1-1 nhẹ nhàng, cùng tần số dựa trên nhãn thoải mái của mình.'
      : 'Xin chào');

  const systemInstruction = `Bạn là AI Assistant của ANDRENNA — mạng xã hội tối giản, ưu tiên giao tiếp bằng chữ.
Hãy trả lời bằng tiếng Việt tự nhiên, dịu nhẹ, tôn trọng, dài 2–4 câu.
${wantsThinking ? 'Viết suy luận ngắn gọn trong <think>...</think> trước khi trả lời.' : ''}
Trả về JSON hợp lệ với "reply", "hasIntent", "intent", "life_suggestions", "space_suggestions", "follow_ups".
Thành viên: "${displayName}", nhãn thoải mái: [${profileTags.join(', ')}].`;

  const conversationTranscript = [
    ...history.map((h) => `${h.role === 'user' ? 'Thành viên' : 'AI Assistant'}: ${h.content}`),
    `Thành viên: ${effectiveMessage}`,
  ].join('\n');

  return {
    effectiveMessage,
    profileTags,
    forceMatch,
    requestedMode,
    wantsThinking,
    systemInstruction,
    conversationTranscript,
    history,
  };
}

function normalizeDifySections(
  rawSections?: RawDifyIntentSectionInput[]
): DifyIntentSection[] {
  if (!Array.isArray(rawSections)) return [];

  return rawSections
    .map((sec, sIdx): DifyIntentSection | null => {
      const title = (sec.section_title || sec.title || '').trim();
      const sectionType = (sec.section_type || sec.type || 'general').trim();
      const rawCards = Array.isArray(sec.cards) ? sec.cards : [];

      const cards: DifyCardItem[] = rawCards
        .map((c, cIdx): DifyCardItem | null => {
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
            id: c.id || `dify-card-${sIdx}-${cIdx}`,
            title: cardTitle || 'Gợi ý kết nối',
            subtitle: (c.subtitle || (c.handle ? `@${c.handle}` : '') || '').trim() || undefined,
            description: cardDesc,
            reason: (c.reason || c.fit_reason || c.match_reason || '').trim() || undefined,
            tags: tags.filter((t): t is string => typeof t === 'string' && Boolean(t.trim())).slice(0, 4),
            score: typeof c.score === 'number' ? c.score : typeof c.match_score === 'number' ? c.match_score : undefined,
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
        .filter((c): c is DifyCardItem => c !== null);

      if (cards.length === 0) return null;

      return {
        id: sec.id || `dify-sec-${sIdx}`,
        section_title: title || 'Gợi ý từ Andrenna',
        section_type: sectionType,
        cards,
      };
    })
    .filter((s): s is DifyIntentSection => s !== null);
}

function normalizeAssistantOutput(
  parsed: RawAssistantJson,
  proseReply: string,
  effectiveMessage: string,
  profileTags: string[],
  forceMatch: boolean,
  options: {
    extractedThinking?: string;
    wantsThinking: boolean;
    modelUsed: string;
    conversationId?: string | null;
    extraFollowUps?: string[];
  }
): AssistantResponsePayload {
  const difySections = normalizeDifySections(parsed.intent_sections);
  const hasSectionsSignal =
    Array.isArray(parsed.intent_sections) && parsed.intent_sections.length > 0;

  const detectedCat = detectLifeCategory(effectiveMessage);
  const resolvedCategory: IntentDomainCategory =
    parsed.intent?.category &&
    VALID_CATEGORIES.includes(parsed.intent.category as IntentDomainCategory)
      ? (parsed.intent.category as IntentDomainCategory)
      : detectedCat;

  const isCollab = Boolean(
    parsed.intent?.is_collab ??
      (resolvedCategory === 'collab' || resolvedCategory === 'cowork')
  );

  const hasIntent = Boolean(
    parsed.hasIntent ||
      forceMatch ||
      hasSectionsSignal ||
      options.modelUsed.includes('intent_iseo') ||
      effectiveMessage.trim().length > 10
  );

  const paceValue: 'gentle' | 'slow' | 'open' =
    parsed.intent?.pace === 'slow' || parsed.intent?.pace === 'open'
      ? parsed.intent.pace
      : 'gentle';

  const topic =
    parsed.intent?.inferred_topic ||
    buildSmartFallback(effectiveMessage, profileTags, forceMatch).intent?.inferred_topic ||
    'Kết nối 1-1 nhẹ nhàng';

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
        inferred_topic: topic,
        pace: paceValue,
        category: resolvedCategory,
        is_collab: isCollab,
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

  const rawReplySource = (parsed.reply || proseReply || '').trim();
  const replySplit = extractThinkAndRest(rawReplySource);
  const cleanReply =
    replySplit.rest ||
    buildSmartFallback(effectiveMessage, profileTags, forceMatch).reply;

  const combinedThinking = [
    options.extractedThinking?.trim() || '',
    replySplit.thinking.trim(),
    typeof parsed.thinking === 'string' ? parsed.thinking.trim() : '',
  ]
    .filter(Boolean)
    .join('\n\n')
    .trim();

  const fallbackThinking = options.wantsThinking
    ? buildSmartFallback(effectiveMessage, profileTags, forceMatch, {
        reasoningEnabled: true,
        modelId: options.modelUsed,
      }).thinking
    : null;

  const candidateFollowUps = [
    ...(Array.isArray(parsed.follow_ups) ? parsed.follow_ups : []),
    ...(Array.isArray(options.extraFollowUps) ? options.extraFollowUps : []),
  ]
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length >= 4 && item.length <= 120);

  const uniqueFollowUps = Array.from(new Set(candidateFollowUps));
  const followUps =
    uniqueFollowUps.length >= 2
      ? uniqueFollowUps.slice(0, 3)
      : uniqueFollowUps.length === 1
        ? [
            ...uniqueFollowUps,
            ...buildSmartFollowUps(resolvedCategory, topic, isCollab),
          ].slice(0, 3)
        : buildSmartFollowUps(resolvedCategory, topic, isCollab);

  return {
    reply: cleanReply,
    thinking: combinedThinking || fallbackThinking || null,
    follow_ups: followUps,
    model_used: options.modelUsed,
    conversation_id: options.conversationId ?? null,
    hasIntent,
    intent: intentPayload,
    life_suggestions: lifeSuggestions,
    space_suggestions: spaceSuggestions,
    dify_sections: difySections.length > 0 ? difySections : undefined,
  };
}

function buildResponseFromDifyOrAiOutput(
  rawContent: string,
  rawReasoning: string,
  effectiveMessage: string,
  profileTags: string[],
  forceMatch: boolean,
  options: {
    wantsThinking: boolean;
    modelUsed: string;
    conversationId?: string | null;
    extraFollowUps?: string[];
  }
): AssistantResponsePayload {
  const { thinking: tagThinking, rest } = extractThinkAndRest(rawContent);
  const combinedThinking = [rawReasoning.trim(), tagThinking.trim()]
    .filter(Boolean)
    .join('\n\n')
    .trim();

  // Extract fenced ```json ... ``` or embedded {...} JSON while cleanly stripping it from prose
  const { parsed, proseWithoutJson } =
    extractJsonAndStripFromProse<RawAssistantJson>(rest);

  if (parsed) {
    return normalizeAssistantOutput(
      parsed,
      proseWithoutJson,
      effectiveMessage,
      profileTags,
      forceMatch,
      {
        extractedThinking: combinedThinking,
        wantsThinking: options.wantsThinking,
        modelUsed: options.modelUsed,
        conversationId: options.conversationId,
        extraFollowUps: options.extraFollowUps,
      }
    );
  }

  // Pure natural text output without any JSON block
  const finalReply =
    proseWithoutJson ||
    buildSmartFallback(effectiveMessage, profileTags, forceMatch).reply;

  const category = detectLifeCategory(effectiveMessage);
  const isCollab = category === 'collab' || category === 'cowork';
  const hasIntent = forceMatch || effectiveMessage.length > 8;

  const fallback = buildSmartFallback(effectiveMessage, profileTags, forceMatch, {
    reasoningEnabled: options.wantsThinking,
    modelId: options.modelUsed,
  });

  const extra = (options.extraFollowUps || [])
    .map((f) => f.trim())
    .filter((f) => f.length >= 4 && f.length <= 120);

  return {
    reply: finalReply,
    thinking: combinedThinking || (options.wantsThinking ? fallback.thinking : null),
    follow_ups:
      extra.length >= 2
        ? extra.slice(0, 3)
        : buildSmartFollowUps(category, fallback.intent?.inferred_topic, isCollab),
    model_used: options.modelUsed,
    conversation_id: options.conversationId ?? null,
    hasIntent,
    intent: hasIntent ? fallback.intent : null,
    life_suggestions: hasIntent
      ? buildLifeSuggestionsForCategory(category, profileTags)
      : [],
    space_suggestions: hasIntent ? buildSpaceSuggestions(category) : [],
  };
}

interface DifyCallSuccess {
  ok: true;
  content: string;
  reasoning: string;
  modelUsed: string;
  conversationId?: string;
  suggestedQuestions?: string[];
}

interface DifyCallError {
  ok: false;
  errorMessage: string;
}

async function fetchDifySuggestedQuestions(
  endpointBase: string,
  difyKey: string,
  messageId: string,
  userIdentifier: string
): Promise<string[]> {
  try {
    const res = await fetch(
      `${endpointBase}/messages/${encodeURIComponent(messageId)}/suggested?user=${encodeURIComponent(userIdentifier)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${difyKey}`,
          'Content-Type': 'application/json',
        },
      }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { data?: string[] };
    return Array.isArray(data.data)
      ? data.data.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

async function callDifyAssistant(params: {
  message: string;
  mode: AndrennaModeId;
  wantsThinking: boolean;
  difyKey: string;
  difyUrl?: string;
  conversationId?: string | null;
  userIdentifier?: string;
  language?: string;
}): Promise<DifyCallSuccess | DifyCallError> {
  const difyKey = params.difyKey;
  if (!difyKey) {
    return {
      ok: false,
      errorMessage:
        'Chưa cấu hình DIFY_API_KEY nên chưa thể kết nối tới trợ lý Dify.ai.',
    };
  }

  const endpointBase = resolveDifyEndpoint(params.difyUrl);
  const endpoint = `${endpointBase}/chat-messages`;
  const userIdentifier = (params.userIdentifier || 'andrenna-anon-user').trim();
  const validConversationId = sanitizeDifyConversationId(params.conversationId);
  const targetLang = (params.language || 'vi').trim().toLowerCase();

  const performRequest = async (convId: string) => {
    return fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${difyKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: {
          mode: params.mode || 'companion',
          deep_reasoning: params.wantsThinking ? 'true' : 'false',
          platform_context: 'Andrenna Intent Social Native Platform',
          language: targetLang,
        },
        query: params.message,
        response_mode: 'blocking',
        conversation_id: convId,
        user: userIdentifier,
      }),
    });
  };

  try {
    let response = await performRequest(validConversationId);

    // If a stored Dify conversation expired or doesn't exist, retry fresh cleanly
    if (response.status === 404 && validConversationId) {
      response = await performRequest('');
    }

    if (!response.ok) {
      let detail = `Mã lỗi ${response.status}`;
      try {
        const errBody = (await response.json()) as { message?: string; code?: string };
        if (response.status === 401 || response.status === 403) {
          detail = 'DIFY_API_KEY không hợp lệ hoặc đã hết quyền truy cập.';
        } else if (response.status === 429) {
          detail = 'Dify.ai đang tạm giới hạn lượt gọi, bạn đợi một chút rồi thử lại nhé.';
        } else if (errBody?.message) {
          detail = `Dify phản hồi lỗi (${response.status}): ${errBody.message}`;
        }
      } catch {
        // Keep status message
      }
      return { ok: false, errorMessage: detail };
    }

    const data = (await response.json()) as {
      id?: string;
      message_id?: string;
      answer?: string;
      conversation_id?: string;
      metadata?: {
        reasoning?: {
          llm?: string;
        };
      };
    };

    const answer = (data.answer || '').trim();
    const metadataReasoning = (data.metadata?.reasoning?.llm || '').trim();
    const { thinking: tagThinking } = extractThinkAndRest(answer);
    const combinedReasoning = [metadataReasoning, tagThinking]
      .filter(Boolean)
      .join('\n\n')
      .trim();

    if (!answer && !combinedReasoning) {
      return {
        ok: false,
        errorMessage: 'Dify.ai chưa trả về nội dung phản hồi cho tin nhắn này.',
      };
    }

    let suggestedQuestions: string[] = [];
    const messageId = data.message_id || data.id;
    if (messageId && !answer.includes('"follow_ups"')) {
      suggestedQuestions = await fetchDifySuggestedQuestions(
        endpointBase,
        difyKey,
        messageId,
        userIdentifier
      );
    }

    return {
      ok: true,
      content: answer,
      reasoning: combinedReasoning,
      modelUsed: params.mode || 'companion',
      conversationId: data.conversation_id,
      suggestedQuestions,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : '';
    return {
      ok: false,
      errorMessage: errMsg
        ? `Không thể kết nối tới Dify.ai (${errMsg}).`
        : 'Không thể kết nối tới máy chủ Dify.ai lúc này.',
    };
  }
}

async function callDifyText(
  prompt: string,
  userIdentifier = 'andrenna-system-helper',
  customKey?: string,
  customUrl?: string
): Promise<string | null> {
  const difyKey = resolveDifyKey(customKey);
  if (!difyKey) return null;

  const result = await callDifyAssistant({
    message: prompt,
    mode: 'companion',
    wantsThinking: false,
    difyKey,
    difyUrl: customUrl,
    conversationId: '',
    userIdentifier,
  });

  if (!result.ok || !result.content) return null;
  const { proseWithoutJson } = extractJsonAndStripFromProse<unknown>(
    stripAnyThinkTags(result.content)
  );
  return proseWithoutJson || stripAnyThinkTags(result.content);
}

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description: 'Phản hồi tiếng Việt nhẹ nhàng, tự nhiên, không phán xét (2-4 câu).',
    },
    thinking: {
      type: Type.STRING,
      nullable: true,
      description: 'Quá trình phân tích nội tâm & ý định ngắn gọn (2-4 câu tiếng Việt) khi bật suy luận.',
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
    follow_ups: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 gợi ý câu trả lời tiếp nối ngắn gọn cho người dùng.',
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
    requestedMode,
    wantsThinking,
    systemInstruction,
    conversationTranscript,
  } = buildAssistantPromptContext(body);

  const difyKey = resolveDifyKey(body.difyApiKey);

  // 1. Primary: Dify.ai Chat Messages API (blocking mode for clean JSON Card Section parsing)
  const difyResult = await callDifyAssistant({
    message: effectiveMessage,
    mode: requestedMode,
    wantsThinking,
    difyKey,
    difyUrl: body.difyApiUrl,
    conversationId: body.conversation_id,
    userIdentifier: body.user,
    language: body.language,
  });

  if (difyResult.ok) {
    return buildResponseFromDifyOrAiOutput(
      difyResult.content,
      difyResult.reasoning,
      effectiveMessage,
      profileTags,
      forceMatch,
      {
        wantsThinking,
        modelUsed: difyResult.modelUsed,
        conversationId: difyResult.conversationId,
        extraFollowUps: difyResult.suggestedQuestions,
      }
    );
  }

  // 2. Optional Fallback: Gemini (@google/genai) if configured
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
        const text = response.text ?? '';
        if (text) {
          return buildResponseFromDifyOrAiOutput(
            text,
            '',
            effectiveMessage,
            profileTags,
            forceMatch,
            {
              wantsThinking,
              modelUsed: requestedMode,
            }
          );
        }
      } catch {
        // Try next model
      }
    }
  }

  // 3. Resilient safe local response + friendly Vietnamese Dify error notice
  const fallback = buildSmartFallback(effectiveMessage, profileTags, forceMatch, {
    reasoningEnabled: wantsThinking,
    modelId: requestedMode,
  });
  return {
    ...fallback,
    error_notice: difyResult.errorMessage,
  };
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

  const langMap: Record<string, string> = {
    en: 'English',
    es: 'Spanish (Español)',
    cn: 'Simplified Chinese (中文)',
    jp: 'Japanese (日本語)',
    kr: 'Korean (한국어)',
    vi: 'Vietnamese (Tiếng Việt)',
  };
  const targetLangLabel = langMap[body.language || 'vi'] || langMap.vi;

  const prompt = `Hãy viết 3 lời chào mở đầu bằng ngôn ngữ ${targetLangLabel} thật tự nhiên, tôn trọng, hoàn toàn không sượng để người dùng "${body.userProfile?.display_name || 'Mình'}" gửi cho "${targetName}" trên mạng xã hội ANDRENNA.
Chủ đề/ý định kết nối: "${topic}" (nhóm: ${category}).
Lý do hợp nhau: "${body.target?.summaryReason || ''}".
Yêu cầu/điều kiện người dùng vừa chọn ở Bước A: ${conditions.length > 0 ? conditions.join('; ') : 'Không có điều kiện thêm'}.

Trả về JSON object có dạng {"drafts": [...]} gồm đúng 3 phần tử theo 3 sắc thái:
1. tone_key: "gentle", tone_label: "Nhẹ nhàng / ít nói"
2. tone_key: "direct_collab", tone_label: "${category === 'collab' || category === 'cowork' ? 'Thẳng vào ý định / collab' : 'Thẳng vào ý định'}"
3. tone_key: "everyday", tone_label: "Thân thiện đời thường"
Mỗi câu chào dài 2-3 câu ngắn, tự nhiên theo đúng ngôn ngữ ${targetLangLabel}, lồng ghép khéo léo yêu cầu từ Bước A nếu có.`;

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

  // 1. Primary: Dify.ai Chat Messages API
  const difyKey = resolveDifyKey();
  if (difyKey) {
    const difyRes = await callDifyAssistant({
      message: prompt,
      mode: 'companion',
      wantsThinking: false,
      difyKey,
      conversationId: '',
      userIdentifier: body.user || 'andrenna-greeting-helper',
      language: body.language,
    });
    if (difyRes.ok && difyRes.content) {
      const mapped = mapDrafts(parseJsonSafe<RawDrafts>(difyRes.content));
      if (mapped) return mapped;
    }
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

function resolveLanguageName(code?: string): string {
  switch ((code || 'vi').toLowerCase()) {
    case 'en':
      return 'English';
    case 'es':
      return 'Spanish (Español)';
    case 'cn':
      return 'Simplified Chinese (简体中文)';
    case 'jp':
      return 'Japanese (日本語)';
    case 'kr':
      return 'Korean (한국어)';
    default:
      return 'Vietnamese (tiếng Việt)';
  }
}

export async function generateHomeTitle(params: {
  displayName?: string;
  comfortTags?: string[];
  hour?: number;
  language?: string;
}): Promise<string> {
  const fallback = buildFallbackHomeTitle(params.displayName, params.hour, params.language);
  const hour = typeof params.hour === 'number' ? params.hour : new Date().getHours();
  const langName = resolveLanguageName(params.language);
  const prompt = `Write exactly 1 short, calm, non-judgmental welcome headline (8 to 14 words) in natural ${langName} to greet "${params.displayName || 'friend'}" when opening ANDRENNA AI at hour ${hour}. Comfort tags: ${(params.comfortTags || []).join(', ') || 'gentle text chat'}. Purpose: gently invite them to type their current intent, mood, or desired connection. Return ONLY 1 plain text sentence in ${langName}, no quotation marks, no emoji.`;

  // 1. Primary: Dify.ai Chat Messages API
  const difyText = await callDifyText(prompt, 'andrenna-home-title');
  if (difyText) {
    const cleaned = difyText
      .split('\n')[0]
      .replace(/^["'“”]+|["'“”]+$/g, '')
      .trim();
    if (cleaned && cleaned.length >= 8 && cleaned.length <= 140) {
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
      if (text && text.length >= 8 && text.length <= 140) {
        return text;
      }
    } catch {
      // Use calm fallback title
    }
  }

  return fallback;
}
