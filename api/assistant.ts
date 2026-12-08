import { buildSmartFallback } from '../src/lib/assistantFallback.ts';
import {
  generateAssistantReply,
  streamAssistantReply,
  type AssistantRequestBody,
} from '../lib/assistantServer.ts';

interface ApiRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
  setHeader?: (name: string, value: string) => void;
  write?: (chunk: string) => void;
  end?: () => void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const body = (
    typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
  ) as AssistantRequestBody;

  const headerGroqKey = req.headers?.['x-groq-api-key'];
  if (headerGroqKey && typeof headerGroqKey === 'string' && !body.groqApiKey) {
    body.groqApiKey = headerGroqKey.trim();
  }

  const acceptHeader = Array.isArray(req.headers?.accept)
    ? req.headers?.accept.join(',')
    : req.headers?.accept || '';
  const wantsStream =
    Boolean(body.stream) || acceptHeader.includes('application/x-ndjson');

  if (
    wantsStream &&
    typeof res.write === 'function' &&
    typeof res.end === 'function'
  ) {
    res.setHeader?.('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader?.('Cache-Control', 'no-cache, no-transform');
    res.setHeader?.('X-Content-Type-Options', 'nosniff');

    try {
      for await (const event of streamAssistantReply(body)) {
        res.write(`${JSON.stringify(event)}\n`);
      }
    } catch {
      const fallback = buildSmartFallback(
        body.message || '',
        body.profile?.comfort_tags || [],
        Boolean(body.forceMatch),
        {
          reasoningEnabled: Boolean(body.reasoningEnabled),
          modelId: body.model,
        }
      );
      res.write(`${JSON.stringify({ type: 'done', payload: fallback })}\n`);
    }
    res.end();
    return;
  }

  try {
    const result = await generateAssistantReply(body);
    res.status(200).json(result);
  } catch {
    res.status(200).json(
      buildSmartFallback(
        body.message || '',
        body.profile?.comfort_tags || [],
        Boolean(body.forceMatch),
        {
          reasoningEnabled: Boolean(body.reasoningEnabled),
          modelId: body.model,
        }
      )
    );
  }
}
