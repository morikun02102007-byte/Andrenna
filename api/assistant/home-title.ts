import { buildFallbackHomeTitle } from '../../src/lib/assistantFallback.ts';
import { generateHomeTitle } from '../../lib/assistantServer.ts';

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
  ) as {
    displayName?: string;
    comfortTags?: string[];
    hour?: number;
    language?: string;
  };

  try {
    const title = await generateHomeTitle(body);
    res.status(200).json({ title });
  } catch {
    res
      .status(200)
      .json({ title: buildFallbackHomeTitle(body.displayName, body.hour, body.language) });
  }
}
