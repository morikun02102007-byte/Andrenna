import {
  buildFallbackGreetings,
  type GreetingRequestBody,
} from '../../src/lib/assistantFallback.ts';
import { generateGreetingDrafts } from '../../lib/assistantServer.ts';

interface ApiRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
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
  ) as GreetingRequestBody;

  const headerGroqKey = req.headers?.['x-groq-api-key'];
  if (headerGroqKey && typeof headerGroqKey === 'string' && !body.groqApiKey) {
    body.groqApiKey = headerGroqKey.trim();
  }

  try {
    const drafts = await generateGreetingDrafts(body);
    res.status(200).json({ drafts });
  } catch {
    res.status(200).json({ drafts: buildFallbackGreetings(body) });
  }
}
