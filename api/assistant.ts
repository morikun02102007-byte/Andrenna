import { buildSmartFallback } from '../src/lib/assistantFallback.ts';
import {
  generateAssistantReply,
  type AssistantRequestBody,
} from '../lib/assistantServer.ts';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const body = (
    typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
  ) as AssistantRequestBody;

  try {
    const result = await generateAssistantReply(body);
    res.status(200).json(result);
  } catch {
    res
      .status(200)
      .json(
        buildSmartFallback(
          body.message || '',
          body.profile?.comfort_tags || [],
          Boolean(body.forceMatch)
        )
      );
  }
}
