import { generateGreetingDrafts } from '../../lib/assistantServer.ts';
import type { GreetingRequestBody } from '../../src/types/andrenna.ts';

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

  try {
    const drafts = await generateGreetingDrafts(body);
    res.status(200).json({ drafts });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Không thể kết nối tới Groq.com để tạo lời chào gợi ý. Vui lòng kiểm tra GROQ_API_KEY.';
    res.status(503).json({ error: message });
  }
}
