import {
  DEFAULT_GROQ_MODEL_ID,
  GROQ_SUPPORTED_MODELS,
  type GroqModelOption,
} from '../src/types/andrenna.ts';

const GROQ_API_BASE = 'https://api.groq.com/openai/v1';

const GROQ_FRIENDLY_META: Record<
  string,
  { label: string; description: string; isDefault?: boolean; isReasoning?: boolean }
> = {
  'llama-3.3-70b-versatile': {
    label: 'llama-3.3-70b-versatile',
    description: 'Mặc định — Cân bằng & chất lượng cao (Groq.com)',
    isDefault: true,
  },
  'llama-3.1-8b-instant': {
    label: 'llama-3.1-8b-instant',
    description: 'Phản hồi siêu nhanh (Groq.com)',
  },
  'openai/gpt-oss-120b': {
    label: 'openai/gpt-oss-120b',
    description: 'Model suy luận cỡ lớn trên Groq.com',
    isReasoning: true,
  },
  'openai/gpt-oss-20b': {
    label: 'openai/gpt-oss-20b',
    description: 'Model suy luận gọn nhẹ trên Groq.com',
    isReasoning: true,
  },
  'qwen/qwen3.8-27b': {
    label: 'qwen/qwen3.8-27b',
    description: 'Diễn đạt tiếng Việt tự nhiên trên Groq.com',
    isReasoning: true,
  },
};

let cachedLiveModels: { expiresAt: number; ids: string[]; options: GroqModelOption[] } | null = null;

export function getGroqApiKey(): string {
  const raw = (
    process.env.GROQ_API_KEY ||
    process.env.VITE_GROQ_API_KEY ||
    process.env.NEXT_PUBLIC_GROQ_API_KEY ||
    ''
  ).trim();
  if (!raw || raw.startsWith('MY_')) return '';
  return raw;
}

export function isGroqReasoningModel(modelId: string): boolean {
  const lower = modelId.toLowerCase();
  return (
    lower.includes('gpt-oss') ||
    lower.includes('qwen') ||
    lower.includes('minimax') ||
    lower.includes('muse-spark') ||
    lower.includes('r1')
  );
}

export function extractThinkAndRest(rawText: string): {
  thinking: string;
  rest: string;
} {
  const text = rawText || '';
  const thinkChunks: string[] = [];
  const rest = text
    .replace(/<think>([\s\S]*?)(?:<\/think>|$)/gi, (_m, inner: string) => {
      if (inner && inner.trim()) thinkChunks.push(inner.trim());
      return '';
    })
    .trim();

  return {
    thinking: thinkChunks.join('\n\n').trim(),
    rest,
  };
}

export function extractJsonAndProse<T>(rawText: string): {
  parsed: T | null;
  thinking: string;
  proseWithoutJson: string;
} {
  const { thinking, rest } = extractThinkAndRest(rawText);
  if (!rest) {
    return { parsed: null, thinking, proseWithoutJson: '' };
  }

  const fencedRegex = /```(?:json)?\s*(\{[\s\S]*?\})\s*```/gi;
  let match: RegExpExecArray | null = null;
  let lastParsed: T | null = null;
  let cleanedProse = rest;

  while ((match = fencedRegex.exec(rest)) !== null) {
    try {
      const candidate = JSON.parse(match[1]) as T;
      lastParsed = candidate;
      cleanedProse = cleanedProse.replace(match[0], '').trim();
    } catch {
      // Ignore malformed fenced block
    }
  }

  if (lastParsed) {
    return { parsed: lastParsed, thinking, proseWithoutJson: cleanedProse };
  }

  const firstBrace = rest.indexOf('{');
  if (firstBrace === -1) {
    return { parsed: null, thinking, proseWithoutJson: rest.trim() };
  }

  let depth = 0;
  let inString = false;
  let escaped = false;
  let endBrace = -1;

  for (let i = firstBrace; i < rest.length; i++) {
    const ch = rest[i];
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
      const parsedObj = JSON.parse(rest.slice(firstBrace, endBrace + 1)) as T;
      const before = rest.slice(0, firstBrace).trim();
      const after = rest.slice(endBrace + 1).trim();
      const remainingProse = [before, after].filter(Boolean).join('\n\n').trim();
      return { parsed: parsedObj, thinking, proseWithoutJson: remainingProse };
    } catch {
      // Not valid JSON
    }
  }

  return { parsed: null, thinking, proseWithoutJson: rest.trim() };
}

async function fetchLiveGroqCatalog(): Promise<{
  ids: string[];
  options: GroqModelOption[];
}> {
  const now = Date.now();
  if (cachedLiveModels && cachedLiveModels.expiresAt > now) {
    return { ids: cachedLiveModels.ids, options: cachedLiveModels.options };
  }

  const groqKey = getGroqApiKey();
  if (!groqKey) {
    return { ids: [], options: GROQ_SUPPORTED_MODELS };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${GROQ_API_BASE}/models`, {
      headers: {
        Authorization: `Bearer ${groqKey}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return { ids: [], options: GROQ_SUPPORTED_MODELS };
    }

    const json = (await res.json()) as {
      data?: Array<{ id?: string; owned_by?: string; active?: boolean }>;
    };

    const excludedPatterns = ['whisper', 'tts', 'guard', 'playai', 'orpheus', 'safeguard'];
    const liveChatModels = (json.data || []).filter((m) => {
      if (!m.id || m.active === false) return false;
      const lower = m.id.toLowerCase();
      return !excludedPatterns.some((pat) => lower.includes(pat));
    });

    const liveIds = liveChatModels.map((m) => m.id!);

    // Prioritize allam-2-7b at the very end because its Vietnamese JSON output can be weak
    const orderedLiveIds = [
      ...liveIds.filter((id) => !id.toLowerCase().includes('allam')),
      ...liveIds.filter((id) => id.toLowerCase().includes('allam')),
    ];

    const mergedMap = new Map<string, GroqModelOption>();

    // Always lead with the requested Groq default + fast models first
    for (const curated of GROQ_SUPPORTED_MODELS) {
      mergedMap.set(curated.id, curated);
    }

    // Add any other live reasoning/chat models exposed by this Groq account
    for (const id of orderedLiveIds) {
      if (mergedMap.has(id)) continue;
      if (id.toLowerCase().includes('allam')) continue;
      const meta = GROQ_FRIENDLY_META[id];
      mergedMap.set(id, {
        id,
        label: meta?.label || id,
        description: meta?.description || 'Model khả dụng trên Groq.com',
        isDefault: meta?.isDefault,
        isReasoning: meta?.isReasoning ?? isGroqReasoningModel(id),
      });
    }

    const options = Array.from(mergedMap.values());
    cachedLiveModels = {
      expiresAt: now + 5 * 60 * 1000,
      ids: orderedLiveIds,
      options,
    };

    return { ids: orderedLiveIds, options };
  } catch {
    return { ids: [], options: GROQ_SUPPORTED_MODELS };
  }
}

export async function listGroqSupportedModels(): Promise<GroqModelOption[]> {
  const { options } = await fetchLiveGroqCatalog();
  return options;
}

export async function getGroqConnectionStatus(): Promise<{
  configured: boolean;
  connected: boolean;
  defaultModel: string;
  modelCount: number;
  message: string;
}> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    return {
      configured: false,
      connected: false,
      defaultModel: DEFAULT_GROQ_MODEL_ID,
      modelCount: 0,
      message:
        'Chưa cấu hình GROQ_API_KEY. Vui lòng thiết lập GROQ_API_KEY trong Settings > Secrets để sử dụng Groq.com.',
    };
  }

  try {
    const res = await fetch(`${GROQ_API_BASE}/models`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });
    if (!res.ok) {
      return {
        configured: true,
        connected: false,
        defaultModel: DEFAULT_GROQ_MODEL_ID,
        modelCount: 0,
        message:
          res.status === 401 || res.status === 403
            ? 'GROQ_API_KEY không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại khóa Groq.com.'
            : `Không thể xác thực kết nối tới Groq.com (mã ${res.status}).`,
      };
    }
    const { ids } = await fetchLiveGroqCatalog();
    return {
      configured: true,
      connected: true,
      defaultModel: DEFAULT_GROQ_MODEL_ID,
      modelCount: ids.length,
      message: 'Đã kết nối thành công tới Groq.com.',
    };
  } catch {
    return {
      configured: true,
      connected: false,
      defaultModel: DEFAULT_GROQ_MODEL_ID,
      modelCount: 0,
      message: 'Không thể kết nối mạng tới máy chủ Groq.com lúc này.',
    };
  }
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

export interface GroqCompletionOptions {
  requestedModel?: string;
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  jsonMode?: boolean;
  temperature?: number;
  maxTokens?: number;
  reasoningEffort?: 'low' | 'medium' | 'high';
}

export interface GroqCompletionSuccess {
  content: string;
  reasoning: string;
  modelUsed: string;
}

export async function runGroqChatCompletion(
  options: GroqCompletionOptions
): Promise<GroqCompletionSuccess> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    throw new Error(
      'Chưa cấu hình GROQ_API_KEY. Vui lòng kiểm tra hoặc thêm GROQ_API_KEY trong Settings > Secrets để kết nối Groq.com.'
    );
  }

  const { ids: liveIds } = await fetchLiveGroqCatalog();

  const nonAllamLiveIds = liveIds.filter((id) => !id.toLowerCase().includes('allam'));
  const allamLiveIds = liveIds.filter((id) => id.toLowerCase().includes('allam'));

  const candidateModels = uniqueNonEmpty([
    options.requestedModel,
    process.env.GROQ_MODEL,
    DEFAULT_GROQ_MODEL_ID,
    'llama-3.1-8b-instant',
    ...nonAllamLiveIds,
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'qwen/qwen3.8-27b',
    ...allamLiveIds,
  ]);

  let lastError = 'Không nhận được phản hồi từ Groq.com.';

  for (const model of candidateModels) {
    const reasoningModel = isGroqReasoningModel(model);

    // IMPORTANT Groq rule: NEVER combine reasoning_format: 'raw' with json_object.
    // Always use reasoning_format: 'parsed' when available.
    const attemptProfiles: Array<{
      useJsonObject: boolean;
      reasoningFormat?: 'parsed';
    }> = reasoningModel
      ? options.jsonMode
        ? [
            { useJsonObject: true, reasoningFormat: 'parsed' },
            { useJsonObject: false, reasoningFormat: 'parsed' },
            { useJsonObject: false },
          ]
        : [{ useJsonObject: false, reasoningFormat: 'parsed' }, { useJsonObject: false }]
      : options.jsonMode
        ? [{ useJsonObject: true }, { useJsonObject: false }]
        : [{ useJsonObject: false }];

    for (const profile of attemptProfiles) {
      const payload: Record<string, unknown> = {
        model,
        messages: options.messages,
        temperature: options.temperature ?? 0.65,
      };
      if (options.maxTokens) {
        payload.max_tokens = options.maxTokens;
      }
      if (profile.useJsonObject) {
        payload.response_format = { type: 'json_object' };
      }
      if (profile.reasoningFormat) {
        payload.reasoning_format = profile.reasoningFormat;
      }
      if (model.toLowerCase().includes('gpt-oss')) {
        payload.reasoning_effort = options.reasoningEffort ?? 'low';
      }

      try {
        const res = await fetch(`${GROQ_API_BASE}/chat/completions`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          let errMsg = `HTTP ${res.status}`;
          try {
            const errJson = (await res.json()) as {
              error?: { message?: string; code?: string };
              message?: string;
            };
            if (errJson?.error?.message) errMsg = errJson.error.message;
            else if (errJson?.message) errMsg = errJson.message;
          } catch {
            // Keep HTTP status fallback
          }

          if (res.status === 401 || res.status === 403) {
            throw new Error(
              'GROQ_API_KEY không hợp lệ hoặc đã hết quyền truy cập Groq.com. Vui lòng kiểm tra lại khóa GROQ_API_KEY.'
            );
          }

          lastError = `Groq (${model}): ${errMsg}`;

          const lowerErr = errMsg.toLowerCase();
          if (
            res.status === 404 ||
            lowerErr.includes('model_not_found') ||
            lowerErr.includes('does not exist') ||
            lowerErr.includes('decommissioned') ||
            lowerErr.includes('not active')
          ) {
            // Immediately move to next Groq model candidate
            break;
          }
          continue;
        }

        const data = (await res.json()) as {
          choices?: Array<{
            message?: {
              content?: string | null;
              reasoning?: string | null;
            };
          }>;
        };

        const rawContent = (data.choices?.[0]?.message?.content || '').trim();
        const rawReasoning = (data.choices?.[0]?.message?.reasoning || '').trim();

        if (!rawContent) {
          lastError = `Groq (${model}) trả về nội dung trống${rawReasoning ? ' (chưa hoàn tất suy luận trong giới hạn token)' : ''}.`;
          continue;
        }

        const { thinking: tagThinking, rest } = extractThinkAndRest(rawContent);
        const combinedReasoning = [rawReasoning, tagThinking]
          .filter(Boolean)
          .join('\n\n')
          .trim();

        return {
          content: rest || rawContent,
          reasoning: combinedReasoning,
          modelUsed: model,
        };
      } catch (err) {
        if (
          err instanceof Error &&
          err.message.includes('GROQ_API_KEY không hợp lệ')
        ) {
          throw err;
        }
        lastError = `Groq (${model}): ${err instanceof Error ? err.message : 'Lỗi kết nối.'}`;
      }
    }
  }

  throw new Error(
    `Không thể tạo phản hồi từ Groq.com lúc này (${lastError}). Vui lòng kiểm tra GROQ_API_KEY và thử lại.`
  );
}
